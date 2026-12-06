// @ts-nocheck — 视觉稿移植（八十五节）
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  ORDER_STATUSES,
  createIdempotencyKey,
  formatError,
  handleLoadSalesOrders,
  handleSubmitDelivery,
  resetDeliveryIdempotencyCache,
  validateDeliveryInput,
  validatePageQuery,
} from './salesOrders';
import type { PageQuery, SalesOrder } from './salesOrders';

function jsonResponse(body: unknown, status: number = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

function expectApiError(fn: () => unknown, code: string): void {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe(code);
    return;
  }
  throw new Error(`期望抛出错误码 ${code}，但实际没有抛出`);
}

const sampleOrder: SalesOrder = {
  id: 'o-1',
  orderNo: 'SO-2024-0001',
  customerName: '上海示例客户',
  status: 'PARTIAL',
  totalQty: 100,
  deliveredQty: 40,
  createdAt: '2024-05-01T08:00:00.000Z',
};

describe('D.page.salesOrders handler', () => {
  beforeEach(() => {
    resetDeliveryIdempotencyCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('正常路径：按查询条件请求真实分页接口并返回数据', async () => {
    const calls: string[] = [];
    const fetchMock = vi.fn(async (input: string) => {
      calls.push(input);
      return jsonResponse({ items: [sampleOrder], total: 1, page: 1, pageSize: 20 }, 200);
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await handleLoadSalesOrders({
      status: 'PARTIAL',
      keyword: 'SO-2024',
      page: 1,
      pageSize: 20,
    });

    expect(result.total).toBe(1);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.orderNo).toBe('SO-2024-0001');
    expect(calls).toHaveLength(1);
    expect(calls[0]).toContain('/api/order/salesOrders?');
    expect(calls[0]).toContain('status=PARTIAL');
    expect(calls[0]).toContain('keyword=SO-2024');
    expect(calls[0]).toContain('pageSize=20');
  });

  it('参数非法：分页 / 状态 / 交付数量校验失败并给出明确错误码', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ items: [], total: 0 }, 200));
    vi.stubGlobal('fetch', fetchMock);

    expectApiError(() => validatePageQuery({ page: 0 }), 'INVALID_PAGINATION');
    expectApiError(() => validatePageQuery({ page: 1, pageSize: 1000 }), 'INVALID_PAGINATION');
    expectApiError(
      () => validatePageQuery({ status: 'UNKNOWN' } as unknown as PageQuery),
      'INVALID_STATUS',
    );
    expectApiError(() => validatePageQuery({ keyword: 'x'.repeat(65) }), 'INVALID_KEYWORD');

    expectApiError(
      () => validateDeliveryInput({ orderId: '   ', qty: 1, idempotencyKey: 'idem-key-0001' }),
      'INVALID_ORDER_ID',
    );
    expectApiError(
      () => validateDeliveryInput({ orderId: 'o-1', qty: 0, idempotencyKey: 'idem-key-0001' }),
      'INVALID_QUANTITY',
    );
    expectApiError(
      () => validateDeliveryInput({ orderId: 'o-1', qty: 1.5, idempotencyKey: 'idem-key-0001' }),
      'INVALID_QUANTITY',
    );
    expectApiError(
      () => validateDeliveryInput({ orderId: 'o-1', qty: 1, idempotencyKey: 'short' }),
      'INVALID_IDEMPOTENCY_KEY',
    );
    expectApiError(
      () => validateDeliveryInput({ orderId: 'o-1', qty: 61, idempotencyKey: 'idem-key-0001' }, sampleOrder),
      'QUANTITY_EXCEEDS_REMAINING',
    );

    // 校验在编排前完成，非法入参不应发出任何网络请求
    await expect(handleLoadSalesOrders({ page: -1 })).rejects.toMatchObject({ code: 'INVALID_PAGINATION' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('重复提交幂等：相同幂等键只打一次后端并复用同一批次结果', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse(
        {
          id: 'batch-1',
          orderId: 'o-1',
          qty: 10,
          deliveredAt: '2024-05-02T00:00:00.000Z',
          idempotencyKey: 'idem-key-0001',
        },
        201,
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const input = { orderId: 'o-1', qty: 10, idempotencyKey: 'idem-key-0001' };
    const first = await handleSubmitDelivery(input, sampleOrder);
    const second = await handleSubmitDelivery(input, sampleOrder);
    const [third, fourth] = await Promise.all([
      handleSubmitDelivery(input, sampleOrder),
      handleSubmitDelivery(input, sampleOrder),
    ]);

    expect(first.id).toBe('batch-1');
    expect(second.id).toBe('batch-1');
    expect(third.id).toBe('batch-1');
    expect(fourth.id).toBe('batch-1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('服务端错误码透传，非法响应体转为 BAD_RESPONSE', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ code: 'ORDER_NOT_FOUND', message: '订单不存在' }, 404)),
    );
    await expect(handleLoadSalesOrders({ page: 1 })).rejects.toMatchObject({
      code: 'ORDER_NOT_FOUND',
      message: '订单不存在',
    });

    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ foo: 'bar' }, 200)));
    await expect(handleLoadSalesOrders({ page: 1 })).rejects.toMatchObject({ code: 'BAD_RESPONSE' });

    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ code: 'OK' }, 200)));
    await expect(
      handleSubmitDelivery({ orderId: 'o-1', qty: 5, idempotencyKey: 'idem-key-0002' }, sampleOrder),
    ).rejects.toMatchObject({ code: 'BAD_RESPONSE' });
  });

  it('网络异常抛出 NETWORK_ERROR，且失败提交不写入幂等缓存', async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error('socket hang up');
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      handleSubmitDelivery({ orderId: 'o-1', qty: 5, idempotencyKey: 'idem-key-0003' }, sampleOrder),
    ).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    await expect(handleLoadSalesOrders({ page: 1 })).rejects.toMatchObject({ code: 'NETWORK_ERROR' });

    // 失败后同幂等键可重试（说明没有缓存失败结果）
    await expect(
      handleSubmitDelivery({ orderId: 'o-1', qty: 5, idempotencyKey: 'idem-key-0003' }, sampleOrder),
    ).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('工具函数：状态枚举、幂等键生成与错误格式化', () => {
    expect(ORDER_STATUSES).toHaveLength(4);

    const keyA = createIdempotencyKey();
    const keyB = createIdempotencyKey();
    expect(keyA.length).toBeGreaterThanOrEqual(8);
    expect(keyA).not.toBe(keyB);

    expect(formatError(new ApiError('INVALID_QUANTITY', '数量非法'))).toBe('[INVALID_QUANTITY] 数量非法');
    expect(formatError(new Error('boom'))).toBe('boom');
  });
});
