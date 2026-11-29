import { describe, expect, it, vi } from 'vitest';
import {
  ERR_FETCH_FAILED,
  ERR_INVALID_QUERY,
  ORDER_RECEIPT_FOLLOWUP_API,
  PageError,
  STATUS_LABEL,
  fetchOrderReceiptFollowup,
  formatReceiptTime,
  validateQuery,
  type ApiClient,
  type OrderReceiptFollowupPageResult,
  type OrderReceiptFollowupQuery,
} from './orderReceiptFollowup.js';

function makeClient(payload: unknown): ApiClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as ApiClient;}

const validQuery: OrderReceiptFollowupQuery = {
  orderNo: 'SO-001',
  batchNo: 'B-01',
  status: 'PENDING',
  page: 1,
  pageSize: 20,
};

const validPayload: OrderReceiptFollowupPageResult = {
  items: [
    {
      batchNo: 'B-01',
      orderNo: 'SO-001',
      deliveryQty: 12,
      receiptStatus: 'PENDING',
      receiptTime: null,
      follower: 'alice',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('fetchOrderReceiptFollowup', () => {
  it('正常路径：调用真实 API 路径并返回规范化结果', async () => {
    const client = makeClient(validPayload);
    const result = await fetchOrderReceiptFollowup(client, validQuery);
    expect(result.total).toBe(1);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].batchNo).toBe('B-01');
    expect(client.get).toHaveBeenCalledTimes(1);
    const [path, params] = (client.get as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(path).toBe(ORDER_RECEIPT_FOLLOWUP_API);
    expect(params).toEqual({
      page: 1,
      pageSize: 20,
      orderNo: 'SO-001',
      batchNo: 'B-01',
      status: 'PENDING',
    });
  });

  it('参数非法：page 非正整数时抛 E_INVALID_QUERY 且不发起请求', async () => {
    const client = makeClient(validPayload);
    await expect(
      fetchOrderReceiptFollowup(client, { ...validQuery, page: 0 }),
    ).rejects.toMatchObject({ code: ERR_INVALID_QUERY });
    expect(client.get).not.toHaveBeenCalled();
    expect(() => validateQuery({ ...validQuery, pageSize: 0 })).toThrow(PageError);
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且参数相同', async () => {
    const client = makeClient(validPayload);
    const first = await fetchOrderReceiptFollowup(client, validQuery);
    const second = await fetchOrderReceiptFollowup(client, validQuery);
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
    const calls = (client.get as unknown as ReturnType<typeof vi.fn>).mock.calls;
    expect(calls[0][1]).toEqual(calls[1][1]);
  });

  it('上游异常：客户端抛错时包装为 E_FETCH_FAILED', async () => {
    const client: ApiClient = {
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    await expect(fetchOrderReceiptFollowup(client, validQuery)).rejects.toMatchObject({
      code: ERR_FETCH_FAILED,
    });
  });
});

describe('formatReceiptTime / STATUS_LABEL', () => {
  it('空值返回占位符', () => {
    expect(formatReceiptTime(null)).toBe('-');
    expect(formatReceiptTime('')).toBe('-');
  });

  it('非法日期原样返回', () => {
    expect(formatReceiptTime('not-a-date')).toBe('not-a-date');
  });

  it('状态标签覆盖全部状态', () => {
    expect(STATUS_LABEL.PENDING).toBe('待回执');
    expect(STATUS_LABEL.RECEIVED).toBe('已回执');
    expect(STATUS_LABEL.OVERDUE).toBe('已逾期');
    expect(STATUS_LABEL.REJECTED).toBe('已驳回');
  });
});
