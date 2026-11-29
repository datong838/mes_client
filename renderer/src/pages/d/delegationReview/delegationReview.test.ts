import { describe, expect, it, vi } from 'vitest';
import {
  DelegationReviewError,
  fetchDelegationReviewPage,
  validateQuery,
  type DelegationReviewApi,
  type DelegationReviewPage,
} from './delegationReview.js';

function makePage(): DelegationReviewPage {
  return {
    items: [
      {
        id: 'dg-1',
        delegatorId: 'u-1',
        delegatorName: '张三',
        delegateId: 'u-2',
        delegateName: '李四',
        module: 'TNET',
        scope: '审批',
        startAt: '2024-01-01T00:00:00Z',
        endAt: '2024-12-31T23:59:59Z',
        status: 'active',
        remark: '常规委托',
      },
    ],
    total: 1,
    page: 1,
    pageSize: 20,
  };
}

describe('validateQuery', () => {
  it('正常路径：合法查询参数被规范化', () => {
    const result = validateQuery({ keyword: '  张三  ', status: 'active', page: 2, pageSize: 10 });
    expect(result).toEqual({ keyword: '张三', status: 'active', page: 2, pageSize: 10 });
  });

  it('参数非法：页码与状态非法时抛出 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(DelegationReviewError);
    try {
      validateQuery({ page: 0 });
    } catch (err) {
      expect((err as DelegationReviewError).code).toBe('INVALID_QUERY');
    }
    expect(() => validateQuery({ status: 'unknown' as never })).toThrowError(DelegationReviewError);
    expect(() => validateQuery({ pageSize: 1000 })).toThrowError(DelegationReviewError);
  });

  it('重复提交：相同参数多次校验结果一致（幂等）', () => {
    const input = { keyword: '李四', status: 'pending' as const, page: 1, pageSize: 20 };
    const a = validateQuery(input);
    const b = validateQuery(input);
    expect(a).toEqual(b);
  });
});

describe('fetchDelegationReviewPage', () => {
  it('正常路径：调用真实 API 并返回分页数据', async () => {
    const page = makePage();
    const api: DelegationReviewApi = { page: vi.fn().mockResolvedValue(page) };
    const result = await fetchDelegationReviewPage(api, { keyword: '张三', status: 'all', page: 1, pageSize: 20 });
    expect(result).toEqual(page);
    expect(api.page).toHaveBeenCalledTimes(1);
    expect(api.page).toHaveBeenCalledWith({ keyword: '张三', status: 'all', page: 1, pageSize: 20 });
  });

  it('参数非法：非法查询不会触达 API', async () => {
    const api: DelegationReviewApi = { page: vi.fn() };
    await expect(fetchDelegationReviewPage(api, { page: -1 })).rejects.toMatchObject({
      code: 'INVALID_QUERY',
    });
    expect(api.page).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询多次调用结果一致（幂等）', async () => {
    const page = makePage();
    const api: DelegationReviewApi = { page: vi.fn().mockResolvedValue(page) };
    const query = { keyword: '张三', status: 'active' as const, page: 1, pageSize: 20 };
    const first = await fetchDelegationReviewPage(api, query);
    const second = await fetchDelegationReviewPage(api, query);
    expect(first).toEqual(second);
    expect(api.page).toHaveBeenCalledTimes(2);
  });

  it('接口异常：包装为 NETWORK_ERROR', async () => {
    const api: DelegationReviewApi = { page: vi.fn().mockRejectedValue(new Error('boom')) };
    await expect(fetchDelegationReviewPage(api, {})).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });
});
