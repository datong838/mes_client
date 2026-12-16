/**
 * collab/multi-device-sync.ts —— 端面多设备会话同步（Q2-multi-device / I-ELEC 协议实现）。
 *
 * 协议来源：client/desktop/im/multidevice.md + config.json
 *   - 设备标识：deviceId（UUID v4）首次登录生成并持久化到 localStorage（key: mes.desktop.im.deviceId）
 *   - 同步游标：每个会话本地保存 lastSeq，resume 时作为 since 参数拉增量
 *   - 已读位点：(conversationId, accountId) -> readSeq，多端通过 sync:read 广播，冲突取 max（单调、幂等）
 *   - 群成员事件：group.member.added / group.member.removed，按 eventId 去重（幂等）
 *   - 断线重连：指数退避（500ms 起，2 倍，上限 30s，带抖动）；resyncRequired=true 清本地游标全量重拉
 *
 * 本模块是纯协议客户端（transport/storage 可注入），不绑定 UI，不改动既有
 * im-client / http-im-bridge / group-store 的公开契约。
 */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const DEVICE_ID_STORAGE_KEY = 'mes.desktop.im.deviceId';
const CURSORS_STORAGE_KEY = 'mes.desktop.im.sync.cursors';
const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const RECONNECT_DEFAULTS = {
  initialDelayMs: 500,
  maxDelayMs: 30_000,
  backoffFactor: 2,
  jitter: true,
} as const;

export interface ReconnectOptions {
  initialDelayMs: number;
  maxDelayMs: number;
  backoffFactor: number;
  jitter: boolean;
}

export interface SyncMessage {
  conversationId: string;
  seq: number;
  msgId: string;
  senderId: string;
  msgType: string;
  text: string;
  eventTime: number;
}

export type SyncGroupEventType = 'group.member.added' | 'group.member.removed';

export interface SyncGroupEvent {
  eventId: string;
  type: SyncGroupEventType;
  groupId: string;
  seq: number;
  memberAccount: string;
  timestamp: number;
}

export interface SyncResumeResponse {
  conversationId: string;
  since: number;
  messages: SyncMessage[];
  events: SyncGroupEvent[];
  readSeq: number;
  lastSeq: number;
  hasMore: boolean;
  resyncRequired: boolean;
}

export interface SyncRegisterResponse {
  accountId: string;
  deviceId: string;
  registeredAt: number;
  deviceCount: number;
}

export interface SyncMarkReadResponse {
  conversationId: string;
  accountId: string;
  readSeq: number;
  previousReadSeq: number;
  advanced: boolean;
}

export interface SyncReadEvent {
  conversationId: string;
  accountId?: string;
  readSeq: number;
}

/* ------------------------------ 纯函数助手 ------------------------------ */

export function generateUuidV4(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c !== undefined && typeof c.randomUUID === 'function') return c.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** 读/生成稳定 deviceId（UUID v4），持久化失败时仍返回可用值。 */
export function ensureDeviceId(
  storage: KeyValueStorage,
  generate: () => string = generateUuidV4,
): string {
  try {
    const saved = storage.getItem(DEVICE_ID_STORAGE_KEY);
    if (typeof saved === 'string' && UUID_V4_RE.test(saved)) return saved;
  } catch {
    // 隐私模式等不可读时按缺失处理
  }
  const fresh = generate();
  try {
    storage.setItem(DEVICE_ID_STORAGE_KEY, fresh);
  } catch {
    // 不可写时本次会话内仍可用
  }
  return fresh;
}

/** 已读位点单调合并：取 max。 */
export function mergeReadSeq(localReadSeq: number, remoteReadSeq: number): number {
  const safeLocal = Number.isFinite(localReadSeq) && localReadSeq > 0 ? localReadSeq : 0;
  const safeRemote = Number.isFinite(remoteReadSeq) && remoteReadSeq > 0 ? remoteReadSeq : 0;
  return Math.max(safeLocal, safeRemote);
}

