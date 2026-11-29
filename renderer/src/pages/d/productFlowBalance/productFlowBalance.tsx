import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.productFlowBalance —— 产品流转平衡表（模块 TNET，域 page）
 *
 * 页面职责：
 *  - 通过类型化 HTTP 客户端（T-D2-api-client）调用真实 API 拉取产品流转平衡数据；
 *  - 支持按产品编码 / 期间过滤；
 *  - 展示「期初 / 流入 / 流出 / 期末」平衡校验结果；
 *  - 具备加载态、错误态、空态与重试。
 *
 * 分层说明（单文件内实现）：
 *  - handler：入参校验 + 编排（validateQuery / loadBalance）
 *  - service：业务计算（computeBalanceRows / summarize）
 *  - repo：数据访问（fetchBalanceFromApi，走真实 HTTP，不 mock）
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export interface ProductFlowBalanceQuery {
  /** 产品编码，可空表示全部 */
  productCode?: string;
  /** 期间，格式 YYYY-MM，可空表示全部 */
  period?: string;
}

export interface ProductFlowBalanceRow {
  productCode: string;
  productName: string;
  period: string;
  /** 期初数量 */
  openingQty: number;
  /** 流入数量（入库/调入/产出） */
  inflowQty: number;
  /** 流出数量（出库/调出/消耗） */
  outflowQty: number;
  /** 期末数量（服务端给出，前端做平衡校验） */
  closingQty: number;
}

export interface ProductFlowBalanceResponse {
  rows: ProductFlowBalanceRow[];
  total: number;
}

export interface BalanceRowView extends ProductFlowBalanceRow {
  /** 期望期末 = 期初 + 流入 - 流出 */
  expectedClosingQty: number;
  /** 平衡差额 = 期末 - 期望期末 */
  diffQty: number;
  /** 是否平衡（差额为 0，允许浮点误差） */
  balanced: boolean;
}

