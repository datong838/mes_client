/**
 * MRP-MES 桌面壳 IPC 契约（TNET / desktop 域，API: D1.shell）
 *
 * 本文件不 import 任何 Electron / Node 内建模块，因此可被主进程、预加载脚本
 * 以及 vitest 单测共享（单测见 ipc-contract.test.ts）。
 * 所有对外暴露的错误码均为稳定契约，renderer 依赖它们做分支处理。
 */

/** shell 契约版本号，随契约变更递增 */
export const SHELL_VERSION = '1.0.0';

/** IPC 通道名（main.ts 与 preload.ts 必须保持一致） */
export const SHELL_CHANNELS = {
  ping: 'mes:shell:ping',
  getInfo: 'mes:shell:get-info',
  openExternal: 'mes:shell:open-external',
  windowControl: 'mes:shell:window-control',
} as const;

export type ShellChannel = (typeof SHELL_CHANNELS)[keyof typeof SHELL_CHANNELS];

/** 统一错误码 */
export type ShellErrorCode =
  | 'E_INVALID_ARGUMENT'
  | 'E_UNSUPPORTED_SCHEME'
  | 'E_WINDOW_NOT_FOUND'
  | 'E_INTERNAL';

export interface ShellSuccess<T> {
  ok: true;
  data: T;
}

export interface ShellFailure {
  ok: false;
  code: ShellErrorCode;
  message: string;
}

export type ShellResult<T> = ShellSuccess<T> | ShellFailure;

/** 业务异常：由 handler 统一转换为 ShellFailure，避免异常穿透 IPC 边界 */
export class ShellError extends Error {
  readonly code: ShellErrorCode;

  constructor(code: ShellErrorCode, message: string) {
    super(message);
    this.name = 'ShellError';
    this.code = code;
    Object.setPrototypeOf(this, ShellError.prototype);
  }
}

export function ok<T>(data: T): ShellSuccess<T> {
  return { ok: true, data };
}

export function fail(code: ShellErrorCode, message: string): ShellFailure {
  return { ok: false, code, message };
}

const MAX_REQUEST_ID_LENGTH = 128;
const MAX_URL_LENGTH = 2048;
const MAX_CACHED_REQUESTS = 256;

const ALLOWED_PROTOCOLS: ReadonlySet<string> = new Set(['http:', 'https:', 'mailto:']);

function asRecord(payload: unknown, field: string): Record<string, unknown> {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new ShellError('E_INVALID_ARGUMENT', `${field} 必须是对象`);
  }
  return payload as Record<string, unknown>;
}

/* ------------------------------------------------------------------ */
/* ping                                                                */
/* ------------------------------------------------------------------ */

export interface PingRequest {
  requestId: string;
}

export interface PingResponse {
  requestId: string;
  pong: true;
  shell: 'desktop';
  version: string;
  timestamp: number;
}

/** 校验 ping 入参；requestId 可省略（省略时不参与幂等去重） */
export function parsePingRequest(payload: unknown): PingRequest {
  if (payload === undefined || payload === null) {
    return { requestId: '' };
  }
  const record = asRecord(payload, 'ping.payload');
  const raw = record.requestId;
  if (raw === undefined || raw === null) {
    return { requestId: '' };
  }
  if (typeof raw !== 'string') {
    throw new ShellError('E_INVALID_ARGUMENT', 'requestId 必须是字符串');
  }
  const requestId = raw.trim();
  if (requestId.length > MAX_REQUEST_ID_LENGTH) {
    throw new ShellError('E_INVALID_ARGUMENT', `requestId 长度不能超过 ${MAX_REQUEST_ID_LENGTH}`);
  }
  return { requestId };
}

/**
 * ping 业务服务：相同 requestId 的重复提交返回首次结果（幂等），
 * 避免 renderer 重试时拿到不同的 timestamp。
 */
export class PingService {
  private readonly cache = new Map<string, PingResponse>();
  private readonly now: () => number;

  constructor(now: () => number = () => Date.now()) {
    this.now = now;
  }

