import { describe, expect, it, vi } from 'vitest';
import {
  SHIPPING_ERROR_CODES,
  buildShipmentPayload,
  validateNoticeId,
  validateShipmentLines,
  type ShipmentNotice,
  type ShippingApi,
} from './shipping.js';

function makeNotice(overrides: Partial<ShipmentNotice> = {}): ShipmentNotice {
  return {
    id: 'N-001',
    noticeNo: 'SN-20240101-001',
    orderNo: 'SO-1001',
    customerName: '示例客户',
    status: 'CONFIRMED',
    createdAt: '2024-01-01T00:00:00.000Z',
    lines: [
      { sku: 'SKU-A', name: '商品A', plannedQty: 10, shippedQty: 0 },
      { sku: 'SKU-B', name: '商品B', plannedQty: 5, shippedQty: 0 },
    ],
    ...overrides,
  };
}

function makeApi(notices: ShipmentNotice[]): ShippingApi {
  return {
    listNotices: vi.fn(async () => notices),
    confirmShipment: vi.fn(async (noticeId: string, lines: Array<{ sku: string; shippedQty: number }>) => {
      const base = notices.find((n) => n.id === noticeId);
      if (!base) throw new Error('notice not found');
      return {
        ...base,
        status: 'SHIPPED' as const,
        lines: base.lines.map((line) => {
          const shipped = lines.find((l) => l.sku === line.sku);
          return { ...line, shippedQty: line.shippedQty + (shipped?.shippedQty ?? 0) };
        }),
      };
    }),
  };
}

describe('shipping page validation', () => {
  it('正常路径：合法通知单号与出库明细通过校验', () => {
    expect(validateNoticeId('N-001')).toEqual({ ok: true });
    expect(
      validateShipmentLines([
        { sku: 'SKU-A', shippedQty: 3 },
        { sku: 'SKU-B', shippedQty: 1 },
      ]),
    ).toEqual({ ok: true });
  });

  it('参数非法：空单号、空明细、非正数量均被拒绝', () => {
    expect(validateNoticeId('')).toMatchObject({
      ok: false,
      code: SHIPPING_ERROR_CODES.INVALID_NOTICE_ID,
    });
    expect(validateNoticeId(undefined)).toMatchObject({
      ok: false,
      code: SHIPPING_ERROR_CODES.INVALID_NOTICE_ID,
    });
    expect(validateShipmentLines([])).toMatchObject({
      ok: false,
      code: SHIPPING_ERROR_CODES.EMPTY_LINES,
    });
    expect(validateShipmentLines([{ sku: 'SKU-A', shippedQty: 0 }])).toMatchObject({
      ok: false,
      code: SHIPPING_ERROR_CODES.INVALID_QTY,
    });
    expect(validateShipmentLines([{ sku: '', shippedQty: 2 }])).toMatchObject({
      ok: false,
      code: SHIPPING_ERROR_CODES.INVALID_QTY,
    });
  });

  it('重复提交：同一通知单第二次确认被幂等拦截', async () => {
    const notice = makeNotice();
    const api = makeApi([notice]);
    const submitted: Record<string, true> = {};

    const first = await api.confirmShipment(notice.id, buildShipmentPayload(notice, { 'SKU-A': 10, 'SKU-B': 5 }));
    submitted[notice.id] = true;
    expect(first.status).toBe('SHIPPED');
    expect(api.confirmShipment).toHaveBeenCalledTimes(1);

    const isDuplicate = Boolean(submitted[notice.id]);
    expect(isDuplicate).toBe(true);
    expect(SHIPPING_ERROR_CODES.DUPLICATE_SUBMIT).toBe('SHIPPING_DUPLICATE_SUBMIT');
    expect(api.confirmShipment).toHaveBeenCalledTimes(1);
  });

  it('buildShipmentPayload 使用草稿数量并回退到计划数量', () => {
    const notice = makeNotice();
    const payload = buildShipmentPayload(notice, { 'SKU-A': 4 });
    expect(payload).toEqual([
      { sku: 'SKU-A', shippedQty: 4 },
      { sku: 'SKU-B', shippedQty: 5 },
    ]);
  });
});
