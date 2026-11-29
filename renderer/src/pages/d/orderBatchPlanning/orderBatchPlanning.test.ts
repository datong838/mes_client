import { describe, it, expect, vi } from 'vitest';
import {
  AppError,
  ErrorCode,
  buildBatchPlan,
  createOrderBatchPlanningHandler,
  createOrderBatchPlanningRepo,
  validateQuery,
  type HttpClient,
  type OrderLine,
} from './orderBatchPlanning.js';

const sampleLines: OrderLine[] = [
  { orderId: 'O-1', sku: 'SKU-A', quantity: 30, dueDate: '2024-06-01', priority: 5 },
  { orderId: 'O-2', sku: 'SKU-A', quantity: 40, dueDate: '2024-05-20', priority: 9 },
  { orderId: 'O-3', sku: 'SKU-B', quantity: 10, dueDate: '2024-06-10', priority: 1 },
];

function makeHttp(lines: OrderLine[]): HttpClient {
  return {
    get: vi.fn(async () => lines),
  } as unknown as HttpClient;
}

describe('validateQuery', () => {
  it('正常路径：合法参数不抛错', () => {
    expect(() => validateQuery({ maxBatchSize: 10 })).not.toThrow();
    expect(() => validateQuery({ maxBatchSize: 10, sku: 'SKU-A' })).not.toThrow();
  });

  it('参数非法：maxBatchSize 非正整数抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ maxBatchSize: 0 })).toThrowError(AppError);
    try {
      validateQuery({ maxBatchSize: -1 });
    } catch (e) {
      expect((e as AppError).code).toBe(ErrorCode.INVALID_QUERY);
    }
    expect(() => validateQuery({ maxBatchSize: 1.5 })).toThrowError(AppError);
  });

  it('参数非法：sku 为空字符串抛 INVALID_QUERY', () => {
    try {
      validateQuery({ maxBatchSize: 5, sku: '   ' });
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(AppError);
      expect((e as AppError).code).toBe(ErrorCode.INVALID_QUERY);
    }
  });
});

describe('buildBatchPlan', () => {
  it('正常路径：按优先级与交期排序并分批', () => {
    const plan = buildBatchPlan(sampleLines, 50);
    expect(plan.batches.length).toBeGreaterThan(0);
    // 优先级最高的 O-2 应出现在第一批
    expect(plan.batches[0].orderIds).toContain('O-2');
    const total = plan.batches.reduce((s, b) => s + b.totalQuantity, 0);
    expect(total).toBe(80);
    for (const b of plan.batches) {
      expect(b.totalQuantity).toBeLessThanOrEqual(50);
    }
  });

  it('参数非法：maxBatchSize 为 0 时不应产生无限循环（空结果）', () => {
    const plan = buildBatchPlan(sampleLines, 0);
    expect(plan.batches.length).toBe(0);
  });

  it('重复提交：相同输入产生相同分批结构（幂等）', () => {
    const a = buildBatchPlan(sampleLines, 25);
    const b = buildBatchPlan(sampleLines, 25);
    expect(a.batches.map((x) => x.orderIds)).toEqual(b.batches.map((x) => x.orderIds));
    expect(a.batches.map((x) => x.totalQuantity)).toEqual(b.batches.map((x) => x.totalQuantity));
  });
});

describe('createOrderBatchPlanningRepo', () => {
  it('正常路径：解析订单行数组', async () => {
    const repo = createOrderBatchPlanningRepo(makeHttp(sampleLines));
    const lines = await repo.fetchOrderLines({ maxBatchSize: 10 });
    expect(lines).toHaveLength(3);
    expect(lines[0].orderId).toBe('O-1');
  });

  it('参数非法：响应格式非法抛 INVALID_RESPONSE', async () => {
    const badHttp: HttpClient = { get: vi.fn(async () => ({ foo: 'bar' })) } as unknown as HttpClient;
    const repo = createOrderBatchPlanningRepo(badHttp);
    await expect(repo.fetchOrderLines({ maxBatchSize: 10 })).rejects.toMatchObject({
      code: ErrorCode.INVALID_RESPONSE,
    });
  });

  it('重复提交：多次调用均返回一致结果', async () => {
    const repo = createOrderBatchPlanningRepo(makeHttp(sampleLines));
    const a = await repo.fetchOrderLines({ maxBatchSize: 10 });
    const b = await repo.fetchOrderLines({ maxBatchSize: 10 });
    expect(a).toEqual(b);
  });
});

describe('createOrderBatchPlanningHandler', () => {
  it('正常路径：返回计划与订单行', async () => {
    const repo = createOrderBatchPlanningRepo(makeHttp(sampleLines));
    const handler = createOrderBatchPlanningHandler({ repo, now: () => 1000 });
    const result = await handler({ maxBatchSize: 50 });
    expect(result.lines).toHaveLength(3);
    expect(result.plan.planId).toBe('PLAN-1000');
    expect(result.plan.batches.length).toBeGreaterThan(0);
  });

  it('参数非法：maxBatchSize 非法抛 INVALID_QUERY 且不访问 repo', async () => {
    const http = makeHttp(sampleLines);
    const repo = createOrderBatchPlanningRepo(http);
    const handler = createOrderBatchPlanningHandler({ repo });
    await expect(handler({ maxBatchSize: 0 })).rejects.toMatchObject({
      code: ErrorCode.INVALID_QUERY,
    });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交：并发相同入参只触发一次 repo 请求（幂等）', async () => {
    const http = makeHttp(sampleLines);
    const repo = createOrderBatchPlanningRepo(http);
    const handler = createOrderBatchPlanningHandler({ repo });
    const [r1, r2] = await Promise.all([
      handler({ maxBatchSize: 20 }),
      handler({ maxBatchSize: 20 }),
    ]);
    expect(http.get).toHaveBeenCalledTimes(1);
    expect(r1.plan.batches).toEqual(r2.plan.batches);
  });
});
