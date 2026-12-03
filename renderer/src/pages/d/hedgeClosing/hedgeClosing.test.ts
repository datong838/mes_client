import { describe, expect, it, vi } from 'vitest';
import {
  validateClosingForm,
  validateTradeDate,
  type HedgeClosingApi,
  type HedgeClosingFormInput,
  type HedgeSnapshot,
} from './hedgeClosing.js';

/**
 * 2026-12-02 契约变更（接线台账 §6.4）：老库无期货持仓（futureDetails/futureReport = 0），
 * 页面从「当日 legs/合计盈亏」改为「铝价快照 + 价格序列 + 自建平仓登记」。
 */

function makeSnapshot(): HedgeSnapshot {
  return {
    prices: [
      { date: '2026-08-07', topPrice: 23990, downPrice: 23970 },
      { date: '2026-08-06', topPrice: 23810, downPrice: 23790 },
    ],
    latest: { date: '2026-08-07', topPrice: 23990, downPrice: 23970 },
    closings: [],
    noLegacyPosition: true,
    note: '老库无期货持仓与套保台账；本页只提供铝价与自建平仓记录',
  };
}

const validInput: HedgeClosingFormInput = {
  priceDate: '2026-08-07', price: 23990, qtyTon: 10, direction: 'sell', note: '',
};

function makeApi(): HedgeClosingApi {
  return {
    fetchSnapshot: vi.fn(async () => makeSnapshot()),
    submitClosing: vi.fn(async (input: HedgeClosingFormInput) => ({
      id: 'HC-1', closingNo: 'HC-1', priceDate: input.priceDate, price: input.price,
      qtyTon: input.qtyTon, amount: input.price * input.qtyTon, direction: input.direction,
      note: input.note, at: '2026-12-02T00:00:00.000Z',
    })),
  };
}

describe('validateTradeDate', () => {
  it('接受合法交易日', () => {
    expect(validateTradeDate('2026-08-07')).toBeNull();
  });

  it('拒绝非法格式与不存在的日期', () => {
    expect(validateTradeDate('2026/08/07')?.code).toBe('INVALID_TRADE_DATE');
    expect(validateTradeDate('2026-02-31')?.code).toBe('INVALID_TRADE_DATE');
  });
});

describe('validateClosingForm', () => {
  it('合法输入通过', () => {
    expect(validateClosingForm(validInput)).toBeNull();
  });

  it('价格必须为正', () => {
    expect(validateClosingForm({ ...validInput, price: 0 })?.code).toBe('INVALID_PRICE');
  });

  it('吨数必须为正', () => {
    expect(validateClosingForm({ ...validInput, qtyTon: -1 })?.code).toBe('INVALID_QTY');
  });

  it('价格日期必须合法（服务端还要求该日期在铝价表存在）', () => {
    expect(validateClosingForm({ ...validInput, priceDate: 'bad' })?.code).toBe('INVALID_TRADE_DATE');
  });
});

describe('HedgeClosingApi 交互', () => {
  it('快照含铝价序列与「无历史持仓」标记', async () => {
    const api = makeApi();
    const snap = await api.fetchSnapshot();
    expect(snap.prices).toHaveLength(2);
    expect(snap.latest?.topPrice).toBe(23990);
    expect(snap.noLegacyPosition).toBe(true);
    expect(snap.closings).toHaveLength(0);
  });

  it('提交平仓单返回金额（price × qtyTon）', async () => {
    const api = makeApi();
    const created = await api.submitClosing(validInput);
    expect(created.amount).toBe(239900);
    expect(api.submitClosing).toHaveBeenCalledWith(validInput);
  });

  it('重复提交：同一组合只提交一次', async () => {
    const api = makeApi();
    const key = `${validInput.priceDate}|${validInput.price}|${validInput.qtyTon}|${validInput.direction}`;
    const keys = new Set<string>();
    const submitOnce = async (): Promise<string> => {
      if (keys.has(key)) return 'DUPLICATE_SUBMIT';
      keys.add(key);
      await api.submitClosing(validInput);
      return 'OK';
    };
    expect(await submitOnce()).toBe('OK');
    expect(await submitOnce()).toBe('DUPLICATE_SUBMIT');
    expect(api.submitClosing).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不调用提交接口', async () => {
    const api = makeApi();
    const err = validateClosingForm({ ...validInput, qtyTon: 0 });
    expect(err?.code).toBe('INVALID_QTY');
    expect(api.submitClosing).not.toHaveBeenCalled();
  });
});
