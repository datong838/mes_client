import { describe, expect, it, vi } from 'vitest';
import {
  AdminTaskRouteError,
  AdminTaskRouteErrorCode,
  buildSubmitKey,
  createTaskRoute,
  deleteTaskRoute,
  fetchTaskRoutes,
  toggleTaskRouteStatus,
  validateCreateInput,
  validateListQuery,
  type AdminTaskRoute,
  type ApiClient,
  type TaskRouteCreateInput,
} from './adminTaskRoute.js';

function makeClient(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => ({
      id: 'r1',
      name: 'route-1',
      accountId: 'acc-1',
      terminalId: 'term-1',
      profileId: 'prof-1',
      status: 'enabled',
      updatedAt: '2024-01-01T00:00:00Z',
    })),
    put: vi.fn(async () => ({
      id: 'r1',
      name: 'route-1',
      accountId: 'acc-1',
      terminalId: 'term-1',
      profileId: 'prof-1',
      status: 'disabled',
      updatedAt: '2024-01-02T00:00:00Z',
    })),
    del: vi.fn(async () => ({ ok: true })),
    ...overrides,
  } as unknown as ApiClient;
}

const validInput: TaskRouteCreateInput = {
  name: 'route-1',
  accountId: 'acc-1',
  terminalId: 'term-1',
  profileId: 'prof-1',
  status: 'enabled',
};

describe('validateListQuery', () => {
  it('正常路径：补全默认分页参数', () => {
    const q = validateListQuery({});
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
    expect(q.status).toBe('all');
    expect(q.keyword).toBeUndefined();
  });

  it('参数非法：page/pageSize/status 抛 INVALID_QUERY', () => {
    expect(() => validateListQuery({ page: 0 })).toThrowError(AdminTaskRouteError);
    try {
      validateListQuery({ pageSize: 999 });
    } catch (err) {
      expect((err as AdminTaskRouteError).code).toBe(AdminTaskRouteErrorCode.INVALID_QUERY);
    }
    expect(() => validateListQuery({ status: 'bad' as never })).toThrowError(AdminTaskRouteError);
  });

  it('重复提交：相同查询参数多次校验结果稳定（幂等）', () => {
    const a = validateListQuery({ keyword: ' x ', status: 'enabled', page: 2, pageSize: 10 });
    const b = validateListQuery({ keyword: ' x ', status: 'enabled', page: 2, pageSize: 10 });
    expect(a).toEqual(b);
    expect(a.keyword).toBe('x');
  });
});

describe('validateCreateInput', () => {
  it('正常路径：去除首尾空白', () => {
    const out = validateCreateInput({ ...validInput, name: '  route-1  ' });
    expect(out.name).toBe('route-1');
  });

  it('参数非法：空字段抛 INVALID_INPUT', () => {
    expect(() => validateCreateInput({ ...validInput, accountId: '   ' })).toThrowError(
      AdminTaskRouteError,
    );
    try {
      validateCreateInput({ ...validInput, status: 'x' as never });
    } catch (err) {
      expect((err as AdminTaskRouteError).code).toBe(AdminTaskRouteErrorCode.INVALID_INPUT);
    }
  });

  it('重复提交：相同输入生成相同幂等键', () => {
    expect(buildSubmitKey(validateCreateInput(validInput))).toBe(
      buildSubmitKey(validateCreateInput({ ...validInput })),
    );
  });
});

describe('fetchTaskRoutes', () => {
  it('正常路径：调用真 API 并返回列表', async () => {
    const client = makeClient();
    const result = await fetchTaskRoutes(client, { page: 1, pageSize: 20 });
    expect(result.total).toBe(0);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/admin/task-routes', {
      keyword: undefined,
      status: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：不发起请求', async () => {
    const client = makeClient();
    await expect(fetchTaskRoutes(client, { page: -1 })).rejects.toMatchObject({
      code: AdminTaskRouteErrorCode.INVALID_QUERY,
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：API 失败包装为 API_FAILED', async () => {
    const client = makeClient({
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    await expect(fetchTaskRoutes(client, {})).rejects.toMatchObject({
      code: AdminTaskRouteErrorCode.API_FAILED,
    });
  });
});

describe('createTaskRoute', () => {
  it('正常路径：创建成功并写入幂等键', async () => {
    const client = makeClient();
    const keys = new Set<string>();
    const created: AdminTaskRoute = await createTaskRoute(client, validInput, keys);
    expect(created.id).toBe('r1');
    expect(keys.size).toBe(1);
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：空名称抛 INVALID_INPUT 且不请求', async () => {
    const client = makeClient();
    const keys = new Set<string>();
    await expect(createTaskRoute(client, { ...validInput, name: '' }, keys)).rejects.toMatchObject({
      code: AdminTaskRouteErrorCode.INVALID_INPUT,
    });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：第二次相同输入抛 DUPLICATE_SUBMIT', async () => {
    const client = makeClient();
    const keys = new Set<string>();
    await createTaskRoute(client, validInput, keys);
    await expect(createTaskRoute(client, validInput, keys)).rejects.toMatchObject({
      code: AdminTaskRouteErrorCode.DUPLICATE_SUBMIT,
    });
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});

describe('toggleTaskRouteStatus / deleteTaskRoute', () => {
  it('正常路径：切换状态与删除均调用真 API', async () => {
    const client = makeClient();
    const updated = await toggleTaskRouteStatus(client, 'r1', 'disabled');
    expect(updated.status).toBe('disabled');
    await deleteTaskRoute(client, 'r1');
    expect(client.put).toHaveBeenCalledWith('/api/tnet/admin/task-routes/r1', { status: 'disabled' });
    expect(client.del).toHaveBeenCalledWith('/api/tnet/admin/task-routes/r1');
  });

  it('参数非法：空 id 抛 INVALID_INPUT', async () => {
    const client = makeClient();
    await expect(toggleTaskRouteStatus(client, '', 'enabled')).rejects.toMatchObject({
      code: AdminTaskRouteErrorCode.INVALID_INPUT,
    });
    await expect(deleteTaskRoute(client, '  ')).rejects.toMatchObject({
      code: AdminTaskRouteErrorCode.INVALID_INPUT,
    });
    expect(client.put).not.toHaveBeenCalled();
    expect(client.del).not.toHaveBeenCalled();
  });

  it('重复提交：API 失败包装为 API_FAILED', async () => {
    const client = makeClient({
      put: vi.fn(async () => {
        throw new Error('net');
      }),
    });
    await expect(toggleTaskRouteStatus(client, 'r1', 'enabled')).rejects.toMatchObject({
      code: AdminTaskRouteErrorCode.API_FAILED,
    });
  });
});