  handle(payload: unknown): ShellResult<PingResponse> {
    try {
      const { requestId } = parsePingRequest(payload);
      if (requestId !== '') {
        const cached = this.cache.get(requestId);
        if (cached !== undefined) {
          return ok(cached);
        }
      }
      const response: PingResponse = {
        requestId,
        pong: true,
        shell: 'desktop',
        version: SHELL_VERSION,
        timestamp: this.now(),
      };
      if (requestId !== '') {
        this.remember(requestId, response);
      }
      return ok(response);
    } catch (error) {
      if (error instanceof ShellError) {
        return fail(error.code, error.message);
      }
      return fail('E_INTERNAL', error instanceof Error ? error.message : '未知错误');
    }
  }

  private remember(requestId: string, response: PingResponse): void {
    if (this.cache.size >= MAX_CACHED_REQUESTS) {
      const oldest = this.cache.keys().next();
      if (!oldest.done) {
        this.cache.delete(oldest.value);
      }
    }
    this.cache.set(requestId, response);
  }
}

/* ------------------------------------------------------------------ */
/* openExternal                                                        */
/* ------------------------------------------------------------------ */

export interface OpenExternalRequest {
  url: string;
}

export interface OpenExternalResponse {
  url: string;
  opened: true;
}

/** 校验外链入参：仅允许 http / https / mailto，其它协议一律拒绝 */
export function parseOpenExternalRequest(payload: unknown): OpenExternalRequest {
  const record = asRecord(payload, 'openExternal.payload');
  const raw = record.url;
  if (typeof raw !== 'string') {
    throw new ShellError('E_INVALID_ARGUMENT', 'url 必须是字符串');
  }
  const url = raw.trim();
  if (url.length === 0) {
    throw new ShellError('E_INVALID_ARGUMENT', 'url 不能为空');
  }
  if (url.length > MAX_URL_LENGTH) {
    throw new ShellError('E_INVALID_ARGUMENT', `url 长度不能超过 ${MAX_URL_LENGTH}`);
  }
  const separatorIndex = url.indexOf(':');
  if (separatorIndex <= 0) {
    throw new ShellError('E_INVALID_ARGUMENT', 'url 必须是带协议的绝对地址');
  }
  const scheme = url.slice(0, separatorIndex).toLowerCase();
  if (!/^[a-z][a-z0-9+.-]*$/.test(scheme)) {
    throw new ShellError('E_INVALID_ARGUMENT', 'url 协议格式非法');
  }
  const protocol = `${scheme}:`;
  if (!ALLOWED_PROTOCOLS.has(protocol)) {
    throw new ShellError('E_UNSUPPORTED_SCHEME', `不支持的协议: ${protocol}`);
  }
  if (protocol !== 'mailto:') {
    const rest = url.slice(protocol.length);
    if (!rest.startsWith('//') || rest.length <= 2) {
      throw new ShellError('E_INVALID_ARGUMENT', 'url 缺少主机部分');
    }
  }
  return { url };
}

/* ------------------------------------------------------------------ */
/* windowControl                                                       */
/* ------------------------------------------------------------------ */

export const WINDOW_ACTIONS = ['minimize', 'maximize', 'unmaximize', 'close'] as const;

export type WindowAction = (typeof WINDOW_ACTIONS)[number];

export interface WindowControlRequest {
  action: WindowAction;
}

export interface WindowControlResponse {
  action: WindowAction;
  applied: true;
}

export function parseWindowControlRequest(payload: unknown): WindowControlRequest {
  const record = asRecord(payload, 'windowControl.payload');
  const raw = record.action;
  if (typeof raw !== 'string') {
    throw new ShellError('E_INVALID_ARGUMENT', 'action 必须是字符串');
  }
  const action = raw.trim().toLowerCase();
  if (!(WINDOW_ACTIONS as readonly string[]).includes(action)) {
    throw new ShellError('E_INVALID_ARGUMENT', `不支持的窗口操作: ${raw}`);
  }
  return { action: action as WindowAction };
}

/* ------------------------------------------------------------------ */
/* getInfo                                                             */
/* ------------------------------------------------------------------ */

export interface ShellInfoResponse {
  name: string;
  version: string;
  shellVersion: string;
  platform: string;
  arch: string;
  versions: Record<string, string>;
  startedAt: number;
}
