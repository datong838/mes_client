import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  SalesTaskRouteError,
  buildIdempotencyKey,
  convertToOrder,
  createSalesTask,
  fetchSalesTaskRoutes,
  validateCreateInput,
  type SalesTaskRouteItem,
  type TypedHttpClient,
} from './salesTaskRoute.js';

function makeItem(overrides: Partial<SalesTaskRouteItem> = {}): SalesTaskRouteItem {
  return {
    id: 't-1',
    customerName: '客户A',
    demandNo: 'DEMAND001',
    taskNo: 'TASK001',
    orderNo: null,
    status: 'draft',
    amount: 1000,
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeClient(overrides: Partial<Record<keyof TypedHttpClient, unknown>> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeItem()], total: 1 })),
    post: vi.fn(async () => makeItem()),
    ...overrides,
  } as unknown as TypedHttpClient;
}

describe('salesTaskRoute 正常路径', () => {
  it('查询链路列表返回数据', async () => {
    const client = makeClient();
    const result = await fetchSalesTaskRoutes(client, '客户A');
    expect(result.total).toBe(1);
    expect(result.items[0]?.taskNo).toBe('TASK001');
    expect(client.get).toHaveBeenCalledWith('/api/tnet/page/salesTaskRoute/list', {
      page: 1,
      pageSize: 50,
      keyword: '客户A',
    });
  });

  it('创建销售任务成功并写入幂等键', async () => {
    const client = makeClient();
    const keys = new Set<string>();
    const created = await createSalesTask(
      client,
      { customerName: '客户A', demandNo: 'DEMAND001', amount: 1000 },
      keys,
    );
    expect(created.id).toBe('t-1');
    expect(keys.has(buildIdempotencyKey({ customerName: '客户A', demandNo: 'DEMAND001', amount: 1000 }))).toBe(true);
  });

  it('销售任务转销售订单成功', async () => {
    const client = makeClient({
      post: vi.fn(async () => makeItem({ status: 'ordered', orderNo: 'SO-001' } as unknown as Parameters<typeof makeItem>[0])),
    });
    const updated = await convertToOrder(client, 't-1');
    expect(updated.status).toBe('ordered');
    expect(updated.orderNo).toBe('SO-001');
  });
});

describe('salesTaskRoute 参数非法', () => {
  it('客户名称为空抛 E_INVALID_PARAM', () => {
    expect(() => validateCreateInput({ customerName: '  ', demandNo: 'DEMAND001', amount: 10 })).toThrowError(
      SalesTaskRouteError,
    );
    try {
      validateCreateInput({ customerName: '', demandNo: 'DEMAND001', amount: 10 });
    } catch (err) {
      expect((err as SalesTaskRouteError).code).toBe(ERROR_CODES.INVALID_PARAM);
    }
  });

  it('需求单号格式非法抛 E_INVALID_PARAM', () => {
    try {
      validateCreateInput({ customerName: '客户A', demandNo: 'a!', amount: 10 });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(SalesTaskRouteError);
      expect((err as SalesTaskRouteError).code).toBe(ERROR_CODES.INVALID_PARAM);
    }
  });

  it('金额非正数抛 E_INVALID_PARAM', () => {
    try {
      validateCreateInput({ customerName: '客户A', demandNo: 'DEMAND001', amount: -1 });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(SalesTaskRouteError);
      expect((err as SalesTaskRouteError).code).toBe(ERROR_CODES.INVALID_PARAM);
    }
  });

  it('转订单时任务 ID 为空抛 E_INVALID_PARAM', async () => {
    const client = makeClient();
    await expect(convertToOrder(client, '  ')).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_PARAM,
    });
  });
});

describe('salesTaskRoute 重复提交幂等', () => {
  it('同一客户+需求单号第二次提交抛 E_DUPLICATE_SUBMIT', async () => {
    const client = makeClient();
    const keys = new Set<string>();
    const input = { customerName: '客户A', demandNo: 'DEMAND001', amount: 1000 };
    await createSalesTask(client, input, keys);
    await expect(createSalesTask(client, input, keys)).rejects.toMatchObject({
      code: ERROR_CODES.DUPLICATE_SUBMIT,
    });
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it('接口失败后释放幂等键，可重试', async () => {
    const keys = new Set<string>();
    const failing = makeClient({
      post: vi.fn(async () => {
        throw { code: ERROR_CODES.NETWORK, message: '网络异常' };
      }),
    });
    const input = { customerName: '客户B', demandNo: 'DEMAND002', amount: 500 };
    await expect(createSalesTask(failing, input, keys)).rejects.toMatchObject({
      code: ERROR_CODES.NETWORK,
    });
    expect(keys.size).toBe(0);
    const ok = makeClient();
    const created = await createSalesTask(ok, input, keys);
    expect(created.id).toBe('t-1');
  });
});
