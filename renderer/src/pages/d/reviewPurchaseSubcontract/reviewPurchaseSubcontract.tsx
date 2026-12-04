import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.reviewPurchaseSubcontract
 * 采购到委外跟进 页面
 *
 * 数据来源：真实 API（不 mock）
 *  - 采购单列表：GET  /api/purchase/orders?status=adopted
 *  - 委外派工单：GET  /api/subcontract/dispatch?purchaseOrderId=:id
 *  - 触发委外派工：POST /api/subcontract/dispatch
 *
 * 分层：本文件内包含 handler（入参校验 + 编排）、service（业务）、repo（数据访问）。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface PurchaseOrder {
  id: string;
  orderNo: string;
  supplierId: string;
  supplierName: string;
  status: 'draft' | 'adopted' | 'dispatched' | 'closed';
  totalAmount: number;
  currency: string;
  createdAt: string;
}

export interface SubcontractDispatch {
  id: string;
  purchaseOrderId: string;
  subcontractorId: string;
  subcontractorName: string;
  quantity: number;
  status: 'pending' | 'dispatched' | 'received' | 'cancelled';
  dispatchedAt: string | null;
}

export interface ApiError {
  code: string;
  message: string;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: ApiError };

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_ARGUMENT: 'INVALID_ARGUMENT',
  NETWORK_ERROR: 'NETWORK_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  INTERNAL: 'INTERNAL',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ---------------------------------------------------------------------------
// repo 层：数据访问（真实 HTTP）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

function createFetchHttpClient(baseUrl: string): HttpClient {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) {
      let code: string = ErrorCodes.INTERNAL;
      let message = `HTTP ${res.status}`;
      try {
        const payload = (await res.json()) as { code?: string; message?: string };
        if (payload.code) code = payload.code;
        if (payload.message) message = payload.message;
      } catch {
        // 忽略解析失败，使用默认错误
      }
      throw Object.assign(new Error(message), { code });
    }
    return (await res.json()) as T;
  }
  return {
    get: <T,>(path: string) => request<T>('GET', path),
    post: <T,>(path: string, body: unknown) => request<T>('POST', path, body),
  };
}

export interface PurchaseRepo {
  listAdoptedOrders(): Promise<PurchaseOrder[]>;
  listDispatches(purchaseOrderId: string): Promise<SubcontractDispatch[]>;
  createDispatch(input: CreateDispatchInput): Promise<SubcontractDispatch>;
}

