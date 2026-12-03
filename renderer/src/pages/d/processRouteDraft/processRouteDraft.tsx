import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * 工艺路线清单（老库 pubgyxx）
 *
 * 数据口径（2026-12-03 对齐服务端）：老库工艺表 pubgyxx 的 91 行就是「工艺路线」本体，
 * 没有「草稿态 / 提交态」，也没有工序明细子表，服务端注释写得很明确：
 *   page/processRouteDraft ← pubgyxx，无草稿态，本页只读。
 *
 * 所以这页只做清单：工艺代号 / 名称 / 别名 / 分类 / 单件工期 / 部门组 / 是否停用。
 * 之前的「新建草稿 + 逐道工序编辑 + 保存」没有任何后端承接，已删除，
 * 不拿假写入骗操作（要做工艺维护，得先有工序子表的存储设计）。
 */

export interface ProcessRouteRow {
  id: string;
  code: string;
  name: string;
  alias: string;
  order: number;
  category: string;
  costDays: number;
  deptGroup: string;
  stopped: boolean;
}

export interface ProcessRouteListResult {
  items: ProcessRouteRow[];
  total: number;
  note?: string;
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
}

export const PROCESS_ROUTE_API = '/api/tnet/page/processRouteDraft';

export const ERROR_CODES = {
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export type ProcessRouteErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export interface ProcessRouteError {
  code: ProcessRouteErrorCode;
  message: string;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: ProcessRouteError };

/** 默认客户端：走浏览器 fetch，接真 API，不做 mock。 */
export function createFetchHttpClient(baseUrl = ''): HttpClient {
  const join = (path: string, query?: Record<string, string | number>): string => {
    const url = path.startsWith('http') ? path : `${baseUrl}${path}`;
    if (!query) return url;
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === '') continue;
      params.append(k, String(v));
    }
    const qs = params.toString();
    return qs ? `${url}${url.includes('?') ? '&' : '?'}${qs}` : url;
  };

  return {
    async get<T>(path: string, query?: Record<string, string | number>): Promise<T> {
      const res = await fetch(join(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return (await res.json()) as T;
    },
  };
}

export interface ProcessRouteRepo {
  list(keyword: string): Promise<ProcessRouteListResult>;
}

export function createProcessRouteRepo(http: HttpClient, basePath = PROCESS_ROUTE_API): ProcessRouteRepo {
  return {
    async list(keyword: string): Promise<ProcessRouteListResult> {
      const data = await http.get<ProcessRouteListResult>(
        basePath,
        keyword.trim() === '' ? { page: 1, pageSize: 200 } : { keyword: keyword.trim(), page: 1, pageSize: 200 },
      );
      return { items: data.items ?? [], total: data.total ?? 0, note: data.note };
    },
  };
}

export interface ProcessRouteHandler {
  load(keyword: string): Promise<Result<ProcessRouteListResult>>;
}

export function createProcessRouteHandler(repo: ProcessRouteRepo): ProcessRouteHandler {
  return {
    async load(keyword: string): Promise<Result<ProcessRouteListResult>> {
      try {
        const result = await repo.list(keyword);
        return { ok: true, value: result };
      } catch (err) {
        return {
          ok: false,
          error: {
            code: ERROR_CODES.NETWORK,
            message: err instanceof Error ? err.message : '加载工艺路线失败',
          },
        };
      }
    },
  };
}

export interface ProcessRouteDraftPageProps {
  handler?: ProcessRouteHandler;
}

export function ProcessRouteDraftPage(props: ProcessRouteDraftPageProps): React.ReactElement {
  const handler = useMemo<ProcessRouteHandler>(
    () => props.handler ?? createProcessRouteHandler(createProcessRouteRepo(createFetchHttpClient())),
    [props.handler],
  );

  const [rows, setRows] = useState<readonly ProcessRouteRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [keyword, setKeyword] = useState<string>('');
  const [error, setError] = useState<ProcessRouteError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const refresh = useCallback(
    async (kw: string): Promise<void> => {
      setLoading(true);
      const res = await handler.load(kw);
      setLoading(false);
      if (res.ok) {
        setRows(res.value.items);
        setTotal(res.value.total);
        setError(null);
      } else {
        setError(res.error);
      }
    },
    [handler],
  );

  useEffect(() => {
    void refresh('');
  }, [refresh]);

  return (
    <div className="process-route-page" data-testid="process-route-page">
      <header className="process-route-page__header">
        <h1>工艺路线清单</h1>
        <p className="process-route-page__desc">
          老库工艺表 pubgyxx 全量清单（工艺路线本体），只读；工序明细暂无结构化数据源。
        </p>
      </header>

      <section className="process-route-page__toolbar">
        <input
          aria-label="关键字"
          placeholder="工艺代号 / 名称 / 别名"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void refresh(keyword);
          }}
        />
        <button type="button" onClick={() => void refresh(keyword)} disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        <span className="process-route-page__total" data-testid="process-route-total">
          共 {total} 条
        </span>
      </section>

      {error !== null ? (
        <div className="process-route-page__error" role="alert" data-testid="process-route-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <table className="process-route-page__table">
        <thead>
          <tr>
            <th>工艺代号</th>
            <th>名称</th>
            <th>别名</th>
            <th className="number">顺序</th>
            <th>分类</th>
            <th className="number">单件工期(天)</th>
            <th>部门组</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={8} data-testid="process-route-empty">
                暂无数据
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id || r.code} data-testid={`process-route-${r.code}`}>
                <td>{r.code}</td>
                <td>{r.name}</td>
                <td>{r.alias || '—'}</td>
                <td className="number">{r.order ?? 0}</td>
                <td>{r.category || '—'}</td>
                <td className="number">{r.costDays ?? 0}</td>
                <td>{r.deptGroup || '—'}</td>
                <td>{r.stopped ? '停用' : '启用'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default ProcessRouteDraftPage;
