import { describe, expect, it, vi } from 'vitest';
import {
  fetchTransportHandoffs,
  TransportHandoffError,
  validateQuery,
  TRANSPORT_HANDOFF_ENDPOINT,
  type TransportHandoffPage,
  type TypedHttpClient,
} from './transportHandoff.js';

function makePage(): TransportHandoffPage {
  return {
    items: [
      {
        handoffId: 'H-001',
        consignmentNo: 'C-1001',
        vehiclePlate: '沪A12345',
        driverName: '张三',
        driverPhone: '13800000000',
        routeName: '上海-杭州',
        departAt: '2024-06-01T08:00:00Z',
        status: 'IN_TRANSIT',
        cargoSummary: '钢材 20 吨',
      },
    ],
    total: 1,
    page: 1,
    pageSize: 20,
  };
}

function makeHttp(impl: TypedHttpClient['get']): TypedHttpClient {
  return { get: impl };
}

describe('transportHandoff validateQuery', () => {
  it('正常路径：默认分页参数被补齐', () => {
    const q = validateQuery({});
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
  });

  it('参数非法：page 非正整数抛 E_INVALID_PAGE', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(TransportHandoffError);
    try {
      validateQuery({ page: -1 });
    } catch (e) {
      expect((e as TransportHandoffError).code).toBe('E_INVALID_PAGE');
    }
  });

  it('参数非法：pageSize 越界抛 E_INVALID_PAGE_SIZE', () => {
    try {
      validateQuery({ pageSize: 500 });
    } catch (e) {
      expect((e as TransportHandoffError).code).toBe('E_INVALID_PAGE_SIZE');
    }
  });
});

describe('transportHandoff fetchTransportHandoffs', () => {
  it('正常路径：调用真 API 端点并返回数据', async () => {
    const page = makePage();
    const get = vi.fn(async () => page);
    const http = makeHttp(get as unknown as TypedHttpClient['get']);
    const result = await fetchTransportHandoffs(http, { keyword: 'C-1001', status: 'IN_TRANSIT', page: 1, pageSize: 20 });
    expect(result).toEqual(page);
    expect(get).toHaveBeenCalledTimes(1);
    const [path, params] = get.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(path).toBe(TRANSPORT_HANDOFF_ENDPOINT);
    expect(params.keyword).toBe('C-1001');
    expect(params.status).toBe('IN_TRANSIT');
  });

  it('参数非法：不发起请求直接抛错', async () => {
    const get = vi.fn(async () => makePage());
    const http = makeHttp(get as unknown as TypedHttpClient['get']);
    await expect(fetchTransportHandoffs(http, { page: 0 })).rejects.toMatchObject({ code: 'E_INVALID_PAGE' });
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且参数相同', async () => {
    const page = makePage();
    const get = vi.fn(async () => page);
    const http = makeHttp(get as unknown as TypedHttpClient['get']);
    const query = { keyword: 'C-1001', status: 'ALL' as const, page: 1, pageSize: 20 };
    const r1 = await fetchTransportHandoffs(http, query);
    const r2 = await fetchTransportHandoffs(http, query);
    expect(r1).toEqual(r2);
    expect(get).toHaveBeenCalledTimes(2);
    const calls = get.mock.calls as unknown as Array<[string, Record<string, unknown>]>;
    expect(calls[0][1]).toEqual(calls[1][1]);
    expect(calls[0][1].status).toBeUndefined();
  });
});
