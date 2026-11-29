import { describe, it, expect, vi } from 'vitest';
import {
  fetchIncomingInspectionQueue,
  validateQuery,
  ValidationError,
  INCOMING_INSPECTION_QUEUE_PATH,
  type ApiClient,
  type IncomingInspectionTask,
  type PageResult,
} from './incomingInspectionQueue.js';

function makeTask(id: string): IncomingInspectionTask {
  return {
    id,
    taskNo: `TASK-${id}`,
    materialCode: `M-${id}`,
    materialName: `物料${id}`,
    supplierName: '供应商A',
    batchNo: `B-${id}`,
    quantity: 100,
    unit: 'PCS',
    status: 'PENDING',
    receivedAt: '2024-01-01T00:00:00Z',
    inspector: null,
  };
}

function makeClient(result: PageResult<IncomingInspectionTask>): ApiClient {
  return {
    get: vi.fn(async () => result),
    post: vi.fn(async () => undefined),
  } as unknown as ApiClient;
}

describe('incomingInspectionQueue', () => {
  it('正常路径：按查询参数请求真 API 并返回分页结果', async () => {
    const result: PageResult<IncomingInspectionTask> = {
      items: [makeTask('1'), makeTask('2')],
      total: 2,
      page: 1,
      pageSize: 20,
    };
    const client = makeClient(result);

    const data = await fetchIncomingInspectionQueue(client, {
      page: 1,
      pageSize: 20,
      status: 'PENDING',
      keyword: '  M-1  ',
    });

    expect(data.items).toHaveLength(2);
    expect(data.total).toBe(2);
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(INCOMING_INSPECTION_QUEUE_PATH, {
      page: 1,
      pageSize: 20,
      status: 'PENDING',
      keyword: 'M-1',
    });
  });

  it('参数非法：page/pageSize/status/keyword 校验抛错且不发起请求', async () => {
    const client = makeClient({ items: [], total: 0, page: 1, pageSize: 20 });

    expect(() => validateQuery({ page: 0, pageSize: 20 })).toThrow(ValidationError);
    expect(() => validateQuery({ page: 1, pageSize: 0 })).toThrow(ValidationError);
    expect(() => validateQuery({ page: 1, pageSize: 500 })).toThrow(ValidationError);
    expect(() =>
      validateQuery({ page: 1, pageSize: 20, status: 'UNKNOWN' as never }),
    ).toThrow(ValidationError);
    expect(() =>
      validateQuery({ page: 1, pageSize: 20, keyword: 'x'.repeat(101) }),
    ).toThrow(ValidationError);

    await expect(fetchIncomingInspectionQueue(client, { page: -1, pageSize: 20 })).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且请求参数相同', async () => {
    const result: PageResult<IncomingInspectionTask> = {
      items: [makeTask('9')],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const client = makeClient(result);
    const query = { page: 1, pageSize: 20 } as const;

    const first = await fetchIncomingInspectionQueue(client, query);
    const second = await fetchIncomingInspectionQueue(client, query);

    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls[0]).toEqual(calls[1]);
  });

  it('服务端返回结构非法时抛出 INVALID_RESPONSE', async () => {
    const client: ApiClient = {
      get: vi.fn(async () => ({}) as never),
      post: vi.fn(async () => undefined),
    } as unknown as ApiClient;
    await expect(fetchIncomingInspectionQueue(client, { page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });
});
