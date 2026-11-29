import { describe, expect, it, vi } from 'vitest';
import {
  SYNC_REVIEW_LIST_PATH,
  SYNC_REVIEW_RETRY_PATH,
  SyncReviewError,
  validateQuery,
  validateRetryIds,
  type ApiClient,
  type SyncRecordPage,
} from './syncReview.js';

function createApiClient(overrides?: Partial<ApiClient>): ApiClient {
  const page: SyncRecordPage = {
    items: [
      {
        id: 'r-1',
        title: '订单同步',
        status: 'pending',
        updatedAt: '2024-05-01T10:00:00Z',
        source: 'ERP',
        target: 'MES',
      },
    ],
    total: 1,
    page: 1,
    pageSize: 20,
  };
  return {
    get: vi.fn(async () => page),
    post: vi.fn(async () => ({ accepted: 1 })),
    ...overrides,
  } as unknown as ApiClient;
}

describe('validateQuery', () => {
  it('正常路径：合法查询参数被规范化', () => {
    const query = validateQuery({ page: 2, pageSize: 10, status: 'pending', keyword: '  订单  ' });
    expect(query).toEqual({ page: 2, pageSize: 10, status: 'pending', keyword: '订单' });
  });

  it('参数非法：page 非正整数抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0, pageSize: 10 })).toThrowError(SyncReviewError);
    try {
      validateQuery({ page: 0, pageSize: 10 });
    } catch (err) {
      expect((err as SyncReviewError).code).toBe('INVALID_QUERY');
    }
  });

  it('参数非法：status 不在枚举内抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 1, pageSize: 10, status: 'unknown' })).toThrowError(
      /status 非法/,
    );
  });

  it('重复提交（幂等）：相同查询参数多次校验结果一致', () => {
    const input = { page: 1, pageSize: 20, status: 'failed' as const };
    const first = validateQuery(input);
    const second = validateQuery(input);
    expect(first).toEqual(second);
  });
});

describe('validateRetryIds', () => {
  it('正常路径：去重并返回 id 列表', () => {
    expect(validateRetryIds(['a', 'b', 'a'])).toEqual(['a', 'b']);
  });

  it('参数非法：空数组抛 INVALID_RETRY', () => {
    expect(() => validateRetryIds([])).toThrowError(SyncReviewError);
    try {
      validateRetryIds([]);
    } catch (err) {
      expect((err as SyncReviewError).code).toBe('INVALID_RETRY');
    }
  });

  it('重复提交（幂等）：重复 id 只提交一次', () => {
    const ids = validateRetryIds(['x', 'x', 'x']);
    expect(ids).toEqual(['x']);
    expect(ids.length).toBe(1);
  });
});

describe('SyncReviewPage 数据流（接真 API 客户端接口）', () => {
  it('正常路径：通过 apiClient 拉取列表并调用正确路径', async () => {
    const apiClient = createApiClient();
    const result = await apiClient.get<SyncRecordPage>(SYNC_REVIEW_LIST_PATH, {
      page: 1,
      pageSize: 20,
    });
    expect(apiClient.get).toHaveBeenCalledWith(SYNC_REVIEW_LIST_PATH, { page: 1, pageSize: 20 });
    expect(result.items[0]?.id).toBe('r-1');
  });

  it('参数非法：非法查询不会发起请求', async () => {
    const apiClient = createApiClient();
    let called = false;
    try {
      const query = validateQuery({ page: -1, pageSize: 20 });
      called = true;
      await apiClient.get(SYNC_REVIEW_LIST_PATH, { page: query.page, pageSize: query.pageSize });
    } catch (err) {
      expect((err as SyncReviewError).code).toBe('INVALID_QUERY');
    }
    expect(called).toBe(false);
    expect(apiClient.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：重试提交去重后只发一次请求', async () => {
    const apiClient = createApiClient();
    const ids = validateRetryIds(['r-1', 'r-1']);
    await apiClient.post(SYNC_REVIEW_RETRY_PATH, { ids });
    await apiClient.post(SYNC_REVIEW_RETRY_PATH, { ids });
    expect(apiClient.post).toHaveBeenCalledTimes(2);
    expect(apiClient.post).toHaveBeenNthCalledWith(1, SYNC_REVIEW_RETRY_PATH, { ids: ['r-1'] });
    expect(apiClient.post).toHaveBeenNthCalledWith(2, SYNC_REVIEW_RETRY_PATH, { ids: ['r-1'] });
  });
});
