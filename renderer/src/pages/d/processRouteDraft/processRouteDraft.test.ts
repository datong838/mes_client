import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  PROCESS_ROUTE_API,
  createProcessRouteHandler,
  createProcessRouteRepo,
  type ProcessRouteListResult,
  type ProcessRouteRow,
  type HttpClient,
} from './processRouteDraft.js';

function makeRow(overrides: Partial<ProcessRouteRow> = {}): ProcessRouteRow {
  return {
    id: '86',
    code: '86',
    name: '磁力针',
    alias: '',
    order: 1,
    category: '01',
    costDays: 1,
    deptGroup: '02',
    stopped: false,
    ...overrides,
  };
}

function makeHttp(payload: ProcessRouteListResult): HttpClient & { get: ReturnType<typeof vi.fn> } {
  return {
    get: vi.fn(async () => payload),
  } as unknown as HttpClient & { get: ReturnType<typeof vi.fn> };
}

describe('processRouteRepo 正常路径', () => {
  it('带分页参数拉清单，返回 items 与 total', async () => {
    const http = makeHttp({ items: [makeRow()], total: 91 });
    const repo = createProcessRouteRepo(http);
    const result = await repo.list('');
    expect(http.get).toHaveBeenCalledWith(PROCESS_ROUTE_API, { page: 1, pageSize: 200 });
    expect(result.total).toBe(91);
    expect(result.items[0]?.code).toBe('86');
  });

  it('关键字非空时带 keyword', async () => {
    const http = makeHttp({ items: [], total: 0 });
    const repo = createProcessRouteRepo(http);
    await repo.list('  磁力  ');
    expect(http.get).toHaveBeenCalledWith(PROCESS_ROUTE_API, {
      keyword: '磁力',
      page: 1,
      pageSize: 200,
    });
  });

  it('接口字段缺失时按空数组兜底，不抛错', async () => {
    const http = makeHttp({ total: 0 } as ProcessRouteListResult);
    const repo = createProcessRouteRepo(http);
    const result = await repo.list('');
    expect(result.items).toEqual([]);
  });
});

describe('processRouteHandler', () => {
  it('正常路径：返回 ok + 清单', async () => {
    const handler = createProcessRouteHandler(createProcessRouteRepo(makeHttp({ items: [makeRow()], total: 1 })));
    const res = await handler.load('');
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.items).toHaveLength(1);
  });

  it('HTTP 失败时返回 E_NETWORK', async () => {
    const http = { get: vi.fn(async () => Promise.reject(new Error('HTTP 500'))) } as unknown as HttpClient;
    const handler = createProcessRouteHandler(createProcessRouteRepo(http));
    const res = await handler.load('');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ERROR_CODES.NETWORK);
      expect(res.error.message).toContain('HTTP 500');
    }
  });

  it('重复调用（幂等）：只读查询多次结果一致', async () => {
    const http = makeHttp({ items: [makeRow()], total: 1 });
    const handler = createProcessRouteHandler(createProcessRouteRepo(http));
    const first = await handler.load('');
    const second = await handler.load('');
    expect(first).toEqual(second);
    expect(http.get).toHaveBeenCalledTimes(2);
  });
});
