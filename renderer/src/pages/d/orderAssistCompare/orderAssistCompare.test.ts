import { describe, expect, it, vi } from 'vitest';
import {
  OrderAssistCompareError,
  OrderAssistCompareErrorCode,
  buildIdempotencyKey,
  loadOrderAssistCompare,
  submitSuggestionDecision,
  validateDecision,
  validateOrderId,
  validateSubmitDecisionInput,
  type OrderAssistComparePayload,
  type SubmitDecisionResult,
  type TypedHttpClient,
} from './orderAssistCompare.js';

function createClient(overrides?: Partial<TypedHttpClient>): TypedHttpClient {
  return {
    get: vi.fn(async () => ({
      orderId: 'ORD-001',
      items: [
        {
          itemId: 'ITEM-1',
          field: '收货地址',
          expected: '上海市浦东新区',
          actual: '上海市徐汇区',
          status: 'mismatched',
          suggestion: '与客户确认收货地址',
        },
      ],
    })) as TypedHttpClient['get'],
    post: vi.fn(async () => ({ ok: true, appliedAt: '2024-01-01T00:00:00.000Z' })) as TypedHttpClient['post'],
    ...overrides,
  };
}

describe('orderAssistCompare 参数校验', () => {
  it('正常路径：合法 orderId 通过校验', () => {
    expect(validateOrderId('ORD-001')).toBe('ORD-001');
    expect(validateDecision('accept')).toBe('accept');
  });

  it('参数非法：orderId 为空或含非法字符抛错', () => {
    expect(() => validateOrderId('')).toThrowError(OrderAssistCompareError);
    expect(() => validateOrderId('bad id!')).toThrowError(OrderAssistCompareError);
    try {
      validateOrderId('');
    } catch (err) {
      expect((err as OrderAssistCompareError).code).toBe(
        OrderAssistCompareErrorCode.INVALID_ORDER_ID,
      );
    }
  });

  it('参数非法：decision 非 accept/reject 抛错', () => {
    expect(() => validateDecision('maybe')).toThrowError(OrderAssistCompareError);
  });

  it('重复提交：相同入参生成相同幂等键', () => {
    const input = { orderId: 'ORD-001', itemId: 'ITEM-1', decision: 'accept' as const };
    expect(buildIdempotencyKey(input)).toBe(buildIdempotencyKey({ ...input }));
    expect(validateSubmitDecisionInput(input)).toEqual(input);
  });
});

describe('loadOrderAssistCompare', () => {
  it('正常路径：返回服务端核对数据', async () => {
    const client = createClient();
    const payload: OrderAssistComparePayload = await loadOrderAssistCompare(client, 'ORD-001');
    expect(payload.orderId).toBe('ORD-001');
    expect(payload.items).toHaveLength(1);
    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：orderId 非法时不发起请求', async () => {
    const client = createClient();
    await expect(loadOrderAssistCompare(client, '')).rejects.toMatchObject({
      code: OrderAssistCompareErrorCode.INVALID_ORDER_ID,
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：多次加载互不影响且均命中真 API', async () => {
    const client = createClient();
    await loadOrderAssistCompare(client, 'ORD-001');
    await loadOrderAssistCompare(client, 'ORD-001');
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});

describe('submitSuggestionDecision', () => {
  it('正常路径：提交采纳建议成功', async () => {
    const client = createClient();
    const keys = new Set<string>();
    const result: SubmitDecisionResult = await submitSuggestionDecision(
      client,
      { orderId: 'ORD-001', itemId: 'ITEM-1', decision: 'accept' },
      keys,
    );
    expect(result.ok).toBe(true);
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(keys.size).toBe(1);
  });

  it('参数非法：decision 非法时抛错且不发起请求', async () => {
    const client = createClient();
    const keys = new Set<string>();
    await expect(
      submitSuggestionDecision(
        client,
        { orderId: 'ORD-001', itemId: 'ITEM-1', decision: 'maybe' as unknown as 'accept' },
        keys,
      ),
    ).rejects.toMatchObject({ code: OrderAssistCompareErrorCode.INVALID_DECISION });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同决策第二次提交被幂等拦截', async () => {
    const client = createClient();
    const keys = new Set<string>();
    const input = { orderId: 'ORD-001', itemId: 'ITEM-1', decision: 'accept' as const };
    await submitSuggestionDecision(client, input, keys);
    await expect(submitSuggestionDecision(client, input, keys)).rejects.toMatchObject({
      code: OrderAssistCompareErrorCode.DUPLICATE_SUBMIT,
    });
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});
