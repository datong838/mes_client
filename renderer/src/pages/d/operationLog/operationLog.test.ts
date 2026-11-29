import { describe, expect, it, vi } from 'vitest';
import {
  fetchOperationLog,
  OperationLogApiError,
  OPERATION_LOG_ENDPOINT,
  validateQuery,
  type OperationLogApiClient,
  type OperationLogPage,
} from './operationLog.js';

function makeClient(result: OperationLogPage): OperationLogApiClient {
  return {
    get: vi.fn(async () => result),
  } as unknown as OperationLogApiClient;
}

const samplePage: OperationLogPage = {
  items: [
    {
      id: 'log-1',
      operator: 'alice',
      action: 'login',
      target: 'portal',
      detail: '登录成功',
      ip: '10.0.0.1',
      createdAt: '2024-01-01T00:00:00Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('operationLog fetch', () => {
  it('正常路径：返回分页数据并携带查询参数', async () => {
    const client = makeClient(samplePage);
    const result = await fetchOperationLog(client, { keyword: 'alice', page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.operator).toBe('alice');
    expect(client.get).toHaveBeenCalledWith(OPERATION_LOG_ENDPOINT, {
      keyword: 'alice',
      action: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：page 为 0 时抛出 E_INVALID_PAGE 且不发起请求', async () => {
    const client = makeClient(samplePage);
    await expect(fetchOperationLog(client, { page: 0, pageSize: 20 })).rejects.toMatchObject({
      code: 'E_INVALID_PAGE',
    });
    expect(client.get).not.toHaveBeenCalled();
    expect(validateQuery({ page: 1, pageSize: 0 })?.code).toBe('E_INVALID_PAGE_SIZE');
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且参数相同', async () => {
    const client = makeClient(samplePage);
    const q = { keyword: 'alice', action: 'login', page: 2, pageSize: 10 };
    const first = await fetchOperationLog(client, q);
    const second = await fetchOperationLog(client, q);
    expect(second).toEqual(first);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls.length).toBe(2);
    expect(calls[0]).toEqual(calls[1]);
  });

  it('响应格式非法：抛出 E_BAD_RESPONSE', async () => {
    const client: OperationLogApiClient = {
      get: vi.fn(async () => ({}) as unknown as OperationLogPage),
    } as unknown as OperationLogApiClient;
    await expect(fetchOperationLog(client, { page: 1, pageSize: 20 })).rejects.toBeInstanceOf(
      OperationLogApiError,
    );
  });
});
