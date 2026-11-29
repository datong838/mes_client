import { describe, it, expect, vi } from 'vitest';
import {
  fetchProductionJourney,
  startExecution,
  validateQuery,
  validateTaskId,
  normalizeQuery,
  ProductionJourneyError,
  PRODUCTION_JOURNEY_ENDPOINT,
  START_EXECUTION_ENDPOINT,
  type ApiClient,
  type ProductionJourneyPage,
  type StartExecutionResult,
} from './productionJourney.js';

function createApiClient(overrides?: Partial<ApiClient>): ApiClient {
  return {
    get: vi.fn(async () => ({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
    })) as unknown as ApiClient['get'],
    post: vi.fn(async () => ({
      taskId: 't-1',
      executionId: 'e-1',
      startedAt: '2024-01-01T00:00:00.000Z',
    })) as unknown as ApiClient['post'],
    ...overrides,
  };
}

describe('validateQuery', () => {
  it('合法查询返回 null', () => {
    expect(validateQuery({ keyword: 'abc', status: 'running', page: 1, pageSize: 20 })).toBeNull();
    expect(validateQuery({})).toBeNull();
  });

  it('非法分页参数返回错误码', () => {
    const err = validateQuery({ page: 0 });
    expect(err).not.toBeNull();
    expect(err?.code).toBe('INVALID_QUERY');
    expect(validateQuery({ pageSize: 999 })?.code).toBe('INVALID_QUERY');
  });

  it('非法状态返回错误码', () => {
    const err = validateQuery({ status: 'unknown' as never });
    expect(err?.code).toBe('INVALID_QUERY');
  });
});

describe('validateTaskId', () => {
  it('合法 taskId 返回 null', () => {
    expect(validateTaskId('task-001')).toBeNull();
  });

  it('空 taskId 返回错误码', () => {
    expect(validateTaskId('')?.code).toBe('INVALID_TASK_ID');
    expect(validateTaskId('   ')?.code).toBe('INVALID_TASK_ID');
  });

  it('超长 taskId 返回错误码', () => {
    expect(validateTaskId('x'.repeat(65))?.code).toBe('INVALID_TASK_ID');
  });
});

describe('normalizeQuery', () => {
  it('填充默认值', () => {
    expect(normalizeQuery({})).toEqual({ keyword: '', status: 'all', page: 1, pageSize: 20 });
  });

  it('去除 keyword 首尾空格', () => {
    expect(normalizeQuery({ keyword: '  abc  ' }).keyword).toBe('abc');
  });

  it('保留显式传入值', () => {
    expect(normalizeQuery({ status: 'running', page: 3, pageSize: 50 })).toEqual({
      keyword: '',
      status: 'running',
      page: 3,
      pageSize: 50,
    });
  });
});

describe('fetchProductionJourney', () => {
  it('正常路径：调用真 API 并返回分页数据', async () => {
    const page: ProductionJourneyPage = {
      items: [
        {
          id: 't-1',
          code: 'MO-001',
          name: '装配任务',
          status: 'running',
          progress: 40,
          plannedQty: 100,
          completedQty: 40,
          owner: '张三',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const get = vi.fn(async () => page);
    const api = createApiClient({ get: get as unknown as ApiClient['get'] });

    const result = await fetchProductionJourney(api, { keyword: '装配', status: 'running' });

    expect(result.total).toBe(1);
    expect(result.items[0]?.code).toBe('MO-001');
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith(PRODUCTION_JOURNEY_ENDPOINT, {
      page: 1,
      pageSize: 20,
      keyword: '装配',
      status: 'running',
    });
  });

  it('参数非法：不调用 API 直接抛错', async () => {
    const get = vi.fn();
    const api = createApiClient({ get: get as unknown as ApiClient['get'] });

    await expect(fetchProductionJourney(api, { page: -1 })).rejects.toBeInstanceOf(
      ProductionJourneyError,
    );
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致', async () => {
    const page: ProductionJourneyPage = { items: [], total: 0, page: 1, pageSize: 20 };
    const get = vi.fn(async () => page);
    const api = createApiClient({ get: get as unknown as ApiClient['get'] });

    const [a, b] = await Promise.all([
      fetchProductionJourney(api, { page: 1 }),
      fetchProductionJourney(api, { page: 1 }),
    ]);

    expect(a).toEqual(b);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('startExecution', () => {
  it('正常路径：调用启动执行接口', async () => {
    const result: StartExecutionResult = {
      taskId: 't-1',
      executionId: 'e-1',
      startedAt: '2024-01-01T00:00:00.000Z',
    };
    const post = vi.fn(async () => result);
    const api = createApiClient({ post: post as unknown as ApiClient['post'] });

    const res = await startExecution(api, 't-1');

    expect(res.executionId).toBe('e-1');
    expect(post).toHaveBeenCalledWith(START_EXECUTION_ENDPOINT, { taskId: 't-1' });
  });

  it('参数非法：空 taskId 抛错且不调用 API', async () => {
    const post = vi.fn();
    const api = createApiClient({ post: post as unknown as ApiClient['post'] });

    await expect(startExecution(api, '')).rejects.toBeInstanceOf(ProductionJourneyError);
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：服务端返回同一 executionId 时结果一致', async () => {
    const result: StartExecutionResult = {
      taskId: 't-1',
      executionId: 'e-1',
      startedAt: '2024-01-01T00:00:00.000Z',
    };
    const post = vi.fn(async () => result);
    const api = createApiClient({ post: post as unknown as ApiClient['post'] });

    const first = await startExecution(api, 't-1');
    const second = await startExecution(api, 't-1');

    expect(first.executionId).toBe(second.executionId);
    expect(post).toHaveBeenCalledTimes(2);
  });
});
