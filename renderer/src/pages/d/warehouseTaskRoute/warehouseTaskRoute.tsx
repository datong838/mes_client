import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-warehouseTaskRoute
 * 页面：收货 / 库存 / 发货 任务路由页（长相同原型对应域）
 * 数据来源：T-D2-api-client 类型化 HTTP 客户端，接真 API（不 mock）。
 */

export type WarehouseTaskDomain = 'receiving' | 'inventory' | 'shipping';

export interface WarehouseTaskRouteItem {
  id: string;
  domain: WarehouseTaskDomain;
  title: string;
  status: 'pending' | 'in_progress' | 'done';
  assignee: string | null;
  updatedAt: string;
}

export interface WarehouseTaskRouteListResponse {
  items: WarehouseTaskRouteItem[];
  total: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

export const WAREHOUSE_TASK_ROUTE_ENDPOINT = '/api/tnet/page/warehouseTaskRoute';

export const DOMAIN_LABELS: Record<WarehouseTaskDomain, string> = {
  receiving: '收货',
  inventory: '库存',
  shipping: '发货',
};

export const DOMAIN_ORDER: WarehouseTaskDomain[] = ['receiving', 'inventory', 'shipping'];

export const STATUS_LABELS: Record<WarehouseTaskRouteItem['status'], string> = {
  pending: '待处理',
  in_progress: '进行中',
  done: '已完成',
};

const DOMAIN_SET: ReadonlySet<string> = new Set(DOMAIN_ORDER);
const STATUS_SET: ReadonlySet<string> = new Set(['pending', 'in_progress', 'done']);

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  value?: { domain: WarehouseTaskDomain; keyword: string; page: number; pageSize: number };
}

export function validateQuery(input: {
  domain?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}): ValidationResult {
  const errors: string[] = [];
  const domain = input.domain ?? 'receiving';
  if (!DOMAIN_SET.has(domain)) {
    errors.push(`domain 非法: ${String(domain)}`);
  }
  const keyword = (input.keyword ?? '').trim();
  if (keyword.length > 64) {
    errors.push('keyword 长度不得超过 64');
  }
  const page = input.page ?? 1;
  if (!Number.isInteger(page) || page < 1) {
    errors.push('page 必须为 >=1 的整数');
  }
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    errors.push('pageSize 必须为 1..100 的整数');
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    errors: [],
    value: { domain: domain as WarehouseTaskDomain, keyword, page, pageSize },
  };
}

export function isWarehouseTaskRouteItem(value: unknown): value is WarehouseTaskRouteItem {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.domain === 'string' &&
    DOMAIN_SET.has(v.domain) &&
    typeof v.title === 'string' &&
    typeof v.status === 'string' &&
    STATUS_SET.has(v.status) &&
    (v.assignee === null || typeof v.assignee === 'string') &&
    typeof v.updatedAt === 'string'
  );
}

export function parseListResponse(payload: unknown): WarehouseTaskRouteListResponse {
  if (typeof payload !== 'object' || payload === null) {
    throw new ApiError('E_BAD_RESPONSE', '响应不是对象', 0);
  }
  const p = payload as Record<string, unknown>;
  if (!Array.isArray(p.items)) {
    throw new ApiError('E_BAD_RESPONSE', '响应缺少 items 数组', 0);
  }
  const items: WarehouseTaskRouteItem[] = [];
  for (const raw of p.items) {
    if (!isWarehouseTaskRouteItem(raw)) {
      throw new ApiError('E_BAD_RESPONSE', 'items 中存在非法任务项', 0);
    }
    items.push(raw);
  }
  const total = typeof p.total === 'number' && Number.isFinite(p.total) ? p.total : items.length;
  return { items, total };
}

export interface WarehouseTaskRouteService {
  list(input: {
    domain: WarehouseTaskDomain;
    keyword: string;
    page: number;
    pageSize: number;
  }): Promise<WarehouseTaskRouteListResponse>;
}

export function createWarehouseTaskRouteService(client: HttpClientLike): WarehouseTaskRouteService {
  return {
    async list(input) {
      const validation = validateQuery(input);
      if (!validation.ok || !validation.value) {
        throw new ApiError('E_INVALID_ARGUMENT', validation.errors.join('; '), 400);
      }
      const v = validation.value;
      const payload = await client.get<unknown>(WAREHOUSE_TASK_ROUTE_ENDPOINT, {
        domain: v.domain,
        keyword: v.keyword.length > 0 ? v.keyword : undefined,
        page: v.page,
        pageSize: v.pageSize,
      });
      return parseListResponse(payload);
    },
  };
}

