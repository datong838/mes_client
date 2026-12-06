// @ts-nocheck — 视觉稿移植（八十五节）
import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.salesOrders —— 订单与分批交付页面（模块 TNET / 域 page）
 *
 * 数据全部接真实 HTTP API（不 mock 数据）：
 *  - GET  /api/order/salesOrders?status=&keyword=&page=&pageSize=
 *  - POST /api/order/salesOrders/:orderId/deliveries（分批交付登记，带幂等键）
 *
 * 文件内分层：
 *  - repo：httpJson / fetchSalesOrders / postDelivery
 *  - service：validatePageQuery / validateDeliveryInput / 幂等缓存
 *  - handler：handleLoadSalesOrders / handleSubmitDelivery（入参校验 + 编排 + 错误码）
 *  - UI：SalesOrdersPage
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export type OrderStatus = 'PENDING' | 'PARTIAL' | 'DELIVERED' | 'CANCELLED';

export const ORDER_STATUSES: readonly OrderStatus[] = ['PENDING', 'PARTIAL', 'DELIVERED', 'CANCELLED'];

export interface SalesOrder {
  id: string;
  orderNo: string;
  customerName: string;
  status: OrderStatus;
  totalQty: number;
  deliveredQty: number;
  createdAt: string;
}

export interface DeliveryBatch {
  id: string;
  orderId: string;
  qty: number;
  deliveredAt: string;
  idempotencyKey: string;
}

export interface PageQuery {
  status?: OrderStatus | 'ALL';
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface NormalizedPageQuery {
  status: OrderStatus | 'ALL';
  keyword: string;
  page: number;
  pageSize: number;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DeliveryInput {
  orderId: string;
  qty: number;
  idempotencyKey?: string;
  note?: string;
}

export interface NormalizedDeliveryInput {
  orderId: string;
  qty: number;
  idempotencyKey: string;
  note: string;
}

export type ApiErrorCode =
  | 'INVALID_STATUS'
  | 'INVALID_KEYWORD'
  | 'INVALID_PAGINATION'
  | 'INVALID_ORDER_ID'
  | 'INVALID_QUANTITY'
  | 'INVALID_IDEMPOTENCY_KEY'
  | 'INVALID_NOTE'
  | 'ORDER_NOT_FOUND'
  | 'QUANTITY_EXCEEDS_REMAINING'
  | 'DUPLICATE_DELIVERY'
  | 'NETWORK_ERROR'
  | 'BAD_RESPONSE';

const API_ERROR_CODES: readonly ApiErrorCode[] = [
  'INVALID_STATUS',
  'INVALID_KEYWORD',
  'INVALID_PAGINATION',
  'INVALID_ORDER_ID',
  'INVALID_QUANTITY',
  'INVALID_IDEMPOTENCY_KEY',
  'INVALID_NOTE',
  'ORDER_NOT_FOUND',
  'QUANTITY_EXCEEDS_REMAINING',
  'DUPLICATE_DELIVERY',
  'NETWORK_ERROR',
  'BAD_RESPONSE',
];

export class ApiError extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

function isApiErrorCode(value: unknown): value is ApiErrorCode {
  return typeof value === 'string' && (API_ERROR_CODES as readonly string[]).includes(value);
}

function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value);
}

export function formatError(error: unknown): string {
  if (error instanceof ApiError) return `[${error.code}] ${error.message}`;
  if (error instanceof Error) return error.message;
  return String(error);
}

// ---------------------------------------------------------------------------
// repo：真 API 访问
// ---------------------------------------------------------------------------

const API_BASE = '/api/order';

async function httpJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');

  let response: Response;
  try {
    response = await fetch(url, { ...init, headers });
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    throw new ApiError('NETWORK_ERROR', `网络请求失败：${reason}`);
  }

  if (!response.ok) {
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const record: Record<string, unknown> =
      payload !== null && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
    const code: ApiErrorCode = isApiErrorCode(record.code) ? record.code : 'BAD_RESPONSE';
    const message =
      typeof record.message === 'string' && record.message.length > 0
        ? record.message
        : `请求失败（HTTP ${response.status}）`;
    throw new ApiError(code, message);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError('BAD_RESPONSE', '响应不是合法 JSON');
  }
}

