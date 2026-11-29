import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.taskSearch — 查找工作区与任务
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateSearchQuery / runSearch）
 *  - service: 业务逻辑（searchWorkspacesAndTasks）
 *  - repo:    数据访问（httpGet，接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface WorkspaceItem {
  id: string;
  name: string;
  owner: string;
  updatedAt: string;
}

export interface TaskItem {
  id: string;
  title: string;
  workspaceId: string;
  status: 'todo' | 'doing' | 'done';
  updatedAt: string;
}

export interface SearchResult {
  workspaces: WorkspaceItem[];
  tasks: TaskItem[];
}

export interface SearchQuery {
  keyword: string;
  scope: 'all' | 'workspace' | 'task';
  limit: number;
}

export type ErrorCode =
  | 'E_EMPTY_KEYWORD'
  | 'E_INVALID_SCOPE'
  | 'E_INVALID_LIMIT'
  | 'E_NETWORK'
  | 'E_BAD_RESPONSE';

export interface SearchError {
  code: ErrorCode;
  message: string;
}

export type SearchOutcome =
  | { ok: true; data: SearchResult }
  | { ok: false; error: SearchError };

// ---------------------------------------------------------------------------
// repo: 数据访问（真 API）
// ---------------------------------------------------------------------------

export interface HttpClientLike {
  get<T>(path: string, params?: Record<string, string | number>): Promise<T>;
}

const DEFAULT_BASE = '/api/tnet/page/taskSearch';

function resolveBaseUrl(): string {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  const fromEnv = env?.TNET_API_BASE;
  if (typeof fromEnv === 'string' && fromEnv.length > 0) {
    return `${fromEnv.replace(/\/$/, '')}/api/tnet/page/taskSearch`;
  }
  return DEFAULT_BASE;
}

function buildQueryString(params: Record<string, string | number>): string {
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    usp.set(k, String(v));
  }
  return usp.toString();
}

