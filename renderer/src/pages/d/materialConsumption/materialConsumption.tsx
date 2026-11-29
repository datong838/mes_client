import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.materialConsumption — 物料消耗统计页面
 * 模块 TNET / 域 page
 *
 * 依赖：
 *  - T-D2-api-client 类型化 HTTP 客户端（接真 API，不 mock）
 *  - T-D1-shell 桌面壳（preload 暴露的 fetch 能力）
 *  - T-F1-workbench-home 工作台首页框架
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface MaterialConsumptionRow {
  materialCode: string;
  materialName: string;
  unit: string;
  consumedQty: number;
  consumedAmount: number;
  workOrderCount: number;
}

export interface MaterialConsumptionSummary {
  totalQty: number;
  totalAmount: number;
  materialCount: number;
}

export interface MaterialConsumptionQuery {
  startDate: string;
  endDate: string;
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface MaterialConsumptionResult {
  rows: MaterialConsumptionRow[];
  summary: MaterialConsumptionSummary;
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };

/** 类型化 HTTP 客户端接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<ApiResponse<T>>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_DATE_RANGE: 'E_INVALID_DATE_RANGE',
  INVALID_PAGE: 'E_INVALID_PAGE',
  INVALID_PAGE_SIZE: 'E_INVALID_PAGE_SIZE',
  INVALID_KEYWORD: 'E_INVALID_KEYWORD',
  NETWORK_ERROR: 'E_NETWORK_ERROR',
  SERVER_ERROR: 'E_SERVER_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_PAGE_SIZE = 200;
const MAX_KEYWORD_LEN = 64;

export function validateQuery(q: MaterialConsumptionQuery): ApiError | null {
  if (!DATE_RE.test(q.startDate) || !DATE_RE.test(q.endDate)) {
    return { code: ErrorCodes.INVALID_DATE_RANGE, message: '日期格式必须为 YYYY-MM-DD' };
  }
  if (q.startDate > q.endDate) {
    return { code: ErrorCodes.INVALID_DATE_RANGE, message: '开始日期不能晚于结束日期' };
  }
  if (!Number.isInteger(q.page) || q.page < 1) {
    return { code: ErrorCodes.INVALID_PAGE, message: '页码必须为大于等于 1 的整数' };
  }
  if (!Number.isInteger(q.pageSize) || q.pageSize < 1 || q.pageSize > MAX_PAGE_SIZE) {
    return { code: ErrorCodes.INVALID_PAGE_SIZE, message: `每页条数必须为 1~${MAX_PAGE_SIZE} 的整数` };
  }
  if (q.keyword !== undefined && q.keyword.length > MAX_KEYWORD_LEN) {
    return { code: ErrorCodes.INVALID_KEYWORD, message: `关键字长度不能超过 ${MAX_KEYWORD_LEN}` };
  }
  return null;
}

// ---------------------------------------------------------------------------
// service 层：调用真 API
// ---------------------------------------------------------------------------

export const MATERIAL_CONSUMPTION_API = '/api/tnet/page/material-consumption';

export async function fetchMaterialConsumption(
  client: HttpClient,
  query: MaterialConsumptionQuery,
): Promise<ApiResponse<MaterialConsumptionResult>> {
  const invalid = validateQuery(query);
  if (invalid) {
    return { ok: false, error: invalid };
  }
  try {
    const res = await client.get<MaterialConsumptionResult>(MATERIAL_CONSUMPTION_API, {
      startDate: query.startDate,
      endDate: query.endDate,
      keyword: query.keyword,
      page: query.page,
      pageSize: query.pageSize,
    });
    return res;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { ok: false, error: { code: ErrorCodes.NETWORK_ERROR, message } };
  }
}

// ---------------------------------------------------------------------------
// 幂等：同一请求（相同 query 序列化）在飞行中不重复发起
// ---------------------------------------------------------------------------

export function serializeQuery(q: MaterialConsumptionQuery): string {
  return JSON.stringify({
    startDate: q.startDate,
    endDate: q.endDate,
    keyword: q.keyword ?? '',
    page: q.page,
    pageSize: q.pageSize,
  });
}

export class InflightGuard {
  private inflight = new Map<string, Promise<ApiResponse<MaterialConsumptionResult>>>();

  run(
    key: string,
    task: () => Promise<ApiResponse<MaterialConsumptionResult>>,
  ): Promise<ApiResponse<MaterialConsumptionResult>> {
    const existing = this.inflight.get(key);
    if (existing) {
      return existing;
    }
    const p = task().finally(() => {
      this.inflight.delete(key);
    });
    this.inflight.set(key, p);
    return p;
  }

  size(): number {
    return this.inflight.size;
  }
}

// ---------------------------------------------------------------------------
// 默认查询
// ---------------------------------------------------------------------------

export function defaultQuery(today: Date = new Date()): MaterialConsumptionQuery {
  const end = formatDate(today);
  const start = formatDate(new Date(today.getTime() - 29 * 24 * 3600 * 1000));
  return { startDate: start, endDate: end, page: 1, pageSize: 20 };
}

export function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface MaterialConsumptionPageProps {
  client: HttpClient;
}

export function MaterialConsumptionPage(props: MaterialConsumptionPageProps): JSX.Element {
  const { client } = props;
  const [query, setQuery] = useState<MaterialConsumptionQuery>(() => defaultQuery());
  const [result, setResult] = useState<MaterialConsumptionResult | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const guard = useMemo(() => new InflightGuard(), []);

  const load = useCallback(
    async (q: MaterialConsumptionQuery) => {
      setLoading(true);
      setError(null);
      const key = serializeQuery(q);
      const res = await guard.run(key, () => fetchMaterialConsumption(client, q));
      if (res.ok) {
        setResult(res.data);
      } else {
        setError(res.error);
      }
      setLoading(false);
    },
    [client, guard],
  );

  useEffect(() => {
    void load(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void load(query);
    },
    [load, query],
  );

  return (
    <div className="page-material-consumption" data-testid="page-material-consumption">
      <header className="page-header">
        <h1>物料消耗统计</h1>
      </header>

      <form className="filter-bar" onSubmit={onSubmit}>
        <label>
          开始日期
          <input
            type="date"
            value={query.startDate}
            onChange={(e) => setQuery({ ...query, startDate: e.target.value, page: 1 })}
          />
        </label>
        <label>
          结束日期
          <input
            type="date"
            value={query.endDate}
            onChange={(e) => setQuery({ ...query, endDate: e.target.value, page: 1 })}
          />
        </label>
        <label>
          关键字
          <input
            type="text"
            value={query.keyword ?? ''}
            placeholder="物料编码/名称"
            onChange={(e) => setQuery({ ...query, keyword: e.target.value, page: 1 })}
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {result ? (
        <section className="summary-bar" data-testid="summary-bar">
          <span>物料数：{result.summary.materialCount}</span>
          <span>总消耗量：{result.summary.totalQty}</span>
          <span>总金额：{result.summary.totalAmount}</span>
        </section>
      ) : null}

      <table className="data-table" data-testid="data-table">
        <thead>
          <tr>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>单位</th>
            <th>消耗量</th>
            <th>消耗金额</th>
            <th>工单数</th>
          </tr>
        </thead>
        <tbody>
          {result && result.rows.length > 0 ? (
            result.rows.map((r) => (
              <tr key={r.materialCode}>
                <td>{r.materialCode}</td>
                <td>{r.materialName}</td>
                <td>{r.unit}</td>
                <td>{r.consumedQty}</td>
                <td>{r.consumedAmount}</td>
                <td>{r.workOrderCount}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} className="empty">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {result ? (
        <footer className="pager" data-testid="pager">
          <button
            type="button"
            disabled={loading || query.page <= 1}
            onClick={() => {
              const next = { ...query, page: query.page - 1 };
              setQuery(next);
              void load(next);
            }}
          >
            上一页
          </button>
          <span>
            第 {result.page} 页 / 共 {Math.max(1, Math.ceil(result.total / result.pageSize))} 页
          </span>
          <button
            type="button"
            disabled={loading || query.page * query.pageSize >= result.total}
            onClick={() => {
              const next = { ...query, page: query.page + 1 };
              setQuery(next);
              void load(next);
            }}
          >
            下一页
          </button>
        </footer>
      ) : null}
    </div>
  );
}

export default MaterialConsumptionPage;
