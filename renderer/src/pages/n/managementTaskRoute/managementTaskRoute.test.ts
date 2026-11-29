import { describe, expect, it, vi } from 'vitest';
import {
  ManagementTaskRouteError,
  ManagementTaskRouteErrorCode,
  createManagementTaskRouteHandler,
  createManagementTaskRouteRepo,
  createManagementTaskRouteService,
  validateFollowInput,
  validateTaskQuery,
  type HttpClient,
  type ManagementTask,
  type TaskPage,
} from './managementTaskRoute.js';

function makeTask(overrides: Partial<ManagementTask> = {}): ManagementTask {
  return {
    id: 't-1',
    title: '季度经营复盘',
    owner: '张三',
    status: 'pending',
    dueDate: '2025-01-31',
    progress: 20,
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeTask()], total: 1, page: 1, pageSize: 10 }) as TaskPage),
    post: vi.fn(async () => makeTask({ status: 'following' })),
    ...overrides,
  } as unknown as HttpClient;
}

function makeHandler(http: HttpClient = makeHttp()) {
  const repo = createManagementTaskRouteRepo(http);
  const service = createManagementTaskRouteService(repo);
  return { handler: createManagementTaskRouteHandler(service), http };
}

describe('validateTaskQuery', () => {
  it('接受合法查询并归一化 keyword', () => {
    const q = validateTaskQuery({ keyword: '  复盘 ', status: 'pending', page: 1, pageSize: 10 });
    expect(q).toEqual({ keyword: '复盘', status: 'pending', page: 1, pageSize: 10 });
  });

  it('page 非法时抛 INVALID_PAGE', () => {
    expect(() => validateTaskQuery({ page: 0, pageSize: 10 })).toThrowError(ManagementTaskRouteError);
    try {
      validateTaskQuery({ page: 0, pageSize: 10 });
    } catch (err) {
      expect((err as ManagementTaskRouteError).code).toBe(ManagementTaskRouteErrorCode.INVALID_PAGE);
    }
  });

  it('status 非法时抛 INVALID_STATUS', () => {
    try {
      validateTaskQuery({ status: 'unknown', page: 1, pageSize: 10 });
      throw new Error('should have thrown');
    } catch (err) {
      expect((err as ManagementTaskRouteError).code).toBe(ManagementTaskRouteErrorCode.INVALID_STATUS);
    }
  });
});

describe('validateFollowInput', () => {
  it('接受合法输入并 trim', () => {
    expect(validateFollowInput(' t-1 ', ' 已电话沟通 ')).toEqual({ taskId: 't-1', note: '已电话沟通' });
  });

  it('taskId 为空时抛 INVALID_TASK_ID', () => {
    try {
      validateFollowInput('   ', 'note');
      throw new Error('should have thrown');
    } catch (err) {
      expect((err as ManagementTaskRouteError).code).toBe(ManagementTaskRouteErrorCode.INVALID_TASK_ID);
    }
  });

  it('note 非字符串时抛 INVALID_QUERY', () => {
    try {
      validateFollowInput('t-1', 123 as unknown as string);
      throw new Error('should have thrown');
    } catch (err) {
      expect((err as ManagementTaskRouteError).code).toBe(ManagementTaskRouteErrorCode.INVALID_QUERY);
    }
  });
});

describe('handler.handleList', () => {
  it('正常路径：调用真 API 客户端并返回分页数据', async () => {
    const { handler, http } = makeHandler();
    const result = await handler.handleList({ page: 1, pageSize: 10 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.id).toBe('t-1');
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：pageSize 越界抛 INVALID_PAGE_SIZE 且不发起请求', async () => {
    const { handler, http } = makeHandler();
    await expect(handler.handleList({ page: 1, pageSize: 999 })).rejects.toMatchObject({
      code: ManagementTaskRouteErrorCode.INVALID_PAGE_SIZE,
    });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致', async () => {
    const { handler } = makeHandler();
    const a = await handler.handleList({ page: 1, pageSize: 10 });
    const b = await handler.handleList({ page: 1, pageSize: 10 });
    expect(a).toEqual(b);
  });
});

describe('handler.handleFollow', () => {
  it('正常路径：提交跟进返回更新后的任务', async () => {
    const { handler, http } = makeHandler();
    const task = await handler.handleFollow('t-1', '已电话沟通');
    expect(task.status).toBe('following');
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：空 taskId 抛 INVALID_TASK_ID', async () => {
    const { handler, http } = makeHandler();
    await expect(handler.handleFollow('', 'note')).rejects.toMatchObject({
      code: ManagementTaskRouteErrorCode.INVALID_TASK_ID,
    });
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 taskId+note 第二次抛 DUPLICATE_SUBMIT', async () => {
    const { handler, http } = makeHandler();
    await handler.handleFollow('t-1', '已电话沟通');
    await expect(handler.handleFollow('t-1', '已电话沟通')).rejects.toMatchObject({
      code: ManagementTaskRouteErrorCode.DUPLICATE_SUBMIT,
    });
    expect(http.post).toHaveBeenCalledTimes(1);
  });
});

describe('repo 网络错误映射', () => {
  it('HTTP 客户端抛错时 handler 包装为 UNEXPECTED', async () => {
    const http = makeHttp({
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    const { handler } = makeHandler(http);
    await expect(handler.handleList({ page: 1, pageSize: 10 })).rejects.toMatchObject({
      code: ManagementTaskRouteErrorCode.UNEXPECTED,
    });
  });
});
