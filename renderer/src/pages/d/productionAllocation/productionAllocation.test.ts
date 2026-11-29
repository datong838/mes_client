import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  buildIdempotencyKey,
  createProductionAllocationApi,
  validateAllocationPayload,
  type AllocationPayload,
  type ProductionDemand,
  type TypedHttpClient,
} from './productionAllocation.js';

const demand: ProductionDemand = {
  id: 'D-1',
  demandNo: 'PD-20250101-001',
  productCode: 'P-100',
  productName: '齿轮箱',
  quantity: 100,
  unit: '件',
  dueDate: '2025-01-10',
  status: 'PENDING',
};

const validPayload: AllocationPayload = {
  demandId: 'D-1',
  lineCode: 'LINE-A1',
  plannedStart: '2025-01-02T08:00',
  plannedEnd: '2025-01-02T18:00',
  quantity: 50,
  operator: '张三',
};

function makeClient(overrides: Partial<TypedHttpClient> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ items: [demand] })),
    post: vi.fn(async () => ({
      allocationId: 'A-1',
      demandId: 'D-1',
      lineCode: 'LINE-A1',
      status: 'ALLOCATED' as const,
      createdAt: '2025-01-01T00:00:00Z',
    })),
    ...overrides,
  } as unknown as TypedHttpClient;
}

describe('validateAllocationPayload', () => {
  it('正常路径：合法载荷通过校验', () => {
    const outcome = validateAllocationPayload(validPayload, demand);
    expect(outcome.ok).toBe(true);
    expect(outcome.issues).toHaveLength(0);
  });

  it('参数非法：产线编码/数量/时间顺序均报错', () => {
    const outcome = validateAllocationPayload(
      {
        ...validPayload,
        lineCode: 'line a',
        quantity: 0,
        plannedStart: '2025-01-03T08:00',
        plannedEnd: '2025-01-02T08:00',
      },
      demand,
    );
    expect(outcome.ok).toBe(false);
    const codes = outcome.issues.map((i) => i.code);
    expect(codes).toContain('E_INVALID_LINE');
    expect(codes).toContain('E_INVALID_QUANTITY');
    expect(codes).toContain('E_DATE_ORDER');
  });

  it('参数非法：分配数量超过需求数量', () => {
    const outcome = validateAllocationPayload({ ...validPayload, quantity: 101 }, demand);
    expect(outcome.ok).toBe(false);
    expect(outcome.issues.map((i) => i.code)).toContain('E_QUANTITY_EXCEED');
  });
});

describe('createProductionAllocationApi', () => {
  it('正常路径：拉取需求列表并提交分配', async () => {
    const client = makeClient();
    const api = createProductionAllocationApi(client);
    const items = await api.listDemands();
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe('D-1');

    const result = await api.allocate(validPayload);
    expect(result.allocationId).toBe('A-1');
    expect(client.post).toHaveBeenCalledWith('/api/tnet/production/allocations', validPayload);
  });

  it('参数非法：响应格式非法抛 ApiError', async () => {
    const client = makeClient({
      get: vi.fn(async () => ({}) as never),
    });
    const api = createProductionAllocationApi(client);
    await expect(api.listDemands()).rejects.toBeInstanceOf(ApiError);
  });

  it('重复提交（幂等）：相同载荷生成相同幂等键，仅首次调用 API', async () => {
    const client = makeClient();
    const api = createProductionAllocationApi(client);
    const cache = new Map<string, unknown>();

    const submit = async (payload: AllocationPayload): Promise<unknown> => {
      const key = buildIdempotencyKey(payload);
      const hit = cache.get(key);
      if (hit) return hit;
      const res = await api.allocate(payload);
      cache.set(key, res);
      return res;
    };

    const first = await submit(validPayload);
    const second = await submit({ ...validPayload });
    expect(second).toEqual(first);
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(buildIdempotencyKey(validPayload)).toBe(buildIdempotencyKey({ ...validPayload }));
  });
});
