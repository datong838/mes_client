import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.taskSearch — 跨域搜索（订单 / 采购单 / 物料）
 *
 * 2026-12-05 重写说明（清单第十七节 17.7）：
 *  - 原页面按「工作区 / 任务」建模，解析 `{workspaces, tasks}`；真实接口
 *    `GET page/taskSearch` 返回的是**扁平** `{items:[{id,domain,title,subtitle,updatedAt}], total, workspaces, note}`，
 *    于是页面永远「共 0 条结果」——典型的「接口有数据、页面假 0」（第十节同源）。
 *  - 原 `scope` 的 workspace/task 与后端无关（后端固定跨三类各取前 10，忽略 scope）。
 *    改为按 `domain` 过滤，并**在页面上写明「仅过滤本页结果」**，不假装后端支持。
 *  - 版式补 `ProtoPage` / `ProtoSection` / `ProtoStatus`，数据逻辑与导出函数名保持不变。
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateSearchQuery / runSearch）
 *  - service: 业务逻辑（searchWorkspacesAndTasks）
 *  - repo:    数据访问（defaultHttpClient，接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

/** 后端返回的来源域：订单 / 采购单 / 物料（legacy 形状另有两个兜底值）。 */
export type SearchDomain = 'order' | 'purchase' | 'material' | 'workspace' | 'task';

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

/** 一条搜索命中（真实形状）。 */
export interface SearchHit {
  id: string;
  domain: string;
  domainLabel: string;
  title: string;
  subtitle: string;
  updatedAt: string;
}

export interface SearchResult {
  /** 真实形状：后端 `items` 归一后的行 */
  hits: SearchHit[];
  total: number;
  /** 后端给的口径说明，原样展示，前端不自己编 */
  note: string;
  /** 兼容旧形状（后端 `workspaces` 字段原样透传） */
  workspaces: WorkspaceItem[];
  /** 兼容旧形状：`items` 也映射成任务视图，供老调用方使用 */
  tasks: TaskItem[];
}

