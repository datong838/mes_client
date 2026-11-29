/* ------------------------------------------------------------------ *
 * client/shared/api-client/index.ts —— 前端统一 HTTP 客户端
 *
 * 【修复件说明】supervisor 2026-11-28 补齐，非 swarm 出码产物。
 * 原因：两个页面用**动态 import** 各自引了一个从未产出的模块：
 *   - pages/d/periodClose  → client/shared/api-client/index.js（本文件）
 *   - pages/d/quotation    → packages/api-client/src/index.js（再导出本文件）
 * 两处都是 `await import(...)` + 失败回退，所以单卡 G0 完全看不出来。
 * 实现：最小 fetch 封装（get/post/put/del），错误统一抛 ApiClientError，
 *      不内置重试与鉴权——鉴权由调用方通过 headers 注入。
 * ------------------------------------------------------------------ */

export interface ApiClientOptions {
  baseUrl?: string;
  headers?: Record<string, string>;
  fetchImpl?: typeof fetch;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.body = body;
  }
}

export interface ApiClient {
  /**
   * GET，`query` 会序列化到 URL。
   *
   * 2026-11-29 M4 实测：此前签名只有 `path`，但页面全都调 `client.get(url, {filters})`
   * → 第二参被静默丢弃，过滤条件从前端一路丢到后端（表现为"筛选不生效"）。
   * 这里补上 `query`，并跳过 undefined / 空串 / null，避免发出 `?status=undefined`。
   */
  get<T>(path: string, query?: Record<string, unknown>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  put<T>(path: string, body?: unknown): Promise<T>;
  del<T>(path: string): Promise<T>;
}

function buildQuery(query?: Record<string, unknown>): string {
  if (query === undefined) return '';
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    sp.append(k, String(v));
  }
  const s = sp.toString();
  return s === '' ? '' : `?${s}`;
}

export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  const baseUrl = (options.baseUrl ?? '').replace(/\/+$/, '');
  const doFetch = options.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined);

  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    if (!doFetch) {
      throw new ApiClientError(0, 'fetch 不可用（请在浏览器或注入 fetchImpl）', null);
    }
    const url = path.startsWith('http') ? path : `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
    const res = await doFetch(url, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(options.headers ?? {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

    const text = await res.text();
    let parsed: unknown = text;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    } else {
      parsed = null;
    }

    if (!res.ok) {
      const message = `请求失败 ${res.status} ${method} ${path}`;
      throw new ApiClientError(res.status, message, parsed);
    }
    return parsed as T;
  }

  return {
    get: <T,>(path: string, query?: Record<string, unknown>) => request<T>('GET', `${path}${buildQuery(query)}`),
    post: <T,>(path: string, body?: unknown) => request<T>('POST', path, body),
    put: <T,>(path: string, body?: unknown) => request<T>('PUT', path, body),
    del: <T,>(path: string) => request<T>('DELETE', path),
  };
}

export default createApiClient;
