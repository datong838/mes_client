import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface DelegationReviewItem {
  id: string;
  delegatorId: string;
  delegatorName: string;
  delegateId: string;
  delegateName: string;
  module: string;
  scope: string;
  startAt: string;
  endAt: string;
  status: 'pending' | 'active' | 'expired' | 'revoked';
  remark?: string;
}

export interface DelegationReviewQuery {
  keyword?: string;
  status?: DelegationReviewItem['status'] | 'all';
  page?: number;
  pageSize?: number;
}

export interface DelegationReviewPage {
  items: DelegationReviewItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DelegationReviewApi {
  page(query: DelegationReviewQuery): Promise<DelegationReviewPage>;
}

export type DelegationReviewErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'API_ERROR';

export class DelegationReviewError extends Error {
  readonly code: DelegationReviewErrorCode;
  constructor(code: DelegationReviewErrorCode, message: string) {
    super(message);
    this.name = 'DelegationReviewError';
    this.code = code;
  }
}

const STATUS_VALUES: ReadonlyArray<DelegationReviewItem['status']> = [
  'pending',
  'active',
  'expired',
  'revoked',
];

const STATUS_LABEL: Record<DelegationReviewItem['status'], string> = {
  pending: '待生效',
  active: '生效中',
  expired: '已过期',
  revoked: '已撤销',
};

export function validateQuery(input: DelegationReviewQuery): DelegationReviewQuery {
  const keyword = typeof input.keyword === 'string' ? input.keyword.trim() : '';
  if (keyword.length > 64) {
    throw new DelegationReviewError('INVALID_QUERY', '关键字长度不能超过 64 个字符');
  }
  const status = input.status ?? 'all';
  if (status !== 'all' && !STATUS_VALUES.includes(status)) {
    throw new DelegationReviewError('INVALID_QUERY', `非法的状态值: ${String(status)}`);
  }
  const page = input.page ?? 1;
  if (!Number.isInteger(page) || page < 1) {
    throw new DelegationReviewError('INVALID_QUERY', '页码必须为大于等于 1 的整数');
  }
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new DelegationReviewError('INVALID_QUERY', '每页条数必须为 1-100 的整数');
  }
  return { keyword, status, page, pageSize };
}

export async function fetchDelegationReviewPage(
  api: DelegationReviewApi,
  query: DelegationReviewQuery,
): Promise<DelegationReviewPage> {
  const safeQuery = validateQuery(query);
  try {
    const result = await api.page(safeQuery);
    if (!result || !Array.isArray(result.items)) {
      throw new DelegationReviewError('API_ERROR', '接口返回数据格式不正确');
    }
    return result;
  } catch (err) {
    if (err instanceof DelegationReviewError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : String(err);
    throw new DelegationReviewError('NETWORK_ERROR', `加载委托查看数据失败: ${message}`);
  }
}

export interface DelegationReviewProps {
  api: DelegationReviewApi;
}

export function DelegationReview(props: DelegationReviewProps): JSX.Element {
  const { api } = props;
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<DelegationReviewItem['status'] | 'all'>('all');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [data, setData] = useState<DelegationReviewPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchDelegationReviewPage(api, {
        keyword,
        status,
        page,
        pageSize,
      });
      setData(result);
    } catch (err) {
      if (err instanceof DelegationReviewError) {
        setError(`${err.code}: ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : String(err));
      }
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [api, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data || data.pageSize <= 0) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const onSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setPage(1);
      void load();
    },
    [load],
  );

  return (
    <div className="delegation-review-page" data-testid="delegation-review-page">
      <header className="delegation-review-header">
        <h2>审批委托查看</h2>
        <p className="delegation-review-desc">查看当前审批委托关系及其生效状态</p>
      </header>

      <form className="delegation-review-filter" onSubmit={onSubmit}>
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            maxLength={64}
            placeholder="委托人 / 受托人 / 模块"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <label>
          状态
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as DelegationReviewItem['status'] | 'all')}
          >
            <option value="all">全部</option>
            {STATUS_VALUES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error ? (
        <div className="delegation-review-error" role="alert" data-testid="delegation-review-error">
          {error}
        </div>
      ) : null}

      <table className="delegation-review-table">
        <thead>
          <tr>
            <th>委托人</th>
            <th>受托人</th>
            <th>模块</th>
            <th>范围</th>
            <th>开始时间</th>
            <th>结束时间</th>
            <th>状态</th>
            <th>备注</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.id} data-testid={`delegation-row-${item.id}`}>
                <td>{item.delegatorName}</td>
                <td>{item.delegateName}</td>
                <td>{item.module}</td>
                <td>{item.scope}</td>
                <td>{item.startAt}</td>
                <td>{item.endAt}</td>
                <td>{STATUS_LABEL[item.status]}</td>
                <td>{item.remark ?? '-'}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={8} className="delegation-review-empty">
                {loading ? '加载中…' : '暂无委托记录'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="delegation-review-pager">
        <button type="button" disabled={loading || page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {data?.page ?? page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default DelegationReview;
