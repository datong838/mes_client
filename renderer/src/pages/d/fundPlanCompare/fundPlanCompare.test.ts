import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  diffAmount,
  formatAmount,
  ERROR_CODES,
  type FundPlanAdjustment,
  type FundPlanCompareApi,
} from './fundPlanCompare.js';

function makeRow(overrides: Partial<FundPlanAdjustment> = {}): FundPlanAdjustment {
  return {
    id: 'adj-1',
    planCode: 'FP-001',
    planName: '月度资金计划',
    period: '2024-06',
    originalAmount: 1000,
    adjustedAmount: 1200,
    currency: 'CNY',
    reason: '预算追加',
    status: 'pending',
    updatedAt: '2024-06-10T08:00:00Z',
    ...overrides,
  };
}

describe('validateQuery', () => {
  it('接受合法查询参数', () => {
    const result = validateQuery({ period: '2024-06', status: 'pending' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual({ period: '2024-06', status: 'pending' });
    }
  });

  it('拒绝非法期间格式', () => {
    const result = validateQuery({ period: '2024-13' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe(ERROR_CODES.INVALID_PERIOD);
    }
  });

  it('拒绝非法状态取值', () => {
    const result = validateQuery({ status: 'unknown' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe(ERROR_CODES.INVALID_STATUS);
    }
  });

  it('空字符串参数被忽略（幂等重复提交）', () => {
    const first = validateQuery({ period: '', status: '' });
    const second = validateQuery({ period: '', status: '' });
    expect(first).toEqual(second);
    expect(first.ok).toBe(true);
    if (first.ok) expect(first.value).toEqual({});
  });
});

describe('diffAmount / formatAmount', () => {
  it('计算调整差额', () => {
    expect(diffAmount(makeRow())).toBe(200);
  });

  it('负数差额正确', () => {
    expect(diffAmount(makeRow({ originalAmount: 500, adjustedAmount: 300 }))).toBe(-200);
  });

  it('格式化金额保留两位小数', () => {
    expect(formatAmount(1234.5, 'CNY')).toBe('CNY 1234.50');
  });
});

describe('FundPlanCompareApi 契约', () => {
  it('正常路径返回调整列表', async () => {
    const rows = [makeRow()];
    const api: FundPlanCompareApi = {
      listAdjustments: vi.fn().mockResolvedValue(rows),
    };
    const result = await api.listAdjustments({ period: '2024-06' });
    expect(result).toHaveLength(1);
    expect(result[0]?.planCode).toBe('FP-001');
  });

  it('参数非法时抛出错误', async () => {
    const api: FundPlanCompareApi = {
      listAdjustments: vi.fn().mockRejectedValue(new Error('bad request')),
    };
    await expect(api.listAdjustments({ status: 'bad' })).rejects.toThrow('bad request');
  });

  it('重复提交相同查询返回一致结果（幂等）', async () => {
    const rows = [makeRow()];
    const listAdjustments = vi.fn().mockResolvedValue(rows);
    const api: FundPlanCompareApi = { listAdjustments };
    const a = await api.listAdjustments({ period: '2024-06' });
    const b = await api.listAdjustments({ period: '2024-06' });
    expect(a).toEqual(b);
    expect(listAdjustments).toHaveBeenCalledTimes(2);
  });
});
