import { describe, it, expect, vi } from 'vitest';
import {
  SchedulingConflictService,
  SchedulingConflictError,
  SchedulingConflictErrorCode,
  IdempotencyGuard,
  validateQuery,
  validateConflictId,
  formatOccurredAt,
  type ApiClient,
  type SchedulingConflictItem,
  type SchedulingConflictListResponse,
  type RetryConflictResponse,
} from './schedulingConflict.js';

function makeItem(overrides: Partial<SchedulingConflictItem> = {}): SchedulingConflictItem {
  return {
    conflictId: 'c-1',
    orderNo: 'SO-1001',
    resourceCode: 'R-01',
    resourceName: '注塑机 A',
    reason: '资源被占用',
    status: 'BLOCKED',
    occurredAt: '2024-05-01T08:30:00.000Z',
    retryCount: 0,
    ...overrides,
  };
}

function makeClient(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(async () => ({ items: [makeItem()], total: 1 }) as SchedulingConflictListResponse),
    post: vi.fn(async () => ({ conflictId: 'c-1', status: 'RETRYING', retryCount: 1 }) as RetryConflictResponse),
    ...overrides,
  } as unknown as ApiClient;
}

describe('SchedulingConflictService.list', () => {
  it('正常路径：返回列表并透传查询参数', async () => {
    const get = vi.fn(async () => ({ items: [makeItem()], total: 1 }) as SchedulingConflictListResponse);
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    const service = new SchedulingConflictService(client);

    const res = await service.list({ status: 'BLOCKED', keyword: 'SO-1001', page: 1, pageSize: 20 });

    expect(res.total).toBe(1);
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.conflictId).toBe('c-1');
    expect(get).toHaveBeenCalledTimes(1);
    const [path, query] = get.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(path).toBe('/api/tnet/page/scheduling-conflicts');
    expect(query.status).toBe('BLOCKED');
    expect(query.keyword).toBe('SO-1001');
  });

  it('参数非法：状态值非法时抛出 INVALID_QUERY 且不调用 API', async () => {
    const get = vi.fn();
    const service = new SchedulingConflictService(makeClient({ get }));

    await expect(
      service.list({ status: 'UNKNOWN' as unknown as 'BLOCKED' }),
    ).rejects.toMatchObject({ code: SchedulingConflictErrorCode.INVALID_QUERY });
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：并发两次 list 均成功且结果一致', async () => {
    const get = vi.fn(async () => ({ items: [makeItem()], total: 1 }) as SchedulingConflictListResponse);
    const service = new SchedulingConflictService(makeClient({ get } as unknown as Parameters<typeof makeClient>[0]));

    const [a, b] = await Promise.all([
      service.list({ status: 'ALL' }),
      service.list({ status: 'ALL' }),
    ]);

    expect(a).toEqual(b);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('SchedulingConflictService.retry', () => {
  it('正常路径：重试成功返回新状态', async () => {
    const post = vi.fn(async () => ({ conflictId: 'c-1', status: 'RETRYING', retryCount: 1 }) as RetryConflictResponse);
    const service = new SchedulingConflictService(makeClient({ post } as unknown as Parameters<typeof makeClient>[0]));

    const res = await service.retry('c-1');

    expect(res.conflictId).toBe('c-1');
    expect(res.status).toBe('RETRYING');
    expect(res.retryCount).toBe(1);
    expect(post).toHaveBeenCalledWith('/api/tnet/page/scheduling-conflicts/c-1/retry', { conflictId: 'c-1' });
  });

  it('参数非法：空 conflictId 抛出 INVALID_CONFLICT_ID 且不调用 API', async () => {
    const post = vi.fn();
    const service = new SchedulingConflictService(makeClient({ post }));

    await expect(service.retry('   ')).rejects.toMatchObject({
      code: SchedulingConflictErrorCode.INVALID_CONFLICT_ID,
    });
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：IdempotencyGuard 阻止同一 conflictId 并发重试', async () => {
    const guard = new IdempotencyGuard();
    const key = 'retry:c-1';

    expect(guard.tryAcquire(key)).toBe(true);
    expect(guard.tryAcquire(key)).toBe(false);
    expect(guard.has(key)).toBe(true);

    guard.release(key);
    expect(guard.has(key)).toBe(false);
    expect(guard.tryAcquire(key)).toBe(true);
  });
});

describe('校验与工具函数', () => {
  it('validateQuery 正常路径：缺省值填充', () => {
    const q = validateQuery({});
    expect(q.status).toBe('ALL');
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
    expect(q.keyword).toBe('');
  });

  it('validateQuery 参数非法：pageSize 越界抛错', () => {
    expect(() => validateQuery({ pageSize: 0 })).toThrow(SchedulingConflictError);
    expect(() => validateQuery({ pageSize: 201 })).toThrow(SchedulingConflictError);
  });

  it('validateConflictId 重复调用结果稳定（幂等）', () => {
    expect(validateConflictId(' c-1 ')).toBe('c-1');
    expect(validateConflictId(' c-1 ')).toBe('c-1');
  });

  it('formatOccurredAt 非法输入原样返回', () => {
    expect(formatOccurredAt('not-a-date')).toBe('not-a-date');
  });
});
