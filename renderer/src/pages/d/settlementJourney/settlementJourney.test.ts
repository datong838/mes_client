import { describe, it, expect, vi } from 'vitest';
import {
  createSettlementJourneyApi,
  validateQuery,
  validateFollowUp,
  buildIdempotencyKey,
  formatMoney,
  remainingAmount,
  normalizeSettlementRow,
  type HttpClient,
  type SettlementRow,
} from './settlementJourney.js';

/**
 * 2026-12-05：整组用例随页面重写。原因是旧断言把「合同/已收/状态」这套后端不存在的模型
 * 写成了契约（真实接口是结算单/已开票/未开票 + follow-up 跟进记录）。
 */
function makeRow(overrides: Partial<SettlementRow> = {}): SettlementRow {
  return {
    id: '2026020002',
    settlementNo: '2026020002',
    customerCode: '27',
    settledOn: '2026-02-06 0:00:00',
    totalAmount: 45376.2,
    totalQtyKg: 1378.62,
    invoicedAmount: 0,
    uninvoicedAmount: 45376.2,
    currency: '人民币',
    payDate: '2026-02-06 0:00:00',
    sourceType: '0',
    lineCount: 9,
    sourceBills: ['2025120282'],
    followUp: null,
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeRow()], total: 1, page: 1, pageSize: 20 })),
    post: vi.fn(async () => ({ note: '承诺 12/20 前付 50%', promisedDate: '2026-12-20', channel: 'phone' })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('settlementJourney api', () => {
  it('正常路径：列表查询与跟进调用真 API 路径', async () => {
    const http = makeHttp();
    const api = createSettlementJourneyApi(http);

    const list = await api.listSettlements({ page: 1, pageSize: 20, keyword: '202602' });
    expect(list.items).toHaveLength(1);
    expect(list.items[0]?.settlementNo).toBe('2026020002');
    expect(http.get).toHaveBeenCalledWith('/api/tnet/page/settlementJourney', {
      keyword: '202602',
      page: 1,
      pageSize: 20,
    });

    const follow = await api.followUp('2026020002', { note: '承诺 12/20 前付 50%', promisedDate: '2026-12-20' });
    expect(follow.promisedDate).toBe('2026-12-20');
    expect(http.post).toHaveBeenCalledWith('/api/tnet/page/settlementJourney/2026020002/follow-up', {
      note: '承诺 12/20 前付 50%',
      promisedDate: '2026-12-20',
      channel: 'phone',
    });
  });

  it('参数非法：分页参数越界返回错误码', () => {
    const badPage = validateQuery({ page: 0, pageSize: 20 });
    expect(badPage.ok).toBe(false);
    if (!badPage.ok) expect(badPage.error.code).toBe('INVALID_PAGE');

    const badSize = validateQuery({ page: 1, pageSize: 500 });
    expect(badSize.ok).toBe(false);
    if (!badSize.ok) expect(badSize.error.code).toBe('INVALID_PAGE_SIZE');

    expect(validateQuery({ page: 1, pageSize: 20 }).ok).toBe(true);
  });

  it('参数非法：跟进备注过短 / 日期格式错', () => {
    const short = validateFollowUp({ note: '好' });
    expect(short.ok).toBe(false);
    if (!short.ok) expect(short.error.code).toBe('INVALID_NOTE');

    const badDate = validateFollowUp({ note: '客户承诺下周付款', promisedDate: '2026/12/20' });
    expect(badDate.ok).toBe(false);
    if (!badDate.ok) expect(badDate.error.code).toBe('INVALID_DATE');

    expect(validateFollowUp({ note: '客户承诺 12/20 前付', promisedDate: '2026-12-20' }).ok).toBe(true);
  });

  it('幂等：同结算单 + 同备注生成相同键', () => {
    expect(buildIdempotencyKey('2026020002', '客户承诺付款')).toBe(
      buildIdempotencyKey('2026020002', '  客户承诺付款  '),
    );
    expect(buildIdempotencyKey('2026020002', 'A')).not.toBe(buildIdempotencyKey('2026020003', 'A'));
  });

  it('辅助函数：金额格式化与待收口径取未开票金额', () => {
    const row = makeRow();
    expect(formatMoney(45376.2, '人民币')).toContain('45,376.20');
    expect(remainingAmount(row)).toBe(45376.2);
    expect(remainingAmount(makeRow({ uninvoicedAmount: 0 }))).toBe(0);
  });

  it('归一：真实响应形状（结算单/客户编码/已开票/未开票/followUp=null）', () => {
    const row = normalizeSettlementRow({
      id: '2026020002',
      settlementNo: '2026020002',
      customerCode: '27',
      settledOn: '2026-02-06 0:00:00',
      totalAmount: 45376.2,
      totalQtyKg: 1378.62,
      invoicedAmount: 0,
      uninvoicedAmount: 45376.2,
      currency: '人民币',
      payDate: '2026-02-06 0:00:00',
      sourceType: '0',
      lineCount: 9,
      sourceBills: ['2025120282'],
      followUp: null,
    });
    expect(row.settlementNo).toBe('2026020002');
    expect(row.invoicedAmount).toBe(0);
    expect(row.uninvoicedAmount).toBe(45376.2);
    expect(row.followUp).toBeNull();
    expect(row.sourceBills).toEqual(['2025120282']);
  });

  it('归一：跟进记录存在时透出备注与承诺日', () => {
    const row = normalizeSettlementRow({
      ...makeRow(),
      followUp: { note: '已电话沟通', promisedDate: '2026-12-20', channel: 'phone', at: '2026-12-05' },
    });
    expect(row.followUp?.note).toBe('已电话沟通');
    expect(row.followUp?.promisedDate).toBe('2026-12-20');
  });
});