/** 默认 HTTP 客户端：基于 fetch 的真实网络请求。 */
export const defaultHttpClient: HttpClientLike = {
  async get<T>(path: string, params?: Record<string, string | number>): Promise<T> {
    const qs = params ? `?${buildQueryString(params)}` : '';
    const res = await fetch(`${path}${qs}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  },
};

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

export function validateSearchQuery(input: Partial<SearchQuery>): SearchOutcome | SearchQuery {
  const keyword = typeof input.keyword === 'string' ? input.keyword.trim() : '';
  if (keyword.length === 0) {
    return { ok: false, error: { code: 'E_EMPTY_KEYWORD', message: '关键字不能为空' } };
  }
  const scope = input.scope ?? 'all';
  if (scope !== 'all' && scope !== 'workspace' && scope !== 'task') {
    return { ok: false, error: { code: 'E_INVALID_SCOPE', message: 'scope 非法' } };
  }
  const limit = input.limit ?? 20;
  if (!Number.isInteger(limit) || limit <= 0 || limit > 100) {
    return { ok: false, error: { code: 'E_INVALID_LIMIT', message: 'limit 必须为 1..100 的整数' } };
  }
  return { keyword, scope, limit };
}

function isSearchQuery(v: SearchOutcome | SearchQuery): v is SearchQuery {
  return (v as SearchQuery).keyword !== undefined && (v as SearchOutcome).ok === undefined;
}

// ---------------------------------------------------------------------------
// service: 业务逻辑
// ---------------------------------------------------------------------------

export async function searchWorkspacesAndTasks(
  query: SearchQuery,
  client: HttpClientLike = defaultHttpClient,
): Promise<SearchOutcome> {
  try {
    const raw = await client.get<unknown>(resolveBaseUrl(), {
      keyword: query.keyword,
      scope: query.scope,
      limit: query.limit,
    });
    const parsed = parseSearchResult(raw);
    if (!parsed) {
      return { ok: false, error: { code: 'E_BAD_RESPONSE', message: '响应格式非法' } };
    }
    return { ok: true, data: parsed };
  } catch (err) {
    const message = err instanceof Error ? err.message : '网络请求失败';
    return { ok: false, error: { code: 'E_NETWORK', message } };
  }
}

function parseSearchResult(raw: unknown): SearchResult | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  const workspaces = Array.isArray(obj.workspaces) ? obj.workspaces : [];
  const tasks = Array.isArray(obj.tasks) ? obj.tasks : [];
  const ws: WorkspaceItem[] = [];
  for (const w of workspaces) {
    if (typeof w !== 'object' || w === null) continue;
    const r = w as Record<string, unknown>;
    if (typeof r.id !== 'string' || typeof r.name !== 'string') continue;
    ws.push({
      id: r.id,
      name: r.name,
      owner: typeof r.owner === 'string' ? r.owner : '',
      updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : '',
    });
  }
  const ts: TaskItem[] = [];
  for (const t of tasks) {
    if (typeof t !== 'object' || t === null) continue;
    const r = t as Record<string, unknown>;
    if (typeof r.id !== 'string' || typeof r.title !== 'string') continue;
    const status = r.status === 'doing' || r.status === 'done' ? r.status : 'todo';
    ts.push({
      id: r.id,
      title: r.title,
      workspaceId: typeof r.workspaceId === 'string' ? r.workspaceId : '',
      status,
      updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : '',
    });
  }
  return { workspaces: ws, tasks: ts };
}

// ---------------------------------------------------------------------------
// handler: 编排
// ---------------------------------------------------------------------------

export async function runSearch(
  input: Partial<SearchQuery>,
  client: HttpClientLike = defaultHttpClient,
): Promise<SearchOutcome> {
  const validated = validateSearchQuery(input);
  if (!isSearchQuery(validated)) {
    return validated;
  }
  return searchWorkspacesAndTasks(validated, client);
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

export interface TaskSearchPageProps {
  client?: HttpClientLike;
  initialKeyword?: string;
}

export function TaskSearchPage(props: TaskSearchPageProps): React.ReactElement {
  const client = props.client ?? defaultHttpClient;
  const [keyword, setKeyword] = useState<string>(props.initialKeyword ?? '');
  const [scope, setScope] = useState<SearchQuery['scope']>('all');
  const [limit, setLimit] = useState<number>(20);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<SearchError | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);

  const doSearch = useCallback(async () => {
    setLoading(true);
    setError(null);
    const outcome = await runSearch({ keyword, scope, limit }, client);
    setLoading(false);
    if (outcome.ok) {
      setResult(outcome.data);
    } else {
      setError(outcome.error);
      setResult(null);
    }
  }, [keyword, scope, limit, client]);

  useEffect(() => {
    if (props.initialKeyword && props.initialKeyword.trim().length > 0) {
      void doSearch();
    }
    // 仅在挂载时按初始关键字触发一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = useMemo(() => {
    if (!result) return 0;
    return result.workspaces.length + result.tasks.length;
  }, [result]);

  return (
    <div className="task-search-page" data-testid="task-search-page">
      <header className="task-search-header">
        <h1>查找工作区与任务</h1>
      </header>

      <form
        className="task-search-form"
        onSubmit={(e) => {
          e.preventDefault();
          void doSearch();
        }}
      >
        <input
          type="text"
          aria-label="关键字"
          placeholder="输入工作区或任务关键字"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <select
          aria-label="范围"
          value={scope}
          onChange={(e) => setScope(e.target.value as SearchQuery['scope'])}
        >
          <option value="all">全部</option>
          <option value="workspace">工作区</option>
          <option value="task">任务</option>
        </select>
        <input
          type="number"
          aria-label="数量上限"
          min={1}
          max={100}
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value))}
        />
        <button type="submit" disabled={loading}>
          {loading ? '搜索中…' : '搜索'}
        </button>
      </form>

      {error ? (
        <div className="task-search-error" role="alert" data-testid="task-search-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {result ? (
        <div className="task-search-result" data-testid="task-search-result">
          <p className="task-search-summary">共 {total} 条结果</p>

          <section className="task-search-workspaces">
            <h2>工作区（{result.workspaces.length}）</h2>
            {result.workspaces.length === 0 ? (
              <p>无匹配工作区</p>
            ) : (
              <ul>
                {result.workspaces.map((w) => (
                  <li key={w.id} data-testid={`workspace-${w.id}`}>
                    <strong>{w.name}</strong> · {w.owner} · {w.updatedAt}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="task-search-tasks">
            <h2>任务（{result.tasks.length}）</h2>
            {result.tasks.length === 0 ? (
              <p>无匹配任务</p>
            ) : (
              <ul>
                {result.tasks.map((t) => (
                  <li key={t.id} data-testid={`task-${t.id}`}>
                    <strong>{t.title}</strong> · {t.status} · {t.updatedAt}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}

export default TaskSearchPage;
