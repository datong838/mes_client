import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface FinanceWalkthroughItem {
  id: string;
  title: string;
  amount: number;
  currency: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedBy: string;
  submittedAt: string;
}

export interface FinanceWalkthroughSummary {
  totalAmount: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
}

export interface FinanceWalkthroughResponse {
  items: FinanceWalkthroughItem[];
  summary: FinanceWalkthroughSummary;
}

export interface ReviewFinanceWalkthroughApi {
  fetchWalkthrough(): Promise<FinanceWalkthroughResponse>;
  approve(id: string): Promise<FinanceWalkthroughItem>;
  reject(id: string): Promise<FinanceWalkthroughItem>;
}

export type ReviewFinanceWalkthroughErrorCode =
  | 'INVALID_ID'
  | 'ALREADY_DECIDED'
  | 'NETWORK_ERROR';

export class ReviewFinanceWalkthroughError extends Error {
  public readonly code: ReviewFinanceWalkthroughErrorCode;

  constructor(code: ReviewFinanceWalkthroughErrorCode, message: string) {
    super(message);
    this.name = 'ReviewFinanceWalkthroughError';
    this.code = code;
  }
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function validateItemId(id: unknown): string {
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
    throw new ReviewFinanceWalkthroughError('INVALID_ID', 'invalid walkthrough item id');
  }
  return id;
}

export function computeSummary(items: FinanceWalkthroughItem[]): FinanceWalkthroughSummary {
  let totalAmount = 0;
  let pendingCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;
  for (const item of items) {
    totalAmount += item.amount;
    if (item.status === 'pending') pendingCount += 1;
    else if (item.status === 'approved') approvedCount += 1;
    else rejectedCount += 1;
  }
  return { totalAmount, pendingCount, approvedCount, rejectedCount };
}

export interface ReviewFinanceWalkthroughProps {
  api: ReviewFinanceWalkthroughApi;
}

export function ReviewFinanceWalkthrough(props: ReviewFinanceWalkthroughProps): JSX.Element {
  const { api } = props;
  const [items, setItems] = useState<FinanceWalkthroughItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.fetchWalkthrough();
      setItems(response.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'failed to load walkthrough');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo<FinanceWalkthroughSummary>(() => computeSummary(items), [items]);

  const decide = useCallback(
    async (id: string, action: 'approve' | 'reject'): Promise<void> => {
      let safeId: string;
      try {
        safeId = validateItemId(id);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'invalid id');
        return;
      }
      const current = items.find((it) => it.id === safeId);
      if (!current) {
        setError('item not found');
        return;
      }
      if (current.status !== 'pending') {
        setError(new ReviewFinanceWalkthroughError('ALREADY_DECIDED', 'item already decided').message);
        return;
      }
      setBusyId(safeId);
      setError(null);
      try {
        const updated = action === 'approve' ? await api.approve(safeId) : await api.reject(safeId);
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'decision failed');
      } finally {
        setBusyId(null);
      }
    },
    [api, items],
  );

  return (
    <section className="review-finance-walkthrough" data-testid="review-finance-walkthrough">
      <header className="review-finance-walkthrough__header">
        <h1>结算到费用报销 · 财务走查</h1>
        <button type="button" onClick={() => void load()} disabled={loading}>
          刷新
        </button>
      </header>

      <div className="review-finance-walkthrough__summary" data-testid="summary">
        <span data-testid="summary-total">合计：{summary.totalAmount}</span>
        <span data-testid="summary-pending">待处理：{summary.pendingCount}</span>
        <span data-testid="summary-approved">已通过：{summary.approvedCount}</span>
        <span data-testid="summary-rejected">已驳回：{summary.rejectedCount}</span>
      </div>

      {error !== null ? (
        <p className="review-finance-walkthrough__error" role="alert" data-testid="error">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p data-testid="loading">加载中…</p>
      ) : (
        <table className="review-finance-walkthrough__table">
          <thead>
            <tr>
              <th>标题</th>
              <th>金额</th>
              <th>提交人</th>
              <th>提交时间</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} data-testid={`row-${item.id}`}>
                <td>{item.title}</td>
                <td>
                  {item.amount} {item.currency}
                </td>
                <td>{item.submittedBy}</td>
                <td>{item.submittedAt}</td>
                <td>{item.status}</td>
                <td>
                  <button
                    type="button"
                    disabled={item.status !== 'pending' || busyId === item.id}
                    onClick={() => void decide(item.id, 'approve')}
                  >
                    通过
                  </button>
                  <button
                    type="button"
                    disabled={item.status !== 'pending' || busyId === item.id}
                    onClick={() => void decide(item.id, 'reject')}
                  >
                    驳回
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default ReviewFinanceWalkthrough;
