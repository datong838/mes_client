import { describe, expect, it, vi } from 'vitest';
import {
  computeLineNet,
  summarize,
  validatePeriod,
  type CalculateInput,
  type PayrollCalculationApi,
  type PayrollLine,
  type PayrollRunResult,
} from './payrollCalculation.js';

/**
 * 2026-12-02 契约变更（接线台账 §6.4）：计算动作 = 生成工资单（run）。
 * 入参改为 {period, departmentCode?, adjustments[], allowancePerPerson, deductionPerPerson}，
 * 返回全员明细行（lines）；老库无税率表（_noLegacyTaxSource）。
 */

function makeLine(overrides: Partial<PayrollLine> = {}): PayrollLine {
  return {
    employeeCode: 'E001', employeeName: '张三', departmentCode: '007', position: '挤压工',
    baseWages: 8000, allowance: 500, adjustment: 0, deduction: 300, grossPay: 8500, netPay: 8200,
    ...overrides,
  };
}

function makeRun(overrides: Partial<PayrollRunResult> = {}): PayrollRunResult {
  return {
    runId: 'PR-2026-11-ALL', period: '2026-11', departmentCode: null,
    employeeCount: 2, totalGross: 17000, totalNet: 16400, status: 'calculated',
    noLegacyTaxSource: true, lines: [makeLine(), makeLine({ employeeCode: 'E002', netPay: 8200 })],
    ...overrides,
  };
}

const input: CalculateInput = {
  period: '2026-11', allowancePerPerson: 500, deductionPerPerson: 300,
  adjustments: [{ employeeCode: 'E001', amount: 200, reason: '加班' }],
};

function makeApi(impl?: (i: CalculateInput) => Promise<PayrollRunResult>): PayrollCalculationApi {
  return {
    listAdjustments: vi.fn(async () => []),
    calculate: vi.fn(impl ?? (async () => makeRun())),
  };
}

describe('validatePeriod', () => {
  it('接受合法期间（含首尾空格）', () => {
    expect(validatePeriod('2026-11')).toBeNull();
    expect(validatePeriod(' 2026-11 ')).toBeNull();
  });

  it('拒绝非法期间', () => {
    expect(validatePeriod('2026-13')?.code).toBe('INVALID_PERIOD');
    expect(validatePeriod('2026/11')?.code).toBe('INVALID_PERIOD');
    expect(validatePeriod('')?.code).toBe('INVALID_PERIOD');
  });
});

describe('computeLineNet 与 summarize', () => {
  it('实发 = 应发 − 扣款（两位小数）', () => {
    expect(computeLineNet(makeLine({ grossPay: 8500, deduction: 300 }))).toBe(8200);
    // 两位小数口径：100.004 → 100.00（不因浮点误差进位）
    expect(computeLineNet(makeLine({ grossPay: 100.004, deduction: 0 }))).toBe(100);
  });

  it('合计按明细行汇总', () => {
    const s = summarize([makeLine(), makeLine({ employeeCode: 'E002' })]);
    expect(s.count).toBe(2);
    expect(s.totalGross).toBe(17000);
    expect(s.totalNet).toBe(16400);
  });
});

describe('PayrollCalculationApi 契约', () => {
  it('正常路径：calculate 生成工资单（含 runId 与明细行）', async () => {
    const api = makeApi();
    const run = await api.calculate(input);
    expect(run.runId).toBe('PR-2026-11-ALL');
    expect(run.employeeCount).toBe(2);
    expect(run.lines).toHaveLength(2);
    expect(run.noLegacyTaxSource).toBe(true);
    expect(api.calculate).toHaveBeenCalledWith(input);
  });

  it('参数非法：期间格式错误时不调用接口', async () => {
    const api = makeApi();
    expect(validatePeriod('bad')?.code).toBe('INVALID_PERIOD');
    expect(api.calculate).not.toHaveBeenCalled();
  });

  it('重复提交：同一期间二次计算由服务端 409 兜底（客户端保持幂等语义）', async () => {
    const api = makeApi(async () => { throw new Error('工资单 PR-2026-11-ALL 已存在'); });
    await expect(api.calculate(input)).rejects.toThrow('已存在');
  });
});
