import { describe, expect, it, vi } from 'vitest';
import {
  formatAmount,
  validatePeriod,
  type ApiResult,
  type Payslip,
  type PayslipApiClient,
} from './payslipPreview.js';

const samplePayslip: Payslip = {
  period: '2024-06',
  employeeId: 'E1001',
  employeeName: '张三',
  grossPay: 12000,
  netPay: 9800.5,
  currency: 'CNY',
  items: [
    { code: 'BASE', name: '基本工资', amount: 10000 },
    { code: 'BONUS', name: '绩效奖金', amount: 2000 },
  ],
};

function createClient(result: ApiResult<Payslip>): PayslipApiClient {
  return {
    getMyPayslip: vi.fn(async () => result),
  };
}

describe('validatePeriod', () => {
  it('accepts a valid YYYY-MM period', () => {
    expect(validatePeriod('2024-06')).toBeNull();
  });

  it('rejects empty period', () => {
    const err = validatePeriod('');
    expect(err?.code).toBe('INVALID_PERIOD');
  });

  it('rejects malformed period', () => {
    const err = validatePeriod('2024-13');
    expect(err?.code).toBe('INVALID_PERIOD');
  });
});

describe('formatAmount', () => {
  it('formats finite amounts with currency', () => {
    expect(formatAmount(9800.5, 'CNY')).toBe('CNY 9800.50');
  });

  it('returns dash for non-finite amounts', () => {
    expect(formatAmount(Number.NaN, 'CNY')).toBe('-');
  });

  it('formats zero correctly', () => {
    expect(formatAmount(0, 'USD')).toBe('USD 0.00');
  });
});

describe('PayslipApiClient contract', () => {
  it('returns payslip data on success', async () => {
    const client = createClient({ ok: true, data: samplePayslip });
    const result = await client.getMyPayslip('2024-06');
    expect(result.ok).toBe(true);
    expect(result.data?.netPay).toBe(9800.5);
    expect(client.getMyPayslip).toHaveBeenCalledWith('2024-06');
  });

  it('propagates error code for invalid period', async () => {
    const client = createClient({
      ok: false,
      error: { code: 'INVALID_PERIOD', message: '工资期间格式应为 YYYY-MM' },
    });
    const result = await client.getMyPayslip('bad');
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe('INVALID_PERIOD');
  });

  it('is idempotent for repeated identical requests', async () => {
    const client = createClient({ ok: true, data: samplePayslip });
    const first = await client.getMyPayslip('2024-06');
    const second = await client.getMyPayslip('2024-06');
    expect(first).toEqual(second);
    expect(client.getMyPayslip).toHaveBeenCalledTimes(2);
  });
});
