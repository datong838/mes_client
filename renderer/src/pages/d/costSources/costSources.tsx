import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.costSources —— 成本草算来源页面
 *
 * 该页面展示「成本草算」的来源数据（来自 T-cost.calculateDraft 接口），
 * 并允许用户按来源类型筛选、刷新、查看明细。
 *
 * 数据访问通过 T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type CostSourceKind = 'material' | 'labor' | 'machine' | 'overhead' | 'other';

export interface CostSourceItem {
  id: string;
  name: string;
  kind: CostSourceKind;
  amount: number;
  currency: string;
  updatedAt: string;
}

export interface CostSourcesResponse {
  items: CostSourceItem[];
  total: number;
}

export interface ApiClientLike {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

export interface CostSourcesPageProps {
  /** 类型化 HTTP 客户端（来自 T-D2-api-client），默认使用全局注入的客户端 */
  apiClient?: ApiClientLike;
  /** 页面标题，默认「成本草算来源」 */
  title?: string;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const CostSourcesErrorCode = {
  INVALID_KIND: 'COST_SOURCES_INVALID_KIND',
  INVALID_PAGE: 'COST_SOURCES_INVALID_PAGE',
  FETCH_FAILED: 'COST_SOURCES_FETCH_FAILED',
} as const;

export type CostSourcesErrorCodeType =
  (typeof CostSourcesErrorCode)[keyof typeof CostSourcesErrorCode];

export class CostSourcesError extends Error {
  public readonly code: CostSourcesErrorCodeType;
  constructor(code: CostSourcesErrorCodeType, message: string) {
    super(message);
    this.name = 'CostSourcesError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

const VALID_KINDS: readonly CostSourceKind[] = [
  'material',
  'labor',
  'machine',
  'overhead',
  'other',
];

export function isValidKind(kind: string): kind is CostSourceKind {
  return (VALID_KINDS as readonly string[]).includes(kind);
}

export interface QueryParams {
  kind?: CostSourceKind;
  page: number;
  pageSize: number;
}

export function validateQuery(input: {
  kind?: string;
  page?: number;
  pageSize?: number;
}): QueryParams {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new CostSourcesError(
      CostSourcesErrorCode.INVALID_PAGE,
      `page 必须为正整数，收到: ${String(input.page)}`,
    );
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new CostSourcesError(
      CostSourcesErrorCode.INVALID_PAGE,
      `pageSize 必须为 1..200 的整数，收到: ${String(input.pageSize)}`,
    );
  }
  if (input.kind !== undefined && !isValidKind(input.kind)) {
    throw new CostSourcesError(
      CostSourcesErrorCode.INVALID_KIND,
      `kind 非法，收到: ${input.kind}`,
    );
  }
  const result: QueryParams = { page, pageSize };
  if (input.kind !== undefined) {
    result.kind = input.kind;
  }
  return result;
}

// ---------------------------------------------------------------------------
// 服务层：调用真 API
// ---------------------------------------------------------------------------

export const COST_SOURCES_ENDPOINT = '/api/cost/calculateDraft/sources';

export async function fetchCostSources(
  client: ApiClientLike,
  query: QueryParams,
): Promise<CostSourcesResponse> {
  const validated = validateQuery(query);
  const params: Record<string, string | number | undefined> = {
    page: validated.page,
    pageSize: validated.pageSize,
  };
  if (validated.kind !== undefined) {
    params.kind = validated.kind;
  }
  try {
    const res = await client.get<CostSourcesResponse>(COST_SOURCES_ENDPOINT, params);
    if (!res || !Array.isArray(res.items)) {
      throw new CostSourcesError(
        CostSourcesErrorCode.FETCH_FAILED,
        '接口返回结构非法：缺少 items 数组',
      );
    }
    return res;
  } catch (err) {
    if (err instanceof CostSourcesError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : String(err);
    throw new CostSourcesError(
      CostSourcesErrorCode.FETCH_FAILED,
      `获取成本草算来源失败: ${message}`,
    );
  }
}

// ---------------------------------------------------------------------------
// 全局客户端解析
// ---------------------------------------------------------------------------

declare global {
  // eslint-disable-next-line no-var
  var __MES_API_CLIENT__: ApiClientLike | undefined;
}

function resolveClient(explicit?: ApiClientLike): ApiClientLike {
  if (explicit) {
    return explicit;
  }
  const globalClient = globalThis.__MES_API_CLIENT__;
  if (globalClient) {
    return globalClient;
  }
  throw new CostSourcesError(
    CostSourcesErrorCode.FETCH_FAILED,
    '未找到 API 客户端，请通过 apiClient 属性注入或设置 globalThis.__MES_API_CLIENT__',
  );
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export const KIND_LABELS: Record<CostSourceKind, string> = {
  material: '材料',
  labor: '人工',
  machine: '设备',
  overhead: '间接费',
  other: '其他',
};

export function formatAmount(amount: number, currency: string): string {
  if (!Number.isFinite(amount)) {
    return `-- ${currency}`;
  }
  return `${amount.toFixed(2)} ${currency}`;
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export function CostSourcesPage(props: CostSourcesPageProps): JSX.Element {
  const { apiClient, title = '成本草算来源' } = props;

  const [kind, setKind] = useState<CostSourceKind | ''>('');
  const [page, setPage] = useState<number>(1);
  const pageSize = 20;
  const [data, setData] = useState<CostSourcesResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const client = resolveClient(apiClient);
      const query = validateQuery({
        kind: kind === '' ? undefined : kind,
        page,
        pageSize,
      });
      const res = await fetchCostSources(client, query);
      setData(res);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [apiClient, kind, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data) {
      return 1;
    }
    return Math.max(1, Math.ceil(data.total / pageSize));
  }, [data, pageSize]);

  const handleKindChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setKind(value === '' ? '' : (value as CostSourceKind));
    setPage(1);
  }, []);

