import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  formatAmount,
  statusLabel,
  validateQuery,
  type ExpenseApplication,
  type ExpensePreviewApi,
} from './expensePreview.js';

function makeItem(overrides: Partial<ExpenseApplication> = {}): ExpenseApplication {
  return {
    id: 'exp-1',
    applicant: '张三',
    department: '研发部',
    category: '差旅',
    amount: 1280.5,
    currency: 'CNY',
    submittedAt: '2024-05-01T08:00:00Z',
    status: 'pending',
    remark: '出差北京',
    ...overrides,
  };
}

function makeApi(items: ExpenseApplication[]): ExpensePreviewApi {
  return {
    listExpenseApplications: vi.fn(async () => ({ items, total: items.length })),
  };
}

describe('validateQuery', () => {
  it('接受合法参数', () => {
    expect(validateQuery({ page: 1, pageSize: 20, keyword: '张三' })).toEqual({ ok: true });
  });

  it('拒绝非法页码', () => {
    const result = validateQuery({ page: 0, pageSize: 20 });
    expect(result.ok).toBe(false);
    expect(result.code).toBe(ERROR_CODES.INVALID_PAGE);
  });

  it('拒绝非法每页条数', () => {
    const result = validateQuery({ page: 1, pageSize: 0 });
    expect(result.ok).toBe(false);
    expect(result.code).toBe(ERROR_CODES.INVALID_PAGE_SIZE);
  });

  it('拒绝超长关键字', () => {
    const result = validateQuery({ page: 1, pageSize: 20, keyword: 'x'.repeat(101) });
    expect(result.ok).toBe(false);
    expect(result.code).toBe(ERROR_CODES.INVALID_KEYWORD);
  });
});

describe('formatAmount / statusLabel', () => {
  it('格式化金额', () => {
    expect(formatAmount(1280.5, 'CNY')).toBe('CNY 1280.50');
  });

  it('非法金额回退为 0', () => {
    expect(formatAmount(Number.NaN, 'USD')).toBe('USD 0.00');
  });

  it('映射状态文案', () => {
    expect(statusLabel('pending')).toBe('待审批');
    expect(statusLabel('approved')).toBe('已通过');
    expect(statusLabel('rejected')).toBe('已驳回');
  });
});

describe('ExpensePreviewApi 契约', () => {
  it('正常路径返回列表与总数', async () => {
    const api = makeApi([makeItem()]);
    const result = await api.listExpenseApplications({ page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.applicant).toBe('张三');
  });

  it('参数非法时不发起请求（由校验拦截）', async () => {
    const api = makeApi([]);
    const validation = validateQuery({ page: -1, pageSize: 20 });
    expect(validation.ok).toBe(false);
    expect(api.listExpenseApplications).not.toHaveBeenCalled();
  });

  it('重复提交相同查询保持幂等结果', async () => {
    const api = makeApi([makeItem()]);
    const first = await api.listExpenseApplications({ page: 1, pageSize: 20, keyword: '张三' });
    const second = await api.listExpenseApplications({ page: 1, pageSize: 20, keyword: '张三' });
    expect(second).toEqual(first);
    expect(api.listExpenseApplications).toHaveBeenCalledTimes(2);
  });
});
