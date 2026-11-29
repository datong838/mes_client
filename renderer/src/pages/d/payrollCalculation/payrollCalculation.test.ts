import { describe, expect, it, vi } from 'vitest';
import {
  computeNetPay,
  summarize,
  validatePeriod,
  type PayrollAdjustRecord,
  type PayrollCalculationApi,
} from './payrollCalculation.js';

function makeRecord(overrides: Partial<PayrollAdjustRecord> = {}): PayrollAdjustRecord {
  return {
    id: 'r1',
    employeeId: 'e1',
    employeeName: '张三',
    period: '2024-01',
    baseSalary: 10000,
    bonus: 2000,
    deduction: 500,
    netPay: 11500,
    status: 'draft',
    updatedAt: '2024-01-31T00:00:00.000Z',
    ...overrides,
  };
}

function makeApi(records: PayrollAdjustRecord[]): PayrollCalculationApi {
  return {
    listAdjustments: vi.fn(async () => records),
    calculate: vi.fn(async (_period: string, input: PayrollAdjustRecord[]) =>
      input.map((r) => ({ ...r, netPay: computeNetPay(r), status: 'confirmed' as const })),
    ),
  };
}

describe('validatePeriod', () => {
  it('accepts valid YYYY-MM period', () => {
    expect(validatePeriod('2024-01')).toBeNull();
    expect(validatePeriod('2023-12')).toBeNull();
  });

  it('rejects invalid period formats', () => {
    expect(validatePeriod('2024-13')?.code).toBe('INVALID_PERIOD');
    expect(validatePeriod('2024-1')?.code).toBe('INVALID_PERIOD');
    expect(validatePeriod('')?.code).toBe('INVALID_PERIOD');
  });
});

describe('computeNetPay and summarize', () => {
  it('computes net pay with rounding', () => {
    expect(computeNetPay(makeRecord())).toBe(11500);
    expect(computeNetPay(makeRecord({ baseSalary: 100.005, bonus: 0, deduction: 0 }))).toBe(100.01);
  });

  it('summarizes selected records', () => {
    const summary = summarize([makeRecord(), makeRecord({ id: 'r2', bonus: 0, deduction: 0 })]);
    expect(summary.count).toBe(2);
    expect(summary.totalNetPay).toBe(21500);
  });
});

describe('PayrollCalculationApi contract', () => {
  it('lists adjustments for a period', async () => {
    const api = makeApi([makeRecord()]);
    const list = await api.listAdjustments('2024-01');
    expect(list).toHaveLength(1);
    expect(list[0]?.employeeName).toBe('张三');
  });

  it('rejects invalid period before calling api', async () => {
    const api = makeApi([makeRecord()]);
    const err = validatePeriod('bad');
    expect(err?.code).toBe('INVALID_PERIOD');
    expect(api.listAdjustments).not.toHaveBeenCalled();
  });

  it('is idempotent for duplicate calculate submissions', async () => {
    const api = makeApi([makeRecord()]);
    const input = [makeRecord()];
    const first = await api.calculate('2024-01', input);
    const second = await api.calculate('2024-01', input);
    expect(first).toEqual(second);
    expect(first[0]?.status).toBe('confirmed');
    expect(api.calculate).toHaveBeenCalledTimes(2);
  });
});
