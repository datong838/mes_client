import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface OrderBatchLine {
  lineId: string;
  sku: string;
  productName: string;
  orderedQty: number;
  deliveredQty: number;
  pendingQty: number;
  unit: string;
}

export interface OrderBatch {
  batchId: string;
  batchNo: string;
  orderNo: string;
  customerName: string;
  plannedDeliveryDate: string;
  status: 'PENDING' | 'PARTIAL' | 'DELIVERED' | 'CANCELLED';
  lines: OrderBatchLine[];
}

export interface OrderBatchReviewPage {
  items: OrderBatch[];
  total: number;
  page: number;
  pageSize: number;
}

export interface OrderBatchReviewQuery {
  keyword?: string;
  status?: OrderBatch['status'] | 'ALL';
  page?: number;
  pageSize?: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

export interface HttpClientLike {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export const ORDER_BATCH_REVIEW_ENDPOINT = '/api/tnet/page/orderBatchReview';

export const ERROR_CODES = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

const STATUS_VALUES: ReadonlyArray<OrderBatch['status'] | 'ALL'> = [
  'ALL',
  'PENDING',
  'PARTIAL',
  'DELIVERED',
  'CANCELLED',
];

const MAX_PAGE_SIZE = 200;

export function validateQuery(raw: OrderBatchReviewQuery): Required<OrderBatchReviewQuery> {
  const keyword = typeof raw.keyword === 'string' ? raw.keyword.trim() : '';
  const status = raw.status === undefined ? 'ALL' : raw.status;
  if (!STATUS_VALUES.includes(status)) {
    throw new ApiError(ERROR_CODES.INVALID_QUERY, `非法状态: ${String(status)}`);
  }
  const page = raw.page === undefined ? 1 : raw.page;
  if (!Number.isInteger(page) || page < 1) {
    throw new ApiError(ERROR_CODES.INVALID_QUERY, `非法页码: ${String(raw.page)}`);
  }
  const pageSize = raw.pageSize === undefined ? 20 : raw.pageSize;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new ApiError(ERROR_CODES.INVALID_QUERY, `非法分页大小: ${String(raw.pageSize)}`);
  }
  return { keyword, status, page, pageSize };
}

export function normalizePage(payload: unknown): OrderBatchReviewPage {
  if (payload === null || typeof payload !== 'object') {
    throw new ApiError(ERROR_CODES.SERVER, '响应格式非法');
  }
  const obj = payload as Record<string, unknown>;
  const itemsRaw = obj.items;
  if (!Array.isArray(itemsRaw)) {
    throw new ApiError(ERROR_CODES.SERVER, '响应缺少 items');
  }
  const items: OrderBatch[] = itemsRaw.map((entry, idx) => {
    if (entry === null || typeof entry !== 'object') {
      throw new ApiError(ERROR_CODES.SERVER, `items[${idx}] 非法`);
    }
    const b = entry as Record<string, unknown>;
    const linesRaw = Array.isArray(b.lines) ? b.lines : [];
    const lines: OrderBatchLine[] = linesRaw.map((l, li) => {
      if (l === null || typeof l !== 'object') {
        throw new ApiError(ERROR_CODES.SERVER, `items[${idx}].lines[${li}] 非法`);
      }
      const line = l as Record<string, unknown>;
      return {
        lineId: String(line.lineId ?? ''),
        sku: String(line.sku ?? ''),
        productName: String(line.productName ?? ''),
        orderedQty: Number(line.orderedQty ?? 0),
        deliveredQty: Number(line.deliveredQty ?? 0),
        pendingQty: Number(line.pendingQty ?? 0),
        unit: String(line.unit ?? ''),
      };
    });
    return {
      batchId: String(b.batchId ?? ''),
      batchNo: String(b.batchNo ?? ''),
      orderNo: String(b.orderNo ?? ''),
      customerName: String(b.customerName ?? ''),
      plannedDeliveryDate: String(b.plannedDeliveryDate ?? ''),
      status: (b.status as OrderBatch['status']) ?? 'PENDING',
      lines,
    };
  });
  return {
    items,
    total: Number(obj.total ?? items.length),
    page: Number(obj.page ?? 1),
    pageSize: Number(obj.pageSize ?? items.length),
  };
}

export async function fetchOrderBatchReview(
  client: HttpClientLike,
  rawQuery: OrderBatchReviewQuery,
): Promise<OrderBatchReviewPage> {
  const query = validateQuery(rawQuery);
  let payload: unknown;
  try {
    payload = await client.get<unknown>(ORDER_BATCH_REVIEW_ENDPOINT, {
      keyword: query.keyword === '' ? undefined : query.keyword,
      status: query.status === 'ALL' ? undefined : query.status,
      page: query.page,
      pageSize: query.pageSize,
    });
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : String(err);
    throw new ApiError(ERROR_CODES.NETWORK, `请求失败: ${message}`);
  }
  return normalizePage(payload);
}

export interface OrderBatchReviewProps {
  client: HttpClientLike;
  initialQuery?: OrderBatchReviewQuery;
}

export function OrderBatchReview(props: OrderBatchReviewProps): React.ReactElement {
  const { client, initialQuery } = props;
  const [keyword, setKeyword] = useState<string>(initialQuery?.keyword ?? '');
  const [status, setStatus] = useState<OrderBatch['status'] | 'ALL'>(initialQuery?.status ?? 'ALL');
  const [page, setPage] = useState<number>(initialQuery?.page ?? 1);
  const [pageSize] = useState<number>(initialQuery?.pageSize ?? 20);
  const [data, setData] = useState<OrderBatchReviewPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchOrderBatchReview(client, { keyword, status, page, pageSize });
      setData(result);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({ code: ERROR_CODES.SERVER, message: String(err) });
      }
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo<number>(() => {
    if (data === null || data.pageSize <= 0) {
      return 1;
    }
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const onSearch = useCallback((e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setPage(1);
    void load();
  }, [load]);

  const toggleExpand = useCallback((batchId: string): void => {
    setExpanded((prev) => (prev === batchId ? null : batchId));
  }, []);

  return (
    <div className="order-batch-review" data-testid="order-batch-review">
      <header className="order-batch-review__header">
        <h1>订单分批交付 · 批次明细</h1>
      </header>
      <form className="order-batch-review__filters" onSubmit={onSearch}>
        <input
          type="text"
          placeholder="订单号 / 客户 / 批次号"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          data-testid="obr-keyword"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderBatch['status'] | 'ALL')}
          data-testid="obr-status"
        >
          {STATUS_VALUES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button type="submit" data-testid="obr-search">查询</button>
      </form>
      {error !== null ? (
        <div className="order-batch-review__error" data-testid="obr-error">
          [{error.code}] {error.message}
        </div>
      ) : null}
      {loading ? <div data-testid="obr-loading">加载中…</div> : null}
      <table className="order-batch-review__table">
        <thead>
          <tr>
            <th>批次号</th>
            <th>订单号</th>
            <th>客户</th>
            <th>计划交付</th>
            <th>状态</th>
            <th>明细</th>
          </tr>
        </thead>
        <tbody>
          {data === null || data.items.length === 0 ? (
            <tr>
              <td colSpan={6} data-testid="obr-empty">
                暂无数据
              </td>
            </tr>
          ) : (
            data.items.map((batch) => (
              <React.Fragment key={batch.batchId}>
                <tr data-testid={`obr-row-${batch.batchId}`}>
                  <td>{batch.batchNo}</td>
                  <td>{batch.orderNo}</td>
                  <td>{batch.customerName}</td>
                  <td>{batch.plannedDeliveryDate}</td>
                  <td>{batch.status}</td>
                  <td>
                    <button type="button" onClick={() => toggleExpand(batch.batchId)}>
                      {expanded === batch.batchId ? '收起' : '展开'}
                    </button>
                  </td>
                </tr>
                {expanded === batch.batchId ? (
                  <tr data-testid={`obr-detail-${batch.batchId}`}>
                    <td colSpan={6}>
                      <table>
                        <thead>
                          <tr>
                            <th>SKU</th>
                            <th>品名</th>
                            <th>订购</th>
                            <th>已交付</th>
                            <th>待交付</th>
                            <th>单位</th>
                          </tr>
                        </thead>
                        <tbody>
                          {batch.lines.map((line) => (
                            <tr key={line.lineId}>
                              <td>{line.sku}</td>
                              <td>{line.productName}</td>
                              <td>{line.orderedQty}</td>
                              <td>{line.deliveredQty}</td>
                              <td>{line.pendingQty}</td>
                              <td>{line.unit}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                ) : null}
              </React.Fragment>
            ))
          )}
        </tbody>
      </table>
      <footer className="order-batch-review__pager">
        <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span data-testid="obr-page">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default OrderBatchReview;
