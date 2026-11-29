import { describe, expect, it, vi } from 'vitest';
import {
  ErrorCodes,
  OPENING_BALANCE_API,
  OpeningBalanceError,
  SubmitGuard,
  buildIdempotencyKey,
  createOpeningBalance,
  fetchOpeningBalances,
  validateCreateInput,
  type CreateOpeningBalanceInput,
  type OpeningBalanceListResult,
  type OpeningBalanceRow,
  type TypedHttpClient,
} from './openingBalance.js';

function makeRow(overrides: Partial<OpeningBalanceRow> = {}): OpeningBalanceRow {
  return {
    id: 'ob-1',
    customerId: 'C001',
    customerName: '示例客户',
    currency: 'CNY',
    openingAmount: 1000.5,
    balanceDate: '2024-01-01',
    remark: '期初',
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

const validInput: CreateOpeningBalanceInput = {
  customerId: 'C001',
  customerName: '示例客户',
  currency: 'CNY',
  openingAmount: 1000.5,
  balanceDate: '2024-01-01',
  remark: '期初',
};

describe('validateCreateInput', () => {
  it('正常路径：合法输入被规范化', () => {
    const result = validateCreateInput({
      customerId: '  C001  ',
      customerName: ' 示例客户 ',
      currency: 'cny',
      openingAmount: 1000.5,
      balanceDate: '2024-01-01',
      remark: ' 期初 ',
    });
    expect(result).toEqual({
      customerId: 'C001',
      customerName: '示例客户',
      currency: 'CNY',
      openingAmount: 1000.5,
      balanceDate: '2024-01-01',
      remark: '期初',
    });
  });

  it('参数非法：客户编号为空抛 INVALID_CUSTOMER_ID', () => {
    expect(() => validateCreateInput({ ...validInput, customerId: '   ' })).toThrowError(
      expect.objectContaining({ code: ErrorCodes.INVALID_CUSTOMER_ID }),
    );
  });

  it('参数非法：金额非数字抛 INVALID_AMOUNT', () => {
    expect(() => validateCreateInput({ ...validInput, openingAmount: Number.NaN })).toThrowError(
      expect.objectContaining({ code: ErrorCodes.INVALID_AMOUNT }),
    );
  });

  it('参数非法：日期格式错误抛 INVALID_DATE', () => {
    expect(() => validateCreateInput({ ...validInput, balanceDate: '2024/01/01' })).toThrowError(
      expect.objectContaining({ code: ErrorCodes.INVALID_DATE }),
    );
  });
});

describe('fetchOpeningBalances', () => {
  it('正常路径：调用真实 API 路径并返回列表', async () => {
    const payload: OpeningBalanceListResult = { items: [makeRow()], total: 1, page: 1, pageSize: 20 } as unknown as OpeningBalanceListResult;
    const get = vi.fn(async () => payload);
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    const result = await fetchOpeningBalances(client, { customerId: 'C001', page: 1, pageSize: 20 });
    expect(result).toEqual(payload);
    expect(get).toHaveBeenCalledWith(OPENING_BALANCE_API, {
      customerId: 'C001',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：page 为 0 抛错且不发起请求', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 }));
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    await expect(fetchOpeningBalances(client, { page: 0, pageSize: 20 })).rejects.toBeInstanceOf(
      OpeningBalanceError,
    );
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询可重复调用（幂等只读）', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 }));
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    await fetchOpeningBalances(client, { page: 1, pageSize: 20 });
    await fetchOpeningBalances(client, { page: 1, pageSize: 20 });
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('createOpeningBalance', () => {
  it('正常路径：校验后 POST 到真实 API 并返回行', async () => {
    const row = makeRow();
    const post = vi.fn(async () => row);
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const guard = new SubmitGuard();
    const result = await createOpeningBalance(client, validInput, guard);
    expect(result).toEqual(row);
    expect(post).toHaveBeenCalledWith(OPENING_BALANCE_API, validInput);
  });

  it('参数非法：非法输入抛错且不发起请求', async () => {
    const post = vi.fn(async () => makeRow());
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const guard = new SubmitGuard();
    await expect(
      createOpeningBalance(client, { ...validInput, currency: 'RMB1' }, guard),
    ).rejects.toMatchObject({ code: ErrorCodes.INVALID_CURRENCY });
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交：同一幂等键第二次提交抛 DUPLICATE_SUBMIT', async () => {
    const post = vi.fn(async () => makeRow());
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const guard = new SubmitGuard();
    await createOpeningBalance(client, validInput, guard);
    await expect(createOpeningBalance(client, validInput, guard)).rejects.toMatchObject({
      code: ErrorCodes.DUPLICATE_SUBMIT,
    });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('失败后可重试：请求失败释放幂等键', async () => {
    const post = vi
      .fn<[string, unknown], Promise<OpeningBalanceRow>>()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(makeRow());
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const guard = new SubmitGuard();
    await expect(createOpeningBalance(client, validInput, guard)).rejects.toMatchObject({
      code: ErrorCodes.NETWORK,
    });
    const row = await createOpeningBalance(client, validInput, guard);
    expect(row.id).toBe('ob-1');
    expect(post).toHaveBeenCalledTimes(2);
  });
});

describe('buildIdempotencyKey', () => {
  it('正常路径：键由客户+币种+日期组成', () => {
    expect(buildIdempotencyKey(validInput)).toBe('C001|CNY|2024-01-01');
  });

  it('参数非法：不同日期生成不同键', () => {
    expect(buildIdempotencyKey({ ...validInput, balanceDate: '2024-02-01' })).not.toBe(
      buildIdempotencyKey(validInput),
    );
  });

  it('重复提交：相同输入键稳定', () => {
    expect(buildIdempotencyKey({ ...validInput })).toBe(buildIdempotencyKey(validInput));
  });
});
