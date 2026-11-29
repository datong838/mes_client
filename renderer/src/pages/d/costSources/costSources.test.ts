import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  fetchCostSources,
  formatAmount,
  isValidKind,
  CostSourcesError,
  CostSourcesErrorCode,
  COST_SOURCES_ENDPOINT,
  type ApiClientLike,
  type CostSourcesResponse,
} from './costSources.js';

function makeClient(response: CostSourcesResponse): ApiClientLike {
  return {
    get: vi.fn(async () => response),
  } as unknown as ApiClientLike;
}

describe('costSources page', () => {
  it('正常路径：校验通过并成功拉取来源数据', async () => {
    const payload: CostSourcesResponse = {
      items: [
        {
          id: 's1',
          name: '钢材',
          kind: 'material',
          amount: 1234.5,
          currency: 'CNY',
          updatedAt: '2024-01-01T00:00:00Z',
        },
      ],
      total: 1,
    };
    const client = makeClient(payload);
    const query = validateQuery({ kind: 'material', page: 1, pageSize: 20 });
    expect(query).toEqual({ kind: 'material', page: 1, pageSize: 20 });

    const res = await fetchCostSources(client, query);
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.name).toBe('钢材');
    expect(client.get).toHaveBeenCalledWith(COST_SOURCES_ENDPOINT, {
      page: 1,
      pageSize: 20,
      kind: 'material',
    });
  });

  it('参数非法：kind 非法与分页非法均抛出对应错误码', () => {
    expect(() => validateQuery({ kind: 'unknown', page: 1, pageSize: 20 })).toThrowError(
      CostSourcesError,
    );
    try {
      validateQuery({ kind: 'unknown', page: 1, pageSize: 20 });
    } catch (err) {
      expect(err).toBeInstanceOf(CostSourcesError);
      expect((err as CostSourcesError).code).toBe(CostSourcesErrorCode.INVALID_KIND);
    }

    try {
      validateQuery({ page: 0, pageSize: 20 });
    } catch (err) {
      expect((err as CostSourcesError).code).toBe(CostSourcesErrorCode.INVALID_PAGE);
    }

    try {
      validateQuery({ page: 1, pageSize: 999 });
    } catch (err) {
      expect((err as CostSourcesError).code).toBe(CostSourcesErrorCode.INVALID_PAGE);
    }

    expect(isValidKind('labor')).toBe(true);
    expect(isValidKind('bogus')).toBe(false);
  });

  it('重复提交（幂等）：相同查询多次调用返回一致结果且不产生副作用', async () => {
    const payload: CostSourcesResponse = { items: [], total: 0 };
    const client = makeClient(payload);
    const query = validateQuery({ page: 1, pageSize: 20 });

    const first = await fetchCostSources(client, query);
    const second = await fetchCostSources(client, query);

    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
    expect(client.get).toHaveBeenNthCalledWith(1, COST_SOURCES_ENDPOINT, {
      page: 1,
      pageSize: 20,
    });
    expect(client.get).toHaveBeenNthCalledWith(2, COST_SOURCES_ENDPOINT, {
      page: 1,
      pageSize: 20,
    });
  });

  it('接口返回结构非法时抛出 FETCH_FAILED', async () => {
    const badClient: ApiClientLike = {
      get: vi.fn(async () => ({}) as unknown as CostSourcesResponse),
    } as unknown as ApiClientLike;
    await expect(
      fetchCostSources(badClient, validateQuery({ page: 1, pageSize: 20 })),
    ).rejects.toMatchObject({ code: CostSourcesErrorCode.FETCH_FAILED });
  });

  it('金额格式化对非有限值降级展示', () => {
    expect(formatAmount(12.345, 'CNY')).toBe('12.35 CNY');
    expect(formatAmount(Number.NaN, 'CNY')).toBe('-- CNY');
  });
});
