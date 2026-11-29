import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  fetchScheduleCandidates,
  submitCandidateAction,
  actionKey,
  ScheduleReviewError,
  ScheduleReviewErrorCode,
  SCHEDULE_REVIEW_LIST_PATH,
  SCHEDULE_REVIEW_ACTION_PATH,
  type TypedHttpClient,
  type ScheduleReviewListResponse,
} from './scheduleReview.js';

function makeClient(overrides?: Partial<TypedHttpClient>): TypedHttpClient {
  return {
    get: vi.fn(async () => ({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
    })) as unknown as TypedHttpClient['get'],
    post: vi.fn(async () => ({ id: 'c1', status: 'accepted' })) as unknown as TypedHttpClient['post'],
    ...overrides,
  };
}

describe('validateQuery', () => {
  it('正常路径：缺省值填充', () => {
    const q = validateQuery({});
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
    expect(q.status).toBe('all');
    expect(q.keyword).toBe('');
  });

  it('参数非法：page/pageSize/status 越界', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(ScheduleReviewError);
    expect(() => validateQuery({ pageSize: 0 })).toThrowError(ScheduleReviewError);
    expect(() => validateQuery({ pageSize: 999 })).toThrowError(ScheduleReviewError);
    expect(() =>
      validateQuery({ status: 'bogus' as unknown as 'all' }),
    ).toThrowError(ScheduleReviewError);
    try {
      validateQuery({ page: -1 });
    } catch (e) {
      expect((e as ScheduleReviewError).code).toBe(ScheduleReviewErrorCode.INVALID_QUERY);
    }
  });

  it('重复提交：相同查询多次校验结果稳定（幂等）', () => {
    const a = validateQuery({ page: 2, pageSize: 10, status: 'pending', keyword: 'x' });
    const b = validateQuery({ page: 2, pageSize: 10, status: 'pending', keyword: 'x' });
    expect(a).toEqual(b);
  });
});

describe('fetchScheduleCandidates', () => {
  it('正常路径：调用真 API 路径并返回数据', async () => {
    const payload: ScheduleReviewListResponse = {
      items: [
        {
          id: 'c1',
          planName: '方案A',
          score: 0.92,
          status: 'pending',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const get = vi.fn(async () => payload);
    const client = makeClient({ get: get as unknown as TypedHttpClient['get'] });
    const res = await fetchScheduleCandidates(client, { page: 1, pageSize: 20 });
    expect(res.items).toHaveLength(1);
    expect(get).toHaveBeenCalledTimes(1);
    const [path, query] = get.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(path).toBe(SCHEDULE_REVIEW_LIST_PATH);
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(20);
  });

  it('参数非法：pageSize 超限直接抛错且不发起请求', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 }));
    const client = makeClient({ get: get as unknown as TypedHttpClient['get'] });
    await expect(fetchScheduleCandidates(client, { pageSize: 1000 })).rejects.toMatchObject({
      code: ScheduleReviewErrorCode.INVALID_QUERY,
    });
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询多次拉取结果一致（幂等）', async () => {
    const payload: ScheduleReviewListResponse = { items: [], total: 0, page: 1, pageSize: 20 };
    const get = vi.fn(async () => payload);
    const client = makeClient({ get: get as unknown as TypedHttpClient['get'] });
    const r1 = await fetchScheduleCandidates(client, { page: 1 });
    const r2 = await fetchScheduleCandidates(client, { page: 1 });
    expect(r1).toEqual(r2);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('submitCandidateAction', () => {
  it('正常路径：提交接受动作并返回新状态', async () => {
    const post = vi.fn(async () => ({ id: 'c1', status: 'accepted' as const }));
    const client = makeClient({ post: post as unknown as TypedHttpClient['post'] });
    const submitted = new Set<string>();
    const res = await submitCandidateAction(client, 'c1', 'accept', submitted);
    expect(res.status).toBe('accepted');
    expect(post).toHaveBeenCalledWith(SCHEDULE_REVIEW_ACTION_PATH, { id: 'c1', action: 'accept' });
    expect(submitted.has(actionKey('c1', 'accept'))).toBe(true);
  });

  it('参数非法：空 id 或非法 action', async () => {
    const client = makeClient();
    const submitted = new Set<string>();
    await expect(
      submitCandidateAction(client, '', 'accept', submitted),
    ).rejects.toMatchObject({ code: ScheduleReviewErrorCode.INVALID_ACTION });
    await expect(
      submitCandidateAction(client, 'c1', 'bogus' as unknown as 'accept', submitted),
    ).rejects.toMatchObject({ code: ScheduleReviewErrorCode.INVALID_ACTION });
  });

  it('重复提交：同一候选同一动作第二次被拒绝', async () => {
    const post = vi.fn(async () => ({ id: 'c1', status: 'accepted' as const }));
    const client = makeClient({ post: post as unknown as TypedHttpClient['post'] });
    const submitted = new Set<string>();
    await submitCandidateAction(client, 'c1', 'accept', submitted);
    await expect(
      submitCandidateAction(client, 'c1', 'accept', submitted),
    ).rejects.toMatchObject({ code: ScheduleReviewErrorCode.DUPLICATE_SUBMIT });
    expect(post).toHaveBeenCalledTimes(1);
  });
});
