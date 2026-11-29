import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-materialStats
 * 材质统计页面（模块 TNET / 域 page）
 *
 * 依赖上游：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API
 *  - T-D1-shell: desktop shell main/preload
 *  - T-F1-workbench-home: workbench-home 框架
 *
 * 本文件同时包含：
 *  - handler 层：入参校验 + 编排 + 错误码
 *  - service 层：业务聚合（按材质分组统计）
 *  - repo 层：数据访问（通过注入的 HTTP 客户端调用真 API）
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export interface MaterialStatRow {
  materialId: string;
  materialName: string;
  category: string;
  totalWeightKg: number;
  totalQuantity: number;
  orderCount: number;
}

export interface MaterialStatsQuery {
  /** 统计起始日期，格式 YYYY-MM-DD */
  from: string;
  /** 统计结束日期，格式 YYYY-MM-DD */
  to: string;
  /** 可选：材质分类过滤 */
  category?: string;
  /** 页码，从 1 开始 */
  page: number;
  /** 每页条数，1..200 */
  pageSize: number;
}

export interface MaterialStatsResult {
  rows: MaterialStatRow[];
  total: number;
  page: number;
  pageSize: number;
  /** 汇总重量（kg），由服务端返回 */
  totalWeightKg: number;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

/** 统一错误码 */
export type MaterialStatsErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'DUPLICATE_REQUEST';

export class MaterialStatsError extends Error {
  public readonly code: MaterialStatsErrorCode;
  public readonly detail?: unknown;

  constructor(code: MaterialStatsErrorCode, message: string, detail?: unknown) {
    super(message);
    this.name = 'MaterialStatsError';
    this.code = code;
    this.detail = detail;
  }
}

/* ------------------------------------------------------------------ */
/* 校验工具                                                            */
/* ------------------------------------------------------------------ */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_PAGE_SIZE = 200;

export function isValidDateString(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_RE.test(value)) {
    return false;
  }
  const time = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(time)) {
    return false;
  }
  // 防止 2024-02-31 这类被 Date 自动进位的非法日期
  const [y, m, d] = value.split('-').map((s) => Number.parseInt(s, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/** handler 层：入参校验，非法时抛 INVALID_ARGUMENT */
export function validateQuery(input: unknown): MaterialStatsQuery {
  if (typeof input !== 'object' || input === null) {
    throw new MaterialStatsError('INVALID_ARGUMENT', '查询参数必须是对象');
  }
  const raw = input as Record<string, unknown>;

  if (!isValidDateString(raw.from)) {
    throw new MaterialStatsError('INVALID_ARGUMENT', 'from 必须是合法的 YYYY-MM-DD 日期');
  }
  if (!isValidDateString(raw.to)) {
    throw new MaterialStatsError('INVALID_ARGUMENT', 'to 必须是合法的 YYYY-MM-DD 日期');
  }
  if (raw.from > raw.to) {
    throw new MaterialStatsError('INVALID_ARGUMENT', 'from 不能晚于 to');
  }

  const page = raw.page === undefined ? 1 : raw.page;
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
    throw new MaterialStatsError('INVALID_ARGUMENT', 'page 必须是 >= 1 的整数');
  }

  const pageSize = raw.pageSize === undefined ? 20 : raw.pageSize;
  if (
    typeof pageSize !== 'number' ||
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > MAX_PAGE_SIZE
  ) {
    throw new MaterialStatsError(
      'INVALID_ARGUMENT',
      `pageSize 必须是 1..${MAX_PAGE_SIZE} 的整数`,
    );
  }

  let category: string | undefined;
  if (raw.category !== undefined && raw.category !== null && raw.category !== '') {
    if (typeof raw.category !== 'string') {
      throw new MaterialStatsError('INVALID_ARGUMENT', 'category 必须是字符串');
    }
    category = raw.category.trim();
    if (category.length > 64) {
      throw new MaterialStatsError('INVALID_ARGUMENT', 'category 长度不能超过 64');
    }
  }

  return { from: raw.from, to: raw.to, page, pageSize, category };
}

/* ------------------------------------------------------------------ */
/* repo 层：数据访问（真 API）                                          */
/* ------------------------------------------------------------------ */

export interface MaterialStatsRepo {
  fetchStats(query: MaterialStatsQuery): Promise<MaterialStatsResult>;
}

export function createMaterialStatsRepo(http: HttpClient): MaterialStatsRepo {
  return {
    async fetchStats(query: MaterialStatsQuery): Promise<MaterialStatsResult> {
      const payload = await http.get<MaterialStatsResult>('/api/tnet/material-stats', {
        from: query.from,
        to: query.to,
        category: query.category,
        page: query.page,
        pageSize: query.pageSize,
      });
      if (!payload || !Array.isArray(payload.rows)) {
        throw new MaterialStatsError('SERVER_ERROR', '服务端返回数据格式非法', payload);
      }
      return payload;
    },
  };
}

/* ------------------------------------------------------------------ */
/* service 层：业务编排 + 幂等（重复提交保护）                          */
/* ------------------------------------------------------------------ */

export interface MaterialStatsService {
  load(input: unknown): Promise<MaterialStatsResult>;
}

export function createMaterialStatsService(repo: MaterialStatsRepo): MaterialStatsService {
  const inflight = new Map<string, Promise<MaterialStatsResult>>();

  return {
    async load(input: unknown): Promise<MaterialStatsResult> {
      const query = validateQuery(input);
      const key = JSON.stringify(query);

      const existing = inflight.get(key);
      if (existing) {
        // 幂等：相同查询在途时复用同一 Promise，避免重复请求
        return existing;
      }

      const task = (async () => {
        try {
          return await repo.fetchStats(query);
        } catch (err) {
          if (err instanceof MaterialStatsError) {
            throw err;
          }
          throw new MaterialStatsError(
            'NETWORK_ERROR',
            err instanceof Error ? err.message : '请求材质统计失败',
            err,
          );
        } finally {
          inflight.delete(key);
        }
      })();

      inflight.set(key, task);
      return task;
    },
  };
}

/* ------------------------------------------------------------------ */
/* 默认 HTTP 客户端（基于 fetch，接真 API）                             */
/* ------------------------------------------------------------------ */

export function createFetchHttpClient(baseUrl = ''): HttpClient {
  return {
    async get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
      const url = new URL(path, baseUrl || 'http://localhost');
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          if (v !== undefined) {
            url.searchParams.set(k, String(v));
          }
        }
      }
      const target = baseUrl ? url.toString() : `${url.pathname}${url.search}`;
      const res = await fetch(target, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new MaterialStatsError(
          'SERVER_ERROR',
          `HTTP ${res.status} ${res.statusText}`,
        );
      }
      return (await res.json()) as T;
    },
  };
}

