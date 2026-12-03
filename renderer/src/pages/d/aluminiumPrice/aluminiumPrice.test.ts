import { describe, it, expect, vi } from 'vitest';
import {
  AluminiumPriceError,
  createHttpAluminiumPriceApi,
  validateQuery,
  type AluminiumPricePage as PricePage,
} from './aluminiumPrice.js';

function makePage(overrides: Partial<PricePage> = {}): PricePage {
  return {
    items: [
      {
        id: '20260807-1',
        date: '2026-08-07',
        topPrice: 23990,
        downPrice: 23970,
        spread: 20,
        platform: '长江有色',
        madeBy: '141005005',
      },
    ],
    total: 2931,
    page: 1,
    pageSize: 20,
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

describe('validateQuery', () => {
  it('正常路径：补齐默认分页参数', () => {
    expect(validateQuery({ page: 2, pageSize: 30 })).toEqual({ page: 2, pageSize: 30 });
  });

  it('参数非法：page/pageSize 越界抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0, pageSize: 20 })).toThrowError(AluminiumPriceError);
    expect(() => validateQuery({ page: 1, pageSize: 0 })).toThrowError(AluminiumPriceError);
    expect(() => validateQuery({ page: 1, pageSize: 500 })).toThrowError(AluminiumPriceError);
  });

  it('重复提交（幂等）：相同入参校验结果一致', () => {
    const a = validateQuery({ page: 3, pageSize: 50 });
    const b = validateQuery({ page: 3, pageSize: 50 });
    expect(a).toEqual(b);
  });
});

describe('createHttpAluminiumPriceApi', () => {
  it('正常路径：请求真实 API 并解析 items/total', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(makePage())) as unknown as typeof fetch;
    const api = createHttpAluminiumPriceApi('', fetchImpl);
    const page = await api.list({ page: 1, pageSize: 20 });
    const url = (fetchImpl as unknown as { mock: { calls: [string][] } }).mock.calls[0][0];
    expect(url).toContain('/api/tnet/page/aluminiumPrice');
    expect(url).toContain('pageSize=20');
    expect(page.items[0]?.topPrice).toBe(23990);
    expect(page.total).toBe(2931);
  });

  it('参数非法：不发起请求直接抛 INVALID_QUERY', async () => {
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    const api = createHttpAluminiumPriceApi('', fetchImpl);
    await expect(api.list({ page: 0, pageSize: 20 })).rejects.toBeInstanceOf(AluminiumPriceError);
    expect((fetchImpl as unknown as { mock: { calls: unknown[] } }).mock.calls.length).toBe(0);
  });

  it('服务端错误：非 2xx 抛 SERVER_ERROR', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({}, 500)) as unknown as typeof fetch;
    const api = createHttpAluminiumPriceApi('', fetchImpl);
    await expect(api.list({ page: 1, pageSize: 20 })).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });

  it('响应格式非法：items 不是数组时抛 SERVER_ERROR', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ total: 0 })) as unknown as typeof fetch;
    const api = createHttpAluminiumPriceApi('', fetchImpl);
    await expect(api.list({ page: 1, pageSize: 20 })).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });

  it('网络异常：fetch 抛错时归一成 NETWORK_ERROR', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof fetch;
    const api = createHttpAluminiumPriceApi('', fetchImpl);
    await expect(api.list({ page: 1, pageSize: 20 })).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
