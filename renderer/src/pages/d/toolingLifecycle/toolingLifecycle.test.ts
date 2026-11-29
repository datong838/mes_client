import { describe, expect, it } from 'vitest';
import {
  ToolingLifecycleError,
  ToolingLifecyclePage,
  buildListUrl,
  computeLifecycleStatus,
  createToolingLifecycleClient,
  normalizeListQuery,
  type FetchLike,
  type LifecycleStatusFilter,
} from './toolingLifecycle.js';

interface FakeFetchResult {
  status?: number;
  body: unknown;
}

function createFakeFetch(handler: (url: string) => FakeFetchResult): {
  fetchImpl: FetchLike;
  calls: string[];
} {
  const calls: string[] = [];
  const fetchImpl: FetchLike = async (url: string) => {
    calls.push(url);
    const result = handler(url);
    const status = result.status ?? 200;
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async (): Promise<unknown> => result.body,
    };
  };
  return { fetchImpl, calls };
}

const samplePayload = {
  code: 0,
  message: 'ok',
  data: {
    total: 2,
    page: 1,
    pageSize: 20,
    items: [
      {
        id: 'TL-1',
        toolingCode: 'MOLD-001',
        toolingName: '前门冲压模',
        usedCount: 9000,
        designLife: 10000,
        remainingLife: 1000,
        lastMaintainedAt: '2024-05-01T00:00:00.000Z',
        maintenanceCount: 3,
        controlledReuse: true,
      },
      {
        id: 'TL-2',
        toolingCode: 'MOLD-002',
        toolingName: '后门冲压模',
        usedCount: 10000,
        designLife: 10000,
        remainingLife: 0,
        lastMaintainedAt: null,
        maintenanceCount: 5,
        controlledReuse: false,
      },
    ],
  },
};

describe('toolingLifecycle 数据层', () => {
  it('正常路径：请求真实接口地址并归一化寿命记录', async () => {
    const fake = createFakeFetch(() => ({ body: samplePayload }));
    const client = createToolingLifecycleClient({
      fetchImpl: fake.fetchImpl,
      baseUrl: 'http://localhost:8080/',
    });

    const result = await client.list({ keyword: 'MOLD', status: 'warning', page: 1, pageSize: 20 });

    expect(fake.calls).toHaveLength(1);
    expect(fake.calls[0]).toBe(
      'http://localhost:8080/api/tnet/tooling/lifecycle?keyword=MOLD&status=warning&page=1&pageSize=20',
    );
    expect(result.total).toBe(2);
    expect(result.items).toHaveLength(2);
    expect(result.items[0].status).toBe('warning');
    expect(result.items[1].status).toBe('expired');
    expect(result.items[0].controlledReuse).toBe(true);
    expect(result.items[1].lastMaintainedAt).toBeNull();

    const url = buildListUrl(
      'http://localhost:8080/',
      normalizeListQuery({ keyword: 'MOLD', page: 2, pageSize: 10 }),
    );
    expect(url).toBe('http://localhost:8080/api/tnet/tooling/lifecycle?keyword=MOLD&page=2&pageSize=10');
  });

  it('参数非法：分页与状态越界时抛出 INVALID_ARGUMENT 且不发起请求', async () => {
    const fake = createFakeFetch(() => ({ body: samplePayload }));
    const client = createToolingLifecycleClient({ fetchImpl: fake.fetchImpl });

    await expect(client.list({ page: 0 })).rejects.toBeInstanceOf(ToolingLifecycleError);
    await expect(client.list({ page: 0 })).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    await expect(client.list({ pageSize: 500 })).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    await expect(client.list({ pageSize: 1.5 })).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    await expect(
      client.list({ status: 'broken' as unknown as LifecycleStatusFilter }),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    expect(fake.calls).toHaveLength(0);
  });

  it('重复提交：相同查询并发调用只请求一次，结果保持一致', async () => {
    const fake = createFakeFetch(() => ({ body: samplePayload }));
    const client = createToolingLifecycleClient({
      fetchImpl: fake.fetchImpl,
      baseUrl: 'http://localhost:8080',
    });
    const query = { keyword: 'MOLD', page: 1, pageSize: 20 };

    const [first, second] = await Promise.all([client.list(query), client.list(query)]);

    expect(fake.calls).toHaveLength(1);
    expect(first).toBe(second);
    expect(first.items).toHaveLength(2);

    const third = await client.list(query);
    expect(fake.calls).toHaveLength(2);
    expect(third.total).toBe(2);
  });

  it('响应格式非法：缺字段或 HTTP 失败时给出明确错误码', async () => {
    const badPayload = createFakeFetch(() => ({ body: { code: 0, data: { items: [{ id: 'X' }] } } }));
    const badClient = createToolingLifecycleClient({ fetchImpl: badPayload.fetchImpl });
    await expect(badClient.list({})).rejects.toMatchObject({ code: 'PARSE_ERROR' });

    const noItems = createFakeFetch(() => ({ body: { code: 0, data: {} } }));
    const noItemsClient = createToolingLifecycleClient({ fetchImpl: noItems.fetchImpl });
    await expect(noItemsClient.list({})).rejects.toMatchObject({ code: 'PARSE_ERROR' });

    const serverError = createFakeFetch(() => ({ status: 500, body: { code: 500 } }));
    const serverClient = createToolingLifecycleClient({ fetchImpl: serverError.fetchImpl });
    await expect(serverClient.list({})).rejects.toMatchObject({ code: 'HTTP_ERROR', status: 500 });

    expect(typeof ToolingLifecyclePage).toBe('function');
    expect(computeLifecycleStatus(900, 1000)).toBe('normal');
    expect(computeLifecycleStatus(150, 1000)).toBe('warning');
    expect(computeLifecycleStatus(0, 1000)).toBe('expired');
  });
});
