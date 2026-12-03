import { describe, expect, it, vi } from 'vitest';
import {
  ErrorCodes,
  createHttpClient,
  normalizeRow,
  parsePage,
  type HttpClient,
} from './productionShortageReview.js';

/** 服务端 production/shortage-review 的真实行（状态小写，规格/牌号/需求日期都已带上） */
const serverRow = {
  id: '050831',
  workOrderNo: '2026110199',
  lineCode: '',
  materialCode: '050831',
  materialName: '',
  spec: 'φ180*150',
  grade: '6063-T5',
  requiredAt: '2026-11-20',
  requiredQty: 120,
  availableQty: 0,
  shortageQty: 120,
  status: 'open',
};

describe('normalizeRow', () => {
  it('正常路径：小写状态被识别为 open，不会全变待确认', () => {
    const row = normalizeRow(serverRow);
    expect(row.status).toBe('open');
    expect(row.materialCode).toBe('050831');
    expect(row.spec).toBe('φ180*150');
    expect(row.grade).toBe('6063-T5');
    expect(row.requiredAt).toBe('2026-11-20');
    expect(row.boundOrderNo).toBe('2026110199');
  });

  it('状态 acked / closed 正确识别', () => {
    expect(normalizeRow({ ...serverRow, status: 'acked' }).status).toBe('acked');
    expect(normalizeRow({ ...serverRow, status: 'closed' }).status).toBe('closed');
  });

  it('大写老数据也兼容', () => {
    expect(normalizeRow({ ...serverRow, status: 'ACKED' }).status).toBe('acked');
  });

  it('未知状态退回 open（宁可提示待确认，不假装已处理）', () => {
    expect(normalizeRow({ ...serverRow, status: 'weird' }).status).toBe('open');
    expect(normalizeRow({ ...serverRow, status: undefined }).status).toBe('open');
  });

  it('缺 shortageQty 时按 需求−可用 计算，负值不收', () => {
    const r = normalizeRow({ ...serverRow, shortageQty: undefined, requiredQty: 10, availableQty: 3 });
    expect(r.shortageQty).toBe(7);
    const neg = normalizeRow({ ...serverRow, shortageQty: undefined, requiredQty: 3, availableQty: 10 });
    expect(neg.shortageQty).toBe(0);
  });
});

describe('parsePage', () => {
  const payload = {
    items: [serverRow],
    total: 2599,
    page: 1,
    pageSize: 20,
    summary: { total: 2599, openCount: 2590, ackedCount: 9, closedCount: 0, totalShortageQty: 12345.6 },
    note: '可用量 = 入库 - 出库',
  };

  it('正常路径：用服务端 summary（全量口径），不按当前页重算', () => {
    const page = parsePage(payload);
    expect(page.items).toHaveLength(1);
    expect(page.total).toBe(2599);
    expect(page.summary.openCount).toBe(2590);
    expect(page.summary.totalShortageQty).toBe(12345.6);
    expect(page.note).toContain('入库');
  });

  it('参数非法：缺 items 抛 BAD_PAYLOAD', () => {
    try {
      parsePage({ total: 0 });
      throw new Error('should not reach');
    } catch (e) {
      expect((e as { code?: string }).code).toBe(ErrorCodes.BAD_PAYLOAD);
    }
  });
});

describe('createHttpClient', () => {
  it('把裸 JSON 交给调用方（由 asResult 统一成信封语义）', async () => {
    const fake = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ items: [] }) });
    const original = globalThis.fetch;
    globalThis.fetch = fake as unknown as typeof fetch;
    try {
      const client: HttpClient = createHttpClient('');
      const raw = await client.get('/api/tnet/production/shortage-review', { page: '1' });
      expect(raw).toEqual({ items: [] });
      expect(String(fake.mock.calls[0]?.[0])).toContain('page=1');
    } finally {
      globalThis.fetch = original;
    }
  });

  it('HTTP 失败抛带 code 的错误', async () => {
    const fake = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    const original = globalThis.fetch;
    globalThis.fetch = fake as unknown as typeof fetch;
    try {
      const client = createHttpClient('');
      await expect(client.get('/x')).rejects.toMatchObject({ code: ErrorCodes.HTTP });
    } finally {
      globalThis.fetch = original;
    }
  });
});
