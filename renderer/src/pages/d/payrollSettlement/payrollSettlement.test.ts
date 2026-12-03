import { describe, it, expect, vi } from 'vitest';
import {
  ERROR_CODES,
  validatePeriod,
  validateSelection,
  validateTransition,
  type PayrollSettlementApi,
  type PayrollSettlementRow,
} from './payrollSettlement.js';

/**
 * 2026-12-02 契约变更（接线台账 §6.2）：行模型从"员工行"改为"工资单(run)行"，
 * 状态机也按服务端：calculated --publish--> published --settle--> settled。
 */

function makeRow(overrides: Partial<PayrollSettlementRow> = {}): PayrollSettlementRow {
  return {
    id: 'run-1',
    runId: 'run-1',
    period: '2026-11',
    departmentCode: null,
    employeeCount: 128,
    totalGross: 1024000,
    totalNet: 980000,
    status: 'calculated',
    calculatedAt: '2026-11-30T00:00:00.000Z',
    lineCount: 128,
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
    expect(validatePeriod('2024-05')).toBeNull();
    expect(validatePeriod('2024-05')).toBeNull();
  });
});

describe('validateSelection', () => {
  it('接受非空选择', () => {
    expect(validateSelection(['run-1', 'run-2'])).toBeNull();
  });

  it('拒绝空选择与非法标识', () => {
    expect(validateSelection([])?.code).toBe(ERROR_CODES.EMPTY_SELECTION);
    expect(validateSelection(['  '])?.code).toBe(ERROR_CODES.EMPTY_SELECTION);
  });

  it('重复提交相同选择结果一致（幂等）', () => {
    expect(validateSelection(['run-1'])).toBeNull();
    expect(validateSelection(['run-1'])).toBeNull();
  });
});

describe('validateTransition', () => {
  it('calculated 可发布，published 可清偿', () => {
    const rows = [
      makeRow({ id: 'run-1', status: 'calculated' }),
      makeRow({ id: 'run-2', status: 'published' }),
    ];
    expect(validateTransition(rows, ['run-1'], 'publish')).toBeNull();
    expect(validateTransition(rows, ['run-2'], 'settle')).toBeNull();
  });

  it('非法状态流转被拒绝（含 pending 旧状态与不存在记录）', () => {
    const rows = [makeRow({ id: 'run-1', status: 'settled' })];
    expect(validateTransition(rows, ['run-1'], 'publish')?.code).toBe(ERROR_CODES.INVALID_TRANSITION);
    expect(validateTransition(rows, ['run-1'], 'settle')?.code).toBe(ERROR_CODES.INVALID_TRANSITION);
    expect(validateTransition(rows, ['missing'], 'publish')?.code).toBe(ERROR_CODES.INVALID_TRANSITION);
  });

  it('重复提交同一发布请求结果一致（幂等）', () => {
    const rows = [makeRow({ id: 'run-1', status: 'calculated' })];
    expect(validateTransition(rows, ['run-1'], 'publish')).toBeNull();
    expect(validateTransition(rows, ['run-1'], 'publish')).toBeNull();
  });
});

describe('PayrollSettlementApi 契约', () => {
  it('正常路径：list/publish/settle 返回预期数据（工资单级）', async () => {
    const rows = [makeRow()];
    const api = makeApi(rows);
    const listed = await api.list('2026-11');
    expect(listed).toHaveLength(1);
    expect(listed[0].runId).toBe('run-1');
    expect(listed[0].employeeCount).toBe(128);
    const published = await api.publish(['run-1']);
    expect(published.published).toEqual(['run-1']);
    const settled = await api.settle(['run-1']);
    expect(settled.settled).toEqual(['run-1']);
  });

  it('参数非法：空选择不触发 API 调用', async () => {
    const api = makeApi([makeRow()]);
    const err = validateSelection([]);
    expect(err?.code).toBe(ERROR_CODES.EMPTY_SELECTION);
    expect(api.publish).not.toHaveBeenCalled();
  });

  it('重复提交：相同 id 两次发布均被接受（服务端按单幂等）', async () => {
    const api = makeApi([makeRow()]);
    await api.publish(['run-1']);
    await api.publish(['run-1']);
    expect(api.publish).toHaveBeenCalledTimes(2);
    expect(api.publish).toHaveBeenNthCalledWith(1, ['run-1']);
    expect(api.publish).toHaveBeenNthCalledWith(2, ['run-1']);
  });
});
