import { describe, expect, it, vi } from 'vitest';
import {
  ORDER_ASSIST_API_PATH,
  createOrderAssistService,
  parseOrderAssistQuery,
  type ApiClient,
  type OrderAssistQuery
} from './orderAssist.js';

interface RecordedCall {
  path: string;
  params?: Readonly<Record<string, string>>;
}

const deliveryPayload = {
  orderId: 'ORD-1001',
  orderNo: 'SO-2024001',
  status: 'DELIVERING',
  summary: '客户确认周五上午送达仓库',
  updatedAt: '2024-05-01T08:00:00.000Z',
  messages: [
    {
      id: 'msg-1',
      channel: 'IM',
      sender: '客户-王先生',
      content: '请周五上午送到 3 号仓',
      createdAt: '2024-05-01T07:30:00.000Z'
    }
  ]
};

function createFakeClient(
  handler: (path: string, params?: Readonly<Record<string, string>>) => Promise<unknown>
): { client: ApiClient; calls: RecordedCall[] } {
  const calls: RecordedCall[] = [];
  const client: ApiClient = {
    get<T>(path: string, params?: Readonly<Record<string, string>>): Promise<T> {
      calls.push(params === undefined ? { path } : { path, params });
      return handler(path, params).then((payload) => payload as T);
    }
  };
  return { client, calls };
}

describe('D.page.orderAssist', () => {
  it('正常路径：拉取订单交付沟通内容并规范化', async () => {
    const { client, calls } = createFakeClient(async () => deliveryPayload);
    const service = createOrderAssistService(client);

    const result = await service.load({ tenantId: 't-1', orderId: 'ORD-1001', requestId: 'req-1' });

    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('expect success result');
    expect(result.data.orderNo).toBe('SO-2024001');
    expect(result.data.summary).toContain('周五');
    expect(result.data.messages).toHaveLength(1);
    expect(result.data.messages[0]?.channel).toBe('IM');
    expect(calls).toHaveLength(1);
    expect(calls[0]?.path).toBe(ORDER_ASSIST_API_PATH);
    expect(calls[0]?.params).toEqual({ tenantId: 't-1', orderId: 'ORD-1001', requestId: 'req-1' });
  });

  it('参数非法：orderId 空白时返回 INVALID_ARGUMENT 且不发起请求', async () => {
    const { client, calls } = createFakeClient(async () => deliveryPayload);
    const service = createOrderAssistService(client);

    const parsed = parseOrderAssistQuery({ tenantId: 't-1', orderId: '   ' });
    expect(parsed.ok).toBe(false);

    const result = await service.load({ tenantId: 't-1', orderId: '   ' });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expect failure result');
    expect(result.code).toBe('INVALID_ARGUMENT');
    expect(calls).toHaveLength(0);

    const missingTenant = await service.load({ orderId: 'ORD-1001' });
    expect(missingTenant.ok).toBe(false);
    if (missingTenant.ok) throw new Error('expect failure result');
    expect(missingTenant.code).toBe('INVALID_ARGUMENT');
    expect(calls).toHaveLength(0);
  });

  it('重复提交：相同幂等键只请求一次并复用结果', async () => {
    const handler = vi.fn(async (_path: string, _params?: Readonly<Record<string, string>>) => deliveryPayload);
    const { client, calls } = createFakeClient(handler);
    const service = createOrderAssistService(client);
    const query: OrderAssistQuery = { tenantId: 't-1', orderId: 'ORD-1001', requestId: 'req-dup' };

    const [first, second] = await Promise.all([service.load(query), service.load(query)]);
    const third = await service.load(query);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(calls).toHaveLength(1);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(third.ok).toBe(true);
    if (!first.ok || !third.ok) throw new Error('expect success results');
    expect(first.data).toBe(third.data);

    service.reset();
    await service.load(query);
    expect(handler).toHaveBeenCalledTimes(2);
  });

  it('上游异常：404 映射为 NOT_FOUND', async () => {
    const notFound = Object.assign(new Error('order not found'), { status: 404 });
    const { client } = createFakeClient(async () => {
      throw notFound;
    });
    const service = createOrderAssistService(client);

    const result = await service.load({ tenantId: 't-1', orderId: 'ORD-404' });

    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expect failure result');
    expect(result.code).toBe('NOT_FOUND');
    expect(result.message).toBe('order not found');
  });

  it('上游结构异常：无法规范化时返回 UPSTREAM_ERROR', async () => {
    const { client } = createFakeClient(async () => ({ foo: 'bar' }));
    const service = createOrderAssistService(client);

    const result = await service.load({ tenantId: 't-1', orderId: 'ORD-1001' });

    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expect failure result');
    expect(result.code).toBe('UPSTREAM_ERROR');
  });
});
