import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  REVIEW_ERROR_CODES,
  createIdempotencyKey,
  createReviewWalkthroughService,
  validateSubmitReview,
  type HttpClient,
  type ReviewItem,
  type ReviewWalkthroughListResponse,
  type SubmitReviewRequest,
  type SubmitReviewResponse,
} from './reviewWalkthrough.js';

function makeItem(overrides: Partial<ReviewItem> = {}): ReviewItem {
  return {
    id: 'rv-1',
    title: '订单结算复核',
    owner: 'alice',
    status: 'pending',
    updatedAt: '2024-05-01T10:00:00Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeItem()], total: 1 })),
    post: vi.fn(async () => ({
      item: makeItem({ status: 'approved' }),
      idempotentReplay: false,
    })),
    ...overrides,
  } as unknown as HttpClient;
}

function makeRequest(
  overrides: Partial<SubmitReviewRequest> = {},
): SubmitReviewRequest {
  return {
    itemId: 'rv-1',
    decision: 'approved',
    comment: '复核通过',
    idempotencyKey: 'idem-key-0001',
    ...overrides,
  };
}

describe('validateSubmitReview', () => {
  it('正常路径：合法入参通过校验', () => {
    expect(validateSubmitReview(makeRequest())).toEqual({ ok: true });
  });

  it('参数非法：空 itemId / 非法 decision / 过短 comment / 过短幂等键', () => {
    expect(validateSubmitReview(makeRequest({ itemId: '  ' })).code).toBe(
      REVIEW_ERROR_CODES.INVALID_ITEM_ID,
    );
    expect(
      validateSubmitReview(
        makeRequest({ decision: 'maybe' as unknown as 'approved' }),
      ).code,
    ).toBe(REVIEW_ERROR_CODES.INVALID_DECISION);
    expect(validateSubmitReview(makeRequest({ comment: 'x' })).code).toBe(
      REVIEW_ERROR_CODES.INVALID_COMMENT,
    );
    expect(
      validateSubmitReview(makeRequest({ idempotencyKey: 'short' })).code,
    ).toBe(REVIEW_ERROR_CODES.INVALID_IDEMPOTENCY_KEY);
  });

  it('重复提交：同一幂等键第二次提交被拒绝', async () => {
    const http = makeHttp();
    const service = createReviewWalkthroughService(http);
    const req = makeRequest();

    const first = await service.submit(req);
    expect(first.item.status).toBe('approved');
    expect(http.post).toHaveBeenCalledTimes(1);

    await expect(service.submit(req)).rejects.toMatchObject({
      code: REVIEW_ERROR_CODES.DUPLICATE_SUBMIT,
    });
    expect(http.post).toHaveBeenCalledTimes(1);
  });
});

describe('createReviewWalkthroughService', () => {
  it('正常路径：list 返回真 API 数据', async () => {
    const http = makeHttp();
    const service = createReviewWalkthroughService(http);
    const res: ReviewWalkthroughListResponse = await service.list();
    expect(res.total).toBe(1);
    expect(res.items[0]?.id).toBe('rv-1');
    expect(http.get).toHaveBeenCalledWith('/tnet/page/review-walkthrough');
  });

  it('参数非法：submit 在调用 HTTP 前即抛错', async () => {
    const http = makeHttp();
    const service = createReviewWalkthroughService(http);
    await expect(
      service.submit(makeRequest({ comment: '' })),
    ).rejects.toBeInstanceOf(ApiError);
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：不同幂等键可分别提交', async () => {
    const http = makeHttp({
      post: vi.fn(async () => ({
        item: makeItem({ status: 'rejected' }),
        idempotentReplay: false,
      })),
    });
    const service = createReviewWalkthroughService(http);
    const a = await service.submit(makeRequest({ idempotencyKey: 'idem-key-aaaa' }));
    const b = await service.submit(
      makeRequest({ idempotencyKey: 'idem-key-bbbb', decision: 'rejected' }),
    );
    expect(a.item.status).toBe('rejected');
    expect(b.item.status).toBe('rejected');
    expect(http.post).toHaveBeenCalledTimes(2);
  });
});

describe('createIdempotencyKey', () => {
  it('正常路径：生成含 seed 且长度足够的键', () => {
    const key = createIdempotencyKey('rv-1');
    expect(key.startsWith('rv-1-')).toBe(true);
    expect(key.length).toBeGreaterThanOrEqual(8);
  });

  it('参数非法：空 seed 仍生成合法长度键（不抛错）', () => {
    const key = createIdempotencyKey('');
    expect(typeof key).toBe('string');
    expect(key.length).toBeGreaterThanOrEqual(8);
  });

  it('重复提交：两次生成不同键', () => {
    const a = createIdempotencyKey('rv-1');
    const b = createIdempotencyKey('rv-1');
    expect(a).not.toBe(b);
  });
});

describe('ApiError', () => {
  it('正常路径：携带 code 与 status', () => {
    const err = new ApiError({ code: 'X', message: 'boom', status: 500 });
    expect(err.code).toBe('X');
    expect(err.status).toBe(500);
    expect(err.message).toBe('boom');
  });

  it('参数非法：缺省 status 归零', () => {
    const err = new ApiError({ code: 'Y', message: 'bad' });
    expect(err.status).toBe(0);
  });

  it('重复提交：同一错误码可稳定比较', () => {
    const a = new ApiError({ code: REVIEW_ERROR_CODES.DUPLICATE_SUBMIT, message: 'dup' });
    const b = new ApiError({ code: REVIEW_ERROR_CODES.DUPLICATE_SUBMIT, message: 'dup' });
    expect(a.code).toBe(b.code);
  });
});

describe('SubmitReviewResponse 形状', () => {
  it('正常路径：service.submit 返回 item 与幂等标记', async () => {
    const http = makeHttp();
    const service = createReviewWalkthroughService(http);
    const res: SubmitReviewResponse = await service.submit(makeRequest());
    expect(res.idempotentReplay).toBe(false);
    expect(res.item.id).toBe('rv-1');
  });

  it('参数非法：decision 非法时抛 ApiError 且不调用 HTTP', async () => {
    const http = makeHttp();
    const service = createReviewWalkthroughService(http);
    await expect(
      service.submit(makeRequest({ decision: 'x' as unknown as 'approved' })),
    ).rejects.toMatchObject({ code: REVIEW_ERROR_CODES.INVALID_DECISION });
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：HTTP 层失败不写入幂等集合，可重试成功', async () => {
    let calls = 0;
    const http = makeHttp({
      post: vi.fn(async () => {
        calls += 1;
        if (calls === 1) {
          throw new ApiError({ code: 'NET', message: 'network down', status: 503 });
        }
        return { item: makeItem({ status: 'approved' }), idempotentReplay: false };
      }),
    });
    const service = createReviewWalkthroughService(http);
    const req = makeRequest({ idempotencyKey: 'idem-key-retry' });
    await expect(service.submit(req)).rejects.toBeInstanceOf(ApiError);
    const ok = await service.submit(req);
    expect(ok.item.status).toBe('approved');
    expect(http.post).toHaveBeenCalledTimes(2);
  });
});
