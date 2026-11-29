import { describe, expect, it, vi } from 'vitest';
import {
  ReportOutputReviewError,
  createHttpReportOutputReviewApi,
  type ReportOutputReviewApi,
  type ReportOutputReviewListResult,
  type ReportOutputReviewRow,
} from './reportOutputReview.js';

function makeRow(overrides: Partial<ReportOutputReviewRow> = {}): ReportOutputReviewRow {
  return {
    id: 'r-1',
    reportCode: 'RPT-001',
    reportName: '月度资金报表',
    outputType: 'PDF',
    period: '2024-05',
    submittedBy: 'alice',
    submittedAt: '2024-06-01T08:00:00Z',
    status: 'pending',
    remark: '',
    ...overrides,
  };
}

function makeListResult(rows: ReportOutputReviewRow[]): ReportOutputReviewListResult {
  return { rows, total: rows.length, page: 1, pageSize: 20 };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('createHttpReportOutputReviewApi.list', () => {
  it('正常路径：拼接查询参数并返回列表', async () => {
    const row = makeRow();
    const fetchMock = vi.fn(async () => jsonResponse(makeListResult([row])));
    const api = createHttpReportOutputReviewApi('http://localhost:3000/', fetchMock as unknown as typeof fetch);

    const result = await api.list({ keyword: ' 资金 ', status: 'pending', page: 2, pageSize: 10 });

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]?.reportCode).toBe('RPT-001');
    const calledUrl = String((fetchMock.mock.calls as unknown[][])[0]?.[0]);
    expect(calledUrl).toContain('/tnet/page/report-output-review?');
    expect(calledUrl).toContain('page=2');
    expect(calledUrl).toContain('pageSize=10');
    expect(calledUrl).toContain('status=pending');
    expect(calledUrl).toContain('keyword=%E8%B5%84%E9%87%91');
  });

  it('参数非法：page 非正整数时抛出 INVALID_QUERY 且不发起请求', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(makeListResult([])));
    const api = createHttpReportOutputReviewApi('http://localhost:3000', fetchMock as unknown as typeof fetch);

    await expect(api.list({ page: 0 })).rejects.toMatchObject({ code: 'INVALID_QUERY' });
    await expect(api.list({ pageSize: 500 })).rejects.toMatchObject({ code: 'INVALID_QUERY' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询重复调用返回一致结果', async () => {
    const row = makeRow();
    const fetchMock = vi.fn(async () => jsonResponse(makeListResult([row])));
    const api = createHttpReportOutputReviewApi('http://localhost:3000', fetchMock as unknown as typeof fetch);

    const first = await api.list({ keyword: '资金', status: 'all' });
    const second = await api.list({ keyword: '资金', status: 'all' });

    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String((fetchMock.mock.calls as unknown[][])[0]?.[0])).toBe(String((fetchMock.mock.calls as unknown[][])[1]?.[0]));
  });
});

describe('createHttpReportOutputReviewApi.review', () => {
  it('正常路径：提交审核结论并返回更新后的记录', async () => {
    const updated = makeRow({ status: 'approved', remark: '核对无误' });
    const fetchMock = vi.fn(async () => jsonResponse(updated));
    const api = createHttpReportOutputReviewApi('http://localhost:3000', fetchMock as unknown as typeof fetch);

    const result = await api.review('r-1', 'approved', ' 核对无误 ');

    expect(result.status).toBe('approved');
    const [url, rawInit] = (fetchMock.mock.calls as unknown[][])[0] ?? [];
    const init = rawInit as { method?: string; body?: unknown } | undefined;
    expect(String(url)).toBe('http://localhost:3000/tnet/page/report-output-review/r-1/review');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ decision: 'approved', remark: '核对无误' });
  });

  it('参数非法：驳回未填意见或结论非法时抛出 INVALID_DECISION', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(makeRow()));
    const api = createHttpReportOutputReviewApi('http://localhost:3000', fetchMock as unknown as typeof fetch);

    await expect(api.review('r-1', 'rejected', '   ')).rejects.toMatchObject({ code: 'INVALID_DECISION' });
    await expect(api.review('', 'approved', 'ok')).rejects.toMatchObject({ code: 'INVALID_DECISION' });
    await expect(
      api.review('r-1', 'unknown' as unknown as 'approved', 'ok'),
    ).rejects.toBeInstanceOf(ReportOutputReviewError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：同一结论重复提交服务端返回一致结果', async () => {
    const updated = makeRow({ status: 'rejected', remark: '数据不一致' });
    const fetchMock = vi.fn(async () => jsonResponse(updated));
    const api = createHttpReportOutputReviewApi('http://localhost:3000', fetchMock as unknown as typeof fetch);

    const first = await api.review('r-1', 'rejected', '数据不一致');
    const second = await api.review('r-1', 'rejected', '数据不一致');

    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('服务端冲突：HTTP 409 映射为 CONFLICT 错误码', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ message: '该记录已被他人审核' }, 409));
    const api = createHttpReportOutputReviewApi('http://localhost:3000', fetchMock as unknown as typeof fetch);

    await expect(api.review('r-1', 'approved', 'ok')).rejects.toMatchObject({
      code: 'CONFLICT',
      message: '该记录已被他人审核',
    });
  });
});

describe('ReportOutputReviewApi 类型契约', () => {
  it('自定义实现可满足接口并驱动页面数据流', async () => {
    const row = makeRow();
    const api: ReportOutputReviewApi = {
      list: vi.fn(async () => makeListResult([row])),
      review: vi.fn(async (id: string, decision: 'approved' | 'rejected', remark: string) =>
        makeRow({ id, status: decision, remark }),
      ),
    };

    const listed = await api.list({ status: 'pending' });
    expect(listed.total).toBe(1);
    const reviewed = await api.review('r-1', 'approved', 'ok');
    expect(reviewed.status).toBe('approved');
  });
});
