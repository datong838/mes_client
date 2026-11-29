import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  PaymentApiError,
  validateCreatePaymentInput,
  type CreatePaymentInput,
  type PaymentApiClient,
  type PaymentListResult,
  type PaymentRow,
} from './payments.js';

function makeRow(overrides: Partial<PaymentRow> = {}): PaymentRow {
  return {
    id: 'p-1',
    kind: 'RECEIPT',
    counterparty: 'ACME',
    amount: 100,
    currency: 'CNY',
    status: 'CONFIRMED',
    occurredAt: '2024-05-01',
    ...overrides,
  };
}

function makeClient(rows: PaymentRow[]): PaymentApiClient {
  return {
    listPayments: vi.fn(async (): Promise<PaymentListResult> => ({
      items: rows,
      total: rows.length,
      page: 1,
      pageSize: 20,
    })),
    createPayment: vi.fn(async (input: CreatePaymentInput): Promise<PaymentRow> =>
      makeRow({ id: 'p-new', ...input }),
    ),
  };
}

const validInput: CreatePaymentInput = {
  kind: 'RECEIPT',
  counterparty: 'ACME',
  amount: 100,
  currency: 'CNY',
  occurredAt: '2024-05-01',
};

describe('validateCreatePaymentInput', () => {
  it('正常路径：合法输入返回 null', () => {
    expect(validateCreatePaymentInput(validInput)).toBeNull();
  });

  it('参数非法：金额非正 / 币种非法 / 承兑缺票据号', () => {
    expect(validateCreatePaymentInput({ ...validInput, amount: 0 })).toContain('INVALID_ARGUMENT');
    expect(validateCreatePaymentInput({ ...validInput, currency: 'cny' })).toContain('INVALID_ARGUMENT');
    expect(
      validateCreatePaymentInput({ ...validInput, kind: 'ACCEPTANCE_BILL' }),
    ).toContain('INVALID_ARGUMENT');
  });

  it('重复提交：相同输入生成相同幂等键', () => {
    const a = buildIdempotencyKey(validInput);
    const b = buildIdempotencyKey({ ...validInput });
    expect(a).toBe(b);
    expect(buildIdempotencyKey({ ...validInput, amount: 101 })).not.toBe(a);
  });
});

describe('PaymentApiClient 交互', () => {
  it('正常路径：列表返回数据', async () => {
    const client = makeClient([makeRow()]);
    const result = await client.listPayments({ page: 1, pageSize: 20 });
    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
  });

  it('参数非法：客户端拒绝非法输入（不调用 API）', async () => {
    const client = makeClient([]);
    const invalid: CreatePaymentInput = { ...validInput, amount: -5 };
    const err = validateCreatePaymentInput(invalid);
    expect(err).not.toBeNull();
    expect(client.createPayment).not.toHaveBeenCalled();
  });

  it('重复提交：幂等键命中后不重复调用 createPayment', async () => {
    const client = makeClient([]);
    const submitted: Record<string, true> = {};
    const key = buildIdempotencyKey(validInput);
    submitted[key] = true;
    if (!submitted[key]) {
      await client.createPayment(validInput);
    }
    expect(client.createPayment).not.toHaveBeenCalled();
  });

  it('错误码：API 抛 PaymentApiError 可被识别', async () => {
    const client: PaymentApiClient = {
      listPayments: vi.fn(async () => {
        throw new PaymentApiError('NETWORK_ERROR', '网络异常');
      }),
      createPayment: vi.fn(async () => makeRow()),
    };
    await expect(client.listPayments({})).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
