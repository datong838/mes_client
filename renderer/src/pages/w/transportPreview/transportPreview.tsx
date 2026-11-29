import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.transportPreview
 * 模块: TNET / 域: page
 * 页面: 查看运输与签收情况
 *
 * 数据来源: T-D2-api-client 类型化 HTTP 客户端 (接真 API, 不 mock)
 * 上游: T-transport.consignment.register 提供运输单注册数据
 */

export type TransportStatus = 'registered' | 'in_transit' | 'delivered' | 'signed' | 'exception';

export interface TransportConsignment {
  consignmentId: string;
  consignmentNo: string;
  carrier: string;
  origin: string;
  destination: string;
  status: TransportStatus;
  dispatchedAt: string;
  deliveredAt: string | null;
  signedAt: string | null;
  signee: string | null;
  goodsCount: number;
}

export interface TransportPreviewQuery {
  keyword?: string;
  status?: TransportStatus | 'all';
  page?: number;
  pageSize?: number;
}

export interface TransportPreviewResult {
  items: TransportConsignment[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClientLike {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
}

export const TRANSPORT_PREVIEW_ENDPOINT = '/api/tnet/transport/consignments/preview';

export const ERROR_CODES = {
  INVALID_QUERY: 'TRANSPORT_PREVIEW_INVALID_QUERY',
  FETCH_FAILED: 'TRANSPORT_PREVIEW_FETCH_FAILED',
  EMPTY_RESULT: 'TRANSPORT_PREVIEW_EMPTY_RESULT',
} as const;

export class TransportPreviewError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'TransportPreviewError';
    this.code = code;
  }
}

const STATUS_LABEL: Record<TransportStatus, string> = {
  registered: '已登记',
  in_transit: '运输中',
  delivered: '已送达',
  signed: '已签收',
  exception: '异常',
};

const STATUS_ORDER: TransportStatus[] = ['registered', 'in_transit', 'delivered', 'signed', 'exception'];

/** 入参校验: 返回规范化后的查询参数, 非法则抛错 */
export function validateQuery(input: TransportPreviewQuery): Required<TransportPreviewQuery> {
  const keyword = typeof input.keyword === 'string' ? input.keyword.trim() : '';
  if (keyword.length > 64) {
    throw new TransportPreviewError(ERROR_CODES.INVALID_QUERY, 'keyword 长度不能超过 64');
  }
  const status = input.status ?? 'all';
  if (status !== 'all' && !STATUS_ORDER.includes(status)) {
    throw new TransportPreviewError(ERROR_CODES.INVALID_QUERY, `status 非法: ${String(status)}`);
  }
  const page = input.page ?? 1;
  if (!Number.isInteger(page) || page < 1) {
    throw new TransportPreviewError(ERROR_CODES.INVALID_QUERY, 'page 必须为 >=1 的整数');
  }
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new TransportPreviewError(ERROR_CODES.INVALID_QUERY, 'pageSize 必须为 1..100 的整数');
  }
  return { keyword, status, page, pageSize };
}

/** service: 拉取运输与签收情况 */
export async function fetchTransportPreview(
  client: HttpClientLike,
  query: TransportPreviewQuery,
): Promise<TransportPreviewResult> {
  const normalized = validateQuery(query);
  const params: Record<string, unknown> = {
    page: normalized.page,
    pageSize: normalized.pageSize,
  };
  if (normalized.keyword) params.keyword = normalized.keyword;
  if (normalized.status !== 'all') params.status = normalized.status;

  let raw: TransportPreviewResult;
  try {
    raw = await client.get<TransportPreviewResult>(TRANSPORT_PREVIEW_ENDPOINT, params);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new TransportPreviewError(ERROR_CODES.FETCH_FAILED, `获取运输与签收情况失败: ${message}`);
  }
  if (!raw || !Array.isArray(raw.items)) {
    throw new TransportPreviewError(ERROR_CODES.FETCH_FAILED, '响应格式非法: items 缺失');
  }
  return {
    items: raw.items,
    total: typeof raw.total === 'number' ? raw.total : raw.items.length,
    page: typeof raw.page === 'number' ? raw.page : normalized.page,
    pageSize: typeof raw.pageSize === 'number' ? raw.pageSize : normalized.pageSize,
  };
}

export interface TransportPreviewProps {
  client: HttpClientLike;
  initialQuery?: TransportPreviewQuery;
}

export function TransportPreview({ client, initialQuery }: TransportPreviewProps): React.ReactElement {
  const [keyword, setKeyword] = useState<string>(initialQuery?.keyword ?? '');
  const [status, setStatus] = useState<TransportStatus | 'all'>(initialQuery?.status ?? 'all');
  const [page, setPage] = useState<number>(initialQuery?.page ?? 1);
  const [pageSize] = useState<number>(initialQuery?.pageSize ?? 20);
  const [data, setData] = useState<TransportPreviewResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchTransportPreview(client, { keyword, status, page, pageSize });
      setData(result);
    } catch (err) {
      if (err instanceof TransportPreviewError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({ code: ERROR_CODES.FETCH_FAILED, message: err instanceof Error ? err.message : String(err) });
      }
      setData(null);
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

  const onSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setPage(1);
    void load();
  };

  return (
    <div className="transport-preview" data-testid="transport-preview">
      <header className="transport-preview__header">
        <h1>查看运输与签收情况</h1>
      </header>

      <form className="transport-preview__filters" onSubmit={onSubmit}>
        <input
          aria-label="关键字"
          placeholder="运输单号 / 承运商"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => setStatus(e.target.value as TransportStatus | 'all')}
        >
          <option value="all">全部状态</option>
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error ? (
        <div className="transport-preview__error" role="alert" data-testid="transport-preview-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {loading ? <div data-testid="transport-preview-loading">加载中…</div> : null}

      {!loading && data && data.items.length === 0 ? (
        <div data-testid="transport-preview-empty">暂无运输与签收记录</div>
      ) : null}

      {!loading && data && data.items.length > 0 ? (
        <table className="transport-preview__table">
          <thead>
            <tr>
              <th>运输单号</th>
              <th>承运商</th>
              <th>起运地</th>
              <th>目的地</th>
              <th>状态</th>
              <th>发运时间</th>
              <th>送达时间</th>
              <th>签收时间</th>
              <th>签收人</th>
              <th>货物件数</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item) => (
              <tr key={item.consignmentId} data-testid={`transport-row-${item.consignmentId}`}>
                <td>{item.consignmentNo}</td>
                <td>{item.carrier}</td>
                <td>{item.origin}</td>
                <td>{item.destination}</td>
                <td>{STATUS_LABEL[item.status] ?? item.status}</td>
                <td>{item.dispatchedAt}</td>
                <td>{item.deliveredAt ?? '-'}</td>
                <td>{item.signedAt ?? '-'}</td>
                <td>{item.signee ?? '-'}</td>
                <td>{item.goodsCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      {data ? (
        <footer className="transport-preview__pager">
          <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            上一页
          </button>
          <span data-testid="transport-preview-pager">
            第 {data.page} / {totalPages} 页，共 {data.total} 条
          </span>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            下一页
          </button>
        </footer>
      ) : null}
    </div>
  );
}

export default TransportPreview;
