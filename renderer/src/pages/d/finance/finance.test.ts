import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_QUERY,
  buildQueryString,
  fetchFinanceData,
  formatAmount,
  validateQuery,
  type FinanceApiClient,
  type FinancePageData,
} from './finance.js';

function makeData(): FinancePageData {
  return {
    flows: [
      {
        id: 'f1',
        occurredAt: '2024-03-01T10:00:00Z',
        account: 'A-001',
        direction: 'in',
        amount: 1000,
        currency: 'CNY',
        counterparty: '客户甲',
        memo: '回款',
      },
    ],
    debts: [
      {
        id: 'd1',
        creditor: '供应商乙',
        principal: 1000,
        paid: 1000,
        currency: 'CNY',
        dueDate: '2024-03-31',
        status: 'settled',
      },
    ],
    reconcile: [
      { debtId: 'd1', creditor: '供应商乙', debtAmount: 1000, flowAmount: 1000, diff: 0, matched: true },
    ],
    summary: { totalIn: 1000, totalOut: 0, netBalance: 1000, openDebt: 0 },
  };
}

describe('validateQuery', () => {
  it('接受合法查询参数', () => {
    const result = validateQuery(DEFAULT_QUERY);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.from).toBe('2024-01-01');
      expect(result.value.direction).toBe('all');
    }
  });

  it('拒绝非法日期与方向', () => {
    const badDate = validateQuery({ ...DEFAULT_QUERY, from: '2024/01/01' });
    expect(badDate.ok).toBe(false);
    if (!badDate.ok) expect(badDate.error.code).toBe('INVALID_DATE_RANGE');

    const reversed = validateQuery({ ...DEFAULT_QUERY, from: '2024-12-31', to: '2024-01-01' });
    expect(reversed.ok).toBe(false);

    const badDirection = validateQuery({ ...DEFAULT_QUERY, direction: 'sideways' });
    expect(badDirection.ok).toBe(false);
    if (!badDirection.ok) expect(badDirection.error.code).toBe('INVALID_DIRECTION');
  });

  it('拒绝非法分页参数', () => {
    const badPage = validateQuery({ ...DEFAULT_QUERY, page: 0 });
    expect(badPage.ok).toBe(false);
    if (!badPage.ok) expect(badPage.error.code).toBe('INVALID_PAGE');

    const badSize = validateQuery({ ...DEFAULT_QUERY, pageSize: 999 });
    expect(badSize.ok).toBe(false);
    if (!badSize.ok) expect(badSize.error.code).toBe('INVALID_PAGE');
  });
});

describe('buildQueryString', () => {
  it('序列化查询参数', () => {
    const qs = buildQueryString(DEFAULT_QUERY);
    expect(qs).toContain('from=2024-01-01');
    expect(qs).toContain('direction=all');
    expect(qs).toContain('pageSize=20');
  });
});

describe('fetchFinanceData', () => {
  it('正常路径返回资金数据', async () => {
    const client: FinanceApiClient = { get: vi.fn().mockResolvedValue(makeData()) };
    const data = await fetchFinanceData(client, DEFAULT_QUERY);
    expect(data.flows).toHaveLength(1);
    expect(data.summary.netBalance).toBe(1000);
    expect(client.get).toHaveBeenCalledTimes(1);
    const calledPath = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][0];
    expect(String(calledPath)).toContain('/api/tnet/finance?');
  });

  it('参数非法时不发起请求', async () => {
    const client: FinanceApiClient = { get: vi.fn() };
    await expect(fetchFinanceData(client, { ...DEFAULT_QUERY, pageSize: 0 })).rejects.toThrow(
      /INVALID_PAGE/,
    );
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交相同查询保持幂等结果', async () => {
    const client: FinanceApiClient = { get: vi.fn().mockResolvedValue(makeData()) };
    const first = await fetchFinanceData(client, DEFAULT_QUERY);
    const second = await fetchFinanceData(client, DEFAULT_QUERY);
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('响应格式错误时抛出 BAD_RESPONSE', async () => {
    const client: FinanceApiClient = { get: vi.fn().mockResolvedValue({ flows: [] }) };
    await expect(fetchFinanceData(client, DEFAULT_QUERY)).rejects.toThrow(/BAD_RESPONSE/);
  });
});

describe('formatAmount', () => {
  it('格式化正负金额', () => {
    expect(formatAmount(1234.5, 'CNY')).toBe('CNY 1234.50');
    expect(formatAmount(-20, 'CNY')).toBe('-CNY 20.00');
  });
});
