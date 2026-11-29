import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  WAREHOUSE_TASK_ROUTE_ENDPOINT,
  createWarehouseTaskRouteService,
  parseListResponse,
  validateQuery,
  type HttpClientLike,
  type WarehouseTaskRouteItem,
} from './warehouseTaskRoute.js';

function makeItem(overrides: Partial<WarehouseTaskRouteItem> = {}): WarehouseTaskRouteItem {
  return {
    id: 'task-1',
    domain: 'receiving',
    title: '收货任务 A',
    status: 'pending',
    assignee: 'alice',
    updatedAt: '2024-05-01T10:00:00.000Z',
    ...overrides,
  } as unknown as WarehouseTaskRouteItem;
}

function makeClient(payload: unknown) {  // 同上：返回类型交给推断
  const get = vi.fn(async () => payload);
  const client: HttpClientLike = { get } as unknown as HttpClientLike;
  return { client, get };}

describe('validateQuery', () => {
  it('正常路径：合法入参返回 ok 与规范化值', () => {
    const result = validateQuery({ domain: 'inventory', keyword: '  abc  ', page: 2, pageSize: 10 });
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.value).toEqual({ domain: 'inventory', keyword: 'abc', page: 2, pageSize: 10 });
  });

  it('参数非法：domain 非法 / page 非正 / pageSize 越界', () => {
    const result = validateQuery({ domain: 'unknown', page: 0, pageSize: 500 });
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
    expect(result.value).toBeUndefined();
  });

  it('重复提交：相同入参多次校验结果稳定（幂等）', () => {
    const input = { domain: 'shipping', keyword: 'x', page: 1, pageSize: 20 } as const;
    const a = validateQuery(input);
    const b = validateQuery(input);
    expect(a).toEqual(b);
    expect(a.ok).toBe(true);
  });
});

describe('parseListResponse', () => {
  it('正常路径：解析合法响应', () => {
    const parsed = parseListResponse({ items: [makeItem()], total: 1 });
    expect(parsed.total).toBe(1);
    expect(parsed.items[0]?.id).toBe('task-1');
  });

  it('参数非法：items 非数组或含非法项时抛 E_BAD_RESPONSE', () => {
    expect(() => parseListResponse({ items: 'nope' })).toThrowError(ApiError);
    expect(() => parseListResponse({ items: [{ id: 1 }] })).toThrowError(/非法任务项/);
  });

  it('重复提交：同一 payload 多次解析结果一致（幂等）', () => {
    const payload = { items: [makeItem(), makeItem({ id: 'task-2', domain: 'shipping' })], total: 2 };
    expect(parseListResponse(payload)).toEqual(parseListResponse(payload));
  });
});

describe('createWarehouseTaskRouteService', () => {
  it('正常路径：调用真 API 端点并透传查询参数', async () => {
    const { client, get } = makeClient({ items: [makeItem()], total: 1 });
    const service = createWarehouseTaskRouteService(client);
    const result = await service.list({ domain: 'receiving', keyword: 'A', page: 1, pageSize: 20 });
    expect(result.items).toHaveLength(1);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith(WAREHOUSE_TASK_ROUTE_ENDPOINT, {
      domain: 'receiving',
      keyword: 'A',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：不发起请求并抛 E_INVALID_ARGUMENT', async () => {
    const { client, get } = makeClient({ items: [], total: 0 });
    const service = createWarehouseTaskRouteService(client);
    await expect(
      service.list({ domain: 'bad' as never, keyword: '', page: 1, pageSize: 20 }),
    ).rejects.toMatchObject({ code: 'E_INVALID_ARGUMENT' });
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交：相同入参两次调用均成功且结果一致（幂等）', async () => {
    const payload = { items: [makeItem()], total: 1 };
    const { client, get } = makeClient(payload);
    const service = createWarehouseTaskRouteService(client);
    const input = { domain: 'inventory', keyword: '', page: 1, pageSize: 20 } as const;
    const first = await service.list(input);
    const second = await service.list(input);
    expect(first).toEqual(second);
    expect(get).toHaveBeenCalledTimes(2);
  });
});
