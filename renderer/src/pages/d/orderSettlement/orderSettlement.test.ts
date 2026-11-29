import { describe, it, expect, vi } from 'vitest';
import {
  createOrderSettlementService,
  validateOrderId,
  buildIdempotencyKey,
  OrderSettlementApiError,
  type HttpClientLike,
  type OrderDeliveryItem,
  type SettlementAcceptanceInfo,
} from './orderSettlement.js';

const deliveryFixture: OrderDeliveryItem = {
  orderId: 'ORD-1001',
  orderNo: 'SO-2024-0001',
  customerName: '示例客户',
  deliveryStatus: 'DELIVERED',
  deliveredAt: '2024-05-01T10:00:00.000Z',
  items: [
    { skuId: 'SKU-1', skuName: '商品一', quantity: 2, unitPrice: 50 },
    { skuId: 'SKU-2', skuName: '商品二', quantity: 1, unitPrice: 100 },
  ],
};

const settlementFixture: SettlementAcceptanceInfo = {
  orderId: 'ORD-1001',
  acceptanceStatus: 'ACCEPTED',
  acceptedAt: '2024-05-02T09:00:00.000Z',
  settlementStatus: 'UNSETTLED',
  settledAt: null,
  totalAmount: 200,
  settledAmount: 0,
  provenanceRef: 'prov-abc',
};

function createFakeHttp(overrides?: Partial<HttpClientLike>): HttpClientLike {
  return {
    get: vi.fn(async (path: string) => {
      if (path === '/order/delivery') return deliveryFixture;
      if (path === '/settlement/acceptance') return settlementFixture;
      throw new OrderSettlementApiError('NOT_FOUND', `unknown path ${path}`);
    }),
    post: vi.fn(async () => ({
      ...settlementFixture,
      settlementStatus: 'SETTLED' as const,
      settledAt: '2024-05-03T12:00:00.000Z',
      settledAmount: 200,
    })),
    ...overrides,
  } as unknown as HttpClientLike;
}

describe('validateOrderId', () => {
  it('正常路径：合法 orderId 通过校验', () => {
    expect(validateOrderId('ORD-1001')).toBeNull();
  });

  it('参数非法：空字符串被拒绝', () => {
    const err = validateOrderId('   ');
    expect(err).not.toBeNull();
    expect(err?.code).toBe('INVALID_ARGUMENT');
  });

  it('参数非法：含非法字符被拒绝', () => {
    const err = validateOrderId('ORD 1001/../x');
    expect(err).not.toBeNull();
    expect(err?.code).toBe('INVALID_ARGUMENT');
  });
});

describe('createOrderSettlementService.load', () => {
  it('正常路径：返回交付与结算聚合视图', async () => {
    const http = createFakeHttp();
    const service = createOrderSettlementService(http);
    const view = await service.load('ORD-1001');
    expect(view.delivery.orderNo).toBe('SO-2024-0001');
    expect(view.settlement.acceptanceStatus).toBe('ACCEPTED');
    expect(http.get).toHaveBeenCalledWith('/order/delivery', { orderId: 'ORD-1001' });
    expect(http.get).toHaveBeenCalledWith('/settlement/acceptance', { orderId: 'ORD-1001' });
  });

  it('参数非法：orderId 为空时抛 INVALID_ARGUMENT 且不发起请求', async () => {
    const http = createFakeHttp();
    const service = createOrderSettlementService(http);
    await expect(service.load('')).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 orderId 多次加载结果一致', async () => {
    const http = createFakeHttp();
    const service = createOrderSettlementService(http);
    const a = await service.load('ORD-1001');
    const b = await service.load('ORD-1001');
    expect(a).toEqual(b);
  });
});

describe('createOrderSettlementService.settle', () => {
  it('正常路径：提交结算返回已结算信息', async () => {
    const http = createFakeHttp();
    const service = createOrderSettlementService(http);
    const key = buildIdempotencyKey('ORD-1001', 'nonce-1');
    const result = await service.settle('ORD-1001', key);
    expect(result.settlementStatus).toBe('SETTLED');
    expect(http.post).toHaveBeenCalledWith('/settlement/settle', {
      orderId: 'ORD-1001',
      idempotencyKey: key,
    });
  });

  it('参数非法：idempotencyKey 为空时抛 INVALID_ARGUMENT', async () => {
    const http = createFakeHttp();
    const service = createOrderSettlementService(http);
    await expect(service.settle('ORD-1001', '')).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同幂等键重复提交结果一致', async () => {
    const http = createFakeHttp();
    const service = createOrderSettlementService(http);
    const key = buildIdempotencyKey('ORD-1001', 'nonce-1');
    const first = await service.settle('ORD-1001', key);
    const second = await service.settle('ORD-1001', key);
    expect(second).toEqual(first);
    expect(http.post).toHaveBeenCalledTimes(2);
    const calls = (http.post as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls[0]?.[1]).toEqual(calls[1]?.[1]);
  });
});
