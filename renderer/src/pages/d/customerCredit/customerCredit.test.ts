import { describe, it, expect, vi } from 'vitest';
import {
  validateReviewInput,
  checkBusinessRules,
  submitReview,
  createCreditRepo,
  ErrorCodes,
  type CustomerCreditRecord,
  type HttpClient,
  type ReviewInput,
} from './customerCredit.js';

function makeRecord(overrides: Partial<CustomerCreditRecord> = {}): CustomerCreditRecord {
  return {
    id: 'cr-1',
    customerId: 'c-1',
    customerName: '测试客户',
    applyAmount: 10000,
    approvedAmount: null,
    status: 'PENDING',
    remark: '',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeRecord()] })),
    post: vi.fn(async () => makeRecord({ status: 'APPROVED', approvedAmount: 8000 })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateReviewInput', () => {
  it('正常路径：合法输入返回 null', () => {
    const input: ReviewInput = { id: 'cr-1', decision: 'APPROVE', approvedAmount: 5000 };
    expect(validateReviewInput(input)).toBeNull();
  });

  it('参数非法：空 ID 返回 INVALID_ID', () => {
    const err = validateReviewInput({ id: '  ', decision: 'APPROVE', approvedAmount: 1 });
    expect(err?.code).toBe(ErrorCodes.INVALID_ID);
  });

  it('参数非法：批准额度非正数返回 INVALID_AMOUNT', () => {
    const err = validateReviewInput({ id: 'cr-1', decision: 'APPROVE', approvedAmount: 0 });
    expect(err?.code).toBe(ErrorCodes.INVALID_AMOUNT);
  });
});

describe('checkBusinessRules', () => {
  it('正常路径：待审核且额度不超申请额度通过', () => {
    const err = checkBusinessRules(makeRecord(), {
      id: 'cr-1',
      decision: 'APPROVE',
      approvedAmount: 9000,
    });
    expect(err).toBeNull();
  });

  it('参数非法：批准额度超过申请额度返回 AMOUNT_EXCEED', () => {
    const err = checkBusinessRules(makeRecord(), {
      id: 'cr-1',
      decision: 'APPROVE',
      approvedAmount: 20000,
    });
    expect(err?.code).toBe(ErrorCodes.AMOUNT_EXCEED);
  });

  it('重复提交：已审核记录返回 ALREADY_REVIEWED', () => {
    const err = checkBusinessRules(makeRecord({ status: 'APPROVED' }), {
      id: 'cr-1',
      decision: 'REJECT',
    });
    expect(err?.code).toBe(ErrorCodes.ALREADY_REVIEWED);
  });
});

describe('submitReview', () => {
  it('正常路径：调用 repo 并返回更新后的记录', async () => {
    const http = makeHttp();
    const repo = createCreditRepo(http);
    const result = await submitReview(repo, makeRecord(), {
      id: 'cr-1',
      decision: 'APPROVE',
      approvedAmount: 8000,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.status).toBe('APPROVED');
    }
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不调用 repo 直接返回错误', async () => {
    const http = makeHttp();
    const repo = createCreditRepo(http);
    const result = await submitReview(repo, makeRecord(), {
      id: '',
      decision: 'APPROVE',
      approvedAmount: 100,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(ErrorCodes.INVALID_ID);
    }
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：已审核记录被拦截，不发起请求', async () => {
    const http = makeHttp();
    const repo = createCreditRepo(http);
    const result = await submitReview(repo, makeRecord({ status: 'REJECTED' }), {
      id: 'cr-1',
      decision: 'APPROVE',
      approvedAmount: 100,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(ErrorCodes.ALREADY_REVIEWED);
    }
    expect(http.post).not.toHaveBeenCalled();
  });
});

describe('createCreditRepo', () => {
  it('正常路径：list 返回 items', async () => {
    const repo = createCreditRepo(makeHttp());
    const items = await repo.list();
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe('cr-1');
  });

  it('参数非法：items 非数组时返回空数组', async () => {
    const http = makeHttp({
      get: vi.fn(async () => ({ items: null })) as unknown as HttpClient['get'],
    });
    const repo = createCreditRepo(http);
    const items = await repo.list();
    expect(items).toEqual([]);
  });

  it('重复提交：review 透传输入并返回结果', async () => {
    const post = vi.fn(async () => makeRecord({ status: 'APPROVED', approvedAmount: 500 }));
    const repo = createCreditRepo(makeHttp({ post: post as unknown as HttpClient['post'] }));
    const out = await repo.review({ id: 'cr-1', decision: 'APPROVE', approvedAmount: 500 });
    expect(out.approvedAmount).toBe(500);
    expect(post).toHaveBeenCalledWith('/api/tnet/customer-credit/review', {
      id: 'cr-1',
      decision: 'APPROVE',
      approvedAmount: 500,
    });
  });
});
