import { randomUUID } from 'node:crypto';

export type Result<T, E = OfflineError> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export type OfflineErrorCode =
  | 'INVALID_REQUEST'
  | 'NOT_WHITELISTED'
  | 'QUEUE_FULL'
  | 'REPLAY_FAILED'
  | 'EXECUTOR_MISSING'
  | 'DUPLICATE_REQUEST';

export interface OfflineError {
  code: OfflineErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export interface OfflineRequest {
  /** 逻辑通道名，例如 'file.read' */
  channel: string;
  /** 请求负载，需可 JSON 序列化 */
  payload?: unknown;
  /** 幂等键；缺省时由 bridge 生成 */
  requestId?: string;
  /** 入队时间戳（ms），缺省由 bridge 填充 */
  createdAt?: number;
}

export interface QueuedRequest {
  requestId: string;
  channel: string;
  payload?: unknown;
  createdAt: number;
  attempts: number;
}

export type ReplayOutcome =
  | { requestId: string; status: 'replayed'; result: unknown }
  | { requestId: string; status: 'failed'; error: OfflineError }
  | { requestId: string; status: 'skipped'; reason: string };

export interface ReplayReport {
  total: number;
  replayed: number;
  failed: number;
  skipped: number;
  outcomes: ReplayOutcome[];
  remaining: QueuedRequest[];
}

export type ReplayExecutor = (
  request: QueuedRequest,
) => Promise<Result<unknown>> | Result<unknown>;

export interface OfflineBridgeOptions {
  /** 允许离线排队的通道白名单；为空表示全部拒绝 */
  whitelist?: string[];
  /** 队列上限，默认 100 */
  maxQueueSize?: number;
  /** 重放执行器；未提供时 replay 返回 EXECUTOR_MISSING */
  executor?: ReplayExecutor;
  /** 自定义 id 生成器 */
  newId?: () => string;
  /** 自定义时钟 */
  now?: () => number;
}

export interface OfflineBridge {
  /** 当前是否离线 */
  isOffline(): boolean;
  /** 切换在线状态；返回切换后的状态 */
  setOffline(offline: boolean): boolean;
  /** 提交请求：在线直接执行，离线入队 */
  submit(request: OfflineRequest): Promise<Result<unknown>>;
  /** 仅入队（离线缓存） */
  enqueue(request: OfflineRequest): Result<QueuedRequest>;
  /** 查看队列快照 */
  pending(): QueuedRequest[];
  /** 队列长度 */
  size(): number;
  /** 清空队列 */
  clear(): void;
  /** 重放队列 */
  replay(): Promise<Result<ReplayReport>>;
  /** 判断通道是否在白名单内 */
  isWhitelisted(channel: string): boolean;
}

function isOfflineError<T>(v: T | OfflineError): v is OfflineError {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as { code?: unknown }).code === 'string' &&
    typeof (v as { message?: unknown }).message === 'string'
  );
}

function makeError(
  code: OfflineErrorCode,
  message: string,
  details?: Record<string, unknown>,
): OfflineError {
  const err: OfflineError = { code, message };
  if (details !== undefined) {
    err.details = details;
  }
  return err;
}

function validateRequest(request: OfflineRequest): OfflineError | null {
  if (request == null || typeof request !== 'object') {
    return makeError('INVALID_REQUEST', 'request must be an object');
  }
  if (typeof request.channel !== 'string' || request.channel.trim() === '') {
    return makeError('INVALID_REQUEST', 'channel must be a non-empty string');
  }
  if (request.requestId !== undefined && typeof request.requestId !== 'string') {
    return makeError('INVALID_REQUEST', 'requestId must be a string when provided');
  }
  if (request.requestId !== undefined && request.requestId.trim() === '') {
    return makeError('INVALID_REQUEST', 'requestId must not be empty');
  }
  if (request.createdAt !== undefined && typeof request.createdAt !== 'number') {
    return makeError('INVALID_REQUEST', 'createdAt must be a number when provided');
  }
  return null;
}

