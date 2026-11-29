import { describe, expect, it, vi } from 'vitest';
import {
  ADOPT_SUPPLIER_QUOTATION_PATH,
  PURCHASE_QUOTE_COMPARE_PATH,
  PageError,
  adoptSupplierQuotation,
  fetchPurchaseQuoteCompare,
  findLowestQuote,
  validateAdoptPayload,
  validateRequestId,
  type HttpClient,
  type PurchaseQuoteCompareResponse,
  type SupplierQuote,
} from './purchaseQuoteCompare.js';

function createMockClient(overrides?: Partial<HttpClient>): HttpClient {
  return {
    get: vi.fn(async () => ({ requestId: 'REQ-1', items: [] })),
    post: vi.fn(async () => ({ requestId: 'REQ-1', itemId: 'I-1', supplierId: 'S-1', adoptedAt: '2024-01-01T00:00:00Z' })),
    ...overrides,
  } as unknown as HttpClient;
}

const sampleResponse: PurchaseQuoteCompareResponse = {
  requestId: 'REQ-1',
  items: [
    {
      itemId: 'I-1',
      itemName: '螺丝',
      quantity: 100,
      unit: '个',
      quotes: [
        {
          supplierId: 'S-1',
          supplierName: '供应商A',
          unitPrice: 1.2,
          currency: 'CNY',
          leadTimeDays: 5,
          moq: 100,
          validUntil: '2024-12-31',
        },
        {
          supplierId: 'S-2',
          supplierName: '供应商B',
          unitPrice: 0.9,
          currency: 'CNY',
          leadTimeDays: 7,
          moq: 200,
          validUntil: '2024-11-30',
        },
      ],
    },
  ],
} as unknown as PurchaseQuoteCompareResponse;

describe('fetchPurchaseQuoteCompare', () => {
  it('正常路径：调用真 API 并返回数据', async () => {
    const client = createMockClient({ get: vi.fn(async () => sampleResponse) } as unknown as Parameters<typeof createMockClient>[0]);
    const result = await fetchPurchaseQuoteCompare(client, 'REQ-1');
    expect(result.items).toHaveLength(1);
    expect(client.get).toHaveBeenCalledWith(PURCHASE_QUOTE_COMPARE_PATH, { requestId: 'REQ-1' });
  });

  it('参数非法：requestId 为空抛 INVALID_REQUEST_ID', async () => {
    const client = createMockClient();
    await expect(fetchPurchaseQuoteCompare(client, '   ')).rejects.toMatchObject({
      code: 'INVALID_REQUEST_ID',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 requestId 多次调用结果一致', async () => {
    const client = createMockClient({ get: vi.fn(async () => sampleResponse) } as unknown as Parameters<typeof createMockClient>[0]);
    const first = await fetchPurchaseQuoteCompare(client, 'REQ-1');
    const second = await fetchPurchaseQuoteCompare(client, 'REQ-1');
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('服务端返回非法结构抛 SERVER_ERROR', async () => {
    const client = createMockClient({ get: vi.fn(async () => ({ requestId: 'REQ-1' })) } as unknown as Parameters<typeof createMockClient>[0]);
    await expect(fetchPurchaseQuoteCompare(client, 'REQ-1')).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });
});

describe('adoptSupplierQuotation', () => {
  it('正常路径：提交采纳请求', async () => {
    const client = createMockClient();
    const result = await adoptSupplierQuotation(client, { requestId: 'REQ-1', itemId: 'I-1', supplierId: 'S-1' });
    expect(result.supplierId).toBe('S-1');
    expect(client.post).toHaveBeenCalledWith(ADOPT_SUPPLIER_QUOTATION_PATH, {
      requestId: 'REQ-1',
      itemId: 'I-1',
      supplierId: 'S-1',
    });
  });

  it('参数非法：supplierId 为空抛 INVALID_SUPPLIER_ID', async () => {
    const client = createMockClient();
    await expect(
      adoptSupplierQuotation(client, { requestId: 'REQ-1', itemId: 'I-1', supplierId: '' }),
    ).rejects.toMatchObject({ code: 'INVALID_SUPPLIER_ID' });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 payload 多次提交均成功且结果一致', async () => {
    const client = createMockClient();
    const payload = { requestId: 'REQ-1', itemId: 'I-1', supplierId: 'S-1' };
    const first = await adoptSupplierQuotation(client, payload);
    const second = await adoptSupplierQuotation(client, payload);
    expect(second).toEqual(first);
    expect(client.post).toHaveBeenCalledTimes(2);
  });
});

describe('validate helpers', () => {
  it('validateRequestId 正常返回 trim 后的值', () => {
    expect(validateRequestId('  REQ-1  ')).toBe('REQ-1');
  });

  it('validateAdoptPayload 参数非法抛错', () => {
    expect(() => validateAdoptPayload({ requestId: 'REQ-1', itemId: '', supplierId: 'S-1' })).toThrow(PageError);
  });

  it('validateAdoptPayload 重复校验结果稳定（幂等）', () => {
    const payload = { requestId: 'REQ-1', itemId: 'I-1', supplierId: 'S-1' };
    expect(validateAdoptPayload(payload)).toEqual(validateAdoptPayload(payload));
  });
});

describe('findLowestQuote', () => {
  it('正常路径：返回最低单价报价', () => {
    const quotes: SupplierQuote[] = sampleResponse.items[0].quotes;
    expect(findLowestQuote(quotes)?.supplierId).toBe('S-2');
  });

  it('参数非法：空数组返回 null', () => {
    expect(findLowestQuote([])).toBeNull();
  });

  it('重复调用结果一致（幂等）', () => {
    const quotes: SupplierQuote[] = sampleResponse.items[0].quotes;
    expect(findLowestQuote(quotes)).toEqual(findLowestQuote(quotes));
  });
});
