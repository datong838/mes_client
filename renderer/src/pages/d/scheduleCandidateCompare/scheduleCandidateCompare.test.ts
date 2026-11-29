import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  fetchCandidateCompare,
  sortCandidates,
  validatePlanId,
  validateResponse,
  type CandidateCompareResponse,
  type CandidatePlan,
  type HttpClientLike,
} from './scheduleCandidateCompare.js';

function makeCandidate(overrides: Partial<CandidatePlan> = {}): CandidatePlan {
  return {
    candidateId: 'c1',
    planName: '方案A',
    score: 90,
    makespanMinutes: 480,
    tardinessMinutes: 10,
    utilizationRate: 0.85,
    changeoverCount: 3,
    recommended: false,
    ...overrides,
  };
}

function makeClient(payload: unknown): HttpClientLike {
  return {
    get: vi.fn(async () => payload),
  } as unknown as HttpClientLike;
}

describe('validatePlanId', () => {
  it('正常路径：返回 trim 后的 planId', () => {
    expect(validatePlanId('  plan-1  ')).toBe('plan-1');
  });

  it('参数非法：空字符串抛 E_INVALID_PLAN_ID', () => {
    expect(() => validatePlanId('   ')).toThrowError(ApiError);
    try {
      validatePlanId('');
    } catch (e) {
      expect((e as ApiError).code).toBe('E_INVALID_PLAN_ID');
    }
  });

  it('参数非法：非字符串抛 E_INVALID_PLAN_ID', () => {
    expect(() => validatePlanId(123)).toThrowError(ApiError);
  });
});

describe('validateResponse', () => {
  it('正常路径：合法响应被解析', () => {
    const res = validateResponse({ planId: 'p1', candidates: [makeCandidate()] });
    expect(res.planId).toBe('p1');
    expect(res.candidates).toHaveLength(1);
  });

  it('参数非法：缺少 candidates 抛 E_INVALID_RESPONSE', () => {
    try {
      validateResponse({ planId: 'p1' });
      throw new Error('should not reach');
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      expect((e as ApiError).code).toBe('E_INVALID_RESPONSE');
    }
  });

  it('参数非法：candidate 字段类型错误抛错', () => {
    expect(() =>
      validateResponse({ planId: 'p1', candidates: [{ ...makeCandidate(), score: 'x' }] }),
    ).toThrowError(ApiError);
  });
});

describe('fetchCandidateCompare', () => {
  it('正常路径：调用真 API 客户端并返回校验后的数据', async () => {
    const payload: CandidateCompareResponse = {
      planId: 'p1',
      candidates: [makeCandidate({ candidateId: 'c1' }), makeCandidate({ candidateId: 'c2' })],
    };
    const client = makeClient(payload);
    const res = await fetchCandidateCompare(client, 'p1');
    expect(res.candidates).toHaveLength(2);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/schedule/candidate-compare', { planId: 'p1' });
  });

  it('参数非法：planId 为空时不发起请求', async () => {
    const client = makeClient({ planId: 'p1', candidates: [] });
    await expect(fetchCandidateCompare(client, '')).rejects.toBeInstanceOf(ApiError);
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 planId 多次调用结果一致且请求参数相同', async () => {
    const payload: CandidateCompareResponse = { planId: 'p1', candidates: [makeCandidate()] };
    const client = makeClient(payload);
    const first = await fetchCandidateCompare(client, 'p1');
    const second = await fetchCandidateCompare(client, 'p1');
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
    expect(client.get).toHaveBeenNthCalledWith(1, '/api/tnet/schedule/candidate-compare', { planId: 'p1' });
    expect(client.get).toHaveBeenNthCalledWith(2, '/api/tnet/schedule/candidate-compare', { planId: 'p1' });
  });
});

describe('sortCandidates', () => {
  it('正常路径：推荐优先，其次评分降序', () => {
    const list = [
      makeCandidate({ candidateId: 'a', score: 70 }),
      makeCandidate({ candidateId: 'b', score: 95, recommended: true }),
      makeCandidate({ candidateId: 'c', score: 88 }),
    ];
    const sorted = sortCandidates(list);
    expect(sorted.map((c) => c.candidateId)).toEqual(['b', 'c', 'a']);
  });

  it('参数非法：空数组返回空数组', () => {
    expect(sortCandidates([])).toEqual([]);
  });

  it('重复提交（幂等）：重复排序结果稳定', () => {
    const list = [makeCandidate({ candidateId: 'a', score: 80 }), makeCandidate({ candidateId: 'b', score: 80 })];
    const once = sortCandidates(list);
    const twice = sortCandidates(once);
    expect(twice.map((c) => c.candidateId)).toEqual(once.map((c) => c.candidateId));
  });
});
