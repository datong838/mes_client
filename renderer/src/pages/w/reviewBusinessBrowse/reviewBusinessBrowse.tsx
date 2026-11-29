import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.reviewBusinessBrowse (module TNET, domain page)
 *
 * Business browse page for review workbench. Talks to the real typed HTTP
 * client exposed by T-D2-api-client. No mocks in production code paths.
 */

export interface ReviewBusinessItem {
  id: string;
  title: string;
  businessType: string;
  status: 'pending' | 'in_review' | 'approved' | 'rejected';
  owner: string;
  updatedAt: string;
}

export interface ReviewBusinessBrowseQuery {
  keyword?: string;
  status?: ReviewBusinessItem['status'] | 'all';
  page: number;
  pageSize: number;
}

export interface ReviewBusinessBrowseResult {
  items: ReviewBusinessItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TypedHttpClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export type ApiErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class ReviewBusinessBrowseError extends Error {
  readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ReviewBusinessBrowseError';
    this.code = code;
  }
}

const STATUS_VALUES: ReadonlyArray<ReviewBusinessItem['status'] | 'all'> = [
  'all',
  'pending',
  'in_review',
  'approved',
  'rejected',
];

export function validateQuery(input: Partial<ReviewBusinessBrowseQuery>): ReviewBusinessBrowseQuery {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new ReviewBusinessBrowseError('INVALID_QUERY', 'page must be a positive integer');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ReviewBusinessBrowseError('INVALID_QUERY', 'pageSize must be an integer between 1 and 200');
  }
  const status = input.status ?? 'all';
  if (!STATUS_VALUES.includes(status)) {
    throw new ReviewBusinessBrowseError('INVALID_QUERY', `status must be one of ${STATUS_VALUES.join(', ')}`);
  }
  const keyword = (input.keyword ?? '').trim();
  if (keyword.length > 200) {
    throw new ReviewBusinessBrowseError('INVALID_QUERY', 'keyword must be at most 200 characters');
  }
  return { keyword, status, page, pageSize };
}

export async function fetchReviewBusinessBrowse(
  client: TypedHttpClient,
  input: Partial<ReviewBusinessBrowseQuery>,
): Promise<ReviewBusinessBrowseResult> {
  const query = validateQuery(input);
  try {
    const result = await client.get<ReviewBusinessBrowseResult>('/api/tnet/review/business-browse', {
      keyword: query.keyword || undefined,
      status: query.status,
      page: query.page,
      pageSize: query.pageSize,
    });
    if (!result || !Array.isArray(result.items)) {
      throw new ReviewBusinessBrowseError('SERVER_ERROR', 'malformed response from server');
    }
    return result;
  } catch (err) {
    if (err instanceof ReviewBusinessBrowseError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : 'unknown error';
    throw new ReviewBusinessBrowseError('NETWORK_ERROR', message);
  }
}

export interface ReviewBusinessBrowseProps {
  client: TypedHttpClient;
  initialKeyword?: string;
  initialStatus?: ReviewBusinessItem['status'] | 'all';
  pageSize?: number;
}

const STATUS_LABEL: Record<ReviewBusinessItem['status'], string> = {
  pending: '待审',
  in_review: '审核中',
  approved: '已通过',
  rejected: '已驳回',
};

export function ReviewBusinessBrowse(props: ReviewBusinessBrowseProps): JSX.Element {
  const { client, initialKeyword = '', initialStatus = 'all', pageSize = 20 } = props;
  const [keyword, setKeyword] = useState<string>(initialKeyword);
  const [status, setStatus] = useState<ReviewBusinessItem['status'] | 'all'>(initialStatus);
  const [page, setPage] = useState<number>(1);
  const [items, setItems] = useState<ReviewBusinessItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchReviewBusinessBrowse(client, { keyword, status, page, pageSize });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'load failed';
      setError(message);
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const onSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setPage(1);
      void load();
    },
    [load],
  );

  return (
    <section className="w-page-review-business-browse" data-testid="review-business-browse">
      <header className="w-page-review-business-browse__header">
        <h1>业务浏览</h1>
        <form className="w-page-review-business-browse__filters" onSubmit={onSubmit}>
          <input
            aria-label="关键字"
            placeholder="搜索业务标题/负责人"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <select
            aria-label="状态"
            value={status}
            onChange={(e) => setStatus(e.target.value as ReviewBusinessItem['status'] | 'all')}
          >
            {STATUS_VALUES.map((s) => (
              <option key={s} value={s}>
                {s === 'all' ? '全部' : STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          <button type="submit" disabled={loading}>
            {loading ? '加载中…' : '查询'}
          </button>
        </form>
      </header>

      {error ? (
        <div className="w-page-review-business-browse__error" role="alert">
          {error}
        </div>
      ) : null}

      <table className="w-page-review-business-browse__table">
        <thead>
          <tr>
            <th>标题</th>
            <th>业务类型</th>
            <th>状态</th>
            <th>负责人</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={5}>暂无数据</td>
            </tr>
          ) : (
            items.map((item) => (
              <tr key={item.id} data-testid={`review-business-row-${item.id}`}>
                <td>{item.title}</td>
                <td>{item.businessType}</td>
                <td>{STATUS_LABEL[item.status]}</td>
                <td>{item.owner}</td>
                <td>{item.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="w-page-review-business-browse__pager">
        <button type="button" disabled={loading || page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
    </section>
  );
}

export default ReviewBusinessBrowse;
