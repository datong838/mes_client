import { describe, expect, it, vi } from 'vitest';
import {
  computeDiff,
  isValidPeriod,
  pairKey,
  type InvoiceLine,
  type InvoiceMatchApi,
  type MatchSubmitResponse,
  type SettlementLine,
} from './invoiceMatch.js';

const settlement: SettlementLine = {
  settlementId: 'S-1',
  customerName: 'ACME',
  amount: 1000,
  currency: 'CNY',
  period: '2024-05',
};

const invoice: InvoiceLine = {
  invoiceId: 'I-1',
  invoiceNo: 'INV-0001',
  customerName: 'ACME',
  amount: 1000,
  currency: 'CNY',
  period: '2024-05',
  status: 'open',
};

function makeApi(overrides: Partial<InvoiceMatchApi> = {}): InvoiceMatchApi {
  return {
    listSettlements: vi.fn(async () => [settlement]),
    listInvoices: vi.fn(async () => [invoice]),
    submitMatch: vi.fn(async (): Promise<MatchSubmitResponse> => ({
      ok: true,
      code: 'OK',
      message: 'matched',
      results: [{ settlementId: 'S-1', invoiceId: 'I-1', matched: true, diff: 0 }],
    })),
    ...overrides,
  };
}

describe('invoiceMatch 纯函数', () => {
  it('正常路径：期间合法、差异计算正确、幂等键稳定', () => {
    expect(isValidPeriod('2024-05')).toBe(true);
    expect(computeDiff(settlement, invoice)).toBe(0);
    expect(computeDiff({ ...settlement, amount: 1000.5 }, invoice)).toBe(0.5);
    expect(pairKey('S-1', 'I-1')).toBe('S-1::I-1');
  });

  it('参数非法：期间格式错误返回 false', () => {
    expect(isValidPeriod('2024-13')).toBe(false);
    expect(isValidPeriod('2024-5')).toBe(false);
    expect(isValidPeriod('')).toBe(false);
    expect(isValidPeriod('abc')).toBe(false);
  });

  it('重复提交：同一组合幂等键相同，可据此去重', () => {
    const seen = new Set<string>();
    const k1 = pairKey(settlement.settlementId, invoice.invoiceId);
    const k2 = pairKey(settlement.settlementId, invoice.invoiceId);
    seen.add(k1);
    expect(seen.has(k2)).toBe(true);
    expect(seen.size).toBe(1);
  });
});

describe('invoiceMatch API 编排', () => {
  it('正常路径：拉取结算单与发票并提交核对', async () => {
    const api = makeApi();
    const [s, i] = await Promise.all([api.listSettlements('2024-05'), api.listInvoices('2024-05')]);
    expect(s).toHaveLength(1);
    expect(i).toHaveLength(1);
    const resp = await api.submitMatch({
      period: '2024-05',
      pairs: [{ settlementId: s[0].settlementId, invoiceId: i[0].invoiceId }],
    });
    expect(resp.ok).toBe(true);
    expect(resp.results[0].matched).toBe(true);
    expect(api.submitMatch).toHaveBeenCalledTimes(1);
  });

  it('参数非法：期间非法时不发起请求', async () => {
    const api = makeApi();
    const period = '2024-99';
    if (isValidPeriod(period)) {
      await api.listSettlements(period);
    }
    expect(api.listSettlements).not.toHaveBeenCalled();
    expect(api.listInvoices).not.toHaveBeenCalled();
  });

  it('重复提交：第二次提交被幂等拦截，不重复调用后端', async () => {
    const api = makeApi();
    const submitted = new Set<string>();
    const key = pairKey(settlement.settlementId, invoice.invoiceId);

    const submitOnce = async (): Promise<MatchSubmitResponse | null> => {
      if (submitted.has(key)) {
        return null;
      }
      const resp = await api.submitMatch({
        period: '2024-05',
        pairs: [{ settlementId: settlement.settlementId, invoiceId: invoice.invoiceId }],
      });
      submitted.add(key);
      return resp;
    };

    const first = await submitOnce();
    const second = await submitOnce();
    expect(first?.ok).toBe(true);
    expect(second).toBeNull();
    expect(api.submitMatch).toHaveBeenCalledTimes(1);
  });
});
