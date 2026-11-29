/**
 * TokenStore — 会话令牌与租户上下文的持久化存储（renderer 侧）。
 *
 * 设计要点：
 * - 依赖注入 StorageLike（默认 window.localStorage），便于在 Node/vitest 下测试。
 * - 所有读取都做结构校验，损坏数据自动清理，避免脏数据进入业务层。
 * - 令牌带过期时间，isAuthenticated() 会同时校验存在性与有效期。
 * - 与 T-D1-shell 的 IPC 契约解耦：本模块只负责本地会话保持，
 *   主进程通过 preload 暴露的接口由调用方（Login）注入。
 */

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface Session {
  /** 访问令牌 */
  token: string;
  /** 刷新令牌（可选，部分后端不返回） */
  refreshToken?: string;
  /** 租户 ID */
  tenantId: string;
  /** 租户展示名（可选） */
  tenantName?: string;
  /** 登录用户名 */
  username: string;
  /** 过期时间戳（毫秒） */
  expiresAt: number;
}

export type TokenStoreErrorCode =
  | 'INVALID_SESSION'
  | 'STORAGE_UNAVAILABLE'
  | 'PARSE_ERROR';

export class TokenStoreError extends Error {
  readonly code: TokenStoreErrorCode;

  constructor(code: TokenStoreErrorCode, message: string) {
    super(message);
    this.name = 'TokenStoreError';
    this.code = code;
  }
}

export const SESSION_STORAGE_KEY = 'tnet.desktop.session.v1';

const DEFAULT_TTL_MS = 8 * 60 * 60 * 1000;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** 结构校验：任何字段不合法都视为无效会话。 */
export function isValidSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  if (!isNonEmptyString(candidate['token'])) return false;
  if (!isNonEmptyString(candidate['tenantId'])) return false;
  if (!isNonEmptyString(candidate['username'])) return false;
  if (!isFiniteNumber(candidate['expiresAt'])) return false;
  if (
    candidate['refreshToken'] !== undefined &&
    !isNonEmptyString(candidate['refreshToken'])
  ) {
    return false;
  }
  if (
    candidate['tenantName'] !== undefined &&
    !isNonEmptyString(candidate['tenantName'])
  ) {
    return false;
  }
  return true;
}

/** 归一化输入，补齐默认过期时间并裁剪空白。 */
export function normalizeSession(
  input: Omit<Session, 'expiresAt'> & { expiresAt?: number },
  now: number = Date.now(),
): Session {
  if (!isNonEmptyString(input.token)) {
    throw new TokenStoreError('INVALID_SESSION', 'token 不能为空');
  }
  if (!isNonEmptyString(input.tenantId)) {
    throw new TokenStoreError('INVALID_SESSION', 'tenantId 不能为空');
  }
  if (!isNonEmptyString(input.username)) {
    throw new TokenStoreError('INVALID_SESSION', 'username 不能为空');
  }
  const expiresAt =
    input.expiresAt !== undefined && isFiniteNumber(input.expiresAt)
      ? input.expiresAt
      : now + DEFAULT_TTL_MS;
  const session: Session = {
    token: input.token.trim(),
    tenantId: input.tenantId.trim(),
    username: input.username.trim(),
    expiresAt,
  };
  if (isNonEmptyString(input.refreshToken)) {
    session.refreshToken = input.refreshToken.trim();
  }
  if (isNonEmptyString(input.tenantName)) {
    session.tenantName = input.tenantName.trim();
  }
  return session;
}

function resolveDefaultStorage(): StorageLike | null {
  try {
    const candidate = (globalThis as { localStorage?: StorageLike })
      .localStorage;
    if (
      candidate &&
      typeof candidate.getItem === 'function' &&
      typeof candidate.setItem === 'function' &&
      typeof candidate.removeItem === 'function'
    ) {
      return candidate;
    }
    return null;
  } catch {
    return null;
  }
}

export class TokenStore {
  private readonly storage: StorageLike | null;
  private readonly key: string;
  private readonly now: () => number;

  constructor(options?: {
    storage?: StorageLike | null;
    key?: string;
    now?: () => number;
  }) {
    this.storage =
      options && options.storage !== undefined
        ? options.storage
        : resolveDefaultStorage();
    this.key = options?.key ?? SESSION_STORAGE_KEY;
    this.now = options?.now ?? (() => Date.now());
  }

  /** 保存会话；重复保存同一会话是幂等的（覆盖写）。 */
  save(input: Omit<Session, 'expiresAt'> & { expiresAt?: number }): Session {
    const session = normalizeSession(input, this.now());
    const storage = this.requireStorage();
    try {
      storage.setItem(this.key, JSON.stringify(session));
    } catch (error) {
      throw new TokenStoreError(
        'STORAGE_UNAVAILABLE',
        `写入会话失败: ${(error as Error).message}`,
      );
    }
    return session;
  }

  /** 读取会话；不存在或损坏返回 null（损坏时顺带清理）。 */
  load(): Session | null {
    const storage = this.storage;
    if (!storage) {
      return null;
    }
    let raw: string | null;
    try {
      raw = storage.getItem(this.key);
    } catch {
      return null;
    }
    if (raw === null || raw === '') {
      return null;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      this.clear();
      return null;
    }
    if (!isValidSession(parsed)) {
      this.clear();
      return null;
    }
    return parsed;
  }

  /** 会话是否有效（存在且未过期）。 */
  isAuthenticated(): boolean {
    const session = this.load();
    if (!session) {
      return false;
    }
    return session.expiresAt > this.now();
  }

  /** 当前租户 ID；无会话返回 null。 */
  getTenantId(): string | null {
    const session = this.load();
    return session ? session.tenantId : null;
  }

  /** 清理会话；幂等。 */
  clear(): void {
    const storage = this.storage;
    if (!storage) {
      return;
    }
    try {
      storage.removeItem(this.key);
    } catch {
      // 清理失败不阻断登出流程
    }
  }

  private requireStorage(): StorageLike {
    if (!this.storage) {
      throw new TokenStoreError(
        'STORAGE_UNAVAILABLE',
        '当前环境不支持持久化存储',
      );
    }
    return this.storage;
  }
}

/** 内存存储，供测试或非浏览器环境使用。 */
export function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem(key: string): string | null {
      const value = map.get(key);
      return value === undefined ? null : value;
    },
    setItem(key: string, value: string): void {
      map.set(key, value);
    },
    removeItem(key: string): void {
      map.delete(key);
    },
  };
}
