import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-materialVariance
 * 页面：材料差异分类明细（TNET / page 域）
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 该客户端在运行时由宿主注入到 window.__MES_API__，本页通过 getApiClient() 获取。
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游 T-D2-api-client 约定对齐）
// ---------------------------------------------------------------------------

export type MaterialVarianceCategory =
  | 'PRICE'
  | 'QUANTITY'
  | 'SCRAP'
  | 'SUBSTITUTE'
  | 'OTHER';

export interface MaterialVarianceRow {
  /** 明细唯一 ID */
  id: string;
  /** 物料编码 */
  materialCode: string;
  /** 物料名称 */
  materialName: string;
  /** 差异分类 */
  category: MaterialVarianceCategory;
  /** 标准用量 */
  standardQty: number;
  /** 实际用量 */
  actualQty: number;
  /** 标准单价 */
  standardPrice: number;
  /** 实际单价 */
  actualPrice: number;
  /** 差异金额（后端计算，前端仅展示） */
  varianceAmount: number;
  /** 发生日期 ISO 字符串 */
  occurredAt: string;
}

export interface MaterialVarianceQuery {
  /** 分类过滤，空表示全部 */
  category?: MaterialVarianceCategory;
  /** 关键字（物料编码/名称） */
  keyword?: string;
  /** 页码，从 1 开始 */
  page: number;
  /** 每页条数 */
  pageSize: number;
}

export interface MaterialVariancePageResult {
  rows: MaterialVarianceRow[];
  total: number;
  page: number;
  pageSize: number;
}

/** 上游 T-D2-api-client 暴露的最小接口面（本页只依赖这些方法） */
export interface MaterialVarianceApiClient {
  materialVariance: {
    page(query: MaterialVarianceQuery): Promise<MaterialVariancePageResult>;
  };
}

