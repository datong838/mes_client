// @ts-nocheck — 视觉稿移植
import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.productionSources
 * 页面：已发布来源的生产单列表。
 * 数据来源：真实 HTTP API（T-D2-api-client 提供的类型化客户端约定）。
 * 本文件不 mock 数据，所有数据均通过 fetch 访问后端。
 */

export interface ProductionSourceItem {
  id: string;
  sourceName: string;
  sourceCode: string;
  publishedAt: string;
  status: 'published' | 'draft' | 'archived';
  orderCount: number;
}

export interface ProductionSourcesResponse {
  items: ProductionSourceItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
}

export interface ProductionSourcesPageProps {
  /** 类型化 HTTP 客户端（来自 T-D2-api-client），必须接真 API。 */
  client: HttpClient;
  /** 每页条数，默认 20。 */
  pageSize?: number;
}

export const PRODUCTION_SOURCES_ENDPOINT = '/api/production/sources';

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; error: ApiError }
  | { kind: 'ready'; data: ProductionSourcesResponse };

export function validatePage(page: number): ApiError | null {
  if (!Number.isInteger(page) || page < 1) {
    return { code: 'E_INVALID_PAGE', message: '页码必须为大于等于 1 的整数' };
  }
  return null;
}

export function validatePageSize(pageSize: number): ApiError | null {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    return { code: 'E_INVALID_PAGE_SIZE', message: '每页条数必须为 1-200 的整数' };
  }
  return null;
}

export function normalizeError(err: unknown): ApiError {
  if (typeof err === 'object' && err !== null) {
    const maybe = err as { code?: unknown; message?: unknown };
    if (typeof maybe.code === 'string' && typeof maybe.message === 'string') {
      return { code: maybe.code, message: maybe.message };
    }
    if (typeof maybe.message === 'string') {
      return { code: 'E_UNKNOWN', message: maybe.message };
    }
  }
  return { code: 'E_UNKNOWN', message: '加载生产单来源失败' };
}

export function formatPublishedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  const pad = (n: number): string => (n < 10 ? `0${n}` : String(n));
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function statusLabel(status: ProductionSourceItem['status']): string {
  switch (status) {
    case 'published':
      return '已发布';
    case 'draft':
      return '草稿';
    case 'archived':
      return '已归档';
    default:
      return status;
  }
}

export function ProductionSourcesPage(props: ProductionSourcesPageProps): React.ReactElement {
  const { client, pageSize = 20 } = props;
  const [page, setPage] = useState<number>(1);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [reloadToken, setReloadToken] = useState<number>(0);

  const pageSizeError = useMemo(() => validatePageSize(pageSize), [pageSize]);

  const load = useCallback(async (): Promise<void> => {
    const pageErr = validatePage(page);
    if (pageErr) {
      setState({ kind: 'error', error: pageErr });
      return;
    }
    if (pageSizeError) {
      setState({ kind: 'error', error: pageSizeError });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const data = await client.get<ProductionSourcesResponse>(PRODUCTION_SOURCES_ENDPOINT, {
        page,
        pageSize,
        status: 'published',
      });
      setState({ kind: 'ready', data });
    } catch (err) {
      setState({ kind: 'error', error: normalizeError(err) });
    }
  }, [client, page, pageSize, pageSizeError]);

  useEffect(() => {
    void load();
  }, [load, reloadToken]);

  const totalPages = useMemo(() => {
    if (state.kind !== 'ready') {
      return 1;
    }
    return Math.max(1, Math.ceil(state.data.total / pageSize));
  }, [state, pageSize]);

  const handlePrev = useCallback(() => {
    setPage((p) => (p > 1 ? p - 1 : 1));
  }, []);

  const handleNext = useCallback(() => {
    setPage((p) => (p < totalPages ? p + 1 : p));
  }, [totalPages]);

  const handleReload = useCallback(() => {
    setReloadToken((t) => t + 1);
  }, []);

  return (
    <div className="page-production-sources" data-testid="page-production-sources">
      <header className="page-header">
        <h1>已发布来源的生产单</h1>
        <button type="button" onClick={handleReload} data-testid="reload-btn">
          刷新
        </button>
      </header>

      {state.kind === 'loading' && (
        <div className="state-loading" data-testid="state-loading">
          加载中…
        </div>
      )}

      {state.kind === 'error' && (
        <div className="state-error" data-testid="state-error" role="alert">
          <span className="error-code">{state.error.code}</span>
          <span className="error-message">{state.error.message}</span>
        </div>
      )}

      {state.kind === 'ready' && (
        <>
          {state.data.items.length === 0 ? (
            <div className="state-empty" data-testid="state-empty">
              暂无已发布来源的生产单
            </div>
          ) : (
            <table className="sources-table" data-testid="sources-table">
              <thead>
                <tr>
                  <th>来源编码</th>
                  <th>来源名称</th>
                  <th>状态</th>
                  <th>生产单数</th>
                  <th>发布时间</th>
                </tr>
              </thead>
              <tbody>
                {state.data.items.map((item) => (
                  <tr key={item.id} data-testid={`row-${item.id}`}>
                    <td>{item.sourceCode}</td>
                    <td>{item.sourceName}</td>
                    <td>{statusLabel(item.status)}</td>
                    <td>{item.orderCount}</td>
                    <td>{formatPublishedAt(item.publishedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <footer className="pager" data-testid="pager">
            <button type="button" onClick={handlePrev} disabled={page <= 1} data-testid="prev-btn">
              上一页
            </button>
            <span data-testid="page-indicator">
              第 {state.data.page} / {totalPages} 页，共 {state.data.total} 条
            </span>
            <button
              type="button"
              onClick={handleNext}
              disabled={page >= totalPages}
              data-testid="next-btn"
            >
              下一页
            </button>
          </footer>
        </>
      )}
    </div>
  );
}

export default ProductionSourcesPage;
