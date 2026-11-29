import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.orderSettlement
 * 查看订单交付与结算 页面
 *
 * 数据来源：真实 HTTP API（不 mock）
 *  - GET  /api/order/delivery?orderId=...        订单交付信息
 *  - GET  /api/settlement/acceptance?orderId=... 验收与结算信息
 *  - POST /api/settlement/settle                 触发结算（幂等：携带 idempotencyKey）
 */

export interface OrderDeliveryItem {
  orderId: string;
  orderNo: string;
  customerName: string;
  deliveryStatus: 'PENDING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  deliveredAt: string | null;
  items: Array<{
    skuId: string;
    skuName: string;
    quantity: number;
    unitPrice: number;
  }>;
}

export interface SettlementAcceptanceInfo {
  orderId: string;
  acceptanceStatus: 'NOT_ACCEPTED' | 'ACCEPTED' | 'REJECTED';
  acceptedAt: string | null;
  settlementStatus: 'UNSETTLED' | 'SETTLING' | 'SETTLED';
  settledAt: string | null;
  totalAmount: number;
  settledAmount: number;
  provenanceRef: string | null;
}

export interface OrderSettlementView {
  delivery: OrderDeliveryItem;
  settlement: SettlementAcceptanceInfo;
}

export type ApiErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UPSTREAM_ERROR'
  | 'NETWORK_ERROR';

export interface ApiError {
  code: ApiErrorCode;
  message: string;
}

export class OrderSettlementApiError extends Error {
  public readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'OrderSettlementApiError';
    this.code = code;
  }
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

const DEFAULT_BASE_URL = '/api';

function buildQuery(query?: Record<string, string>): string {
  if (!query) return '';
  const entries = Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '');
  if (entries.length === 0) return '';
  const usp = new URLSearchParams();
  for (const [k, v] of entries) usp.set(k, v);
  return `?${usp.toString()}`;
}

async function parseErrorResponse(res: Response): Promise<ApiError> {
  let code: ApiErrorCode = 'UPSTREAM_ERROR';
  let message = `HTTP ${res.status}`;
  try {
    const body = (await res.json()) as { code?: string; message?: string };
    if (body && typeof body.code === 'string') {
      const known: ApiErrorCode[] = [
        'INVALID_ARGUMENT',
        'NOT_FOUND',
        'CONFLICT',
        'UPSTREAM_ERROR',
        'NETWORK_ERROR',
      ];
      if ((known as string[]).includes(body.code)) code = body.code as ApiErrorCode;
    }
    if (body && typeof body.message === 'string') message = body.message;
  } catch {
    // ignore body parse failure, keep defaults
  }
  return { code, message };
}

/** 基于 fetch 的真实 HTTP 客户端实现（接真 API，不 mock） */
export function createFetchHttpClient(baseUrl: string = DEFAULT_BASE_URL): HttpClientLike {
  const normalized = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  return {
    async get<T>(path: string, query?: Record<string, string>): Promise<T> {
      const url = `${normalized}${path}${buildQuery(query)}`;
      let res: Response;
      try {
        res = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' } });
      } catch (e) {
        throw new OrderSettlementApiError(
          'NETWORK_ERROR',
          e instanceof Error ? e.message : 'network error',
        );
      }
      if (!res.ok) {
        const err = await parseErrorResponse(res);
        throw new OrderSettlementApiError(err.code, err.message);
      }
      return (await res.json()) as T;
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const url = `${normalized}${path}`;
      let res: Response;
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(body),
        });
      } catch (e) {
        throw new OrderSettlementApiError(
          'NETWORK_ERROR',
          e instanceof Error ? e.message : 'network error',
        );
      }
      if (!res.ok) {
        const err = await parseErrorResponse(res);
        throw new OrderSettlementApiError(err.code, err.message);
      }
      return (await res.json()) as T;
    },
  };
}

