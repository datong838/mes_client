import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type FinanceTaskStatus = 'pending' | 'processing' | 'done' | 'rejected';

export interface FinanceTaskRouteItem {
  id: string;
  taskNo: string;
  direction: 'receipt' | 'payment';
  counterparty: string;
  amount: number;
  currency: string;
  status: FinanceTaskStatus;
  dueDate: string;
  writeOffRef?: string;
  remark?: string;
}

export interface FinanceTaskRouteListResult {
  items: FinanceTaskRouteItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface FinanceTaskRouteQuery {
  keyword?: string;
  status?: FinanceTaskStatus | 'all';
  direction?: 'receipt' | 'payment' | 'all';
  page?: number;
  pageSize?: number;
}

export interface FinanceTaskRouteApi {
  list(query: FinanceTaskRouteQuery): Promise<FinanceTaskRouteListResult>;
  writeOff(id: string, writeOffRef: string): Promise<FinanceTaskRouteItem>;
}

export type FinanceTaskRouteErrorCode =
  | 'INVALID_QUERY'
  | 'INVALID_WRITE_OFF'
  | 'DUPLICATE_WRITE_OFF'
  | 'NOT_FOUND'
  | 'NETWORK_ERROR';

export class FinanceTaskRouteError extends Error {
  readonly code: FinanceTaskRouteErrorCode;

  constructor(code: FinanceTaskRouteErrorCode, message: string) {
    super(message);
    this.name = 'FinanceTaskRouteError';
    this.code = code;
  }
}

export const FINANCE_TASK_STATUS_LABEL: Record<FinanceTaskStatus, string> = {
  pending: '待处理',
  processing: '处理中',
  done: '已核销',
  rejected: '已驳回',
};

export const FINANCE_TASK_DIRECTION_LABEL: Record<'receipt' | 'payment', string> = {
  receipt: '收款',
  payment: '付款',
};

const DEFAULT_PAGE_SIZE = 20;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateQuery(query: FinanceTaskRouteQuery): FinanceTaskRouteQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(page) || page < 1) {
    throw new FinanceTaskRouteError('INVALID_QUERY', 'page 必须为正整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new FinanceTaskRouteError('INVALID_QUERY', 'pageSize 必须在 1-200 之间');
  }
  if (query.status !== undefined && !['all', 'pending', 'processing', 'done', 'rejected'].includes(query.status)) {
    throw new FinanceTaskRouteError('INVALID_QUERY', 'status 非法');
  }
  if (query.direction !== undefined && !['all', 'receipt', 'payment'].includes(query.direction)) {
    throw new FinanceTaskRouteError('INVALID_QUERY', 'direction 非法');
  }
  return {
    keyword: isNonEmptyString(query.keyword) ? query.keyword.trim() : undefined,
    status: query.status ?? 'all',
    direction: query.direction ?? 'all',
    page,
    pageSize,
  };
}

export function validateWriteOff(id: string, writeOffRef: string): { id: string; writeOffRef: string } {
  if (!isNonEmptyString(id)) {
    throw new FinanceTaskRouteError('INVALID_WRITE_OFF', '任务 ID 不能为空');
  }
  if (!isNonEmptyString(writeOffRef)) {
    throw new FinanceTaskRouteError('INVALID_WRITE_OFF', '核销单号不能为空');
  }
  return { id: id.trim(), writeOffRef: writeOffRef.trim() };
}

export function formatAmount(amount: number, currency: string): string {
  if (!Number.isFinite(amount)) {
    return '-';
  }
  const fixed = amount.toFixed(2);
  return `${currency} ${fixed}`;
}

export interface FinanceTaskRoutePageProps {
  api: FinanceTaskRouteApi;
}

