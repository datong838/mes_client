import { describe, it, expect, vi } from 'vitest';
import {
  AluminiumPriceError,
  createHttpAluminiumPriceApi,
  validateQuery,
  type AluminiumPriceApi,
  type AluminiumPricePage as PricePage,
} from './aluminiumPrice.js';

function makePage(overrides: Partial<PricePage> = {}): PricePage {
  return {
    items: [
      {
        id: 'r1',
        tradeDate: '2024-05-10',
        market: '长江有色',
        spec: 'A00',
        price: 20350.5,
        change: 120.25,
        updatedAt: '2024-05-10T08:00:00.000Z',
      },
    ],
    total: 1,
    page: 1,
    pageSize: 20,
    ...overrides,
  };
}

describe('validateQuery', () => {
  it('正常路径：补齐默认分页参数', () => {
    const q = validateQuery({ market: '长江有色', spec: 'A00' });
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
    expect(q.market).toBe('长江有色');
  });

  it('参数非法：page/pageSize/日期区间', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(AluminiumPriceError);
    expect(() => validateQuery({ pageSize: 0 })).toThrowError(AluminiumPriceError);
    expect(() => validateQuery({ pageSize: 999 })).toThrowError(AluminiumPriceError);
    expect(() => validateQuery({ from: '2024/05/10' })).toThrowError(AluminiumPriceError);
    expect(() => validateQuery({ from: '2024-05-11', to: '2024-05-10' })).toThrowError(AluminiumPriceError);
    expect(() => validateQuery({ market: '   ' })).toThrowError(AluminiumPriceError);
  });

  it('重复提交（幂等）：相同入参校验结果一致', () => {
    const input = { market: '长江有色', spec: 'A00', page: 2, pageSize: 10 } as const;
    const a = validateQuery(input);
    const b = validateQuery(input);
    expect(a).toEqual(b);
  });
});

describe('createHttpAluminiumPriceApi', () => {
  it('正常路径：请求真实 API 并解析响应', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify(makePage()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const api = createHttpAluminiumPriceApi('http://localhost:3000/', fetchMock);
    const page = await api.list({ market: '长江有色', page: 1, pageSize: 20 });
    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.price).toBe(20350.5);
    const calledUrl = (fetchMock as unknown as { mock: { calls: unknown[][] } }).mock.calls[0]?.[0] as string;
    expect(calledUrl).toContain('/api/tnet/page/aluminiumPrice');
    expect(calledUrl).toContain('market=' + encodeURIComponent('长江有色'));
  });

  it('参数非法：不发起请求直接抛 INVALID_QUERY', async () => {
    const fetchMock = vi.fn() as unknown as typeof fetch;
    const api = createHttpAluminiumPriceApi('http://localhost:3000', fetchMock);
    await expect(api.list({ page: -1 })).rejects.toMatchObject({ code: 'INVALID_QUERY' });
    expect((fetchMock as unknown as { mock: { calls: unknown[][] } }).mock.calls).toHaveLength(0);
  });

  it('重复提交（幂等）：相同查询返回一致结果', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify(makePage()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const api: AluminiumPriceApi = createHttpAluminiumPriceApi('http://localhost:3000', fetchMock);
    const first = await api.list({ page: 1, pageSize: 20 });
    const second = await api.list({ page: 1, pageSize: 20 });
    expect(second).toEqual(first);
  });

  it('服务端错误：非 2xx 抛 SERVER_ERROR', async () => {
    const fetchMock = vi.fn(async () => new Response('boom', { status: 500 })) as unknown as typeof fetch;
    const api = createHttpAluminiumPriceApi('http://localhost:3000', fetchMock);
    await expect(api.list({})).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });
});
