import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * W.page.reportCorrectionPreview (module TNET, domain page)
 *
 * 查看报工数量更正 —— 预览页。
 * 通过类型化 HTTP 客户端（T-D2-api-client）调用真实 API，不 mock。
 */

export interface ReportCorrectionPreviewRow {
  id: string;
  workOrderNo: string;
  processName: string;
  operatorName: string;
  reportedQty: number;
  correctedQty: number;
  unit: string;
  reportedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface ReportCorrectionPreviewResponse {
  rows: ReportCorrectionPreviewRow[];
  total: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; data: ReportCorrectionPreviewResponse };

export const REPORT_CORRECTION_PREVIEW_PATH = '/tnet/page/report-correction-preview';

export interface QueryParams {
  workOrderNo?: string;
  page: number;
  pageSize: number;
}

export interface ValidationResult {
  ok: boolean;
  code?: string;
  message?: string;
  params?: QueryParams;
}

const MAX_PAGE_SIZE = 200;

export function validateQuery(input: {
  workOrderNo?: string;
  page?: number;
  pageSize?: number;
}): ValidationResult {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;

  if (!Number.isInteger(page) || page < 1) {
    return { ok: false, code: 'E_INVALID_PAGE', message: 'page 必须为 >=1 的整数' };
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    return {
      ok: false,
      code: 'E_INVALID_PAGE_SIZE',
      message: `pageSize 必须为 1..${MAX_PAGE_SIZE} 的整数`,
    };
  }
  const workOrderNo = input.workOrderNo?.trim();
  if (workOrderNo !== undefined && workOrderNo.length > 64) {
    return { ok: false, code: 'E_INVALID_WORK_ORDER_NO', message: 'workOrderNo 长度不能超过 64' };
  }
  return {
    ok: true,
    params: {
      page,
      pageSize,
      ...(workOrderNo ? { workOrderNo } : {}),
    },
  };
}

export function normalizeApiError(err: unknown): ApiErrorShape {
  if (typeof err === 'object' && err !== null) {
    const maybe = err as { code?: unknown; message?: unknown };
    if (typeof maybe.code === 'string' && typeof maybe.message === 'string') {
      return { code: maybe.code, message: maybe.message };
    }
    if (typeof maybe.message === 'string') {
      return { code: 'E_UNKNOWN', message: maybe.message };
    }
  }
  return { code: 'E_UNKNOWN', message: '未知错误' };
}

export async function fetchReportCorrectionPreview(
  client: HttpClientLike,
  params: QueryParams,
): Promise<ReportCorrectionPreviewResponse> {
  const data = await client.get<ReportCorrectionPreviewResponse>(REPORT_CORRECTION_PREVIEW_PATH, {
    workOrderNo: params.workOrderNo,
    page: params.page,
    pageSize: params.pageSize,
  });
  if (!data || !Array.isArray(data.rows)) {
    throw { code: 'E_BAD_RESPONSE', message: '响应格式非法：缺少 rows' } as ApiErrorShape;
  }
  return { rows: data.rows, total: typeof data.total === 'number' ? data.total : data.rows.length };
}

export interface ReportCorrectionPreviewProps {
  client: HttpClientLike;
  initialWorkOrderNo?: string;
  initialPageSize?: number;
}

export function ReportCorrectionPreview(props: ReportCorrectionPreviewProps): React.ReactElement {
  const { client, initialWorkOrderNo, initialPageSize } = props;
  const [workOrderNo, setWorkOrderNo] = useState<string>(initialWorkOrderNo ?? '');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(initialPageSize ?? 20);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });

  const load = useCallback(
    async (targetPage: number) => {
      const validation = validateQuery({ workOrderNo, page: targetPage, pageSize });
      if (!validation.ok || !validation.params) {
        setState({
          kind: 'error',
          code: validation.code ?? 'E_INVALID',
          message: validation.message ?? '参数非法',
        });
        return;
      }
      setState({ kind: 'loading' });
      try {
        const data = await fetchReportCorrectionPreview(client, validation.params);
        setState({ kind: 'ready', data });
      } catch (err) {
        const e = normalizeApiError(err);
        setState({ kind: 'error', code: e.code, message: e.message });
      }
    },
    [client, workOrderNo, pageSize],
  );

  useEffect(() => {
    void load(page);
  }, [load, page]);

  const totalPages = useMemo(() => {
    if (state.kind !== 'ready') return 1;
    return Math.max(1, Math.ceil(state.data.total / pageSize));
  }, [state, pageSize]);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setPage(1);
    void load(1);
  };

  return (
    <div className="tnet-page tnet-report-correction-preview" data-testid="report-correction-preview">
      <header className="tnet-page__header">
        <h1>查看报工数量更正</h1>
      </header>

      <form className="tnet-page__filters" onSubmit={onSubmit}>
        <label>
          工单号
          <input
            type="text"
            name="workOrderNo"
            value={workOrderNo}
            maxLength={64}
            onChange={(e) => setWorkOrderNo(e.target.value)}
            placeholder="输入工单号筛选"
          />
        </label>
        <button type="submit">查询</button>
      </form>

      {state.kind === 'loading' && <div className="tnet-page__loading">加载中…</div>}

      {state.kind === 'error' && (
        <div className="tnet-page__error" role="alert" data-testid="error-banner">
          [{state.code}] {state.message}
        </div>
      )}

      {state.kind === 'ready' && (
        <>
          <table className="tnet-table" data-testid="preview-table">
            <thead>
              <tr>
                <th>工单号</th>
                <th>工序</th>
                <th>操作员</th>
                <th>原报工数量</th>
                <th>更正数量</th>
                <th>单位</th>
                <th>报工时间</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {state.data.rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="tnet-table__empty">
                    暂无数据
                  </td>
                </tr>
              )}
              {state.data.rows.map((row) => (
                <tr key={row.id} data-testid={`row-${row.id}`}>
                  <td>{row.workOrderNo}</td>
                  <td>{row.processName}</td>
                  <td>{row.operatorName}</td>
                  <td>{row.reportedQty}</td>
                  <td>{row.correctedQty}</td>
                  <td>{row.unit}</td>
                  <td>{row.reportedAt}</td>
                  <td>{statusLabel(row.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <nav className="tnet-page__pager" aria-label="分页">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              上一页
            </button>
            <span data-testid="page-indicator">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              下一页
            </button>
          </nav>
        </>
      )}
    </div>
  );
}

export default ReportCorrectionPreview;
