import { describe, it, expect, vi } from 'vitest';
import {
  ApiError,
  ERROR_CODES,
  THEORETICAL_STOCK_API_PATH,
  fetchTheoreticalStock,
  validateQuery,
  type HttpClientLike,
  type TheoreticalStockPage,
} from './theoreticalStock.js';

function makePage(overrides?: Partial<TheoreticalStockPage>): TheoreticalStockPage {
  return {
    rows: [
      {
        id: 'r1',
        materialCode: 'M001',
        materialName: '螺丝',
        warehouseCode: 'WH01',
        warehouseName: '一号仓',
        unit: 'PCS',
        theoreticalQty: 100,
        actualQty: 98,
        diffQty: 2,
        updatedAt: '2024-01-01T00:00:00Z',
      },
    ],
    total: 1,
    page: 1,
    pageSize: 20,
    ...overrides,
  };
}

function makeClient(impl: HttpClientLike['get']): HttpClientLike {
  return { get: impl };
}

describe('validateQuery', () => {
  it('正常路径：合法参数通过校验并补全默认分页', () => {
    const res = validateQuery({ keyword: 'M001', warehouseCode: 'WH01' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.page).toBe(1);
      expect(res.value.pageSize).toBe(20);
      expect(res.value.keyword).toBe('M001');
    }
  });

  it('参数非法：page/pageSize 越界返回错误码', () => {
    const badPage = validateQuery({ page: 0 });
    expect(badPage.ok).toBe(false);
    if (!badPage.ok) {
      expect(badPage.error.code).toBe(ERROR_CODES.INVALID_QUERY);
    }
    const badSize = validateQuery({ pageSize: 999 });
    expect(badSize.ok).toBe(false);
    if (!badSize.ok) {
      expect(badSize.error.code).toBe(ERROR_CODES.INVALID_QUERY);
    }
  });

  it('参数非法：warehouseCode 格式错误', () => {
    const res = validateQuery({ warehouseCode: '非法 仓库!' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ERROR_CODES.INVALID_QUERY);
    }
  });
});

describe('fetchTheoreticalStock', () => {
  it('正常路径：调用真 API 路径并返回分页数据', async () => {
    const page = makePage();
    const get = vi.fn(async () => page);
    const client = makeClient(get as unknown as Parameters<typeof makeClient>[0]);
    const res = await fetchTheoreticalStock(client, { keyword: 'M001', page: 1, pageSize: 20 });
    expect(res.total).toBe(1);
    expect(res.rows[0]?.materialCode).toBe('M001');
    expect(get).toHaveBeenCalledTimes(1);
    const call = get.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(call[0]).toBe(THEORETICAL_STOCK_API_PATH);
    expect(call[1].page).toBe(1);
    expect(call[1].pageSize).toBe(20);
  });

  it('参数非法：不发起请求并抛出 INVALID_QUERY', async () => {
    const get = vi.fn(async () => makePage());
    const client = makeClient(get as unknown as Parameters<typeof makeClient>[0]);
    await expect(fetchTheoreticalStock(client, { page: -1 })).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_QUERY,
    });
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且请求参数相同', async () => {
    const page = makePage();
    const get = vi.fn(async () => page);
    const client = makeClient(get as unknown as Parameters<typeof makeClient>[0]);
    const q = { keyword: 'M001', warehouseCode: 'WH01', page: 1, pageSize: 20 };
    const first = await fetchTheoreticalStock(client, q);
    const second = await fetchTheoreticalStock(client, q);
    expect(second).toEqual(first);
    expect(get).toHaveBeenCalledTimes(2);
    const c0 = get.mock.calls[0] as unknown as [string, Record<string, unknown>];
    const c1 = get.mock.calls[1] as unknown as [string, Record<string, unknown>];
    expect(c0[0]).toBe(c1[0]);
    expect(c0[1]).toEqual(c1[1]);
  });

  it('服务端返回格式非法时抛出 SERVER 错误', async () => {
    const get = vi.fn(async () => ({ rows: null } as unknown as TheoreticalStockPage));
    const client = makeClient(get as unknown as Parameters<typeof makeClient>[0]);
    await expect(fetchTheoreticalStock(client, {})).rejects.toBeInstanceOf(ApiError);
    await expect(fetchTheoreticalStock(client, {})).rejects.toMatchObject({ code: ERROR_CODES.SERVER });
  });

  it('网络异常时包装为 NETWORK 错误', async () => {
    const get = vi.fn(async () => {
      throw new Error('socket hang up');
    });
    const client = makeClient(get as unknown as Parameters<typeof makeClient>[0]);
    await expect(fetchTheoreticalStock(client, {})).rejects.toMatchObject({
      code: ERROR_CODES.NETWORK,
      message: 'socket hang up',
    });
  });
});
