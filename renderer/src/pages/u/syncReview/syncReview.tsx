import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * U.page.syncReview — 同步记录查看 · 待办
 * 模块 TNET / 域 page
 *
 * 依赖约定：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API（通过注入的 apiClient 使用，不 mock）
 *  - T-U1-shell: client/renderer/src/shell/u/shell.tsx
 *  - T-F1-workbench-home: client/renderer/src/framework/workbench-home/index.ts
 */

export type SyncRecordStatus = 'pending' | 'synced' | 'failed';

export interface SyncRecord {
  id: string;
  title: string;
  status: SyncRecordStatus;
  updatedAt: string;
  source: string;
  target: string;
}

export interface SyncRecordPage {
  items: SyncRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SyncReviewQuery {
  page: number;
  pageSize: number;
  status?: SyncRecordStatus;
  keyword?: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现）。 */
export interface ApiClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export const SYNC_REVIEW_LIST_PATH = '/api/tnet/sync-review/records';
export const SYNC_REVIEW_RETRY_PATH = '/api/tnet/sync-review/records/retry';

export type ErrorCode =
  | 'INVALID_QUERY'
  | 'INVALID_RETRY'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

export class SyncReviewError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'SyncReviewError';
    this.code = code;
  }
}

const STATUS_SET: ReadonlySet<string> = new Set(['pending', 'synced', 'failed']);

export function validateQuery(input: unknown): SyncReviewQuery {
  if (typeof input !== 'object' || input === null) {
    throw new SyncReviewError('INVALID_QUERY', '查询参数必须为对象');
  }
  const raw = input as Record<string, unknown>;
  const page = raw.page;
  const pageSize = raw.pageSize;
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
    throw new SyncReviewError('INVALID_QUERY', 'page 必须为 >=1 的整数');
  }
  if (typeof pageSize !== 'number' || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new SyncReviewError('INVALID_QUERY', 'pageSize 必须为 1..200 的整数');
  }
  const query: SyncReviewQuery = { page, pageSize };
  if (raw.status !== undefined) {
    if (typeof raw.status !== 'string' || !STATUS_SET.has(raw.status)) {
      throw new SyncReviewError('INVALID_QUERY', 'status 非法');
    }
    query.status = raw.status as SyncRecordStatus;
  }
  if (raw.keyword !== undefined) {
    if (typeof raw.keyword !== 'string') {
      throw new SyncReviewError('INVALID_QUERY', 'keyword 必须为字符串');
    }
    const kw = raw.keyword.trim();
    if (kw.length > 100) {
      throw new SyncReviewError('INVALID_QUERY', 'keyword 长度不得超过 100');
    }
    if (kw.length > 0) {
      query.keyword = kw;
    }
  }
  return query;
}

export function validateRetryIds(input: unknown): string[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new SyncReviewError('INVALID_RETRY', '待重试记录不能为空');
  }
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const item of input) {
    if (typeof item !== 'string' || item.trim().length === 0) {
      throw new SyncReviewError('INVALID_RETRY', '记录 id 必须为非空字符串');
    }
    const id = item.trim();
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    ids.push(id);
  }
  return ids;
}

function toParams(query: SyncReviewQuery): Record<string, string | number | undefined> {
  return {
    page: query.page,
    pageSize: query.pageSize,
    status: query.status,
    keyword: query.keyword,
  };
}

function normalizeError(err: unknown): SyncReviewError {
  if (err instanceof SyncReviewError) {
    return err;
  }
  if (err instanceof Error) {
    return new SyncReviewError('NETWORK_ERROR', err.message);
  }
  return new SyncReviewError('UNKNOWN_ERROR', '未知错误');
}

export interface SyncReviewPageProps {
  apiClient: ApiClient;
  initialPageSize?: number;
}

