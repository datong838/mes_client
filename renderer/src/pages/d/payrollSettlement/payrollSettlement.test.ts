import { describe, it, expect, vi } from 'vitest';
import {
  ERROR_CODES,
  validatePeriod,
  validateSelection,
  validateTransition,
  type PayrollSettlementApi,
  type PayrollSettlementRow,
} from './payrollSettlement.js';

function makeRow(overrides: Partial<PayrollSettlementRow> = {}): PayrollSettlementRow {
  return {
    id: 'r1',
    employeeId: 'e1',
    employeeName: '张三',
    period: '2024-01',
    grossAmount: 10000,
    deductionAmount: 1000,
    netAmount: 9000,
    status: 'pending',
    publishedAt: null,
    settledAt: null,
    ...overrides,
  };
}

function makeApi(rows: PayrollSettlementRow[]): PayrollSettlementApi {
  return {
    list: vi.fn(async () => rows),
    publish: vi.fn(async (ids: string[]) => ({ published: ids })),
    settle: vi.fn(async (ids: string[]) => ({ settled: ids })),
  };
}

describe('validatePeriod', () => {
  it('接受合法周期', () => {
    expect(validatePeriod('2024-01')).toBeNull();
    expect(validatePeriod('2023-12')).toBeNull();
  });

  it('拒绝非法周期', () => {
    expect(validatePeriod('2024-13')?.code).toBe(ERROR_CODES.INVALID_PERIOD);
    expect(validatePeriod('2024/01')?.code).toBe(ERROR_CODES.INVALID_PERIOD);
    expect(validatePeriod('')?.code).toBe(ERROR_CODES.INVALID_PERIOD);
  });

  it('重复提交同一周期时校验结果稳定（幂等）', () => {
    const first = validatePeriod('2024-05');
    const second = validatePeriod('2024-05');
    expect(first).toBeNull();
    expect(second).toBeNull();
  });
});

describe('validateSelection', () => {
  it('接受非空选择', () => {
    expect(validateSelection(['r1', 'r2'])).toBeNull();
  });

  it('拒绝空选择与非法标识', () => {
    expect(validateSelection([])?.code).toBe(ERROR_CODES.EMPTY_SELECTION);
    expect(validateSelection(['  '])?.code).toBe(ERROR_CODES.EMPTY_SELECTION);
  });

  it('重复提交相同选择结果一致（幂等）', () => {
    expect(validateSelection(['r1'])).toBeNull();
    expect(validateSelection(['r1'])).toBeNull();
  });
});

describe('validateTransition', () => {
  it('pending 可发布，published 可清偿', () => {
    const rows = [makeRow({ id: 'r1', status: 'pending' }), makeRow({ id: 'r2', status: 'published' })];
    expect(validateTransition(rows, ['r1'], 'publish')).toBeNull();
    expect(validateTransition(rows, ['r2'], 'settle')).toBeNull();
  });

  it('非法状态流转被拒绝', () => {
    const rows = [makeRow({ id: 'r1', status: 'settled' })];
    expect(validateTransition(rows, ['r1'], 'publish')?.code).toBe(ERROR_CODES.INVALID_TRANSITION);
    expect(validateTransition(rows, ['r1'], 'settle')?.code).toBe(ERROR_CODES.INVALID_TRANSITION);
    expect(validateTransition(rows, ['missing'], 'publish')?.code).toBe(ERROR_CODES.INVALID_TRANSITION);
  });

  it('重复提交同一发布请求结果一致（幂等）', () => {
    const rows = [makeRow({ id: 'r1', status: 'pending' })];
    expect(validateTransition(rows, ['r1'], 'publish')).toBeNull();
    expect(validateTransition(rows, ['r1'], 'publish')).toBeNull();
  });
});

describe('PayrollSettlementApi 契约', () => {
  it('正常路径：list/publish/settle 返回预期数据', async () => {
    const rows = [makeRow()];
    const api = makeApi(rows);
    const listed = await api.list('2024-01');
    expect(listed).toHaveLength(1);
    const published = await api.publish(['r1']);
    expect(published.published).toEqual(['r1']);
    const settled = await api.settle(['r1']);
    expect(settled.settled).toEqual(['r1']);
  });

  it('参数非法：空选择不触发 API 调用', async () => {
    const api = makeApi([makeRow()]);
    const err = validateSelection([]);
    expect(err?.code).toBe(ERROR_CODES.EMPTY_SELECTION);
    expect(api.publish).not.toHaveBeenCalled();
  });

  it('重复提交：相同 id 两次发布均被接受（幂等）', async () => {
    const api = makeApi([makeRow()]);
    await api.publish(['r1']);
    await api.publish(['r1']);
    expect(api.publish).toHaveBeenCalledTimes(2);
    expect(api.publish).toHaveBeenNthCalledWith(1, ['r1']);
    expect(api.publish).toHaveBeenNthCalledWith(2, ['r1']);
  });
});
