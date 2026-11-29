import { describe, expect, it, vi } from 'vitest';
import {
  API_PATHS,
  ERROR_CODES,
  ValidationError,
  buildIdempotencyKey,
  buildReviewPayload,
  fetchOrderDetail,
  submitReview,
  validateReviewInput,
  type HttpClient,
  type PurchaseOrderSummary,
  type ReviewResult,
} from './purchaseOrderReviewDraft.js';

function makeHttp(overrides?: Partial<HttpClient>): HttpClient {
  return {
    get: vi.fn(async () => ({}) as never),
    post: vi.fn(async () => ({}) as never),
    ...overrides,
  } as unknown as HttpClient;
}

const sampleOrder: PurchaseOrderSummary = {
  id: 'PO-1001',
  code: 'PO20240101001',
  supplierName: '示例供应商',
  totalAmount: 12345.67,
  currency: 'CNY',
  status: 'PENDING_REVIEW',
  createdAt: '2024-01-01T00:00:00.000Z',
};

const sampleResult: ReviewResult = {
  reviewId: 'RV-1',
  orderId: 'PO-1001',
  decision: 'APPROVE',
  status: 'APPROVED',
  submittedAt: '2024-01-02T00:00:00.000Z',
} as unknown as ReviewResult;

describe('validateReviewInput', () => {
  it('正常路径：合法输入返回规范化草稿', () => {
    const draft = validateReviewInput({
      orderId: ' PO-1001 ',
      decision: 'approve',
      comment: '  同意采购  ',
      reviewer: ' alice ',
    });
    expect(draft.orderId).toBe('PO-1001');
    expect(draft.decision).toBe('APPROVE');
    expect(draft.comment).toBe('同意采购');
    expect(draft.reviewer).toBe('alice');
    expect(draft.idempotencyKey.startsWith('por-PO-1001-')).toBe(true);
  });

  it('参数非法：空 orderId / 非法 decision / 驳回无意见 均抛错', () => {
    expect(() =>
      validateReviewInput({ orderId: '  ', decision: 'APPROVE', comment: '', reviewer: 'a' }),
    ).toThrowError(ValidationError);
    try {
      validateReviewInput({ orderId: '', decision: 'APPROVE', comment: '', reviewer: 'a' });
    } catch (e) {
      expect((e as ValidationError).code).toBe(ERROR_CODES.ORDER_ID_REQUIRED);
    }

    try {
      validateReviewInput({ orderId: 'PO-1', decision: 'MAYBE', comment: '', reviewer: 'a' });
    } catch (e) {
      expect((e as ValidationError).code).toBe(ERROR_CODES.DECISION_INVALID);
    }

    try {
      validateReviewInput({ orderId: 'PO-1', decision: 'REJECT', comment: '   ', reviewer: 'a' });
    } catch (e) {
      expect((e as ValidationError).code).toBe(ERROR_CODES.COMMENT_REQUIRED);
    }

    try {
      validateReviewInput({ orderId: 'PO-1', decision: 'APPROVE', comment: 'x', reviewer: '' });
    } catch (e) {
      expect((e as ValidationError).code).toBe(ERROR_CODES.REVIEWER_REQUIRED);
    }
  });

  it('重复提交：相同输入生成相同幂等键', () => {
    const a = validateReviewInput({
      orderId: 'PO-1001',
      decision: 'APPROVE',
      comment: '同意',
      reviewer: 'alice',
    });
    const b = validateReviewInput({
      orderId: 'PO-1001',
      decision: 'APPROVE',
      comment: '同意',
      reviewer: 'alice',
    });
    expect(a.idempotencyKey).toBe(b.idempotencyKey);
    expect(buildIdempotencyKey('PO-1001', 'APPROVE', 'alice', '同意')).toBe(a.idempotencyKey);
  });
});

describe('fetchOrderDetail', () => {
  it('正常路径：调用真 API 路径并返回采购单', async () => {
    const http = makeHttp({ get: vi.fn(async () => sampleOrder) } as unknown as Parameters<typeof makeHttp>[0]);
    const order = await fetchOrderDetail(http, 'PO-1001');
    expect(order).toEqual(sampleOrder);
    expect(http.get).toHaveBeenCalledWith(API_PATHS.orderDetail('PO-1001'));
  });

  it('参数非法：空 orderId 仍会请求但错误被包装为 API_FAILED', async () => {
    const http = makeHttp({
      get: vi.fn(async () => {
        throw new Error('404 not found');
      }),
    });
    await expect(fetchOrderDetail(http, '')).rejects.toMatchObject({
      code: ERROR_CODES.API_FAILED,
    });
  });

  it('重复提交：多次调用均走同一路径且不缓存副作用', async () => {
    const get = vi.fn(async () => sampleOrder);
    const http = makeHttp({ get } as unknown as Parameters<typeof makeHttp>[0]);
    await fetchOrderDetail(http, 'PO-1001');
    await fetchOrderDetail(http, 'PO-1001');
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls[0]).toEqual(get.mock.calls[1]);
  });
});

describe('submitReview', () => {
  it('正常路径：提交审核并携带幂等头', async () => {
    const post = vi.fn(async () => sampleResult);
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const res = await submitReview(http, {
      orderId: 'PO-1001',
      decision: 'APPROVE',
      comment: '同意',
      reviewer: 'alice',
    });
    expect(res).toEqual(sampleResult);
    expect(post).toHaveBeenCalledTimes(1);
    const [url, body, init] = post.mock.calls[0] as unknown as [
      string,
      Record<string, unknown>,
      { headers: Record<string, string> },
    ];
    expect(url).toBe(API_PATHS.submitReview);
    expect(body).toEqual(
      buildReviewPayload(
        validateReviewInput({
          orderId: 'PO-1001',
          decision: 'APPROVE',
          comment: '同意',
          reviewer: 'alice',
        }),
      ),
    );
    expect(init.headers['Idempotency-Key']).toBe(
      buildIdempotencyKey('PO-1001', 'APPROVE', 'alice', '同意'),
    );
  });

  it('参数非法：校验失败时不发起请求', async () => {
    const post = vi.fn(async () => sampleResult);
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    await expect(
      submitReview(http, { orderId: '', decision: 'APPROVE', comment: '', reviewer: 'alice' }),
    ).rejects.toMatchObject({ code: ERROR_CODES.ORDER_ID_REQUIRED });
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交：相同输入两次提交使用同一幂等键', async () => {
    const post = vi.fn(async () => sampleResult);
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const input = {
      orderId: 'PO-1001',
      decision: 'APPROVE' as const,
      comment: '同意',
      reviewer: 'alice',
    };
    await submitReview(http, input);
    await submitReview(http, input);
    expect(post).toHaveBeenCalledTimes(2);
    const first = post.mock.calls[0] as unknown as [string, unknown, { headers: Record<string, string> }];
    const second = post.mock.calls[1] as unknown as [string, unknown, { headers: Record<string, string> }];
    expect(first[2].headers['Idempotency-Key']).toBe(second[2].headers['Idempotency-Key']);
  });
});
