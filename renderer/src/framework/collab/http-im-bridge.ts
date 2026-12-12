/**
 * http-im-bridge.ts —— ImBridge 的 HTTP 实现（浏览器 / 跨机可用）。
 *
 * 与 Electron 版（window.imBridge）的区别：不依赖主进程与 im_electron_sdk，
 * 直接走相对路径 /api/im/*，由 vite 代理（dev）或后端（prod）转发到真实腾讯云 IM。
 * 这正是"纯 REST 出站轮询"方案在渲染层的落地：发消息走 REST，收消息靠定时轮询。
 *
 * 职责边界：
 *  - ImClient 负责参数校验、clientMsgId 幂等、订阅分发；
 *  - 本 bridge 负责群 key→groupID 映射、HTTP 传输、按群 SEQ 去重、
 *    以及"本机已发实例"过滤（按 Send 返回的 MsgSeq，不按 senderId）。
 *    按实例而非按人过滤：同一工号在两台机器登录时，A 机发的消息 B 机要能看到。
 */
import type { ImBridge, ImMessage, SendMessageInput } from './im-client.js';

/** 最小 fetch 形状，便于测试注入（与全局 fetch 兼容）。 */
export type FetchLike = (
  input: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

export interface GroupMapping {
  readonly key: string;
  readonly groupId: string;
  readonly name?: string;
}

export interface HttpImBridgeOptions {
  /** 注入 identifier→显示名 映射（清洗后姓名），缺省从 GET /api/im/groups 的 data.memberNames 读取。 */
  readonly memberNames?: Readonly<Record<string, string>>;

  /** API 前缀，默认 '/api/im'。 */
  readonly baseUrl?: string;
  /** 注入 fetch，缺省用 globalThis.fetch。 */
  readonly fetchImpl?: FetchLike;
  /** 群映射：可由上层注入（避免首次异步拉取），缺省从 GET /api/im/groups 读取。 */
  readonly groups?: readonly GroupMapping[];
  /**
   * 本机身份 identifier，发送时作为 fromAccount 投递（告诉腾讯谁发的），默认 'administrator'。
   * 注意：接收侧过滤不再按此值匹配 senderId，改用本机已发消息的 SEQ（见 locallySentSeq）。
   * 这样同一工号在两台机器登录，彼此发的消息仍能收到。
   */
  readonly selfIdentifier?: string;
  /** 轮询间隔毫秒，默认 4000。 */
  readonly pollIntervalMs?: number;
  /** 单次每群拉取条数，默认 20（上限 100）。 */
  readonly pageSize?: number;
  /** 时钟注入（测试用）。 */
  readonly now?: () => number;
  /** 定时器注入（测试用）：返回取消函数。 */
  readonly schedule?: (tick: () => void, intervalMs: number) => () => void;
  /** 订阅后是否立即拉一次，默认 true；测试可设 false 手动驱动 pollOnce。 */
  readonly pollImmediately?: boolean;
}

interface PulledMessage {
  msgId?: string;
  seq: number;
  senderId: string;
  msgType: string;
  text: string;
  eventTime: number;
}

function defaultFetch(): FetchLike {
  const g = globalThis as unknown as { fetch?: FetchLike };
  if (typeof g.fetch !== 'function') {
    throw new Error('global fetch is not available; inject fetchImpl');
  }
  return (input, init) => g.fetch!(input, init);
}

function defaultSchedule(tick: () => void, intervalMs: number): () => void {
  const id = setInterval(tick, intervalMs);
  return () => clearInterval(id);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function num(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export class HttpImBridge implements ImBridge {
  private readonly baseUrl: string;
  private readonly fetchImpl: FetchLike;
  /** 本机身份 IM 工号，仅作发送时的 fromAccount 投递；不参与接收过滤。 */
  private readonly selfIdentifier: string;
  private readonly pollIntervalMs: number;
  private readonly pageSize: number;
  private readonly now: () => number;
  private readonly schedule: (tick: () => void, intervalMs: number) => () => void;
  private readonly pollImmediately: boolean;

  /** key -> groupId，注入优先；否则首次 send/poll 时异步拉取。 */
  private groupMap = new Map<string, string>();
  private readonly memberNameMap = new Map<string, string>();
  private groupsLoaded = false;
  private groupsPromise: Promise<void> | null = null;
  /** groupId -> 上次消费到的最大 SEQ；未记录时首轮也 emit 最近历史（游标仍推进，后续不重复）。 */
  private readonly cursors = new Map<string, number>();
  /**
   * 本机发出消息的 SEQ 集合（groupId -> seq set）。
   * 发送回路过滤的依据是"消息实例"（Send 返回的 MsgSeq），不是发送者工号：
   * 只挡本机刚发出、本地已画气泡的那一条；同一工号在别的机器发的照常显示。
   */
  private readonly locallySentSeq = new Map<string, Set<number>>();
  private readonly listeners = new Set<(message: ImMessage) => void>();
  private cancelPoll: (() => void) | null = null;
  private pollInFlight = false;

  constructor(options: HttpImBridgeOptions = {}) {
    this.baseUrl = (options.baseUrl ?? '/api/im').replace(/\/+$/, '');
    this.fetchImpl = options.fetchImpl ?? defaultFetch();
    this.selfIdentifier = options.selfIdentifier ?? 'administrator';
    this.pollIntervalMs = options.pollIntervalMs ?? 4000;
    this.pageSize = options.pageSize ?? 20;
    this.now = options.now ?? (() => Date.now());
    this.schedule = options.schedule ?? defaultSchedule;
    this.pollImmediately = options.pollImmediately ?? true;
    if (options.memberNames) {
      for (const [id, name] of Object.entries(options.memberNames)) this.memberNameMap.set(id, name);
    }
    if (options.groups) {
      for (const g of options.groups) this.groupMap.set(g.key, g.groupId);
      this.groupsLoaded = true;
    }
  }

  /** identifier → 清洗后姓名；未映射时回退 identifier 本身。 */
  displayName(identifier: string): string {
    return this.memberNameMap.get(identifier) ?? identifier;
  }

  private endpoint(path: string): string {
    return `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }

  /** 拉取群映射（幂等并发安全）。 */
  private async ensureGroups(): Promise<Map<string, string>> {
    if (this.groupsLoaded) return this.groupMap;
    if (this.groupsPromise) {
      await this.groupsPromise;
      return this.groupMap;
    }
    this.groupsPromise = (async () => {
      try {
        const res = await this.fetchImpl(this.endpoint('/groups'), { headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(`groups HTTP ${res.status}`);
        const json = await res.json();
        const root = isRecord(json) ? json : null;
        const dataRoot = root !== null && isRecord(root['data']) ? root['data'] : null;
        const groups = dataRoot !== null ? dataRoot['groups'] : undefined;
        if (Array.isArray(groups)) {
          for (const raw of groups) {
            if (!isRecord(raw)) continue;
            const key = raw['key'];
            const groupId = raw['groupId'];
            if (typeof key === 'string' && typeof groupId === 'string') this.groupMap.set(key, groupId);
          }
        }
        const names = dataRoot !== null ? dataRoot['memberNames'] : undefined;
        if (isRecord(names)) {
          for (const [id, name] of Object.entries(names)) {
            if (typeof name === 'string') this.memberNameMap.set(id, name);
          }
        }
        this.groupsLoaded = true;
      } finally {
        this.groupsPromise = null;
      }
    })();
    await this.groupsPromise;
    return this.groupMap;
  }

  async send(payload: SendMessageInput): Promise<ImMessage> {
    const map = await this.ensureGroups();
    const groupId = map.get(payload.conversationId);
    if (!groupId) {
      throw new Error(`IM group not mapped for conversation "${payload.conversationId}"`);
    }
    // fromAccount 告诉腾讯"谁发的"：优先用调用方给的 senderId，缺省回退到本机身份。
    const fromAccount = payload.senderId || this.selfIdentifier;
    const res = await this.fetchImpl(this.endpoint('/group-message/send'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        groupId,
        text: payload.body,
        ...(fromAccount ? { fromAccount } : {}),
      }),
    });
    const json = await res.json();
    if (!res.ok || !isRecord(json) || json['ok'] !== true) {
      const message = isRecord(json) && typeof json['message'] === 'string' ? json['message'] : `HTTP ${res.status}`;
      throw new Error(message);
    }
    const data = isRecord(json['data']) ? json['data'] : {};
    const seq = num(data['msgSeq'], 0);
    // 登记本机已发实例：拉回同一条（同 seq）时跳过，避免本地气泡重复。
    // seq=0 是服务端未返回 MsgSeq 时的兜底值，不登记（否则会误挡 seq=0 的消息）。
    if (seq > 0) {
      let sent = this.locallySentSeq.get(groupId);
      if (sent === undefined) {
        sent = new Set<number>();
        this.locallySentSeq.set(groupId, sent);
      }
      sent.add(seq);
    }
    return {
      id: typeof data['msgId'] === 'string' ? data['msgId'] : `${payload.clientMsgId}-${seq}`,
      conversationId: payload.conversationId,
      senderId: fromAccount,
      kind: payload.kind,
      body: payload.body,
      createdAt: this.now(),
    };
  }

  onMessage(listener: (message: ImMessage) => void): () => void {
    if (typeof listener !== 'function') throw new Error('listener must be a function');
    this.listeners.add(listener);
    if (this.cancelPoll === null) {
      // 立即拉一次（首轮显示最近历史并推进游标），之后按间隔轮询；测试可关掉立即拉取手动驱动。
      if (this.pollImmediately) void this.pollOnce();
      this.cancelPoll = this.schedule(() => void this.pollOnce(), this.pollIntervalMs);
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && this.cancelPoll !== null) {
        this.cancelPoll();
        this.cancelPoll = null;
      }
    };
  }

  /** 一轮拉取所有映射群。供定时器调用，也可由测试直接驱动。 */
  async pollOnce(): Promise<void> {
    if (this.pollInFlight || this.listeners.size === 0) return;
    this.pollInFlight = true;
    try {
      const map = await this.ensureGroups();
      for (const [key, groupId] of map) {
        try {
          await this.pollGroup(key, groupId);
        } catch {
          // 单群失败不影响其它群（体验版额度/网络抖动时保护整体）
        }
      }
    } finally {
      this.pollInFlight = false;
    }
  }

  private async pollGroup(key: string, groupId: string): Promise<void> {
    const lastSeq = this.cursors.get(groupId);
    const params = new URLSearchParams({ groupId, count: String(this.pageSize) });
    if (lastSeq !== undefined) params.set('lastSeq', String(lastSeq));
    const res = await this.fetchImpl(this.endpoint(`/messages?${params.toString()}`), {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return;
    const json = await res.json();
    const data = isRecord(json) && isRecord(json['data']) ? json['data'] : null;
    const messages = data && Array.isArray(data['messages']) ? data['messages'] : [];

    let maxSeq = lastSeq ?? -1;
    for (const raw of messages) {
      if (!isRecord(raw)) continue;
      const seq = num(raw['seq'], -1);
      if (seq > maxSeq) maxSeq = seq;
      // 首轮也 emit：聊天框打开即显示群里最近的真实消息（打开即可看到真实消息，便于核对）。
      // 已消费过的用 lastSeq 游标挡掉，同一条不会重复。
      if (lastSeq !== undefined && seq <= lastSeq) continue;
      const senderId = typeof raw['senderId'] === 'string' ? raw['senderId'] : '';
      // 只挡"本机刚发出"的那条实例（按 Send 返回的 MsgSeq），不按发送者工号：
      // 同一工号在两台机器登录时，A 机发的消息 B 机必须能看到。
      if (this.locallySentSeq.get(groupId)?.has(seq) === true) continue;
      const text = typeof raw['text'] === 'string' ? raw['text'] : '';
      if (!text) continue; // 图片/文件暂不进文本气泡
      const message: ImMessage = {
        id: typeof raw['msgId'] === 'string' ? raw['msgId'] : `${groupId}-${seq}`,
        conversationId: key,
        senderId,
        kind: 'text',
        body: text,
        createdAt: num(raw['eventTime'], this.now()),
      };
      this.emit(message);
    }
    // 腾讯 group_msg_get_simple 的 LastMsgSeq 实测不生效，用本批最大 SEQ 推进游标
    if (maxSeq >= 0) this.cursors.set(groupId, maxSeq);
  }

  /** 测试/排障用：重置某群游标。 */
  resetCursor(groupId: string): void {
    this.cursors.delete(groupId);
  }

  private emit(message: ImMessage): void {
    for (const listener of this.listeners) listener(message);
  }

  dispose(): void {
    if (this.cancelPoll !== null) {
      this.cancelPoll();
      this.cancelPoll = null;
    }
    this.listeners.clear();
  }
}

export function createHttpImBridge(options: HttpImBridgeOptions = {}): HttpImBridge {
  return new HttpImBridge(options);
}
