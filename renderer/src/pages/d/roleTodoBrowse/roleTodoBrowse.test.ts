import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  createIdempotentGuard,
  createRoleTodoService,
  validateQuery,
  type HttpClientLike,
  type RoleTodoItem,
  type RoleTodoPage,
  type RoleTodoQuery,
} from './roleTodoBrowse.js';

function makeItem(overrides: Partial<RoleTodoItem> = {}): RoleTodoItem {
  return {
    id: 'todo-1',
    roleId: 'role-1',
    title: '审批采购单',
    status: 'pending',
    priority: 2,
    dueAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2024-12-31T00:00:00.000Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClientLike> = {}): HttpClientLike {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => makeItem()),
    ...overrides,
  } as unknown as HttpClientLike;
}

const baseQuery: RoleTodoQuery = { roleId: 'role-1', status: 'all', page: 1, pageSize: 20 };

describe('validateQuery', () => {
  it('接受合法参数', () => {
    expect(validateQuery(baseQuery)).toEqual({ ok: true });
  });

  it('拒绝空 roleId 与非法分页', () => {
    expect(validateQuery({ ...baseQuery, roleId: '  ' }).code).toBe('E_ROLE_ID_REQUIRED');
    expect(validateQuery({ ...baseQuery, page: 0 }).code).toBe('E_PAGE_INVALID');
    expect(validateQuery({ ...baseQuery, pageSize: 101 }).code).toBe('E_PAGE_SIZE_INVALID');
  });

  it('拒绝非法 status', () => {
    const bad = { ...baseQuery, status: 'unknown' } as unknown as RoleTodoQuery;
    expect(validateQuery(bad).code).toBe('E_STATUS_INVALID');
  });
});

describe('createRoleTodoService.list', () => {
  it('正常路径：透传查询参数并归一化结果', async () => {
    const page: RoleTodoPage = { items: [makeItem()], total: 1, page: 1, pageSize: 20 } as unknown as RoleTodoPage;
    const get = vi.fn(async () => page);
    const service = createRoleTodoService(makeHttp({ get } as unknown as Parameters<typeof makeHttp>[0]));

    const result = await service.list({ ...baseQuery, keyword: '  采购  ' });

    expect(result.total).toBe(1);
    expect(result.items[0]?.id).toBe('todo-1');
    expect(get).toHaveBeenCalledTimes(1);
    const [path, query] = get.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(path).toContain('/list');
    expect(query.roleId).toBe('role-1');
    expect(query.keyword).toBe('采购');
    expect(query.status).toBeUndefined();
  });

  it('参数非法：不发起请求并抛 E_ 错误码', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 }));
    const service = createRoleTodoService(makeHttp({ get } as unknown as Parameters<typeof makeHttp>[0]));

    await expect(service.list({ ...baseQuery, roleId: '' })).rejects.toMatchObject({
      code: 'E_ROLE_ID_REQUIRED',
    });
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且无副作用', async () => {
    const page: RoleTodoPage = { items: [makeItem()], total: 1, page: 1, pageSize: 20 } as unknown as RoleTodoPage;
    const get = vi.fn(async () => page);
    const service = createRoleTodoService(makeHttp({ get } as unknown as Parameters<typeof makeHttp>[0]));

    const [a, b] = await Promise.all([service.list(baseQuery), service.list(baseQuery)]);
    expect(a).toEqual(b);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('createRoleTodoService.markDone', () => {
  it('正常路径：提交 roleId/todoId 并返回更新项', async () => {
    const post = vi.fn(async () => makeItem({ status: 'done' }));
    const service = createRoleTodoService(makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]));

    const item = await service.markDone('role-1', 'todo-1');

    expect(item.status).toBe('done');
    expect(post).toHaveBeenCalledWith(expect.stringContaining('/markDone'), {
      roleId: 'role-1',
      todoId: 'todo-1',
    });
  });

  it('参数非法：空 todoId 抛 E_TODO_ID_REQUIRED', async () => {
    const post = vi.fn(async () => makeItem());
    const service = createRoleTodoService(makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]));

    await expect(service.markDone('role-1', '')).rejects.toBeInstanceOf(ApiError);
    await expect(service.markDone('role-1', '')).rejects.toMatchObject({ code: 'E_TODO_ID_REQUIRED' });
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：guard 保证同一 key 只执行一次', async () => {
    const guard = createIdempotentGuard();
    const task = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 5));
    });

    await Promise.all([guard.run('role-1::todo-1', task), guard.run('role-1::todo-1', task)]);

    expect(task).toHaveBeenCalledTimes(1);
    expect(guard.isPending('role-1::todo-1')).toBe(false);
  });
});
