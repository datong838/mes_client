import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.endpointOverview — 终端清单页面（模块 TNET，域 page）
 *
 * 通过类型化 HTTP 客户端（T-D2-api-client）访问真实 API，不 mock。
 * 页面负责：入参校验、请求编排、错误码映射、幂等提交（重复刷新/重复提交保护）。
 */

export interface EndpointItem {
  id: string;
  name: string;
  host: string;
  port: number;
  protocol: 'http' | 'https' | 'tcp' | 'udp';
  status: 'online' | 'offline' | 'unknown';
  lastSeenAt: string | null;
}

export interface EndpointListQuery {
  keyword?: string;
  status?: EndpointItem['status'];
  page: number;
  pageSize: number;
}

export interface EndpointListResult {
  items: EndpointItem[];
  total: number;
  page: number;
  pageSize: number;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export type EndpointOverviewErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'DUPLICATE_REQUEST';

export class EndpointOverviewError extends Error {
  readonly code: EndpointOverviewErrorCode;
  constructor(code: EndpointOverviewErrorCode, message: string) {
    super(message);
    this.name = 'EndpointOverviewError';
    this.code = code;
  }
}

export const ENDPOINT_LIST_PATH = '/api/tnet/endpoints';
export const ENDPOINT_REFRESH_PATH = '/api/tnet/endpoints/refresh';

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/** 入参校验：非法参数抛 INVALID_QUERY。 */
export function validateQuery(input: Partial<EndpointListQuery>): EndpointListQuery {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;

  if (!Number.isInteger(page) || page < 1) {
    throw new EndpointOverviewError('INVALID_QUERY', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new EndpointOverviewError(
      'INVALID_QUERY',
      `pageSize 必须为 1..${MAX_PAGE_SIZE} 的整数`,
    );
  }
  if (input.status !== undefined) {
    const allowed: EndpointItem['status'][] = ['online', 'offline', 'unknown'];
    if (!allowed.includes(input.status)) {
      throw new EndpointOverviewError('INVALID_QUERY', 'status 取值非法');
    }
  }
  if (input.keyword !== undefined && input.keyword.length > 128) {
    throw new EndpointOverviewError('INVALID_QUERY', 'keyword 长度不得超过 128');
  }

  const query: EndpointListQuery = { page, pageSize };
  if (input.keyword !== undefined && input.keyword.trim() !== '') {
    query.keyword = input.keyword.trim();
  }
  if (input.status !== undefined) {
    query.status = input.status;
  }
  return query;
}

/** 将任意异常映射为带错误码的 EndpointOverviewError。 */
export function mapError(err: unknown): EndpointOverviewError {
  if (err instanceof EndpointOverviewError) return err;
  if (err instanceof Error) {
    return new EndpointOverviewError('NETWORK_ERROR', err.message);
  }
  return new EndpointOverviewError('SERVER_ERROR', '未知错误');
}

/** service：拉取终端清单（接真 API）。 */
export async function fetchEndpoints(
  client: HttpClient,
  input: Partial<EndpointListQuery>,
): Promise<EndpointListResult> {
  const query = validateQuery(input);
  const raw = await client.get<EndpointListResult>(ENDPOINT_LIST_PATH, {
    page: query.page,
    pageSize: query.pageSize,
    keyword: query.keyword,
    status: query.status,
  });
  if (!raw || !Array.isArray(raw.items)) {
    throw new EndpointOverviewError('SERVER_ERROR', '响应格式非法');
  }
  return raw;
}

/** service：触发刷新（幂等：同一 key 在途时拒绝重复提交）。 */
export async function refreshEndpoints(
  client: HttpClient,
  inFlight: Set<string>,
  requestKey: string,
): Promise<{ refreshed: number }> {
  if (inFlight.has(requestKey)) {
    throw new EndpointOverviewError('DUPLICATE_REQUEST', '刷新请求正在处理中');
  }
  inFlight.add(requestKey);
  try {
    const res = await client.post<{ refreshed: number }>(ENDPOINT_REFRESH_PATH, {
      requestKey,
    });
    if (!res || typeof res.refreshed !== 'number') {
      throw new EndpointOverviewError('SERVER_ERROR', '刷新响应格式非法');
    }
    return res;
  } finally {
    inFlight.delete(requestKey);
  }
}

export interface EndpointOverviewProps {
  client: HttpClient;
  initialQuery?: Partial<EndpointListQuery>;
}

export function EndpointOverview({ client, initialQuery }: EndpointOverviewProps): JSX.Element {
  const [query, setQuery] = useState<EndpointListQuery>(() => {
    try {
      return validateQuery(initialQuery ?? {});
    } catch {
      return { page: 1, pageSize: DEFAULT_PAGE_SIZE };
    }
  });
  const [keywordInput, setKeywordInput] = useState<string>(query.keyword ?? '');
  const [data, setData] = useState<EndpointListResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<EndpointOverviewError | null>(null);
  const inFlight = useMemo<Set<string>>(() => new Set<string>(), []);

  const load = useCallback(
    async (next: EndpointListQuery) => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchEndpoints(client, next);
        setData(result);
      } catch (err) {
        setError(mapError(err));
      } finally {
        setLoading(false);
      }
    },
    [client],
  );

  useEffect(() => {
    void load(query);
  }, [load, query]);

  const onSearch = useCallback(() => {
    try {
      const next = validateQuery({ ...query, keyword: keywordInput, page: 1 });
      setQuery(next);
    } catch (err) {
      setError(mapError(err));
    }
  }, [query, keywordInput]);

  const onRefresh = useCallback(async () => {
    const key = `refresh:${query.page}:${query.pageSize}:${query.keyword ?? ''}`;
    try {
      await refreshEndpoints(client, inFlight, key);
      await load(query);
    } catch (err) {
      setError(mapError(err));
    }
  }, [client, inFlight, load, query]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <section className="endpoint-overview" data-testid="endpoint-overview">
      <header className="endpoint-overview__header">
        <h1>终端清单</h1>
        <div className="endpoint-overview__toolbar">
          <input
            aria-label="关键字"
            placeholder="按名称/主机搜索"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
          />
          <button type="button" onClick={onSearch} disabled={loading}>
            搜索
          </button>
          <button type="button" onClick={() => void onRefresh()} disabled={loading}>
            刷新
          </button>
        </div>
      </header>

      {error ? (
        <div className="endpoint-overview__error" role="alert" data-code={error.code}>
          [{error.code}] {error.message}
        </div>
      ) : null}

      {loading ? <div className="endpoint-overview__loading">加载中…</div> : null}

      <table className="endpoint-overview__table">
        <thead>
          <tr>
            <th>名称</th>
            <th>地址</th>
            <th>协议</th>
            <th>状态</th>
            <th>最近在线</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.id} data-testid={`endpoint-row-${item.id}`}>
                <td>{item.name}</td>
                <td>
                  {item.host}:{item.port}
                </td>
                <td>{item.protocol}</td>
                <td data-status={item.status}>{statusLabel(item.status)}</td>
                <td>{item.lastSeenAt ?? '-'}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={5}>{loading ? '' : '暂无终端'}</td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="endpoint-overview__pager">
        <button
          type="button"
          disabled={loading || query.page <= 1}
          onClick={() => setQuery({ ...query, page: query.page - 1 })}
        >
          上一页
        </button>
        <span>
          第 {query.page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          type="button"
          disabled={loading || query.page >= totalPages}
          onClick={() => setQuery({ ...query, page: query.page + 1 })}
        >
          下一页
        </button>
      </footer>
    </section>
  );
}

export default EndpointOverview;
