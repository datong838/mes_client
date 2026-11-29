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

  it('参数非法：缺少 lineCode 抛 INVALID_ARGUMENT', () => {
    expect(() => validateQuery({ shift: 'DAY' })).toThrowError(ShopFloorError);
    try {
      validateQuery({ shift: 'DAY' });
    } catch (e) {
      expect((e as ShopFloorError).code).toBe('INVALID_ARGUMENT');
    }
  });

  it('参数非法：shift 非枚举值抛 INVALID_ARGUMENT', () => {
    try {
      validateQuery({ lineCode: 'L1', shift: 'MID' });
      throw new Error('should not reach');
    } catch (e) {
      expect(e).toBeInstanceOf(ShopFloorError);
      expect((e as ShopFloorError).code).toBe('INVALID_ARGUMENT');
    }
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

  it('参数非法：不发起请求直接抛错', async () => {
    const { handler, http } = makeHandler([]);
    await expect(handler.handle({ lineCode: '', shift: 'DAY' })).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
    expect(http.get).not.toHaveBeenCalled();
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
