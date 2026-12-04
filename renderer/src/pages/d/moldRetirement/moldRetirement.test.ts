import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  validateReEvaluate,
  fetchMoldRetirements,
  submitReEvaluation,
  MoldRetirementValidationError,
  MOLD_RETIREMENT_API_BASE,
  type MoldRetirementApiClient,
  type MoldRetirementListResponse,
  type ReEvaluateResult,
} from './moldRetirement.js';

function createMockClient(overrides?: Partial<MoldRetirementApiClient>): MoldRetirementApiClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => ({ moldId: 'm1', status: 'ACTIVE', evaluatedAt: '2024-01-01T00:00:00Z' })),
    ...overrides,
  } as unknown as MoldRetirementApiClient;
}

describe('validateQuery', () => {
  it('正常路径：合法查询参数通过校验并归一化', () => {
    const result = validateQuery({ keyword: '  M-001  ', status: 'RETIRED', page: 2, pageSize: 10 });
    expect(result).toEqual({ keyword: 'M-001', status: 'RETIRED', page: 2, pageSize: 10 });
  });

  it('参数非法：页码或每页条数非法抛错', () => {
    expect(() => validateQuery({ page: 0, pageSize: 10 })).toThrow(MoldRetirementValidationError);
    expect(() => validateQuery({ page: 1, pageSize: 0 })).toThrow(/每页条数/);
    expect(() => validateQuery({ page: 1, pageSize: 500 })).toThrow(/每页条数/);
  });

  it('参数非法：状态值非法抛错', () => {
    expect(() =>
      validateQuery({ status: 'UNKNOWN' as unknown as 'ALL', page: 1, pageSize: 10 }),
    ).toThrow(/非法的状态/);
  });
});

describe('validateReEvaluate', () => {
  it('正常路径：合法再评估参数通过校验', () => {
    const result = validateReEvaluate({ moldId: ' m1 ', score: 88, comment: ' ok ', requestId: 'req-1' });
    expect(result).toEqual({ moldId: 'm1', score: 88, comment: 'ok', requestId: 'req-1' });
  });

  it('参数非法：分数越界或缺少请求 ID 抛错', () => {
    expect(() => validateReEvaluate({ moldId: 'm1', score: 101, requestId: 'r' })).toThrow(/评估分数/);
    expect(() => validateReEvaluate({ moldId: 'm1', score: 50, requestId: '' })).toThrow(/幂等请求 ID/);
  });

  it('重复提交：相同 requestId 的载荷校验结果稳定（幂等键保留）', () => {
    const payload = { moldId: 'm1', score: 70, requestId: 'dup-1' };
    const first = validateReEvaluate(payload);
    const second = validateReEvaluate(payload);
    expect(first).toEqual(second);
    expect(first.requestId).toBe('dup-1');
  });
});

describe('fetchMoldRetirements', () => {
  it('正常路径：调用真实 API 路径并返回列表', async () => {
    const response: MoldRetirementListResponse = {
      items: [
        {
          id: 'm1',
          moldCode: 'M-001',
          moldName: '注塑模',
          status: 'PENDING_REVIEW',
          retiredAt: null,
          retireReason: null,
          lastEvaluatedAt: '2024-01-01',
          evaluationScore: 55,
          reEvaluationRequired: true,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    } as unknown as MoldRetirementListResponse;
    const get = vi.fn(async () => response);
    const client = createMockClient({ get } as unknown as Parameters<typeof createMockClient>[0]);
    const data = await fetchMoldRetirements(client, { page: 1, pageSize: 20, status: 'ALL' });
    expect(data.total).toBe(1);
    // 2026-12-04：后端真实路由无 /list 后缀（GET mold-retirement），断言随之修正。
    expect(get).toHaveBeenCalledWith(`${MOLD_RETIREMENT_API_BASE}`, {
      keyword: undefined,
      status: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：不发起请求直接抛错', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 }));
    const client = createMockClient({ get } as unknown as Parameters<typeof createMockClient>[0]);
    await expect(fetchMoldRetirements(client, { page: -1, pageSize: 20 })).rejects.toThrow(
      MoldRetirementValidationError,
    );
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询重复调用结果一致且请求参数相同', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 }));
    const client = createMockClient({ get } as unknown as Parameters<typeof createMockClient>[0]);
    const query = { keyword: 'M', status: 'RETIRED' as const, page: 1, pageSize: 20 };
    const a = await fetchMoldRetirements(client, query);
    const b = await fetchMoldRetirements(client, query);
    expect(a).toEqual(b);
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls[0]).toEqual(get.mock.calls[1]);
  });
});

describe('submitReEvaluation', () => {
  it('正常路径：提交再评估并返回结果', async () => {
    const result: ReEvaluateResult = { moldId: 'm1', status: 'ACTIVE', evaluatedAt: '2024-02-01T00:00:00Z' } as unknown as ReEvaluateResult;
    const post = vi.fn(async () => result);
    const client = createMockClient({ post } as unknown as Parameters<typeof createMockClient>[0]);
    const out = await submitReEvaluation(client, { moldId: 'm1', score: 90, requestId: 'req-9' });
    expect(out.status).toBe('ACTIVE');
    expect(post).toHaveBeenCalledWith(`${MOLD_RETIREMENT_API_BASE}/re-evaluate`, {
      moldId: 'm1',
      score: 90,
      comment: undefined,
      requestId: 'req-9',
    });
  });

  it('参数非法：分数非法不发起请求', async () => {
    const post = vi.fn(async () => ({ moldId: 'm1', status: 'ACTIVE', evaluatedAt: 'x' }));
    const client = createMockClient({ post } as unknown as Parameters<typeof createMockClient>[0]);
    await expect(
      submitReEvaluation(client, { moldId: 'm1', score: -5, requestId: 'r' }),
    ).rejects.toThrow(/评估分数/);
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交：相同 requestId 重复提交均携带同一幂等键', async () => {
    const post = vi.fn(async () => ({ moldId: 'm1', status: 'ACTIVE', evaluatedAt: 'x' }));
    const client = createMockClient({ post } as unknown as Parameters<typeof createMockClient>[0]);
    const payload = { moldId: 'm1', score: 60, requestId: 'idem-1' };
    await submitReEvaluation(client, payload);
    await submitReEvaluation(client, payload);
    expect(post).toHaveBeenCalledTimes(2);
    const firstBody = (post.mock.calls as unknown[][])[0][1] as { requestId: string };
    const secondBody = (post.mock.calls as unknown[][])[1][1] as { requestId: string };
    expect(firstBody.requestId).toBe('idem-1');
    expect(secondBody.requestId).toBe('idem-1');
  });
});
