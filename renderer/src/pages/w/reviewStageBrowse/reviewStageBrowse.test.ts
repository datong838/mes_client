import { describe, expect, it, vi } from 'vitest';
import {
  BrowseRequestDeduper,
  PAGE_SIZE,
  REVIEW_STAGE_BROWSE_PATH,
  fetchReviewStageBrowse,
  validateBrowseQuery,
  type ApiClient,
  type ReviewStageBrowseResponse,
} from './reviewStageBrowse.js';

function makeResponse(overrides: Partial<ReviewStageBrowseResponse> = {}): ReviewStageBrowseResponse {
  return {
    stages: [
      { code: 'DRAFT', name: '草稿', count: 2 },
      { code: 'REVIEWING', name: '评审中', count: 1 },
    ],
    items: [
      { id: 'r1', title: '评审一', stageCode: 'DRAFT', owner: 'alice', updatedAt: '2024-01-01T00:00:00Z' },
      { id: 'r2', title: '评审二', stageCode: 'DRAFT', owner: 'bob', updatedAt: '2024-01-02T00:00:00Z' },
    ],
    total: 2,
    ...overrides,
  };
}

describe('validateBrowseQuery', () => {
  it('正常路径：合法阶段编码与页码通过校验', () => {
    const result = validateBrowseQuery({ stageCode: 'DRAFT', page: 1 });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual({ stageCode: 'DRAFT', page: 1, pageSize: PAGE_SIZE });
    }
  });

  it('参数非法：阶段编码不符合规则返回 INVALID_STAGE', () => {
    const result = validateBrowseQuery({ stageCode: 'draft-1', page: 1 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_STAGE');
    }
  });

  it('参数非法：页码为 0 或非整数返回 INVALID_PAGE', () => {
    const zero = validateBrowseQuery({ stageCode: 'DRAFT', page: 0 });
    expect(zero.ok).toBe(false);
    if (!zero.ok) {
      expect(zero.error.code).toBe('INVALID_PAGE');
    }
    const frac = validateBrowseQuery({ stageCode: 'DRAFT', page: 1.5 });
    expect(frac.ok).toBe(false);
    if (!frac.ok) {
      expect(frac.error.code).toBe('INVALID_PAGE');
    }
  });
});

describe('fetchReviewStageBrowse', () => {
  it('正常路径：调用真实 API 路径并透传查询参数', async () => {
    const response = makeResponse();
    const get = vi.fn().mockResolvedValue(response);
    const client: ApiClient = { get };

    const result = await fetchReviewStageBrowse(client, {
      stageCode: 'DRAFT',
      page: 2,
      pageSize: PAGE_SIZE,
    });

    expect(result).toEqual(response);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith(REVIEW_STAGE_BROWSE_PATH, {
      stageCode: 'DRAFT',
      page: 2,
      pageSize: PAGE_SIZE,
    });
  });

  it('参数非法：服务端返回结构非法时抛错', async () => {
    const get = vi.fn().mockResolvedValue({ stages: null, items: [] });
    const client: ApiClient = { get };

    await expect(
      fetchReviewStageBrowse(client, { stageCode: 'DRAFT', page: 1, pageSize: PAGE_SIZE }),
    ).rejects.toThrow('服务端返回结构非法');
  });

  it('重复提交：相同请求并发时只发起一次真实调用（幂等）', async () => {
    const response = makeResponse();
    let resolveFn: ((value: ReviewStageBrowseResponse) => void) | null = null;
    const get = vi.fn().mockImplementation(
      () =>
        new Promise<ReviewStageBrowseResponse>((resolve) => {
          resolveFn = resolve;
        }),
    );
    const client: ApiClient = { get };
    const deduper = new BrowseRequestDeduper();
    const query = { stageCode: 'DRAFT', page: 1, pageSize: PAGE_SIZE };

    const first = deduper.run('DRAFT#1', () => fetchReviewStageBrowse(client, query));
    const second = deduper.run('DRAFT#1', () => fetchReviewStageBrowse(client, query));

    expect(deduper.size).toBe(1);
    expect(get).toHaveBeenCalledTimes(1);

    if (resolveFn) {
      (resolveFn as (value: ReviewStageBrowseResponse) => void)(response);
    }

    const [a, b] = await Promise.all([first, second]);
    expect(a).toEqual(response);
    expect(b).toEqual(response);
    expect(get).toHaveBeenCalledTimes(1);
    expect(deduper.size).toBe(0);
  });
});
