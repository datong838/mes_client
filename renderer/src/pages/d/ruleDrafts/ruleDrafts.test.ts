import { describe, it, expect, vi } from 'vitest';
import {
  ErrorCodes,
  IdempotencyRegistry,
  RuleDraftError,
  buildIdempotencyKey,
  canSubmit,
  fetchRuleDrafts,
  submitDraft,
  validateCreateInput,
  type RuleDraft,
  type TypedHttpClient,
} from './ruleDrafts.js';

function makeDraft(over: Partial<RuleDraft> = {}): RuleDraft {
  return {
    id: 'rd_1',
    ruleKey: 'order.amount.limit',
    title: '订单金额上限',
    expression: 'amount <= 10000',
    status: 'draft',
    version: 1,
    updatedAt: '2024-01-01T00:00:00Z',
    ...over,
  };
}

function makeClient(over: Partial<TypedHttpClient> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeDraft()], total: 1 })),
    post: vi.fn(async () => makeDraft()),
    ...over,
  } as unknown as TypedHttpClient;
}

const validInput = {
  ruleKey: 'order.amount.limit',
  title: '订单金额上限',
  expression: 'amount <= 10000',
};

describe('validateCreateInput', () => {
  it('正常路径：合法入参通过校验并 trim', () => {
    const out = validateCreateInput({
      ruleKey: '  order.amount.limit  ',
      title: '  订单金额上限 ',
      expression: ' amount <= 10000 ',
    });
    expect(out).toEqual(validInput);
  });

  it('参数非法：ruleKey 不合法抛 INVALID_RULE_KEY', () => {
    expect(() => validateCreateInput({ ...validInput, ruleKey: '1bad' })).toThrowError(
      RuleDraftError,
    );
    try {
      validateCreateInput({ ...validInput, ruleKey: '1bad' });
    } catch (e) {
      expect((e as RuleDraftError).code).toBe(ErrorCodes.INVALID_RULE_KEY);
    }
  });

  it('参数非法：空 title / 空 expression 抛对应错误码', () => {
    try {
      validateCreateInput({ ...validInput, title: '   ' });
    } catch (e) {
      expect((e as RuleDraftError).code).toBe(ErrorCodes.INVALID_TITLE);
    }
    try {
      validateCreateInput({ ...validInput, expression: '' });
    } catch (e) {
      expect((e as RuleDraftError).code).toBe(ErrorCodes.INVALID_EXPRESSION);
    }
  });
});

describe('submitDraft', () => {
  it('正常路径：调用真 API 并登记幂等键', async () => {
    const client = makeClient();
    const registry = new IdempotencyRegistry();
    const created = await submitDraft({ client, registry }, validInput);
    expect(created.id).toBe('rd_1');
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(registry.has(buildIdempotencyKey(validInput))).toBe(true);
  });

  it('参数非法：不调用 API 直接抛错', async () => {
    const client = makeClient();
    const registry = new IdempotencyRegistry();
    await expect(
      submitDraft({ client, registry }, { ...validInput, ruleKey: 'x' }),
    ).rejects.toMatchObject({ code: ErrorCodes.INVALID_RULE_KEY });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：第二次抛 DUPLICATE_SUBMIT 且不再调用 API', async () => {
    const client = makeClient();
    const registry = new IdempotencyRegistry();
    await submitDraft({ client, registry }, validInput);
    await expect(submitDraft({ client, registry }, validInput)).rejects.toMatchObject({
      code: ErrorCodes.DUPLICATE_SUBMIT,
    });
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});

describe('fetchRuleDrafts', () => {
  it('正常路径：返回列表', async () => {
    const client = makeClient();
    const res = await fetchRuleDrafts(client, 1, 20);
    expect(res.total).toBe(1);
    expect(res.items[0]?.ruleKey).toBe('order.amount.limit');
  });

  it('参数非法：返回结构非法抛 UNKNOWN', async () => {
    const client = makeClient({
      get: vi.fn(async () => ({ bad: true })) as unknown as TypedHttpClient['get'],
    });
    await expect(fetchRuleDrafts(client, 1, 20)).rejects.toMatchObject({
      code: ErrorCodes.UNKNOWN,
    });
  });

  it('重复提交/网络异常：底层抛错映射为 NETWORK', async () => {
    const client = makeClient({
      get: vi.fn(async () => {
        throw new Error('boom');
      }) as unknown as TypedHttpClient['get'],
    });
    await expect(fetchRuleDrafts(client, 1, 20)).rejects.toMatchObject({
      code: ErrorCodes.NETWORK,
    });
  });
});

describe('canSubmit', () => {
  it('draft / rejected 可提交', () => {
    expect(canSubmit('draft')).toBe(true);
    expect(canSubmit('rejected')).toBe(true);
  });

  it('pending / published 不可提交', () => {
    expect(canSubmit('pending')).toBe(false);
    expect(canSubmit('published')).toBe(false);
  });

  it('未知状态视为不可提交', () => {
    expect(canSubmit('unknown' as never)).toBe(false);
  });
});