export function FinanceTaskRoutePage({ api }: FinanceTaskRoutePageProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<FinanceTaskStatus | 'all'>('all');
  const [direction, setDirection] = useState<'receipt' | 'payment' | 'all'>('all');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<FinanceTaskRouteItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [writeOffTarget, setWriteOffTarget] = useState<FinanceTaskRouteItem | null>(null);
  const [writeOffRef, setWriteOffRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const pageSize = DEFAULT_PAGE_SIZE;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = validateQuery({ keyword, status, direction, page, pageSize });
      const result = await api.list(query);
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      const message = err instanceof FinanceTaskRouteError ? err.message : '加载资金收付任务失败';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [api, keyword, status, direction, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total]);

  const openWriteOff = useCallback((item: FinanceTaskRouteItem) => {
    if (item.status === 'done') {
      setError('该任务已完成核销，不能重复提交');
      return;
    }
    setWriteOffTarget(item);
    setWriteOffRef(item.writeOffRef ?? '');
    setError(null);
  }, []);

  const submitWriteOff = useCallback(async () => {
    if (!writeOffTarget) {
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const payload = validateWriteOff(writeOffTarget.id, writeOffRef);
      const updated = await api.writeOff(payload.id, payload.writeOffRef);
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      setWriteOffTarget(null);
      setWriteOffRef('');
    } catch (err) {
      const message = err instanceof FinanceTaskRouteError ? err.message : '核销提交失败';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }, [api, writeOffTarget, writeOffRef]);

  return (
    <div className="finance-task-route-page" data-testid="finance-task-route-page">
      <header className="finance-task-route-header">
        <h1>资金收付与核销跟进</h1>
        <p className="finance-task-route-subtitle">跟踪资金收付任务，完成核销登记与跟进。</p>
      </header>

      <section className="finance-task-route-filters" aria-label="筛选条件">
        <input
          type="text"
          placeholder="任务号 / 往来单位"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          aria-label="关键字"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as FinanceTaskStatus | 'all');
            setPage(1);
          }}
          aria-label="状态"
        >
          <option value="all">全部状态</option>
          <option value="pending">待处理</option>
          <option value="processing">处理中</option>
          <option value="done">已核销</option>
          <option value="rejected">已驳回</option>
        </select>
        <select
          value={direction}
          onChange={(e) => {
            setDirection(e.target.value as 'receipt' | 'payment' | 'all');
            setPage(1);
          }}
          aria-label="收付方向"
        >
          <option value="all">全部方向</option>
          <option value="receipt">收款</option>
          <option value="payment">付款</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="finance-task-route-error" role="alert">
          {error}
        </div>
      ) : null}

      <table className="finance-task-route-table">
        <thead>
          <tr>
            <th>任务号</th>
            <th>方向</th>
            <th>往来单位</th>
            <th>金额</th>
            <th>到期日</th>
            <th>状态</th>
            <th>核销单号</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={8} className="finance-task-route-empty">
                暂无资金收付任务
              </td>
            </tr>
          ) : null}
          {items.map((item) => (
            <tr key={item.id} data-testid={`finance-task-row-${item.id}`}>
              <td>{item.taskNo}</td>
              <td>{FINANCE_TASK_DIRECTION_LABEL[item.direction]}</td>
              <td>{item.counterparty}</td>
              <td>{formatAmount(item.amount, item.currency)}</td>
              <td>{item.dueDate}</td>
              <td>{FINANCE_TASK_STATUS_LABEL[item.status]}</td>
              <td>{item.writeOffRef ?? '-'}</td>
              <td>
                <button
                  type="button"
                  onClick={() => openWriteOff(item)}
                  disabled={item.status === 'done'}
                >
                  {item.status === 'done' ? '已核销' : '核销'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer className="finance-task-route-pager">
        <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || loading}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages || loading}
        >
          下一页
        </button>
      </footer>

      {writeOffTarget ? (
        <div className="finance-task-route-dialog" role="dialog" aria-label="核销登记">
          <h2>核销登记 - {writeOffTarget.taskNo}</h2>
          <label>
            核销单号
            <input
              type="text"
              value={writeOffRef}
              onChange={(e) => setWriteOffRef(e.target.value)}
              aria-label="核销单号"
            />
          </label>
          <div className="finance-task-route-dialog-actions">
            <button type="button" onClick={() => void submitWriteOff()} disabled={submitting}>
              {submitting ? '提交中…' : '提交核销'}
            </button>
            <button
              type="button"
              onClick={() => {
                setWriteOffTarget(null);
                setWriteOffRef('');
              }}
              disabled={submitting}
            >
              取消
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default FinanceTaskRoutePage;
