/**
 * 真服务客户端适配器
 *
 * 背景（2026-12-03）：页面是从视觉原型转写的，props 里要求注入一个「客户端」，
 * 各自定义了 `InventoryApiClient` / `HttpClientLike` / `ApiClient` / `TypedHttpClient`
 * 等不同的接口名，但运行时形状其实一致：get(path, query?) / post(path, body?)。
 * 这里提供一份实现，路由接线时按各自的类型断言传入即可，不改页面代码。
 *
 * 路径约定：
 *   - 页面里写的 '/api/tnet/page/inventory' 直接透传；
 *   - 页面里写的 'page/inventory' 补成 '/api/tnet/page/inventory'。
 */
export interface LiveClient {
  get<T>(path: string, query?: Record<string, unknown>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

function withQuery(path: string, query?: Record<string, unknown>): string {
  const base = path.startsWith('/api/') ? path : `/api/tnet/${path.replace(/^\/+/, '')}`;
  if (!query) return base;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    params.append(k, String(v));
  }
  const qs = params.toString();
  return qs ? `${base}${base.includes('?') ? '&' : '?'}${qs}` : base;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${text.slice(0, 160)}`);
  }
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`响应不是 JSON：${text.slice(0, 120)}`);
  }
}

export const liveClient: LiveClient = {
  get<T>(path: string, query?: Record<string, unknown>) {
    return request<T>(withQuery(path, query));
  },
  post<T>(path: string, body?: unknown) {
    return request<T>(withQuery(path), {
      method: 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  },
};
