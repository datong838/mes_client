import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface ReviewSupportItem {
  id: string;
  title: string;
  status: 'pending' | 'in_review' | 'resolved' | 'rejected';
  priority: 'low' | 'normal' | 'high';
  submittedBy: string;
  submittedAt: string;
  summary: string;
}

export interface ReviewSupportListResponse {
  items: ReviewSupportItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReviewSupportQuery {
  page: number;
  pageSize: number;
  status?: ReviewSupportItem['status'];
  keyword?: string;
}

export interface ReviewSupportApiClient {
  listReviewSupport(query: ReviewSupportQuery): Promise<ReviewSupportListResponse>;
}

export type ApiErrorShape = { code?: string; message?: string };

export class ReviewSupportRequestError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ReviewSupportRequestError';
    this.code = code;
  }
}

const STATUS_LABEL: Record<ReviewSupportItem['status'], string> = {
  pending: '待处理',
  in_review: '审核中',
  resolved: '已解决',
  rejected: '已驳回',
};

const PRIORITY_LABEL: Record<ReviewSupportItem['priority'], string> = {
  low: '低',
  normal: '中',
  high: '高',
};

const STATUS_OPTIONS: Array<{ value: ReviewSupportItem['status'] | 'all'; label: string }> = [
  { value: 'all', label: '全部状态' },
  { value: 'pending', label: STATUS_LABEL.pending },
  { value: 'in_review', label: STATUS_LABEL.in_review },
  { value: 'resolved', label: STATUS_LABEL.resolved },
  { value: 'rejected', label: STATUS_LABEL.rejected },
];

export function validateQuery(input: ReviewSupportQuery): ReviewSupportQuery {
  if (!Number.isInteger(input.page) || input.page < 1) {
    throw new ReviewSupportRequestError('E_INVALID_PAGE', 'page 必须为大于等于 1 的整数');
  }
  if (!Number.isInteger(input.pageSize) || input.pageSize < 1 || input.pageSize > 100) {
    throw new ReviewSupportRequestError('E_INVALID_PAGE_SIZE', 'pageSize 必须为 1-100 的整数');
  }
  if (input.status !== undefined && !(input.status in STATUS_LABEL)) {
    throw new ReviewSupportRequestError('E_INVALID_STATUS', 'status 取值非法');
  }
  const keyword = input.keyword?.trim();
  if (keyword !== undefined && keyword.length > 64) {
    throw new ReviewSupportRequestError('E_INVALID_KEYWORD', 'keyword 长度不能超过 64');
  }
  return {
    page: input.page,
    pageSize: input.pageSize,
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(keyword ? { keyword } : {}),
  };
}

export function normalizeApiError(err: unknown): ReviewSupportRequestError {
  if (err instanceof ReviewSupportRequestError) {
    return err;
  }
  if (typeof err === 'object' && err !== null) {
    const shape = err as ApiErrorShape;
    if (typeof shape.code === 'string' && shape.code.length > 0) {
      return new ReviewSupportRequestError(shape.code, shape.message ?? '请求失败');
    }
  }
  if (err instanceof Error) {
    return new ReviewSupportRequestError('E_NETWORK', err.message);
  }
  return new ReviewSupportRequestError('E_UNKNOWN', '未知错误');
}

export interface ReviewSupportIndexProps {
  api: ReviewSupportApiClient;
  initialPageSize?: number;
}

export function ReviewSupportIndex({ api, initialPageSize = 10 }: ReviewSupportIndexProps): JSX.Element {
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(initialPageSize);
  const [status, setStatus] = useState<ReviewSupportItem['status'] | 'all'>('all');
  const [keyword, setKeyword] = useState<string>('');
  const [appliedKeyword, setAppliedKeyword] = useState<string>('');
  const [data, setData] = useState<ReviewSupportListResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ReviewSupportRequestError | null>(null);

  const query = useMemo<ReviewSupportQuery>(() => {
    const base: ReviewSupportQuery = { page, pageSize };
    if (status !== 'all') {
      base.status = status;
    }
    if (appliedKeyword.length > 0) {
      base.keyword = appliedKeyword;
    }
    return base;
  }, [page, pageSize, status, appliedKeyword]);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const validated = validateQuery(query);
      const res = await api.listReviewSupport(validated);
      setData(res);
    } catch (err) {
      setError(normalizeApiError(err));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [api, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const onSearch = useCallback((): void => {
    setPage(1);
    setAppliedKeyword(keyword.trim());
  }, [keyword]);

  const onStatusChange = useCallback((value: string): void => {
    setPage(1);
    setStatus(value as ReviewSupportItem['status'] | 'all');
  }, []);

  return (
    <div className="review-support-index" data-testid="review-support-index">
      <header className="review-support-index__header">
        <h1>审核支持</h1>
        <p className="review-support-index__subtitle">集中处理待审核与支持工单</p>
      </header>

      <section className="review-support-index__toolbar">
        <label>
          状态
          <select
            data-testid="status-filter"
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          关键词
          <input
            data-testid="keyword-input"
            type="text"
            value={keyword}
            maxLength={64}
            placeholder="标题 / 提交人"
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                onSearch();
              }
            }}
          />
        </label>
        <button type="button" data-testid="search-button" onClick={onSearch} disabled={loading}>
          查询
        </button>
        <button type="button" data-testid="refresh-button" onClick={() => void load()} disabled={loading}>
          刷新
        </button>
      </section>

      {error ? (
        <div className="review-support-index__error" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {loading ? (
        <div className="review-support-index__loading" data-testid="loading">
          加载中…
        </div>
      ) : null}

      {!loading && data && data.items.length === 0 ? (
        <div className="review-support-index__empty" data-testid="empty">
          暂无数据
        </div>
      ) : null}

      {data && data.items.length > 0 ? (
        <table className="review-support-index__table" data-testid="review-table">
          <thead>
            <tr>
              <th>标题</th>
              <th>状态</th>
              <th>优先级</th>
              <th>提交人</th>
              <th>提交时间</th>
              <th>摘要</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item) => (
              <tr key={item.id} data-testid={`row-${item.id}`}>
                <td>{item.title}</td>
                <td>{STATUS_LABEL[item.status]}</td>
                <td>{PRIORITY_LABEL[item.priority]}</td>
                <td>{item.submittedBy}</td>
                <td>{item.submittedAt}</td>
                <td>{item.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      <footer className="review-support-index__pager">
        <button
          type="button"
          data-testid="prev-page"
          disabled={loading || page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="page-indicator">
          第 {page} / {totalPages} 页
        </span>
        <button
          type="button"
          data-testid="next-page"
          disabled={loading || page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default ReviewSupportIndex;
