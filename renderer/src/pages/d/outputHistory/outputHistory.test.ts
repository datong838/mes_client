import { describe, expect, it, vi } from 'vitest';
import {
  OutputHistoryError,
  createHttpOutputHistoryApi,
  validateQuery,
  type OutputHistoryPage,
  type OutputHistoryRecord,
} from './outputHistory.js';

function makeRecord(overrides: Partial<OutputHistoryRecord> = {}): OutputHistoryRecord {
  return {
    id: 'r1',
    reportDate: '2024-05-01',
    reportNo: 'DR-20240501-001',
    lineCode: 'L01',
    productCode: 'P001',
    productName: '螺栓',
    outputQty: 1200,
    unit: '件',
    status: 'generated',
    generatedAt: '2024-05-01T08:00:00Z',
    generatedBy: 'alice',
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('validateQuery', () => {
  it('正常路径：补全默认值并裁剪关键字', () => {
    const q = validateQuery({ keyword: '  DR-001  ' });
    expect(q).toEqual({ keyword: 'DR-001', status: 'all', page: 1, pageSize: 20 });
  });

  it('参数非法：page/pageSize/status 越界抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(OutputHistoryError);
    expect(() => validateQuery({ pageSize: 500 })).toThrowError(/pageSize/);
    expect(() => validateQuery({ status: 'bad' as never })).toThrowError(/非法状态/);
    try {
      validateQuery({ page: -1 });
    } catch (err) {
      expect((err as OutputHistoryError).code).toBe('INVALID_QUERY');
    }
  });

  it('重复提交：相同查询参数校验结果稳定（幂等）', () => {
    const a = validateQuery({ keyword: 'X', status: 'failed', page: 2, pageSize: 10 });
    const b = validateQuery({ keyword: 'X', status: 'failed', page: 2, pageSize: 10 });
    expect(a).toEqual(b);
  });
});

describe('createHttpOutputHistoryApi', () => {
  it('正常路径：请求真 API 路径并解析分页结果', async () => {
    const payload: OutputHistoryPage = {
      items: [makeRecord()],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const fetchImpl = vi.fn(async () => jsonResponse(payload));
    const api = createHttpOutputHistoryApi('http://localhost:3000/', fetchImpl as unknown as typeof fetch);
    const result = await api.page({ keyword: 'DR', status: 'generated', page: 1, pageSize: 20 });
    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
    const calledUrl = String((fetchImpl.mock.calls[0] as unknown[])[0]);
    expect(calledUrl).toContain('/api/tnet/page/outputHistory?');
    expect(calledUrl).toContain('keyword=DR');
    expect(calledUrl).toContain('status=generated');
  });

  it('参数非法：不发起请求直接抛 INVALID_QUERY', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ items: [] }));
    const api = createHttpOutputHistoryApi('http://localhost:3000', fetchImpl as unknown as typeof fetch);
    await expect(api.page({ page: 0 })).rejects.toMatchObject({ code: 'INVALID_QUERY' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('重复提交：同一查询多次调用结果一致且请求可重复', async () => {
    const payload: OutputHistoryPage = { items: [makeRecord()], total: 1, page: 1, pageSize: 20 };
    const fetchImpl = vi.fn(async () => jsonResponse(payload));
    const api = createHttpOutputHistoryApi('http://localhost:3000', fetchImpl as unknown as typeof fetch);
    const first = await api.page({ page: 1, pageSize: 20 });
    const second = await api.page({ page: 1, pageSize: 20 });
    expect(first).toEqual(second);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('服务端错误：非 2xx 抛 SERVER_ERROR', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ message: 'boom' }, 500));
    const api = createHttpOutputHistoryApi('http://localhost:3000', fetchImpl as unknown as typeof fetch);
    await expect(api.page({})).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });
});
