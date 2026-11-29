import { describe, expect, it, vi } from 'vitest';
import type {
  ForeignCurrencyMatchApi,
  ForeignCurrencyReceipt,
  MatchCandidate,
  MatchResult,
} from './foreignCurrencyMatch.js';

const receipt: ForeignCurrencyReceipt = {
  id: 'R-1',
  receiptNo: 'RC202401001',
  customerName: 'ACME Corp',
  currency: 'USD',
  amount: 1000,
  exchangeRate: 7.1,
  baseAmount: 7100,
  receiptDate: '2024-01-10',
  status: 'OPEN',
};

const candidate: MatchCandidate = {
  id: 'C-1',
  receiptId: 'R-1',
  invoiceNo: 'INV-001',
  currency: 'USD',
  invoiceAmount: 600,
  matchedAmount: 100,
  invoiceDate: '2024-01-05',
};

function createApi(overrides: Partial<ForeignCurrencyMatchApi> = {}): ForeignCurrencyMatchApi {
  return {
    listReceipts: vi.fn(async () => [receipt]),
    listCandidates: vi.fn(async () => [candidate]),
    submitMatch: vi.fn(
      async (): Promise<MatchResult> => ({
        receiptId: 'R-1',
        matchedTotal: 500,
        remaining: 500,
        status: 'PARTIAL',
      }),
    ),
    ...overrides,
  };
}

describe('foreignCurrencyMatch api contract', () => {
  it('正常路径：查询收款单并返回列表', async () => {
    const api = createApi();
    const rows = await api.listReceipts({ keyword: 'ACME', currency: 'USD' });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.receiptNo).toBe('RC202401001');
    expect(api.listReceipts).toHaveBeenCalledWith({ keyword: 'ACME', currency: 'USD' });
  });

  it('参数非法：币种不在允许集合时服务端返回错误码', async () => {
    const api = createApi({
      listReceipts: vi.fn(async () => {
        const err = new Error('币种非法') as Error & { code: string };
        err.code = 'INVALID_CURRENCY';
        throw err;
      }),
    });
    await expect(api.listReceipts({ currency: 'XXX' })).rejects.toMatchObject({
      code: 'INVALID_CURRENCY',
    });
  });

  it('重复提交（幂等）：相同候选重复提交返回一致结果', async () => {
    const api = createApi();
    const payload = { receiptId: 'R-1', candidateIds: ['C-1'] };
    const first = await api.submitMatch(payload);
    const second = await api.submitMatch(payload);
    expect(second).toEqual(first);
    expect(api.submitMatch).toHaveBeenCalledTimes(2);
  });

  it('候选列表：按收款单返回可核销发票', async () => {
    const api = createApi();
    const rows = await api.listCandidates('R-1');
    expect(rows[0]?.invoiceNo).toBe('INV-001');
    expect(rows[0]?.invoiceAmount - (rows[0]?.matchedAmount ?? 0)).toBe(500);
  });
});