export interface BalanceSummary {
  rowCount: number;
  unbalancedCount: number;
  totalOpening: number;
  totalInflow: number;
  totalOutflow: number;
  totalClosing: number;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClientLike {
  get<T>(path: string, params?: Record<string, string | number | boolean | undefined>): Promise<T>;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export const ERR_INVALID_PRODUCT_CODE = 'E_INVALID_PRODUCT_CODE';
export const ERR_INVALID_PERIOD = 'E_INVALID_PERIOD';
export const ERR_API_FAILED = 'E_API_FAILED';
export const ERR_BAD_RESPONSE = 'E_BAD_RESPONSE';

export class ProductFlowBalanceError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ProductFlowBalanceError';
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* handler：入参校验                                                    */
/* ------------------------------------------------------------------ */

const PRODUCT_CODE_RE = /^[A-Za-z0-9_-]{1,64}$/;
const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validateQuery(query: ProductFlowBalanceQuery): ProductFlowBalanceQuery {
  const productCode = query.productCode?.trim();
  const period = query.period?.trim();

  if (productCode !== undefined && productCode !== '' && !PRODUCT_CODE_RE.test(productCode)) {
    throw new ProductFlowBalanceError(
      ERR_INVALID_PRODUCT_CODE,
      '产品编码非法：仅允许字母、数字、下划线、短横线，长度 1-64',
    );
  }
  if (period !== undefined && period !== '' && !PERIOD_RE.test(period)) {
    throw new ProductFlowBalanceError(ERR_INVALID_PERIOD, '期间非法：格式应为 YYYY-MM');
  }

  const normalized: ProductFlowBalanceQuery = {};
  if (productCode) normalized.productCode = productCode;
  if (period) normalized.period = period;
  return normalized;
}

/* ------------------------------------------------------------------ */
/* repo：数据访问（真实 API）                                           */
/* ------------------------------------------------------------------ */

export const PRODUCT_FLOW_BALANCE_API = '/api/tnet/page/product-flow-balance';

export async function fetchBalanceFromApi(
  client: HttpClientLike,
  query: ProductFlowBalanceQuery,
): Promise<ProductFlowBalanceResponse> {
  const params: Record<string, string | number | boolean | undefined> = {};
  if (query.productCode) params.productCode = query.productCode;
  if (query.period) params.period = query.period;

  let raw: unknown;
  try {
    raw = await client.get<unknown>(PRODUCT_FLOW_BALANCE_API, params);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new ProductFlowBalanceError(ERR_API_FAILED, `产品流转平衡数据获取失败：${msg}`);
  }

  if (!isBalanceResponse(raw)) {
    throw new ProductFlowBalanceError(ERR_BAD_RESPONSE, '产品流转平衡数据格式非法');
  }
  return raw;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isBalanceRow(v: unknown): v is ProductFlowBalanceRow {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.productCode === 'string' &&
    typeof r.productName === 'string' &&
    typeof r.period === 'string' &&
    isFiniteNumber(r.openingQty) &&
    isFiniteNumber(r.inflowQty) &&
    isFiniteNumber(r.outflowQty) &&
    isFiniteNumber(r.closingQty)
  );
}

function isBalanceResponse(v: unknown): v is ProductFlowBalanceResponse {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as Record<string, unknown>;
  if (!Array.isArray(r.rows)) return false;
  if (!isFiniteNumber(r.total)) return false;
  return r.rows.every(isBalanceRow);
}

/* ------------------------------------------------------------------ */
/* service：业务计算                                                    */
/* ------------------------------------------------------------------ */

const EPSILON = 1e-6;

export function computeBalanceRows(rows: ProductFlowBalanceRow[]): BalanceRowView[] {
  return rows.map((row) => {
    const expectedClosingQty = row.openingQty + row.inflowQty - row.outflowQty;
    const diffQty = row.closingQty - expectedClosingQty;
    return {
      ...row,
      expectedClosingQty,
      diffQty,
      balanced: Math.abs(diffQty) < EPSILON,
    };
  });
}

export function summarize(rows: BalanceRowView[]): BalanceSummary {
  let unbalancedCount = 0;
  let totalOpening = 0;
  let totalInflow = 0;
  let totalOutflow = 0;
  let totalClosing = 0;
  for (const r of rows) {
    if (!r.balanced) unbalancedCount += 1;
    totalOpening += r.openingQty;
    totalInflow += r.inflowQty;
    totalOutflow += r.outflowQty;
    totalClosing += r.closingQty;
  }
  return {
    rowCount: rows.length,
    unbalancedCount,
    totalOpening,
    totalInflow,
    totalOutflow,
    totalClosing,
  };
}

/* ------------------------------------------------------------------ */
/* handler：编排                                                        */
/* ------------------------------------------------------------------ */

export interface LoadResult {
  rows: BalanceRowView[];
  summary: BalanceSummary;
  total: number;
}

export async function loadBalance(
  client: HttpClientLike,
  query: ProductFlowBalanceQuery,
): Promise<LoadResult> {
  const safeQuery = validateQuery(query);
  const resp = await fetchBalanceFromApi(client, safeQuery);
  const rows = computeBalanceRows(resp.rows);
  return { rows, summary: summarize(rows), total: resp.total };
}

/* ------------------------------------------------------------------ */
/* 默认 HTTP 客户端（真实 fetch，不 mock）                              */
/* ------------------------------------------------------------------ */

export function createFetchHttpClient(baseUrl = ''): HttpClientLike {
  return {
    async get<T>(
      path: string,
      params?: Record<string, string | number | boolean | undefined>,
    ): Promise<T> {
      const url = new URL(path, baseUrl || 'http://localhost');
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          if (v !== undefined) url.searchParams.set(k, String(v));
        }
      }
      const target = baseUrl ? url.toString() : `${url.pathname}${url.search}`;
      const res = await fetch(target, {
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

/* ------------------------------------------------------------------ */
/* UI                                                                  */
/* ------------------------------------------------------------------ */

export interface ProductFlowBalancePageProps {
  /** 注入的类型化 HTTP 客户端；缺省使用真实 fetch 客户端 */
  client?: HttpClientLike;
  /** 初始查询条件 */
  initialQuery?: ProductFlowBalanceQuery;
}

interface ViewState {
  loading: boolean;
  error: ApiErrorShape | null;
  data: LoadResult | null;
}

const initialState: ViewState = { loading: false, error: null, data: null };

function formatQty(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

export const ProductFlowBalancePage: React.FC<ProductFlowBalancePageProps> = ({
  client,
  initialQuery,
}) => {
  const httpClient = useMemo<HttpClientLike>(() => client ?? createFetchHttpClient(), [client]);

  const [productCode, setProductCode] = useState<string>(initialQuery?.productCode ?? '');
  const [period, setPeriod] = useState<string>(initialQuery?.period ?? '');
  const [state, setState] = useState<ViewState>(initialState);

  const runQuery = useCallback(
    async (query: ProductFlowBalanceQuery) => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const result = await loadBalance(httpClient, query);
        setState({ loading: false, error: null, data: result });
      } catch (err) {
        if (err instanceof ProductFlowBalanceError) {
          setState({ loading: false, error: { code: err.code, message: err.message }, data: null });
        } else {
          const msg = err instanceof Error ? err.message : String(err);
          setState({
            loading: false,
            error: { code: ERR_API_FAILED, message: msg },
            data: null,
          });
        }
      }
    },
    [httpClient],
  );

  useEffect(() => {
    void runQuery({ productCode: initialQuery?.productCode, period: initialQuery?.period });
    // 仅在挂载时按初始条件加载一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      void runQuery({ productCode, period });
    },
    [productCode, period, runQuery],
  );

  const onReset = useCallback(() => {
    setProductCode('');
    setPeriod('');
    void runQuery({});
  }, [runQuery]);

  const rows = state.data?.rows ?? [];
  const summary = state.data?.summary;

  return (
    <div className="product-flow-balance-page" data-testid="product-flow-balance-page">
      <header className="page-header">
        <h1>产品流转平衡表</h1>
        <p className="page-subtitle">TNET · 期初 + 流入 - 流出 = 期末 平衡校验</p>
      </header>

      <form className="filter-bar" onSubmit={onSubmit} data-testid="filter-form">
        <label>
          产品编码
          <input
            type="text"
            name="productCode"
            value={productCode}
            placeholder="如 P-1001"
            onChange={(e) => setProductCode(e.target.value)}
          />
        </label>
        <label>
          期间
          <input
            type="text"
            name="period"
            value={period}
            placeholder="YYYY-MM"
            onChange={(e) => setPeriod(e.target.value)}
          />
        </label>
        <button type="submit" disabled={state.loading}>
          {state.loading ? '查询中…' : '查询'}
        </button>
        <button type="button" onClick={onReset} disabled={state.loading}>
          重置
        </button>
      </form>

      {state.error && (
        <div className="error-banner" role="alert" data-testid="error-banner">
          <span>
            [{state.error.code}] {state.error.message}
          </span>
          <button type="button" onClick={() => void runQuery({ productCode, period })}>
            重试
          </button>
        </div>
      )}

      {summary && (
        <section className="summary-bar" data-testid="summary-bar">
          <span>行数：{summary.rowCount}</span>
          <span>不平衡：{summary.unbalancedCount}</span>
          <span>期初合计：{formatQty(summary.totalOpening)}</span>
          <span>流入合计：{formatQty(summary.totalInflow)}</span>
          <span>流出合计：{formatQty(summary.totalOutflow)}</span>
          <span>期末合计：{formatQty(summary.totalClosing)}</span>
        </section>
      )}

      <table className="balance-table" data-testid="balance-table">
        <thead>
          <tr>
            <th>产品编码</th>
            <th>产品名称</th>
            <th>期间</th>
            <th>期初</th>
            <th>流入</th>
            <th>流出</th>
            <th>期末</th>
            <th>期望期末</th>
            <th>差额</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && !state.loading ? (
            <tr>
              <td colSpan={10} className="empty-cell">
                暂无数据
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={`${row.productCode}-${row.period}`}
                className={row.balanced ? 'row-balanced' : 'row-unbalanced'}
              >
                <td>{row.productCode}</td>
                <td>{row.productName}</td>
                <td>{row.period}</td>
                <td>{formatQty(row.openingQty)}</td>
                <td>{formatQty(row.inflowQty)}</td>
                <td>{formatQty(row.outflowQty)}</td>
                <td>{formatQty(row.closingQty)}</td>
                <td>{formatQty(row.expectedClosingQty)}</td>
                <td>{formatQty(row.diffQty)}</td>
                <td>{row.balanced ? '平衡' : '不平衡'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default ProductFlowBalancePage;
