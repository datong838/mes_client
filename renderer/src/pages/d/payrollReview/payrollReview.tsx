import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface PayrollReviewItem {
  id: string;
  employeeId: string;
  employeeName: string;
  period: string;
  grossAmount: number;
  netAmount: number;
  currency: string;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  updatedAt: string;
}

export interface PayrollReviewListResponse {
  items: PayrollReviewItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PayrollReviewActionResponse {
  id: string;
  status: PayrollReviewItem['status'];
  updatedAt: string;
}

export interface PayrollReviewApi {
  list(params: { page: number; pageSize: number; period?: string; status?: string }): Promise<PayrollReviewListResponse>;
  approve(id: string): Promise<PayrollReviewActionResponse>;
  reject(id: string, reason: string): Promise<PayrollReviewActionResponse>;
  pay(id: string): Promise<PayrollReviewActionResponse>;
}

export type PayrollReviewErrorCode =
  | 'INVALID_PARAM'
  | 'NETWORK_ERROR'
  | 'API_ERROR'
  | 'DUPLICATE_ACTION';

export class PayrollReviewError extends Error {
  readonly code: PayrollReviewErrorCode;
  constructor(code: PayrollReviewErrorCode, message: string) {
    super(message);
    this.name = 'PayrollReviewError';
    this.code = code;
  }
}

export interface PayrollReviewPageProps {
  api: PayrollReviewApi;
  initialPeriod?: string;
  pageSize?: number;
}

const DEFAULT_PAGE_SIZE = 20;
const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validateListParams(params: {
  page: number;
  pageSize: number;
  period?: string;
  status?: string;
}): void {
  if (!Number.isInteger(params.page) || params.page < 1) {
    throw new PayrollReviewError('INVALID_PARAM', 'page must be a positive integer');
  }
  if (!Number.isInteger(params.pageSize) || params.pageSize < 1 || params.pageSize > 200) {
    throw new PayrollReviewError('INVALID_PARAM', 'pageSize must be an integer between 1 and 200');
  }
  if (params.period !== undefined && !PERIOD_PATTERN.test(params.period)) {
    throw new PayrollReviewError('INVALID_PARAM', 'period must match YYYY-MM');
  }
  if (
    params.status !== undefined &&
    !['pending', 'approved', 'rejected', 'paid'].includes(params.status)
  ) {
    throw new PayrollReviewError('INVALID_PARAM', 'status is not a valid payroll status');
  }
}

export function validateActionId(id: string): void {
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new PayrollReviewError('INVALID_PARAM', 'id must be a non-empty string');
  }
}

export function validateRejectReason(reason: string): void {
  if (typeof reason !== 'string' || reason.trim().length === 0) {
    throw new PayrollReviewError('INVALID_PARAM', 'reject reason must be a non-empty string');
  }
  if (reason.length > 500) {
    throw new PayrollReviewError('INVALID_PARAM', 'reject reason must be at most 500 characters');
  }
}

