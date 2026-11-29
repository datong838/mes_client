import { describe, expect, it } from 'vitest';
import {
  ERROR_CODES,
  MAX_PAGE_SIZE,
  PAGE_META,
  createHttpTaskPreparationApi,
  createInitialState,
  createTaskPreparationController,
  createTaskPreparationService,
  normalizeQuery,
  renderTaskPreparation,
} from './taskPreparation.js';
import type {
  FetchLike,
  PreparationItem,
  TaskPreparationApi,
  TaskPreparationQuery,
} from './taskPreparation.js';

function makeItem(overrides: Partial<PreparationItem> = {}): PreparationItem {
  const base: PreparationItem = {
    id: 'P-1',
    taskNo: 'TASK-1001',
    name: '主轴物料齐套',
    category: 'material',
    status: 'ready',
    completionRate: 100,
    owner: '张三',
    updatedAt: '2024-05-01T08:00:00.000Z',
  };
  return {
    id: overrides.id ?? base.id,
    taskNo: overrides.taskNo ?? base.taskNo,
    name: overrides.name ?? base.name,
    category: overrides.category ?? base.category,
    status: overrides.status ?? base.status,
    completionRate: overrides.completionRate ?? base.completionRate,
    owner: overrides.owner ?? base.owner,
    updatedAt: overrides.updatedAt ?? base.updatedAt,
  };
}

describe('D.page.taskPreparation / 正常路径', () => {
  it('service.load 归一化查询并返回准备情况数据', async () => {
    const calls: TaskPreparationQuery[] = [];
    const api: TaskPreparationApi = {
      async fetchPreparation(query: TaskPreparationQuery) {
        calls.push(query);
        return {
          items: [makeItem(), makeItem({ id: 'P-2', status: 'blocked', completionRate: 40 })],
          total: 2,
          page: query.page,
          pageSize: query.pageSize,
        };
      },
    };

    const service = createTaskPreparationService(api);
    const response = await service.load({ page: 1, pageSize: 10, status: 'all' });

    expect(response.ok).toBe(true);
    if (!response.ok) {
      throw new Error('unreachable');
    }
    expect(response.data.items).toHaveLength(2);
    expect(response.data.total).toBe(2);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.pageSize).toBe(10);
    expect(service.pendingCount()).toBe(0);
  });

  it('HTTP 客户端拼接真实查询参数并解析真实响应体', async () => {
    const seen: string[] = [];
    const fetchImpl: FetchLike = async (url: string) => {
      seen.push(url);
      return {
        ok: true,
        status: 200,
        async json(): Promise<unknown> {
          return {
            data: {
              items: [
                {
                  id: 'P-9',
                  taskNo: 'TASK-9',
                  name: '工装校验',
                  category: 'tooling',
                  status: 'in_progress',
                  completionRate: 60.4,
                  owner: '李四',
                },
              ],
              total: 1,
              page: 2,
              pageSize: 5,
            },
          };
        },
      };
    };

    const api = createHttpTaskPreparationApi({ baseUrl: 'https://mes.example.com', fetchImpl });
    const result = await api.fetchPreparation({
      lineId: 'L-1',
      status: 'in_progress',
      keyword: '工装',
      page: 2,
      pageSize: 5,
    });

    expect(seen).toHaveLength(1);
    expect(seen[0]).toContain('/api/tnet/page/task-preparation?');
    expect(seen[0]).toContain('pageSize=5');
    expect(seen[0]).toContain('status=in_progress');
    expect(result.total).toBe(1);
    expect(result.page).toBe(2);
    expect(result.items[0]?.completionRate).toBe(60);
  });

  it('controller.mount 把页面挂到容器并写入真实数据', async () => {
    const target = { innerHTML: '' };
    const api: TaskPreparationApi = {
      async fetchPreparation(query: TaskPreparationQuery) {
        return { items: [makeItem()], total: 1, page: query.page, pageSize: query.pageSize };
      },
    };
    const controller = createTaskPreparationController({
      service: createTaskPreparationService(api),
      target,
    });

    const response = await controller.mount({ pageSize: 5 });

    expect(response.ok).toBe(true);
    expect(controller.getState().status).toBe('ready');
    expect(controller.render()).toContain(PAGE_META.title);
    expect(target.innerHTML).toContain('data-page="D.page.taskPreparation"');
    expect(target.innerHTML).toContain('TASK-1001');
  });
});