export function createOfflineBridge(options: OfflineBridgeOptions = {}): OfflineBridge {
  const whitelist = new Set<string>(options.whitelist ?? []);
  const maxQueueSize = options.maxQueueSize ?? 100;
  const newId: () => string = options.newId ?? (() => randomUUID());
  const now: () => number = options.now ?? (() => Date.now());
  const executor: ReplayExecutor | undefined = options.executor;

  let offline = false;
  const queue: QueuedRequest[] = [];
  const seenIds = new Set<string>();

  function isWhitelisted(channel: string): boolean {
    return whitelist.has(channel);
  }

  function enqueue(request: OfflineRequest): Result<QueuedRequest> {
    const invalid = validateRequest(request);
    if (invalid !== null) {
      return { ok: false, error: invalid };
    }
    if (!isWhitelisted(request.channel)) {
      return {
        ok: false,
        error: makeError('NOT_WHITELISTED', `channel not whitelisted: ${request.channel}`, {
          channel: request.channel,
        }),
      };
    }
    const requestId = request.requestId ?? newId();
    if (seenIds.has(requestId)) {
      return {
        ok: false,
        error: makeError('DUPLICATE_REQUEST', `duplicate requestId: ${requestId}`, {
          requestId,
        }),
      };
    }
    if (queue.length >= maxQueueSize) {
      return {
        ok: false,
        error: makeError('QUEUE_FULL', 'offline queue is full', {
          maxQueueSize,
        }),
      };
    }
    const item: QueuedRequest = {
      requestId,
      channel: request.channel,
      createdAt: request.createdAt ?? now(),
      attempts: 0,
    };
    if (request.payload !== undefined) {
      item.payload = request.payload;
    }
    queue.push(item);
    seenIds.add(requestId);
    return { ok: true, value: item };
  }

  async function runExecutor(item: QueuedRequest): Promise<Result<unknown>> {
    if (executor === undefined) {
      return {
        ok: false,
        error: makeError('EXECUTOR_MISSING', 'no replay executor configured'),
      };
    }
    try {
      const raw = await executor(item);
      if (raw == null || typeof raw !== 'object' || typeof (raw as { ok?: unknown }).ok !== 'boolean') {
        return {
          ok: false,
          error: makeError('REPLAY_FAILED', 'executor returned malformed result', {
            requestId: item.requestId,
          }),
        };
      }
      return raw;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      return {
        ok: false,
        error: makeError('REPLAY_FAILED', message, { requestId: item.requestId }),
      };
    }
  }

  async function submit(request: OfflineRequest): Promise<Result<unknown>> {
    const invalid = validateRequest(request);
    if (invalid !== null) {
      return { ok: false, error: invalid };
    }
    if (!isWhitelisted(request.channel)) {
      return {
        ok: false,
        error: makeError('NOT_WHITELISTED', `channel not whitelisted: ${request.channel}`, {
          channel: request.channel,
        }),
      };
    }
    if (offline) {
      const queued = enqueue(request);
      if (!queued.ok) {
        return { ok: false, error: queued.error };
      }
      return { ok: true, value: { queued: true, requestId: queued.value.requestId } };
    }
    const requestId = request.requestId ?? newId();
    if (seenIds.has(requestId)) {
      return {
        ok: false,
        error: makeError('DUPLICATE_REQUEST', `duplicate requestId: ${requestId}`, {
          requestId,
        }),
      };
    }
    const item: QueuedRequest = {
      requestId,
      channel: request.channel,
      createdAt: request.createdAt ?? now(),
      attempts: 0,
    };
    if (request.payload !== undefined) {
      item.payload = request.payload;
    }
    const result = await runExecutor(item);
    if (result.ok) {
      seenIds.add(requestId);
    }
    return result;
  }

  async function replay(): Promise<Result<ReplayReport>> {
    if (executor === undefined) {
      return {
        ok: false,
        error: makeError('EXECUTOR_MISSING', 'no replay executor configured'),
      };
    }
    const snapshot = queue.slice();
    const outcomes: ReplayOutcome[] = [];
    const remaining: QueuedRequest[] = [];
    let replayed = 0;
    let failed = 0;
    let skipped = 0;

    for (const item of snapshot) {
      item.attempts += 1;
      const result = await runExecutor(item);
      if (result.ok) {
        replayed += 1;
        outcomes.push({ requestId: item.requestId, status: 'replayed', result: result.value });
      } else {
        const err = result.error;
        if (isOfflineError(err)) {
          failed += 1;
          outcomes.push({ requestId: item.requestId, status: 'failed', error: err });
          remaining.push(item);
        } else {
          skipped += 1;
          outcomes.push({
            requestId: item.requestId,
            status: 'skipped',
            reason: 'unknown error shape',
          });
          remaining.push(item);
        }
      }
    }

    queue.length = 0;
    for (const item of remaining) {
      queue.push(item);
    }

    return {
      ok: true,
      value: {
        total: snapshot.length,
        replayed,
        failed,
        skipped,
        outcomes,
        remaining: remaining.map((r) => ({ ...r })),
      },
    };
  }

  return {
    isOffline(): boolean {
      return offline;
    },
    setOffline(next: boolean): boolean {
      offline = next === true;
      return offline;
    },
    submit,
    enqueue,
    pending(): QueuedRequest[] {
      return queue.map((item) => ({ ...item }));
    },
    size(): number {
      return queue.length;
    },
    clear(): void {
      queue.length = 0;
    },
    replay,
    isWhitelisted,
  };
}
