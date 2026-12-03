import { describe, expect, it, vi } from 'vitest';
import {
  API_BASE,
  ERROR_CODES,
  PAGE_SIZE,
  SalesTaskRouteError,
  fetchSalesTaskRoutes,
  type SalesTaskRouteItem,
  type TypedHttpClient,
} from './salesTaskRoute.js';

function makeItem(overrides: Partial<SalesTaskRouteItem> = {}): SalesTaskRouteItem {
  return {
    id: '2024080034',
    taskNo: '2024080034',
    customerName: '昆山隆泰汽车配件有限公司',
    remainQty: 1159,
    deliveredRate: 0,
    dueAt: '2022-08-03 0:00:00',
    status: 'PENDING',
    ...overrides,
  };
}

function makeClient(overrides: Partial<TypedHttpClient> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeItem()], total: 1, page: 1, pageSize: PAGE_SIZE })),
    post: vi.fn(async () => undefined),
    ...overrides,
  } as unknown as TypedHttpClient;
}

describe('fetchSalesTaskRoutes 正常路径', () => {
  it('查询未交付任务：走 /list 并带 page/pageSize', async () => {
    const get = vi.fn(async () => ({ items: [makeItem()], total: 1 }));
    const client = makeClient({ get: get as never });
    const result = await fetchSalesTaskRoutes(client, '', 1, PAGE_SIZE);
    expect(get).toHaveBeenCalledWith(`${API_BASE}/list`, { page: 1, pageSize: PAGE_SIZE });
    expect(result.items[0]?.taskNo).toBe('2024080034');
    expect(result.items[0]?.remainQty).toBe(1159);
  });

  it('关键字非空时带上 keyword', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0 }));
    const client = makeClient({ get: get as never });
    await fetchSalesTaskRoutes(client, '  202408  ', 2, 20);
    expect(get).toHaveBeenCalledWith(`${API_BASE}/list`, { page: 2, pageSize: 20, keyword: '202408' });
  });

  it('接口返回结构异常时抛 E_UNKNOWN', async () => {
    const client = makeClient({ get: vi.fn(async () => ({ total: 0 })) as never });
    await expect(fetchSalesTaskRoutes(client, '')).rejects.toMatchObject({ code: ERROR_CODES.UNKNOWN });
  });
});

describe('fetchSalesTaskRoutes 参数非法', () => {
  it('page 非正整数抛 E_INVALID_PARAM 且不发起请求', async () => {
    const get = vi.fn();
    const client = makeClient({ get: get as never });
    await expect(fetchSalesTaskRoutes(client, '', 0, 20)).rejects.toBeInstanceOf(SalesTaskRouteError);
    expect(get).not.toHaveBeenCalled();
  });

  it('pageSize 越界抛 E_INVALID_PARAM', async () => {
    const client = makeClient();
    await expect(fetchSalesTaskRoutes(client, '', 1, 500)).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_PARAM,
    });
  });
});

describe('fetchSalesTaskRoutes 幂等', () => {
  it('相同查询重复调用返回一致结果', async () => {
    const client = makeClient();
    const first = await fetchSalesTaskRoutes(client, '2024', 1, 20);
    const second = await fetchSalesTaskRoutes(client, '2024', 1, 20);
    expect(first).toEqual(second);
  });

  it('网络异常归一成 E_NETWORK', async () => {
    const client = makeClient({
      get: vi.fn(async () => {
        throw new TypeError('fetch failed');
      }) as never,
    });
    await expect(fetchSalesTaskRoutes(client, '')).rejects.toMatchObject({ code: ERROR_CODES.NETWORK });
  });
});
