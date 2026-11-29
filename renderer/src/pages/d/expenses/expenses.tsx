import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface ExpenseItem {
  id: string;
  title: string;
  amount: number;
  currency: string;
  category: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  submittedAt: string;
  applicant: string;
}

export interface ExpenseListResponse {
  items: ExpenseItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ExpenseApiClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface ExpensesPageProps {
  client: ExpenseApiClient;
  pageSize?: number;
}

export type ExpensesErrorCode =
  | 'INVALID_PAGE'
  | 'INVALID_PAGE_SIZE'
  | 'INVALID_STATUS_FILTER'
  | 'FETCH_FAILED'
  | 'APPROVE_FAILED';

export interface ExpensesError {
  code: ExpensesErrorCode;
  message: string;
}

const STATUS_VALUES: ReadonlyArray<ExpenseItem['status']> = [
  'draft',
  'submitted',
  'approved',
  'rejected',
];

const STATUS_LABELS: Record<ExpenseItem['status'], string> = {
  draft: '草稿',
  submitted: '已提交',
  approved: '已通过',
  rejected: '已驳回',
};

export function validatePage(page: number): ExpensesError | null {
  if (!Number.isInteger(page) || page < 1) {
    return { code: 'INVALID_PAGE', message: '页码必须为大于等于 1 的整数' };
  }
  return null;
}

export function validatePageSize(pageSize: number): ExpensesError | null {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    return { code: 'INVALID_PAGE_SIZE', message: '每页条数必须为 1-100 的整数' };
  }
  return null;
}

export function validateStatusFilter(
  status: string | null,
): ExpensesError | null {
  if (status === null || status === '') {
    return null;
  }
  if (!STATUS_VALUES.includes(status as ExpenseItem['status'])) {
    return { code: 'INVALID_STATUS_FILTER', message: `非法状态过滤值: ${status}` };
  }
  return null;
}

export function formatAmount(amount: number, currency: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency} ${safe.toFixed(2)}`;
}

export function ExpensesPage(props: ExpensesPageProps): JSX.Element {
  const { client } = props;
  const pageSize = props.pageSize ?? 20;

  const [items, setItems] = useState<ExpenseItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ExpensesError | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    const pageErr = validatePage(page);
    if (pageErr) {
      setError(pageErr);
      return;
    }
    const sizeErr = validatePageSize(pageSize);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    const statusErr = validateStatusFilter(statusFilter);
    if (statusErr) {
      setError(statusErr);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const query: Record<string, string | number> = {
        page,
        pageSize,
      };
      if (statusFilter !== '') {
        query.status = statusFilter;
      }
      const res = await client.get<ExpenseListResponse>(
        '/api/expense/list',
        query,
      );
      setItems(Array.isArray(res.items) ? res.items : []);
      setTotal(typeof res.total === 'number' ? res.total : 0);
    } catch (e) {
      setError({
        code: 'FETCH_FAILED',
        message: e instanceof Error ? e.message : '费用列表加载失败',
      });
    } finally {
      setLoading(false);
    }
  }, [client, page, pageSize, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const approve = useCallback(
    async (id: string): Promise<void> => {
      if (pendingId !== null) {
        return;
      }
      setPendingId(id);
      setError(null);
      try {
        await client.post<{ ok: boolean }>('/api/expense/approve', { id });
        await load();
      } catch (e) {
        setError({
          code: 'APPROVE_FAILED',
          message: e instanceof Error ? e.message : '审批失败',
        });
      } finally {
        setPendingId(null);
      }
    },
    [client, load, pendingId],
  );

  const totalPages = useMemo(() => {
    if (pageSize <= 0) {
      return 1;
    }
    return Math.max(1, Math.ceil(total / pageSize));
  }, [total, pageSize]);

  return (
    <section className="page-expenses" data-testid="page-expenses">
      <header className="page-expenses__header">
        <h1>费用与报销</h1>
        <div className="page-expenses__filters">
          <label htmlFor="expense-status-filter">状态</label>
          <select
            id="expense-status-filter"
            data-testid="expense-status-filter"
            value={statusFilter}
            onChange={(ev) => {
              setPage(1);
              setStatusFilter(ev.target.value);
            }}
          >
            <option value="">全部</option>
            {STATUS_VALUES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </header>

      {error !== null ? (
        <div className="page-expenses__error" data-testid="expense-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {loading ? (
        <div data-testid="expense-loading">加载中…</div>
      ) : (
        <table className="page-expenses__table">
          <thead>
            <tr>
              <th>标题</th>
              <th>申请人</th>
              <th>类别</th>
              <th>金额</th>
              <th>状态</th>
              <th>提交时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} data-testid="expense-empty">
                  暂无费用记录
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} data-testid={`expense-row-${item.id}`}>
                  <td>{item.title}</td>
                  <td>{item.applicant}</td>
                  <td>{item.category}</td>
                  <td>{formatAmount(item.amount, item.currency)}</td>
                  <td>{STATUS_LABELS[item.status] ?? item.status}</td>
                  <td>{item.submittedAt}</td>
                  <td>
                    {item.status === 'submitted' ? (
                      <button
                        type="button"
                        data-testid={`expense-approve-${item.id}`}
                        disabled={pendingId !== null}
                        onClick={() => {
                          void approve(item.id);
                        }}
                      >
                        通过
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      <footer className="page-expenses__pager">
        <button
          type="button"
          data-testid="expense-prev"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="expense-page-info">
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          data-testid="expense-next"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </section>
  );
}

export default ExpensesPage;
