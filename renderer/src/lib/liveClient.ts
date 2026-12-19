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
import { toBusinessError, httpStatusText } from './errorCopy';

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
    // H14 方案 §3.2：不把原始报文塞进错误文本；先取服务端 message 翻业务话，取不到给状态说明。
    // 原始 text 只进控制台（诊断用）。
    console.debug('[liveClient] 请求失败', res.status, text.slice(0, 500));
    let msg = '';
    try {
      const payload = JSON.parse(text) as { message?: unknown; error?: unknown };
      const m = payload?.message ?? payload?.error;
      if (typeof m === 'string') msg = m;
    } catch {
      /* 非 JSON 响应走状态说明 */
    }
    throw new Error(msg ? toBusinessError(msg) : `请求未成功（${httpStatusText(res.status)}）`);
  }
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    console.debug('[liveClient] 响应非 JSON', text.slice(0, 200));
    throw new Error('系统返回内容无法识别，请稍后重试');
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
