import { randomUUID } from 'node:crypto';

export type NotifyLevel = 'info' | 'success' | 'warning' | 'error';

export type NotifyErrorCode =
  | 'INVALID_PAYLOAD'
  | 'DUPLICATE_NOTIFY'
  | 'NOTIFY_FAILED'
  | 'TRAY_FAILED';

export interface NotifyError {
  code: NotifyErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export interface NotifyPayload {
  /** 幂等键：同一 id 重复提交返回首次结果 */
  id?: string;
  title: string;
  body?: string;
  level?: NotifyLevel;
  /** 毫秒，<=0 表示常驻 */
  timeoutMs?: number;
  silent?: boolean;
  /** 是否同时更新托盘提示 */
  updateTray?: boolean;
}

export interface NotifyResponse {
  id: string;
  title: string;
  body: string;
  level: NotifyLevel;
  timeoutMs: number;
  silent: boolean;
  deliveredAt: number;
  duplicate: boolean;
}

export type NotifyResult = NotifyResponse;

export interface TrayState {
  tooltip: string;
  level: NotifyLevel;
  updatedAt: number;
}

export interface NotifyDeps {
  /** 系统通知投递器，返回是否成功 */
  showNotification?: (payload: {
    title: string;
    body: string;
    level: NotifyLevel;
    timeoutMs: number;
    silent: boolean;
  }) => boolean | Promise<boolean>;
  /** 托盘更新器 */
  setTray?: (state: TrayState) => void | Promise<void>;
  /** 时钟注入，便于测试 */
  now?: () => number;
  /** id 生成器注入 */
  newId?: () => string;
}

export interface NotifyService {
  notify(payload: NotifyPayload): Promise<NotifyResult>;
  getTray(): TrayState | null;
  listDelivered(): NotifyResponse[];
}

export interface HandlerResult<T> {
  ok: boolean;
  data?: T;
  error?: NotifyError;
}

export interface IpcRequest {
  channel: string;
  payload?: unknown;
}

export interface IpcExtension {
  namespace: string;
  channels: string[];
  handle(request: IpcRequest): Promise<HandlerResult<unknown>>;
}

const LEVELS: readonly NotifyLevel[] = ['info', 'success', 'warning', 'error'];

function isNotifyLevel(value: unknown): value is NotifyLevel {
  return typeof value === 'string' && (LEVELS as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function makeError(code: NotifyErrorCode, message: string, details?: Record<string, unknown>): NotifyError {
  return details === undefined ? { code, message } : { code, message, details };
}

/**
 * 校验通知入参。成功返回规范化后的 payload，失败返回 HandlerResult 包装的错误。
 */
export function validateNotifyPayload(input: unknown): NotifyPayload | HandlerResult<NotifyResult> {
  if (!isRecord(input)) {
    return { ok: false, error: makeError('INVALID_PAYLOAD', 'payload must be an object') };
  }

  const rawTitle = input['title'];
  if (typeof rawTitle !== 'string' || rawTitle.trim().length === 0) {
    return { ok: false, error: makeError('INVALID_PAYLOAD', 'title is required and must be a non-empty string') };
  }

  const rawBody = input['body'];
  if (rawBody !== undefined && typeof rawBody !== 'string') {
    return { ok: false, error: makeError('INVALID_PAYLOAD', 'body must be a string when provided') };
  }

  const rawLevel = input['level'];
  if (rawLevel !== undefined && !isNotifyLevel(rawLevel)) {
    return {
      ok: false,
      error: makeError('INVALID_PAYLOAD', 'level must be one of info|success|warning|error', { level: rawLevel }),
    };
  }

  const rawTimeout = input['timeoutMs'];
  if (rawTimeout !== undefined && (typeof rawTimeout !== 'number' || !Number.isFinite(rawTimeout))) {
    return { ok: false, error: makeError('INVALID_PAYLOAD', 'timeoutMs must be a finite number') };
  }

  const rawSilent = input['silent'];
  if (rawSilent !== undefined && typeof rawSilent !== 'boolean') {
    return { ok: false, error: makeError('INVALID_PAYLOAD', 'silent must be a boolean') };
  }

  const rawUpdateTray = input['updateTray'];
  if (rawUpdateTray !== undefined && typeof rawUpdateTray !== 'boolean') {
    return { ok: false, error: makeError('INVALID_PAYLOAD', 'updateTray must be a boolean') };
  }

  const rawId = input['id'];
  if (rawId !== undefined && (typeof rawId !== 'string' || rawId.trim().length === 0)) {
    return { ok: false, error: makeError('INVALID_PAYLOAD', 'id must be a non-empty string when provided') };
  }

  const payload: NotifyPayload = {
    title: rawTitle.trim(),
    body: typeof rawBody === 'string' ? rawBody : '',
    level: isNotifyLevel(rawLevel) ? rawLevel : 'info',
    timeoutMs: typeof rawTimeout === 'number' ? rawTimeout : 5000,
    silent: typeof rawSilent === 'boolean' ? rawSilent : false,
    updateTray: typeof rawUpdateTray === 'boolean' ? rawUpdateTray : true,
  };
  if (typeof rawId === 'string') {
    payload.id = rawId;
  }
  return payload;
}

function isValidationFailure(
  value: NotifyPayload | HandlerResult<NotifyResult>,
): value is HandlerResult<NotifyResult> {
  return (value as { ok?: unknown }).ok === false;
}

/**
 * 创建通知服务：负责幂等、投递、托盘状态维护。
 */
export function createNotifyService(deps: NotifyDeps = {}): NotifyService {
  const now = deps.now ?? (() => Date.now());
  const newId = deps.newId ?? (() => randomUUID());
  const delivered = new Map<string, NotifyResponse>();
  let tray: TrayState | null = null;

  async function deliver(payload: NotifyPayload): Promise<NotifyResult> {
    const id = payload.id ?? newId();
    const existing = delivered.get(id);
    if (existing !== undefined) {
      return { ...existing, duplicate: true };
    }

    const level: NotifyLevel = payload.level ?? 'info';
    const body = payload.body ?? '';
    const timeoutMs = payload.timeoutMs ?? 5000;
    const silent = payload.silent ?? false;

    if (deps.showNotification !== undefined) {
      const shown = await deps.showNotification({ title: payload.title, body, level, timeoutMs, silent });
      if (!shown) {
        throw makeError('NOTIFY_FAILED', 'system notification was rejected', { id });
      }
    }

    const response: NotifyResponse = {
      id,
      title: payload.title,
      body,
      level,
      timeoutMs,
      silent,
      deliveredAt: now(),
      duplicate: false,
    };
    delivered.set(id, response);

    if (payload.updateTray !== false) {
      const nextTray: TrayState = {
        tooltip: body.length > 0 ? `${payload.title}: ${body}` : payload.title,
        level,
        updatedAt: response.deliveredAt,
      };
      if (deps.setTray !== undefined) {
        await deps.setTray(nextTray);
      }
      tray = nextTray;
    }

    return response;
  }

  return {
    async notify(payload: NotifyPayload): Promise<NotifyResult> {
      return deliver(payload);
    },
    getTray(): TrayState | null {
      return tray;
    },
    listDelivered(): NotifyResponse[] {
      return Array.from(delivered.values());
    },
  };
}

function isNotifyError<T>(value: T | NotifyError): value is NotifyError {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { code?: unknown }).code === 'string' &&
    typeof (value as { message?: unknown }).message === 'string'
  );
}

/**
 * 创建 IPC 扩展点：把 D4.notify 挂到 T-D1-shell 的 IPC 契约上。
 */
export function createNotifyIpcExtension(deps: NotifyDeps = {}): IpcExtension {
  const service = createNotifyService(deps);

  return {
    namespace: 'D4.notify',
    channels: ['D4.notify.show', 'D4.notify.tray', 'D4.notify.list'],
    async handle(request: IpcRequest): Promise<HandlerResult<unknown>> {
      if (!isRecord(request) || typeof request.channel !== 'string') {
        return { ok: false, error: makeError('INVALID_PAYLOAD', 'request must contain a string channel') };
      }

      switch (request.channel) {
        case 'D4.notify.show': {
          const validated = validateNotifyPayload(request.payload);
          if (isValidationFailure(validated)) {
            return validated;
          }
          try {
            const result = await service.notify(validated);
            return { ok: true, data: result };
          } catch (err) {
            if (isNotifyError(err)) {
              return { ok: false, error: err };
            }
            return {
              ok: false,
              error: makeError('NOTIFY_FAILED', err instanceof Error ? err.message : 'unknown notify failure'),
            };
          }
        }
        case 'D4.notify.tray': {
          const state = service.getTray();
          if (state === null) {
            return { ok: false, error: makeError('TRAY_FAILED', 'tray has not been initialized') };
          }
          return { ok: true, data: state };
        }
        case 'D4.notify.list': {
          return { ok: true, data: service.listDelivered() };
        }
        default:
          return {
            ok: false,
            error: makeError('INVALID_PAYLOAD', `unknown channel: ${request.channel}`, { channel: request.channel }),
          };
      }
    },
  };
}
