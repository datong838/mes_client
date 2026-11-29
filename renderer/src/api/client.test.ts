import { describe, expect, it, vi } from 'vitest';
import { ApiClient, createApiClient } from './client.js';
import { ApiError, FORBIDDEN_MESSAGE, isApiError } from './errors.js';

interface FetchCall {
  url: string;
  init: RequestInit;
}

function makeFetch(handler: (call: FetchCall) => Response | Promise<Response>): {
  fetchImpl: typeof fetch;
  calls: FetchCall[];
} {
  const calls: FetchCall[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call: FetchCall = { url: String(input), init: init ?? {} };
    calls.push(call);
    return handler(call);
  }) as typeof fetch;
  return { fetchImpl, calls };
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('ApiClient', () => {
  it('正常路径：注入 token、序列化 body、返回类型化结果', async () => {
    const { fetchImpl, calls } = makeFetch(() => jsonResponse(200, { id: 't1', ok: true }));
    const client = createApiClient({
      baseUrl: 'https://api.example.com',
      tokenProvider: () => 'token-abc',
      fetchImpl,
      idempotencyKeyFactory: () => 'idem-fixed',
    });

    const result = await client.post<{ id: string; ok: boolean }>('/tasks', { name: 'demo' });

    expect(result).toEqual({ id: 't1', ok: true });
    expect(calls).toHaveLength(1);
    const headers = calls[0]!.init.headers as Record<string, string>;
    expect(calls[0]!.url).toBe('https://api.example.com/tasks');
    expect(headers['Authorization']).toBe('Bearer token-abc');
    expect(headers['Idempotency-Key']).toBe('idem-fixed');
    expect(calls[0]!.init.body).toBe(JSON.stringify({ name: 'demo' }));
  });

  it('参数非法：空路径与空 baseUrl 抛出 BAD_REQUEST', async () => {
    const { fetchImpl } = makeFetch(() => jsonResponse(200, {}));
    expect(() => new ApiClient({ baseUrl: '', fetchImpl })).toThrowError(ApiError);

    const client = createApiClient({ baseUrl: 'https://api.example.com', fetchImpl });
    await expect(client.get('')).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('重复提交（幂等）：相同幂等 key 透传，服务端可据此去重', async () => {
    const { fetchImpl, calls } = makeFetch(() => jsonResponse(200, { accepted: true }));
    const client = createApiClient({
      baseUrl: 'https://api.example.com',
      fetchImpl,
      idempotencyKeyFactory: () => 'auto-key',
    });

    await client.post('/orders', { amount: 1 }, { idempotencyKey: 'order-42' });
    await client.post('/orders', { amount: 1 }, { idempotencyKey: 'order-42' });

    const keys = calls.map((c) => (c.init.headers as Record<string, string>)['Idempotency-Key']);
    expect(keys).toEqual(['order-42', 'order-42']);
  });

  it('401 触发登出回调并抛出 UNAUTHORIZED', async () => {
    const { fetchImpl } = makeFetch(() => jsonResponse(401, { message: 'expired' }));
    const onUnauthorized = vi.fn();
    const client = createApiClient({
      baseUrl: 'https://api.example.com',
      fetchImpl,
      tokenProvider: () => 'stale',
      onUnauthorized,
    });

    await expect(client.get('/me')).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('403 触发统一提示回调并抛出 FORBIDDEN', async () => {
    const { fetchImpl } = makeFetch(() => jsonResponse(403, {}));
    const onForbidden = vi.fn();
    const client = createApiClient({
      baseUrl: 'https://api.example.com',
      fetchImpl,
      onForbidden,
    });

    const error = await client.get('/admin').catch((e: unknown) => e);
    expect(isApiError(error)).toBe(true);
    expect((error as ApiError).code).toBe('FORBIDDEN');
    expect((error as ApiError).message).toBe(FORBIDDEN_MESSAGE);
    expect(onForbidden).toHaveBeenCalledTimes(1);
  });
});
