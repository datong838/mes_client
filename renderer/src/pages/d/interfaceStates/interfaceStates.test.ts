import { describe, expect, it, vi } from 'vitest';
import {
  fetchInterfaceStates,
  InterfaceStatesError,
  validateQuery,
  formatHeartbeat,
  INTERFACE_STATES_PATH,
  type ApiClient,
  type InterfaceStatesResponse,
} from './interfaceStates.js';

function makeClient(resp: InterfaceStatesResponse): ApiClient {
  return {
    get: vi.fn(async () => resp),
  } as unknown as ApiClient;
}

const sample: InterfaceStatesResponse = {
  updatedAt: '2024-05-01T08:00:00.000Z',
  items: [
    {
      terminalId: 'T-001',
      terminalName: '收货终端 1 号',
      kind: 'receiving',
      state: 'online',
      lastHeartbeat: '2024-05-01T07:59:00.000Z',
      pendingCount: 3,
    },
    {
      terminalId: 'T-002',
      terminalName: '报工终端 1 号',
      kind: 'reporting',
      state: 'offline',
      lastHeartbeat: '2024-05-01T07:00:00.000Z',
      pendingCount: 0,
      message: '心跳超时',
    },
  ],
};

describe('validateQuery', () => {
  it('正常路径：合法 kind 与 keyword 被保留并 trim', () => {
    expect(validateQuery({ kind: 'receiving', keyword: '  T-001  ' })).toEqual({
      kind: 'receiving',
      keyword: 'T-001',
    });
    expect(validateQuery({})).toEqual({});
  });

  it('参数非法：非法 kind 抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ kind: 'unknown' as never })).toThrowError(InterfaceStatesError);
    try {
      validateQuery({ kind: 'unknown' as never });
    } catch (err) {
      expect((err as InterfaceStatesError).code).toBe('INVALID_QUERY');
    }
  });

  it('参数非法：keyword 超长抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ keyword: 'x'.repeat(65) })).toThrowError(/64/);
  });
});

describe('fetchInterfaceStates', () => {
  it('正常路径：调用真实 API 路径并返回数据', async () => {
    const client = makeClient(sample);
    const resp = await fetchInterfaceStates(client, { kind: 'receiving' });
    expect(resp.items).toHaveLength(2);
    expect(client.get).toHaveBeenCalledTimes(1);
    const [path, init] = (client.get as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [
      string,
      { query: Record<string, string> },
    ];
    expect(path).toBe(INTERFACE_STATES_PATH);
    expect(init.query).toEqual({ kind: 'receiving' });
  });

  it('参数非法：非法 kind 不发起请求', async () => {
    const client = makeClient(sample);
    await expect(fetchInterfaceStates(client, { kind: 'bad' as never })).rejects.toMatchObject({
      code: 'INVALID_QUERY',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且路径相同', async () => {
    const client = makeClient(sample);
    const a = await fetchInterfaceStates(client, { keyword: 'T-001' });
    const b = await fetchInterfaceStates(client, { keyword: 'T-001' });
    expect(a).toEqual(b);
    expect(client.get).toHaveBeenCalledTimes(2);
    const calls = (client.get as unknown as ReturnType<typeof vi.fn>).mock.calls as Array<[
      string,
      { query: Record<string, string> },
    ]>;
    expect(calls[0][0]).toBe(calls[1][0]);
    expect(calls[0][1].query).toEqual(calls[1][1].query);
  });

  it('服务端响应非法：缺少 items 抛 SERVER_ERROR', async () => {
    const client: ApiClient = { get: vi.fn(async () => ({}) as never) };
    await expect(fetchInterfaceStates(client, {})).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });

  it('网络异常：抛 NETWORK_ERROR', async () => {
    const client: ApiClient = {
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    };
    await expect(fetchInterfaceStates(client, {})).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});

describe('formatHeartbeat', () => {
  it('正常路径：合法 ISO 时间可格式化', () => {
    expect(formatHeartbeat('2024-05-01T08:00:00.000Z')).not.toBe('未知');
  });

  it('参数非法：非法时间返回未知', () => {
    expect(formatHeartbeat('not-a-date')).toBe('未知');
  });

  it('重复调用（幂等）：相同输入输出一致', () => {
    const iso = '2024-05-01T08:00:00.000Z';
    expect(formatHeartbeat(iso)).toBe(formatHeartbeat(iso));
  });
});
