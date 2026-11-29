import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.roleTodoBrowse (module TNET, domain page)
 *
 * 岗位待办浏览页：按岗位(role)拉取待办列表，支持状态筛选、关键字搜索、
 * 分页、刷新与幂等提交（标记已办）。数据来自真实 HTTP API（T-D2-api-client 约定）。
 */

export type TodoStatus = 'pending' | 'in_progress' | 'done';

export interface RoleTodoItem {
  id: string;
  roleId: string;
  title: string;
  status: TodoStatus;
  priority: number;
  dueAt: string | null;
  updatedAt: string;
}

export interface RoleTodoQuery {
  roleId: string;
  status?: TodoStatus | 'all';
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface RoleTodoPage {
  items: RoleTodoItem[];
  total: number;
  page: number;
  pageSize: number;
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
  post<T>(path: string, body?: unknown): Promise<T>;
}

const API_BASE = '/api/tnet/page/roleTodoBrowse';

/** 默认 HTTP 客户端：基于 fetch，接真 API，不 mock。 */
export function createFetchHttpClient(baseUrl: string = ''): HttpClientLike {
  const buildUrl = (path: string, query?: Record<string, string | number | undefined>): string => {
    const url = `${baseUrl}${path}`;
    if (!query) return url;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === '') continue;
      params.set(key, String(value));
    }
    const qs = params.toString();
    return qs ? `${url}?${qs}` : url;
  };

  const parse = async <T,>(res: Response): Promise<T> => {
    const text = await res.text();
    let payload: unknown = null;
    if (text) {
      try {
        payload = JSON.parse(text) as unknown;
      } catch {
        payload = null;
      }
    }
    if (!res.ok) {
      const err = payload as Partial<ApiErrorShape> | null;
      throw new ApiError(
        typeof err?.code === 'string' ? err.code : `HTTP_${res.status}`,
        typeof err?.message === 'string' ? err.message : `request failed with status ${res.status}`,
        res.status,
      );
    }
    return payload as T;
  };

  return {
    async get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
      const res = await fetch(buildUrl(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'include',
      });
      return parse<T>(res);
    },
    async post<T>(path: string, body?: unknown): Promise<T> {
      const res = await fetch(buildUrl(path), {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        credentials: 'include',
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return parse<T>(res);
    },
  };
}

/* ------------------------------ 输入校验 ------------------------------ */

export interface ValidationResult {
  ok: boolean;
  code?: string;
  message?: string;
}

const STATUS_SET: ReadonlySet<string> = new Set(['all', 'pending', 'in_progress', 'done']);

export function validateQuery(query: RoleTodoQuery): ValidationResult {
  if (!query.roleId || query.roleId.trim().length === 0) {
    return { ok: false, code: 'E_ROLE_ID_REQUIRED', message: 'roleId 不能为空' };
  }
  if (query.roleId.length > 64) {
    return { ok: false, code: 'E_ROLE_ID_TOO_LONG', message: 'roleId 长度不能超过 64' };
  }
  if (query.status !== undefined && !STATUS_SET.has(query.status)) {
    return { ok: false, code: 'E_STATUS_INVALID', message: `status 非法: ${String(query.status)}` };
  }
  if (!Number.isInteger(query.page) || query.page < 1) {
    return { ok: false, code: 'E_PAGE_INVALID', message: 'page 必须为 >=1 的整数' };
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 100) {
    return { ok: false, code: 'E_PAGE_SIZE_INVALID', message: 'pageSize 必须为 1..100 的整数' };
  }
  if (query.keyword !== undefined && query.keyword.length > 128) {
    return { ok: false, code: 'E_KEYWORD_TOO_LONG', message: 'keyword 长度不能超过 128' };
  }
  return { ok: true };
}

/* ------------------------------ service ------------------------------ */

export interface RoleTodoService {
  list(query: RoleTodoQuery): Promise<RoleTodoPage>;
  markDone(roleId: string, todoId: string): Promise<RoleTodoItem>;
}

