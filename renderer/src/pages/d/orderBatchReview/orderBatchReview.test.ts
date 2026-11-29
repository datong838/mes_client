import { describe, it, expect, vi } from 'vitest';
import {
  ApiError,
  ERROR_CODES,
  ORDER_BATCH_REVIEW_ENDPOINT,
  fetchOrderBatchReview,
  normalizePage,
  validateQuery,
  type HttpClientLike,
  type OrderBatchReviewPage,
} from './orderBatchReview.js';

function makeClient(payload: unknown): HttpClientLike {
  return {
    get: vi.fn(async () => payload),
  } as unknown as HttpClientLike;
}

const samplePayload: OrderBatchReviewPage = {
  items: [
    {
      batchId: 'b1',
      batchNo: 'B-001',
      orderNo: 'SO-1001',
      customerName: '客户A',
      plannedDeliveryDate: '2025-01-10',
      status: 'PARTIAL',
      lines: [
        {
          lineId: 'l1',
          sku: 'SKU-1',
          productName: '产品一',
          orderedQty: 100,
          deliveredQty: 40,
          pendingQty: 60,
          unit: '件',
        },
      ],
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('orderBatchReview 页面数据层', () => {
  it('正常路径：校验查询并调用真 API 端点返回分页数据', async () => {
    const client = makeClient(samplePayload);
    const result = await fetchOrderBatchReview(client, {
      keyword: ' SO-1001 ',
      status: 'PARTIAL',
      page: 1,
      pageSize: 20,
    });
    expect(result.total).toBe(1);
    expect(result.items[0]?.batchNo).toBe('B-001');
    expect(result.items[0]?.lines[0]?.pendingQty).toBe(60);
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(ORDER_BATCH_REVIEW_ENDPOINT, {
      keyword: 'SO-1001',
      status: 'PARTIAL',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：页码/分页大小/状态非法时抛出 E_INVALID_QUERY 且不发起请求', async () => {
    const client = makeClient(samplePayload);
    await expect(fetchOrderBatchReview(client, { page: 0 })).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_QUERY,
    });
    await expect(fetchOrderBatchReview(client, { pageSize: 9999 })).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_QUERY,
    });
    await expect(
      fetchOrderBatchReview(client, { status: 'UNKNOWN' as unknown as 'PENDING' }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_QUERY });
    expect(client.get).not.toHaveBeenCalled();
    expect(() => validateQuery({ page: -1 })).toThrow(ApiError);
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且请求参数稳定', async () => {
    const client = makeClient(samplePayload);
    const q = { keyword: 'SO-1001', status: 'ALL' as const, page: 1, pageSize: 20 };
    const first = await fetchOrderBatchReview(client, q);
    const second = await fetchOrderBatchReview(client, q);
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls[0]).toEqual(calls[1]);
    expect(calls[0]?.[1]).toEqual({ keyword: 'SO-1001', status: undefined, page: 1, pageSize: 20 });
  });

  it('服务端响应非法时抛出 E_SERVER', () => {
    expect(() => normalizePage(null)).toThrow(ApiError);
    expect(() => normalizePage({ items: 'bad' })).toThrow(ApiError);
  });
});
