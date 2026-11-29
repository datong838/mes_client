import { describe, it, expect, vi } from 'vitest';
import {
  validateDraftInput,
  createCostComparisonService,
  CostComparisonError,
  type HttpClient,
  type CostDraftResult,
  type ReferencePlan,
} from './costComparison.js';

function makeClient(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    post: vi.fn(async () => ({
      draftId: 'draft-1',
      totalCost: 100000,
      currency: 'CNY',
      breakdown: [
        { name: '材料', amount: 60000 },
        { name: '人工', amount: 40000 },
      ],
    })) as unknown as HttpClient['post'],
    get: vi.fn(async () => [
      { id: 'plan-1', name: '参考方案A', totalCost: 90000, currency: 'CNY' },
    ]) as unknown as HttpClient['get'],
    ...overrides,
  };
}

describe('validateDraftInput', () => {
  it('正常路径：合法输入通过校验并 trim', () => {
    const out = validateDraftInput({
      projectId: '  p-1  ',
      areaSqm: 100,
      unitPrice: 1000,
      referencePlanId: ' plan-1 ',
    });
    expect(out).toEqual({
      projectId: 'p-1',
      areaSqm: 100,
      unitPrice: 1000,
      referencePlanId: 'plan-1',
    });
  });

  it('参数非法：areaSqm <= 0 抛 INVALID_INPUT', () => {
    expect(() => validateDraftInput({ projectId: 'p-1', areaSqm: 0, unitPrice: 10 })).toThrowError(
      CostComparisonError,
    );
    try {
      validateDraftInput({ projectId: 'p-1', areaSqm: -1, unitPrice: 10 });
    } catch (err) {
      expect((err as CostComparisonError).code).toBe('INVALID_INPUT');
    }
  });

  it('参数非法：projectId 为空字符串抛 INVALID_INPUT', () => {
    try {
      validateDraftInput({ projectId: '   ', areaSqm: 10, unitPrice: 10 });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(CostComparisonError);
      expect((err as CostComparisonError).code).toBe('INVALID_INPUT');
    }
  });
});

describe('createCostComparisonService', () => {
  it('正常路径：计算草算并构建对比视图', async () => {
    const client = makeClient();
    const service = createCostComparisonService(client);

    const draft = await service.calculateDraft({
      projectId: 'p-1',
      areaSqm: 100,
      unitPrice: 1000,
    });
    expect(draft.totalCost).toBe(100000);

    const plans = await service.listReferencePlans();
    expect(plans).toHaveLength(1);

    const view = service.buildComparison(draft, plans[0] as ReferencePlan);
    expect(view.rows).toHaveLength(2);
    expect(view.totalDelta).toBe(10000);
    expect(view.rows[0]?.delta).toBe(60000 - 45000);
  });

  it('参数非法：service 层拒绝非法输入且不发起请求', async () => {
    const client = makeClient();
    const service = createCostComparisonService(client);

    await expect(
      service.calculateDraft({ projectId: '', areaSqm: 100, unitPrice: 1000 }),
    ).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同输入两次调用返回一致结果', async () => {
    const draft: CostDraftResult = {
      draftId: 'draft-1',
      totalCost: 100000,
      currency: 'CNY',
      breakdown: [{ name: '材料', amount: 100000 }],
    };
    const post = vi.fn(async () => draft);
    const client = makeClient({ post: post as unknown as HttpClient['post'] });
    const service = createCostComparisonService(client);

    const input = { projectId: 'p-1', areaSqm: 100, unitPrice: 1000 };
    const first = await service.calculateDraft(input);
    const second = await service.calculateDraft(input);

    expect(first).toEqual(second);
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenNthCalledWith(1, '/api/cost/calculateDraft', input);
    expect(post).toHaveBeenNthCalledWith(2, '/api/cost/calculateDraft', input);
  });
});
