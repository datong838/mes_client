/**
 * D3.guard — 路由/动作守卫（撤权即时生效）
 *
 * 设计要点：
 * - 守卫持有最近一次权限快照（snapshot），所有判定基于快照，不缓存判定结果。
 * - 撤权/授权通过 refresh() 拉取新快照；版本号变化即视为权限变更，
 *   立即通知监听者，后续判定立刻使用新快照（即时生效）。
 * - 判定失败返回结构化错误码，不抛异常。
 */

export type GuardErrorCode =
  | 'NOT_AUTHENTICATED'
  | 'SUBJECT_MISMATCH'
  | 'ROUTE_DENIED'
  | 'ACTION_DENIED'
  | 'SNAPSHOT_UNAVAILABLE';

export type GuardDecision =
  | { readonly allowed: true }
  | { readonly allowed: false; readonly code: GuardErrorCode; readonly message: string };

export interface PermissionSnapshot {
  /** 权限版本号，撤权/授权后必须变化 */
  readonly version: string;
  /** 当前主体 id；未登录为 null */
  readonly subjectId: string | null;
  /** 已授予的路由标识集合 */
  readonly routes: ReadonlyArray<string>;
  /** 已授予的动作标识集合 */
  readonly actions: ReadonlyArray<string>;
}

export interface PermissionSource {
  fetchSnapshot(): Promise<PermissionSnapshot>;
}

export interface GuardContext {
  /** 当前主体 id（来自会话） */
  readonly subjectId: string;
}

export interface RouteGuardInput {
  readonly context: GuardContext;
  /** 路由标识，例如 'tnet.iam.users' */
  readonly route: string;
}

export interface ActionGuardInput {
  readonly context: GuardContext;
  /** 动作标识，例如 'tnet.iam.users.delete' */
  readonly action: string;
}

export type PermissionChangeListener = (snapshot: PermissionSnapshot) => void;
export type Unsubscribe = () => void;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isPermissionSnapshot(value: unknown): value is PermissionSnapshot {
  if (value == null || typeof value !== 'object') {
    return false;
  }
  const candidate = value as {
    version?: unknown;
    subjectId?: unknown;
    routes?: unknown;
    actions?: unknown;
  };
  if (!isNonEmptyString(candidate.version)) {
    return false;
  }
  if (candidate.subjectId !== null && !isNonEmptyString(candidate.subjectId)) {
    return false;
  }
  if (!Array.isArray(candidate.routes) || !candidate.routes.every(isNonEmptyString)) {
    return false;
  }
  if (!Array.isArray(candidate.actions) || !candidate.actions.every(isNonEmptyString)) {
    return false;
  }
  return true;
}

function deny(code: GuardErrorCode, message: string): GuardDecision {
  return { allowed: false, code, message };
}

const ALLOW: GuardDecision = { allowed: true };

export class Guard {
  private readonly source: PermissionSource;
  private readonly listeners: Set<PermissionChangeListener> = new Set<PermissionChangeListener>();
  private snapshot: PermissionSnapshot | null = null;
  private pending: Promise<PermissionSnapshot> | null = null;

  constructor(source: PermissionSource) {
    if (source == null || typeof source.fetchSnapshot !== 'function') {
      throw new TypeError('Guard requires a PermissionSource with fetchSnapshot()');
    }
    this.source = source;
  }

  /** 当前快照（可能为 null，表示尚未加载） */
  getSnapshot(): PermissionSnapshot | null {
    return this.snapshot;
  }

  /**
   * 拉取最新快照。若版本号变化则替换并通知监听者。
   * 并发调用共享同一个在途请求。
   */
  async refresh(): Promise<PermissionSnapshot> {
    if (this.pending !== null) {
      return this.pending;
    }
    const task = (async (): Promise<PermissionSnapshot> => {
      const fetched = await this.source.fetchSnapshot();
      if (!isPermissionSnapshot(fetched)) {
        throw new TypeError('PermissionSource returned an invalid snapshot');
      }
      const previous = this.snapshot;
      this.snapshot = fetched;
      if (previous === null || previous.version !== fetched.version) {
        this.emit(fetched);
      }
      return fetched;
    })();
    this.pending = task;
    try {
      return await task;
    } finally {
      this.pending = null;
    }
  }