/** 输入校验：orderId 必填且格式合法 */
export function validateOrderId(orderId: string): ApiError | null {
  if (typeof orderId !== 'string' || orderId.trim().length === 0) {
    return { code: 'INVALID_ARGUMENT', message: 'orderId 不能为空' };
  }
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(orderId.trim())) {
    return { code: 'INVALID_ARGUMENT', message: 'orderId 格式非法' };
  }
  return null;
}

/** 幂等键生成：同一订单 + 同一结算动作只生成一次 */
export function buildIdempotencyKey(orderId: string, nonce: string): string {
  return `settle:${orderId}:${nonce}`;
}

export interface OrderSettlementService {
  load(orderId: string): Promise<OrderSettlementView>;
  settle(orderId: string, idempotencyKey: string): Promise<SettlementAcceptanceInfo>;
}

export function createOrderSettlementService(http: HttpClientLike): OrderSettlementService {
  return {
    async load(orderId: string): Promise<OrderSettlementView> {
      const invalid = validateOrderId(orderId);
      if (invalid) throw new OrderSettlementApiError(invalid.code, invalid.message);
      const [delivery, settlement] = await Promise.all([
        http.get<OrderDeliveryItem>('/order/delivery', { orderId }),
        http.get<SettlementAcceptanceInfo>('/settlement/acceptance', { orderId }),
      ]);
      return { delivery, settlement };
    },
    async settle(orderId: string, idempotencyKey: string): Promise<SettlementAcceptanceInfo> {
      const invalid = validateOrderId(orderId);
      if (invalid) throw new OrderSettlementApiError(invalid.code, invalid.message);
      if (typeof idempotencyKey !== 'string' || idempotencyKey.trim().length === 0) {
        throw new OrderSettlementApiError('INVALID_ARGUMENT', 'idempotencyKey 不能为空');
      }
      return http.post<SettlementAcceptanceInfo>('/settlement/settle', {
        orderId,
        idempotencyKey,
      });
    },
  };
}

const DELIVERY_STATUS_LABEL: Record<OrderDeliveryItem['deliveryStatus'], string> = {
  PENDING: '待发货',
  SHIPPED: '已发货',
  DELIVERED: '已交付',
  CANCELLED: '已取消',
};

const ACCEPTANCE_STATUS_LABEL: Record<SettlementAcceptanceInfo['acceptanceStatus'], string> = {
  NOT_ACCEPTED: '未验收',
  ACCEPTED: '已验收',
  REJECTED: '验收驳回',
};

const SETTLEMENT_STATUS_LABEL: Record<SettlementAcceptanceInfo['settlementStatus'], string> = {
  UNSETTLED: '未结算',
  SETTLING: '结算中',
  SETTLED: '已结算',
};

function formatMoney(n: number): string {
  if (!Number.isFinite(n)) return '-';
  return n.toFixed(2);
}

function formatTime(s: string | null): string {
  if (!s) return '-';
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleString();
}

export interface OrderSettlementPageProps {
  orderId: string;
  http?: HttpClientLike;
}

