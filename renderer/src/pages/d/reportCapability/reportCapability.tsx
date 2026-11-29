import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type ReportStatus = 'ready' | 'generating' | 'failed';

export interface ReportItem {
  id: string;
  name: string;
  status: ReportStatus;
  updatedAt: string;
  sizeBytes: number;
  downloadUrl: string | null;
}

export interface ReportListResponse {
  items: ReportItem[];
  total: number;
}

export interface ReportCapabilityApi {
  listReports(params: { page: number; pageSize: number }): Promise<ReportListResponse>;
  requestDownload(reportId: string): Promise<{ downloadUrl: string }>;
}

export type ApiErrorCode =
  | 'INVALID_PARAM'
  | 'NETWORK_ERROR'
  | 'NOT_FOUND'
  | 'ALREADY_DOWNLOADING'
  | 'UNKNOWN';

export class ReportApiError extends Error {
  public readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ReportApiError';
    this.code = code;
  }
}

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

function validateListParams(params: { page: number; pageSize: number }): void {
  if (!Number.isInteger(params.page) || params.page < 1) {
    throw new ReportApiError('INVALID_PARAM', 'page must be an integer >= 1');
  }
  if (!Number.isInteger(params.pageSize) || params.pageSize < 1 || params.pageSize > MAX_PAGE_SIZE) {
    throw new ReportApiError('INVALID_PARAM', `pageSize must be an integer between 1 and ${MAX_PAGE_SIZE}`);
  }
}

function validateReportId(reportId: string): void {
  if (typeof reportId !== 'string' || reportId.trim().length === 0) {
    throw new ReportApiError('INVALID_PARAM', 'reportId must be a non-empty string');
  }
}

function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const STATUS_LABEL: Record<ReportStatus, string> = {
  ready: '可下载',
  generating: '生成中',
  failed: '生成失败',
};

export interface ReportCapabilityPageProps {
  api: ReportCapabilityApi;
  pageSize?: number;
}

export function ReportCapabilityPage(props: ReportCapabilityPageProps): JSX.Element {
  const { api } = props;
  const pageSize = props.pageSize ?? DEFAULT_PAGE_SIZE;

  const [items, setItems] = useState<ReportItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<Record<string, boolean>>({});
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const load = useCallback(
    async (targetPage: number): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        validateListParams({ page: targetPage, pageSize });
        const res = await api.listReports({ page: targetPage, pageSize });
        setItems(res.items);
        setTotal(res.total);
      } catch (e) {
        const err = e as Error;
        setError(err instanceof ReportApiError ? `${err.code}: ${err.message}` : err.message || '加载失败');
        setItems([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [api, pageSize],
  );

  useEffect(() => {
    void load(page);
  }, [load, page]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const handleDownload = useCallback(
    async (reportId: string): Promise<void> => {
      setDownloadError(null);
      try {
        validateReportId(reportId);
      } catch (e) {
        const err = e as ReportApiError;
        setDownloadError(`${err.code}: ${err.message}`);
        return;
      }
      if (downloading[reportId]) {
        setDownloadError('ALREADY_DOWNLOADING: 该报表正在下载中');
        return;
      }
      setDownloading((prev) => ({ ...prev, [reportId]: true }));
      try {
        const res = await api.requestDownload(reportId);
        setItems((prev) =>
          prev.map((it) => (it.id === reportId ? { ...it, downloadUrl: res.downloadUrl } : it)),
        );
      } catch (e) {
        const err = e as Error;
        setDownloadError(err instanceof ReportApiError ? `${err.code}: ${err.message}` : err.message || '下载失败');
      } finally {
        setDownloading((prev) => {
          const next = { ...prev };
          delete next[reportId];
          return next;
        });
      }
    },
    [api, downloading],
  );

  return (
    <div className="report-capability-page" data-testid="report-capability-page">
      <header className="report-capability-header">
        <h1>报表能力</h1>
        <button type="button" onClick={() => void load(page)} disabled={loading} data-testid="refresh-btn">
          刷新
        </button>
      </header>

      {error !== null && (
        <div className="report-capability-error" role="alert" data-testid="list-error">
          {error}
        </div>
      )}
      {downloadError !== null && (
        <div className="report-capability-error" role="alert" data-testid="download-error">
          {downloadError}
        </div>
      )}

      {loading ? (
        <div data-testid="loading">加载中…</div>
      ) : (
        <table className="report-capability-table">
          <thead>
            <tr>
              <th>报表名称</th>
              <th>状态</th>
              <th>更新时间</th>
              <th>大小</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} data-testid="empty">
                  暂无报表
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} data-testid={`report-row-${item.id}`}>
                  <td>{item.name}</td>
                  <td data-testid={`status-${item.id}`}>{STATUS_LABEL[item.status]}</td>
                  <td>{item.updatedAt}</td>
                  <td>{formatSize(item.sizeBytes)}</td>
                  <td>
                    {item.status === 'ready' ? (
                      <button
                        type="button"
                        disabled={downloading[item.id] === true}
                        onClick={() => void handleDownload(item.id)}
                        data-testid={`download-${item.id}`}
                      >
                        {downloading[item.id] === true ? '下载中…' : '下载'}
                      </button>
                    ) : (
                      <span data-testid={`unavailable-${item.id}`}>不可下载</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      <footer className="report-capability-pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span data-testid="page-indicator">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default ReportCapabilityPage;
