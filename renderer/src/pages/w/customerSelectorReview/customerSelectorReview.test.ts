import { describe, expect, it, vi } from 'vitest';
import {
  fetchCustomerQuotes,
  submitSelection,
  validateKeyword,
  type CustomerQuote,
  type HttpClient,
} from './customerSelectorReview.js';

function makeQuote(overrides: Partial<CustomerQuote> = {}): CustomerQuote {
  return {
    customerId: 'C-001',
    customerName: '华东制造集团',
    quoteId: 'Q-1001',
    quoteNo: 'BJ20240001',
    amount: 128000.5,
    currency: 'CNY',
    status: 'submitted',
    updatedAt: '2024-05-01T10:00:00Z',
    ...overrides,
  };
}

function makeClient(data: unknown): HttpClient {
  return {
    get: vi.fn(async () => ({ data })),
  } as unknown as HttpClient;
}

describe('customerSelectorReview / validateKeyword', () => {
  it('正常路径：合法关键字返回 null', () => {
    expect(validateKeyword('华东')).toBeNull();
    expect(validateKeyword('')).toBeNull();
  });

  it('参数非法：超长关键字返回 INVALID_PARAMS', () => {
    const err = validateKeyword('x'.repeat(65));
    expect(err).not.toBeNull();
    expect(err?.code).toBe('INVALID_PARAMS');
  });

  it('重复提交：同一关键字重复校验保持幂等（无副作用）', () => {
    const first = validateKeyword('BJ20240001');
    const second = validateKeyword('BJ20240001');
    expect(first).toBeNull();
    expect(second).toBeNull();
  });
});

describe('customerSelectorReview / fetchCustomerQuotes', () => {
  it('正常路径：返回校验通过的报价列表', async () => {
    const client = makeClient([makeQuote()]);
    const result = await fetchCustomerQuotes(client, '华东');
    expect(result.error).toBeNull();
    expect(result.quotes).toHaveLength(1);
    expect(result.quotes[0]?.quoteNo).toBe('BJ20240001');
    // 2026-12-04：第二个参数是扁平查询对象（原断言把 {params} 包装写成了契约，
    // 真实请求因此变成 ?params=[object Object]，关键字过滤从未生效）
    expect(client.get).toHaveBeenCalledWith('/api/tnet/customer-quotes', {
      keyword: '华东',
    });
  });

  it('参数非法：关键字超长时不发起请求', async () => {
    const client = makeClient([]);
    const result = await fetchCustomerQuotes(client, 'y'.repeat(100));
    expect(result.error?.code).toBe('INVALID_PARAMS');
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：空结果返回 EMPTY_RESULT 且不抛异常', async () => {
    const client = makeClient([]);
    const first = await fetchCustomerQuotes(client, '');
    const second = await fetchCustomerQuotes(client, '');
    expect(first.error?.code).toBe('EMPTY_RESULT');
    expect(second.error?.code).toBe('EMPTY_RESULT');
    expect(first.quotes).toEqual([]);
  });

  it('接口返回字段缺失时返回 NETWORK_ERROR', async () => {
    const client = makeClient([{ customerId: 'C-001' }]);
    const result = await fetchCustomerQuotes(client, '');
    expect(result.error?.code).toBe('NETWORK_ERROR');
  });
});

describe('customerSelectorReview / submitSelection', () => {
  it('正常路径：首次选择返回 null', () => {
    expect(submitSelection(new Set(), new Set(), 'Q-1001')).toBeNull();
  });

  it('参数非法：空 quoteId 返回 INVALID_PARAMS', () => {
    const err = submitSelection(new Set(), new Set(), '   ');
    expect(err?.code).toBe('INVALID_PARAMS');
  });

  it('重复提交：已选择或提交中返回 DUPLICATE_SUBMIT', () => {
    const submitted = new Set<string>(['Q-1001']);
    const pending = new Set<string>(['Q-1002']);
    expect(submitSelection(submitted, pending, 'Q-1001')?.code).toBe('DUPLICATE_SUBMIT');
    expect(submitSelection(submitted, pending, 'Q-1002')?.code).toBe('DUPLICATE_SUBMIT');
  });
});
