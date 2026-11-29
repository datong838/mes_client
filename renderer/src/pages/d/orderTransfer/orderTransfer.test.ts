import { describe, it, expect, vi } from 'vitest';
import {
  ORDER_TRANSFER_API_PATH,
  OrderTransferApiError,
  fetchOrderTransferPage,
  normalizePageResult,
  validateQuery,
  type HttpClientLike,
  type OrderTransferPageResult,
} from './orderTransfer.js';

function makeClient(result: unknown): HttpClientLike {
  return {
    get: vi.fn(async () => result),
  } as unknown as HttpClientLike;
}

const samplePayload = {
  items: [
    {
      transferId: 'T1',
      transferNo: 'TR-0001',
      status: 'PENDING',
      fromWarehouse: 'WH-A',
      toWarehouse: 'WH-B',
      applicant: 'alice',
      createdAt: '2024-01-01T00:00:00Z',
      lines: [
        {
          lineId: 'L1',
          skuCode: 'SKU-1',
          skuName: '商品1',
          fromWarehouse: 'WH-A',
          toWarehouse: 'WH-B',
          quantity: 10,
          unit: '件',
        },
      ],
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('orderTransfer page api', () => {
  it('正常路径：调用真 API 路径并解析分页结果', async () => {
    const client = makeClient(samplePayload);
    const result: OrderTransferPageResult = await fetchOrderTransferPage(client, {
      keyword: 'TR',
      status: 'PENDING',
      page: 1,
      pageSize: 20,
    });
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(ORDER_TRANSFER_API_PATH, {
      page: 1,
      pageSize: 20,
      keyword: 'TR',
      status: 'PENDING',
    });
    expect(result.total).toBe(1);
    expect(result.items[0]?.transferNo).toBe('TR-0001');
    expect(result.items[0]?.lines[0]?.skuCode).toBe('SKU-1');
  });

  it('参数非法：page/pageSize/status 校验抛 E_INVALID_PARAM', () => {
    expect(() => validateQuery({ page: 0, pageSize: 20 })).toThrowError(OrderTransferApiError);
    expect(() => validateQuery({ page: 1, pageSize: 0 })).toThrowError(/pageSize/);
    expect(() => validateQuery({ page: 1, pageSize: 20, status: 'UNKNOWN' })).toThrowError(
      /status/,
    );
    expect(() => validateQuery(null)).toThrowError(/查询参数/);
  });

  it('重复提交（幂等）：相同查询多次调用返回一致结果且不产生副作用', async () => {
    const client = makeClient(samplePayload);
    const q = { keyword: '', status: '' as const, page: 1, pageSize: 20 };
    const first = await fetchOrderTransferPage(client, q);
    const second = await fetchOrderTransferPage(client, q);
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls[0]).toEqual(calls[1]);
  });

  it('响应异常：非对象返回 E_BAD_RESPONSE', () => {
    expect(() => normalizePageResult(null)).toThrowError(/非对象/);
    expect(() => normalizePageResult(42)).toThrowError(/非对象/);
  });
});
