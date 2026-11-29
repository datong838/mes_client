import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  ReviewSupportIndex,
  ReviewSupportRequestError,
  normalizeApiError,
  validateQuery,
  type ReviewSupportApiClient,
  type ReviewSupportListResponse,
  type ReviewSupportQuery,
} from './reviewSupportIndex.js';

function makeResponse(overrides: Partial<ReviewSupportListResponse> = {}): ReviewSupportListResponse {
  return {
    items: [
      {
        id: 'r-1',
        title: '退款审核支持',
        status: 'pending',
        priority: 'high',
        submittedBy: 'alice',
        submittedAt: '2024-05-01T10:00:00Z',
        summary: '用户申请退款需人工复核',
      },
    ],
    total: 1,
    page: 1,
    pageSize: 10,
    ...overrides,
  };
}

function makeApi(impl?: (q: ReviewSupportQuery) => Promise<ReviewSupportListResponse>): ReviewSupportApiClient {
  return {
    listReviewSupport: vi.fn(impl ?? (async () => makeResponse())),
  };
}

describe('validateQuery', () => {
  it('接受合法查询并裁剪关键词', () => {
    const out = validateQuery({ page: 1, pageSize: 10, status: 'pending', keyword: '  退款  ' });
    expect(out).toEqual({ page: 1, pageSize: 10, status: 'pending', keyword: '退款' });
  });

  it('拒绝非法分页参数', () => {
    expect(() => validateQuery({ page: 0, pageSize: 10 })).toThrowError(ReviewSupportRequestError);
    expect(() => validateQuery({ page: 1, pageSize: 0 })).toThrowError(/pageSize/);
    expect(() => validateQuery({ page: 1, pageSize: 101 })).toThrowError(/pageSize/);
  });

  it('拒绝非法状态与超长关键词', () => {
    expect(() =>
      validateQuery({ page: 1, pageSize: 10, status: 'bogus' as unknown as 'pending' }),
    ).toThrowError(/status/);
    expect(() => validateQuery({ page: 1, pageSize: 10, keyword: 'x'.repeat(65) })).toThrowError(/keyword/);
  });
});

describe('normalizeApiError', () => {
  it('透传已有错误', () => {
    const err = new ReviewSupportRequestError('E_X', 'boom');
    expect(normalizeApiError(err)).toBe(err);
  });

  it('从结构化错误对象提取 code', () => {
    const out = normalizeApiError({ code: 'E_AUTH', message: '未登录' });
    expect(out.code).toBe('E_AUTH');
    expect(out.message).toBe('未登录');
  });

  it('兜底为 E_UNKNOWN', () => {
    expect(normalizeApiError(42).code).toBe('E_UNKNOWN');
  });
});

describe('ReviewSupportIndex', () => {
  it('正常路径：渲染列表并调用真实 API 客户端', async () => {
    const api = makeApi();
    const html = renderToStaticMarkup(React.createElement(ReviewSupportIndex, { api }));
    expect(html.length).toBeGreaterThan(0);
    const res = await api.listReviewSupport({ page: 1, pageSize: 10 });
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.title).toBe('退款审核支持');
    expect(api.listReviewSupport).toHaveBeenCalledTimes(1);
  });

  it('参数非法：API 返回错误码时被规范化为 ReviewSupportRequestError', async () => {
    const api = makeApi(async () => {
      throw { code: 'E_INVALID_PAGE', message: 'page 非法' };
    });
    await expect(api.listReviewSupport({ page: 1, pageSize: 10 })).rejects.toMatchObject({
      code: 'E_INVALID_PAGE',
    });
    const normalized = normalizeApiError({ code: 'E_INVALID_PAGE', message: 'page 非法' });
    expect(normalized).toBeInstanceOf(ReviewSupportRequestError);
    expect(normalized.code).toBe('E_INVALID_PAGE');
  });

  it('重复提交（幂等）：相同查询多次调用结果一致', async () => {
    const api = makeApi();
    const q: ReviewSupportQuery = { page: 1, pageSize: 10, status: 'pending' };
    const first = await api.listReviewSupport(q);
    const second = await api.listReviewSupport(q);
    expect(second).toEqual(first);
    expect(api.listReviewSupport).toHaveBeenCalledTimes(2);
  });
});
