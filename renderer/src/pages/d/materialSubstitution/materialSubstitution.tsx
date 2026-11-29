import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-materialSubstitution
 * API: D.page.materialSubstitution (module TNET, domain page)
 *
 * 页面：材料替代对照
 * 数据来源：真实 API（通过 T-D2-api-client 的类型化 HTTP 客户端）
 * 不 mock，任何失败都通过错误码展示。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface MaterialSubstitutionRow {
  id: string;
  originalMaterialCode: string;
  originalMaterialName: string;
  substituteMaterialCode: string;
  substituteMaterialName: string;
  ratio: number;
  unit: string;
  status: 'active' | 'inactive';
  remark?: string;
  updatedAt: string;
}

export interface MaterialSubstitutionQuery {
  keyword?: string;
  status?: 'active' | 'inactive' | 'all';
  page: number;
  pageSize: number;
}

export interface MaterialSubstitutionPage {
  items: MaterialSubstitutionRow[];
  total: number;
  page: number;
  pageSize: number;
}

export type ApiErrorCode =
  | 'INVALID_PARAM'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNAUTHORIZED'
  | 'UNKNOWN';

export interface ApiError {
  code: ApiErrorCode;
  message: string;
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };

/**
 * 类型化 HTTP 客户端接口（由 T-D2-api-client 提供实现）。
 * 页面只依赖该接口，运行时注入真实实现。
 */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<ApiResult<T>>;
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export function validateQuery(input: Partial<MaterialSubstitutionQuery>): ApiResult<MaterialSubstitutionQuery> {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;
  const status = input.status ?? 'all';
  const keyword = (input.keyword ?? '').trim();

  if (!Number.isInteger(page) || page < 1) {
    return { ok: false, error: { code: 'INVALID_PARAM', message: 'page 必须为 >=1 的整数' } };
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    return {
      ok: false,
      error: { code: 'INVALID_PARAM', message: `pageSize 必须为 1..${MAX_PAGE_SIZE} 的整数` },
    };
  }
  if (status !== 'active' && status !== 'inactive' && status !== 'all') {
    return { ok: false, error: { code: 'INVALID_PARAM', message: 'status 取值非法' } };
  }
  if (keyword.length > 64) {
    return { ok: false, error: { code: 'INVALID_PARAM', message: 'keyword 长度不能超过 64' } };
  }

  return { ok: true, data: { keyword, status, page, pageSize } };
}

// ---------------------------------------------------------------------------
// service 层：调用真实 API
// ---------------------------------------------------------------------------

export const MATERIAL_SUBSTITUTION_ENDPOINT = '/api/tnet/material-substitution';

export async function fetchMaterialSubstitutions(
  client: TypedHttpClient,
  query: MaterialSubstitutionQuery,
): Promise<ApiResult<MaterialSubstitutionPage>> {
  const validated = validateQuery(query);
  if (!validated.ok) {
    return validated;
  }
  const q = validated.data;
  const result = await client.get<MaterialSubstitutionPage>(MATERIAL_SUBSTITUTION_ENDPOINT, {
    keyword: q.keyword ? q.keyword : undefined,
    status: q.status === 'all' ? undefined : q.status,
    page: q.page,
    pageSize: q.pageSize,
  });
  if (!result.ok) {
    return result;
  }
  const data = result.data;
  if (!data || !Array.isArray(data.items)) {
    return { ok: false, error: { code: 'SERVER_ERROR', message: '响应结构非法' } };
  }
  return { ok: true, data };
}

// ---------------------------------------------------------------------------
// 幂等：同一查询在请求进行中不重复发起
// ---------------------------------------------------------------------------