export function createRoleTodoService(http: HttpClientLike): RoleTodoService {
  return {
    async list(query: RoleTodoQuery): Promise<RoleTodoPage> {
      const v = validateQuery(query);
      if (!v.ok) {
        throw new ApiError(v.code ?? 'E_INVALID', v.message ?? '参数非法', 400);
      }
      const data = await http.get<RoleTodoPage>(`${API_BASE}/list`, {
        roleId: query.roleId,
        status: query.status === 'all' ? undefined : query.status,
        keyword: query.keyword?.trim() ? query.keyword.trim() : undefined,
        page: query.page,
        pageSize: query.pageSize,
      });
      return normalizePage(data, query);
    },
    async markDone(roleId: string, todoId: string): Promise<RoleTodoItem> {
      if (!roleId || roleId.trim().length === 0) {
        throw new ApiError('E_ROLE_ID_REQUIRED', 'roleId 不能为空', 400);
      }
      if (!todoId || todoId.trim().length === 0) {
        throw new ApiError('E_TODO_ID_REQUIRED', 'todoId 不能为空', 400);
      }
      return http.post<RoleTodoItem>(`${API_BASE}/markDone`, { roleId, todoId });
    },
  };
}

function normalizePage(data: RoleTodoPage, query: RoleTodoQuery): RoleTodoPage {
  const items = Array.isArray(data?.items) ? data.items : [];
  return {
    items,
    total: typeof data?.total === 'number' ? data.total : items.length,
    page: typeof data?.page === 'number' ? data.page : query.page,
    pageSize: typeof data?.pageSize === 'number' ? data.pageSize : query.pageSize,
  };
}

/* ------------------------------ 幂等提交 ------------------------------ */

/** 幂等键集合：同一 (roleId, todoId) 在请求进行中不重复提交。 */
export function createIdempotentGuard(): {
  run(key: string, task: () => Promise<void>): Promise<void>;
  isPending(key: string): boolean;
} {
  const pending = new Set<string>();
  return {
    async run(key: string, task: () => Promise<void>): Promise<void> {
      if (pending.has(key)) return;
      pending.add(key);
      try {
        await task();
      } finally {
        pending.delete(key);
      }
    },
    isPending(key: string): boolean {
      return pending.has(key);
    },
  };
}

/* ------------------------------ 组件 ------------------------------ */

export interface RoleTodoBrowseProps {
  roleId: string;
  service?: RoleTodoService;
  pageSize?: number;
}

const STATUS_LABEL: Record<TodoStatus, string> = {
  pending: '待处理',
  in_progress: '进行中',
  done: '已完成',
};

const STATUS_COLOR: Record<TodoStatus, string> = {
  pending: '#d97706',
  in_progress: '#2563eb',
  done: '#16a34a',
};