export interface SearchQuery {
  keyword: string;
  scope: 'all' | SearchDomain;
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

const DOMAIN_LABEL: Record<string, string> = {
  order: '订单',
  purchase: '采购单',
  material: '物料',
  workspace: '工作区',
  task: '任务',
};

const SCOPE_VALUES: readonly SearchQuery['scope'][] = ['all', 'order', 'purchase', 'material'];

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
  if (!SCOPE_VALUES.includes(scope)) {
    return { ok: false, error: { code: 'E_INVALID_SCOPE', message: 'scope 非法（all / order / purchase / material）' } };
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

/** 兼容两种形状：真实 `{items:[{id,domain,title,subtitle}]}` 与旧 `{workspaces,tasks}`。 */
export function parseSearchResult(raw: unknown): SearchResult | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  const workspaces: WorkspaceItem[] = [];
  if (Array.isArray(obj.workspaces)) {
    for (const w of obj.workspaces) {
      if (typeof w !== 'object' || w === null) continue;
      const r = w as Record<string, unknown>;
      if (typeof r.id !== 'string' || typeof r.name !== 'string') continue;
      workspaces.push({
        id: r.id,
        name: r.name,
        owner: typeof r.owner === 'string' ? r.owner : '',
        updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : '',
      });
    }
  }

  const hits: SearchHit[] = [];
  if (Array.isArray(obj.items)) {
    for (const it of obj.items) {
      if (typeof it !== 'object' || it === null) continue;
      const r = it as Record<string, unknown>;
      if (typeof r.id !== 'string') continue;
      const domain = typeof r.domain === 'string' ? r.domain : '';
      hits.push({
        id: r.id,
        domain,
        domainLabel: DOMAIN_LABEL[domain] ?? (domain || '未知来源'),
        title: typeof r.title === 'string' ? r.title : '',
        subtitle: typeof r.subtitle === 'string' ? r.subtitle : '',
        updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : '',
      });
    }
  } else if (Array.isArray(obj.tasks)) {
    // 旧形状回退：tasks 直接当命中行，domain 记为 task
    for (const t of obj.tasks) {
      if (typeof t !== 'object' || t === null) continue;
      const r = t as Record<string, unknown>;
      if (typeof r.id !== 'string' || typeof r.title !== 'string') continue;
      hits.push({
        id: r.id,
        domain: 'task',
        domainLabel: DOMAIN_LABEL.task,
        title: r.title,
        subtitle: typeof r.workspaceId === 'string' ? r.workspaceId : '',
        updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : '',
      });
    }
  }

  // 旧形状里没有任何命中、又不是合法对象时视为非法响应
  if (hits.length === 0 && !Array.isArray(obj.items) && !Array.isArray(obj.tasks)) {
    return null;
  }

  const tasks: TaskItem[] = hits.map((h) => ({
    id: h.id,
    title: h.title,
    workspaceId: h.domain,
    status: 'todo',
    updatedAt: h.updatedAt,
  }));

  const total = typeof obj.total === 'number' && Number.isFinite(obj.total) ? obj.total : hits.length;

  return {
    hits,
    total,
    note: typeof obj.note === 'string' ? obj.note : '',
    workspaces,
    tasks,
  };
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

  /** 命中行按 domain 的前端过滤（后端忽略 scope，页面如实标注） */
  const rows = useMemo(() => {
    if (!result) return [];
    return scope === 'all' ? result.hits : result.hits.filter((h) => h.domain === scope);
  }, [result, scope]);

  const total = rows.length;

  return (
    <div className="task-search-page" data-testid="task-search-page">
      <ProtoPage
        eyebrow="SYS-01 / 跨域搜索"
        title="跨域搜索"
        hint={
          <>
            一个输入框同时查<strong>订单号 / 客户单号、采购单号、物料编码 / 名称</strong>三类来源。
            后端固定每类各取前 10 条、不支持分页，所以这里只做「找到并跳转」，不做清单统计。
          </>
        }
        status={
          result ? (
            <ProtoStatus
              items={[
                { label: '本页命中', value: `${total} 条` },
                { label: '订单', value: `${result.hits.filter((h) => h.domain === 'order').length} 条` },
                { label: '采购单', value: `${result.hits.filter((h) => h.domain === 'purchase').length} 条` },
                { label: '物料', value: `${result.hits.filter((h) => h.domain === 'material').length} 条` },
              ]}
            />
          ) : null
        }
      >
        <ProtoSection
          title="搜索结果"
          meta={result ? `共 ${total} 条` : '尚未搜索'}
          lead="范围只过滤本页结果——后端对三类来源各取前 10 条，不会因为选了「订单」就把采购单的额度让给订单。更新时间老库多数没有，显示「来源缺失」而不是编一个时间。"
        >
          <form
            className="toolbar task-search-form"
            onSubmit={(e) => {
              e.preventDefault();
              void doSearch();
            }}
          >
            <input
              type="text"
              aria-label="关键字"
              placeholder="输入订单号 / 采购单号 / 物料编码或名称"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <select
              aria-label="范围"
              value={scope}
              onChange={(e) => setScope(e.target.value as SearchQuery['scope'])}
            >
              <option value="all">全部来源</option>
              <option value="order">只看订单</option>
              <option value="purchase">只看采购单</option>
              <option value="material">只看物料</option>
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

          {result?.note ? (
            <div className="notice" data-testid="api-note">
              <span>{result.note}</span>
            </div>
          ) : null}

          {error ? (
            <div className="notice" role="alert" data-testid="task-search-error">
              <span>
                [{error.code}] {error.message}
              </span>
            </div>
          ) : null}

          {result ? (
            <div className="task-search-result" data-testid="task-search-result">
              <div className="table-scroll">
                <table className="data-table" data-testid="data-table">
                  <thead>
                    <tr>
                      <th>来源</th>
                      <th>编号</th>
                      <th>名称 / 摘要</th>
                      <th>说明</th>
                      <th>更新时间</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="empty">
                          {result.hits.length === 0
                            ? '没有匹配记录'
                            : `本页 ${result.hits.length} 条命中里没有「${scope === 'order' ? '订单' : scope === 'purchase' ? '采购单' : '物料'}」，换「全部来源」可看其它类型`}
                        </td>
                      </tr>
                    ) : (
                      rows.map((h) => (
                        <tr key={h.id} data-testid={`hit-${h.id}`}>
                          <td>{h.domainLabel}</td>
                          <td>{h.id.split(':').slice(1).join(':') || h.id}</td>
                          <td>{h.title || '来源缺失'}</td>
                          <td>{h.subtitle || '来源缺失'}</td>
                          <td>{h.updatedAt || '来源缺失'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default TaskSearchPage;