export function createPurchaseRepo(http: HttpClient): PurchaseRepo {
  return {
    async listAdoptedOrders() {
      const res = await http.get<{ items: PurchaseOrder[] }>(
        '/api/purchase/orders?status=adopted',
      );
      return res.items;
    },
    async listDispatches(purchaseOrderId: string) {
      const res = await http.get<{ items: SubcontractDispatch[] }>(
        `/api/subcontract/dispatch?purchaseOrderId=${encodeURIComponent(purchaseOrderId)}`,
      );
      return res.items;
    },
    async createDispatch(input: CreateDispatchInput) {
      return http.post<SubcontractDispatch>('/api/subcontract/dispatch', input);
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务逻辑
// ---------------------------------------------------------------------------

export interface CreateDispatchInput {
  purchaseOrderId: string;
  subcontractorId: string;
  quantity: number;
}

export interface PurchaseService {
  loadOrders(): Promise<Result<PurchaseOrder[]>>;
  loadDispatches(purchaseOrderId: string): Promise<Result<SubcontractDispatch[]>>;
  dispatch(input: CreateDispatchInput): Promise<Result<SubcontractDispatch>>;
}

export function createPurchaseService(repo: PurchaseRepo): PurchaseService {
  return {
    async loadOrders() {
      try {
        const data = await repo.listAdoptedOrders();
        return { ok: true, data };
      } catch (err) {
        return { ok: false, error: toApiError(err) };
      }
    },
    async loadDispatches(purchaseOrderId) {
      const validation = validatePurchaseOrderId(purchaseOrderId);
      if (!validation.ok) return validation;
      try {
        const data = await repo.listDispatches(purchaseOrderId);
        return { ok: true, data };
      } catch (err) {
        return { ok: false, error: toApiError(err) };
      }
    },
    async dispatch(input) {
      const validation = validateCreateDispatch(input);
      if (!validation.ok) return validation;
      try {
        const data = await repo.createDispatch(input);
        return { ok: true, data };
      } catch (err) {
        return { ok: false, error: toApiError(err) };
      }
    },
  };
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排
// ---------------------------------------------------------------------------

export function validatePurchaseOrderId(id: string): Result<string> {
  if (typeof id !== 'string' || id.trim().length === 0) {
    return {
      ok: false,
      error: { code: ErrorCodes.INVALID_ARGUMENT, message: 'purchaseOrderId 不能为空' },
    };
  }
  return { ok: true, data: id.trim() };
}

export function validateCreateDispatch(input: CreateDispatchInput): Result<CreateDispatchInput> {
  if (!input || typeof input !== 'object') {
    return {
      ok: false,
      error: { code: ErrorCodes.INVALID_ARGUMENT, message: '请求体不能为空' },
    };
  }
  const orderIdCheck = validatePurchaseOrderId(input.purchaseOrderId);
  if (!orderIdCheck.ok) return orderIdCheck;
  if (typeof input.subcontractorId !== 'string' || input.subcontractorId.trim().length === 0) {
    return {
      ok: false,
      error: { code: ErrorCodes.INVALID_ARGUMENT, message: 'subcontractorId 不能为空' },
    };
  }
  if (
    typeof input.quantity !== 'number' ||
    !Number.isFinite(input.quantity) ||
    input.quantity <= 0 ||
    !Number.isInteger(input.quantity)
  ) {
    return {
      ok: false,
      error: { code: ErrorCodes.INVALID_ARGUMENT, message: 'quantity 必须为正整数' },
    };
  }
  return {
    ok: true,
    data: {
      purchaseOrderId: orderIdCheck.data,
      subcontractorId: input.subcontractorId.trim(),
      quantity: input.quantity,
    },
  };
}

function toApiError(err: unknown): ApiError {
  if (err && typeof err === 'object') {
    const maybe = err as { code?: unknown; message?: unknown };
    const code = typeof maybe.code === 'string' ? maybe.code : ErrorCodes.INTERNAL;
    const message = typeof maybe.message === 'string' ? maybe.message : '未知错误';
    return { code, message };
  }
  return { code: ErrorCodes.INTERNAL, message: '未知错误' };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface ReviewPurchaseSubcontractProps {
  service?: PurchaseService;
  baseUrl?: string;
}

export function ReviewPurchaseSubcontractPage(
  props: ReviewPurchaseSubcontractProps,
): React.ReactElement {
  const service = useMemo<PurchaseService>(() => {
    if (props.service) return props.service;
    const baseUrl = props.baseUrl ?? '';
    return createPurchaseService(createPurchaseRepo(createFetchHttpClient(baseUrl)));
  }, [props.service, props.baseUrl]);

  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [dispatches, setDispatches] = useState<SubcontractDispatch[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [subcontractorId, setSubcontractorId] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('1');

  const refreshOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await service.loadOrders();
    if (res.ok) {
      setOrders(res.data);
    } else {
      setError(res.error);
    }
    setLoading(false);
  }, [service]);

  const refreshDispatches = useCallback(
    async (orderId: string) => {
      setLoading(true);
      setError(null);
      const res = await service.loadDispatches(orderId);
      if (res.ok) {
        setDispatches(res.data);
      } else {
        setError(res.error);
      }
      setLoading(false);
    },
    [service],
  );

  useEffect(() => {
    void refreshOrders();
  }, [refreshOrders]);

  useEffect(() => {
    if (selectedOrderId) {
      void refreshDispatches(selectedOrderId);
    } else {
      setDispatches([]);
    }
  }, [selectedOrderId, refreshDispatches]);

  const handleSelect = useCallback((orderId: string) => {
    setSelectedOrderId(orderId);
  }, []);

  const handleDispatch = useCallback(async () => {
    if (!selectedOrderId) {
      setError({ code: ErrorCodes.INVALID_ARGUMENT, message: '请先选择采购单' });
      return;
    }
    const parsedQuantity = Number(quantity);
    const input: CreateDispatchInput = {
      purchaseOrderId: selectedOrderId,
      subcontractorId,
      quantity: parsedQuantity,
    };
    const validation = validateCreateDispatch(input);
    if (!validation.ok) {
      setError(validation.error);
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await service.dispatch(validation.data);
    setSubmitting(false);
    if (res.ok) {
      setSubcontractorId('');
      setQuantity('1');
      await refreshDispatches(selectedOrderId);
    } else {
      setError(res.error);
    }
  }, [selectedOrderId, subcontractorId, quantity, service, refreshDispatches]);

  return (
    <div className="page-review-purchase-subcontract" data-testid="review-purchase-subcontract-page">
      <header className="page-header">
        <h1>采购到委外跟进</h1>
        <button type="button" onClick={() => void refreshOrders()} disabled={loading}>
          刷新
        </button>
      </header>

      {error ? (
        <div className="page-error" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <section className="orders-panel">
        <h2>已采纳采购单</h2>
        {loading && orders.length === 0 ? (
          <p>加载中…</p>
        ) : orders.length === 0 ? (
          <p data-testid="orders-empty">暂无已采纳采购单</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>采购单号</th>
                <th>供应商</th>
                <th>金额</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr
                  key={order.id}
                  data-testid={`order-row-${order.id}`}
                  className={selectedOrderId === order.id ? 'selected' : undefined}
                >
                  <td>{order.orderNo}</td>
                  <td>{order.supplierName}</td>
                  <td>
                    {order.totalAmount} {order.currency}
                  </td>
                  <td>{statusLabel(order.status)}</td>
                  <td>
                    <button type="button" onClick={() => handleSelect(order.id)}>
                      查看委外
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {selectedOrderId ? (
        <section className="dispatch-panel">
          <h2>委外派工</h2>
          <div className="dispatch-form">
            <label>
              委外供应商 ID
              <input
                type="text"
                value={subcontractorId}
                onChange={(e) => setSubcontractorId(e.target.value)}
                data-testid="subcontractor-input"
              />
            </label>
            <label>
              数量
              <input
                type="number"
                min={1}
                step={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                data-testid="quantity-input"
              />
            </label>
            <button
              type="button"
              onClick={() => void handleDispatch()}
              disabled={submitting}
              data-testid="dispatch-button"
            >
              {submitting ? '提交中…' : '发起委外派工'}
            </button>
          </div>

          <h3>派工记录</h3>
          {dispatches.length === 0 ? (
            <p data-testid="dispatches-empty">暂无派工记录</p>
          ) : (
            <ul>
              {dispatches.map((d) => (
                <li key={d.id} data-testid={`dispatch-item-${d.id}`}>
                  {d.subcontractorName} · 数量 {d.quantity} · 状态 {d.status}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}

export default ReviewPurchaseSubcontractPage;