export function createRequestGuard(): {
  run: <T>(key: string, task: () => Promise<T>) => Promise<T | undefined>;
  isPending: (key: string) => boolean;
} {
  const pending = new Set<string>();
  return {
    async run<T>(key: string, task: () => Promise<T>): Promise<T | undefined> {
      if (pending.has(key)) {
        return undefined;
      }
      pending.add(key);
      try {
        return await task();
      } finally {
        pending.delete(key);
      }
    },
    isPending(key: string): boolean {
      return pending.has(key);
    },
  };
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface MaterialSubstitutionPageProps {
  client: TypedHttpClient;
}

export function MaterialSubstitutionPage(props: MaterialSubstitutionPageProps): React.ReactElement {
  const { client } = props;
  const [keywordInput, setKeywordInput] = useState<string>('');
  const [status, setStatus] = useState<'active' | 'inactive' | 'all'>('all');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const [rows, setRows] = useState<MaterialSubstitutionRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);

  const guard = useMemo(() => createRequestGuard(), []);

  const load = useCallback(
    async (nextPage: number, nextKeyword: string, nextStatus: 'active' | 'inactive' | 'all') => {
      const query: MaterialSubstitutionQuery = {
        keyword: nextKeyword,
        status: nextStatus,
        page: nextPage,
        pageSize,
      };
      const validated = validateQuery(query);
      if (!validated.ok) {
        setError(validated.error);
        return;
      }
      const key = JSON.stringify(validated.data);
      setLoading(true);
      setError(null);
      const result = await guard.run(key, () => fetchMaterialSubstitutions(client, validated.data));
      if (result === undefined) {
        // 重复提交被幂等拦截，保持当前状态
        setLoading(false);
        return;
      }
      if (result.ok) {
        setRows(result.data.items);
        setTotal(result.data.total);
      } else {
        setError(result.error);
        setRows([]);
        setTotal(0);
      }
      setLoading(false);
    },
    [client, guard, pageSize],
  );

  useEffect(() => {
    void load(page, '', 'all');
    // 首次加载
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSearch = useCallback(() => {
    setPage(1);
    void load(1, keywordInput, status);
  }, [load, keywordInput, status]);

  const onPrev = useCallback(() => {
    if (page <= 1) {
      return;
    }
    const next = page - 1;
    setPage(next);
    void load(next, keywordInput, status);
  }, [load, page, keywordInput, status]);

  const onNext = useCallback(() => {
    const maxPage = Math.max(1, Math.ceil(total / pageSize));
    if (page >= maxPage) {
      return;
    }
    const next = page + 1;
    setPage(next);
    void load(next, keywordInput, status);
  }, [load, page, pageSize, total, keywordInput, status]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="page-material-substitution" data-testid="page-material-substitution">
      <header className="page-header">
        <h1>材料替代对照</h1>
      </header>

      <section className="page-toolbar" aria-label="查询条件">
        <label>
          关键字
          <input
            type="text"
            value={keywordInput}
            placeholder="材料编码 / 名称"
            maxLength={64}
            onChange={(e) => setKeywordInput(e.target.value)}
            data-testid="input-keyword"
          />
        </label>
        <label>
          状态
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'active' | 'inactive' | 'all')}
            data-testid="select-status"
          >
            <option value="all">全部</option>
            <option value="active">启用</option>
            <option value="inactive">停用</option>
          </select>
        </label>
        <button type="button" onClick={onSearch} disabled={loading} data-testid="btn-search">
          {loading ? '查询中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="page-error" role="alert" data-testid="page-error">
          错误[{error.code}]：{error.message}
        </div>
      ) : null}

      <section className="page-table" aria-label="材料替代对照表">
        <table>
          <thead>
            <tr>
              <th>原物料编码</th>
              <th>原物料名称</th>
              <th>替代物料编码</th>
              <th>替代物料名称</th>
              <th>替代比例</th>
              <th>单位</th>
              <th>状态</th>
              <th>更新时间</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && !loading ? (
              <tr>
                <td colSpan={9} data-testid="empty-row">
                  暂无数据
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} data-testid={`row-${row.id}`}>
                  <td>{row.originalMaterialCode}</td>
                  <td>{row.originalMaterialName}</td>
                  <td>{row.substituteMaterialCode}</td>
                  <td>{row.substituteMaterialName}</td>
                  <td>{row.ratio}</td>
                  <td>{row.unit}</td>
                  <td>{row.status === 'active' ? '启用' : '停用'}</td>
                  <td>{row.updatedAt}</td>
                  <td>{row.remark ?? ''}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <footer className="page-pagination">
        <button type="button" onClick={onPrev} disabled={loading || page <= 1} data-testid="btn-prev">
          上一页
        </button>
        <span data-testid="page-indicator">
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          onClick={onNext}
          disabled={loading || page >= totalPages}
          data-testid="btn-next"
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default MaterialSubstitutionPage;
