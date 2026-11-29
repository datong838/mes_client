import { describe, expect, it, vi } from 'vitest';
import {
  computeSummary,
  createHttpClient,
  ErrorCodes,
  normalizeRow,
  validateAckId,
  validateQuery,
  type HttpClient,
  type ShortageRow,
} from './productionShortageReview.js';

function makeRow(over: Partial<ShortageRow> & { id: string }): ShortageRow {
  return normalizeRow(over);
}

describe('validateQuery', () => {
  it('正常路径：合法查询参数被 trim 并保留', () => {
    const res = validateQuery({ workOrderNo: ' WO-001 ', lineCode: ' L1 ', status: 'OPEN' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({ workOrderNo: 'WO-001', lineCode: 'L1', status: 'OPEN' });
    }
  });

  it('参数非法：status 不在枚举内返回错误码', () => {
    const res = validateQuery({ status: 'BAD' as unknown as 'OPEN' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.INVALID_QUERY);
  });

  it('参数非法：workOrderNo 超长返回错误码', () => {
    const res = validateQuery({ workOrderNo: 'x'.repeat(65) });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.INVALID_QUERY);
  });

  it('重复提交：空字符串字段被忽略，不产生重复键', () => {
    const res = validateQuery({ workOrderNo: '   ', lineCode: '' });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data).toEqual({});
  });
});

describe('validateAckId', () => {
  it('正常路径：合法 id 通过', () => {
    const res = validateAckId('SR-1001');
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data).toBe('SR-1001');
  });

  it('参数非法：空 id 返回错误码', () => {
    const res = validateAckId('   ');
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.INVALID_ID);
  });

  it('参数非法：含非法字符的 id 返回错误码', () => {
    const res = validateAckId('SR/1001?x=1');
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.INVALID_ID);
  });
});

describe('normalizeRow / computeSummary', () => {
  it('正常路径：缺口量按需求-可用推导', () => {
    const row = makeRow({ id: 'a', requiredQty: 10, availableQty: 4 });
    expect(row.shortageQty).toBe(6);
    expect(row.status).toBe('OPEN');
  });

  it('参数非法：未知状态回落为 OPEN', () => {
    const row = makeRow({ id: 'b', status: 'UNKNOWN' as unknown as 'OPEN' });
    expect(row.status).toBe('OPEN');
  });

  it('重复提交：汇总统计按状态计数且缺口量累加', () => {
    const rows = [
      makeRow({ id: '1', requiredQty: 5, availableQty: 1, status: 'OPEN' }),
      makeRow({ id: '2', requiredQty: 5, availableQty: 5, status: 'ACKED' }),
      makeRow({ id: '3', requiredQty: 3, availableQty: 0, status: 'CLOSED' }),
    ];
    const s = computeSummary(rows);
    expect(s.total).toBe(3);
    expect(s.openCount).toBe(1);
    expect(s.ackedCount).toBe(1);
    expect(s.closedCount).toBe(1);
    expect(s.totalShortageQty).toBe(4 + 0 + 3);
  });
});

describe('createHttpClient（真实 HTTP 语义，不 mock 业务）', () => {
  it('正常路径：GET 拼接查询串并解析 JSON', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      expect(url).toBe('/api/tnet/production/shortage-review?workOrderNo=WO-1&status=OPEN');
      return new Response(JSON.stringify({ items: [{ id: 'x', requiredQty: 2, availableQty: 0 }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);
    const client: HttpClient = createHttpClient('');
    const res = await client.get<{ items: Array<{ id: string }> }>('/api/tnet/production/shortage-review', {
      workOrderNo: 'WO-1',
      status: 'OPEN',
      lineCode: undefined,
    });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.items[0]?.id).toBe('x');
    vi.unstubAllGlobals();
  });

  it('参数非法：HTTP 非 2xx 返回 E_HTTP', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 500 })));
    const client = createHttpClient('');
    const res = await client.post('/api/tnet/production/shortage-review/x/ack', { id: 'x' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.HTTP);
    vi.unstubAllGlobals();
  });

  it('重复提交：网络异常返回 E_NETWORK 且不抛异常', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('boom');
      }),
    );
    const client = createHttpClient('');
    const res = await client.post('/api/tnet/production/shortage-review/x/ack', { id: 'x' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.NETWORK);
    vi.unstubAllGlobals();
  });
});