/** 指数退避延迟（毫秒）：initial * factor^attempt，封顶 max，jitter 落在 [0.5, 1] 倍区间。 */
export function computeBackoffDelay(
  attempt: number,
  options: Partial<ReconnectOptions> = {},
  random: () => number = Math.random,
): number {
  const initial = options.initialDelayMs ?? RECONNECT_DEFAULTS.initialDelayMs;
  const max = options.maxDelayMs ?? RECONNECT_DEFAULTS.maxDelayMs;
  const factor = options.backoffFactor ?? RECONNECT_DEFAULTS.backoffFactor;
  const jitter = options.jitter ?? RECONNECT_DEFAULTS.jitter;

  const safeAttempt = Number.isInteger(attempt) && attempt >= 0 ? attempt : 0;
  const base = Math.min(max, initial * Math.pow(factor, safeAttempt));
  if (!jitter) return Math.round(base);
  const sampled = 0.5 + Math.min(Math.max(random(), 0), 1) * 0.5;
  return Math.max(0, Math.min(max, Math.round(base * sampled)));
}

/* ------------------------------ 传输端口 ------------------------------ */

export interface MultiDeviceSyncTransport {
  register(input: { accountId: string; deviceId: string }): Promise<SyncRegisterResponse>;
  resume(input: {
    accountId: string;
    deviceId: string;
    conversationId: string;
    since: number;
  }): Promise<SyncResumeResponse>;
  markRead(input: {
    accountId: string;
    conversationId: string;
    readSeq: number;
  }): Promise<SyncMarkReadResponse>;
}

export class SyncTransportError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'SyncTransportError';
    this.code = code;
    this.status = status;
  }
}

interface Envelope {
  ok?: boolean;
  data?: unknown;
  code?: string;
  message?: string;
}