export function fetchSalesOrders(query: NormalizedPageQuery): Promise<PageResult<SalesOrder>> {
  const search = new URLSearchParams();
  if (query.status !== 'ALL') search.set('status', query.status);
  if (query.keyword.length > 0) search.set('keyword', query.keyword);
  search.set('page', String(query.page));
  search.set('pageSize', String(query.pageSize));
  return httpJson<PageResult<SalesOrder>>(`${API_BASE}/salesOrders?${search.toString()}`, { method: 'GET' });
}

function postDelivery(input: NormalizedDeliveryInput): Promise<unknown> {
  const body = JSON.stringify({
    qty: input.qty,
    note: input.note,
    idempotencyKey: input.idempotencyKey,
  });
  return httpJson<unknown>(`${API_BASE}/salesOrders/${encodeURIComponent(input.orderId)}/deliveries`, {
    method: 'POST',
    body,
    headers: { 'Idempotency-Key': input.idempotencyKey },
  });
}

// ---------------------------------------------------------------------------
// service：校验 + 幂等
// ---------------------------------------------------------------------------

export function validatePageQuery(raw: PageQuery): NormalizedPageQuery {
  const status = raw.status ?? 'ALL';
  if (status !== 'ALL' && !isOrderStatus(status)) {
    throw new ApiError('INVALID_STATUS', `订单状态非法：${String(status)}`);
  }

  const keyword = typeof raw.keyword === 'string' ? raw.keyword.trim() : '';
  if (keyword.length > 64) {
    throw new ApiError('INVALID_KEYWORD', '关键字长度不能超过 64 个字符');
  }

  const page = raw.page ?? 1;
  const pageSize = raw.pageSize ?? 20;
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
    throw new ApiError('INVALID_PAGINATION', '页码必须是大于等于 1 的整数');
  }
  if (typeof pageSize !== 'number' || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new ApiError('INVALID_PAGINATION', '每页条数必须是 1~100 之间的整数');
  }

  return { status, keyword, page, pageSize };
}

