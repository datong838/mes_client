import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type ChangeScopeStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface OrderChangeScopeItem {
  id: string;
  orderNo: string;
  customerName: string;
  batchNo: string;
  originalDeliveryDate: string;
  changedDeliveryDate: string;
  reason: string;
  status: ChangeScopeStatus;
  requestedBy: string;
  requestedAt: string;
}

export interface OrderChangeScopeQuery {
  keyword?: string;
  status?: ChangeScopeStatus | 'ALL';
  page?: number;
  pageSize?: number;
}

export interface OrderChangeScopePage {
  items: OrderChangeScopeItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class OrderChangeScopeApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'OrderChangeScopeApiError';
    this.code = code;
  }
}

export interface HttpClientLike {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export const ORDER_CHANGE_SCOPE_ENDPOINT = '/api/tnet/page/orderChangeScope';

export function validateQuery(query: OrderChangeScopeQuery): OrderChangeScopeQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new OrderChangeScopeApiError('INVALID_PAGE', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new OrderChangeScopeApiError('INVALID_PAGE_SIZE', 'pageSize 必须为 1..200 的整数');
  }
  const status = query.status ?? 'ALL';
  if (status !== 'ALL' && status !== 'PENDING' && status !== 'APPROVED' && status !== 'REJECTED') {
    throw new OrderChangeScopeApiError('INVALID_STATUS', 'status 取值非法');
  }
  const keyword = (query.keyword ?? '').trim();
  if (keyword.length > 100) {
    throw new OrderChangeScopeApiError('INVALID_KEYWORD', 'keyword 长度不得超过 100');
  }
  return { keyword, status, page, pageSize };
}

export async function fetchOrderChangeScope(
  client: HttpClientLike,
  query: OrderChangeScopeQuery,
): Promise<OrderChangeScopePage> {
  const safe = validateQuery(query);
  const raw = await client.get<OrderChangeScopePage>(ORDER_CHANGE_SCOPE_ENDPOINT, {
    keyword: safe.keyword === '' ? undefined : safe.keyword,
    status: safe.status === 'ALL' ? undefined : safe.status,
    page: safe.page,
    pageSize: safe.pageSize,
  });
  if (!raw || !Array.isArray(raw.items)) {
    throw new OrderChangeScopeApiError('INVALID_RESPONSE', '服务端返回结构非法');
  }
  return {
    items: raw.items,
    total: typeof raw.total === 'number' ? raw.total : raw.items.length,
    page: typeof raw.page === 'number' ? raw.page : safe.page ?? 1,
    pageSize: typeof raw.pageSize === 'number' ? raw.pageSize : safe.pageSize ?? 20,
  };
}

export interface OrderChangeScopeProps {
  client: HttpClientLike;
}

const STATUS_LABEL: Record<ChangeScopeStatus, string> = {
  PENDING: '待审批',
  APPROVED: '已通过',
  REJECTED: '已驳回',
};

export function OrderChangeScope(props: OrderChangeScopeProps): React.ReactElement {
  const { client } = props;
  const [keyword, setKeyword] = useState<string>('');
  const [status, setStatus] = useState<ChangeScopeStatus | 'ALL'>('ALL');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);
  const [data, setData] = useState<OrderChangeScopePage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchOrderChangeScope(client, { keyword, status, page, pageSize });
      setData(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  return (
    <div className="order-change-scope-page" data-testid="order-change-scope-page">
      <header className="page-header">
        <h1>第二批交期变更</h1>
        <p className="page-subtitle">查看订单第二批交期的变更申请与审批状态</p>
      </header>

      <section className="filter-bar">
        <input
          type="text"
          placeholder="订单号 / 客户 / 批次"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          data-testid="keyword-input"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ChangeScopeStatus | 'ALL');
            setPage(1);
          }}
          data-testid="status-select"
        >
          <option value="ALL">全部状态</option>
          <option value="PENDING">待审批</option>
          <option value="APPROVED">已通过</option>
          <option value="REJECTED">已驳回</option>
        </select>
        <button type="button" onClick={() => void load()} data-testid="refresh-button">
          刷新
        </button>
      </section>

      {error !== null ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="loading" data-testid="loading">加载中…</div>
      ) : (
        <table className="change-scope-table" data-testid="change-scope-table">
          <thead>
            <tr>
              <th>订单号</th>
              <th>客户</th>
              <th>批次</th>
              <th>原交期</th>
              <th>变更后交期</th>
              <th>变更原因</th>
              <th>状态</th>
              <th>申请人</th>
              <th>申请时间</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items ?? []).map((item) => (
              <tr key={item.id} data-testid={`row-${item.id}`}>
                <td>{item.orderNo}</td>
                <td>{item.customerName}</td>
                <td>{item.batchNo}</td>
                <td>{item.originalDeliveryDate}</td>
                <td>{item.changedDeliveryDate}</td>
                <td>{item.reason}</td>
                <td>{STATUS_LABEL[item.status]}</td>
                <td>{item.requestedBy}</td>
                <td>{item.requestedAt}</td>
              </tr>
            ))}
            {(data?.items ?? []).length === 0 ? (
              <tr>
                <td colSpan={9} data-testid="empty-row">
                  暂无交期变更记录
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      )}

      <footer className="pagination">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          data-testid="prev-page"
        >
          上一页
        </button>
        <span data-testid="page-indicator">
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
          data-testid="next-page"
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default OrderChangeScope;