  /** 订阅权限变更（版本号变化时触发），返回取消订阅函数 */
  onChange(listener: PermissionChangeListener): Unsubscribe {
    if (typeof listener !== 'function') {
      throw new TypeError('listener must be a function');
    }
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** 路由守卫：同步判定，基于当前快照 */
  checkRoute(input: RouteGuardInput): GuardDecision {
    if (input == null || typeof input !== 'object') {
      return deny('ROUTE_DENIED', 'invalid route guard input');
    }
    if (!isNonEmptyString(input.route)) {
      return deny('ROUTE_DENIED', 'route must be a non-empty string');
    }
    const context = input.context;
    if (context == null || typeof context !== 'object' || !isNonEmptyString(context.subjectId)) {
      return deny('NOT_AUTHENTICATED', 'missing subject id in guard context');
    }
    const snapshot = this.snapshot;
    if (snapshot === null) {
      return deny('SNAPSHOT_UNAVAILABLE', 'permission snapshot has not been loaded');
    }
    if (snapshot.subjectId === null) {
      return deny('NOT_AUTHENTICATED', 'permission snapshot has no subject');
    }
    if (snapshot.subjectId !== context.subjectId) {
      return deny('SUBJECT_MISMATCH', 'permission snapshot belongs to another subject');
    }
    if (!snapshot.routes.includes(input.route)) {
      return deny('ROUTE_DENIED', `route not granted: ${input.route}`);
    }
    return ALLOW;
  }

  /** 动作守卫：同步判定，基于当前快照 */
  checkAction(input: ActionGuardInput): GuardDecision {
    if (input == null || typeof input !== 'object') {
      return deny('ACTION_DENIED', 'invalid action guard input');
    }
    if (!isNonEmptyString(input.action)) {
      return deny('ACTION_DENIED', 'action must be a non-empty string');
    }
    const context = input.context;
    if (context == null || typeof context !== 'object' || !isNonEmptyString(context.subjectId)) {
      return deny('NOT_AUTHENTICATED', 'missing subject id in guard context');
    }
    const snapshot = this.snapshot;
    if (snapshot === null) {
      return deny('SNAPSHOT_UNAVAILABLE', 'permission snapshot has not been loaded');
    }
    if (snapshot.subjectId === null) {
      return deny('NOT_AUTHENTICATED', 'permission snapshot has no subject');
    }
    if (snapshot.subjectId !== context.subjectId) {
      return deny('SUBJECT_MISMATCH', 'permission snapshot belongs to another subject');
    }
    if (!snapshot.actions.includes(input.action)) {
      return deny('ACTION_DENIED', `action not granted: ${input.action}`);
    }
    return ALLOW;
  }

  /** 路由守卫（异步便捷版）：先确保快照已加载，再判定 */
  async guardRoute(input: RouteGuardInput): Promise<GuardDecision> {
    if (this.snapshot === null) {
      try {
        await this.refresh();
      } catch {
        return deny('SNAPSHOT_UNAVAILABLE', 'failed to load permission snapshot');
      }
    }
    return this.checkRoute(input);
  }

  /** 动作守卫（异步便捷版）：先确保快照已加载，再判定 */
  async guardAction(input: ActionGuardInput): Promise<GuardDecision> {
    if (this.snapshot === null) {
      try {
        await this.refresh();
      } catch {
        return deny('SNAPSHOT_UNAVAILABLE', 'failed to load permission snapshot');
      }
    }
    return this.checkAction(input);
  }

  private emit(snapshot: PermissionSnapshot): void {
    for (const listener of Array.from(this.listeners)) {
      try {
        listener(snapshot);
      } catch {
        // 监听者异常不影响其他监听者与守卫状态
      }
    }
  }
}

export function createGuard(source: PermissionSource): Guard {
  return new Guard(source);
}
