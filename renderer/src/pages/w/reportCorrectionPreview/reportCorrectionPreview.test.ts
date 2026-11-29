import { describe, expect, it, vi } from 'vitest';
import {
  REPORT_CORRECTION_PREVIEW_PATH,
  fetchReportCorrectionPreview,
  normalizeApiError,
  validateQuery,
  type HttpClientLike,
  type ReportCorrectionPreviewResponse,
} from './reportCorrectionPreview.js';

function makeClient(response: ReportCorrectionPreviewResponse): HttpClientLike {
  return {
    get: vi.fn(async () => response),
  } as unknown as HttpClientLike;
}

describe('validateQuery', () => {
  it('正常路径：合法参数返回规范化 params', () => {
    const result = validateQuery({ workOrderNo: '  WO-001  ', page: 2, pageSize: 50 });
    expect(result.ok).toBe(true);
    expect(result.params).toEqual({ workOrderNo: 'WO-001', page: 2, pageSize: 50 });
  });

  it('参数非法：page/pageSize 越界返回错误码', () => {
    expect(validateQuery({ page: 0 }).code).toBe('E_INVALID_PAGE');
    expect(validateQuery({ pageSize: 0 }).code).toBe('E_INVALID_PAGE_SIZE');
    expect(validateQuery({ pageSize: 999 }).code).toBe('E_INVALID_PAGE_SIZE');
    expect(validateQuery({ workOrderNo: 'x'.repeat(65) }).code).toBe('E_INVALID_WORK_ORDER_NO');
  });

  it('重复提交（幂等）：相同输入多次校验结果一致', () => {
    const a = validateQuery({ workOrderNo: 'WO-9', page: 1, pageSize: 20 });
    const b = validateQuery({ workOrderNo: 'WO-9', page: 1, pageSize: 20 });
    expect(a).toEqual(b);
  });
});

describe('fetchReportCorrectionPreview', () => {
  it('正常路径：调用真实 API 路径并返回数据', async () => {
    const payload: ReportCorrectionPreviewResponse = {
      rows: [
        {
          id: 'r1',
          workOrderNo: 'WO-001',
          processName: '装配',
          operatorName: '张三',
          reportedQty: 100,
          correctedQty: 95,
          unit: '件',
          reportedAt: '2024-05-01T08:00:00Z',
          status: 'pending',
        },
      ],
      total: 1,
    };
    const client = makeClient(payload);
    const data = await fetchReportCorrectionPreview(client, { page: 1, pageSize: 20 });
    expect(data.rows).toHaveLength(1);
    expect(data.total).toBe(1);
    expect(client.get).toHaveBeenCalledWith(REPORT_CORRECTION_PREVIEW_PATH, {
      workOrderNo: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：响应缺少 rows 抛出 E_BAD_RESPONSE', async () => {
    const client: HttpClientLike = {
      get: vi.fn(async () => ({ total: 0 }) as unknown as ReportCorrectionPreviewResponse),
    } as unknown as HttpClientLike;
    await expect(fetchReportCorrectionPreview(client, { page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: 'E_BAD_RESPONSE',
    });
  });

  it('重复提交（幂等）：相同请求多次调用结果一致', async () => {
    const payload: ReportCorrectionPreviewResponse = { rows: [], total: 0 };
    const client = makeClient(payload);
    const first = await fetchReportCorrectionPreview(client, { page: 1, pageSize: 20 });
    const second = await fetchReportCorrectionPreview(client, { page: 1, pageSize: 20 });
    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});

describe('normalizeApiError', () => {
  it('正常路径：结构化错误原样返回', () => {
    expect(normalizeApiError({ code: 'E_X', message: 'boom' })).toEqual({ code: 'E_X', message: 'boom' });
  });

  it('参数非法：非对象输入返回 E_UNKNOWN', () => {
    expect(normalizeApiError('oops')).toEqual({ code: 'E_UNKNOWN', message: '未知错误' });
    expect(normalizeApiError(null)).toEqual({ code: 'E_UNKNOWN', message: '未知错误' });
  });

  it('重复提交（幂等）：相同错误多次归一化结果一致', () => {
    const err = { message: 'x' };
    expect(normalizeApiError(err)).toEqual(normalizeApiError(err));
  });
});
