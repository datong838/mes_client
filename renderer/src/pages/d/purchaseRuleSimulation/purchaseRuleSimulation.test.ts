import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  createSimulationService,
  PURCHASE_RULE_SIMULATION_ENDPOINT,
  PurchaseRuleSimulationApiError,
  validateSimulationInput,
  type HttpClientLike,
  type PurchaseRuleSimulationInput,
  type PurchaseRuleSimulationResponse,
} from './purchaseRuleSimulation.js';

const validInput: PurchaseRuleSimulationInput = {
  supplierId: 'SUP-001',
  categoryCode: 'CAT-IT',
  amount: 128000.5,
  currency: 'CNY',
  quantity: 10,
};

function makeResponse(input: PurchaseRuleSimulationInput): PurchaseRuleSimulationResponse {
  return {
    requestId: 'req-1',
    input,
    results: [
      {
        ruleId: 'R-AMOUNT-100K',
        ruleName: '大额采购审批',
        matched: true,
        approvalLevel: 2,
        approvers: ['采购经理', '财务总监'],
        reason: '金额超过 100000',
      },
    ],
    finalApprovalLevel: 2,
    simulatedAt: '2024-01-01T00:00:00.000Z',
  } as unknown as PurchaseRuleSimulationResponse;
}

describe('purchaseRuleSimulation service', () => {
  it('正常路径：调用真实 API 端点并返回试算结果', async () => {
    const post = vi.fn(async (_path: string, _body: unknown) => makeResponse(validInput));
    const http: HttpClientLike = { post } as unknown as HttpClientLike;
    const service = createSimulationService({ http, now: () => '2024-01-01T00:00:00.000Z' });

    const result = await service.simulate(validInput);

    expect(result.finalApprovalLevel).toBe(2);
    expect(result.results).toHaveLength(1);
    expect(post).toHaveBeenCalledTimes(1);
    const [path, body] = post.mock.calls[0];
    expect(path).toBe(PURCHASE_RULE_SIMULATION_ENDPOINT);
    expect(body).toMatchObject({
      supplierId: 'SUP-001',
      categoryCode: 'CAT-IT',
      amount: 128000.5,
      currency: 'CNY',
      quantity: 10,
      idempotencyKey: buildIdempotencyKey(validInput),
    });
  });

  it('参数非法：本地校验拦截，不发起请求', async () => {
    const post = vi.fn(async (_path: string, _body: unknown) => makeResponse(validInput));
    const http: HttpClientLike = { post } as unknown as HttpClientLike;
    const service = createSimulationService({ http });

    const issues = validateSimulationInput({
      supplierId: '',
      categoryCode: '',
      amount: -1,
      currency: 'cny',
      quantity: 0,
    });
    expect(issues.length).toBeGreaterThanOrEqual(4);

    await expect(
      service.simulate({ supplierId: '', categoryCode: '', amount: 0, currency: 'CNY', quantity: 1 }),
    ).rejects.toBeInstanceOf(PurchaseRuleSimulationApiError);
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同输入只请求一次并复用结果', async () => {
    const post = vi.fn(async (_path: string, _body: unknown) => makeResponse(validInput));
    const http: HttpClientLike = { post } as unknown as HttpClientLike;
    const service = createSimulationService({ http });

    const [a, b] = await Promise.all([service.simulate(validInput), service.simulate(validInput)]);
    const c = await service.simulate(validInput);

    expect(post).toHaveBeenCalledTimes(1);
    expect(a.requestId).toBe(b.requestId);
    expect(c.requestId).toBe(a.requestId);
  });

  it('服务端返回异常结构时抛出 BAD_RESPONSE', async () => {
    const post = vi.fn(async (_path: string, _body: unknown) => ({}) as unknown);
    const http: HttpClientLike = { post } as unknown as HttpClientLike;
    const service = createSimulationService({ http });

    await expect(service.simulate(validInput)).rejects.toMatchObject({ code: 'BAD_RESPONSE' });
  });
});
