import { describe, it, expect, vi } from 'vitest';
import {
  validateQuoteId,
  formatMoney,
  sumItems,
  fetchQuoteDetail,
  type ApiResult,
  type QuoteDetail,
  type TypedHttpClient,
} from './designForms.js';

function makeDetail(overrides: Partial<QuoteDetail> = {}): QuoteDetail {
  return {
    quoteId: 'Q-1001',
    quoteNo: 'QT20240001',
    customerName: '示例客户',
    currency: 'CNY',
    status: 'submitted',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-02T00:00:00Z',
    totalAmount: 300,
    items: [
      {
        id: 'L1',
        sku: 'SKU-1',
        name: '钢板',
        spec: '10mm',
        unit: '张',
        quantity: 2,
        unitPrice: 100,
        amount: 200,
      },
      {
        id: 'L2',
        sku: 'SKU-2',
        name: '螺栓',
        spec: 'M8',
        unit: '个',
        quantity: 10,
        unitPrice: 10,
        amount: 100,
      },
    ],
    ...overrides,
  } as unknown as QuoteDetail;
}

function makeClient(impl: (path: string, params?: Record<string, string | number | boolean>) => Promise<ApiResult<QuoteDetail>>): TypedHttpClient {
  return { get: vi.fn(impl) } as unknown as TypedHttpClient;}

describe('validateQuoteId', () => {
  it('接受合法 quoteId', () => {
    expect(validateQuoteId('Q-1001')).toBeNull();
  });

  it('拒绝空值与非法字符', () => {
    expect(validateQuoteId('')?.code).toBe('INVALID_QUOTE_ID');
    expect(validateQuoteId('   ')?.code).toBe('INVALID_QUOTE_ID');
    expect(validateQuoteId('bad id!')?.code).toBe('INVALID_QUOTE_ID');
    expect(validateQuoteId(123)?.code).toBe('INVALID_QUOTE_ID');
  });
});

describe('formatMoney / sumItems', () => {
  it('格式化金额并加千分位', () => {
    expect(formatMoney(1234567.5, 'CNY')).toBe('CNY 1,234,567.50');
    expect(formatMoney(Number.NaN, 'USD')).toBe('USD 0.00');
  });

  it('汇总明细金额', () => {
    expect(sumItems(makeDetail().items)).toBe(300);
    expect(sumItems([])).toBe(0);
  });
});

describe('fetchQuoteDetail', () => {
  it('正常路径：返回报价明细', async () => {
    const detail = makeDetail();
    const client = makeClient(async () => ({ code: 0, message: 'ok', data: detail }));
    const result = await fetchQuoteDetail(client, 'Q-1001');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.quoteNo).toBe('QT20240001');
      expect(result.data.items).toHaveLength(2);
    }
    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不发起请求并返回 INVALID_QUOTE_ID', async () => {
    const client = makeClient(async () => ({ code: 0, message: 'ok', data: makeDetail() }));
    const result = await fetchQuoteDetail(client, '');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_QUOTE_ID');
    }
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同入参多次调用结果一致且请求参数稳定', async () => {
    const detail = makeDetail();
    const client = makeClient(async () => ({ code: 0, message: 'ok', data: detail }));
    const first = await fetchQuoteDetail(client, 'Q-1001');
    const second = await fetchQuoteDetail(client, 'Q-1001');
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(second.data.quoteId).toBe(first.data.quoteId);
      expect(second.data.items.length).toBe(first.data.items.length);
    }
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0]?.[1]).toEqual({ quoteId: 'Q-1001' });
    expect(calls[1]?.[1]).toEqual({ quoteId: 'Q-1001' });
  });

  it('接口错误码：返回 API_ERROR', async () => {
    const client = makeClient(async () => ({ code: 500, message: '服务异常', data: makeDetail() }));
    const result = await fetchQuoteDetail(client, 'Q-1001');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('API_ERROR');
      expect(result.error.message).toBe('服务异常');
    }
  });

  it('网络异常：返回 NETWORK_ERROR', async () => {
    const client = makeClient(async () => {
      throw new Error('timeout');
    });
    const result = await fetchQuoteDetail(client, 'Q-1001');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('NETWORK_ERROR');
    }
  });
});
