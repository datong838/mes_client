import { describe, it, expect, vi } from 'vitest';
import {
  ALL_CATEGORIES,
  CATEGORY_LABELS,
  ERROR_CODES,
  MaterialVarianceError,
  fetchMaterialVariance,
  formatAmount,
  formatDate,
  formatQty,
  validateQuery,
  type MaterialVarianceApiClient,
  type MaterialVariancePageResult,
  type MaterialVarianceQuery,
  type MaterialVarianceRow,
} from './materialVariance.js';

function makeRow(overrides: Partial<MaterialVarianceRow> = {}): MaterialVarianceRow {
  return {
    id: 'r1',
    materialCode: 'M-001',
    materialName: '钢板',
    category: 'PRICE',
    standardQty: 10,
    actualQty: 12,
    standardPrice: 5.5,
    actualPrice: 6.25,
    varianceAmount: 20,
    occurredAt: '2024-03-01T08:00:00.000Z',
    ...overrides,
  } as unknown as MaterialVarianceRow;
}

function makeClient(result: MaterialVariancePageResult) {
  // 返回类型交给推断：显式写 page: ReturnType<typeof vi.fn> 比真实 mock 更宽，赋值不兼容。
  const page = vi.fn(async (_q: MaterialVarianceQuery) => result);
  return {
    client: { materialVariance: { page } },
    page,
  };}

const baseQuery: MaterialVarianceQuery = { page: 1, pageSize: 20 };

describe('materialVariance 页面数据层', () => {
  it('正常路径：调用真 API 客户端并返回分页结果', async () => {
    const result: MaterialVariancePageResult = {
      rows: [makeRow()],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const { client, page } = makeClient(result);

    const data = await fetchMaterialVariance(
      { page: 1, pageSize: 20, category: 'PRICE', keyword: '  钢板  ' },
      client,
    );

    expect(data).toEqual(result);
    expect(page).toHaveBeenCalledTimes(1);
    expect(page).toHaveBeenCalledWith({
      page: 1,
      pageSize: 20,
      category: 'PRICE',
      keyword: '钢板',
    });
  });

  it('参数非法：page/pageSize/category 校验抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0, pageSize: 20 })).toThrowError(MaterialVarianceError);
    try {
      validateQuery({ page: 0, pageSize: 20 });
    } catch (e) {
      expect((e as MaterialVarianceError).code).toBe(ERROR_CODES.INVALID_QUERY);
    }

    expect(() => validateQuery({ page: 1, pageSize: 0 })).toThrowError(MaterialVarianceError);
    expect(() => validateQuery({ page: 1, pageSize: 500 })).toThrowError(MaterialVarianceError);
    expect(() =>
      validateQuery({ page: 1, pageSize: 20, category: 'BAD' as never }),
    ).toThrowError(MaterialVarianceError);
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且不产生副作用', async () => {
    const result: MaterialVariancePageResult = {
      rows: [makeRow({ id: 'a' }), makeRow({ id: 'b', category: 'QUANTITY' })],
      total: 2,
      page: 1,
      pageSize: 20,
    };
    const { client, page } = makeClient(result);

    const first = await fetchMaterialVariance(baseQuery, client);
    const second = await fetchMaterialVariance(baseQuery, client);

    expect(first).toEqual(second);
    expect(page).toHaveBeenCalledTimes(2);
    expect(page.mock.calls[0]).toEqual(page.mock.calls[1]);
  });

  it('API 未注入时抛 API_UNAVAILABLE', async () => {
    const saved = globalThis.__MES_API__;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (globalThis as any).__MES_API__ = undefined;
    try {
      await expect(fetchMaterialVariance(baseQuery)).rejects.toMatchObject({
        code: ERROR_CODES.API_UNAVAILABLE,
      });
    } finally {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (globalThis as any).__MES_API__ = saved;
    }
  });

  it('接口异常时包装为 FETCH_FAILED', async () => {
    const client: MaterialVarianceApiClient = {
      materialVariance: {
        page: vi.fn(async () => {
          throw new Error('network down');
        }),
      },
    };
    await expect(fetchMaterialVariance(baseQuery, client)).rejects.toMatchObject({
      code: ERROR_CODES.FETCH_FAILED,
    });
  });
});

describe('materialVariance 展示辅助', () => {
  it('分类标签覆盖全部分类', () => {
    for (const c of ALL_CATEGORIES) {
      expect(CATEGORY_LABELS[c]).toBeTruthy();
    }
  });

  it('金额/数量/日期格式化', () => {
    expect(formatAmount(1.005)).toBe('1.00');
    expect(formatAmount(Number.NaN)).toBe('-');
    expect(formatQty(3)).toBe('3');
    expect(formatQty(3.14159)).toBe('3.142');
    expect(formatDate('2024-03-01T08:00:00.000Z')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(formatDate('not-a-date')).toBe('not-a-date');
  });
});
