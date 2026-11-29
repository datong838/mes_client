import { describe, expect, it, vi } from 'vitest';
import {
  PageError,
  buildIdempotencyKey,
  createPageHandler,
  createProductionTaskRepo,
  validatePageQuery,
  validateReportInput,
  type ApiClient,
  type ProductionTask,
  type ProductionTaskPageResult,
  type ReportWorkResult,
} from './productionTaskRoute.js';

function makeTask(overrides: Partial<ProductionTask> = {}): ProductionTask {
  return {
    taskId: 'T-001',
    taskNo: 'PT-20240101-001',
    productCode: 'P-100',
    productName: '齿轮箱',
    planQty: 100,
    reportedQty: 10,
    status: 'IN_PROGRESS',
    routeCode: 'RT-A',
    workshop: '一号车间',
    plannedStartAt: '2024-01-01T08:00:00.000Z',
    plannedEndAt: '2024-01-02T08:00:00.000Z',
    ...overrides,
  };
}

function makeApiClient(): ApiClient {
  return {
    get: vi.fn(async () => ({
      items: [makeTask()],
      total: 1,
      pageNo: 1,
      pageSize: 20,
    } as ProductionTaskPageResult)),
    post: vi.fn(async () => ({
      taskId: 'T-001',
      reportedQty: 15,
      status: 'IN_PROGRESS',
      reportId: 'R-0001',
    } as ReportWorkResult)),
  } as unknown as ApiClient;
}

describe('productionTaskRoute handler', () => {
  it('正常路径：分页查询与报工成功', async () => {
    const api = makeApiClient();
    const handler = createPageHandler({ repo: createProductionTaskRepo(api) });

    const page = await handler.loadPage({ keyword: 'PT', status: 'IN_PROGRESS', pageNo: 1, pageSize: 20 });
    expect(page.total).toBe(1);
    expect(page.items[0]?.taskNo).toBe('PT-20240101-001');
    expect(api.get).toHaveBeenCalledTimes(1);

    const task = makeTask();
    const res = await handler.reportWork(
      { taskId: task.taskId, reportQty: 5, operator: '张三', reportAt: '2024-01-01T09:00:00.000Z' },
      task,
    );
    expect(res.reportId).toBe('R-0001');
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：分页参数与报工参数校验抛错', async () => {
    const api = makeApiClient();
    const handler = createPageHandler({ repo: createProductionTaskRepo(api) });

    await expect(handler.loadPage({ pageNo: 0, pageSize: 20 })).rejects.toMatchObject({
      code: 'INVALID_PAGE_NO',
    });
    await expect(handler.loadPage({ pageNo: 1, pageSize: 0 })).rejects.toMatchObject({
      code: 'INVALID_PAGE_SIZE',
    });
    expect(() => validatePageQuery({ pageNo: 1, pageSize: 20, status: 'BAD' as never })).toThrow(PageError);
    expect(() => validateReportInput({ taskId: '', reportQty: 1, operator: 'a', reportAt: '2024-01-01T00:00:00.000Z' })).toThrow(
      PageError,
    );
    expect(() =>
      validateReportInput({ taskId: 'T-001', reportQty: 0, operator: 'a', reportAt: '2024-01-01T00:00:00.000Z' }),
    ).toThrow(PageError);

    const task = makeTask();
    await expect(
      handler.reportWork({ taskId: task.taskId, reportQty: 999, operator: '张三', reportAt: '2024-01-01T09:00:00.000Z' }, task),
    ).rejects.toMatchObject({ code: 'QTY_EXCEEDS_PLAN' });
  });

  it('重复提交：同一幂等键第二次提交被拒绝', async () => {
    const api = makeApiClient();
    const handler = createPageHandler({ repo: createProductionTaskRepo(api) });
    const task = makeTask();
    const input = { taskId: task.taskId, reportQty: 5, operator: '张三', reportAt: '2024-01-01T09:00:00.000Z' };

    expect(buildIdempotencyKey(input)).toBe('T-001::张三::2024-01-01T09:00:00.000Z');

    const first = await handler.reportWork(input, task);
    expect(first.reportId).toBe('R-0001');

    await expect(handler.reportWork(input, task)).rejects.toMatchObject({ code: 'DUPLICATE_SUBMIT' });
    expect(api.post).toHaveBeenCalledTimes(1);
  });
});
