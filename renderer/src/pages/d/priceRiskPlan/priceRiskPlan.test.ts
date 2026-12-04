import { describe, it, expect, vi } from 'vitest';
import {
  ErrorCode,
  PriceRiskPlanError,
  PriceRiskPlanRepo,
  SubmitGuard,
  buildFundingPlan,
  computeExposure,
  validatePlanInput,
  validateQuery,
  type FundingPlanInput,
  type HttpClient,
  type PriceExposureRow,
  type PriceRiskPlanData,
} from './priceRiskPlan.js';

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ exposures: [], plans: [] })),
    post: vi.fn(async () => ({
      id: 'p1',
      commodity: 'CU',
      plannedAmount: 1000,
      plannedDate: '2024-06-01',
      status: 'draft' as const,
    })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateQuery', () => {
  it('正常路径：合法查询通过', () => {
    expect(() => validateQuery({ portfolioId: 'PF-1', asOfDate: '2024-06-01' })).not.toThrow();
  });

  it('参数非法：空 portfolioId 抛 INVALID_QUERY', () => {
    try {
      validateQuery({ portfolioId: '  ', asOfDate: '2024-06-01' });
      throw new Error('should throw');
    } catch (err) {
      expect(err).toBeInstanceOf(PriceRiskPlanError);
      expect((err as PriceRiskPlanError).code).toBe(ErrorCode.INVALID_QUERY);
    }
  });

  it('参数非法：日期格式错误抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ portfolioId: 'PF-1', asOfDate: '2024/06/01' })).toThrow(
      PriceRiskPlanError,
    );
  });
});

describe('validatePlanInput', () => {
  const base: FundingPlanInput = {
    portfolioId: 'PF-1',
    commodity: 'CU',
    plannedAmount: 1000,
    plannedDate: '2024-06-01',
  };

  it('正常路径：合法入参通过', () => {
    expect(() => validatePlanInput(base)).not.toThrow();
  });

  it('参数非法：金额非正抛 INVALID_INPUT', () => {
    try {
      validatePlanInput({ ...base, plannedAmount: 0 });
      throw new Error('should throw');
    } catch (err) {
      expect((err as PriceRiskPlanError).code).toBe(ErrorCode.INVALID_INPUT);
    }
  });

  it('重复提交：SubmitGuard 拦截相同入参', async () => {
    const guard = new SubmitGuard();
    let resolveFn: (v: string) => void = () => undefined;
    const pending = new Promise<string>((resolve) => {
      resolveFn = resolve;
    });
    const first = guard.run(base, () => pending);
    await expect(guard.run(base, async () => 'second')).rejects.toMatchObject({
      code: ErrorCode.DUPLICATE_SUBMIT,
    });
    resolveFn('first');
    await expect(first).resolves.toBe('first');
  });
});

describe('computeExposure / buildFundingPlan', () => {
  it('正常路径：敞口与覆盖率计算正确', () => {
    const exposure = computeExposure({
      id: 'e1',
      commodity: 'CU',
      unit: 't',
      quantity: 10,
      avgPrice: 100,
      marketPrice: 120,
    });
    expect(exposure).toBe(200);

    const exposures: PriceExposureRow[] = [
      { id: 'e1', commodity: 'CU', unit: 't', quantity: 10, avgPrice: 100, marketPrice: 120, exposure: 200 },
    ];
    const summary = buildFundingPlan(exposures, [
      { id: 'p1', commodity: 'CU', plannedAmount: 100, plannedDate: '2024-06-01', status: 'draft' },
    ]);
    expect(summary.totalExposure).toBe(200);
    expect(summary.totalPlanned).toBe(100);
    expect(summary.coverageRatio).toBe(0.5);
  });

  it('参数非法：空敞口时覆盖率为 0', () => {
    const summary = buildFundingPlan([], []);
    expect(summary.coverageRatio).toBe(0);
  });

  it('重复提交：repo 提交两次均调用后端（幂等由 guard 保证）', async () => {
    const http = makeHttp();
    const repo = new PriceRiskPlanRepo(http);
    const input: FundingPlanInput = {
      portfolioId: 'PF-1',
      commodity: 'CU',
      plannedAmount: 1000,
      plannedDate: '2024-06-01',
    };
    await repo.submitPlan(input);
    await repo.submitPlan(input);
    expect(http.post).toHaveBeenCalledTimes(2);
  });
});

describe('PriceRiskPlanRepo', () => {
  it('正常路径：fetchPlan 拉两个接口并归一成 {exposures, plans}', async () => {
    // 2026-12-05：真实后端是两个扁平 {items} 接口（敞口 + 资金计划），
    // 原用例 mock 了 `{exposures, plans}` 这种后端不存在的形状 → 页面整页空表。
    const exposurePayload = {
      items: [
        {
          id: '2026-08-06',
          commodity: 'AL',
          unit: '元/吨',
          quantity: 0,
          avgPrice: 23790,
          marketPrice: 23810,
          exposure: -160,
        },
      ],
      total: 1,
      note: '老库无持仓量；exposure 用当日 top-down 价差表达，quantity 恒 0',
    };
    const planPayload = {
      items: [
        { id: 'PLAN-30', commodity: 'AL', plannedAmount: 32874135.9, plannedDate: '2027-01-03', status: 'planned' },
      ],
      total: 1,
    };
    const get = vi.fn(async (path: string) => (String(path).endsWith('/plan') ? planPayload : exposurePayload));
    const http = makeHttp({ get } as unknown as Parameters<typeof makeHttp>[0]);
    const repo = new PriceRiskPlanRepo(http);
    const result = await repo.fetchPlan({ portfolioId: 'PF-1', asOfDate: '2024-06-01' });

    expect(result.exposures).toHaveLength(1);
    expect(result.exposures[0]?.exposure).toBe(-160);
    expect(result.plans[0]?.plannedAmount).toBe(32874135.9);
    expect(result.note).toContain('quantity 恒 0');
    expect(get).toHaveBeenCalledWith('/api/tnet/page/priceRiskPlan', {
      portfolioId: 'PF-1',
      asOfDate: '2024-06-01',
    });
    expect(get).toHaveBeenCalledWith('/api/tnet/page/priceRiskPlan/plan');
  });

  it('参数非法：网络异常包装为 E_NETWORK', async () => {
    const http = makeHttp({
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    const repo = new PriceRiskPlanRepo(http);
    await expect(
      repo.fetchPlan({ portfolioId: 'PF-1', asOfDate: '2024-06-01' }),
    ).rejects.toMatchObject({ code: ErrorCode.NETWORK });
  });

  it('重复提交：submitPlan 相同入参两次均成功返回', async () => {
    const http = makeHttp();
    const repo = new PriceRiskPlanRepo(http);
    const input: FundingPlanInput = {
      portfolioId: 'PF-1',
      commodity: 'CU',
      plannedAmount: 1000,
      plannedDate: '2024-06-01',
    };
    const a = await repo.submitPlan(input);
    const b = await repo.submitPlan(input);
    expect(a.id).toBe('p1');
    expect(b.id).toBe('p1');
  });
});