export function OrderSettlementPage(props: OrderSettlementPageProps): React.ReactElement {
  const { orderId } = props;
  const http = useMemo<HttpClientLike>(() => props.http ?? createFetchHttpClient(), [props.http]);
  const service = useMemo<OrderSettlementService>(() => createOrderSettlementService(http), [http]);

  const [view, setView] = useState<OrderSettlementView | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [nonce] = useState<string>(() => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

  const reload = useCallback(async (): Promise<void> => {
    const invalid = validateOrderId(orderId);
    if (invalid) {
      setError(invalid);
      setView(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await service.load(orderId);
      setView(data);
    } catch (e) {
      if (e instanceof OrderSettlementApiError) {
        setError({ code: e.code, message: e.message });
      } else {
        setError({ code: 'UPSTREAM_ERROR', message: e instanceof Error ? e.message : '未知错误' });
      }
    } finally {
      setLoading(false);
    }
  }, [orderId, service]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleSettle = useCallback(async (): Promise<void> => {
    if (submitting) return;
    const invalid = validateOrderId(orderId);
    if (invalid) {
      setError(invalid);
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const idempotencyKey = buildIdempotencyKey(orderId, nonce);
      const settlement = await service.settle(orderId, idempotencyKey);
      setView((prev) => (prev ? { ...prev, settlement } : prev));
      setNotice('结算请求已提交');
    } catch (e) {
      if (e instanceof OrderSettlementApiError) {
        setError({ code: e.code, message: e.message });
      } else {
        setError({ code: 'UPSTREAM_ERROR', message: e instanceof Error ? e.message : '未知错误' });
      }
    } finally {
      setSubmitting(false);
    }
  }, [orderId, nonce, service, submitting]);

  const canSettle =
    view !== null &&
    view.settlement.acceptanceStatus === 'ACCEPTED' &&
    view.settlement.settlementStatus !== 'SETTLED' &&
    !submitting;

  return (
    <div className="page-order-settlement" data-testid="page-order-settlement">
      <header className="page-header">
        <h1>查看订单交付与结算</h1>
        <div className="page-header__meta">
          <span data-testid="order-id">订单号：{orderId}</span>
          <button type="button" onClick={() => void reload()} disabled={loading}>
            {loading ? '刷新中…' : '刷新'}
          </button>
        </div>
      </header>

      {error ? (
        <div className="alert alert--error" role="alert" data-testid="error-banner">
          <strong>[{error.code}]</strong> {error.message}
        </div>
      ) : null}

      {notice ? (
        <div className="alert alert--success" role="status" data-testid="notice-banner">
          {notice}
        </div>
      ) : null}

      {loading && !view ? <div data-testid="loading">加载中…</div> : null}

      {view ? (
        <div className="page-body">
          <section className="card" data-testid="delivery-section">
            <h2>交付信息</h2>
            <dl>
              <dt>订单编号</dt>
              <dd>{view.delivery.orderNo}</dd>
              <dt>客户</dt>
              <dd>{view.delivery.customerName}</dd>
              <dt>交付状态</dt>
              <dd data-testid="delivery-status">
                {DELIVERY_STATUS_LABEL[view.delivery.deliveryStatus]}
              </dd>
              <dt>交付时间</dt>
              <dd>{formatTime(view.delivery.deliveredAt)}</dd>
            </dl>
            <table className="table" data-testid="delivery-items">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>名称</th>
                  <th>数量</th>
                  <th>单价</th>
                  <th>小计</th>
                </tr>
              </thead>
              <tbody>
                {view.delivery.items.map((it) => (
                  <tr key={it.skuId}>
                    <td>{it.skuId}</td>
                    <td>{it.skuName}</td>
                    <td>{it.quantity}</td>
                    <td>{formatMoney(it.unitPrice)}</td>
                    <td>{formatMoney(it.unitPrice * it.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="card" data-testid="settlement-section">
            <h2>结算信息</h2>
            <dl>
              <dt>验收状态</dt>
              <dd data-testid="acceptance-status">
                {ACCEPTANCE_STATUS_LABEL[view.settlement.acceptanceStatus]}
              </dd>
              <dt>验收时间</dt>
              <dd>{formatTime(view.settlement.acceptedAt)}</dd>
              <dt>结算状态</dt>
              <dd data-testid="settlement-status">
                {SETTLEMENT_STATUS_LABEL[view.settlement.settlementStatus]}
              </dd>
              <dt>结算时间</dt>
              <dd>{formatTime(view.settlement.settledAt)}</dd>
              <dt>应付金额</dt>
              <dd data-testid="total-amount">{formatMoney(view.settlement.totalAmount)}</dd>
              <dt>已结金额</dt>
              <dd data-testid="settled-amount">{formatMoney(view.settlement.settledAmount)}</dd>
              <dt>溯源引用</dt>
              <dd>{view.settlement.provenanceRef ?? '-'}</dd>
            </dl>
            <button
              type="button"
              data-testid="settle-button"
              onClick={() => void handleSettle()}
              disabled={!canSettle}
            >
              {submitting ? '提交中…' : '发起结算'}
            </button>
          </section>
        </div>
      ) : null}
    </div>
  );
}

export default OrderSettlementPage;