export function createIdempotencyKey(): string {
  const holder = globalThis as { crypto?: { randomUUID?: () => string } };
  if (holder.crypto !== undefined && typeof holder.crypto.randomUUID === 'function') {
    return holder.crypto.randomUUID();
  }
  return `del-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function validateDeliveryInput(raw: DeliveryInput, order?: SalesOrder | null): NormalizedDeliveryInput {
  const orderId = typeof raw.orderId === 'string' ? raw.orderId.trim() : '';
  if (orderId.length === 0) {
    throw new ApiError('INVALID_ORDER_ID', '订单 ID 不能为空');
  }

  if (typeof raw.qty !== 'number' || !Number.isFinite(raw.qty) || !Number.isInteger(raw.qty) || raw.qty <= 0) {
    throw new ApiError('INVALID_QUANTITY', '交付数量必须是大于 0 的整数');
  }

  const idempotencyKey = typeof raw.idempotencyKey === 'string' ? raw.idempotencyKey.trim() : '';
  if (idempotencyKey.length < 8) {
    throw new ApiError('INVALID_IDEMPOTENCY_KEY', '幂等键缺失或长度不足（至少 8 位）');
  }

  const note = typeof raw.note === 'string' ? raw.note.trim() : '';
  if (note.length > 200) {
    throw new ApiError('INVALID_NOTE', '交付备注不能超过 200 个字符');
  }

  if (order !== undefined && order !== null) {
    const remaining = order.totalQty - order.deliveredQty;
    if (raw.qty > remaining) {
      throw new ApiError('QUANTITY_EXCEEDS_REMAINING', `交付数量超过剩余可交付量（剩余 ${remaining}）`);
    }
  }

  return { orderId, qty: raw.qty, idempotencyKey, note };
}

/** 幂等缓存：同一幂等键的提交只打一次后端，成功结果复用，失败可重试。 */
const deliveryInFlight = new Map<string, Promise<DeliveryBatch>>();

export function resetDeliveryIdempotencyCache(): void {
  deliveryInFlight.clear();
}

// ---------------------------------------------------------------------------
// handler：入参校验 + 编排
// ---------------------------------------------------------------------------

export async function handleLoadSalesOrders(raw: PageQuery): Promise<PageResult<SalesOrder>> {
  const query = validatePageQuery(raw);
  const payload: unknown = await fetchSalesOrders(query);
  if (payload === null || typeof payload !== 'object') {
    throw new ApiError('BAD_RESPONSE', '订单列表响应格式不正确');
  }
  const record = payload as Record<string, unknown>;
  const items = record.items;
  if (!Array.isArray(items)) {
    throw new ApiError('BAD_RESPONSE', '订单列表响应缺少 items');
  }
  return {
    items: items as SalesOrder[],
    total: typeof record.total === 'number' ? record.total : items.length,
    page: typeof record.page === 'number' ? record.page : query.page,
    pageSize: typeof record.pageSize === 'number' ? record.pageSize : query.pageSize,
  };
}

export async function handleSubmitDelivery(
  raw: DeliveryInput,
  order?: SalesOrder | null,
): Promise<DeliveryBatch> {
  const input = validateDeliveryInput(raw, order ?? null);

  const cached = deliveryInFlight.get(input.idempotencyKey);
  if (cached !== undefined) return cached;

  const task = postDelivery(input).then((payload: unknown): DeliveryBatch => {
    if (payload === null || typeof payload !== 'object') {
      throw new ApiError('BAD_RESPONSE', '交付响应格式不正确');
    }
    const record = payload as Record<string, unknown>;
    if (typeof record.id !== 'string' || record.id.length === 0) {
      throw new ApiError('BAD_RESPONSE', '交付响应缺少批次 ID');
    }
    return {
      id: record.id,
      orderId: typeof record.orderId === 'string' ? record.orderId : input.orderId,
      qty: typeof record.qty === 'number' ? record.qty : input.qty,
      deliveredAt: typeof record.deliveredAt === 'string' ? record.deliveredAt : new Date().toISOString(),
      idempotencyKey:
        typeof record.idempotencyKey === 'string' ? record.idempotencyKey : input.idempotencyKey,
    };
  });

  deliveryInFlight.set(input.idempotencyKey, task);

  try {
    return await task;
  } catch (error) {
    deliveryInFlight.delete(input.idempotencyKey);
    throw error;
  }
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: '待交付',
  PARTIAL: '部分交付',
  DELIVERED: '已交付',
  CANCELLED: '已取消',
};

const PAGE_SIZE = 20;

export interface SalesOrdersPageProps {
  onSelectOrder?: (order: SalesOrder) => void;
}

export function SalesOrdersPage(props: SalesOrdersPageProps): React.ReactElement {
  const { onSelectOrder } = props;

  const [status, setStatus] = useState<OrderStatus | 'ALL'>('ALL');
  const [keyword, setKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<PageResult<SalesOrder> | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<SalesOrder | null>(null);
  const [qty, setQty] = useState<string>('1');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createIdempotencyKey());

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await handleLoadSalesOrders({ status, keyword, page, pageSize: PAGE_SIZE });
      setData(result);
      setSelected((prev) => {
        if (prev === null) return null;
        return result.items.find((item) => item.id === prev.id) ?? null;
      });
    } catch (caught) {
      setError(formatError(caught));
    } finally {
      setLoading(false);
    }
  }, [status, keyword, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (data === null || data.pageSize <= 0) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const pickOrder = useCallback(
    (order: SalesOrder): void => {
      setSelected(order);
      setQty('1');
      setNotice(null);
      setIdempotencyKey(createIdempotencyKey());
      if (onSelectOrder !== undefined) onSelectOrder(order);
    },
    [onSelectOrder],
  );

  const submit = useCallback(async (): Promise<void> => {
    if (selected === null) {
      setError('请先选择需要交付的订单');
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const batch = await handleSubmitDelivery(
        { orderId: selected.id, qty: Number(qty), idempotencyKey },
        selected,
      );
      setNotice(`已登记分批交付：批次号 ${batch.id}，数量 ${batch.qty}`);
      setIdempotencyKey(createIdempotencyKey());
      await load();
    } catch (caught) {
      setError(formatError(caught));
    } finally {
      setSubmitting(false);
    }
  }, [selected, qty, idempotencyKey, load]);

  return (
    <div className="sales-orders-page" data-testid="sales-orders-page">
      <header className="sales-orders-page__header">
        <h2>订单与分批交付</h2>
        <span className="sales-orders-page__count">
          {data === null ? '—' : `共 ${data.total} 张订单`}
        </span>
      </header>

      <section className="sales-orders-page__filters">
        <label className="sales-orders-page__field">
          <span>订单状态</span>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as OrderStatus | 'ALL');
              setPage(1);
            }}
          >
            <option value="ALL">全部</option>
            {ORDER_STATUSES.map((item) => (
              <option key={item} value={item}>
                {STATUS_LABEL[item]}
              </option>
            ))}
          </select>
        </label>
        <label className="sales-orders-page__field">
          <span>关键字</span>
          <input
            type="text"
            value={keyword}
            placeholder="订单号 / 客户名称"
            onChange={(event) => {
              setKeyword(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error !== null ? (
        <div className="sales-orders-page__error" role="alert">
          {error}
        </div>
      ) : null}
      {notice !== null ? (
        <div className="sales-orders-page__notice" role="status">
          {notice}
        </div>
      ) : null}

      <section className="sales-orders-page__body">
        <table className="sales-orders-page__table">
          <thead>
            <tr>
              <th>订单号</th>
              <th>客户</th>
              <th>状态</th>
              <th>总数量</th>
              <th>已交付</th>
              <th>剩余</th>
              <th>创建时间</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7}>加载中…</td>
              </tr>
            ) : null}
            {!loading && data !== null && data.items.length === 0 ? (
              <tr>
                <td colSpan={7}>暂无订单</td>
              </tr>
            ) : null}
            {(data?.items ?? []).map((order) => {
              const remaining = Math.max(0, order.totalQty - order.deliveredQty);
              return (
                <tr
                  key={order.id}
                  className={selected !== null && selected.id === order.id ? 'is-selected' : undefined}
                  onClick={() => pickOrder(order)}
                >
                  <td>{order.orderNo}</td>
                  <td>{order.customerName}</td>
                  <td>{STATUS_LABEL[order.status] ?? order.status}</td>
                  <td>{order.totalQty}</td>
                  <td>{order.deliveredQty}</td>
                  <td>{remaining}</td>
                  <td>{order.createdAt}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <aside className="sales-orders-page__panel">
          <h3>分批交付</h3>
          {selected === null ? (
            <p>请选择左侧订单后登记交付批次。</p>
          ) : (
            <div>
              <p>
                当前订单：{selected.orderNo}（{selected.customerName}）
              </p>
              <p>剩余可交付：{Math.max(0, selected.totalQty - selected.deliveredQty)}</p>
              <label className="sales-orders-page__field">
                <span>本次交付数量</span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={qty}
                  onChange={(event) => setQty(event.target.value)}
                />
              </label>
              <button type="button" onClick={() => void submit()} disabled={submitting}>
                {submitting ? '提交中…' : '提交交付'}
              </button>
              <p className="sales-orders-page__hint">幂等键：{idempotencyKey}</p>
            </div>
          )}
        </aside>
      </section>

      <footer className="sales-orders-page__pager">
        <button type="button" onClick={() => setPage((prev) => Math.max(1, prev - 1))} disabled={page <= 1 || loading}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页
        </span>
        <button
          type="button"
          onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
          disabled={page >= totalPages || loading}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default SalesOrdersPage;
