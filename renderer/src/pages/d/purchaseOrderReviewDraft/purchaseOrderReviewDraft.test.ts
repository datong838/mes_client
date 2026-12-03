import { describe, expect, it, vi } from 'vitest';
import {
  amountText,
  createHttpPurchaseApi,
  normalizeRow,
  reviewHint,
  VIEWS,
} from './purchaseOrderReviewDraft.js';

/** 服务端 purchase/orders 的真实一行（金额缺失 + 有行无单价 + 未收货） */
const serverRow = {
  id: '2026110182',
  orderNo: '2026110182',
  statusRaw: '01',
  orderedOn: '2026-11-25 0:00:00',
  headAmount: 0,
  lineCount: 1,
  zeroPriceLines: 1,
  notReceivedLines: 1,
  lastDueDate: '2026-11-30',
  createdBy: '210320018',
};

describe('normalizeRow', () => {
  it('真实一行：日期截到 10 位，缺字段补 0', () => {
    const r = normalizeRow(serverRow);
    expect(r.orderNo).toBe('2026110182');
    expect(r.orderedOn).toBe('2026-11-25');
    expect(r.headAmount).toBe(0);
    expect(r.zeroPriceLines).toBe(1);
    expect(r.lastDueDate).toBe('2026-11-30');
  });

  it('缺字段不抛错', () => {
    const r = normalizeRow({ orderNo: 'X' });
    expect(r.headAmount).toBe(0);
    expect(r.createdBy).toBe('');
    expect(r.orderedOn).toBe('');
  });
});

describe('amountText', () => {
  it('0 显示「未填」而不是 0.00（避免读成这单不要钱）', () => {
    expect(amountText(0)).toBe('未填');
    expect(amountText(13230)).toBe('13230.00');
    expect(amountText(977.45)).toBe('977.45');
  });
});

describe('reviewHint', () => {
  it('有行无单价 → block（成本无法确认，最重要）', () => {
    const h = reviewHint({ headAmount: 0, zeroPriceLines: 3, notReceivedLines: 0, lineCount: 5 });
    expect(h.level).toBe('block');
    expect(h.text).toContain('3 行没填单价');
  });

  it('无单价优先于金额缺失：两者同时存在时报更硬的那条', () => {
    const h = reviewHint({ headAmount: 0, zeroPriceLines: 1, notReceivedLines: 0, lineCount: 1 });
    expect(h.level).toBe('block');
  });

  it('金额缺失但行有价 → warn 需按行核对', () => {
    const h = reviewHint({ headAmount: 0, zeroPriceLines: 0, notReceivedLines: 0, lineCount: 2 });
    expect(h.level).toBe('warn');
    expect(h.text).toContain('按行核对');
  });

  it('整单未收货单独说明', () => {
    const h = reviewHint({ headAmount: 100, zeroPriceLines: 0, notReceivedLines: 2, lineCount: 2 });
    expect(h.text).toBe('整单未收货');
  });

  it('部分未收货给行数', () => {
    const h = reviewHint({ headAmount: 100, zeroPriceLines: 0, notReceivedLines: 1, lineCount: 3 });
    expect(h.text).toBe('1 行未收货');
  });

  it('齐全 → ok', () => {
    const h = reviewHint({ headAmount: 100, zeroPriceLines: 0, notReceivedLines: 0, lineCount: 2 });
    expect(h.level).toBe('ok');
  });
});

describe('VIEWS', () => {
  it('四个视图与后端的 view 参数一致', () => {
    expect(VIEWS.map((v) => v.key)).toEqual(['all', 'zero-head', 'zero-price', 'not-received']);
  });
});

describe('createHttpPurchaseApi', () => {
  it('列表带 view/分页/关键词，summary 透传', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [serverRow],
        total: 3391,
        page: 1,
        pageSize: 20,
        summary: {
          orders: 4069,
          zeroHeadOrders: 3391,
          headFilledOrders: 678,
          headAmountTotal: 13999914.5,
          lineCount: 9209,
          zeroPriceLines: 3556,
          notReceivedLines: 366,
        },
        filters: { view: 'zero-head', keyword: null },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpPurchaseApi('');
    const res = await api.list({ page: 2, pageSize: 20, view: 'zero-head', keyword: '2026 11' });
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('/api/tnet/purchase/orders?');
    expect(url).toContain('view=zero-head');
    expect(url).toContain('page=2');
    expect(url).toContain('keyword=2026+11');
    expect(res.summary.zeroHeadOrders).toBe(3391);
    expect(res.items[0].zeroPriceLines).toBe(1);
    vi.unstubAllGlobals();
  });

  it('明细走 /purchase/orders/{单号}/lines', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        orderNo: '2025030002',
        orderedOn: '2025-03-01',
        createdBy: '210320018',
        statusRaw: '01',
        headAmount: 13230,
        lineAmount: 13230,
        items: [],
        total: 0,
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpPurchaseApi('');
    const d = await api.detail('2025030002');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/tnet/purchase/orders/2025030002/lines');
    expect(d.headAmount).toBe(13230);
    vi.unstubAllGlobals();
  });

  it('明细 404 时把服务端 message 抛出来', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ code: 'NOT_FOUND', message: '采购单 X 不存在' }),
      }),
    );
    const api = createHttpPurchaseApi('');
    await expect(api.detail('X')).rejects.toThrow('采购单 X 不存在');
    vi.unstubAllGlobals();
  });
});