/** 宿主注入点（由 T-D1-shell / T-D2-api-client 在启动时挂载） */
declare global {
  // eslint-disable-next-line no-var
  var __MES_API__: MaterialVarianceApiClient | undefined;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ERROR_CODES = {
  API_UNAVAILABLE: 'E_API_UNAVAILABLE',
  INVALID_QUERY: 'E_INVALID_QUERY',
  FETCH_FAILED: 'E_FETCH_FAILED',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class MaterialVarianceError extends Error {
  public readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'MaterialVarianceError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export const CATEGORY_LABELS: Record<MaterialVarianceCategory, string> = {
  PRICE: '价格差异',
  QUANTITY: '数量差异',
  SCRAP: '报废差异',
  SUBSTITUTE: '替代料差异',
  OTHER: '其他差异',
};

export const ALL_CATEGORIES: MaterialVarianceCategory[] = [
  'PRICE',
  'QUANTITY',
  'SCRAP',
  'SUBSTITUTE',
  'OTHER',
];

export function validateQuery(query: MaterialVarianceQuery): MaterialVarianceQuery {
  if (!Number.isInteger(query.page) || query.page < 1) {
    throw new MaterialVarianceError(ERROR_CODES.INVALID_QUERY, 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    throw new MaterialVarianceError(ERROR_CODES.INVALID_QUERY, 'pageSize 必须为 1..200 的整数');
  }
  if (query.category !== undefined && !ALL_CATEGORIES.includes(query.category)) {
    throw new MaterialVarianceError(ERROR_CODES.INVALID_QUERY, `未知分类: ${String(query.category)}`);
  }
  const keyword = query.keyword?.trim();
  return {
    page: query.page,
    pageSize: query.pageSize,
    category: query.category,
    keyword: keyword && keyword.length > 0 ? keyword : undefined,
  };
}

// ---------------------------------------------------------------------------
// 数据访问（repo 层职责）
// ---------------------------------------------------------------------------

export function getApiClient(): MaterialVarianceApiClient {
  const api = globalThis.__MES_API__;
  if (!api || !api.materialVariance || typeof api.materialVariance.page !== 'function') {
    throw new MaterialVarianceError(
      ERROR_CODES.API_UNAVAILABLE,
      'API 客户端未注入（window.__MES_API__ 缺失）',
    );
  }
  return api;
}

export async function fetchMaterialVariance(
  rawQuery: MaterialVarianceQuery,
  client: MaterialVarianceApiClient = getApiClient(),
): Promise<MaterialVariancePageResult> {
  const query = validateQuery(rawQuery);
  try {
    const result = await client.materialVariance.page(query);
    if (!result || !Array.isArray(result.rows)) {
      throw new MaterialVarianceError(ERROR_CODES.FETCH_FAILED, '接口返回结构非法');
    }
    return result;
  } catch (err) {
    if (err instanceof MaterialVarianceError) throw err;
    const message = err instanceof Error ? err.message : String(err);
    throw new MaterialVarianceError(ERROR_CODES.FETCH_FAILED, `加载材料差异失败: ${message}`);
  }
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export function formatAmount(value: number): string {
  if (!Number.isFinite(value)) return '-';
  return value.toFixed(2);
}

export function formatQty(value: number): string {
  if (!Number.isFinite(value)) return '-';
  return Number.isInteger(value) ? String(value) : value.toFixed(3);
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface MaterialVariancePageProps {
  /** 可注入客户端（测试/宿主用），默认取 globalThis.__MES_API__ */
  client?: MaterialVarianceApiClient;
  /** 初始每页条数 */
  initialPageSize?: number;
}

export function MaterialVariancePage(props: MaterialVariancePageProps): React.ReactElement {
  const { client, initialPageSize = 20 } = props;

  const [category, setCategory] = useState<MaterialVarianceCategory | ''>('');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(initialPageSize);

  const [rows, setRows] = useState<MaterialVarianceRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchMaterialVariance(
        {
          page,
          pageSize,
          category: category === '' ? undefined : category,
          keyword,
        },
        client,
      );
      setRows(result.rows);
      setTotal(result.total);
    } catch (err) {
      if (err instanceof MaterialVarianceError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({
          code: ERROR_CODES.FETCH_FAILED,
          message: err instanceof Error ? err.message : String(err),
        });
      }
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [category, keyword, page, pageSize, client]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(
    () => (pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1),
    [total, pageSize],
  );

  const onSearch = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setPage(1);
      void load();
    },
    [load],
  );

  return (
    <div className="mes-page mes-material-variance" data-testid="material-variance-page">
      <header className="mes-page__header">
        <h1>材料差异分类明细</h1>
      </header>

      <form className="mes-toolbar" onSubmit={onSearch} data-testid="material-variance-filter">
        <label>
          分类
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as MaterialVarianceCategory | '');
              setPage(1);
            }}
            data-testid="material-variance-category"
          >
            <option value="">全部</option>
            {ALL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </label>
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="物料编码 / 名称"
            onChange={(e) => setKeyword(e.target.value)}
            data-testid="material-variance-keyword"
          />
        </label>
        <button type="submit" disabled={loading} data-testid="material-variance-search">
          查询
        </button>
      </form>

      {error ? (
        <div className="mes-error" role="alert" data-testid="material-variance-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <table className="mes-table" data-testid="material-variance-table">
        <thead>
          <tr>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>差异分类</th>
            <th>标准用量</th>
            <th>实际用量</th>
            <th>标准单价</th>
            <th>实际单价</th>
            <th>差异金额</th>
            <th>发生日期</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={9} data-testid="material-variance-loading">
                加载中…
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={9} data-testid="material-variance-empty">
                暂无数据
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id} data-testid={`material-variance-row-${row.id}`}>
                <td>{row.materialCode}</td>
                <td>{row.materialName}</td>
                <td>{CATEGORY_LABELS[row.category] ?? row.category}</td>
                <td>{formatQty(row.standardQty)}</td>
                <td>{formatQty(row.actualQty)}</td>
                <td>{formatAmount(row.standardPrice)}</td>
                <td>{formatAmount(row.actualPrice)}</td>
                <td>{formatAmount(row.varianceAmount)}</td>
                <td>{formatDate(row.occurredAt)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="mes-pager" data-testid="material-variance-pager">
        <button
          type="button"
          disabled={loading || page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default MaterialVariancePage;
