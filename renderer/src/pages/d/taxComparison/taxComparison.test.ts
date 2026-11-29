import { describe, expect, it, vi } from 'vitest';
import {
  createTaxComparisonHandler,
  createTaxComparisonRepo,
  createTaxComparisonService,
  type ApiClient,
  type TaxComparisonPayload,
} from './taxComparison.js';

function buildPayload(overrides?: Partial<TaxComparisonPayload>): TaxComparisonPayload {
  return {
    quotationNo: 'Q2024001',
    currency: 'CNY',
    lines: [
      {
        lineNo: 1,
        itemName: '服务器',
        quantity: 2,
        unitPriceExclTax: 1000,
        taxRate: 0.13,
        amountExclTax: 2000,
        taxAmount: 260,
        amountInclTax: 2260,
      },
      {
        lineNo: 2,
        itemName: '实施服务',
        quantity: 1,
        unitPriceExclTax: 500,
        taxRate: 0.06,
        amountExclTax: 500,
        taxAmount: 30,
        amountInclTax: 530,
      },
    ],
    ...overrides,
  } as unknown as TaxComparisonPayload;
}

function buildHandler(payload: TaxComparisonPayload | Error) {
  const get = vi.fn(async () => {
    if (payload instanceof Error) {
      throw payload;
    }
    return payload;
  });
  const client: ApiClient = { get } as unknown as ApiClient;
  const handler = createTaxComparisonHandler({
    repo: createTaxComparisonRepo(client),
    service: createTaxComparisonService(),
  });
  return { handler, get };
}

describe('taxComparison handler', () => {
  it('正常路径：返回核对结果且合计正确', async () => {
    const { handler, get } = buildHandler(buildPayload());
    const outcome = await handler.handle('Q2024001');

    expect(get).toHaveBeenCalledTimes(1);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;

    expect(outcome.data.consistent).toBe(true);
    expect(outcome.data.mismatchedLines).toEqual([]);
    expect(outcome.data.totals.amountExclTax).toBe(2500);
    expect(outcome.data.totals.taxAmount).toBe(290);
    expect(outcome.data.totals.amountInclTax).toBe(2790);
  });

  it('参数非法：报价单号格式错误时返回 INVALID_QUOTATION_NO 且不发起请求', async () => {
    const { handler, get } = buildHandler(buildPayload());
    const outcome = await handler.handle('!!');

    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.error.code).toBe('INVALID_QUOTATION_NO');
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同入参多次调用结果一致且每次均走真 API', async () => {
    const { handler, get } = buildHandler(buildPayload());
    const first = await handler.handle('Q2024001');
    const second = await handler.handle('Q2024001');

    expect(get).toHaveBeenCalledTimes(2);
    expect(first).toEqual(second);
    expect(first.ok).toBe(true);
  });

  it('业务核对：金额与税率不一致时标记不一致行', async () => {
    const payload = buildPayload({
      lines: [
        {
          lineNo: 1,
          itemName: '服务器',
          quantity: 2,
          unitPriceExclTax: 1000,
          taxRate: 0.13,
          amountExclTax: 2000,
          taxAmount: 200,
          amountInclTax: 2200,
        },
      ],
    });
    const { handler } = buildHandler(payload);
    const outcome = await handler.handle('Q2024001');

    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.data.consistent).toBe(false);
    expect(outcome.data.mismatchedLines).toEqual([1]);
  });

  it('网络异常：repo 抛错时返回 NETWORK_ERROR', async () => {
    const { handler } = buildHandler(new Error('boom'));
    const outcome = await handler.handle('Q2024001');

    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.error.code).toBe('NETWORK_ERROR');
  });

  it('空明细：返回 EMPTY_LINES', async () => {
    const { handler } = buildHandler(buildPayload({ lines: [] }));
    const outcome = await handler.handle('Q2024001');

    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.error.code).toBe('EMPTY_LINES');
  });
});
