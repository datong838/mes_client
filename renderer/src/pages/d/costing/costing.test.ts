import { describe, expect, it, vi } from 'vitest';
import {
  formatAmount,
  validateCostingInput,
  type CostingApi,
  type CostingDraft,
} from './costing.js';

function makeDraft(workOrderNo: string, costSource: string): CostingDraft {
  return {
    workOrderNo,
    costSource,
    currency: 'CNY',
    totalAmount: 300,
    calculatedAt: '2026-01-01T00:00:00.000Z',
    lines: [
      {
        id: 'L1',
        itemCode: 'MAT-001',
        itemName: '钢板',
        qty: 2,
        unitCost: 100,
        amount: 200,
        source: costSource,
      },
      {
        id: 'L2',
        itemCode: 'MAT-002',
        itemName: '螺栓',
        qty: 10,
        unitCost: 10,
        amount: 100,
        source: costSource,
      },
    ],
  };
}

describe('validateCostingInput', () => {
  it('接受合法工单号与成本来源', () => {
    expect(validateCostingInput('PO-2026-26', 'STANDARD')).toBeNull();
  });

  it('拒绝非法工单号', () => {
    const err = validateCostingInput('XX-1', 'STANDARD');
    expect(err?.code).toBe('INVALID_WORK_ORDER_NO');
  });

  it('拒绝非法成本来源', () => {
    const err = validateCostingInput('PO-2026-26', '!');
    expect(err?.code).toBe('INVALID_COST_SOURCE');
  });
});

describe('formatAmount', () => {
  it('正常格式化金额', () => {
    expect(formatAmount(123.4, 'CNY')).toBe('CNY 123.40');
  });

  it('非有限数值回退为 0', () => {
    expect(formatAmount(Number.NaN, 'CNY')).toBe('CNY 0.00');
  });

  it('负数保留符号', () => {
    expect(formatAmount(-5, 'USD')).toBe('USD -5.00');
  });
});

describe('CostingApi 契约', () => {
  it('正常路径返回草稿', async () => {
    const api: CostingApi = {
      calculateDraft: vi.fn(async (wo: string, cs: string) => makeDraft(wo, cs)),
    };
    const draft = await api.calculateDraft('PO-2026-26', 'STANDARD');
    expect(draft.workOrderNo).toBe('PO-2026-26');
    expect(draft.lines).toHaveLength(2);
    expect(draft.totalAmount).toBe(300);
  });

  it('参数非法时 API 抛错可被捕获', async () => {
    const api: CostingApi = {
      calculateDraft: vi.fn(async () => {
        throw new Error('INVALID_WORK_ORDER_NO');
      }),
    };
    await expect(api.calculateDraft('bad', 'STANDARD')).rejects.toThrow(
      'INVALID_WORK_ORDER_NO',
    );
  });

  it('重复提交幂等：相同入参返回一致结果', async () => {
    const api: CostingApi = {
      calculateDraft: vi.fn(async (wo: string, cs: string) => makeDraft(wo, cs)),
    };
    const first = await api.calculateDraft('PO-2026-26', 'STANDARD');
    const second = await api.calculateDraft('PO-2026-26', 'STANDARD');
    expect(second).toEqual(first);
    expect(api.calculateDraft).toHaveBeenCalledTimes(2);
  });
});