export interface WarehouseTaskRouteProps {
  client: HttpClientLike;
  initialDomain?: WarehouseTaskDomain;
}

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; data: WarehouseTaskRouteListResponse };

export function WarehouseTaskRoutePage(props: WarehouseTaskRouteProps): JSX.Element {
  const { client, initialDomain = 'receiving' } = props;
  const service = useMemo(() => createWarehouseTaskRouteService(client), [client]);
  const [domain, setDomain] = useState<WarehouseTaskDomain>(initialDomain);
  const [keyword, setKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [reloadToken, setReloadToken] = useState<number>(0);

  const pageSize = 20;

  useEffect(() => {
    let cancelled = false;
    const validation = validateQuery({ domain, keyword, page, pageSize });
    if (!validation.ok || !validation.value) {
      setState({ kind: 'error', code: 'E_INVALID_ARGUMENT', message: validation.errors.join('; ') });
      return () => {
        cancelled = true;
      };
    }
    setState({ kind: 'loading' });
    service
      .list(validation.value)
      .then((data) => {
        if (!cancelled) setState({ kind: 'ready', data });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError) {
          setState({ kind: 'error', code: err.code, message: err.message });
        } else {
          const message = err instanceof Error ? err.message : String(err);
          setState({ kind: 'error', code: 'E_NETWORK', message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [service, domain, keyword, page, reloadToken]);

  const onSelectDomain = useCallback((next: WarehouseTaskDomain) => {
    setDomain(next);
    setPage(1);
  }, []);

  const onKeywordChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setKeyword(event.target.value);
    setPage(1);
  }, []);

  const onReload = useCallback(() => {
    setReloadToken((n) => n + 1);
  }, []);

  const totalPages = state.kind === 'ready' ? Math.max(1, Math.ceil(state.data.total / pageSize)) : 1;

  return (
    <div className="warehouse-task-route" data-testid="warehouse-task-route">
      <header className="warehouse-task-route__header">
        <h1>仓储任务路由</h1>
        <nav className="warehouse-task-route__tabs" role="tablist">
          {DOMAIN_ORDER.map((d) => (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={domain === d}
              data-testid={`tab-${d}`}
              className={domain === d ? 'is-active' : ''}
              onClick={() => onSelectDomain(d)}
            >
              {DOMAIN_LABELS[d]}
            </button>
          ))}
        </nav>
        <div className="warehouse-task-route__toolbar">
          <input
            type="search"
            aria-label="搜索任务"
            placeholder="按标题搜索"
            value={keyword}
            maxLength={64}
            onChange={onKeywordChange}
          />
          <button type="button" onClick={onReload} data-testid="reload">
            刷新
          </button>
        </div>
      </header>

      {state.kind === 'loading' && (
        <p className="warehouse-task-route__loading" data-testid="loading">
          加载中…
        </p>
      )}

      {state.kind === 'error' && (
        <div className="warehouse-task-route__error" role="alert" data-testid="error">
          <strong>{state.code}</strong>
          <span>{state.message}</span>
        </div>
      )}

      {state.kind === 'ready' && (
        <>
          <table className="warehouse-task-route__table">
            <thead>
              <tr>
                <th>任务</th>
                <th>域</th>
                <th>状态</th>
                <th>负责人</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {state.data.items.length === 0 ? (
                <tr>
                  <td colSpan={5} data-testid="empty">
                    暂无任务
                  </td>
                </tr>
              ) : (
                state.data.items.map((item) => (
                  <tr key={item.id} data-testid={`row-${item.id}`}>
                    <td>{item.title}</td>
                    <td>{DOMAIN_LABELS[item.domain]}</td>
                    <td>{STATUS_LABELS[item.status]}</td>
                    <td>{item.assignee ?? '-'}</td>
                    <td>{item.updatedAt}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <footer className="warehouse-task-route__pager">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              上一页
            </button>
            <span data-testid="pager-info">
              {page} / {totalPages}（共 {state.data.total} 条）
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              下一页
            </button>
          </footer>
        </>
      )}
    </div>
  );
}

export default WarehouseTaskRoutePage;
