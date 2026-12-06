// @ts-nocheck — 视觉稿移植（八十五节）
import { describe, expect, it, vi } from 'vitest';
import {
  createHttpReceiptApi,
  moneyText,
  normalizeRow,
  qtyText,
  statusLabel,
  supplierLabel,
  VIEWS,
} from './inventory';

/** 服务端 page/inventoryReceipts 的真实一行 */
const serverRow = {
  id: '2026110187',
  receiptNo: '2026110187',
  inDate: '2026-11-26',
  supplierCode: 'XD252',
  supplierName: '昆山秦坤佳印包装材料有限公司',
  warehouse: '020503',
  handler: '180226001',
  createdBy: '180226001',
  statusRaw: '01',
  docType: '0',
  sourceRaw: '01',
  isReturn: false,
  lineCount: 6,
  qty: 13200,
  amount: 14839,
};

describe('normalizeRow', () => {
  it('真实一行原样映射', () => {
    const r = normalizeRow(serverRow);
    expect(r.receiptNo).toBe('2026110187');
    expect(r.inDate).toBe('2026-11-26');
    expect(r.supplierName).toBe('昆山秦坤佳印包装材料有限公司');
    expect(r.lineCount).toBe(6);
    expect(r.amount).toBe(14839);
    expect(r.isReturn).toBe(false);
  });

  it('缺字段给安全默认', () => {
    const r = normalizeRow({ receiptNo: 'X' });
    expect(r.amount).toBe(0);
    expect(r.supplierName).toBe('');
    expect(r.isReturn).toBe(false);
    expect(r.id).toBe('X');
  });
});

describe('moneyText', () => {
  it('亿/万/元三档，量级一眼可读', () => {
    expect(moneyText(198410174.31)).toBe('1.98 亿');
    expect(moneyText(1234500)).toBe('123.45 万');
    expect(moneyText(14839)).toBe('1.48 万');
    expect(moneyText(998)).toBe('998.00');
    expect(moneyText(0)).toBe('0.00');
  });
});

describe('qtyText', () => {
  it('大数量转万，小数量保留两位', () => {
    expect(qtyText(22216855.85)).toBe('2221.69 万');
    expect(qtyText(13200)).toBe('1.32 万');
    expect(qtyText(7)).toBe('7.00');
  });
});

describe('supplierLabel', () => {
  it('优先名称，其次代码，最后提示', () => {
    expect(supplierLabel({ supplierName: '盛一包装', supplierCode: 'XD044' })).toBe('盛一包装');
    expect(supplierLabel({ supplierName: '', supplierCode: 'XD044' })).toBe('XD044');
    expect(supplierLabel({ supplierName: '', supplierCode: '' })).toBe('（无供应商）');
  });
});

describe('statusLabel', () => {
  it('不硬翻成"已入库"，标出原码', () => {
    expect(statusLabel('01')).toBe('01（已记账）');
    expect(statusLabel('')).toBe('—');
    expect(statusLabel('02')).toBe('02');
  });
});

describe('VIEWS', () => {
  it('四个视图与后端 view 一致', () => {
    expect(VIEWS.map((v) => v.key)).toEqual(['all', 'return', 'multiple', 'no-amount']);
  });
});

describe('createHttpReceiptApi', () => {
  it('列表带 view/分页/关键词，summary 透传', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [serverRow],
        total: 4610,
        page: 1,
        pageSize: 20,
        summary: {
          orders: 4610,
          lines: 9808,
          amountTotal: 198410174.31,
          qtyTotal: 22216855.85,
          suppliers: 192,
          returnedOrders: 4,
        },
        filters: { view: 'all', keyword: null },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpReceiptApi('');
    const res = await api.list({ page: 2, pageSize: 20, view: 'return', keyword: '盛一' });
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('/api/tnet/page/inventoryReceipts?');
    expect(url).toContain('view=return');
    expect(url).toContain('page=2');
    expect(res.summary.orders).toBe(4610);
    expect(res.summary.returnedOrders).toBe(4);
    vi.unstubAllGlobals();
  });

  it('明细走 /{单号}/lines', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        receiptNo: '2024090001',
        inDate: '2024-09-09',
        supplierCode: 'XD044',
        warehouse: '020503',
        handler: '180226001',
        headAmount: 525,
        lineAmount: 525,
        items: [],
        total: 0,
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpReceiptApi('');
    const d = await api.detail('2024090001');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/tnet/page/inventoryReceipts/2024090001/lines');
    expect(d.headAmount).toBe(525);
    vi.unstubAllGlobals();
  });

  it('明细 404 抛服务端 message', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ code: 'NOT_FOUND', message: '入库单 X 不存在' }),
      }),
    );
    const api = createHttpReceiptApi('');
    await expect(api.detail('X')).rejects.toThrow('入库单 X 不存在');
    vi.unstubAllGlobals();
  });
});
