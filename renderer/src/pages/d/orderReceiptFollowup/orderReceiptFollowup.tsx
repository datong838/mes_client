import React, { useCallback, useEffect, useState } from 'react';

export type ReceiptFollowupStatus = 'PENDING' | 'RECEIVED' | 'OVERDUE' | 'REJECTED';

export interface OrderReceiptFollowupBatchItem {
  batchNo: string;
  orderNo: string;
  deliveryQty: number;
  receiptStatus: ReceiptFollowupStatus;
  receiptTime: string | null;
  follower: string | null;
}

export interface OrderReceiptFollowupQuery {
  orderNo?: string;
  batchNo?: string;
  status?: ReceiptFollowupStatus | '';
  page: number;
  pageSize: number;
}

export interface OrderReceiptFollowupPageResult {
  items: OrderReceiptFollowupBatchItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export const ERR_INVALID_QUERY = 'E_INVALID_QUERY';
export const ERR_FETCH_FAILED = 'E_FETCH_FAILED';

export class PageError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'PageError';
    this.code = code;
  }
}

export const ORDER_RECEIPT_FOLLOWUP_API = '/api/tnet/page/orderReceiptFollowup';

const VALID_STATUSES: readonly ReceiptFollowupStatus[] = [
  'PENDING',
  'RECEIVED',
  'OVERDUE',
  'REJECTED',
];

function isReceiptFollowupStatus(value: string): value is ReceiptFollowupStatus {
  return (VALID_STATUSES as readonly string[]).includes(value);
}

export function validateQuery(query: OrderReceiptFollowupQuery): void {
  if (query == null || typeof query !== 'object') {
    throw new PageError(ERR_INVALID_QUERY, 'query must be an object');
  }
  if (!Number.isInteger(query.page) || query.page < 1) {
    throw new PageError(ERR_INVALID_QUERY, 'page must be a positive integer');
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    throw new PageError(ERR_INVALID_QUERY, 'pageSize must be an integer between 1 and 200');
  }
  if (query.status != null && query.status !== '' && !isReceiptFollowupStatus(query.status)) {
    throw new PageError(ERR_INVALID_QUERY, `invalid status: ${String(query.status)}`);
  }
  if (query.orderNo != null && typeof query.orderNo !== 'string') {
    throw new PageError(ERR_INVALID_QUERY, 'orderNo must be a string');
  }
  if (query.batchNo != null && typeof query.batchNo !== 'string') {
    throw new PageError(ERR_INVALID_QUERY, 'batchNo must be a string');
  }
}

function buildParams(query: OrderReceiptFollowupQuery): Record<string, string | number | undefined> {
  const params: Record<string, string | number | undefined> = {
    page: query.page,
    pageSize: query.pageSize,
  };
  if (query.orderNo != null && query.orderNo !== '') {
    params.orderNo = query.orderNo;
  }
  if (query.batchNo != null && query.batchNo !== '') {
    params.batchNo = query.batchNo;
  }
  if (query.status != null && query.status !== '') {
    params.status = query.status;
  }
  return params;
}

function isBatchItem(value: unknown): value is OrderReceiptFollowupBatchItem {
  if (value == null || typeof value !== 'object') {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.batchNo === 'string' &&
    typeof record.orderNo === 'string' &&
    typeof record.deliveryQty === 'number' &&
    typeof record.receiptStatus === 'string' &&
    isReceiptFollowupStatus(record.receiptStatus)
  );
}

function normalizeResult(raw: unknown): OrderReceiptFollowupPageResult {
  if (raw == null || typeof raw !== 'object') {
    throw new PageError(ERR_FETCH_FAILED, 'invalid response payload');
  }
  const record = raw as Record<string, unknown>;
  const rawItems = record.items;
  if (!Array.isArray(rawItems)) {
    throw new PageError(ERR_FETCH_FAILED, 'response items must be an array');
  }
  const items: OrderReceiptFollowupBatchItem[] = [];
  for (const entry of rawItems) {
    if (!isBatchItem(entry)) {
      throw new PageError(ERR_FETCH_FAILED, 'response item shape invalid');
    }
    items.push({
      batchNo: entry.batchNo,
      orderNo: entry.orderNo,
      deliveryQty: entry.deliveryQty,
      receiptStatus: entry.receiptStatus,
      receiptTime: typeof entry.receiptTime === 'string' ? entry.receiptTime : null,
      follower: typeof entry.follower === 'string' ? entry.follower : null,
    });
  }
  const total = typeof record.total === 'number' ? record.total : items.length;
  const page = typeof record.page === 'number' ? record.page : 1;
  const pageSize = typeof record.pageSize === 'number' ? record.pageSize : items.length;
  return { items, total, page, pageSize };
}

