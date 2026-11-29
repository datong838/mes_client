import { describe, expect, it, vi } from 'vitest';
import {
  createExpenseReviewService,
  ExpenseReviewValidationError,
  validateReviewInput,
  type ExpenseReviewApi,
  type ExpenseReviewItem,
} from './expenseReview.js';

function makeItem(overrides: Partial<ExpenseReviewItem> = {}): ExpenseReviewItem {
  return {
    id: 'EXP-001',
    applicant: '张三',
    department: '研发部',
    category: '差旅',
    amount: 1200.5,
    currency: 'CNY',
    submittedAt: '2024-05-01T08:00:00Z',
    status: 'pending',
    ...overrides,
  };
}

function makeApi(overrides: Partial<ExpenseReviewApi> = {}): ExpenseReviewApi {
  return {
    list: vi.fn(async () => [makeItem()]),
    approve: vi.fn(async (id: string) => makeItem({ id, status: 'approved' })),
    reject: vi.fn(async (id: string, reason: string) =>
      makeItem({ id, status: 'rejected', note: reason }),
    ),
    ...overrides,
  };
}

describe('validateReviewInput', () => {
  it('接受合法的通过操作', () => {
    expect(() => validateReviewInput('EXP-001', 'approve')).not.toThrow();
  });

  it('拒绝非法 ID', () => {
    expect(() => validateReviewInput('bad id!', 'approve')).toThrow(ExpenseReviewValidationError);
  });

  it('驳回时要求合法原因', () => {
    expect(() => validateReviewInput('EXP-001', 'reject', '')).toThrow(ExpenseReviewValidationError);
    expect(() => validateReviewInput('EXP-001', 'reject', '金额不符')).not.toThrow();
  });
});

describe('createExpenseReviewService', () => {
  it('正常加载列表', async () => {
    const api = makeApi();
    const service = createExpenseReviewService(api);
    const items = await service.load();
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe('EXP-001');
    expect(api.list).toHaveBeenCalledTimes(1);
  });

  it('参数非法时不调用 API', async () => {
    const api = makeApi();
    const service = createExpenseReviewService(api);
    await expect(service.submit('', 'approve')).rejects.toBeInstanceOf(ExpenseReviewValidationError);
    await expect(service.submit('EXP-001', 'reject', '')).rejects.toBeInstanceOf(
      ExpenseReviewValidationError,
    );
    expect(api.approve).not.toHaveBeenCalled();
    expect(api.reject).not.toHaveBeenCalled();
  });

  it('重复提交同一单据只触发一次 API（幂等）', async () => {
    let resolveApprove: ((v: ExpenseReviewItem) => void) | null = null;
    const approve = vi.fn(
      (id: string) =>
        new Promise<ExpenseReviewItem>((resolve) => {
          resolveApprove = (v) => resolve(v);
          void id;
        }),
    );
    const api = makeApi({ approve });
    const service = createExpenseReviewService(api);

    const p1 = service.submit('EXP-001', 'approve');
    const p2 = service.submit('EXP-001', 'approve');
    expect(approve).toHaveBeenCalledTimes(1);

    if (resolveApprove !== null) {
      (resolveApprove as (v: ExpenseReviewItem) => void)(makeItem({ status: 'approved' }));
    }
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.status).toBe('approved');
    expect(r2.status).toBe('approved');
    expect(approve).toHaveBeenCalledTimes(1);
  });

  it('驳回成功并携带原因', async () => {
    const api = makeApi();
    const service = createExpenseReviewService(api);
    const result = await service.submit('EXP-001', 'reject', '  金额不符  ');
    expect(result.status).toBe('rejected');
    expect(api.reject).toHaveBeenCalledWith('EXP-001', '金额不符');
  });
});