export function RoleTodoBrowse(props: RoleTodoBrowseProps): React.ReactElement {
  const { roleId } = props;
  const pageSize = props.pageSize ?? 20;
  const service = useMemo<RoleTodoService>(
    () => props.service ?? createRoleTodoService(createFetchHttpClient()),
    [props.service],
  );
  const guard = useMemo(() => createIdempotentGuard(), []);

  const [status, setStatus] = useState<TodoStatus | 'all'>('all');
  const [keyword, setKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<RoleTodoPage>({ items: [], total: 0, page: 1, pageSize });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);
  const [notice, setNotice] = useState<string>('');

  const load = useCallback(async (): Promise<void> => {
    const query: RoleTodoQuery = { roleId, status, keyword, page, pageSize };
    const v = validateQuery(query);
    if (!v.ok) {
      setError({ code: v.code ?? 'E_INVALID', message: v.message ?? '参数非法' });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await service.list(query);
      setData(result);
    } catch (e) {
      const err = e as Partial<ApiError>;
      setError({
        code: typeof err.code === 'string' ? err.code : 'E_UNKNOWN',
        message: typeof err.message === 'string' ? err.message : '加载失败',
      });
    } finally {
      setLoading(false);
    }
  }, [roleId, status, keyword, page, pageSize, service]);

  useEffect(() => {
    void load();
  }, [load]);

  const onMarkDone = useCallback(
    (item: RoleTodoItem): void => {
      const key = `${roleId}::${item.id}`;
      void guard.run(key, async () => {
        try {
          await service.markDone(roleId, item.id);
          setNotice(`已标记完成：${item.title}`);
          await load();
        } catch (e) {
          const err = e as Partial<ApiError>;
          setError({
            code: typeof err.code === 'string' ? err.code : 'E_UNKNOWN',
            message: typeof err.message === 'string' ? err.message : '操作失败',
          });
        }
      });
    },
    [guard, roleId, service, load],
  );

  const totalPages = Math.max(1, Math.ceil(data.total / Math.max(1, data.pageSize)));

  return (
    <div className="role-todo-browse" data-testid="role-todo-browse" style={{ padding: 16, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>岗位待办 · {roleId}</h2>
        <button type="button" onClick={() => void load()} disabled={loading} data-testid="refresh-btn">
          {loading ? '加载中…' : '刷新'}
        </button>
      </header>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <label>
          状态：
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as TodoStatus | 'all');
              setPage(1);
            }}
            data-testid="status-select"
          >
            <option value="all">全部</option>
            <option value="pending">待处理</option>
            <option value="in_progress">进行中</option>
            <option value="done">已完成</option>
          </select>
        </label>
        <input
          type="search"
          placeholder="搜索标题"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          data-testid="keyword-input"
        />
      </div>

      {error ? (
        <div role="alert" data-testid="error-banner" style={{ color: '#b91c1c', marginBottom: 12 }}>
          [{error.code}] {error.message}
        </div>
      ) : null}

      {notice ? (
        <div data-testid="notice-banner" style={{ color: '#15803d', marginBottom: 12 }}>
          {notice}
        </div>
      ) : null}

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #e5e7eb', padding: 8 }}>标题</th>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #e5e7eb', padding: 8 }}>状态</th>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #e5e7eb', padding: 8 }}>优先级</th>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #e5e7eb', padding: 8 }}>截止</th>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #e5e7eb', padding: 8 }}>操作</th>
          </tr>
        </thead>
        <tbody>
          {data.items.length === 0 && !loading ? (
            <tr>
              <td colSpan={5} style={{ padding: 16, textAlign: 'center', color: '#6b7280' }} data-testid="empty-row">
                暂无待办
              </td>
            </tr>
          ) : null}
          {data.items.map((item) => (
            <tr key={item.id} data-testid={`todo-row-${item.id}`}>
              <td style={{ padding: 8, borderBottom: '1px solid #f3f4f6' }}>{item.title}</td>
              <td style={{ padding: 8, borderBottom: '1px solid #f3f4f6', color: STATUS_COLOR[item.status] }}>
                {STATUS_LABEL[item.status]}
              </td>
              <td style={{ padding: 8, borderBottom: '1px solid #f3f4f6' }}>{item.priority}</td>
              <td style={{ padding: 8, borderBottom: '1px solid #f3f4f6' }}>{item.dueAt ?? '-'}</td>
              <td style={{ padding: 8, borderBottom: '1px solid #f3f4f6' }}>
                <button
                  type="button"
                  disabled={item.status === 'done' || guard.isPending(`${roleId}::${item.id}`)}
                  onClick={() => onMarkDone(item)}
                  data-testid={`mark-done-${item.id}`}
                >
                  标记完成
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span data-testid="page-indicator">
          第 {data.page} / {totalPages} 页，共 {data.total} 条
        </span>
        <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)}>
          下一页
        </button>
      </footer>
    </div>
  );
}

export default RoleTodoBrowse;
