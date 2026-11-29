import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.aluminiumExposure (TNET / page)
 * 查看采购需求与覆盖 —— 铝暴露（aluminium exposure）页面。
 *
 * 分层说明（单文件内实现，但职责清晰）：
 *  - handler: 入参校验 + 编排（loadExposure 校验 query 参数，错误码）
 *  - service: 业务聚合（计算覆盖率、缺口）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface ExposureQuery {
  /** 采购周期，格式 YYYY-MM，例如 2024-06 */
  period: string;
  /** 可选：物料编码过滤 */
  materialCode?: string;
}

export interface PurchaseDemandItem {
  materialCode: string;
  materialName: string;
  /** 需求量（吨） */
  demandQty: number;
  /** 已覆盖量（吨） */
  coveredQty: number;
  /** 单位 */
  unit: string;
}

export interface ExposureResponse {
  period: string;
  items: PurchaseDemandItem[];
}

export interface ExposureRow extends PurchaseDemandItem {
  /** 缺口量（吨） */
  gapQty: number;
  /** 覆盖率 0..1 */
  coverageRate: number;
}

export interface ExposureSummary {
  totalDemand: number;
  totalCovered: number;
  totalGap: number;
  coverageRate: number;
  rows: ExposureRow[];
}

/** 统一错误码 */
export type ExposureErrorCode =
  | 'INVALID_PERIOD'
  | 'INVALID_MATERIAL_CODE'
  | 'NETWORK_ERROR'
  | 'BAD_RESPONSE';

