import { describe, expect, it, vi } from 'vitest';
import {
  buildRequestParams,
  fetchProductionIndex,
  validateQuery,
  type ApiClientLike,
  type ProductionExecutionRecord,
  type ReviewProductionIndexQuery,
  type ReviewProductionIndexResult,
} from './reviewProductionIndex.js';

function makeRecord(overrides: Partial<ProductionExecutionRecord> = {}): ProductionExecutionRecord {
  return {
    id: 'rec-1',
    orderNo: 'WO-2024-0001',
    productName: '齿轮箱',
    lineName: 'A线',
    status: 'running',
    plannedQty: 100,
    completedQty: 40,
    startedAt: '2024-05-01T08:00:00.000Z',
    updatedAt: '2024-05-01T10:30:00.000Z',
    ...overrides,
  };
}

function makeApiClient(payload: unknown): ApiClientLike {
  return {
    get: vi.fn(async <T,>(_path: string, _params?: Record<string, unknown>): Promise<T> => {
      return payload as T;
    }),
  } as unknown as ApiClientLike;}

describe('validateQuery', () => {
  it('接受合法查询参数', () => {
    const query: ReviewProductionIndexQuery = {
      keyword: 'WO-2024',
      status: 'running',
      page: 1,
      pageSize: 20,
    };
    expect(validateQuery(query)).toBeNull();
  });

  it('拒绝非法 page 与 pageSize', () => {
    expect(validateQuery({ page: 0 })?.code).toBe('INVALID_QUERY');
    expect(validateQuery({ pageSize: -5 })?.code).toBe('INVALID_QUERY');
    expect(validateQuery({ pageSize: 1000 })?.code).toBe('INVALID_QUERY');
  });

  it('拒绝非法 status', () => {
    const bad = { status: 'unknown' } as unknown as ReviewProductionIndexQuery;
    expect(validateQuery(bad)?.code).toBe('INVALID_QUERY');
  });
});

describe('buildRequestParams', () => {
  it('填充默认分页并保留关键字', () => {
    const params = buildRequestParams({ keyword: '  齿轮  ' });
    expect(params.page).toBe(1);
    expect(params.pageSize).toBe(20);
    expect(params.keyword).toBe('齿轮');
    expect(params.status).toBeUndefined();
  });

  it('status 为 all 时不传 status', () => {
    const params = buildRequestParams({ status: 'all', page: 2, pageSize: 10 });
    expect(params.status).toBeUndefined();
    expect(params.page).toBe(2);
    expect(params.pageSize).toBe(10);
  });

  it('空关键字不传 keyword', () => {
    const params = buildRequestParams({ keyword: '   ' });
    expect('keyword' in params).toBe(false);
  });
});

describe('fetchProductionIndex', () => {
  it('正常路径返回解析后的结果', async () => {
    const record = makeRecord();
    const client = makeApiClient({ items: [record], total: 1, page: 1, pageSize: 20 });
    const result: ReviewProductionIndexResult = await fetchProductionIndex(client, {
      keyword: 'WO',
      status: 'running',
      page: 1,
      pageSize: 20,
    });
    expect(result.total).toBe(1);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.orderNo).toBe('WO-2024-0001');
    expect(client.get).toHaveBeenCalledTimes(1);
    const call = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    expect(call?.[0]).toBe('/api/tnet/production-executions');
    expect(call?.[1]).toEqual({ page: 1, pageSize: 20, keyword: 'WO', status: 'running' });
  });

  it('参数非法时抛错且不发起请求', async () => {
    const client = makeApiClient({ items: [], total: 0, page: 1, pageSize: 20 });
    await expect(fetchProductionIndex(client, { page: -1 })).rejects.toThrow(/INVALID_QUERY/);
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）返回一致结果', async () => {
    const record = makeRecord();
    const client = makeApiClient({ items: [record], total: 1, page: 1, pageSize: 20 });
    const query: ReviewProductionIndexQuery = { page: 1, pageSize: 20 };
    const first = await fetchProductionIndex(client, query);
    const second = await fetchProductionIndex(client, query);
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('响应格式非法时抛错', async () => {
    const client = makeApiClient({ items: [{ id: 1 }], total: 1, page: 1, pageSize: 20 });
    await expect(fetchProductionIndex(client, { page: 1, pageSize: 20 })).rejects.toThrow(
      /响应记录格式非法/,
    );
  });
});
