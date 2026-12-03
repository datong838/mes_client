import { describe, expect, it, vi } from 'vitest';
import {
  createHttpOrderLinkApi,
  customerText,
  normalizeRow,
  overdueDays,
  segmentLabel,
} from './reviewOrderWalkthrough.js';

/** 服务端 page/orderLinkAudit 的真实一行（未启动单，交期取老库） */
const serverRow = {
  orderNo: '2024100849',
  customerCode: '0012',
  customerName: '昆山皇田汽车配件工业有限公司',
  customerOrderNo: 'HT-24072501',
  orderedOn: '2024-07-25',
  dueOn: '2024-08-01',
  segment: 'not-started',
  lineCount: 1,
  orderedQty: 50,
  plannedQty: 0,
  productionOrders: 0,
  deliveries: 0,
  shippedKg: 0,
};

describe('normalizeRow', () => {
  it('真实一行原样映射，日期只留 10 位', () => {
    const row = normalizeRow(serverRow);
    expect(row.orderNo).toBe('2024100849');
    expect(row.customerName).toBe('昆山皇田汽车配件工业有限公司');
    expect(row.dueOn).toBe('2024-08-01');
    expect(row.segment).toBe('not-started');
    expect(row.orderedQty).toBe(50);
  });

  it('带时分秒的日期被截断到日', () => {
    expect(normalizeRow({ ...serverRow, dueOn: '2024-08-01 0:00:00' }).dueOn).toBe('2024-08-01');
  });

  it('未知 segment 不猜，落到安全值；已知值保留', () => {
    expect(normalizeRow({ ...serverRow, segment: 'weird' }).segment).toBe('shipped');
    expect(normalizeRow({ ...serverRow, segment: 'in-production' }).segment).toBe('in-production');
  });

  it('缺字段给 0 / 空串，不抛错', () => {
    const row = normalizeRow({ orderNo: 'X' });
    expect(row.orderedQty).toBe(0);
    expect(row.customerName).toBe('');
    expect(row.dueOn).toBe('');
  });
});

describe('segmentLabel', () => {
  it('三段落给中文', () => {
    expect(segmentLabel('not-started')).toBe('未启动');
    expect(segmentLabel('in-production')).toBe('在产未发');
    expect(segmentLabel('shipped')).toBe('已发货');
  });
});

describe('customerText', () => {
  it('优先名称，其次代号，最后括号说明', () => {
    expect(customerText({ customerName: '皇田', customerCode: '0012' })).toBe('皇田');
    expect(customerText({ customerName: '', customerCode: '0012' })).toBe('0012');
    expect(customerText({ customerName: '', customerCode: '' })).toBe('（无客户）');
  });
});

describe('overdueDays', () => {
  const today = new Date('2026-12-04T03:00:00');

  it('真实逾期天数', () => {
    // 2024-08-01 → 2026-12-04 = 855 天
    expect(overdueDays('2024-08-01', today)).toBe(855);
  });

  it('未到期返回 null，不返回负数', () => {
    expect(overdueDays('2026-12-10', today)).toBeNull();
  });

  it('占位/脏日期一律不给数（避免 4 万天这种假值）', () => {
    expect(overdueDays('1900-01-01', today)).toBeNull();
    expect(overdueDays('2000-01-01', today)).toBeNull();
    expect(overdueDays('', today)).toBeNull();
    expect(overdueDays('2024/08/01', today)).toBeNull();
    expect(overdueDays('abc', today)).toBeNull();
  });
});

describe('createHttpOrderLinkApi', () => {
  it('分页与分段参数拼对，空关键词不传', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [],
        summary: { total: 11150, notStarted: 290, inProduction: 691, shipped: 10169 },
        total: 0,
        page: 1,
        pageSize: 20,
        filters: { segment: 'not-started', keyword: null },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpOrderLinkApi('');
    const res = await api.list({ page: 1, pageSize: 20, segment: 'not-started' });
    expect(fetchMock.mock.calls[0][0]).toBe(
      '/api/tnet/page/orderLinkAudit?page=1&pageSize=20&segment=not-started',
    );
    expect(res.summary.notStarted).toBe(290);
    expect(res.summary.total).toBe(11150);
    vi.unstubAllGlobals();
  });

  it('关键词做 URL 编码', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [], summary: {}, total: 0, page: 1, pageSize: 20 }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpOrderLinkApi('');
    await api.list({ page: 2, pageSize: 20, segment: 'shipped', keyword: '2024 100' });
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('page=2');
    expect(url).toContain('keyword=2024+100');
    vi.unstubAllGlobals();
  });

  it('HTTP 非 200 抛错，不当空列表', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }));
    const api = createHttpOrderLinkApi('');
    await expect(api.list({ page: 1, pageSize: 20, segment: 'all' })).rejects.toThrow('HTTP 500');
    vi.unstubAllGlobals();
  });
});