export async function fetchOrderReceiptFollowup(
  client: ApiClient,
  query: OrderReceiptFollowupQuery,
): Promise<OrderReceiptFollowupPageResult> {
  validateQuery(query);
  let raw: unknown;
  try {
    raw = await client.get<unknown>(ORDER_RECEIPT_FOLLOWUP_API, buildParams(query));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'fetch failed';
    throw new PageError(ERR_FETCH_FAILED, message);
  }
  return normalizeResult(raw);
}

export const STATUS_LABEL: Record<ReceiptFollowupStatus, string> = {
  PENDING: '待回执',
  RECEIVED: '已回执',
  OVERDUE: '已逾期',
  REJECTED: '已驳回',
};

export function formatReceiptTime(value: string | null): string {
  if (value == null || value === '') {
    return '-';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  const pad = (n: number): string => (n < 10 ? `0${n}` : String(n));
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export interface OrderReceiptFollowupPageProps {
  client: ApiClient;
}

interface PageState {
  loading: boolean;
  error: string | null;
  result: OrderReceiptFollowupPageResult | null;
}

const DEFAULT_QUERY: OrderReceiptFollowupQuery = {
  orderNo: '',
  batchNo: '',
  status: '',
  page: 1,
  pageSize: 20,
};

export function OrderReceiptFollowupPage(props: OrderReceiptFollowupPageProps): JSX.Element {
  const { client } = props;
  const [query, setQuery] = useState<OrderReceiptFollowupQuery>(DEFAULT_QUERY);
  const [state, setState] = useState<PageState>({ loading: false, error: null, result: null });

  const load = useCallback(
    async (next: OrderReceiptFollowupQuery): Promise<void> => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const result = await fetchOrderReceiptFollowup(client, next);
        setState({ loading: false, error: null, result });
      } catch (err) {
        const message = err instanceof Error ? err.message : '加载失败';
        setState({ loading: false, error: message, result: null });
      }
    },
    [client],
  );

  useEffect(() => {
    void load(DEFAULT_QUERY);
  }, [load]);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const next: OrderReceiptFollowupQuery = { ...query, page: 1 };
    setQuery(next);
    void load(next);
  };

  const onPageChange = (delta: number): void => {
    const nextPage = Math.max(1, query.page + delta);
    const next: OrderReceiptFollowupQuery = { ...query, page: nextPage };
    setQuery(next);
    void load(next);
  };

  const items = state.result?.items ?? [];
  const total = state.result?.total ?? 0;

  return (
    <div className="page-order-receipt-followup">
      <h2>交付回执跟进 · 批次明细</h2>
      <form onSubmit={onSubmit} className="orf-filter">
        <label>
          订单号
          <input
            type="text"
            value={query.orderNo ?? ''}
            onChange={(e) => setQuery({ ...query, orderNo: e.target.value })}
          />
        </label>
        <label>
          批次号
          <input
            type="text"
            value={query.batchNo ?? ''}
            onChange={(e) => setQuery({ ...query, batchNo: e.target.value })}
          />
        </label>
        <label>
          回执状态
          <select
            value={query.status ?? ''}
            onChange={(e) =>
              setQuery({ ...query, status: e.target.value as ReceiptFollowupStatus | '' })
            }
          >
            <option value="">全部</option>
            <option value="PENDING">{STATUS_LABEL.PENDING}</option>
            <option value="RECEIVED">{STATUS_LABEL.RECEIVED}</option>
            <option value="OVERDUE">{STATUS_LABEL.OVERDUE}</option>
            <option value="REJECTED">{STATUS_LABEL.REJECTED}</option>
          </select>
        </label>
        <button type="submit" disabled={state.loading}>
          查询
        </button>
      </form>

      {state.loading ? <p className="orf-loading">加载中…</p> : null}
      {state.error != null ? <p className="orf-error">加载失败：{state.error}</p> : null}

      <table className="orf-table">
        <thead>
          <tr>
            <th>批次号</th>
            <th>订单号</th>
            <th>交付数量</th>
            <th>回执状态</th>
            <th>回执时间</th>
            <th>跟进人</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={6}>暂无数据</td>
            </tr>
          ) : (
            items.map((item) => (
              <tr key={`${item.orderNo}-${item.batchNo}`}>
                <td>{item.batchNo}</td>
                <td>{item.orderNo}</td>
                <td>{item.deliveryQty}</td>
                <td>{STATUS_LABEL[item.receiptStatus]}</td>
                <td>{formatReceiptTime(item.receiptTime)}</td>
                <td>{item.follower ?? '-'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div className="orf-pager">
        <button type="button" onClick={() => onPageChange(-1)} disabled={query.page <= 1 || state.loading}>
          上一页
        </button>
        <span>
          第 {query.page} 页 / 共 {total} 条
        </span>
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={state.loading || query.page * query.pageSize >= total}
        >
          下一页
        </button>
      </div>
    </div>
  );
}

export default OrderReceiptFollowupPage;
