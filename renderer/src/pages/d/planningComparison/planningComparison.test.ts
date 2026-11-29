import { describe, expect, it, vi } from 'vitest';
import {
  fetchPlanningComparison,
  findBestPlanId,
  METRIC_ROWS,
  PlanningComparisonError,
  PlanningComparisonErrorCode,
  validateComparisonInput,
  type HttpClient,
  type PlanningComparisonResponse,
  type SchedulePlan,
} from './planningComparison.js';

function makePlan(overrides: Partial<SchedulePlan> & { id: string }): SchedulePlan {
  return {
    name: `方案-${overrides.id}`,
    version: '1.0.0',
    createdAt: '2024-01-01T00:00:00.000Z',
    status: 'published',
    metrics: {
      makespanMinutes: 100,
      totalSetupMinutes: 20,
      totalLateMinutes: 5,
      utilizationPercent: 80,
      orderCount: 10,
    },
    ...overrides,
  };
}

function makeResponse(plans: SchedulePlan[]): PlanningComparisonResponse {
  return { plans, generatedAt: '2024-01-02T00:00:00.000Z' };
}

function makeClient(result: PlanningComparisonResponse): HttpClient {
  return {
    get: vi.fn(async () => ({ ok: true as const, data: result })),
  } as unknown as HttpClient;
}

describe('validateComparisonInput', () => {
  it('正常路径：合法 planIds 通过校验并去重', () => {
    const out = validateComparisonInput({ planIds: ['p1', 'p2'] });
    expect(out.planIds).toEqual(['p1', 'p2']);
  });

  it('参数非法：空数组抛 EMPTY_SELECTION', () => {
    expect(() => validateComparisonInput({ planIds: [] })).toThrowError(PlanningComparisonError);
    try {
      validateComparisonInput({ planIds: [] });
    } catch (err) {
      expect((err as PlanningComparisonError).code).toBe(
        PlanningComparisonErrorCode.EMPTY_SELECTION,
      );
    }
  });

  it('参数非法：非字符串 ID 抛 INVALID_PLAN_IDS', () => {
    expect(() =>
      validateComparisonInput({ planIds: ['p1', ''] }),
    ).toThrowError(PlanningComparisonError);
  });

  it('重复提交：重复 planIds 抛 DUPLICATE_PLAN', () => {
    try {
      validateComparisonInput({ planIds: ['p1', 'p1'] });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(PlanningComparisonError);
      expect((err as PlanningComparisonError).code).toBe(
        PlanningComparisonErrorCode.DUPLICATE_PLAN,
      );
    }
  });
});

describe('fetchPlanningComparison', () => {
  it('正常路径：调用真 API 客户端并返回数据', async () => {
    const response = makeResponse([makePlan({ id: 'p1' }), makePlan({ id: 'p2' })]);
    const client = makeClient(response);
    const data = await fetchPlanningComparison(client, { planIds: ['p1', 'p2'] });
    expect(data.plans).toHaveLength(2);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/planning/comparison', {
      planIds: 'p1,p2',
    });
  });

  it('参数非法：空选择不发起请求', async () => {
    const client = makeClient(makeResponse([]));
    await expect(fetchPlanningComparison(client, { planIds: [] })).rejects.toBeInstanceOf(
      PlanningComparisonError,
    );
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：重复 planIds 被拒绝且不发起请求', async () => {
    const client = makeClient(makeResponse([]));
    await expect(
      fetchPlanningComparison(client, { planIds: ['p1', 'p1'] }),
    ).rejects.toMatchObject({ code: PlanningComparisonErrorCode.DUPLICATE_PLAN });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('API 返回错误时抛 FETCH_FAILED', async () => {
    const client: HttpClient = {
      get: vi.fn(async () => ({
        ok: false as const,
        error: { code: 'E500', message: '服务端错误' },
      })),
    };
    await expect(fetchPlanningComparison(client, { planIds: ['p1'] })).rejects.toMatchObject({
      code: PlanningComparisonErrorCode.FETCH_FAILED,
    });
  });
});

describe('findBestPlanId', () => {
  it('正常路径：lowerIsBetter 指标选出最小值方案', () => {
    const plans = [
      makePlan({ id: 'a', metrics: { ...makePlan({ id: 'a' }).metrics, makespanMinutes: 120 } }),
      makePlan({ id: 'b', metrics: { ...makePlan({ id: 'b' }).metrics, makespanMinutes: 90 } }),
    ];
    const row = METRIC_ROWS.find((r) => r.key === 'makespanMinutes');
    expect(row).toBeDefined();
    expect(findBestPlanId(plans, row!)).toBe('b');
  });

  it('参数非法：空方案列表返回 null', () => {
    const row = METRIC_ROWS[0];
    expect(findBestPlanId([], row)).toBeNull();
  });

  it('重复提交：相同指标值返回首个方案（幂等）', () => {
    const plans = [makePlan({ id: 'x' }), makePlan({ id: 'y' })];
    const row = METRIC_ROWS.find((r) => r.key === 'orderCount');
    expect(findBestPlanId(plans, row!)).toBe('x');
    expect(findBestPlanId(plans, row!)).toBe('x');
  });
});
