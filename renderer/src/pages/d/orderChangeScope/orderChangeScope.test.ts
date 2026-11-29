import { describe, expect, it, vi } from 'vitest';
import {
  ORDER_CHANGE_SCOPE_ENDPOINT,
  OrderChangeScopeApiError,
  fetchOrderChangeScope,
  validateQuery,
  type HttpClientLike,
  type OrderChangeScopePage,
} from './orderChangeScope.js';

function makeClient(result: OrderChangeScopePage): HttpClientLike {
  return {
    get: vi.fn(async () => result),
  } as unknown as HttpClientLike;
}

const samplePage: OrderChangeScopePage = {
  items: [
    {
      id: 'c1',
      orderNo: 'SO-2024-0001',
      customerName: '示例客户',
      batchNo: 'B2',
      originalDeliveryDate: '2024-06-01',
      changedDeliveryDate: '2024-06-15',
      reason: '产能调整',
      status: 'PENDING',
      requestedBy: '张三',
      requestedAt: '2024-05-20T10:00:00Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('orderChangeScope 数据访问', () => {
  it('正常路径：调用真 API 端点并返回分页数据', async () => {
    const client = makeClient(samplePage);
    const result = await fetchOrderChangeScope(client, { keyword: 'SO-2024', status: 'PENDING', page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.orderNo).toBe('SO-2024-0001');
    expect(client.get).toHaveBeenCalledTimes(1);
    const [path, params] = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls[0] as [string, Record<string, unknown>];
    expect(path).toBe(ORDER_CHANGE_SCOPE_ENDPOINT);
    expect(params.status).toBe('PENDING');
    expect(params.keyword).toBe('SO-2024');
  });

  it('参数非法：page/pageSize/status/keyword 校验抛错', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(OrderChangeScopeApiError);
    expect(() => validateQuery({ pageSize: 0 })).toThrowError(OrderChangeScopeApiError);
    expect(() => validateQuery({ pageSize: 999 })).toThrowError(OrderChangeScopeApiError);
    expect(() => validateQuery({ status: 'BAD' as never })).toThrowError(OrderChangeScopeApiError);
    expect(() => validateQuery({ keyword: 'x'.repeat(101) })).toThrowError(OrderChangeScopeApiError);
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且不产生副作用', async () => {
    const client = makeClient(samplePage);
    const first = await fetchOrderChangeScope(client, { page: 1, pageSize: 20 });
    const second = await fetchOrderChangeScope(client, { page: 1, pageSize: 20 });
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls[0]?.[0]).toBe(calls[1]?.[0]);
  });

  it('服务端返回结构非法时抛 INVALID_RESPONSE', async () => {
    const badClient: HttpClientLike = {
      get: vi.fn(async () => ({ items: null } as unknown as OrderChangeScopePage)),
    } as unknown as HttpClientLike;
    await expect(fetchOrderChangeScope(badClient, {})).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });
});
