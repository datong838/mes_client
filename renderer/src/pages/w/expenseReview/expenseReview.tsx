import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface ExpenseReviewItem {
  id: string;
  applicant: string;
  department: string;
  category: string;
  amount: number;
  currency: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  note?: string;
}

export interface ExpenseReviewApi {
  list(): Promise<ExpenseReviewItem[]>;
  approve(id: string): Promise<ExpenseReviewItem>;
  reject(id: string, reason: string): Promise<ExpenseReviewItem>;
}

export type ReviewAction = 'approve' | 'reject';

export interface ExpenseReviewError {
  code: 'INVALID_INPUT' | 'NOT_FOUND' | 'CONFLICT' | 'NETWORK';
  message: string;
}

export class ExpenseReviewValidationError extends Error {
  public readonly code: ExpenseReviewError['code'];
  constructor(code: ExpenseReviewError['code'], message: string) {
    super(message);
    this.name = 'ExpenseReviewValidationError';
    this.code = code;
  }
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function validateReviewInput(id: string, action: ReviewAction, reason?: string): void {
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
    throw new ExpenseReviewValidationError('INVALID_INPUT', '无效的单据 ID');
  }
  if (action !== 'approve' && action !== 'reject') {
    throw new ExpenseReviewValidationError('INVALID_INPUT', '无效的操作类型');
  }
  if (action === 'reject') {
    if (typeof reason !== 'string' || reason.trim().length < 2 || reason.trim().length > 200) {
      throw new ExpenseReviewValidationError('INVALID_INPUT', '驳回原因需为 2-200 字符');
    }
  }
}

export interface ExpenseReviewService {
  load(): Promise<ExpenseReviewItem[]>;
  submit(id: string, action: ReviewAction, reason?: string): Promise<ExpenseReviewItem>;
}

export function createExpenseReviewService(api: ExpenseReviewApi): ExpenseReviewService {
  const inflight = new Map<string, Promise<ExpenseReviewItem>>();
  return {
    async load(): Promise<ExpenseReviewItem[]> {
      try {
        const items = await api.list();
        if (!Array.isArray(items)) {
          throw new ExpenseReviewValidationError('NETWORK', '返回数据格式错误');
        }
        return items;
      } catch (err) {
        if (err instanceof ExpenseReviewValidationError) throw err;
        throw new ExpenseReviewValidationError('NETWORK', '加载费用报销单失败');
      }
    },
    async submit(id: string, action: ReviewAction, reason?: string): Promise<ExpenseReviewItem> {
      validateReviewInput(id, action, reason);
      const key = `${action}:${id}`;
      const existing = inflight.get(key);
      if (existing) {
        return existing;
      }
      const task = (async (): Promise<ExpenseReviewItem> => {
        try {
          if (action === 'approve') {
            return await api.approve(id);
          }
          return await api.reject(id, (reason ?? '').trim());
        } catch (err) {
          if (err instanceof ExpenseReviewValidationError) throw err;
          throw new ExpenseReviewValidationError('NETWORK', '提交审核结果失败');
        } finally {
          inflight.delete(key);
        }
      })();
      inflight.set(key, task);
      return task;
    },
  };
}

export interface ExpenseReviewPageProps {
  api: ExpenseReviewApi;
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; items: ExpenseReviewItem[] };

const STATUS_LABEL: Record<ExpenseReviewItem['status'], string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已驳回',
};

export function ExpenseReviewPage(props: ExpenseReviewPageProps): JSX.Element {
  const service = useMemo(() => createExpenseReviewService(props.api), [props.api]);
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string>('');
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');

  const reload = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    try {
      const items = await service.load();
      setState({ kind: 'ready', items });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '未知错误';
      setState({ kind: 'error', message: msg });
    }
  }, [service]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const applyResult = useCallback((updated: ExpenseReviewItem): void => {
    setState((prev) => {
      if (prev.kind !== 'ready') return prev;
      return {
        kind: 'ready',
        items: prev.items.map((it) => (it.id === updated.id ? updated : it)),
      };
    });
  }, []);

  const handleApprove = useCallback(
    async (id: string): Promise<void> => {
      setBusyId(id);
      setMessage('');
      try {
        const updated = await service.submit(id, 'approve');
        applyResult(updated);
        setMessage(`单据 ${id} 已通过`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '操作失败';
        setMessage(msg);
      } finally {
        setBusyId(null);
      }
    },
    [service, applyResult],
  );

  const handleRejectSubmit = useCallback(async (): Promise<void> => {
    if (rejectTarget === null) return;
    const id = rejectTarget;
    setBusyId(id);
    setMessage('');
    try {
      const updated = await service.submit(id, 'reject', rejectReason);
      applyResult(updated);
      setMessage(`单据 ${id} 已驳回`);
      setRejectTarget(null);
      setRejectReason('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '操作失败';
      setMessage(msg);
    } finally {
      setBusyId(null);
    }
  }, [rejectTarget, rejectReason, service, applyResult]);

  const totalAmount = useMemo(() => {
    if (state.kind !== 'ready') return 0;
    return state.items.reduce((sum, it) => sum + it.amount, 0);
  }, [state]);

  return (
    <div className="expense-review-page" data-testid="expense-review-page">
      <header className="expense-review-header">
        <h1>费用与报销核对</h1>
        <button type="button" onClick={() => void reload()} data-testid="reload-btn">
          刷新
        </button>
      </header>

      {state.kind === 'loading' && <p data-testid="loading">加载中…</p>}
      {state.kind === 'error' && (
        <p className="error" data-testid="error">
          {state.message}
        </p>
      )}

      {state.kind === 'ready' && (
        <>
          <div className="summary" data-testid="summary">
            共 {state.items.length} 条，合计 {totalAmount.toFixed(2)}
          </div>
          <table className="expense-review-table">
            <thead>
              <tr>
                <th>单号</th>
                <th>申请人</th>
                <th>部门</th>
                <th>类别</th>
                <th>金额</th>
                <th>提交时间</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {state.items.map((it) => (
                <tr key={it.id} data-testid={`row-${it.id}`}>
                  <td>{it.id}</td>
                  <td>{it.applicant}</td>
                  <td>{it.department}</td>
                  <td>{it.category}</td>
                  <td>
                    {it.amount.toFixed(2)} {it.currency}
                  </td>
                  <td>{it.submittedAt}</td>
                  <td>{STATUS_LABEL[it.status]}</td>
                  <td>
                    {it.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          disabled={busyId === it.id}
                          onClick={() => void handleApprove(it.id)}
                          data-testid={`approve-${it.id}`}
                        >
                          通过
                        </button>
                        <button
                          type="button"
                          disabled={busyId === it.id}
                          onClick={() => {
                            setRejectTarget(it.id);
                            setRejectReason('');
                          }}
                          data-testid={`reject-${it.id}`}
                        >
                          驳回
                        </button>
                      </>
                    ) : (
                      <span>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {rejectTarget !== null && (
        <div className="reject-dialog" data-testid="reject-dialog">
          <label htmlFor="reject-reason">驳回原因</label>
          <input
            id="reject-reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            data-testid="reject-reason-input"
          />
          <button
            type="button"
            disabled={busyId !== null}
            onClick={() => void handleRejectSubmit()}
            data-testid="reject-confirm"
          >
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

      {message !== '' && (
        <p className="message" data-testid="message">
          {message}
        </p>
      )}
    </div>
  );
}

export default ExpenseReviewPage;
