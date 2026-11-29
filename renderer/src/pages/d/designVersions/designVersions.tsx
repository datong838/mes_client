import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-designVersions
 * API: D.page.designVersions (module TNET, domain page)
 *
 * 页面：查看产品规格版本（Design Versions）
 * 通过类型化 HTTP 客户端接真 API，不 mock。
 */

export interface DesignVersion {
  id: string;
  productId: string;
  version: string;
  status: 'draft' | 'review' | 'released' | 'archived';
  author: string;
  createdAt: string;
  updatedAt: string;
  note?: string;
}

export interface DesignVersionsPage {
  items: DesignVersion[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DesignVersionsQuery {
  productId: string;
  page?: number;
  pageSize?: number;
  status?: DesignVersion['status'];
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

export type ErrorCode =
  | 'INVALID_PRODUCT_ID'
  | 'INVALID_PAGE'
  | 'INVALID_PAGE_SIZE'
  | 'INVALID_STATUS'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class DesignVersionsError extends Error {
  public readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'DesignVersionsError';
    this.code = code;
  }
}

const VALID_STATUSES: ReadonlyArray<DesignVersion['status']> = [
  'draft',
  'review',
  'released',
  'archived',
];

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

export function validateQuery(input: DesignVersionsQuery): Required<DesignVersionsQuery> {
  if (typeof input.productId !== 'string' || input.productId.trim().length === 0) {
    throw new DesignVersionsError('INVALID_PRODUCT_ID', 'productId 不能为空');
  }
  const page = input.page ?? 1;
  if (!Number.isInteger(page) || page < 1) {
    throw new DesignVersionsError('INVALID_PAGE', 'page 必须为 >=1 的整数');
  }
  const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new DesignVersionsError(
      'INVALID_PAGE_SIZE',
      `pageSize 必须为 1..${MAX_PAGE_SIZE} 的整数`,
    );
  }
  const status = input.status;
  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    throw new DesignVersionsError('INVALID_STATUS', `非法 status: ${String(status)}`);
  }
  return {
    productId: input.productId.trim(),
    page,
    pageSize,
    status: status as DesignVersion['status'],
  };
}

/** service 层：调用真 API 拉取设计版本列表 */
export async function fetchDesignVersions(
  client: HttpClient,
  query: DesignVersionsQuery,
): Promise<DesignVersionsPage> {
  const q = validateQuery(query);
  const params: Record<string, string | number | undefined> = {
    productId: q.productId,
    page: q.page,
    pageSize: q.pageSize,
  };
  if (q.status !== undefined) {
    params.status = q.status;
  }
  try {
    const res = await client.get<DesignVersionsPage>('/api/tnet/page/designVersions', params);
    if (!res || !Array.isArray(res.items)) {
      throw new DesignVersionsError('SERVER_ERROR', '响应格式非法');
    }
    return res;
  } catch (err) {
    if (err instanceof DesignVersionsError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : String(err);
    throw new DesignVersionsError('NETWORK_ERROR', `请求失败: ${message}`);
  }
}

export interface DesignVersionsProps {
  client: HttpClient;
  productId: string;
  initialPageSize?: number;
}

export function DesignVersions(props: DesignVersionsProps): JSX.Element {
  const { client, productId, initialPageSize } = props;
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(initialPageSize ?? DEFAULT_PAGE_SIZE);
  const [status, setStatus] = useState<DesignVersion['status'] | ''>('');
  const [data, setData] = useState<DesignVersionsPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<{ code: ErrorCode; message: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query: DesignVersionsQuery = { productId, page, pageSize };
      if (status !== '') {
        query.status = status;
      }
      const res = await fetchDesignVersions(client, query);
      setData(res);
    } catch (err) {
      if (err instanceof DesignVersionsError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({ code: 'SERVER_ERROR', message: String(err) });
      }
    } finally {
      setLoading(false);
    }
  }, [client, productId, page, pageSize, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data || data.pageSize <= 0) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  return (
    <div className="design-versions-page" data-testid="design-versions-page">
      <header className="design-versions-header">
        <h1>产品规格版本</h1>
        <div className="design-versions-toolbar">
          <label>
            状态筛选：
            <select
              data-testid="status-filter"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as DesignVersion['status'] | '');
                setPage(1);
              }}
            >
              <option value="">全部</option>
              <option value="draft">草稿</option>
              <option value="review">评审中</option>
              <option value="released">已发布</option>
              <option value="archived">已归档</option>
            </select>
          </label>
          <button type="button" data-testid="refresh" onClick={() => void load()} disabled={loading}>
            刷新
          </button>
        </div>
      </header>

      {loading && <div data-testid="loading">加载中…</div>}

      {error && (
        <div className="design-versions-error" data-testid="error" role="alert">
          错误[{error.code}]：{error.message}
        </div>
      )}

      {!loading && !error && data && (
        <table className="design-versions-table" data-testid="design-versions-table">
          <thead>
            <tr>
              <th>版本</th>
              <th>状态</th>
              <th>作者</th>
              <th>创建时间</th>
              <th>更新时间</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={6} data-testid="empty">
                  暂无版本
                </td>
              </tr>
            ) : (
              data.items.map((v) => (
                <tr key={v.id} data-testid={`row-${v.id}`}>
                  <td>{v.version}</td>
                  <td>{v.status}</td>
                  <td>{v.author}</td>
                  <td>{v.createdAt}</td>
                  <td>{v.updatedAt}</td>
                  <td>{v.note ?? '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      <footer className="design-versions-pager">
        <button
          type="button"
          data-testid="prev"
          disabled={loading || page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="page-info">
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          type="button"
          data-testid="next"
          disabled={loading || page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default DesignVersions;