export function SyncReviewPage(props: SyncReviewPageProps): JSX.Element {
  const { apiClient, initialPageSize = 20 } = props;
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(initialPageSize);
  const [status, setStatus] = useState<SyncRecordStatus | ''>('');
  const [keyword, setKeyword] = useState<string>('');
  const [data, setData] = useState<SyncRecordPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<SyncReviewError | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [submitting, setSubmitting] = useState<boolean>(false);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const query = validateQuery({
        page,
        pageSize,
        status: status === '' ? undefined : status,
        keyword: keyword === '' ? undefined : keyword,
      });
      const result = await apiClient.get<SyncRecordPage>(SYNC_REVIEW_LIST_PATH, toParams(query));
      setData(result);
    } catch (err) {
      setError(normalizeError(err));
    } finally {
      setLoading(false);
    }
  }, [apiClient, page, pageSize, status, keyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleSelect = useCallback((id: string): void => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const retrySelected = useCallback(async (): Promise<void> => {
    if (submitting) {
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const ids = validateRetryIds(Array.from(selected));
      await apiClient.post<{ accepted: number }>(SYNC_REVIEW_RETRY_PATH, { ids });
      setSelected(new Set());
      await load();
    } catch (err) {
      setError(normalizeError(err));
    } finally {
      setSubmitting(false);
    }
  }, [apiClient, load, selected, submitting]);

  const totalPages = useMemo<number>(() => {
    if (!data || data.pageSize <= 0) {
      return 1;
    }
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const pendingCount = useMemo<number>(() => {
    if (!data) {
      return 0;
    }
    return data.items.filter((item) => item.status === 'pending').length;
  }, [data]);

  return (
    <section className="sync-review-page" data-testid="sync-review-page">
      <header className="sync-review-header">
        <h1>同步记录查看 · 待办</h1>
        <p className="sync-review-summary" data-testid="sync-review-summary">
          共 {data ? data.total : 0} 条记录，本页待办 {pendingCount} 条
        </p>
      </header>

      <div className="sync-review-filters">
        <label>
          状态
          <select
            data-testid="sync-review-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as SyncRecordStatus | '');
              setPage(1);
            }}
          >
            <option value="">全部</option>
            <option value="pending">待同步</option>
            <option value="synced">已同步</option>
            <option value="failed">失败</option>
          </select>
        </label>
        <label>
          关键字
          <input
            data-testid="sync-review-keyword"
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setPage(1);
                void load();
              }
            }}
            placeholder="标题 / 来源"
          />
        </label>
        <button type="button" data-testid="sync-review-refresh" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
        <button
          type="button"
          data-testid="sync-review-retry"
          onClick={() => void retrySelected()}
          disabled={submitting || selected.size === 0}
        >
          {submitting ? '提交中…' : `重试选中(${selected.size})`}
        </button>
      </div>

      {error ? (
        <div className="sync-review-error" role="alert" data-testid="sync-review-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <table className="sync-review-table">
        <thead>
          <tr>
            <th>选择</th>
            <th>标题</th>
            <th>状态</th>
            <th>来源</th>
            <th>目标</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.id} data-testid={`sync-review-row-${item.id}`}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`选择 ${item.title}`}
                    checked={selected.has(item.id)}
                    onChange={() => toggleSelect(item.id)}
                  />
                </td>
                <td>{item.title}</td>
                <td>{renderStatus(item.status)}</td>
                <td>{item.source}</td>
                <td>{item.target}</td>
                <td>{item.updatedAt}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} data-testid="sync-review-empty">
                {loading ? '加载中…' : '暂无同步记录'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="sync-review-pager">
        <button
          type="button"
          data-testid="sync-review-prev"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page <= 1 || loading}
        >
          上一页
        </button>
        <span data-testid="sync-review-page-indicator">
          第 {page} / {totalPages} 页
        </span>
        <button
          type="button"
          data-testid="sync-review-next"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages || loading}
        >
          下一页
        </button>
      </footer>
    </section>
  );
}

function renderStatus(status: SyncRecordStatus): string {
  switch (status) {
    case 'pending':
      return '待同步';
    case 'synced':
      return '已同步';
    case 'failed':
      return '失败';
    default:
      return status;
  }
}

export default SyncReviewPage;
