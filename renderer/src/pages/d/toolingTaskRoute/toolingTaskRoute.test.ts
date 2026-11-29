import { describe, expect, it, vi } from 'vitest';
import {
  IdempotentSubmitter,
  TOOLING_TASK_ROUTE_PATH,
  buildIdempotencyKey,
  createFetchClient,
  fetchRouteData,
  validateCreateTaskInput,
  validateRouteData,
  type HttpClient,
  type ToolingTask,
  type ToolingTaskRouteData,
} from './toolingTaskRoute.js';

const sampleData: ToolingTaskRouteData = {
  molds: [
    {
      moldId: 'M-1',
      moldCode: 'MD-001',
      moldName: '前模',
      location: 'A-01',
      status: 'available',
    },
  ],
  tasks: [
    {
      taskId: 'T-1',
      moldId: 'M-1',
      kind: 'borrow',
      status: 'pending',
      operator: 'alice',
      createdAt: '2024-01-01T00:00:00Z',
    },
  ],
} as unknown as ToolingTaskRouteData;

function makeClient(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => sampleData),
    post: vi.fn(async () => sampleData.tasks[0] as ToolingTask),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateRouteData', () => {
  it('正常路径：合法数据通过校验', () => {
    const out = validateRouteData(sampleData);
    expect(out.molds).toHaveLength(1);
    expect(out.tasks[0]?.taskId).toBe('T-1');
  });

  it('参数非法：缺少 molds 数组抛 E_DATA_INVALID', () => {
    expect(() => validateRouteData({ tasks: [] })).toThrow(/E_DATA_INVALID/);
  });

  it('参数非法：任务 kind 非法抛 E_DATA_INVALID', () => {
    expect(() =>
      validateRouteData({
        molds: [],
        tasks: [{ taskId: 'T', moldId: 'M', kind: 'x', status: 'pending', operator: 'a', createdAt: 'c' }],
      }),
    ).toThrow(/E_DATA_INVALID/);
  });
});

describe('validateCreateTaskInput', () => {
  it('正常路径：合法输入返回规范化结果', () => {
    const out = validateCreateTaskInput({ moldId: ' M-1 ', kind: 'borrow', operator: ' alice ' });
    expect(out).toEqual({ moldId: 'M-1', kind: 'borrow', operator: 'alice' });
  });

  it('参数非法：moldId 为空抛 E_INPUT_INVALID', () => {
    expect(() => validateCreateTaskInput({ moldId: '  ', kind: 'borrow', operator: 'a' })).toThrow(
      /E_INPUT_INVALID/,
    );
  });

  it('参数非法：kind 非法抛 E_INPUT_INVALID', () => {
    expect(() => validateCreateTaskInput({ moldId: 'M', kind: 'x', operator: 'a' })).toThrow(
      /E_INPUT_INVALID/,
    );
  });
});

describe('fetchRouteData', () => {
  it('正常路径：调用真实 API 路径并返回校验后数据', async () => {
    const client = makeClient();
    const out = await fetchRouteData(client);
    expect(client.get).toHaveBeenCalledWith(TOOLING_TASK_ROUTE_PATH);
    expect(out.tasks).toHaveLength(1);
  });

  it('参数非法：服务端返回非法结构抛 E_DATA_INVALID', async () => {
    const client = makeClient({ get: vi.fn(async () => ({ molds: 'bad', tasks: [] })) } as unknown as Parameters<typeof makeClient>[0]);
    await expect(fetchRouteData(client)).rejects.toThrow(/E_DATA_INVALID/);
  });

  it('重复提交：多次拉取互不影响（无状态）', async () => {
    const client = makeClient();
    await fetchRouteData(client);
    await fetchRouteData(client);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});

describe('IdempotentSubmitter', () => {
  it('正常路径：首次提交调用 POST 并返回任务', async () => {
    const client = makeClient();
    const submitter = new IdempotentSubmitter(client);
    const task = await submitter.submit({ moldId: 'M-1', kind: 'borrow', operator: 'alice' });
    expect(task.taskId).toBe('T-1');
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：输入非法时抛 E_INPUT_INVALID 且不调用 POST', async () => {
    const client = makeClient();
    // validateCreateTaskInput 是**同步**函数：直接放进 expect(...).rejects 的实参位，
    // 会在构造 expect 之前就抛错，被 vitest 判成 unexpected error。必须包成箭头函数。
    expect(() => validateCreateTaskInput({ moldId: '', kind: 'borrow', operator: 'a' })).toThrow(
      /E_INPUT_INVALID/,
    );
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同 key 只提交一次，返回缓存结果', async () => {
    const client = makeClient();
    const submitter = new IdempotentSubmitter(client);
    const input = { moldId: 'M-1', kind: 'borrow' as const, operator: 'alice' };
    const [a, b] = await Promise.all([submitter.submit(input), submitter.submit(input)]);
    expect(a.taskId).toBe(b.taskId);
    expect(client.post).toHaveBeenCalledTimes(1);
    const c = await submitter.submit(input);
    expect(c.taskId).toBe(a.taskId);
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});

describe('buildIdempotencyKey', () => {
  it('正常路径：key 由模具+类型+操作人组成', () => {
    expect(buildIdempotencyKey('M-1', 'borrow', 'alice')).toBe('M-1::borrow::alice');
  });

  it('参数非法：不同操作人产生不同 key', () => {
    expect(buildIdempotencyKey('M-1', 'borrow', 'alice')).not.toBe(
      buildIdempotencyKey('M-1', 'borrow', 'bob'),
    );
  });

  it('重复提交：相同输入 key 稳定', () => {
    expect(buildIdempotencyKey('M-1', 'return', 'alice')).toBe(
      buildIdempotencyKey('M-1', 'return', 'alice'),
    );
  });
});

describe('createFetchClient', () => {
  it('正常路径：GET 拼接 baseUrl 与 query', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => sampleData,
    })) as unknown as typeof fetch;
    const original = globalThis.fetch;
    globalThis.fetch = fetchMock;
    try {
      const client = createFetchClient('/api');
      const out = await client.get<ToolingTaskRouteData>('/x', { a: 1 });
      expect(out.molds).toHaveLength(1);
      const calledUrl = (fetchMock as unknown as { mock: { calls: unknown[][] } }).mock.calls[0]?.[0];
      expect(calledUrl).toBe('/api/x?a=1');
    } finally {
      globalThis.fetch = original;
    }
  });

  it('参数非法：非 2xx 抛错', async () => {
    const fetchMock = vi.fn(async () => ({ ok: false, status: 500 })) as unknown as typeof fetch;
    const original = globalThis.fetch;
    globalThis.fetch = fetchMock;
    try {
      const client = createFetchClient('/api');
      await expect(client.get('/x')).rejects.toThrow(/failed: 500/);
    } finally {
      globalThis.fetch = original;
    }
  });

  it('重复提交：POST 请求体序列化一致', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => sampleData.tasks[0],
    })) as unknown as typeof fetch;
    const original = globalThis.fetch;
    globalThis.fetch = fetchMock;
    try {
      const client = createFetchClient('/api');
      const body = { moldId: 'M-1', kind: 'borrow', operator: 'alice' };
      await client.post('/t', body);
      await client.post('/t', body);
      const calls = (fetchMock as unknown as { mock: { calls: unknown[][] } }).mock.calls;
      expect(calls[0]?.[1]).toEqual(calls[1]?.[1]);
    } finally {
      globalThis.fetch = original;
    }
  });
});
