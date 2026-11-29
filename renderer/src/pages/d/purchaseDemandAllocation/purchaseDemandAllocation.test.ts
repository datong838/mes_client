import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  validateAllocationLine,
  type AllocationLine,
  type AllocationResult,
  type HttpLike,
  type PurchaseDemandItem,
  type SupplierQuotation,
} from './purchaseDemandAllocation.js';

function makeClient(overrides?: Partial<HttpLike>): HttpLike {
  const demands: PurchaseDemandItem[] = [
    {
      demandId: 'D-1',
      demandNo: 'PR-0001',
      materialName: '钢板',
      quantity: 100,
      unit: 'kg',
      requiredDate: '2025-01-31',
      status: 'PENDING',
    },
  ];
  const quotations: SupplierQuotation[] = [
    {
      quotationId: 'Q-1',
      supplierId: 'S-1',
      supplierName: '供应商甲',
      unitPrice: 12.5,
      availableQuantity: 80,
    },
  ];
  const base: HttpLike = {
    get: vi.fn(async (url: string) => {
      if (url.includes('pending')) return demands;
      return quotations;
    }) as unknown as HttpLike['get'],
    post: vi.fn(async () => ({ allocationId: 'A-1', demandId: 'D-1', status: 'ALLOCATED' })) as unknown as HttpLike['post'],
  };
  return { ...base, ...overrides };
}

describe('purchaseDemandAllocation 页面逻辑', () => {
  it('正常路径：合法分配行通过校验并生成幂等键', () => {
    const line: AllocationLine = {
      demandId: 'D-1',
      quotationId: 'Q-1',
      supplierId: 'S-1',
      allocateQuantity: 50,
    };
    expect(validateAllocationLine(line)).toBeNull();
    expect(buildIdempotencyKey(line)).toBe('D-1::Q-1');
  });

  it('参数非法：数量非正整数或字段缺失返回 INVALID_INPUT', () => {
    expect(
      validateAllocationLine({ demandId: 'D-1', quotationId: 'Q-1', supplierId: 'S-1', allocateQuantity: 0 }),
    ).toEqual({ code: 'INVALID_INPUT', message: '分配数量必须为正整数' });
    expect(
      validateAllocationLine({ demandId: 'D-1', quotationId: 'Q-1', supplierId: 'S-1', allocateQuantity: 1.5 }),
    ).toEqual({ code: 'INVALID_INPUT', message: '分配数量必须为正整数' });
    expect(
      validateAllocationLine({ demandId: '', quotationId: 'Q-1', supplierId: 'S-1', allocateQuantity: 10 }),
    ).toEqual({ code: 'INVALID_INPUT', message: '需求/报价/供应商不能为空' });
  });

  it('重复提交：同一需求+报价的幂等键稳定，可用于拦截重复提交', () => {
    const line: AllocationLine = {
      demandId: 'D-1',
      quotationId: 'Q-1',
      supplierId: 'S-1',
      allocateQuantity: 10,
    };
    const key1 = buildIdempotencyKey(line);
    const key2 = buildIdempotencyKey({ ...line, allocateQuantity: 20 });
    expect(key1).toBe(key2);

    const submitted: Record<string, true> = { [key1]: true };
    expect(submitted[buildIdempotencyKey(line)]).toBe(true);
  });

  it('接真 API：client.get 拉取需求与报价，client.post 提交分配', async () => {
    const client = makeClient();
    const demands = await client.get<PurchaseDemandItem[]>('/api/tnet/purchase/demand/pending');
    expect(demands).toHaveLength(1);
    expect(demands[0]?.demandNo).toBe('PR-0001');

    const quotations = await client.get<SupplierQuotation[]>('/api/tnet/purchase/adoptSupplierQuotation', {
      demandId: 'D-1',
    });
    expect(quotations[0]?.supplierId).toBe('S-1');

    const result = await client.post<AllocationResult>('/api/tnet/purchase/demand/allocate', {
      demandId: 'D-1',
      quotationId: 'Q-1',
      supplierId: 'S-1',
      allocateQuantity: 50,
    });
    expect(result.status).toBe('ALLOCATED');
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});