export class ExposureError extends Error {
  public readonly code: ExposureErrorCode;
  constructor(code: ExposureErrorCode, message: string) {
    super(message);
    this.name = 'ExposureError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（接真 API，不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, params?: Record<string, string>): Promise<T>;
}

/**
 * 默认客户端：基于 fetch 的真实 HTTP 客户端。
 * 上游 T-D2-api-client 提供类型化客户端；此处提供可注入的默认实现，
 * 保证页面在真实环境下可直接访问后端 API。
 */
export function createFetchHttpClient(baseUrl: string): HttpClient {
  return {
    async get<T>(path: string, params?: Record<string, string>): Promise<T> {
      const url = new URL(path, baseUrl);
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          url.searchParams.set(k, v);
        }
      }
      let res: Response;
      try {
        res = await fetch(url.toString(), {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch (err) {
        throw new ExposureError(
          'NETWORK_ERROR',
          `请求失败: ${(err as Error).message}`,
        );
      }
      if (!res.ok) {
        throw new ExposureError(
          'NETWORK_ERROR',
          `HTTP ${res.status}: ${res.statusText}`,
        );
      }
      try {
        return (await res.json()) as T;
      } catch (err) {
        throw new ExposureError(
          'BAD_RESPONSE',
          `响应解析失败: ${(err as Error).message}`,
        );
      }
    },
  };
}

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const MATERIAL_CODE_RE = /^[A-Za-z0-9_-]{1,64}$/;

export function validateQuery(query: ExposureQuery): void {
  if (!query || typeof query.period !== 'string' || !PERIOD_RE.test(query.period)) {
    throw new ExposureError(
      'INVALID_PERIOD',
      'period 必须为 YYYY-MM 格式',
    );
  }
  if (query.materialCode !== undefined) {
    if (
      typeof query.materialCode !== 'string' ||
      !MATERIAL_CODE_RE.test(query.materialCode)
    ) {
      throw new ExposureError(
        'INVALID_MATERIAL_CODE',
        'materialCode 非法',
      );
    }
  }
}

// ---------------------------------------------------------------------------
// repo: 数据访问
// ---------------------------------------------------------------------------

export interface ExposureRepo {
  fetchExposure(query: ExposureQuery): Promise<ExposureResponse>;
}

export function createExposureRepo(http: HttpClient): ExposureRepo {
  return {
    async fetchExposure(query: ExposureQuery): Promise<ExposureResponse> {
      const params: Record<string, string> = { period: query.period };
      if (query.materialCode) {
        params.materialCode = query.materialCode;
      }
      const data = await http.get<ExposureResponse>(
        '/api/tnet/aluminium-exposure',
        params,
      );
      if (!data || !Array.isArray(data.items)) {
        throw new ExposureError('BAD_RESPONSE', '响应缺少 items 字段');
      }
      return data;
    },
  };
}

// ---------------------------------------------------------------------------
// service: 业务聚合
// ---------------------------------------------------------------------------

export function computeSummary(resp: ExposureResponse): ExposureSummary {
  const rows: ExposureRow[] = resp.items.map((it) => {
    const demand = Number.isFinite(it.demandQty) ? it.demandQty : 0;
    const covered = Number.isFinite(it.coveredQty) ? it.coveredQty : 0;
    const gapQty = Math.max(0, demand - covered);
    const coverageRate = demand > 0 ? Math.min(1, covered / demand) : 0;
    return { ...it, gapQty, coverageRate };
  });
  const totalDemand = rows.reduce((s, r) => s + r.demandQty, 0);
  const totalCovered = rows.reduce((s, r) => s + r.coveredQty, 0);
  const totalGap = rows.reduce((s, r) => s + r.gapQty, 0);
  const coverageRate = totalDemand > 0 ? Math.min(1, totalCovered / totalDemand) : 0;
  return { totalDemand, totalCovered, totalGap, coverageRate, rows };
}

// ---------------------------------------------------------------------------
// handler: 编排
// ---------------------------------------------------------------------------

export interface LoadExposureDeps {
  repo: ExposureRepo;
}

export async function loadExposure(
  deps: LoadExposureDeps,
  query: ExposureQuery,
): Promise<ExposureSummary> {
  validateQuery(query);
  const resp = await deps.repo.fetchExposure(query);
  return computeSummary(resp);
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface AluminiumExposurePageProps {
  /** 注入的 HTTP 客户端；默认使用真实 fetch 客户端 */
  http?: HttpClient;
  /** 后端 base url */
  baseUrl?: string;
  /** 初始周期 */
  initialPeriod?: string;
}

function currentPeriod(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${d.getFullYear()}-${m}`;
}

function pct(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

export const AluminiumExposurePage: React.FC<AluminiumExposurePageProps> = ({
  http,
  baseUrl = '',
  initialPeriod,
}) => {
  const [period, setPeriod] = useState<string>(initialPeriod ?? currentPeriod());
  const [materialCode, setMaterialCode] = useState<string>('');
  const [summary, setSummary] = useState<ExposureSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const client = useMemo<HttpClient>(() => {
    return http ?? createFetchHttpClient(baseUrl || 'http://localhost:3000');
  }, [http, baseUrl]);

  const repo = useMemo<ExposureRepo>(() => createExposureRepo(client), [client]);

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query: ExposureQuery = { period };
      if (materialCode.trim()) {
        query.materialCode = materialCode.trim();
      }
      const result = await loadExposure({ repo }, query);
      setSummary(result);
    } catch (err) {
      if (err instanceof ExposureError) {
        setError(`[${err.code}] ${err.message}`);
      } else {
        setError((err as Error).message);
      }
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [repo, period, materialCode]);

  useEffect(() => {
    void run();
    // 仅在挂载时自动加载一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="page-aluminium-exposure" data-testid="page-aluminium-exposure">
      <header className="page-header">
        <h1>铝暴露 · 采购需求与覆盖</h1>
      </header>

      <section className="filters" aria-label="查询条件">
        <label>
          周期
          <input
            type="month"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            data-testid="input-period"
          />
        </label>
        <label>
          物料编码
          <input
            type="text"
            value={materialCode}
            placeholder="可选"
            onChange={(e) => setMaterialCode(e.target.value)}
            data-testid="input-material-code"
          />
        </label>
        <button type="button" onClick={() => void run()} disabled={loading} data-testid="btn-query">
          {loading ? '查询中…' : '查询'}
        </button>
      </section>

      {error && (
        <div className="error" role="alert" data-testid="error">
          {error}
        </div>
      )}

      {summary && (
        <>
          <section className="summary" aria-label="覆盖概览">
            <div className="metric">
              <span className="label">总需求</span>
              <span className="value" data-testid="total-demand">
                {summary.totalDemand.toFixed(2)}
              </span>
            </div>
            <div className="metric">
              <span className="label">已覆盖</span>
              <span className="value" data-testid="total-covered">
                {summary.totalCovered.toFixed(2)}
              </span>
            </div>
            <div className="metric">
              <span className="label">缺口</span>
              <span className="value" data-testid="total-gap">
                {summary.totalGap.toFixed(2)}
              </span>
            </div>
            <div className="metric">
              <span className="label">覆盖率</span>
              <span className="value" data-testid="coverage-rate">
                {pct(summary.coverageRate)}
              </span>
            </div>
          </section>

          <table className="exposure-table" data-testid="exposure-table">
            <thead>
              <tr>
                <th>物料编码</th>
                <th>物料名称</th>
                <th>需求</th>
                <th>已覆盖</th>
                <th>缺口</th>
                <th>覆盖率</th>
              </tr>
            </thead>
            <tbody>
              {summary.rows.map((row) => (
                <tr key={row.materialCode}>
                  <td>{row.materialCode}</td>
                  <td>{row.materialName}</td>
                  <td>
                    {row.demandQty.toFixed(2)} {row.unit}
                  </td>
                  <td>
                    {row.coveredQty.toFixed(2)} {row.unit}
                  </td>
                  <td>
                    {row.gapQty.toFixed(2)} {row.unit}
                  </td>
                  <td>{pct(row.coverageRate)}</td>
                </tr>
              ))}
              {summary.rows.length === 0 && (
                <tr>
                  <td colSpan={6} data-testid="empty">
                    暂无数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
};

export default AluminiumExposurePage;
