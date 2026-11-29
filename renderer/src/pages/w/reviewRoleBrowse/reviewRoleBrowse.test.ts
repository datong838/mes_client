import { describe, it, expect, vi } from 'vitest';
import {
  loadReviewRoles,
  validateKeyword,
  ERROR_CODES,
  type ReviewRole,
  type ReviewRoleBrowseApi,
} from './reviewRoleBrowse.js';

const sampleRoles: ReviewRole[] = [
  {
    id: 'r1',
    name: '技术评审岗',
    code: 'TECH_REVIEW',
    description: '负责技术方案评审',
    reviewCount: 12,
    pendingCount: 3,
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'r2',
    name: '质量评审岗',
    code: 'QA_REVIEW',
    reviewCount: 5,
    pendingCount: 1,
    updatedAt: '2024-01-02T00:00:00Z',
  },
];

function makeApi(roles: ReviewRole[]): ReviewRoleBrowseApi {
  return {
    listReviewRoles: vi.fn(async () => roles),
  };
}

describe('validateKeyword', () => {
  it('正常路径：合法关键词返回 trim 后的值', () => {
    const result = validateKeyword('  技术  ');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toBe('技术');
    }
  });

  it('参数非法：超长关键词返回错误码', () => {
    const result = validateKeyword('x'.repeat(65));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe(ERROR_CODES.INVALID_KEYWORD);
    }
  });

  it('重复提交：相同关键词多次校验结果稳定', () => {
    const a = validateKeyword('QA');
    const b = validateKeyword('QA');
    expect(a).toEqual(b);
  });
});

describe('loadReviewRoles', () => {
  it('正常路径：返回岗位列表', async () => {
    const api = makeApi(sampleRoles);
    const result = await loadReviewRoles(api, '');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.roles).toHaveLength(2);
      expect(result.roles[0]?.code).toBe('TECH_REVIEW');
    }
    expect(api.listReviewRoles).toHaveBeenCalledTimes(1);
  });

  it('参数非法：超长关键词不调用接口并返回错误码', async () => {
    const api = makeApi(sampleRoles);
    const result = await loadReviewRoles(api, 'y'.repeat(100));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe(ERROR_CODES.INVALID_KEYWORD);
    }
    expect(api.listReviewRoles).not.toHaveBeenCalled();
  });

  it('重复提交：相同关键词多次请求结果一致（幂等）', async () => {
    const api = makeApi(sampleRoles);
    const first = await loadReviewRoles(api, '技术');
    const second = await loadReviewRoles(api, '技术');
    expect(first).toEqual(second);
    expect(api.listReviewRoles).toHaveBeenCalledTimes(2);
  });

  it('接口异常：返回 FETCH_FAILED 错误码', async () => {
    const api: ReviewRoleBrowseApi = {
      listReviewRoles: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    const result = await loadReviewRoles(api, '');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe(ERROR_CODES.FETCH_FAILED);
      expect(result.message).toBe('network down');
    }
  });
});
