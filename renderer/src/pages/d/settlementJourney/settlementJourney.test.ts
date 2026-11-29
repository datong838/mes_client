import { describe, it, expect, vi } from 'vitest';
import {
  createSettlementJourneyApi,
  validateQuery,
  validateFollowUp,
  buildIdempotencyKey,
  formatMoney,
  remainingAmount,
  SettlementApiError,
  type HttpClient,
  type SettlementRow,
  type SettlementListResponse,
} from './settlementJourney.js';

function makeRow(overrides: Partial<SettlementRow> = {}): SettlementRow {
  return {
    id: 'S-1',
    contractNo: 'HT-2024-001',
    customerName: '示例客户',
    settlementAmount: 10000,
    receivedAmount: 4000,
    currency: 'CNY',
    status: 'PARTIAL',
    dueDate: '2024-12-31',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeRow()], total: 1, page: 1, pageSize: 20 } as SettlementListResponse)),
    post: vi.fn(async () => makeRow({ receivedAmount: 6000, status: 'PARTIAL' })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('settlementJourney api', () => {
  it('正常路径：列表查询与收款跟进调用真 API 客户端', async () => {
    const http = makeHttp();
    const api = createSettlementJourneyApi(http);

    const list = await api.listSettlements({ page: 1, pageSize: 20, status: 'ALL', keyword: 'HT' });
    expect(list.items).toHaveLength(1);
    expect(http.get).toHaveBeenCalledWith('/tnet/settlement/journey', {
      keyword: 'HT',
      status: undefined,
      page: 1,
      pageSize: 20,
    });

    const updated = await api.followUpReceipt('S-1', { amount: 2000, note: '首款' });
    expect(updated.receivedAmount).toBe(6000);
    expect(http.post).toHaveBeenCalledWith('/tnet/settlement/journey/S-1/receipts', { amount: 2000, note: '首款' });
  });

  it('参数非法：查询与收款入参校验返回错误码', async () => {
    const badPage = validateQuery({ page: 0, pageSize: 20 });
    expect(badPage.ok).toBe(false);
    if (!badPage.ok) expect(badPage.error.code).toBe('INVALID_PAGE');

    const badSize = validateQuery({ page: 1, pageSize: 999 });
    expect(badSize.ok).toBe(false);
    if (!badSize.ok) expect(badSize.error.code).toBe('INVALID_PAGE_SIZE');

    const badStatus = validateQuery({ page: 1, pageSize: 20, status: 'X' as unknown as SettlementRow['status'] });
    expect(badStatus.ok).toBe(false);
    if (!badStatus.ok) expect(badStatus.error.code).toBe('INVALID_STATUS');

    const badAmount = validateFollowUp({ id: 'S-1', amount: -1 });
    expect(badAmount.ok).toBe(false);
    if (!badAmount.ok) expect(badAmount.error.code).toBe('INVALID_AMOUNT');

    const badId = validateFollowUp({ id: '', amount: 100 });
    expect(badId.ok).toBe(false);
    if (!badId.ok) expect(badId.error.code).toBe('INVALID_ID');

    const api = createSettlementJourneyApi(makeHttp());
    await expect(api.followUpReceipt('S-1', { amount: 0 })).rejects.toBeInstanceOf(SettlementApiError);
  });

  it('重复提交（幂等）：相同结算单+金额+备注生成相同幂等键', () => {
    const k1 = buildIdempotencyKey('S-1', 2000, '首款');
    const k2 = buildIdempotencyKey('S-1', 2000, ' 首款 ');
    const k3 = buildIdempotencyKey('S-1', 2000.0, '首款');
    expect(k1).toBe(k2);
    expect(k1).toBe(k3);

    const k4 = buildIdempotencyKey('S-1', 2001, '首款');
    expect(k4).not.toBe(k1);

    const seen = new Set<string>();
    const submit = (id: string, amount: number, note?: string): boolean => {
      const key = buildIdempotencyKey(id, amount, note);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    };
    expect(submit('S-1', 2000, '首款')).toBe(true);
    expect(submit('S-1', 2000, '首款')).toBe(false);
  });

  it('辅助函数：金额格式化与待收金额计算', () => {
    expect(formatMoney(1234.5, 'CNY')).toBe('CNY 1234.50');
    expect(formatMoney(Number.NaN, 'CNY')).toBe('CNY 0.00');
    expect(remainingAmount(makeRow())).toBe(6000);
    expect(remainingAmount(makeRow({ receivedAmount: 20000 }))).toBe(0);
  });
});
