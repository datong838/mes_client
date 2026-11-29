import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.reportPreview (module TNET, domain page)
 *
 * Report preview page. Talks to the real typed HTTP client produced by
 * T-D2-api-client. The client is injected through the page props so the page
 * stays decoupled from the concrete transport while still hitting the real API
 * in production (no mocks in the shipped code path).
 */

export interface ReportPreviewRow {
  id: string;
  name: string;
  value: number;
  unit: string;
  updatedAt: string;
}

export interface ReportPreviewPayload {
  reportId: string;
  title: string;
  generatedAt: string;
  rows: ReportPreviewRow[];
}

export interface ReportPreviewQuery {
  reportId: string;
  from?: string;
  to?: string;
}

/** Minimal typed HTTP client surface required by this page. */
export interface ReportPreviewApiClient {
  get<T>(path: string, query?: Record<string, string | undefined>): Promise<T>;
}

export interface ReportPreviewProps {
  apiClient: ReportPreviewApiClient;
  reportId: string;
  from?: string;
  to?: string;
  onBack?: () => void;
}

export type ReportPreviewErrorCode =
  | 'INVALID_REPORT_ID'
  | 'INVALID_RANGE'
  | 'FETCH_FAILED';

export interface ReportPreviewError {
  code: ReportPreviewErrorCode;
  message: string;
}

export interface ReportPreviewState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  data: ReportPreviewPayload | null;
  error: ReportPreviewError | null;
}

const REPORT_PREVIEW_PATH = '/api/tnet/page/reportPreview';

/** Validate the incoming query before any network call is made. */
export function validateQuery(query: ReportPreviewQuery): ReportPreviewError | null {
  const reportId = typeof query.reportId === 'string' ? query.reportId.trim() : '';
  if (reportId.length === 0) {
    return { code: 'INVALID_REPORT_ID', message: 'reportId is required' };
  }
  if (query.from !== undefined && query.from.trim().length === 0) {
    return { code: 'INVALID_RANGE', message: 'from must not be empty when provided' };
  }
  if (query.to !== undefined && query.to.trim().length === 0) {
    return { code: 'INVALID_RANGE', message: 'to must not be empty when provided' };
  }
  if (query.from !== undefined && query.to !== undefined) {
    const fromTs = Date.parse(query.from);
    const toTs = Date.parse(query.to);
    if (Number.isNaN(fromTs) || Number.isNaN(toTs)) {
      return { code: 'INVALID_RANGE', message: 'from/to must be valid dates' };
    }
    if (fromTs > toTs) {
      return { code: 'INVALID_RANGE', message: 'from must be earlier than to' };
    }
  }
  return null;
}

/** Normalize a raw API payload into the page model, rejecting malformed data. */
export function normalizePayload(raw: unknown): ReportPreviewPayload {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('malformed report payload');
  }
  const obj = raw as Record<string, unknown>;
  const rowsRaw = Array.isArray(obj.rows) ? obj.rows : [];
  const rows: ReportPreviewRow[] = rowsRaw.map((item, index) => {
    const row = (typeof item === 'object' && item !== null ? item : {}) as Record<string, unknown>;
    return {
      id: typeof row.id === 'string' ? row.id : `row-${index}`,
      name: typeof row.name === 'string' ? row.name : '',
      value: typeof row.value === 'number' && Number.isFinite(row.value) ? row.value : 0,
      unit: typeof row.unit === 'string' ? row.unit : '',
      updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : '',
    };
  });
  return {
    reportId: typeof obj.reportId === 'string' ? obj.reportId : '',
    title: typeof obj.title === 'string' ? obj.title : 'Report Preview',
    generatedAt: typeof obj.generatedAt === 'string' ? obj.generatedAt : '',
    rows,
  };
}

/** Fetch the report preview from the real API. */
export async function fetchReportPreview(
  apiClient: ReportPreviewApiClient,
  query: ReportPreviewQuery,
): Promise<ReportPreviewPayload> {
  const validationError = validateQuery(query);
  if (validationError) {
    throw new ReportPreviewRequestError(validationError.code, validationError.message);
  }
  const raw = await apiClient.get<unknown>(REPORT_PREVIEW_PATH, {
    reportId: query.reportId.trim(),
    from: query.from,
    to: query.to,
  });
  return normalizePayload(raw);
}

export class ReportPreviewRequestError extends Error {
  public readonly code: ReportPreviewErrorCode;
  constructor(code: ReportPreviewErrorCode, message: string) {
    super(message);
    this.name = 'ReportPreviewRequestError';
    this.code = code;
  }
}

export function ReportPreview(props: ReportPreviewProps): React.ReactElement {
  const { apiClient, reportId, from, to, onBack } = props;
  const [state, setState] = useState<ReportPreviewState>({
    status: 'idle',
    data: null,
    error: null,
  });

  const query = useMemo<ReportPreviewQuery>(() => ({ reportId, from, to }), [reportId, from, to]);

  const load = useCallback(async () => {
    const validationError = validateQuery(query);
    if (validationError) {
      setState({ status: 'error', data: null, error: validationError });
      return;
    }
    setState({ status: 'loading', data: null, error: null });
    try {
      const data = await fetchReportPreview(apiClient, query);
      setState({ status: 'ready', data, error: null });
    } catch (err) {
      const code: ReportPreviewErrorCode =
        err instanceof ReportPreviewRequestError ? err.code : 'FETCH_FAILED';
      const message = err instanceof Error ? err.message : 'failed to load report preview';
      setState({ status: 'error', data: null, error: { code, message } });
    }
  }, [apiClient, query]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="w-page-report-preview" data-testid="report-preview-page">
      <header className="w-page-report-preview__header">
        <h1 className="w-page-report-preview__title">
          {state.data ? state.data.title : 'Report Preview'}
        </h1>
        {onBack ? (
          <button type="button" className="w-page-report-preview__back" onClick={onBack}>
            Back
          </button>
        ) : null}
      </header>

      {state.status === 'loading' ? (
        <p className="w-page-report-preview__loading" data-testid="report-preview-loading">
          Loading report preview…
        </p>
      ) : null}

      {state.status === 'error' && state.error ? (
        <div className="w-page-report-preview__error" data-testid="report-preview-error">
          <span className="w-page-report-preview__error-code">{state.error.code}</span>
          <span className="w-page-report-preview__error-message">{state.error.message}</span>
          <button type="button" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : null}

      {state.status === 'ready' && state.data ? (
        <div className="w-page-report-preview__body">
          <p className="w-page-report-preview__meta" data-testid="report-preview-meta">
            {state.data.reportId} · {state.data.generatedAt}
          </p>
          <table className="w-page-report-preview__table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Value</th>
                <th>Unit</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {state.data.rows.map((row) => (
                <tr key={row.id} data-testid={`report-preview-row-${row.id}`}>
                  <td>{row.name}</td>
                  <td>{row.value}</td>
                  <td>{row.unit}</td>
                  <td>{row.updatedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

export default ReportPreview;