  const handleRefresh = useCallback(() => {
    void load();
  }, [load]);

  const handlePrev = useCallback(() => {
    setPage((p) => Math.max(1, p - 1));
  }, []);

  const handleNext = useCallback(() => {
    setPage((p) => Math.min(totalPages, p + 1));
  }, [totalPages]);

  return (
    <div className="page-cost-sources" data-testid="page-cost-sources">
      <header className="page-cost-sources__header">
        <h1>{title}</h1>
        <div className="page-cost-sources__toolbar">
          <label htmlFor="cost-source-kind">来源类型：</label>
          <select
            id="cost-source-kind"
            data-testid="kind-select"
            value={kind}
            onChange={handleKindChange}
          >
            <option value="">全部</option>
            {VALID_KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABELS[k]}
              </option>
            ))}
          </select>
          <button type="button" data-testid="refresh-btn" onClick={handleRefresh} disabled={loading}>
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>
      </header>

      {error !== null && (
        <div className="page-cost-sources__error" role="alert" data-testid="error">
          {error}
        </div>
      )}

      <table className="page-cost-sources__table" data-testid="sources-table">
        <thead>
          <tr>
            <th>名称</th>
            <th>类型</th>
            <th>金额</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.id} data-testid={`row-${item.id}`}>
                <td>{item.name}</td>
                <td>{KIND_LABELS[item.kind] ?? item.kind}</td>
                <td>{formatAmount(item.amount, item.currency)}</td>
                <td>{item.updatedAt}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={4} data-testid="empty">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="page-cost-sources__pager">
        <button type="button" data-testid="prev-btn" onClick={handlePrev} disabled={page <= 1 || loading}>
          上一页
        </button>
        <span data-testid="page-indicator">
          第 {page} / {totalPages} 页
        </span>
        <button
          type="button"
          data-testid="next-btn"
          onClick={handleNext}
          disabled={page >= totalPages || loading}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default CostSourcesPage;
