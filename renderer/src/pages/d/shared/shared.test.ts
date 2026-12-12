import { describe, expect, it, vi } from 'vitest';
import {
  fetchSharedTasks,
  isSharedPageError,
  restoreTask,
  validatePageSize,
  validateTaskId,
  type ApiClientLike,
  type SharedTaskListResponse,
} from './shared.js';

function makeClient(overrides: Partial<Record<keyof ApiClientLike, unknown>> = {}): ApiClientLike {
  return {
    get: vi.fn(async () => ({ items: [], total: 0 }) as SharedTaskListResponse),
    // 后端真实返回 {id, status}（2026-12-08 对齐契约）
    post: vi.fn(async () => ({ id: 't1', status: 'active' })),
    ...overrides,
  } as unknown as ApiClientLike;
}

describe('validatePageSize', () => {
  it('接受合法 pageSize', () => {
    expect(validatePageSize(20)).toBeNull();
    expect(validatePageSize(undefined)).toBeNull();
  });

  it('拒绝非法 pageSize', () => {
    expect(validatePageSize(0)?.code).toBe('INVALID_PARAM');
    expect(validatePageSize(-1)?.code).toBe('INVALID_PARAM');
    expect(validatePageSize(201)?.code).toBe('INVALID_PARAM');
    expect(validatePageSize(1.5)?.code).toBe('INVALID_PARAM');
    expect(validatePageSize('20')?.code).toBe('INVALID_PARAM');
  });
});

describe('validateTaskId', () => {
  it('接受非空字符串', () => {
    expect(validateTaskId('t1')).toBeNull();
  });

  it('拒绝空字符串与非字符串', () => {
    expect(validateTaskId('')?.code).toBe('INVALID_PARAM');
    expect(validateTaskId('   ')?.code).toBe('INVALID_PARAM');
    expect(validateTaskId(123)?.code).toBe('INVALID_PARAM');
  });
});

describe('fetchSharedTasks', () => {
  it('正常路径返回任务列表', async () => {
    const client = makeClient({
      get: vi.fn(async () => ({
        items: [{ id: 't1', name: '任务1', status: 'pending', updatedAt: '2024-01-01' }],
        total: 1,
      })),
    });
    const res = await fetchSharedTasks(client, 20);
    expect(res.total).toBe(1);
    expect(res.items[0]?.id).toBe('t1');
    expect(client.get).toHaveBeenCalledWith('/api/tnet/page/shared', { pageSize: 20 });
  });

  it('参数非法时抛 INVALID_PARAM', async () => {
    const client = makeClient();
    await expect(fetchSharedTasks(client, 0)).rejects.toMatchObject({ code: 'INVALID_PARAM' });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）不重复请求', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0 }));
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    await fetchSharedTasks(client, 10);
    await fetchSharedTasks(client, 10);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('restoreTask', () => {
  it('正常路径恢复任务', async () => {
    const client = makeClient();
    const submitted = new Set<string>();
    const res = await restoreTask(client, 't1', submitted);
    expect(res).toEqual({ id: 't1', restored: true });
    expect(client.post).toHaveBeenCalledWith('/api/tnet/page/shared/t1/status', { status: 'active' });
  });

  it('参数非法时抛 INVALID_PARAM', async () => {
    const client = makeClient();
    const submitted = new Set<string>();
    await expect(restoreTask(client, '', submitted)).rejects.toMatchObject({ code: 'INVALID_PARAM' });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交返回 DUPLICATE_SUBMIT', async () => {
    const client = makeClient();
    const submitted = new Set<string>();
    await restoreTask(client, 't1', submitted);
    await expect(restoreTask(client, 't1', submitted)).rejects.toMatchObject({
      code: 'DUPLICATE_SUBMIT',
    });
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});

describe('isSharedPageError', () => {
  it('识别错误对象', () => {
    expect(isSharedPageError({ code: 'INVALID_PARAM', message: 'x' })).toBe(true);
    expect(isSharedPageError(new Error('x'))).toBe(false);
    expect(isSharedPageError(null)).toBe(false);
  });
});