function formatAmount(amount: number, currency: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency} ${safe.toFixed(2)}`;
}

const STATUS_LABEL: Record<PayrollReviewItem['status'], string> = {
  pending: '待审核',
  approved: '已审核',
  rejected: '已驳回',
  paid: '已支付',
};

export const PayrollReviewPage: React.FC<PayrollReviewPageProps> = ({
  api,
  initialPeriod,
  pageSize = DEFAULT_PAGE_SIZE,
}) => {
  const [period, setPeriod] = useState<string>(initialPeriod ?? '');
  const [status, setStatus] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [items, setItems] = useState<PayrollReviewItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');

  const totalPages = useMemo(() => {
    if (total <= 0) return 1;
    return Math.max(1, Math.ceil(total / pageSize));
  }, [total, pageSize]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: { page: number; pageSize: number; period?: string; status?: string } = {
        page,
        pageSize,
      };
      if (period) params.period = period;
      if (status) params.status = status;
      validateListParams(params);
      const res = await api.list(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      if (e instanceof PayrollReviewError) {
        setError(`${e.code}: ${e.message}`);
      } else if (e instanceof Error) {
        setError(`NETWORK_ERROR: ${e.message}`);
      } else {
        setError('API_ERROR: unknown error');
      }
    } finally {
      setLoading(false);
    }
  }, [api, page, pageSize, period, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const runAction = useCallback(
    async (id: string, action: () => Promise<PayrollReviewActionResponse>) => {
      validateActionId(id);
      if (busyId !== null) {
        throw new PayrollReviewError('DUPLICATE_ACTION', 'another action is in progress');
      }
      setBusyId(id);
      setError(null);
      try {
        const res = await action();
        setItems((prev) =>
          prev.map((it) =>
            it.id === res.id ? { ...it, status: res.status, updatedAt: res.updatedAt } : it,
          ),
        );
      } catch (e) {
        if (e instanceof PayrollReviewError) {
          setError(`${e.code}: ${e.message}`);
        } else if (e instanceof Error) {
          setError(`API_ERROR: ${e.message}`);
        } else {
          setError('API_ERROR: unknown error');
        }
      } finally {
        setBusyId(null);
      }
    },
    [busyId],
  );

  const handleApprove = useCallback(
    (id: string) => {
      void runAction(id, () => api.approve(id));
    },
    [api, runAction],
  );

  const handlePay = useCallback(
    (id: string) => {
      void runAction(id, () => api.pay(id));
    },
    [api, runAction],
  );

  const submitReject = useCallback(() => {
    if (rejectTarget === null) return;
    try {
      validateRejectReason(rejectReason);
    } catch (e) {
      if (e instanceof PayrollReviewError) {
        setError(`${e.code}: ${e.message}`);
        return;
      }
      throw e;
    }
    const target = rejectTarget;
    const reason = rejectReason.trim();
    setRejectTarget(null);
    setRejectReason('');
    void runAction(target, () => api.reject(target, reason));
  }, [api, rejectReason, rejectTarget, runAction]);

  return (
    <div className="payroll-review-page" data-testid="payroll-review-page">
      <header className="payroll-review-header">
        <h1>工资审核与支付</h1>
        <p className="payroll-review-subtitle">审核工资单并执行支付操作</p>
      </header>

      <section className="payroll-review-filters">
        <label>
          账期
          <input
            type="text"
            placeholder="YYYY-MM"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              setPage(1);
            }}
            data-testid="filter-period"
          />
        </label>
        <label>
          状态
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            data-testid="filter-status"
          >
            <option value="">全部</option>
            <option value="pending">待审核</option>
            <option value="approved">已审核</option>
            <option value="rejected">已驳回</option>
            <option value="paid">已支付</option>
          </select>
        </label>
        <button type="button" onClick={() => void load()} disabled={loading} data-testid="refresh">
          刷新
        </button>
      </section>

      {error !== null && (
        <div className="payroll-review-error" role="alert" data-testid="error-banner">
          {error}
        </div>
      )}

      <section className="payroll-review-table-wrap">
        {loading ? (
          <div data-testid="loading">加载中…</div>
        ) : items.length === 0 ? (
          <div data-testid="empty">暂无工资单</div>
        ) : (
          <table className="payroll-review-table">
            <thead>
              <tr>
                <th>员工</th>
                <th>账期</th>
                <th>应发</th>
                <th>实发</th>
                <th>状态</th>
                <th>更新时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} data-testid={`row-${it.id}`}>
                  <td>{it.employeeName}</td>
                  <td>{it.period}</td>
                  <td>{formatAmount(it.grossAmount, it.currency)}</td>
                  <td>{formatAmount(it.netAmount, it.currency)}</td>
                  <td>{STATUS_LABEL[it.status]}</td>
                  <td>{it.updatedAt}</td>
                  <td>
                    {it.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleApprove(it.id)}
                          data-testid={`approve-${it.id}`}
                        >
                          通过
                        </button>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => {
                            setRejectTarget(it.id);
                            setRejectReason('');
                          }}
                          data-testid={`reject-${it.id}`}
                        >
                          驳回
                        </button>
                      </>
                    )}
                    {it.status === 'approved' && (
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => handlePay(it.id)}
                        data-testid={`pay-${it.id}`}
                      >
                        支付
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {rejectTarget !== null && (
        <div className="payroll-review-reject-dialog" role="dialog" data-testid="reject-dialog">
          <label>
            驳回原因
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              data-testid="reject-reason"
            />
          </label>
          <button type="button" onClick={submitReject} data-testid="reject-submit">
            确认驳回
          </button>
          <button
            type="button"
            onClick={() => {
              setRejectTarget(null);
              setRejectReason('');
            }}
            data-testid="reject-cancel"
          >
            取消
          </button>
        </div>
      )}

      <footer className="payroll-review-pager">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          data-testid="prev-page"
        >
          上一页
        </button>
        <span data-testid="page-indicator">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
          data-testid="next-page"
        >
          下一页
        </button>
      </footer>
    </div>
  );
};

export default PayrollReviewPage;
