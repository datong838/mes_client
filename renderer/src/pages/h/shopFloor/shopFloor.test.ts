import { describe, expect, it, vi } from 'vitest';
import {
  ShopFloorError,
  createShopFloorHandler,
  createShopFloorRepo,
  createShopFloorService,
  validateQuery,
  type HttpClient,
  type ProductionTask,
  type ShopFloorQuery,
} from './shopFloor.js';

function makeTask(overrides: Partial<ProductionTask> = {}): ProductionTask {
  return {
    taskId: 'T-1',
    opCardNo: 'OP-001',
    productCode: 'P-001',
    productName: '齿轮',
    planQty: 100,
    doneQty: 40,
    status: 'RUNNING',
    stationCode: 'ST-01',
    ...overrides,
  };
}

function makeHttp(tasks: ProductionTask[]): HttpClient {
  return {
    get: vi.fn(async () => ({ tasks })),
  } as unknown as HttpClient;
}

function makeHandler(tasks: ProductionTask[]) {
  const http = makeHttp(tasks);
  const repo = createShopFloorRepo(http);
  const service = createShopFloorService(repo);
  return { handler: createShopFloorHandler(service), http };
}

describe('validateQuery', () => {
  it('正常路径：合法参数被规范化', () => {
    const q = validateQuery({ lineCode: ' LINE-01 ', shift: 'DAY', opCardNo: ' OP-1 ' });
    expect(q).toEqual({ lineCode: 'LINE-01', shift: 'DAY', opCardNo: 'OP-1' });
  });

  // 2026-12-03 口径变更：老库 work_operation 无产线/班次维度（全 ready、无班组字段），
  // 原来把 lineCode 做成必填会让默认查询直接抛错、页面永远空表。
  // 现改为「不填=不过滤」，因此下面两条改为断言放宽后的行为，而不是放宽校验后删测试。
  it('lineCode 缺省时不抛错，解析为空串（不过滤）', () => {
    expect(validateQuery({ shift: 'DAY' })).toEqual({ lineCode: '', shift: 'DAY' });
  });

  it('shift 非枚举值：不抛错，解析为空串（不过滤）', () => {
    expect(validateQuery({ lineCode: 'L1', shift: 'MID' })).toEqual({ lineCode: 'L1', shift: '' });
  });
});

describe('shopFloor handler', () => {
  it('正常路径：返回任务并汇总数量', async () => {
    const { handler, http } = makeHandler([
      makeTask({ taskId: 'T-1', planQty: 100, doneQty: 40 }),
      makeTask({ taskId: 'T-2', planQty: 50, doneQty: 50, status: 'DONE' }),
    ]);
    const res = await handler.handle({ lineCode: 'LINE-01', shift: 'DAY' });
    expect(res.tasks).toHaveLength(2);
    expect(res.totalPlanQty).toBe(150);
    expect(res.totalDoneQty).toBe(90);
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('空 lineCode / 空 shift 可正常查询（无维度过滤）', async () => {
    const { handler, http } = makeHandler([]);
    await expect(handler.handle({ lineCode: '', shift: 'DAY' })).resolves.toBeTruthy();
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('重复提交（幂等）：相同入参多次调用结果一致', async () => {
    const { handler, http } = makeHandler([makeTask()]);
    const input: ShopFloorQuery = { lineCode: 'LINE-01', shift: 'NIGHT' };
    const a = await handler.handle(input);
    const b = await handler.handle(input);
    expect(a).toEqual(b);
    expect(http.get).toHaveBeenCalledTimes(2);
  });

  it('响应非法：缺少 tasks 抛 INVALID_RESPONSE', async () => {
    const http: HttpClient = { get: vi.fn(async () => ({ foo: 1 })) } as unknown as HttpClient;
    const handler = createShopFloorHandler(createShopFloorService(createShopFloorRepo(http)));
    await expect(handler.handle({ lineCode: 'L1', shift: 'DAY' })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });
});
