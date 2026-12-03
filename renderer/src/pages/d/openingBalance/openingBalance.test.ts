import { describe, expect, it, vi } from 'vitest';
import {
  ErrorCodes,
  OPENING_BALANCE_API,
  OpeningBalanceError,
  SubmitGuard,
  adjustOpeningBalance,
  buildIdempotencyKey,
  fetchOpeningBalances,
  validateAdjustInput,
  type AdjustOpeningBalanceInput,
  type OpeningBalanceRow,
  type TypedHttpClient,
} from './openingBalance.js';

function makeRow(overrides: Partial<OpeningBalanceRow> = {}): OpeningBalanceRow {
  return {
    id: 'C001:01',
    customerCode: 'C001',
    materialType: '01',
    bookBalance: 1000.5,
    unsettledBalance: 0,
    exchangeRate: 1,
    remark: '期初',
    adjustedBalance: null,
    adjustReason: null,
    ...overrides,
  };
}

function makeClient(overrides: Partial<TypedHttpClient> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => makeRow()),
    ...overrides,
  } as unknown as TypedHttpClient;
}

/** 取错误码：toThrowError 只比 message，这里统一按 code 断言 */
function codeOf(fn: () => unknown): string {
  try {
    fn();
    return 'NO_THROW';
  } catch (e) {
    return e instanceof OpeningBalanceError ? e.code : 'NOT_OPENING_BALANCE_ERROR';
  }
}

const validInput: AdjustOpeningBalanceInput = {
  customerCode: 'C001',
  materialType: '01',
  newBalance: 1000.5,
  reason: '年初建账',
};

describe('validateAdjustInput', () => {
  it('正常路径：合法输入被规范化', () => {
    const result = validateAdjustInput({
      customerCode: '  C001  ',
      materialType: ' 01 ',
      newBalance: 1000.5,
      reason: ' 年初建账 ',
    });
    expect(result).toEqual({
      customerCode: 'C001',
      materialType: '01',
      newBalance: 1000.5,
      reason: '年初建账',
    });
  });

  it('参数非法：客户编号为空抛 INVALID_CUSTOMER_CODE', () => {
    expect(codeOf(() => validateAdjustInput({ ...validInput, customerCode: '   ' }))).toBe(
      ErrorCodes.INVALID_CUSTOMER_CODE,
    );
  });

  it('参数非法：余额非数字抛 INVALID_AMOUNT', () => {
    expect(codeOf(() => validateAdjustInput({ ...validInput, newBalance: Number.NaN }))).toBe(
      ErrorCodes.INVALID_AMOUNT,
    );
  });

  it('参数非法：原因为空抛 INVALID_REASON', () => {
    expect(codeOf(() => validateAdjustInput({ ...validInput, reason: '  ' }))).toBe(
      ErrorCodes.INVALID_REASON,
    );
  });

  it('物料类型留空时按服务端默认 01', () => {
    const result = validateAdjustInput({ ...validInput, materialType: '' });
    expect(result.materialType).toBe('01');
  });
});

describe('fetchOpeningBalances', () => {
  it('正常路径：调用真实 API 路径并带上 khdm 过滤', async () => {
    const get = vi.fn(async () => ({ items: [makeRow()], total: 1, page: 1, pageSize: 20 }));
    const client = makeClient({ get: get as never });
    const result = await fetchOpeningBalances(client, { customerCode: 'C001', page: 1, pageSize: 20 });
    expect(get).toHaveBeenCalledWith(OPENING_BALANCE_API, { khdm: 'C001', page: 1, pageSize: 20 });
    expect(result.items[0]?.customerCode).toBe('C001');
  });

  it('参数非法：page 为 0 抛错且不发起请求', async () => {
    const get = vi.fn();
    const client = makeClient({ get: get as never });
    await expect(fetchOpeningBalances(client, { page: 0, pageSize: 20 })).rejects.toBeInstanceOf(
      OpeningBalanceError,
    );
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询可重复调用（幂等只读）', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 }));
    const client = makeClient({ get: get as never });
    await fetchOpeningBalances(client, { page: 1, pageSize: 20 });
    await fetchOpeningBalances(client, { page: 1, pageSize: 20 });
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('adjustOpeningBalance', () => {
  it('正常路径：校验后 POST 到真实 API 并返回行', async () => {
    const post = vi.fn(async () => makeRow({ adjustedBalance: 1000.5, adjustReason: '年初建账' }));
    const client = makeClient({ post: post as never });
    const row = await adjustOpeningBalance(client, validInput, new SubmitGuard());
    expect(post).toHaveBeenCalledWith(OPENING_BALANCE_API, validInput);
    expect(row.customerCode).toBe('C001');
  });

  it('参数非法：非法输入抛错且不发起请求', async () => {
    const post = vi.fn();
    const client = makeClient({ post: post as never });
    await expect(
      adjustOpeningBalance(client, { ...validInput, customerCode: '' }, new SubmitGuard()),
    ).rejects.toBeInstanceOf(OpeningBalanceError);
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交：同一幂等键第二次提交抛 DUPLICATE_SUBMIT', async () => {
    const post = vi.fn(async () => makeRow());
    const client = makeClient({ post: post as never });
    const guard = new SubmitGuard();
    await adjustOpeningBalance(client, validInput, guard);
    await expect(adjustOpeningBalance(client, validInput, guard)).rejects.toMatchObject({
      code: ErrorCodes.DUPLICATE_SUBMIT,
    });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('失败后可重试：请求失败释放幂等键', async () => {
    const post = vi.fn(async () => {
      throw new Error('boom');
    });
    const client = makeClient({ post: post as never });
    const guard = new SubmitGuard();
    await expect(adjustOpeningBalance(client, validInput, guard)).rejects.toBeInstanceOf(
      OpeningBalanceError,
    );
    expect(guard.has(buildIdempotencyKey(validInput))).toBe(false);
  });
});

describe('buildIdempotencyKey', () => {
  it('正常路径：键由客户+物料类型+目标余额组成', () => {
    expect(buildIdempotencyKey(validInput)).toBe('C001|01|1000.5');
  });

  it('参数非法：不同余额生成不同键', () => {
    expect(buildIdempotencyKey({ ...validInput, newBalance: 1 })).not.toBe(
      buildIdempotencyKey(validInput),
    );
  });

  it('重复提交：相同输入键稳定', () => {
    expect(buildIdempotencyKey(validInput)).toBe(buildIdempotencyKey({ ...validInput }));
  });
});
