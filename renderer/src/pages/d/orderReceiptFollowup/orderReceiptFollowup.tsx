import React, { useCallback, useEffect, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

export type ReceiptFollowupStatus = 'PENDING' | 'RECEIVED' | 'OVERDUE' | 'REJECTED';

export interface OrderReceiptFollowupBatchItem {
  /** 旧模型字段（mock 兼容）；真实接口无批次号时为空串 */
  batchNo: string;
  orderNo: string;
  /** 真实接口字段：客户代码 */
  customerCode?: string;
  /** 真实接口：订货量 / 计划发运 / 实际发运 / 完工 / 未发量 / 回执率 / 交期（旧 mock 形状下可缺省） */
  orderedQty?: number;
  plannedShipQty?: number;
  shippedQty?: number;
  finishedQty?: number;
  remainQty?: number;
  receiptRate?: number;
  dueOn?: string;
  /** 交付数量（= 实际发运，兼容旧字段） */
  deliveryQty: number;
  /** 回执状态：真实接口为 WAITING/DELIVERED 等，旧模型为 PENDING/RECEIVED/OVERDUE/REJECTED */
  receiptStatus: string;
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

/**
 * 兼容两种响应形状（2026-12-04 实测）：
 *  - 真实接口 `page/orderReceiptFollowup` 返回
 *    { orderNo, customerCode, orderedQty, plannedShipQty, shippedQty, finishedQty, remainQty, receiptRate, dueOn, status }
 *    —— 没有批次号、没有回执时间/跟进人。
 *  - 旧 mock 形状 { batchNo, orderNo, deliveryQty, receiptStatus, receiptTime, follower }（测试在用）。
 * 两种都归一成同一内部模型，页面按真实字段出列。
 */
function normalizeItem(entry: Record<string, unknown>): OrderReceiptFollowupBatchItem | null {
  const hasReal = typeof entry.orderNo === 'string' && typeof entry.orderedQty === 'number';
  const hasLegacy = typeof entry.batchNo === 'string' && typeof entry.deliveryQty === 'number';
  if (!hasReal && !hasLegacy) return null;
  const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  const str = (v: unknown): string => (typeof v === 'string' ? v : '');
  const shipped = num(entry.shippedQty);
  return {
    batchNo: str(entry.batchNo),
    orderNo: str(entry.orderNo),
    customerCode: str(entry.customerCode),
    orderedQty: num(entry.orderedQty),
    plannedShipQty: num(entry.plannedShipQty),
    shippedQty: shipped,
    finishedQty: num(entry.finishedQty),
    remainQty: num(entry.remainQty),
    receiptRate: num(entry.receiptRate),
    dueOn: str(entry.dueOn),
    deliveryQty: typeof entry.deliveryQty === 'number' ? entry.deliveryQty : shipped,
    receiptStatus: str(entry.receiptStatus) || str(entry.status),
    receiptTime: typeof entry.receiptTime === 'string' ? entry.receiptTime : null,
    follower: typeof entry.follower === 'string' ? entry.follower : null,
  };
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
    if (entry == null || typeof entry !== 'object') {
      throw new PageError(ERR_FETCH_FAILED, 'response item shape invalid');
    }
    const item = normalizeItem(entry as Record<string, unknown>);
    if (item === null) {
      throw new PageError(ERR_FETCH_FAILED, 'response item shape invalid');
    }
    items.push(item);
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

/** 真实接口（page/orderReceiptFollowup）返回的 status 取值中文映射 */
const REAL_STATUS_LABEL: Record<string, string> = {
  WAITING: '待发运',
  PARTIAL: '部分发运',
  DELIVERED: '已交付',
  CLOSED: '已关闭',
  CANCELLED: '已取消',
  DONE: '已完成',
};

function statusText(raw: string): string {
  if (!raw) return '—';
  return REAL_STATUS_LABEL[raw] ?? STATUS_LABEL[raw as ReceiptFollowupStatus] ?? raw;
}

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
    <div>
      <ProtoPage
        eyebrow="SO-10 / 交付回执跟进"
        title="交付回执跟进 · 批次明细"
        hint={
          <>
            按批次看客户回执状态与回执时间。签收 ≠ 回执——货到了只是签收，
            回执才说明客户认了这个交付；逾期没回执的要跟。
          </>
        }
        tabs={[
          { label: '回执跟进（本步骤）', path: '/page/order-receipt-followup', current: true },
          { label: '交付风险', path: '/order/delivery-risk' },
          { label: '客户退回', path: '/page/delivery-return' },
          { label: '订单交付结果', path: '/order/outcome' },
        ]}
        stepLabel={{ title: '交付链', note: '发货 → 签收 → 回执 → 跟进 → 结算' }}
        steps={[
          { title: '发货出库', owner: '发运岗', state: 'done' },
          { title: '客户签收', owner: '客户 / 物流', state: 'done' },
          { title: '回执确认', owner: '客服 / 跟单', state: 'current' },
          { title: '异常跟进', owner: '销售 / 质量' },
          { title: '结算收尾', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '订单行', value: `${total} 条` },
              {
                label: '未发完',
                value: `${items.filter((i) => (i.remainQty ?? 0) > 0).length} 条`,
                tone: 'amber',
              },
              {
                label: '已发完',
                value: `${items.filter((i) => (i.remainQty ?? 0) === 0 && (i.orderedQty ?? 0) > 0).length} 条`,
                tone: 'green',
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="订单回执进度"
        meta={`共 ${total} 条`}
        lead="真实口径：按订单看订货量、计划发运、实际发运与未发量，回执率 = 已回执占比。现有数据没有「批次号 + 回执时间 + 跟进人」这套明细，所以这三列不出——不摆假列。"
      >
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
      {state.error != null ? (
        <div className="notice">
          <span>加载失败：{state.error}</span>
        </div>
      ) : null}

      <div className="table-scroll">
      <table className="orf-table">
        <thead>
          <tr>
            <th>订单号</th>
            <th>客户</th>
            <th className="number">订货量</th>
            <th className="number">计划发运</th>
            <th className="number">实际发运</th>
            <th className="number">未发量</th>
            <th className="number">回执率</th>
            <th>交期</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={9}>暂无数据</td>
            </tr>
          ) : (
            items.map((item) => (
              <tr key={`${item.orderNo}-${item.batchNo}`}>
                <td>{item.orderNo}</td>
                <td>{item.customerCode || '—'}</td>
                <td className="number">{item.orderedQty}</td>
                <td className="number">{item.plannedShipQty}</td>
                <td className="number">{item.shippedQty}</td>
                <td className="number">{item.remainQty}</td>
                <td className="number">{item.receiptRate}%</td>
                <td>{item.dueOn || '—'}</td>
                <td>{statusText(item.receiptStatus)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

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
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>签收 ≠ 回执。</strong> 签收是货到了；回执是客户确认「这批交付我认了」。签收数量与回执状态是两码事，不能用一个代表另一个。
        </p>
        <p>
          <strong>没回执不等于没问题。</strong> 逾期未回执要主动跟——客户不回可能只是没看，但真有问题拖着不管，最后会变成扣款或退货。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default OrderReceiptFollowupPage;
