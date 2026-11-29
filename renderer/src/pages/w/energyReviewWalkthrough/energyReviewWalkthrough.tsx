import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface EnergyReviewWalkthroughItem {
  id: string;
  name: string;
  status: 'pending' | 'approved' | 'rejected';
  energyType: string;
  amount: number;
  unit: string;
  updatedAt: string;
}

export interface EnergyReviewWalkthroughApi {
  list(): Promise<EnergyReviewWalkthroughItem[]>;
  approve(id: string): Promise<EnergyReviewWalkthroughItem>;
  reject(id: string): Promise<EnergyReviewWalkthroughItem>;
}

export interface EnergyReviewWalkthroughProps {
  api: EnergyReviewWalkthroughApi;
  onNavigateHome?: () => void;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; items: EnergyReviewWalkthroughItem[] };

export interface ActionState {
  pendingId: string | null;
  error: string | null;
}

const STATUS_LABEL: Record<EnergyReviewWalkthroughItem['status'], string> = {
  pending: '待复核',
  approved: '已通过',
  rejected: '已驳回',
};

export function validateActionId(id: unknown): string {
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new Error('E_INVALID_ID: 复核项 id 不能为空');
  }
  return id.trim();
}

export function summarize(items: readonly EnergyReviewWalkthroughItem[]): {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
} {
  let pending = 0;
  let approved = 0;
  let rejected = 0;
  for (const item of items) {
    if (item.status === 'pending') pending += 1;
    else if (item.status === 'approved') approved += 1;
    else rejected += 1;
  }
  return { total: items.length, pending, approved, rejected };
}

export function EnergyReviewWalkthroughPage(
  props: EnergyReviewWalkthroughProps,
): React.ReactElement {
  const { api, onNavigateHome } = props;
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [action, setAction] = useState<ActionState>({ pendingId: null, error: null });

  const load = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    try {
      const items = await api.list();
      setState({ kind: 'ready', items });
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载复核清单失败';
      setState({ kind: 'error', message });
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const runAction = useCallback(
    async (id: string, kind: 'approve' | 'reject'): Promise<void> => {
      let safeId: string;
      try {
        safeId = validateActionId(id);
      } catch (err) {
        setAction({ pendingId: null, error: err instanceof Error ? err.message : '参数非法' });
        return;
      }
      setAction({ pendingId: safeId, error: null });
      try {
        const updated = kind === 'approve' ? await api.approve(safeId) : await api.reject(safeId);
        setState((prev) => {
          if (prev.kind !== 'ready') return prev;
          return {
            kind: 'ready',
            items: prev.items.map((it) => (it.id === updated.id ? updated : it)),
          };
        });
        setAction({ pendingId: null, error: null });
      } catch (err) {
        const message = err instanceof Error ? err.message : '操作失败';
        setAction({ pendingId: null, error: message });
      }
    },
    [api],
  );

  const summary = useMemo(
    () => (state.kind === 'ready' ? summarize(state.items) : null),
    [state],
  );

  return (
    <div className="energy-review-walkthrough" data-testid="energy-review-walkthrough">
      <header className="energy-review-walkthrough__header">
        <h1>能耗复核走查</h1>
        {onNavigateHome ? (
          <button type="button" onClick={onNavigateHome}>
            返回工作台
          </button>
        ) : null}
      </header>

      {summary ? (
        <section className="energy-review-walkthrough__summary" data-testid="summary">
          <span>总计 {summary.total}</span>
          <span>待复核 {summary.pending}</span>
          <span>已通过 {summary.approved}</span>
          <span>已驳回 {summary.rejected}</span>
        </section>
      ) : null}

      {action.error ? (
        <p className="energy-review-walkthrough__error" role="alert" data-testid="action-error">
          {action.error}
        </p>
      ) : null}

      {state.kind === 'loading' ? <p data-testid="loading">加载中…</p> : null}

      {state.kind === 'error' ? (
        <div data-testid="load-error">
          <p role="alert">{state.message}</p>
          <button type="button" onClick={() => void load()}>
            重试
          </button>
        </div>
      ) : null}

      {state.kind === 'ready' ? (
        state.items.length === 0 ? (
          <p data-testid="empty">暂无待复核能耗项</p>
        ) : (
          <table className="energy-review-walkthrough__table">
            <thead>
              <tr>
                <th>名称</th>
                <th>能源类型</th>
                <th>用量</th>
                <th>状态</th>
                <th>更新时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {state.items.map((item) => (
                <tr key={item.id} data-testid={`row-${item.id}`}>
                  <td>{item.name}</td>
                  <td>{item.energyType}</td>
                  <td>
                    {item.amount} {item.unit}
                  </td>
                  <td>{STATUS_LABEL[item.status]}</td>
                  <td>{item.updatedAt}</td>
                  <td>
                    <button
                      type="button"
                      disabled={action.pendingId !== null || item.status !== 'pending'}
                      onClick={() => void runAction(item.id, 'approve')}
                    >
                      通过
                    </button>
                    <button
                      type="button"
                      disabled={action.pendingId !== null || item.status !== 'pending'}
                      onClick={() => void runAction(item.id, 'reject')}
                    >
                      驳回
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      ) : null}
    </div>
  );
}

export default EnergyReviewWalkthroughPage;
