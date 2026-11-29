import { describe, it, expect, vi } from 'vitest';
import {
  EquipmentMaintenanceService,
  validateOrderQuery,
  validateAccept,
  validatePartUsage,
  buildIdempotencyKey,
  ERROR_CODES,
  type HttpClient,
  type MaintenanceOrder,
  type SparePart,
  type SparePartUsage,
} from './equipmentMaintenance.js';

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  const order: MaintenanceOrder = {
    id: 'o1',
    orderNo: 'WO-001',
    equipmentId: 'eq1',
    equipmentName: '注塑机',
    faultDesc: '液压异常',
    status: 'PENDING',
    assignee: null,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };
  const part: SparePart = { id: 'p1', partNo: 'SP-01', name: '密封圈', stock: 10, unit: '个' };
  const usage: SparePartUsage = {
    id: 'u1',
    orderId: 'o1',
    partId: 'p1',
    partNo: 'SP-01',
    quantity: 2,
    usedAt: '2024-01-02T00:00:00Z',
  };
  return {
    get: vi.fn(async (url: string) => {
      if (url.includes('spareParts')) return { items: [part] } as never;
      return { items: [order], total: 1, page: 1, pageSize: 20 } as never;
    }),
    post: vi.fn(async (url: string) => {
      if (url.includes('recordCommissioning')) return usage as never;
      return { ...order, status: 'ACCEPTED', assignee: '张三' } as never;
    }),
    ...overrides,
  };
}

describe('validateOrderQuery', () => {
  it('正常路径：默认分页', () => {
    expect(validateOrderQuery({})).toEqual({ page: 1, pageSize: 20, status: undefined });
  });
  it('参数非法：page 为 0', () => {
    expect(() => validateOrderQuery({ page: 0 })).toThrowError();
    try {
      validateOrderQuery({ page: 0 });
    } catch (e) {
      expect((e as { code: string }).code).toBe(ERROR_CODES.INVALID_PARAM);
    }
  });
  it('参数非法：status 不在枚举内', () => {
    expect(() => validateOrderQuery({ status: 'BAD' })).toThrowError();
  });
});

describe('validateAccept / validatePartUsage', () => {
  it('正常路径', () => {
    expect(validateAccept({ orderId: 'o1', assignee: '张三' })).toEqual({ orderId: 'o1', assignee: '张三' });
    expect(validatePartUsage({ orderId: 'o1', partId: 'p1', quantity: 2 })).toEqual({ orderId: 'o1', partId: 'p1', quantity: 2 });
  });
  it('参数非法：空 assignee', () => {
    expect(() => validateAccept({ orderId: 'o1', assignee: '  ' })).toThrowError();
  });
  it('参数非法：quantity 非正整数', () => {
    expect(() => validatePartUsage({ orderId: 'o1', partId: 'p1', quantity: 0 })).toThrowError();
  });
});

describe('EquipmentMaintenanceService', () => {
  it('正常路径：拉取工单与备件', async () => {
    const http = makeHttp();
    const svc = new EquipmentMaintenanceService(http);
    const page = await svc.listOrders({ page: 1, pageSize: 10 });
    expect(page.items).toHaveLength(1);
    expect(page.items[0].orderNo).toBe('WO-001');
    const parts = await svc.listSpareParts();
    expect(parts[0].partNo).toBe('SP-01');
  });

  it('参数非法：listOrders 抛错且不调用 http', async () => {
    const http = makeHttp();
    const svc = new EquipmentMaintenanceService(http);
    await expect(svc.listOrders({ pageSize: 999 })).rejects.toMatchObject({ code: ERROR_CODES.INVALID_PARAM });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交：接单幂等拦截', async () => {
    const http = makeHttp();
    const svc = new EquipmentMaintenanceService(http);
    const first = await svc.acceptAssignment({ orderId: 'o1', assignee: '张三' });
    expect(first.status).toBe('ACCEPTED');
    await expect(svc.acceptAssignment({ orderId: 'o1', assignee: '张三' })).rejects.toMatchObject({
      code: ERROR_CODES.DUPLICATE_SUBMIT,
    });
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('重复提交：备件领用幂等拦截', async () => {
    const http = makeHttp();
    const svc = new EquipmentMaintenanceService(http);
    await svc.recordPartUsage({ orderId: 'o1', partId: 'p1', quantity: 2 });
    await expect(svc.recordPartUsage({ orderId: 'o1', partId: 'p1', quantity: 2 })).rejects.toMatchObject({
      code: ERROR_CODES.DUPLICATE_SUBMIT,
    });
  });

  it('buildIdempotencyKey 稳定', () => {
    expect(buildIdempotencyKey('accept', { orderId: 'o1' })).toBe(buildIdempotencyKey('accept', { orderId: 'o1' }));
    expect(buildIdempotencyKey('accept', { orderId: 'o1' })).not.toBe(buildIdempotencyKey('accept', { orderId: 'o2' }));
  });
});
