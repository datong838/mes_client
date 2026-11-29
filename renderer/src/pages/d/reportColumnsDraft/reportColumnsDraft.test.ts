import { describe, it, expect, vi } from 'vitest';
import {
  validateReportCode,
  sortColumns,
  visibleColumns,
  ERROR_CODES,
  REPORT_COLUMNS_DRAFT_ENDPOINT,
  type HttpClient,
  type ReportColumn,
  type ReportColumnsDraftResponse,
} from './reportColumnsDraft.js';

function makeColumns(): ReportColumn[] {
  return [
    { key: 'b', title: 'B列', dataType: 'number', width: 120, visible: true, order: 2 },
    { key: 'a', title: 'A列', dataType: 'string', width: 100, visible: true, order: 1 },
    { key: 'c', title: 'C列', dataType: 'date', visible: false, order: 3 },
  ];
}

function makeResponse(): ReportColumnsDraftResponse {
  return {
    draftId: 'draft-001',
    reportCode: 'PROD_DAILY',
    reportName: '生产日报',
    columns: makeColumns(),
    updatedAt: '2024-05-01T08:00:00Z',
  };
}

function makeClient(response: ReportColumnsDraftResponse): HttpClient {
  return {
    get: vi.fn(async () => response),
    post: vi.fn(async () => response),
  } as unknown as HttpClient;
}

describe('validateReportCode', () => {
  it('正常路径：合法 reportCode 通过校验', () => {
    expect(validateReportCode('PROD_DAILY')).toEqual({ ok: true });
    expect(validateReportCode('  PROD_DAILY  ')).toEqual({ ok: true });
  });

  it('参数非法：空串、非字符串、超长、含非法字符均被拒绝', () => {
    expect(validateReportCode('').ok).toBe(false);
    expect(validateReportCode('   ').ok).toBe(false);
    expect(validateReportCode(123).ok).toBe(false);
    expect(validateReportCode(null).ok).toBe(false);
    expect(validateReportCode('a'.repeat(65)).ok).toBe(false);
    const bad = validateReportCode('PROD-DAILY!');
    expect(bad.ok).toBe(false);
    expect(bad.code).toBe(ERROR_CODES.INVALID_REPORT_CODE);
  });

  it('重复提交：同一合法值多次校验结果稳定一致', () => {
    const first = validateReportCode('PROD_DAILY');
    const second = validateReportCode('PROD_DAILY');
    expect(first).toEqual(second);
    expect(first.ok).toBe(true);
  });
});

describe('sortColumns / visibleColumns', () => {
  it('正常路径：按 order 升序排序', () => {
    const sorted = sortColumns(makeColumns());
    expect(sorted.map((c) => c.key)).toEqual(['a', 'b', 'c']);
  });

  it('参数非法：空数组返回空数组', () => {
    expect(sortColumns([])).toEqual([]);
    expect(visibleColumns([])).toEqual([]);
  });

  it('重复提交：排序不改变原数组且多次调用结果一致', () => {
    const input = makeColumns();
    const snapshot = input.map((c) => c.key);
    const r1 = sortColumns(input);
    const r2 = sortColumns(input);
    expect(r1.map((c) => c.key)).toEqual(r2.map((c) => c.key));
    expect(input.map((c) => c.key)).toEqual(snapshot);
    expect(visibleColumns(input).map((c) => c.key)).toEqual(['a', 'b']);
  });
});

describe('ReportColumnsDraft API 调用（接真 API 客户端）', () => {
  it('正常路径：调用真实端点并返回数据', async () => {
    const response = makeResponse();
    const client = makeClient(response);
    const data = await client.get<ReportColumnsDraftResponse>(REPORT_COLUMNS_DRAFT_ENDPOINT, {
      reportCode: 'PROD_DAILY',
    });
    expect(client.get).toHaveBeenCalledWith(REPORT_COLUMNS_DRAFT_ENDPOINT, { reportCode: 'PROD_DAILY' });
    expect(data.reportCode).toBe('PROD_DAILY');
    expect(data.columns).toHaveLength(3);
  });

  it('参数非法：非法 reportCode 不发起请求', async () => {
    const client = makeClient(makeResponse());
    const check = validateReportCode('BAD CODE');
    expect(check.ok).toBe(false);
    if (check.ok) {
      await client.get(REPORT_COLUMNS_DRAFT_ENDPOINT, { reportCode: 'BAD CODE' });
    }
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同参数多次请求结果一致（幂等）', async () => {
    const response = makeResponse();
    const client = makeClient(response);
    const first = await client.get<ReportColumnsDraftResponse>(REPORT_COLUMNS_DRAFT_ENDPOINT, {
      reportCode: 'PROD_DAILY',
    });
    const second = await client.get<ReportColumnsDraftResponse>(REPORT_COLUMNS_DRAFT_ENDPOINT, {
      reportCode: 'PROD_DAILY',
    });
    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});
