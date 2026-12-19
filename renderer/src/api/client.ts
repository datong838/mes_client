/**
 * 类型化 HTTP 客户端（TNET / desktop 域）。
 *
 * 能力：
 * - 类型化请求：request<T>() 返回 Promise<T>
 * - 错误码：所有失败归一为 ApiError（见 errors.ts）
 * - 幂等 key：非 GET 请求自动生成 Idempotency-Key，可显式覆盖
 * - token 自动注入：从 tokenProvider 读取并写入 Authorization
 * - 401 登出：调用 onUnauthorized 回调
 * - 403 统一提示：调用 onForbidden 回调并抛出 FORBIDDEN 错误
 */

import { toBusinessError } from '../lib/errorCopy';
import {
  ApiError,
  FORBIDDEN_MESSAGE,
  UNAUTHORIZED_MESSAGE,
  codeFromStatus,
} from './errors.js';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  method?: HttpMethod;
  /** 查询参数，undefined/null 会被忽略 */
  query?: Record<string, string | number | boolean | undefined | null>;
  /** JSON 请求体 */
  body?: unknown;
  /** 额外请求头 */
  headers?: Record<string, string>;
  /** 幂等 key；非 GET 请求未提供时自动生成 */
  idempotencyKey?: string;
  /** 超时毫秒，默认取 client 配置 */
  timeoutMs?: number;
  /** 是否跳过 token 注入（如登录接口） */
  skipAuth?: boolean;
  /** 外部取消信号 */
  signal?: AbortSignal;
}

export interface ApiClientConfig {
  baseUrl: string;
  /** 返回当前 token；返回 null 表示未登录 */
  tokenProvider?: () => string | null | Promise<string | null>;
  /** 401 时调用（登出） */
  onUnauthorized?: (error: ApiError) => void | Promise<void>;
  /** 403 时调用（统一提示） */
  onForbidden?: (error: ApiError) => void | Promise<void>;
  /** 默认超时毫秒 */
  timeoutMs?: number;
  /** 自定义 fetch 实现（测试注入） */
  fetchImpl?: typeof fetch;
  /** 幂等 key 生成器（测试注入） */
  idempotencyKeyFactory?: () => string;
}

const DEFAULT_TIMEOUT_MS = 15_000;

function defaultIdempotencyKey(): string {
  const g = globalThis as { crypto?: { randomUUID?: () => string } };
  if (g.crypto && typeof g.crypto.randomUUID === 'function') {
    return g.crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function buildQuery(query: RequestOptions['query']): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    params.append(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

function joinUrl(baseUrl: string, path: string): string {
  const base = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${base}${suffix}`;
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new ApiError({
        code: 'PARSE_ERROR',
        message: '响应体不是合法 JSON',
        status: response.status,
        details: text,
      });
    }
  }
  return text;
}

function extractBizCode(payload: unknown): string | undefined {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    const candidate = record['code'] ?? record['errorCode'];
    if (typeof candidate === 'string') return candidate;
    if (typeof candidate === 'number') return String(candidate);
  }
  return undefined;
}

function extractMessage(payload: unknown, fallback: string): string {
  // H14 方案 §3.2：服务端 message 先过业务话映射（字段名/幂等键不外露）；code 字段另存 bizCode 供分支用
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    const candidate = record['message'] ?? record['error'];
    if (typeof candidate === 'string' && candidate.length > 0) return toBusinessError(candidate);
  }
  if (typeof payload === 'string' && payload.length > 0) return toBusinessError(payload);
  return fallback;
}

export class ApiClient {
  private readonly config: ApiClientConfig;
  private readonly fetchImpl: typeof fetch;
  private readonly idempotencyKeyFactory: () => string;

  constructor(config: ApiClientConfig) {
    if (!config.baseUrl || typeof config.baseUrl !== 'string') {
      throw new ApiError({ code: 'BAD_REQUEST', message: 'baseUrl 不能为空' });
    }
    this.config = config;
    const impl = config.fetchImpl ?? (globalThis.fetch as typeof fetch | undefined);
    if (!impl) {
      throw new ApiError({ code: 'UNKNOWN', message: '当前环境缺少 fetch 实现' });
    }
    this.fetchImpl = impl;
    this.idempotencyKeyFactory = config.idempotencyKeyFactory ?? defaultIdempotencyKey;
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    if (typeof path !== 'string' || path.length === 0) {
      throw new ApiError({ code: 'BAD_REQUEST', message: '请求路径不能为空' });
    }
    const method: HttpMethod = options.method ?? 'GET';
    const url = `${joinUrl(this.config.baseUrl, path)}${buildQuery(options.query)}`;

    const headers: Record<string, string> = { Accept: 'application/json', ...options.headers };

    if (!options.skipAuth && this.config.tokenProvider) {
      const token = await this.config.tokenProvider();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }

    let bodyInit: string | undefined;
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      bodyInit = JSON.stringify(options.body);
    }

    if (method !== 'GET') {
      headers['Idempotency-Key'] = options.idempotencyKey ?? this.idempotencyKeyFactory();
    }

    const timeoutMs = options.timeoutMs ?? this.config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onExternalAbort = (): void => controller.abort();
    if (options.signal) {
      if (options.signal.aborted) controller.abort();
      else options.signal.addEventListener('abort', onExternalAbort, { once: true });
    }

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        method,
        headers,
        body: bodyInit,
        signal: controller.signal,
      });
    } catch (err) {
      const aborted = controller.signal.aborted;
      throw new ApiError({
        code: aborted ? 'TIMEOUT' : 'NETWORK_ERROR',
        message: aborted ? `请求超时（${timeoutMs}ms）` : '网络请求失败',
        details: err,
        retryable: true,
      });
    } finally {
      clearTimeout(timer);
      if (options.signal) options.signal.removeEventListener('abort', onExternalAbort);
    }

    if (response.ok) {
      if (response.status === 204) return undefined as T;
      const payload = await parseBody(response);
      return payload as T;
    }

    const payload = await parseBody(response).catch(() => undefined);
    const code = codeFromStatus(response.status);
    const fallbackMessage =
      code === 'UNAUTHORIZED'
        ? UNAUTHORIZED_MESSAGE
        : code === 'FORBIDDEN'
          ? FORBIDDEN_MESSAGE
          : `请求失败（HTTP ${response.status}）`;

    const error = new ApiError({
      code,
      message: extractMessage(payload, fallbackMessage),
      status: response.status,
      bizCode: extractBizCode(payload),
      details: payload,
      retryable: code === 'SERVER_ERROR' || code === 'RATE_LIMITED',
    });

    if (code === 'UNAUTHORIZED' && this.config.onUnauthorized) {
      await this.config.onUnauthorized(error);
    }
    if (code === 'FORBIDDEN' && this.config.onForbidden) {
      await this.config.onForbidden(error);
    }

    throw error;
  }

  get<T>(path: string, options: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  post<T>(path: string, body?: unknown, options: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: 'POST', body });
  }

  put<T>(path: string, body?: unknown, options: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PUT', body });
  }

  patch<T>(path: string, body?: unknown, options: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PATCH', body });
  }

  delete<T>(path: string, options: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }
}

export function createApiClient(config: ApiClientConfig): ApiClient {
  return new ApiClient(config);
}
