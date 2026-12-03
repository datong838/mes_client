import { describe, expect, it, vi } from 'vitest';
import {
  computeChangeImpact,
  createHttpTraceApi,
  validateOrderNo,
  verdictLabel,
  verdictTone,
  type OrderTracePayload,
} from './orderChangePreview.js';

const baseTrace = (over: Partial<OrderTracePayload> = {}): OrderTracePayload => ({
  orderNo: '2026110831',
  order: {
    orderNo: '2026110831',
    orderedOn: '2026-11-26',
    dueOn: '2026-12-18',
    status: 'draft',
    customerCode: '33',
    customerName: '昆山誉球模塑有限公司',
    customerMissing: false,
  },
  lines: { count: 2, qty: 775, priced: 2 },
  production: { orders: 0, operations: 0, plannedQty: 0 },
  delivery: { deliveries: 0, lines: 0, weightKg: 0 },
  settlement: { count: 0 },
  ...over,
});

describe('computeChangeImpact', () => {
  it('无任何下游记录 → 可自由修改，且不列牵连', () => {
    const r = computeChangeImpact(baseTrace());
    expect(r.verdict).toBe('free');
    expect(r.qtyEditable).toBe(true);
    expect(r.dueEditable).toBe(true);
    expect(r.affected).toHaveLength(0);
    expect(r.reasons[0]).toContain('没有任何下游记录');
  });

  it('已下推工单 → 可改但需同步排产；数量仍可改', () => {
    const r = computeChangeImpact(
      baseTrace({ production: { orders: 1, operations: 1, plannedQty: 5068 } }),
    );
    expect(r.verdict).toBe('careful');
    expect(r.qtyEditable).toBe(true);
    expect(r.dueEditable).toBe(true);
    expect(r.affected[0].name).toBe('生产工单');
    expect(r.reasons.join()).toContain('同步改工单');
  });

  it('已发货 → 数量不可改（已发部分退不回），交期仍可改', () => {
    const r = computeChangeImpact(
      baseTrace({ delivery: { deliveries: 2, lines: 3, weightKg: 1200.5 } }),
    );
    expect(r.qtyEditable).toBe(false);
    expect(r.dueEditable).toBe(true);
    expect(r.verdict).toBe('careful');
    expect(r.reasons.join()).toContain('只能加不能减');
  });

  it('已结算 → 基本不可改，数量与交期都受限', () => {
    const r = computeChangeImpact(baseTrace({ settlement: { count: 1 } }));
    expect(r.verdict).toBe('restricted');
    expect(r.qtyEditable).toBe(false);
    expect(r.dueEditable).toBe(false);
    expect(r.affected.map((a) => a.name)).toContain('结算记录');
  });

  it('三段齐全时把三条理由都摊出来，不合并成一句话', () => {
    const r = computeChangeImpact(
      baseTrace({
        production: { orders: 2, operations: 5, plannedQty: 900 },
        delivery: { deliveries: 1, lines: 2, weightKg: 300 },
        settlement: { count: 3 },
      }),
    );
    expect(r.reasons).toHaveLength(3);
    expect(r.affected).toHaveLength(3);
    expect(r.verdict).toBe('restricted');
  });
});

describe('verdictLabel / verdictTone', () => {
  it('三档文案与色调', () => {
    expect(verdictLabel('free')).toBe('可自由修改');
    expect(verdictLabel('careful')).toBe('可改，需同步下游');
    expect(verdictLabel('restricted')).toBe('基本不可改');
    expect(verdictTone('free')).toBe('ok');
    expect(verdictTone('careful')).toBe('warn');
    expect(verdictTone('restricted')).toBe('plain');
  });
});

describe('validateOrderNo', () => {
  it('空与非法格式要拒', () => {
    expect(validateOrderNo('')).toBe('订单号不能为空');
    expect(validateOrderNo('   ')).toBe('订单号不能为空');
    expect(validateOrderNo('ab')).toBe('订单号格式不合法');
    expect(validateOrderNo('2026 110831')).toBe('订单号格式不合法');
  });

  it('真实老库单号通过', () => {
    expect(validateOrderNo('2026110831')).toBeNull();
    expect(validateOrderNo('XS-230131')).toBeNull();
  });
});

describe('createHttpTraceApi', () => {
  it('单号做 URL 编码，命中 orderTrace', async () => {
    const payload = baseTrace();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => payload });
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpTraceApi('');
    const res = await api.load('2026110831');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/tnet/page/orderTrace?orderNo=2026110831');
    expect(res.order.customerName).toBe('昆山誉球模塑有限公司');
    vi.unstubAllGlobals();
  });

  it('订单不存在时把服务端 message 抛出来（不是空白页）', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ code: 'ORDER_NOT_FOUND', message: '订单 9999999999 不存在' }),
      }),
    );
    const api = createHttpTraceApi('');
    await expect(api.load('9999999999')).rejects.toThrow('订单 9999999999 不存在');
    vi.unstubAllGlobals();
  });
});
