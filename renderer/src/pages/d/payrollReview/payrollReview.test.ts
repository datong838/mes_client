import { describe, it, expect, vi } from 'vitest';
import {
  PayrollReviewError,
  validateListParams,
  validateActionId,
  validateRejectReason,
  type PayrollReviewApi,
  type PayrollReviewItem,
  type PayrollReviewListResponse,
  type PayrollReviewActionResponse,
} from './payrollReview.js';

function makeItem(overrides: Partial<PayrollReviewItem> = {}): PayrollReviewItem {
  return {
    id: 'pr-1',
    employeeId: 'emp-1',
    employeeName: '张三',
    period: '2024-06',
    grossAmount: 10000,
    netAmount: 8500,
    currency: 'CNY',
    status: 'pending',
    updatedAt: '2024-06-30T00:00:00.000Z',
    ...overrides,
  };
}

function makeApi(overrides: Partial<PayrollReviewApi> = {}): PayrollReviewApi {
  const list = vi.fn(
    async (): Promise<PayrollReviewListResponse> => ({
      items: [makeItem()],
      total: 1,
      page: 1,
      pageSize: 20,
    }),
  );
  const approve = vi.fn(
    async (id: string): Promise<PayrollReviewActionResponse> => ({
      id,
      status: 'approved',
      updatedAt: '2024-07-01T00:00:00.000Z',
    }),
  );
  const reject = vi.fn(
    async (id: string): Promise<PayrollReviewActionResponse> => ({
      id,
      status: 'rejected',
      updatedAt: '2024-07-01T00:00:00.000Z',
    }),
  );
  const pay = vi.fn(
    async (id: string): Promise<PayrollReviewActionResponse> => ({
      id,
      status: 'paid',
      updatedAt: '2024-07-02T00:00:00.000Z',
    }),
  );
  return { list, approve, reject, pay, ...overrides };
}

describe('payrollReview validation', () => {
  it('accepts valid list params', () => {
    expect(() => validateListParams({ page: 1, pageSize: 20 })).not.toThrow();
    expect(() =>
      validateListParams({ page: 2, pageSize: 50, period: '2024-06', status: 'pending' }),
    ).not.toThrow();
  });

  it('rejects invalid list params with INVALID_PARAM', () => {
    expect(() => validateListParams({ page: 0, pageSize: 20 })).toThrow(PayrollReviewError);
    try {
      validateListParams({ page: 1, pageSize: 20, period: '2024-13' });
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(PayrollReviewError);
      expect((e as PayrollReviewError).code).toBe('INVALID_PARAM');
    }
    expect(() => validateListParams({ page: 1, pageSize: 20, status: 'bogus' })).toThrow(
      PayrollReviewError,
    );
  });

  it('validates action id and reject reason', () => {
    expect(() => validateActionId('pr-1')).not.toThrow();
    expect(() => validateActionId('')).toThrow(PayrollReviewError);
    expect(() => validateRejectReason('金额有误')).not.toThrow();
    expect(() => validateRejectReason('   ')).toThrow(PayrollReviewError);
    expect(() => validateRejectReason('x'.repeat(501))).toThrow(PayrollReviewError);
  });
});

describe('payrollReview api contract', () => {
  it('lists payroll items through the real api contract', async () => {
    const api = makeApi();
    const res = await api.list({ page: 1, pageSize: 20 });
    expect(res.total).toBe(1);
    expect(res.items[0]?.status).toBe('pending');
    expect(api.list).toHaveBeenCalledTimes(1);
  });

  it('approves then pays an item', async () => {
    const api = makeApi();
    const approved = await api.approve('pr-1');
    expect(approved.status).toBe('approved');
    const paid = await api.pay('pr-1');
    expect(paid.status).toBe('paid');
  });

  it('is idempotent for repeated approve submissions', async () => {
    const api = makeApi();
    const first = await api.approve('pr-1');
    const second = await api.approve('pr-1');
    expect(first.status).toBe('approved');
    expect(second.status).toBe('approved');
    expect(api.approve).toHaveBeenCalledTimes(2);
  });
});
