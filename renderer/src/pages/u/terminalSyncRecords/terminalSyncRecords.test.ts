import { describe, it, expect, vi } from 'vitest';
import {
  fetchTerminalSyncRecords,
  validateQuery,
  validateResponse,
  TerminalSyncRecordsError,
  TERMINAL_SYNC_RECORDS_ENDPOINT,
  type ApiClientLike,
  type TerminalSyncRecordsQuery,
} from './terminalSyncRecords.js';

function makeClient(payload: unknown): ApiClientLike {
  return {
    get: vi.fn(async () => payload),
  } as unknown as ApiClientLike;
}

const validPayload = {
  items: [
    {
      id: 'r1',
      terminalId: 'T-001',
      terminalName: '一号终端',
      status: 'success',
      syncedAt: '2024-05-01T10:00:00Z',
      recordCount: 12,
      message: 'ok',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('terminalSyncRecords', () => {
  it('正常路径：调用真实 API 端点并返回校验后的数据', async () => {
    const client = makeClient(validPayload);
    const query: TerminalSyncRecordsQuery = { terminalId: 'T-001', status: 'success', page: 1, pageSize: 20 };
    const resp = await fetchTerminalSyncRecords(client, query);

    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(TERMINAL_SYNC_RECORDS_ENDPOINT, {
      page: 1,
      pageSize: 20,
      terminalId: 'T-001',
      status: 'success',
    });
    expect(resp.total).toBe(1);
    expect(resp.items[0]?.terminalId).toBe('T-001');
    expect(resp.items[0]?.status).toBe('success');
  });

  it('参数非法：页码/页大小/状态非法时抛出错误码且不发起请求', async () => {
    const client = makeClient(validPayload);

    await expect(
      fetchTerminalSyncRecords(client, { page: 0, pageSize: 20, status: '' }),
    ).rejects.toMatchObject({ code: 'INVALID_PAGE' });

    await expect(
      fetchTerminalSyncRecords(client, { page: 1, pageSize: 0, status: '' }),
    ).rejects.toMatchObject({ code: 'INVALID_PAGE_SIZE' });

    await expect(
      fetchTerminalSyncRecords(client, {
        page: 1,
        pageSize: 20,
        status: 'bogus' as unknown as TerminalSyncRecordsQuery['status'],
      }),
    ).rejects.toMatchObject({ code: 'INVALID_STATUS' });

    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且参数稳定', async () => {
    const client = makeClient(validPayload);
    const query: TerminalSyncRecordsQuery = { terminalId: '', status: '', page: 1, pageSize: 20 };

    const first = await fetchTerminalSyncRecords(client, query);
    const second = await fetchTerminalSyncRecords(client, query);

    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls[0]).toEqual(calls[1]);
    expect(calls[0]?.[1]).toEqual({ page: 1, pageSize: 20 });
  });

  it('响应非法：结构不合法时抛出 INVALID_RESPONSE', () => {
    expect(() => validateResponse(null)).toThrow(TerminalSyncRecordsError);
    expect(() => validateResponse({ items: 'x', total: 1 })).toThrow(/items/);
    expect(() => validateResponse({ items: [], total: 'x' })).toThrow(/total/);
    expect(() =>
      validateResponse({ items: [{ id: 'r1', terminalId: 'T', status: 'weird' }], total: 1 }),
    ).toThrow(/状态非法/);
  });

  it('validateQuery 对合法入参不抛错', () => {
    expect(() => validateQuery({ page: 1, pageSize: 20, status: '' })).not.toThrow();
    expect(() => validateQuery({ page: 2, pageSize: 50, status: 'failed' })).not.toThrow();
  });
});
