import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type OrderLifecycleStage =
  | 'created'
  | 'approved'
  | 'paid'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export interface OrderLifecycleEvent {
  id: string;
  orderId: string;
  stage: OrderLifecycleStage;
  message: string;
  operator: string;
  occurredAt: string;
}

export interface OrderLifecycleSummary {
  orderId: string;
  currentStage: OrderLifecycleStage;
  events: OrderLifecycleEvent[];
}

export interface OrderLifecycleApi {
  fetchLifecycle(orderId: string): Promise<OrderLifecycleSummary>;
  applyApprovedChange(orderId: string, changeId: string): Promise<OrderLifecycleSummary>;
}

export type OrderLifecycleErrorCode =
  | 'INVALID_ORDER_ID'
  | 'INVALID_CHANGE_ID'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'NETWORK_ERROR';

export class OrderLifecycleError extends Error {
  public readonly code: OrderLifecycleErrorCode;

  constructor(code: OrderLifecycleErrorCode, message: string) {
    super(message);
    this.name = 'OrderLifecycleError';
    this.code = code;
  }
}

const ORDER_ID_PATTERN = /^[A-Za-z0-9_-]{3,64}$/;
const CHANGE_ID_PATTERN = /^[A-Za-z0-9_-]{3,64}$/;

export function validateOrderId(orderId: string): string {
  const trimmed = typeof orderId === 'string' ? orderId.trim() : '';
  if (!ORDER_ID_PATTERN.test(trimmed)) {
    throw new OrderLifecycleError('INVALID_ORDER_ID', '订单号格式非法');
  }
  return trimmed;
}

export function validateChangeId(changeId: string): string {
  const trimmed = typeof changeId === 'string' ? changeId.trim() : '';
  if (!CHANGE_ID_PATTERN.test(trimmed)) {
    throw new OrderLifecycleError('INVALID_CHANGE_ID', '变更单号格式非法');
  }
  return trimmed;
}

const STAGE_LABELS: Record<OrderLifecycleStage, string> = {
  created: '已创建',
  approved: '已审批',
  paid: '已支付',
  shipped: '已发货',
  completed: '已完成',
  cancelled: '已取消',
};

const STAGE_ORDER: OrderLifecycleStage[] = [
  'created',
  'approved',
  'paid',
  'shipped',
  'completed',
];

export interface OrderLifecyclePageProps {
  api: OrderLifecycleApi;
  initialOrderId?: string;
}

export function OrderLifecyclePage(props: OrderLifecyclePageProps): JSX.Element {
  const { api, initialOrderId } = props;
  const [orderIdInput, setOrderIdInput] = useState<string>(initialOrderId ?? '');
  const [changeIdInput, setChangeIdInput] = useState<string>('');
  const [summary, setSummary] = useState<OrderLifecycleSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadLifecycle = useCallback(
    async (rawOrderId: string): Promise<void> => {
      setError(null);
      setNotice(null);
      let orderId: string;
      try {
        orderId = validateOrderId(rawOrderId);
      } catch (err) {
        setError(err instanceof OrderLifecycleError ? err.message : '订单号校验失败');
        return;
      }
      setLoading(true);
      try {
        const data = await api.fetchLifecycle(orderId);
        setSummary(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载订单生命周期失败');
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    if (initialOrderId && initialOrderId.trim().length > 0) {
      void loadLifecycle(initialOrderId);
    }
  }, [initialOrderId, loadLifecycle]);

  const handleApplyChange = useCallback(async (): Promise<void> => {
    setError(null);
    setNotice(null);
    let orderId: string;
    let changeId: string;
    try {
      orderId = validateOrderId(orderIdInput);
      changeId = validateChangeId(changeIdInput);
    } catch (err) {
      setError(err instanceof OrderLifecycleError ? err.message : '参数校验失败');
      return;
    }
    if (submitting) {
      return;
    }
    setSubmitting(true);
    try {
      const data = await api.applyApprovedChange(orderId, changeId);
      setSummary(data);
      setNotice(`变更单 ${changeId} 已应用`);
    } catch (err) {
      if (err instanceof OrderLifecycleError && err.code === 'CONFLICT') {
        setNotice('该变更单已应用，无需重复提交');
      } else {
        setError(err instanceof Error ? err.message : '应用变更失败');
      }
    } finally {
      setSubmitting(false);
    }
  }, [api, orderIdInput, changeIdInput, submitting]);

  const stageIndex = useMemo(() => {
    if (!summary) {
      return -1;
    }
    return STAGE_ORDER.indexOf(summary.currentStage);
  }, [summary]);

  return (
    <div className="order-lifecycle-page" data-testid="order-lifecycle-page">
      <header className="order-lifecycle-header">
        <h1>订单变更与生命周期</h1>
        <p className="order-lifecycle-subtitle">查询订单生命周期轨迹，并应用已审批的订单变更。</p>
      </header>

      <section className="order-lifecycle-query" aria-label="订单查询">
        <label htmlFor="order-id-input">订单号</label>
        <input
          id="order-id-input"
          data-testid="order-id-input"
          value={orderIdInput}
          onChange={(e) => setOrderIdInput(e.target.value)}
          placeholder="例如 ORD-20240001"
        />
        <button
          type="button"
          data-testid="load-button"
          disabled={loading}
          onClick={() => void loadLifecycle(orderIdInput)}
        >
          {loading ? '加载中…' : '查询生命周期'}
        </button>
      </section>

      <section className="order-lifecycle-change" aria-label="应用变更">
        <label htmlFor="change-id-input">变更单号</label>
        <input
          id="change-id-input"
          data-testid="change-id-input"
          value={changeIdInput}
          onChange={(e) => setChangeIdInput(e.target.value)}
          placeholder="例如 CHG-20240001"
        />
        <button
          type="button"
          data-testid="apply-button"
          disabled={submitting}
          onClick={() => void handleApplyChange()}
        >
          {submitting ? '提交中…' : '应用已审批变更'}
        </button>
      </section>

      {error ? (
        <div className="order-lifecycle-error" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="order-lifecycle-notice" role="status" data-testid="notice-banner">
          {notice}
        </div>
      ) : null}

      {summary ? (
        <section className="order-lifecycle-detail" data-testid="lifecycle-detail">
          <h2>订单 {summary.orderId}</h2>
          <ol className="order-lifecycle-stages" data-testid="stage-track">
            {STAGE_ORDER.map((stage, idx) => (
              <li
                key={stage}
                className={idx <= stageIndex ? 'stage stage-active' : 'stage'}
                data-testid={`stage-${stage}`}
              >
                {STAGE_LABELS[stage]}
              </li>
            ))}
          </ol>
          <p data-testid="current-stage">当前状态：{STAGE_LABELS[summary.currentStage]}</p>
          <ul className="order-lifecycle-events" data-testid="event-list">
            {summary.events.map((event) => (
              <li key={event.id} data-testid={`event-${event.id}`}>
                <span className="event-stage">{STAGE_LABELS[event.stage]}</span>
                <span className="event-message">{event.message}</span>
                <span className="event-operator">{event.operator}</span>
                <time className="event-time">{event.occurredAt}</time>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

export default OrderLifecyclePage;
