import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-reportColumnsDraft
 * API: D.page.reportColumnsDraft (module TNET, domain page)
 *
 * 生产日报列预览页面。
 * 通过类型化 HTTP 客户端（T-D2-api-client）调用真实 API，不 mock。
 */

export interface ReportColumn {
  key: string;
  title: string;
  dataType: 'string' | 'number' | 'date' | 'boolean';
  width?: number;
  visible: boolean;
  order: number;
}

export interface ReportColumnsDraftResponse {
  draftId: string;
  reportCode: string;
  reportName: string;
  columns: ReportColumn[];
  updatedAt: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: ReportColumnsDraftResponse }
  | { status: 'error'; error: ApiErrorShape };

export const REPORT_COLUMNS_DRAFT_ENDPOINT = '/api/tnet/page/reportColumnsDraft';

export const ERROR_CODES = {
  INVALID_REPORT_CODE: 'E_INVALID_REPORT_CODE',
  NETWORK_ERROR: 'E_NETWORK',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export interface ValidateResult {
  ok: boolean;
  code?: string;
  message?: string;
}

/** 入参校验：reportCode 必填，仅允许字母数字与下划线，长度 1..64。 */
export function validateReportCode(reportCode: unknown): ValidateResult {
  if (typeof reportCode !== 'string') {
    return { ok: false, code: ERROR_CODES.INVALID_REPORT_CODE, message: 'reportCode 必须为字符串' };
  }
  const trimmed = reportCode.trim();
  if (trimmed.length === 0) {
    return { ok: false, code: ERROR_CODES.INVALID_REPORT_CODE, message: 'reportCode 不能为空' };
  }
  if (trimmed.length > 64) {
    return { ok: false, code: ERROR_CODES.INVALID_REPORT_CODE, message: 'reportCode 长度不能超过 64' };
  }
  if (!/^[A-Za-z0-9_]+$/.test(trimmed)) {
    return { ok: false, code: ERROR_CODES.INVALID_REPORT_CODE, message: 'reportCode 仅允许字母、数字与下划线' };
  }
  return { ok: true };
}

function normalizeError(err: unknown): ApiErrorShape {
  if (err && typeof err === 'object') {
    const maybe = err as { code?: unknown; message?: unknown };
    if (typeof maybe.code === 'string' && typeof maybe.message === 'string') {
      return { code: maybe.code, message: maybe.message };
    }
    if (typeof maybe.message === 'string') {
      return { code: ERROR_CODES.UNKNOWN, message: maybe.message };
    }
  }
  return { code: ERROR_CODES.NETWORK_ERROR, message: '网络请求失败，请稍后重试' };
}

/** 按 order 升序排序，保持稳定。 */
export function sortColumns(columns: ReportColumn[]): ReportColumn[] {
  return [...columns].sort((a, b) => a.order - b.order);
}

/** 仅保留可见列。 */
export function visibleColumns(columns: ReportColumn[]): ReportColumn[] {
  return sortColumns(columns).filter((c) => c.visible);
}

export interface ReportColumnsDraftProps {
  client: HttpClient;
  reportCode: string;
}

export function ReportColumnsDraft(props: ReportColumnsDraftProps): React.ReactElement {
  const { client, reportCode } = props;
  const [state, setState] = useState<LoadState>({ status: 'idle' });
  const [reloadToken, setReloadToken] = useState<number>(0);

  const validation = useMemo(() => validateReportCode(reportCode), [reportCode]);

  const load = useCallback(async (): Promise<void> => {
    const check = validateReportCode(reportCode);
    if (!check.ok) {
      setState({
        status: 'error',
        error: { code: check.code ?? ERROR_CODES.INVALID_REPORT_CODE, message: check.message ?? '参数非法' },
      });
      return;
    }
    setState({ status: 'loading' });
    try {
      const data = await client.get<ReportColumnsDraftResponse>(REPORT_COLUMNS_DRAFT_ENDPOINT, {
        reportCode: reportCode.trim(),
      });
      setState({ status: 'success', data });
    } catch (err) {
      setState({ status: 'error', error: normalizeError(err) });
    }
  }, [client, reportCode]);

  useEffect(() => {
    void load();
  }, [load, reloadToken]);

  const handleReload = useCallback((): void => {
    setReloadToken((t) => t + 1);
  }, []);

  if (!validation.ok) {
    return (
      <div className="report-columns-draft report-columns-draft--invalid" data-testid="report-columns-draft">
        <h2>生产日报列预览</h2>
        <p className="error" data-testid="validation-error">
          {validation.message}
        </p>
      </div>
    );
  }

  return (
    <div className="report-columns-draft" data-testid="report-columns-draft">
      <header className="report-columns-draft__header">
        <h2>生产日报列预览</h2>
        <button type="button" onClick={handleReload} data-testid="reload-button">
          刷新
        </button>
      </header>

      {state.status === 'loading' && (
        <p className="loading" data-testid="loading">
          加载中…
        </p>
      )}

      {state.status === 'error' && (
        <p className="error" data-testid="error">
          [{state.error.code}] {state.error.message}
        </p>
      )}

      {state.status === 'success' && (
        <section className="report-columns-draft__body">
          <div className="report-columns-draft__meta" data-testid="meta">
            <span>报表：{state.data.reportName}</span>
            <span>编码：{state.data.reportCode}</span>
            <span>草稿：{state.data.draftId}</span>
            <span>更新：{state.data.updatedAt}</span>
          </div>
          <table className="report-columns-draft__table" data-testid="columns-table">
            <thead>
              <tr>
                <th>顺序</th>
                <th>列键</th>
                <th>标题</th>
                <th>类型</th>
                <th>宽度</th>
                <th>可见</th>
              </tr>
            </thead>
            <tbody>
              {sortColumns(state.data.columns).map((col) => (
                <tr key={col.key} data-testid={`column-row-${col.key}`}>
                  <td>{col.order}</td>
                  <td>{col.key}</td>
                  <td>{col.title}</td>
                  <td>{col.dataType}</td>
                  <td>{col.width ?? '-'}</td>
                  <td>{col.visible ? '是' : '否'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="report-columns-draft__summary" data-testid="summary">
            共 {state.data.columns.length} 列，可见 {visibleColumns(state.data.columns).length} 列
          </p>
        </section>
      )}
    </div>
  );
}

export default ReportColumnsDraft;
