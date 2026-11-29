import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  REVIEW_DECISION_PATH,
  REVIEW_LIST_PATH,
  ReviewPortalError,
  fetchReviewItems,
  submitDecision,
  validateDecision,
  validatePage,
  validatePageSize,
  type ReviewDecisionResponse,
  type ReviewItem,
  type ReviewListResponse,
  type TypedHttpClient,
} from './reviewPortal.js';

function makeItem(overrides: Partial<ReviewItem> = {}): ReviewItem {
  return {
    id: 'r-1',
    title: '示例审核单',
    status: 'pending',
    submittedBy: 'alice',
    submittedAt: '2024-01-01T00:00:00Z',
    summary: '待审内容',
    ...overrides,
  };
}

function makeClient(overrides: Partial<TypedHttpClient> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => ({ item: makeItem() })),
    ...overrides,
  } as unknown as TypedHttpClient;
}

describe('fetchReviewItems', () => {
  it('正常路径：通过 typed client 拉取真实 API 数据', async () => {
    const payload: ReviewListResponse = {
      items: [makeItem()],
      total: 1,
      page: 1,
      pageSize: 20,
    } as unknown as ReviewListResponse;
    const get = vi.fn(async () => payload);
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);

    const res = await fetchReviewItems(client, 1, 20);

    expect(res).toEqual(payload);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith(REVIEW_LIST_PATH, { page: 1, pageSize: 20 });
  });

  it('参数非法：page/pageSize 越界抛错误码', async () => {
    const client = makeClient();
    await expect(fetchReviewItems(client, 0, 20)).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_PAGE,
    });
    await expect(fetchReviewItems(client, 1, 0)).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_PAGE_SIZE,
    });
    await expect(fetchReviewItems(client, 1, 1000)).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_PAGE_SIZE,
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交/幂等：相同分页参数多次调用结果一致且不产生副作用', async () => {
    const payload: ReviewListResponse = { items: [makeItem()], total: 1, page: 1, pageSize: 20 } as unknown as ReviewListResponse;
    const get = vi.fn(async () => payload);
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);

    const first = await fetchReviewItems(client, 1, 20);
    const second = await fetchReviewItems(client, 1, 20);

    expect(first).toEqual(second);
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls[0]).toEqual(get.mock.calls[1]);
  });
});

describe('submitDecision', () => {
  it('正常路径：提交审批决定并返回更新后的条目', async () => {
    const updated = makeItem({ status: 'approved' });
    const post = vi.fn(async () => ({ item: updated }) as ReviewDecisionResponse);
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);

    const res = await submitDecision(client, { id: 'r-1', decision: 'approve', comment: 'ok' });

    expect(res.item.status).toBe('approved');
    expect(post).toHaveBeenCalledWith(REVIEW_DECISION_PATH, {
      id: 'r-1',
      decision: 'approve',
      comment: 'ok',
    });
  });

  it('参数非法：空 id 或非法 decision 抛错误码', async () => {
    const client = makeClient();
    await expect(
      submitDecision(client, { id: '', decision: 'approve' }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_ID });
    await expect(
      submitDecision(client, { id: 'r-1', decision: 'maybe' as unknown as 'approve' }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_DECISION });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：同一 id+decision 重复提交返回一致结果', async () => {
    const updated = makeItem({ status: 'rejected' });
    const post = vi.fn(async () => ({ item: updated }) as ReviewDecisionResponse);
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);

    const req = { id: 'r-1', decision: 'reject' as const };
    const first = await submitDecision(client, req);
    const second = await submitDecision(client, req);

    expect(first).toEqual(second);
    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[0]).toEqual(post.mock.calls[1]);
  });
});

describe('validators', () => {
  it('正常路径：合法参数不抛错', () => {
    expect(() => validatePage(1)).not.toThrow();
    expect(() => validatePageSize(20)).not.toThrow();
    expect(() => validateDecision({ id: 'r-1', decision: 'approve' })).not.toThrow();
  });

  it('参数非法：非整数/越界抛 ReviewPortalError', () => {
    expect(() => validatePage(1.5)).toThrow(ReviewPortalError);
    expect(() => validatePageSize(101)).toThrow(ReviewPortalError);
    expect(() => validateDecision({ id: '  ', decision: 'approve' })).toThrow(ReviewPortalError);
  });

  it('重复提交（幂等）：校验器对相同输入重复调用行为一致', () => {
    const run = () => validateDecision({ id: 'r-1', decision: 'reject', comment: 'x' });
    expect(run).not.toThrow();
    expect(run).not.toThrow();
  });
});
