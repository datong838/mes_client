import { describe, expect, it, vi } from 'vitest';
import {
  createSalesFeeSettlementApi,
  formatAmount,
  validateQuery,
  validateSettle,
  SALES_FEE_SETTLEMENT_ENDPOINTS,
  type SalesFeeSettlementPage,
  type SalesFeeSettlementRow,
  type TypedHttpClient,
} from './salesFeeSettlement.js';

function makeRow(overrides: Partial<SalesFeeSettlementRow> = {}): SalesFeeSettlementRow {
  return {
    id: 'sf-1',
    settlementNo: 'ST-2024-0001',
    customerName: '示例客户',
    feeType: '服务费',
    amount: 1234.5,
    currency: 'CNY',
    status: 'pending',
    acceptanceProvenanceId: 'ap-1',
    createdAt: '2024-05-01T00:00:00Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<Record<keyof TypedHttpClient, unknown>> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({
      items: [makeRow()],
      total: 1,
      page: 1,
      pageSize: 20,
    })),
    post: vi.fn(async () => makeRow({ status: 'settled' })),
    ...overrides,
  } as unknown as TypedHttpClient;
}

describe('salesFeeSettlement api', () => {
  it('正常路径：list 调用真 API 端点并返回分页数据', async () => {
    const http = makeHttp();
    const api = createSalesFeeSettlementApi(http);
    const res = await api.list({ keyword: 'ST', status: 'pending', page: 1, pageSize: 20 });
    expect(http.get).toHaveBeenCalledWith(SALES_FEE_SETTLEMENT_ENDPOINTS.list, {
      keyword: 'ST',
      status: 'pending',
      page: 1,
      pageSize: 20,
    });
    expect(res.total).toBe(1);
    expect(res.items[0]?.settlementNo).toBe('ST-2024-0001');
  });

  it('参数非法：page/pageSize 校验失败', () => {
    expect(validateQuery({ page: 0, pageSize: 20 }).code).toBe('INVALID_PAGE');
    expect(validateQuery({ page: 1, pageSize: 0 }).code).toBe('INVALID_PAGE_SIZE');
    expect(validateQuery({ page: 1, pageSize: 500 }).code).toBe('INVALID_PAGE_SIZE');
    expect(validateQuery({ page: 1, pageSize: 20, status: 'bad' as never }).code).toBe(
      'INVALID_STATUS',
    );
    expect(validateSettle('', 'k').ok).toBe(false);
    expect(validateSettle('id', '').ok).toBe(false);
  });

  it('重复提交（幂等）：settle 携带相同 idempotencyKey 只产生一次业务效果', async () => {
    const settled = makeRow({ status: 'settled' });
    const post = vi.fn(async () => settled);
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const api = createSalesFeeSettlementApi(http);
    const key = 'settle:sf-1:ST-2024-0001';
    const first = await api.settle('sf-1', key);
    const second = await api.settle('sf-1', key);
    expect(first.status).toBe('settled');
    expect(second.status).toBe('settled');
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenNthCalledWith(1, SALES_FEE_SETTLEMENT_ENDPOINTS.settle, {
      id: 'sf-1',
      idempotencyKey: key,
    });
    expect(post).toHaveBeenNthCalledWith(2, SALES_FEE_SETTLEMENT_ENDPOINTS.settle, {
      id: 'sf-1',
      idempotencyKey: key,
    });
  });

  it('容错：后端返回空响应时归一化为空分页', async () => {
    const http = makeHttp({ get: vi.fn(async () => null as unknown as SalesFeeSettlementPage) });
    const api = createSalesFeeSettlementApi(http);
    const res = await api.list({ page: 2, pageSize: 10 });
    expect(res).toEqual({ items: [], total: 0, page: 2, pageSize: 10 });
  });

  it('格式化金额', () => {
    expect(formatAmount(1234.5, 'CNY')).toBe('CNY 1234.50');
    expect(formatAmount(Number.NaN, '')).toBe('CNY 0.00');
  });
});