/** HTTP 传输：走现有 /api/im/sync/*（register / resume / read）。 */
export function createHttpSyncTransport(
  options: { baseUrl?: string; fetchImpl?: typeof fetch } = {},
): MultiDeviceSyncTransport {
  const baseUrl = (options.baseUrl ?? '').replace(/\/+$/, '');
  const doFetch = options.fetchImpl ?? globalThis.fetch;

  async function post<T>(path: string, body: unknown): Promise<T> {
    if (typeof doFetch !== 'function') {
      throw new SyncTransportError('SYNC_TRANSPORT_UNAVAILABLE', 'fetch 不可用', 0);
    }
    const res = await doFetch(`${baseUrl}/api/im/sync/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
    let payload: Envelope = {};
    try {
      payload = (await res.json()) as Envelope;
    } catch {
      // 非 JSON 响应按失败处理
    }
    if (!res.ok || payload.ok !== true) {
      throw new SyncTransportError(
        payload.code ?? 'SYNC_REQUEST_FAILED',
        payload.message ?? `HTTP ${res.status}`,
        res.status,
      );
    }
    return payload.data as T;
  }

  return {
    register: (input) => post<SyncRegisterResponse>('register', input),
    resume: (input) => post<SyncResumeResponse>('resume', input),
    markRead: (input) => post<SyncMarkReadResponse>('read', input),
  };
}

/* ------------------------------ 客户端 ------------------------------ */

export interface MultiDeviceSyncClientOptions {
  accountId: string;
  transport: MultiDeviceSyncTransport;
  storage: KeyValueStorage;
  generateDeviceId?: () => string;
  /** 增量窗口过期（resyncRequired=true）时回调：调用方应清空本地缓存并全量重新拉取 */
  onResyncRequired?: (conversationId: string) => void;
  reconnect?: Partial<ReconnectOptions>;
}

function readCursors(storage: KeyValueStorage): Record<string, number> {
  try {
    const raw = storage.getItem(CURSORS_STORAGE_KEY);
    if (raw === null || raw.length === 0) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isInteger(v) && v >= 0) out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export class MultiDeviceSyncClient {
  private readonly accountId: string;
  private readonly transport: MultiDeviceSyncTransport;
  private readonly storage: KeyValueStorage;
  private readonly onResyncRequired: ((conversationId: string) => void) | undefined;
  private readonly reconnect: ReconnectOptions;
  private readonly deviceId: string;
  private cursors: Record<string, number>;
  private readonly readSeqs = new Map<string, number>();
  private readonly appliedEventIds = new Set<string>();

  constructor(options: MultiDeviceSyncClientOptions) {
    this.accountId = options.accountId;
    this.transport = options.transport;
    this.storage = options.storage;
    this.onResyncRequired = options.onResyncRequired;
    this.reconnect = { ...RECONNECT_DEFAULTS, ...(options.reconnect ?? {}) };
    this.deviceId = ensureDeviceId(options.storage, options.generateDeviceId);
    this.cursors = readCursors(options.storage);
  }

  getDeviceId(): string {
    return this.deviceId;
  }

  getCursor(conversationId: string): number {
    return this.cursors[conversationId] ?? 0;
  }

  getReadSeq(conversationId: string): number {
    return this.readSeqs.get(conversationId) ?? 0;
  }

  /** 设备登记（幂等；超 8 台或跨账号占用由服务端返回错误码）。 */
  async register(): Promise<SyncRegisterResponse> {
    return this.transport.register({ accountId: this.accountId, deviceId: this.deviceId });
  }

  /**
   * 增量同步/重连回放：以本地游标（或显式 since）拉消息、群事件与共享已读位点。
   * 成功推进本地 lastSeq；resyncRequired 时清空该会话本地游标并触发回调。
   */
  async resume(
    conversationId: string,
    options: { since?: number } = {},
  ): Promise<SyncResumeResponse> {
    const since = options.since !== undefined ? options.since : this.getCursor(conversationId);
    const res = await this.transport.resume({
      accountId: this.accountId,
      deviceId: this.deviceId,
      conversationId,
      since,
    });

    this.readSeqs.set(
      conversationId,
      mergeReadSeq(this.getReadSeq(conversationId), res.readSeq),
    );

    if (res.resyncRequired) {
      this.setCursor(conversationId, 0);
      this.onResyncRequired?.(conversationId);
    } else if (typeof res.lastSeq === 'number' && res.lastSeq >= since) {
      this.setCursor(conversationId, res.lastSeq);
    }
    return res;
  }

  /** 上报已读位点：本地乐观 max 合并 + 服务端合并结果再取 max。 */
  async markRead(conversationId: string, readSeq: number): Promise<number> {
    if (!Number.isInteger(readSeq) || readSeq < 0) {
      throw new Error('readSeq must be a non-negative integer');
    }
    const optimistic = mergeReadSeq(this.getReadSeq(conversationId), readSeq);
    this.readSeqs.set(conversationId, optimistic);
    const res = await this.transport.markRead({
      accountId: this.accountId,
      conversationId,
      readSeq,
    });
    const merged = mergeReadSeq(optimistic, res.readSeq);
    this.readSeqs.set(conversationId, merged);
    return merged;
  }

  /** 应用其他设备广播来的 sync:read 事件（按 max 合并，非本账号忽略）。 */
  applyReadEvent(event: SyncReadEvent): number {
    if (event.accountId !== undefined && event.accountId !== this.accountId) {
      return this.getReadSeq(event.conversationId);
    }
    const merged = mergeReadSeq(this.getReadSeq(event.conversationId), event.readSeq);
    this.readSeqs.set(event.conversationId, merged);
    return merged;
  }

  /** 应用群成员变更事件（按 eventId 去重，重复事件幂等跳过）。 */
  applyGroupEvent(event: SyncGroupEvent): { applied: boolean; deduped: boolean } {
    if (this.appliedEventIds.has(event.eventId)) {
      return { applied: false, deduped: true };
    }
    this.appliedEventIds.add(event.eventId);
    return { applied: true, deduped: false };
  }

  /** 断线重连等待时长（毫秒），按指数退避 + 抖动。 */
  nextReconnectDelay(attempt: number, random?: () => number): number {
    return computeBackoffDelay(attempt, this.reconnect, random);
  }

  private setCursor(conversationId: string, value: number): void {
    this.cursors[conversationId] = value;
    try {
      this.storage.setItem(CURSORS_STORAGE_KEY, JSON.stringify(this.cursors));
    } catch {
      // 持久化失败不影响本次会话内存态
    }
  }
}