describe('D.page.taskPreparation / 参数非法', () => {
  it('normalizeQuery 对页码、每页条数、状态、关键字长度给出明确错误码', () => {
    const badPage = normalizeQuery({ page: 0 });
    expect(badPage.ok).toBe(false);
    if (badPage.ok) {
      throw new Error('unreachable');
    }
    expect(badPage.error.code).toBe(ERROR_CODES.queryPage);

    const badPageSize = normalizeQuery({ pageSize: MAX_PAGE_SIZE + 1 });
    expect(badPageSize.ok).toBe(false);
    if (badPageSize.ok) {
      throw new Error('unreachable');
    }
    expect(badPageSize.error.code).toBe(ERROR_CODES.queryPageSize);

    const badStatus = normalizeQuery({ status: 'unknown' as never });
    expect(badStatus.ok).toBe(false);
    if (badStatus.ok) {
      throw new Error('unreachable');
    }
    expect(badStatus.error.code).toBe(ERROR_CODES.queryStatus);

    const badKeyword = normalizeQuery({ keyword: 'x'.repeat(200) });
    expect(badKeyword.ok).toBe(false);
    if (badKeyword.ok) {
      throw new Error('unreachable');
    }
    expect(badKeyword.error.code).toBe(ERROR_CODES.queryKeyword);
  });

  it('非法入参不会触发下游接口调用', async () => {
    let invoked = 0;
    const api: TaskPreparationApi = {
      async fetchPreparation() {
        invoked += 1;
        throw new Error('不应被调用');
      },
    };
    const service = createTaskPreparationService(api);
    const response = await service.load({ page: -1, pageSize: 0 });

    expect(response.ok).toBe(false);
    if (response.ok) {
      throw new Error('unreachable');
    }
    expect(response.error.code).toBe(ERROR_CODES.queryPage);
    expect(invoked).toBe(0);
    expect(service.pendingCount()).toBe(0);
  });

  it('接口异常与响应结构异常被收敛为错误码', async () => {
    const httpError = createHttpTaskPreparationApi({
      fetchImpl: async () => ({
        ok: false,
        status: 503,
        async json(): Promise<unknown> {
          return {};
        },
      }),
    });
    const failed = await createTaskPreparationService(httpError).load({});
    expect(failed.ok).toBe(false);
    if (failed.ok) {
      throw new Error('unreachable');
    }
    expect(failed.error.code).toBe(ERROR_CODES.httpStatus);

    const badPayload = createHttpTaskPreparationApi({
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        async json(): Promise<unknown> {
          return { items: 'oops' };
        },
      }),
    });
    const malformed = await createTaskPreparationService(badPayload).load({});
    expect(malformed.ok).toBe(false);
    if (malformed.ok) {
      throw new Error('unreachable');
    }
    expect(malformed.error.code).toBe(ERROR_CODES.badPayload);
  });
});

describe('D.page.taskPreparation / 重复提交幂等', () => {
  it('相同查询并发提交只触发一次接口调用且返回同一结果', async () => {
    let invoked = 0;
    const api: TaskPreparationApi = {
      async fetchPreparation(query: TaskPreparationQuery) {
        invoked += 1;
        await Promise.resolve();
        return { items: [makeItem()], total: 1, page: query.page, pageSize: query.pageSize };
      },
    };
    const service = createTaskPreparationService(api);

    const [first, second] = await Promise.all([
      service.load({ page: 1, pageSize: 20 }),
      service.load({ page: 1, pageSize: 20 }),
    ]);

    expect(invoked).toBe(1);
    expect(first).toEqual(second);
    expect(service.pendingCount()).toBe(0);
  });

  it('不同查询参数各自发起请求，不会被错误去重', async () => {
    let invoked = 0;
    const api: TaskPreparationApi = {
      async fetchPreparation(query: TaskPreparationQuery) {
        invoked += 1;
        return { items: [], total: 0, page: query.page, pageSize: query.pageSize };
      },
    };
    const service = createTaskPreparationService(api);

    await Promise.all([service.load({ page: 1 }), service.load({ page: 2 })]);

    expect(invoked).toBe(2);
    expect(service.pendingCount()).toBe(0);
  });

  it('请求结束后再次提交会重新调用接口（幂等但非缓存）', async () => {
    let invoked = 0;
    const api: TaskPreparationApi = {
      async fetchPreparation(query: TaskPreparationQuery) {
        invoked += 1;
        return { items: [makeItem()], total: 1, page: query.page, pageSize: query.pageSize };
      },
    };
    const service = createTaskPreparationService(api);

    const first = await service.load({});
    const second = await service.load({});

    expect(invoked).toBe(2);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
  });
});

describe('D.page.taskPreparation / 渲染', () => {
  it('就绪态渲染表格，错误态暴露错误码', () => {
    const state = createInitialState();
    const ready = renderTaskPreparation({
      ...state,
      status: 'ready',
      result: { items: [makeItem()], total: 1, page: 1, pageSize: 20 },
    });
    expect(ready).toContain(PAGE_META.title);
    expect(ready).toContain('TASK-1001');
    expect(ready).toContain('data-summary="ready"');

    const failed = renderTaskPreparation({
      ...state,
      status: 'error',
      error: { code: 'E_DEMO', message: 'boom' },
    });
    expect(failed).toContain('data-error-code="E_DEMO"');
    expect(failed).toContain('加载失败');
  });
});