/* ------------------------------------------------------------------ */
/* React 页面                                                            */
/* ------------------------------------------------------------------ */

export interface MaterialStatsPageProps {
  /** 注入的 HTTP 客户端；默认使用 fetch 客户端接真 API */
  http?: HttpClient;
  /** 初始查询条件 */
  initialQuery?: Partial<MaterialStatsQuery>;
}

function todayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function monthAgoString(): string {
  const now = new Date();
  now.setMonth(now.getMonth() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const MaterialStatsPage: React.FC<MaterialStatsPageProps> = ({
  http,
  initialQuery,
}) => {
  const client = useMemo<HttpClient>(() => http ?? createFetchHttpClient(), [http]);
  const service = useMemo<MaterialStatsService>(
    () => createMaterialStatsService(createMaterialStatsRepo(client)),
    [client],
  );

  const [from, setFrom] = useState<string>(initialQuery?.from ?? monthAgoString());
  const [to, setTo] = useState<string>(initialQuery?.to ?? todayString());
  const [category, setCategory] = useState<string>(initialQuery?.category ?? '');
  const [page, setPage] = useState<number>(initialQuery?.page ?? 1);
  const [pageSize] = useState<number>(initialQuery?.pageSize ?? 20);

  const [result, setResult] = useState<MaterialStatsResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setError(null);
      try {
        const data = await service.load({
          from,
          to,
          category: category.trim() === '' ? undefined : category.trim(),
          page: targetPage,
          pageSize,
        });
        setResult(data);
        setPage(data.page);
      } catch (err) {
        if (err instanceof MaterialStatsError) {
          setError(`[${err.code}] ${err.message}`);
        } else {
          setError(err instanceof Error ? err.message : '未知错误');
        }
      } finally {
        setLoading(false);
      }
    },
    [service, from, to, category, pageSize],
  );

  useEffect(() => {
    void load(1);
    // 仅在挂载时加载首屏
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalPages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;

  return (
    <div className="material-stats-page" data-testid="material-stats-page">
      <header className="material-stats-header">
        <h1>材质统计</h1>
        <p className="material-stats-subtitle">TNET · 按材质汇总重量与数量</p>
      </header>

      <form
        className="material-stats-filters"
        onSubmit={(e) => {
          e.preventDefault();
          void load(1);
        }}
      >
        <label>
          起始日期
          <input
            type="date"
            value={from}
            data-testid="filter-from"
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          结束日期
          <input
            type="date"
            value={to}
            data-testid="filter-to"
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <label>
          材质分类
          <input
            type="text"
            value={category}
            placeholder="全部"
            data-testid="filter-category"
            onChange={(e) => setCategory(e.target.value)}
          />
        </label>
        <button type="submit" data-testid="btn-query" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error !== null && (
        <div className="material-stats-error" role="alert" data-testid="error-banner">
          {error}
        </div>
      )}

      <section className="material-stats-summary" data-testid="summary">
        <span>总条数：{result ? result.total : 0}</span>
        <span>总重量：{result ? result.totalWeightKg.toFixed(2) : '0.00'} kg</span>
      </section>

      <table className="material-stats-table" data-testid="stats-table">
        <thead>
          <tr>
            <th>材质编号</th>
            <th>材质名称</th>
            <th>分类</th>
            <th>总重量(kg)</th>
            <th>总数量</th>
            <th>订单数</th>
          </tr>
        </thead>
        <tbody>
          {result && result.rows.length > 0 ? (
            result.rows.map((row) => (
              <tr key={row.materialId} data-testid={`row-${row.materialId}`}>
                <td>{row.materialId}</td>
                <td>{row.materialName}</td>
                <td>{row.category}</td>
                <td>{row.totalWeightKg.toFixed(2)}</td>
                <td>{row.totalQuantity}</td>
                <td>{row.orderCount}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} className="material-stats-empty">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="material-stats-pager">
        <button
          type="button"
          data-testid="btn-prev"
          disabled={loading || page <= 1}
          onClick={() => void load(page - 1)}
        >
          上一页
        </button>
        <span data-testid="page-indicator">
          第 {page} / {totalPages} 页
        </span>
        <button
          type="button"
          data-testid="btn-next"
          disabled={loading || page >= totalPages}
          onClick={() => void load(page + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
};

export default MaterialStatsPage;
