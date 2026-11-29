import { describe, it, expect, vi } from 'vitest';
import {
  fetchRoleTasks,
  validateQuery,
  RoleTaskHomeError,
  ERROR_CODES,
  ROLE_TASK_HOME_API,
  type ApiClientLike,
  type RoleTaskHomeQuery,
  type RoleTaskHomeResult,
} from './roleTaskHome.js';

function makeClient(result: RoleTaskHomeResult): ApiClientLike {
  return {
    get: vi.fn(async () => result),
  } as unknown as ApiClientLike;
}

const baseQuery: RoleTaskHomeQuery = {
  role: 'pm',
  page: 1,
  pageSize: 20,
};

describe('validateQuery', () => {
  it('正常路径：合法入参被规整返回', () => {
    const out = validateQuery({ role: '  pm  ', page: 2, pageSize: 10, status: 'doing', keyword: '  需求  ' });
    expect(out).toEqual({ role: 'pm', page: 2, pageSize: 10, status: 'doing', keyword: '需求' });
  });

  it('参数非法：role 为空抛 INVALID_ROLE', () => {
    expect(() => validateQuery({ ...baseQuery, role: '   ' })).toThrowError(RoleTaskHomeError);
    try {
      validateQuery({ ...baseQuery, role: '' });
    } catch (e) {
      expect((e as RoleTaskHomeError).code).toBe(ERROR_CODES.INVALID_ROLE);
    }
  });

  it('参数非法：page/pageSize/status 越界分别报对应错误码', () => {
    expect(() => validateQuery({ ...baseQuery, page: 0 })).toThrowError(/page/);
    expect(() => validateQuery({ ...baseQuery, pageSize: 0 })).toThrowError(/pageSize/);
    expect(() =>
      validateQuery({ ...baseQuery, status: 'unknown' as unknown as RoleTaskHomeQuery['status'] }),
    ).toThrowError(/status/);
  });
});

describe('fetchRoleTasks', () => {
  it('正常路径：调用真 API 路径并返回规整结果', async () => {
    const result: RoleTaskHomeResult = {
      items: [
        {
          id: 't1',
          title: '梳理需求',
          status: 'doing',
          ownerRole: 'pm',
          dueAt: '2025-01-01T00:00:00Z',
          updatedAt: '2024-12-31T00:00:00Z',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const client = makeClient(result);
    const out = await fetchRoleTasks(client, baseQuery);
    expect(out).toEqual(result);
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(ROLE_TASK_HOME_API, {
      role: 'pm',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：不发起请求，直接抛校验错误', async () => {
    const client = makeClient({ items: [], total: 0, page: 1, pageSize: 20 });
    await expect(fetchRoleTasks(client, { ...baseQuery, pageSize: 9999 })).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_PAGE_SIZE,
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同入参多次调用结果一致且请求参数相同', async () => {
    const result: RoleTaskHomeResult = { items: [], total: 0, page: 1, pageSize: 20 };
    const client = makeClient(result);
    const first = await fetchRoleTasks(client, baseQuery);
    const second = await fetchRoleTasks(client, baseQuery);
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls[0]).toEqual(calls[1]);
  });

  it('请求失败：包装为 REQUEST_FAILED 错误码', async () => {
    const client: ApiClientLike = {
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    await expect(fetchRoleTasks(client, baseQuery)).rejects.toMatchObject({
      code: ERROR_CODES.REQUEST_FAILED,
    });
  });
});
