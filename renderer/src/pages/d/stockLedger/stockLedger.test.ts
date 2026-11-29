import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  buildQueryString,
  createHttpStockLedgerApi,
  StockLedgerError,
  type StockLedgerPage,
} from './stockLedger.js';

function makePage(overrides: Partial<StockLedgerPage> = {}): StockLedgerPage {
  return {
    items: [
      {
        id: 'e1',
        date: '2024-05-01',
        docNo: 'IN-001',
        docType: '采购入库',
        warehouse: 'WH-A',
        sku: 'SKU-1',
        productName: '螺丝',
        unit: '个',
        inQty: 100,
        outQty: 0,
        balanceQty: 100,
        balanceAmount: 500,
        remark: '',
      },
    ],
    total: 1,
    page: 1,
    pageSize: 20,
    summary: {
      totalInQty: 100,
      totalOutQty: 0,
      closingQty: 100,
      closingAmount: 500,
    },
    ...overrides,
  };
}

describe('validateQuery', () => {
  it('正常路径：合法查询被规范化并补默认分页', () => {
    const q = validateQuery({ sku: '  SKU-1  ', dateFrom: '2024-05-01' });
    expect(q.sku).toBe('SKU-1');
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
    expect(q.dateFrom).toBe('2024-05-01');
  });

  it('参数非法：page 非正整数抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(StockLedgerError);
    try {
      validateQuery({ page: -3 });
    } catch (err) {
      expect((err as StockLedgerError).code).toBe('INVALID_QUERY');
    }
  });

  it('参数非法：日期格式错误与区间倒置', () => {
    expect(() => validateQuery({ dateFrom: '2024/05/01' })).toThrowError(
      StockLedgerError,
    );
    expect(() =>
      validateQuery({ dateFrom: '2024-06-01', dateTo: '2024-05-01' }),
    ).toThrowError(StockLedgerError);
  });

  it('重复提交：相同查询多次校验结果稳定（幂等）', () => {
    const input = { sku: 'SKU-1', warehouse: 'WH-A', page: 2, pageSize: 10 };
    const a = validateQuery(input);
    const b = validateQuery(input);
    expect(a).toEqual(b);
    expect(buildQueryString(input)).toBe(buildQueryString(input));
  });
});

describe('buildQueryString', () => {
  it('正常路径：生成稳定查询串', () => {
    const qs = buildQueryString({ sku: 'SKU-1', page: 1, pageSize: 20 });
    expect(qs).toContain('page=1');
    expect(qs).toContain('pageSize=20');
    expect(qs).toContain('sku=SKU-1');
  });

  it('参数非法：pageSize 超上限抛错', () => {
    expect(() => buildQueryString({ pageSize: 999 })).toThrowError(
      StockLedgerError,
    );
  });

  it('重复提交：同一查询串重复生成一致（幂等）', () => {
    const q = { warehouse: 'WH-A', dateFrom: '2024-05-01', dateTo: '2024-05-31' };
    expect(buildQueryString(q)).toBe(buildQueryString(q));
  });
});

describe('createHttpStockLedgerApi', () => {
  it('正常路径：解析真实 API 响应', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify(makePage()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    const api = createHttpStockLedgerApi('http://localhost:3000/', fetchImpl);
    const page = await api.fetchLedger({ sku: 'SKU-1' });
    expect(page.items).toHaveLength(1);
    expect(page.summary.closingQty).toBe(100);
    const calledUrl = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as string;
    expect(calledUrl).toBe(
      'http://localhost:3000/api/tnet/stock-ledger?page=1&pageSize=20&sku=SKU-1',
    );
  });

  it('参数非法：非法查询在发请求前抛 INVALID_QUERY', async () => {
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    const api = createHttpStockLedgerApi('http://localhost:3000', fetchImpl);
    await expect(api.fetchLedger({ page: 0 })).rejects.toMatchObject({
      code: 'INVALID_QUERY',
    });
    expect((fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(0);
  });

  it('重复提交：相同查询两次请求 URL 一致（幂等）', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify(makePage()), { status: 200 }),
    ) as unknown as typeof fetch;
    const api = createHttpStockLedgerApi('http://localhost:3000', fetchImpl);
    await api.fetchLedger({ warehouse: 'WH-A' });
    await api.fetchLedger({ warehouse: 'WH-A' });
    const calls = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls;
    expect(calls[0][0]).toBe(calls[1][0]);
  });

  it('服务端错误：非 2xx 抛 SERVER_ERROR', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response('boom', { status: 500 }),
    ) as unknown as typeof fetch;
    const api = createHttpStockLedgerApi('http://localhost:3000', fetchImpl);
    await expect(api.fetchLedger({})).rejects.toMatchObject({
      code: 'SERVER_ERROR',
    });
  });
});
