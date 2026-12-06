import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_PAGE_SIZE,
  ENDPOINT_LIST_PATH,
  ENDPOINT_REFRESH_PATH,
  EndpointOverviewError,
  fetchEndpoints,
  mapError,
  refreshEndpoints,
  validateQuery,
  type EndpointListResult,
  type HttpClient,
} from './endpointOverview.js';

function makeClient(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({
      items: [],
      total: 0,
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
    })) as unknown as HttpClient['get'],
    post: vi.fn(async () => ({ refreshed: 0 })) as unknown as HttpClient['post'],
    ...overrides,
  };
}

const sample: EndpointListResult = {
  items: [
    {
      id: 'ep-1',
      name: 'gateway',
      host: '10.0.0.1',
      port: 8080,
      protocol: 'http',
      status: 'online',
      lastSeenAt: '2024-01-01T00:00:00.000Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
};

describe('validateQuery', () => {
  it('正常路径：填充默认值并裁剪关键字', () => {
    const q = validateQuery({ keyword: '  gw  ' });
    expect(q).toEqual({ page: 1, pageSize: DEFAULT_PAGE_SIZE, keyword: 'gw' });
  });

  it('参数非法：page/pageSize/status 越界抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(EndpointOverviewError);
    expect(() => validateQuery({ pageSize: 0 })).toThrowError(/pageSize/);
    expect(() => validateQuery({ pageSize: 101 })).toThrowError(/pageSize/);
    expect(() =>
      validateQuery({ status: 'bad' as unknown as 'online' }),
    ).toThrowError(/status/);
    try {
      validateQuery({ page: -1 });
    } catch (e) {
      expect((e as EndpointOverviewError).code).toBe('INVALID_QUERY');
    }
  });

  it('重复提交：相同入参校验结果稳定（幂等）', () => {
    const a = validateQuery({ page: 2, pageSize: 10, keyword: 'x' });
    const b = validateQuery({ page: 2, pageSize: 10, keyword: 'x' });
    expect(a).toEqual(b);
  });
});

describe('fetchEndpoints', () => {
  it('正常路径：调用真 API 路径并返回结果', async () => {
    const client = makeClient({
      get: vi.fn(async () => sample) as unknown as HttpClient['get'],
    });
    const res = await fetchEndpoints(client, { page: 1, pageSize: 20 });
    expect(res).toEqual(sample);
    expect(client.get).toHaveBeenCalledWith(ENDPOINT_LIST_PATH, {
      page: 1,
      pageSize: 20,
      keyword: undefined,
      status: undefined,
    });
  });

  it('参数非法：不发起请求直接抛错', async () => {
    const client = makeClient();
    await expect(fetchEndpoints(client, { page: 0 })).rejects.toMatchObject({
      code: 'INVALID_QUERY',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询两次调用结果一致（幂等）', async () => {
    const client = makeClient({
      get: vi.fn(async () => sample) as unknown as HttpClient['get'],
    });
    const r1 = await fetchEndpoints(client, { page: 1, pageSize: 20 });
    const r2 = await fetchEndpoints(client, { page: 1, pageSize: 20 });
    expect(r1).toEqual(r2);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('响应格式非法：抛 SERVER_ERROR', async () => {
    const client = makeClient({
      get: vi.fn(async () => ({ bad: true })) as unknown as HttpClient['get'],
    });
    await expect(fetchEndpoints(client, {})).rejects.toMatchObject({
      code: 'SERVER_ERROR',
    });
  });
});

describe('refreshEndpoints', () => {
  it('正常路径：调用刷新接口并返回数量', async () => {
    const client = makeClient({
      post: vi.fn(async () => ({ refreshed: 3 })) as unknown as HttpClient['post'],
    });
    const inFlight = new Set<string>();
    const res = await refreshEndpoints(client, inFlight, 'k1');
    expect(res.refreshed).toBe(3);
    expect(client.post).toHaveBeenCalledWith(ENDPOINT_REFRESH_PATH, { requestKey: 'k1' });
    expect(inFlight.size).toBe(0);
  });

  it('参数非法：响应格式非法抛 SERVER_ERROR', async () => {
    const client = makeClient({
      post: vi.fn(async () => ({ nope: 1 })) as unknown as HttpClient['post'],
    });
    await expect(refreshEndpoints(client, new Set(), 'k2')).rejects.toMatchObject({
      code: 'SERVER_ERROR',
    });
  });

  it('重复提交：同一 key 在途时拒绝并抛 DUPLICATE_REQUEST', async () => {
    let resolvePost: (v: { refreshed: number }) => void = () => undefined;
    const pending = new Promise<{ refreshed: number }>((resolve) => {
      resolvePost = resolve;
    });
    const client = makeClient({
      post: vi.fn(() => pending) as unknown as HttpClient['post'],
    });
    const inFlight = new Set<string>();
    const first = refreshEndpoints(client, inFlight, 'dup');
    await expect(refreshEndpoints(client, inFlight, 'dup')).rejects.toMatchObject({
      code: 'DUPLICATE_REQUEST',
    });
    resolvePost({ refreshed: 1 });
    await expect(first).resolves.toEqual({ refreshed: 1 });
    expect(inFlight.size).toBe(0);
  });
});

describe('mapError', () => {
  it('正常路径：已是业务错误原样返回', () => {
    const e = new EndpointOverviewError('INVALID_QUERY', 'x');
    expect(mapError(e)).toBe(e);
  });

  it('参数非法：普通 Error 映射为 NETWORK_ERROR', () => {
    expect(mapError(new Error('boom')).code).toBe('NETWORK_ERROR');
  });

  it('重复提交：非 Error 值映射为 SERVER_ERROR（稳定幂等）', () => {
    expect(mapError('weird').code).toBe('SERVER_ERROR');
    expect(mapError(undefined).code).toBe('SERVER_ERROR');
  });
});
