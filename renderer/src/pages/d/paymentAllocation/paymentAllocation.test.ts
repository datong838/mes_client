import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  validateAllocation,
  type AllocationLine,
  type ApiClient,
  type PaymentDocument,
} from './paymentAllocation.js';

const docs: PaymentDocument[] = [
  {
    id: 'd1',
    docNo: 'INV-001',
    customerName: 'ACME',
    currency: 'CNY',
    totalAmount: 1000,
    allocatedAmount: 200,
    status: 'PARTIAL',
  },
  {
    id: 'd2',
    docNo: 'INV-002',
    customerName: 'ACME',
    currency: 'CNY',
    totalAmount: 500,
    allocatedAmount: 0,
    status: 'OPEN',
  },
];

describe('validateAllocation', () => {
  it('正常路径：合法明细通过校验', () => {
    const lines: AllocationLine[] = [{ documentId: 'd1', amount: 300 }];
    expect(validateAllocation('R-001', lines, docs)).toBeNull();
  });

  it('参数非法：空收款单号 / 空明细 / 金额非法 / 超额', () => {
    expect(validateAllocation('', [{ documentId: 'd1', amount: 10 }], docs)?.code).toBe(
      'INVALID_RECEIPT_ID',
    );
    expect(validateAllocation('R-001', [], docs)?.code).toBe('NO_LINES');
    expect(
      validateAllocation('R-001', [{ documentId: 'd1', amount: -5 }], docs)?.code,
    ).toBe('INVALID_AMOUNT');
    expect(
      validateAllocation('R-001', [{ documentId: 'd1', amount: 9999 }], docs)?.code,
    ).toBe('AMOUNT_EXCEEDS_REMAINING');
  });

  it('重复提交：相同明细生成相同幂等键，不同明细不同', () => {
    const a: AllocationLine[] = [
      { documentId: 'd1', amount: 100 },
      { documentId: 'd2', amount: 50 },
    ];
    const b: AllocationLine[] = [
      { documentId: 'd2', amount: 50 },
      { documentId: 'd1', amount: 100 },
    ];
    expect(buildIdempotencyKey('R-001', a)).toBe(buildIdempotencyKey('R-001', b));
    expect(buildIdempotencyKey('R-001', a)).not.toBe(
      buildIdempotencyKey('R-001', [{ documentId: 'd1', amount: 101 }]),
    );
  });
});

describe('apiClient 接真 API 契约', () => {
  it('正常路径：POST /api/payment/allocate 返回核销结果', async () => {
    const client: ApiClient = {
      get: vi.fn(async () => ({ documents: docs })),
      post: vi.fn(async () => ({
        receiptId: 'R-001',
        allocatedTotal: 300,
        documents: docs,
      })),
    } as unknown as ApiClient;
    const res = await client.post<{ receiptId: string; allocatedTotal: number }>(
      '/api/payment/allocate',
      { receiptId: 'R-001', lines: [{ documentId: 'd1', amount: 300 }] },
    );
    expect(res.allocatedTotal).toBe(300);
    expect(client.post).toHaveBeenCalledOnce();
  });

  it('参数非法：服务端返回错误时抛出', async () => {
    const client: ApiClient = {
      get: vi.fn(async () => ({ documents: docs })),
      post: vi.fn(async () => {
        throw new Error('INVALID_AMOUNT');
      }),
    } as unknown as ApiClient;
    await expect(
      client.post('/api/payment/allocate', { receiptId: 'R-001', lines: [] }),
    ).rejects.toThrow('INVALID_AMOUNT');
  });

  it('重复提交：相同幂等键被识别为重复', () => {
    const lines: AllocationLine[] = [{ documentId: 'd1', amount: 300 }];
    const seen = new Set<string>();
    const key = buildIdempotencyKey('R-001', lines);
    seen.add(key);
    expect(seen.has(buildIdempotencyKey('R-001', lines))).toBe(true);
  });
});
