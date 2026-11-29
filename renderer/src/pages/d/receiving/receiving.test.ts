import { describe, it, expect, vi } from 'vitest';
import {
  ReceivingError,
  ReceivingErrorCode,
  ReceivingRepo,
  buildIdempotencyKey,
  computeLineAmountCents,
  computeOrderTotalCents,
  formatCents,
  validateSubmitPayload,
  type ApiClient,
  type ReceivingOrder,
  type ReceivingSubmitPayload,
  type ReceivingSubmitResponse,
} from './receiving.js';

function makeOrder(): ReceivingOrder {
  return {
    orderId: 'ORD-1',
    orderNo: 'NO-1',
    supplier: '供应商A',
    status: 'receiving',
    updatedAt: '2024-01-01T00:00:00Z',
    lines: [
      { lineId: 'L1', sku: 'SKU-1', skuName: '商品1', expectedQty: 10, receivedQty: 8, unitPriceCents: 1250, amountCents: 10000 },
      { lineId: 'L2', sku: 'SKU-2', skuName: '商品2', expectedQty: 5, receivedQty: 5, unitPriceCents: 300, amountCents: 1500 },
    ],
  };
}

function makePayload(): ReceivingSubmitPayload {
  return {
    orderId: 'ORD-1',
    lines: [
      { lineId: 'L1', receivedQty: 8 },
      { lineId: 'L2', receivedQty: 5 },
    ],
    idempotencyKey: buildIdempotencyKey('ORD-1', [
      { lineId: 'L1', receivedQty: 8 },
      { lineId: 'L2', receivedQty: 5 },
    ]),
  };
}

describe('receiving 计价逻辑', () => {
  it('正常路径：计算行金额与订单合计', () => {
    expect(computeLineAmountCents(8, 1250)).toBe(10000);
    expect(computeLineAmountCents(5, 300)).toBe(1500);
    expect(computeOrderTotalCents(makeOrder())).toBe(11500);
    expect(formatCents(11500)).toBe('¥115.00');
  });

  it('参数非法：数量或单价非法抛错', () => {
    expect(() => computeLineAmountCents(-1, 100)).toThrowError(ReceivingError);
    try {
      computeLineAmountCents(-1, 100);
    } catch (err) {
      expect((err as ReceivingError).code).toBe(ReceivingErrorCode.INVALID_QTY);
    }
    expect(() => computeLineAmountCents(1, -5)).toThrowError(ReceivingError);
    expect(() => computeLineAmountCents(1, 1.5)).toThrowError(ReceivingError);
  });

  it('重复提交：相同明细生成稳定幂等键', () => {
    const a = buildIdempotencyKey('ORD-1', [
      { lineId: 'L1', receivedQty: 8 },
      { lineId: 'L2', receivedQty: 5 },
    ]);
    const b = buildIdempotencyKey('ORD-1', [
      { lineId: 'L2', receivedQty: 5 },
      { lineId: 'L1', receivedQty: 8 },
    ]);
    expect(a).toBe(b);
    const c = buildIdempotencyKey('ORD-1', [{ lineId: 'L1', receivedQty: 9 }]);
    expect(c).not.toBe(a);
  });
});

describe('receiving 提交校验', () => {
  it('正常路径：合法 payload 通过校验', () => {
    expect(() => validateSubmitPayload(makePayload())).not.toThrow();
  });

  it('参数非法：空订单号 / 空明细 / 非法数量', () => {
    expect(() => validateSubmitPayload({ ...makePayload(), orderId: '' })).toThrowError(ReceivingError);
    expect(() => validateSubmitPayload({ ...makePayload(), lines: [] })).toThrowError(ReceivingError);
    expect(() =>
      validateSubmitPayload({ ...makePayload(), lines: [{ lineId: 'L1', receivedQty: -2 }] }),
    ).toThrowError(ReceivingError);
  });

  it('重复提交：缺少幂等键被拒绝', () => {
    try {
      validateSubmitPayload({ ...makePayload(), idempotencyKey: '' });
      throw new Error('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ReceivingError);
      expect((err as ReceivingError).code).toBe(ReceivingErrorCode.DUPLICATE_SUBMIT);
    }
  });
});

describe('ReceivingRepo 接真 API', () => {
  it('正常路径：list 与 submit 调用类型化客户端', async () => {
    const client: ApiClient = {
      get: vi.fn().mockResolvedValue({ items: [makeOrder()], total: 1 }),
      post: vi.fn().mockResolvedValue({
        orderId: 'ORD-1',
        status: 'received',
        totalAmountCents: 11500,
        idempotencyKey: makePayload().idempotencyKey,
      } satisfies ReceivingSubmitResponse),
    };
    const repo = new ReceivingRepo(client);
    const list = await repo.list('NO-1');
    expect(list.total).toBe(1);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/d/page/receiving/list', { keyword: 'NO-1' });

    const res = await repo.submit(makePayload());
    expect(res.status).toBe('received');
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：submit 前校验失败不触达 API', async () => {
    const client: ApiClient = {
      get: vi.fn(),
      post: vi.fn(),
    };
    const repo = new ReceivingRepo(client);
    await expect(repo.submit({ ...makePayload(), lines: [] })).rejects.toBeInstanceOf(ReceivingError);
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：同一幂等键重复调用返回同一结果', async () => {
    const payload = makePayload();
    const response: ReceivingSubmitResponse = {
      orderId: 'ORD-1',
      status: 'received',
      totalAmountCents: 11500,
      idempotencyKey: payload.idempotencyKey,
    };
    const post = vi.fn().mockResolvedValue(response);
    const client: ApiClient = { get: vi.fn(), post };
    const repo = new ReceivingRepo(client);
    const first = await repo.submit(payload);
    const second = await repo.submit(payload);
    expect(first).toEqual(second);
    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[0][1]).toEqual(post.mock.calls[1][1]);
  });
});
