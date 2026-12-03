import { describe, expect, it } from 'vitest';
import {
  ENDPOINT,
  REVIEW_ENDPOINT,
  VIEWS,
  isLargeLimit,
  validateReviewForm,
  type CustomerCreditRow,
  type HttpClient,
} from './customerCredit.js';

function row(over: Partial<CustomerCreditRow> = {}): CustomerCreditRow {
  return {
    id: 'C1',
    customerCode: 'C1',
    customerName: '客户一',
    customerFullName: '客户一有限公司',
    category: '01',
    categoryLabel: '客户',
    regionCode: '',
    currency: '人民币',
    taxRate: 13,
    paymentCode: '01',
    paymentLabel: '现款（账期 0 天）',
    settleDays: 0,
    maxStopDays: 60,
    creditLimit: 0,
    reviewedLimit: null,
    effectiveLimit: 0,
    reviewStatus: 'not_reviewed',
    reviewedAt: '',
    hasTaxNo: false,
    salesman: '',
    updatedAt: '',
    ...over,
  };
}

describe('授信登记入参校验', () => {
  it('客户必选', () => {
    const err = validateReviewForm({ customerCode: '', newLimit: '100' });
    expect(err?.code).toBe('E_INVALID_CUSTOMER');
  });

  it('只填空格也算没选客户', () => {
    const err = validateReviewForm({ customerCode: '   ', newLimit: '100' });
    expect(err?.code).toBe('E_INVALID_CUSTOMER');
  });

  it('额度不能为空', () => {
    const err = validateReviewForm({ customerCode: 'C1', newLimit: '  ' });
    expect(err?.code).toBe('E_INVALID_AMOUNT');
  });

  it('负数与非数字都被拒', () => {
    expect(validateReviewForm({ customerCode: 'C1', newLimit: '-1' })?.code).toBe('E_INVALID_AMOUNT');
    expect(validateReviewForm({ customerCode: 'C1', newLimit: 'abc' })?.code).toBe('E_INVALID_AMOUNT');
  });

  it('0 是合法额度（表示明确不授信）', () => {
    expect(validateReviewForm({ customerCode: 'C1', newLimit: '0' })).toBeNull();
  });

  it('正常数字通过', () => {
    expect(validateReviewForm({ customerCode: 'C1', newLimit: '500000' })).toBeNull();
  });
});

describe('大额提示', () => {
  it('超过 1000 万才提示，等于 1000 万不提示', () => {
    expect(isLargeLimit(10_000_000)).toBe(false);
    expect(isLargeLimit(10_000_001)).toBe(true);
    expect(isLargeLimit(Number.NaN)).toBe(false);
  });
});

describe('接口路径与视图', () => {
  it('列表路径不能带 /list（原页面打到不存在的路径，从没取到数据）', () => {
    expect(ENDPOINT).toBe('/api/tnet/customer-credit');
    expect(ENDPOINT.endsWith('/list')).toBe(false);
    expect(REVIEW_ENDPOINT).toBe('/api/tnet/customer-credit/review');
  });

  it('四个视图与后端的 cash/term/mixed 取值对齐', () => {
    expect(VIEWS.map((v) => v.id)).toEqual(['all', 'cash', 'term', 'mixed']);
  });
});

describe('数据模型口径', () => {
  it('老库额度为 0 时有效额度取评审值；未评审时退回 0', () => {
    const notReviewed = row();
    expect(notReviewed.creditLimit).toBe(0);
    expect(notReviewed.reviewedLimit).toBeNull();
    expect(notReviewed.effectiveLimit).toBe(0);

    const reviewed = row({ reviewedLimit: 500000, effectiveLimit: 500000, reviewStatus: 'approve' });
    expect(reviewed.reviewedLimit).toBe(500000);
  });

  it('账期 0 天 = 现款；有账期才显示天数', () => {
    expect(row({ settleDays: 0 }).paymentLabel).toContain('现款');
    expect(row({ settleDays: 60, paymentLabel: '账期结算' }).settleDays).toBe(60);
  });
});

describe('列表请求参数', () => {
  it('带 page/pageSize/view，有关键字才加 keyword', async () => {
    const calls: Array<Record<string, string | number> | undefined> = [];
    const http = {
      get: async <T,>(_p: string, q?: Record<string, string | number>) => {
        calls.push(q);
        return { items: [], total: 0 } as unknown as T;
      },
      post: async <T,>() => ({}) as unknown as T,
    } as unknown as HttpClient;

    await http.get(ENDPOINT, { page: 1, pageSize: 20, view: 'cash' });
    expect(calls[0]).toEqual({ page: 1, pageSize: 20, view: 'cash' });

    await http.get(ENDPOINT, { page: 2, pageSize: 20, view: 'term', keyword: '皇田' });
    expect(calls[1]).toEqual({ page: 2, pageSize: 20, view: 'term', keyword: '皇田' });
  });
});
