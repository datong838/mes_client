import { describe, it, expect, vi } from 'vitest';
import {
  createEnergyAllocationService,
  validatePeriod,
  validateAmount,
  validateMedium,
  validateRequestId,
  EnergyAllocationError,
  EnergyAllocationErrorCode,
  currentPeriod,
  usageRatio,
  formatNumber,
  type ApiClient,
  type EnergyAllocationSummary,
  type AllocateApprovedResponse,
} from './energyAllocation.js';

function makeApi(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(async () => ({}) as never),
    post: vi.fn(async () => ({}) as never),
    ...overrides,
  } as ApiClient;
}

const sampleSummary: EnergyAllocationSummary = {
  departmentId: 'dept-001',
  departmentName: '动力车间',
  period: '2024-06',
  items: [
    { medium: 'electricity', mediumLabel: '电', allocated: 1000, used: 400, unit: 'kWh' },
    { medium: 'water', mediumLabel: '水', allocated: 200, used: 50, unit: 't' },
  ],
} as unknown as EnergyAllocationSummary;

describe('energyAllocation service', () => {
  it('正常路径：拉取汇总并提交分配', async () => {
    const get = vi.fn(async () => sampleSummary);
    const post = vi.fn(async () => ({
      requestId: 'req-12345678',
      allocationId: 'alloc-1',
      accepted: true,
      duplicated: false,
    }) as AllocateApprovedResponse);
    const service = createEnergyAllocationService(makeApi({ get, post } as unknown as Parameters<typeof makeApi>[0]));

    const summary = await service.fetchSummary('dept-001', '2024-06');
    expect(summary.items).toHaveLength(2);
    expect(get).toHaveBeenCalledWith('/api/energy/allocation/summary', {
      departmentId: 'dept-001',
      period: '2024-06',
    });

    const res = await service.submitAllocation({
      requestId: 'req-12345678',
      departmentId: 'dept-001',
      period: '2024-06',
      medium: 'electricity',
      amount: 120,
    });
    expect(res.accepted).toBe(true);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：period / amount / medium / requestId 均被拦截', async () => {
    const service = createEnergyAllocationService(makeApi());

    await expect(service.fetchSummary('dept-001', '2024-13')).rejects.toMatchObject({
      code: EnergyAllocationErrorCode.INVALID_PERIOD,
    });
    await expect(service.fetchSummary('', '2024-06')).rejects.toMatchObject({
      code: EnergyAllocationErrorCode.INVALID_DEPARTMENT,
    });
    await expect(
      service.submitAllocation({
        requestId: 'req-12345678',
        departmentId: 'dept-001',
        period: '2024-06',
        medium: 'electricity',
        amount: -1,
      }),
    ).rejects.toMatchObject({ code: EnergyAllocationErrorCode.INVALID_AMOUNT });
    await expect(
      service.submitAllocation({
        requestId: 'short',
        departmentId: 'dept-001',
        period: '2024-06',
        medium: 'electricity',
        amount: 10,
      }),
    ).rejects.toMatchObject({ code: EnergyAllocationErrorCode.INVALID_REQUEST_ID });

    expect(() => validatePeriod('2024-6')).toThrow(EnergyAllocationError);
    expect(() => validateAmount(Number.NaN)).toThrow(EnergyAllocationError);
    expect(() => validateMedium('oil')).toThrow(EnergyAllocationError);
    expect(() => validateRequestId('')).toThrow(EnergyAllocationError);
  });

  it('重复提交（幂等）：同一 requestId 返回 duplicated=true', async () => {
    const post = vi.fn(async () => ({
      requestId: 'req-abcdefgh',
      allocationId: 'alloc-9',
      accepted: true,
      duplicated: true,
    }) as AllocateApprovedResponse);
    const service = createEnergyAllocationService(makeApi({ post } as unknown as Parameters<typeof makeApi>[0]));

    const req = {
      requestId: 'req-abcdefgh',
      departmentId: 'dept-001',
      period: '2024-06',
      medium: 'water' as const,
      amount: 30,
    };
    const first = await service.submitAllocation(req);
    const second = await service.submitAllocation(req);

    expect(first.duplicated).toBe(true);
    expect(second.duplicated).toBe(true);
    expect(second.allocationId).toBe(first.allocationId);
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('上游异常被包装为 FETCH_FAILED / SUBMIT_FAILED', async () => {
    const service = createEnergyAllocationService(
      makeApi({
        get: vi.fn(async () => {
          throw new Error('network down');
        }),
        post: vi.fn(async () => {
          throw new Error('server 500');
        }),
      }),
    );

    await expect(service.fetchSummary('dept-001', '2024-06')).rejects.toMatchObject({
      code: EnergyAllocationErrorCode.FETCH_FAILED,
    });
    await expect(
      service.submitAllocation({
        requestId: 'req-12345678',
        departmentId: 'dept-001',
        period: '2024-06',
        medium: 'gas',
        amount: 5,
      }),
    ).rejects.toMatchObject({ code: EnergyAllocationErrorCode.SUBMIT_FAILED });
  });
});

describe('energyAllocation helpers', () => {
  it('currentPeriod 输出 YYYY-MM', () => {
    expect(currentPeriod(new Date(2024, 5, 15))).toBe('2024-06');
    expect(currentPeriod(new Date(2024, 11, 1))).toBe('2024-12');
  });

  it('usageRatio 边界：分配量为 0 时返回 0，超用封顶 1', () => {
    expect(usageRatio({ medium: 'gas', mediumLabel: '气', allocated: 0, used: 10, unit: 'm3' })).toBe(0);
    expect(usageRatio({ medium: 'gas', mediumLabel: '气', allocated: 10, used: 20, unit: 'm3' })).toBe(1);
    expect(usageRatio({ medium: 'gas', mediumLabel: '气', allocated: 10, used: 5, unit: 'm3' })).toBe(0.5);
  });

  it('formatNumber 千分位格式化', () => {
    expect(formatNumber(1234.5)).toBe('1,234.5');
    expect(formatNumber(0)).toBe('0');
  });
});
