import { describe, expect, it, vi } from 'vitest';
import {
  createHttpStocktakeVarianceApi,
  formatVarianceQty,
  STOCKTAKE_VARIANCE_ENDPOINT,
  validateQuery,
  varianceTone,
  type StocktakeVariancePage,
  type StocktakeVarianceQuery,
} from './stocktakeVariance.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const samplePage: StocktakeVariancePage = {
  rows: [
    {
      id: 'v-1',
      stocktakeNo: 'ST20240101',
      skuCode: 'SKU-001',
      skuName: '螺丝',
      warehouseCode: 'WH-A',
      bookQty: 100,
      countedQty: 95,
      varianceQty: -5,
      status: 'PENDING',
      countedAt: '2024-01-01T10:00:00Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('stocktakeVariance api client', () => {
  it('正常路径：拼接查询参数并解析响应', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(samplePage));
    const api = createHttpStocktakeVarianceApi('https://mes.example.com/', fetchMock as unknown as typeof fetch);
    const query: StocktakeVarianceQuery = { keyword: 'SKU-001', status: 'PENDING', page: 1, pageSize: 20 };
    const result = await api.list(query);

    expect(result.total).toBe(1);
    expect(result.rows[0]?.varianceQty).toBe(-5);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const calledUrl = String((fetchMock.mock.calls[0] as unknown[])[0]);
    expect(calledUrl.startsWith(`https://mes.example.com${STOCKTAKE_VARIANCE_ENDPOINT}?`)).toBe(true);
    expect(calledUrl).toContain('keyword=SKU-001');
    expect(calledUrl).toContain('status=PENDING');
    expect(calledUrl).toContain('page=1');
    expect(calledUrl).toContain('pageSize=20');
  });

  it('参数非法：page/pageSize 校验返回 INVALID_QUERY', () => {
    expect(validateQuery({ page: 0, pageSize: 20 })?.code).toBe('INVALID_QUERY');
    expect(validateQuery({ page: 1, pageSize: 0 })?.code).toBe('INVALID_QUERY');
    expect(validateQuery({ page: 1, pageSize: 500 })?.code).toBe('INVALID_QUERY');
    expect(validateQuery({ page: 1.5, pageSize: 20 })?.code).toBe('INVALID_QUERY');
    expect(validateQuery({ keyword: 'x'.repeat(65), page: 1, pageSize: 20 })?.code).toBe('INVALID_QUERY');
    expect(validateQuery({ page: 1, pageSize: 20 })).toBeNull();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且不产生副作用', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(samplePage));
    const api = createHttpStocktakeVarianceApi('https://mes.example.com', fetchMock as unknown as typeof fetch);
    const query: StocktakeVarianceQuery = { status: 'ALL', page: 1, pageSize: 20 };

    const first = await api.list(query);
    const second = await api.list(query);

    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const firstUrl = String((fetchMock.mock.calls[0] as unknown[])[0]);
    const secondUrl = String((fetchMock.mock.calls[1] as unknown[])[0]);
    expect(secondUrl).toBe(firstUrl);
    expect(firstUrl).not.toContain('status=');
  });

  it('服务端错误：非 2xx 抛出异常', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ message: 'boom' }, 500));
    const api = createHttpStocktakeVarianceApi('https://mes.example.com', fetchMock as unknown as typeof fetch);
    await expect(api.list({ page: 1, pageSize: 20 })).rejects.toThrow('500');
  });
});

describe('stocktakeVariance formatting', () => {
  it('差异数量格式化带符号', () => {
    expect(formatVarianceQty(5)).toBe('+5');
    expect(formatVarianceQty(-3)).toBe('-3');
    expect(formatVarianceQty(0)).toBe('0');
    expect(formatVarianceQty(Number.NaN)).toBe('0');
  });

  it('差异色调分类', () => {
    expect(varianceTone(2)).toBe('positive');
    expect(varianceTone(-2)).toBe('negative');
    expect(varianceTone(0)).toBe('zero');
  });
});
