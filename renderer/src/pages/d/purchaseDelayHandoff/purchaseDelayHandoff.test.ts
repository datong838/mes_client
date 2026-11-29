import { describe, it, expect, vi } from 'vitest';
import {
  ApiError,
  createPurchaseDelayHandler,
  createPurchaseDelayRepo,
  createPurchaseDelayService,
  type HttpClient,
  type HandoffResult,
  type PageResult,
  type PurchaseDelayItem,
} from './purchaseDelayHandoff.js';

function makeItem(overrides: Partial<PurchaseDelayItem> = {}): PurchaseDelayItem {
  return {
    orderId: 'ORD-1',
    orderNo: 'PO-2024-0001',
    supplierId: 'SUP-1',
    supplierName: '供应商A',
    expectedArrivalDate: '2024-05-01',
    delayDays: 5,
    status: 'PENDING',
    handoffId: null,
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeItem()], total: 1, page: 1, pageSize: 20 })),
    post: vi.fn(async () => ({ handoffId: 'HO-1', orderId: 'ORD-1', createdAt: '2024-05-02T00:00:00Z', idempotent: false })),
    ...overrides,
  } as unknown as HttpClient;
}

function buildHandler(http: HttpClient) {
  const repo = createPurchaseDelayRepo(http);
  const service = createPurchaseDelayService(repo);
  return createPurchaseDelayHandler(service);
}

describe('purchaseDelayHandoff - 正常路径', () => {
  it('加载延迟订单列表并透传查询参数', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);
    const result = await handler.loadDelays({ supplierId: 'SUP-1', status: 'PENDING', page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.orderId).toBe('ORD-1');
    expect(http.get).toHaveBeenCalledTimes(1);
    const call = (http.get as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    expect(call?.[0]).toBe('/api/tnet/purchase/delay/list');
    expect(call?.[1]).toMatchObject({ supplierId: 'SUP-1', status: 'PENDING', page: 1, pageSize: 20 });
  });

  it('提交交接成功返回交接单', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);
    const result = await handler.submitHandoff({ orderId: 'ORD-1', operator: 'alice' });
    expect(result.handoffId).toBe('HO-1');
    expect(result.idempotent).toBe(false);
    expect(http.post).toHaveBeenCalledWith('/api/tnet/purchase/delay/handoff', { orderId: 'ORD-1', operator: 'alice' });
  });
});

describe('purchaseDelayHandoff - 参数非法', () => {
  it('page 非正整数抛 INVALID_PARAM', async () => {
    const handler = buildHandler(makeHttp());
    await expect(handler.loadDelays({ page: 0 })).rejects.toMatchObject({ code: 'INVALID_PARAM' });
  });

  it('status 非法抛 INVALID_PARAM', async () => {
    const handler = buildHandler(makeHttp());
    await expect(handler.loadDelays({ status: 'UNKNOWN' })).rejects.toMatchObject({ code: 'INVALID_PARAM' });
  });

  it('orderId 为空抛 INVALID_PARAM', async () => {
    const handler = buildHandler(makeHttp());
    await expect(handler.submitHandoff({ orderId: '   ', operator: 'alice' })).rejects.toBeInstanceOf(ApiError);
  });

  it('operator 为空抛 INVALID_PARAM', async () => {
    const handler = buildHandler(makeHttp());
    await expect(handler.submitHandoff({ orderId: 'ORD-1', operator: '' })).rejects.toMatchObject({
      code: 'INVALID_PARAM',
    });
  });
});

describe('purchaseDelayHandoff - 重复提交（幂等）', () => {
  it('重复交接同一订单返回既有交接单且 idempotent=true', async () => {
    const existing: HandoffResult = {
      handoffId: 'HO-EXIST',
      orderId: 'ORD-1',
      createdAt: '2024-05-01T00:00:00Z',
      idempotent: true,
    } as unknown as HandoffResult;
    const http = makeHttp({ post: vi.fn(async () => existing) } as unknown as Parameters<typeof makeHttp>[0]);
    const handler = buildHandler(http);
    const first = await handler.submitHandoff({ orderId: 'ORD-1', operator: 'alice' });
    const second = await handler.submitHandoff({ orderId: 'ORD-1', operator: 'alice' });
    expect(first.handoffId).toBe('HO-EXIST');
    expect(second.handoffId).toBe('HO-EXIST');
    expect(second.idempotent).toBe(true);
    expect(http.post).toHaveBeenCalledTimes(2);
  });

  it('服务端 409 冲突映射为 CONFLICT 错误码', async () => {
    const http = makeHttp({
      post: vi.fn(async () => {
        throw new ApiError('CONFLICT', 'handoff conflict', 409);
      }),
    });
    const handler = buildHandler(http);
    await expect(handler.submitHandoff({ orderId: 'ORD-1', operator: 'alice' })).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });

  it('列表重复加载结果稳定（幂等读）', async () => {
    const page: PageResult<PurchaseDelayItem> = { items: [makeItem()], total: 1, page: 1, pageSize: 20 } as unknown as PageResult<PurchaseDelayItem>;
    const http = makeHttp({ get: vi.fn(async () => page) } as unknown as Parameters<typeof makeHttp>[0]);
    const handler = buildHandler(http);
    const a = await handler.loadDelays({ page: 1, pageSize: 20 });
    const b = await handler.loadDelays({ page: 1, pageSize: 20 });
    expect(a).toEqual(b);
    expect(http.get).toHaveBeenCalledTimes(2);
  });
});
