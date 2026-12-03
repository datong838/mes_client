import { describe, expect, it, vi } from 'vitest';
import {
  checkBalance,
  createHttpBalanceApi,
  kgText,
  monthTendency,
  netText,
  normalizeMonth,
  type MonthFlow,
} from './productFlowBalance.js';

/** 服务端真实汇总（期初 666,954 / 入 22,216,855.85 / 出 21,512,335.85 / 期末 1,371,474） */
const realSummary = {
  totalOpening: 666954,
  totalInflow: 22216855.85,
  totalOutflow: 21512335.85,
  totalClosing: 1371474,
};

describe('kgText', () => {
  it('亿 / 万 / 原值三档', () => {
    expect(kgText(22216855.85)).toBe('2221.69 万');
    expect(kgText(123456789)).toBe('1.23 亿');
    expect(kgText(1371474)).toBe('137.15 万');
    expect(kgText(998.5)).toBe('998.50');
  });
});

describe('netText', () => {
  it('带符号，净增 + / 净耗 −', () => {
    expect(netText(704520)).toBe('+70.45 万');
    expect(netText(-148721.5)).toBe('−14.87 万');
    expect(netText(500)).toBe('+500.00');
    expect(netText(0)).toBe('0.00');
  });
});

describe('checkBalance', () => {
  it('真实数据账平（期初+入-出=期末）', () => {
    const r = checkBalance(realSummary);
    expect(r.ok).toBe(true);
    expect(r.expectedClosing).toBeCloseTo(1371474, 2);
    expect(Math.abs(r.diff)).toBeLessThan(0.01);
  });

  it('差 1 元就判不平，不放过', () => {
    const r = checkBalance({ ...realSummary, totalClosing: realSummary.totalClosing + 1 });
    expect(r.ok).toBe(false);
    expect(r.diff).toBeCloseTo(-1, 2);
  });
});

describe('monthTendency', () => {
  const m = (net: number): MonthFlow => ({
    month: '2026-11',
    inQty: 0,
    outQty: 0,
    inOrders: 0,
    outOrders: 0,
    netQty: net,
  });

  it('区分净增/净耗/持平', () => {
    const t = monthTendency([m(100), m(-50), m(0), m(0.001)]);
    expect(t.up).toBe(1);
    expect(t.down).toBe(1);
    expect(t.flat).toBe(2);
  });
});

describe('normalizeMonth', () => {
  it('真实一月原样映射', () => {
    const r = normalizeMonth({
      month: '2026-11',
      inQty: 849399.7,
      outQty: 757151.68,
      inOrders: 187,
      outOrders: 284,
      netQty: 92248.02,
    });
    expect(r.month).toBe('2026-11');
    expect(r.inQty).toBe(849399.7);
    expect(r.netQty).toBe(92248.02);
  });

  it('缺字段给 0', () => {
    const r = normalizeMonth({ month: '2026-01' });
    expect(r.inQty).toBe(0);
    expect(r.outOrders).toBe(0);
  });
});

describe('createHttpBalanceApi', () => {
  it('命中平衡接口，summary 与 months 透传', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [{ id: 'TOTAL', balanced: true }],
        summary: { ...realSummary, netChange: 704520, skuCount: 585, monthCount: 27, unbalancedCount: 0 },
        months: [{ month: '2026-11', inQty: 849399.7, outQty: 757151.68, inOrders: 187, outOrders: 284, netQty: 92248.02 }],
        note: '期初由期末反推',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpBalanceApi('');
    const res = await api.load();
    expect(fetchMock.mock.calls[0][0]).toBe('/api/tnet/page/product-flow-balance');
    expect(res.summary.totalClosing).toBe(1371474);
    expect(res.months).toHaveLength(1);
    expect(res.months[0].netQty).toBe(92248.02);
    vi.unstubAllGlobals();
  });

  it('HTTP 非 200 抛错', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }));
    const api = createHttpBalanceApi('');
    await expect(api.load()).rejects.toThrow('HTTP 500');
    vi.unstubAllGlobals();
  });
});
