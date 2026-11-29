import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.priceRiskPlan —— 价格敞口与资金计划页面
 *
 * 分层说明（同文件内实现）：
 *  - handler: 入参校验 + 编排（validateQuery / validatePlanInput）
 *  - service: 业务计算（computeExposure / buildFundingPlan）
 *  - repo:    数据访问（PriceRiskPlanRepo，走类型化 HTTP 客户端接真 API）
 */

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------
export const ErrorCode = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  INVALID_INPUT: 'E_INVALID_INPUT',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];

export class PriceRiskPlanError extends Error {
  readonly code: ErrorCodeValue;
  constructor(code: ErrorCodeValue, message: string) {
    super(message);
    this.name = 'PriceRiskPlanError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------
export interface PriceExposureRow {
  id: string;
  commodity: string;
  unit: string;
  quantity: number;
  avgPrice: number;
  marketPrice: number;
  exposure: number;
}

export interface FundingPlanRow {
  id: string;
  commodity: string;
  plannedAmount: number;
  plannedDate: string;
  status: 'draft' | 'confirmed';
}

export interface PriceRiskPlanQuery {
  portfolioId: string;
  asOfDate: string;
}

export interface PriceRiskPlanData {
  exposures: PriceExposureRow[];
  plans: FundingPlanRow[];
}

export interface FundingPlanInput {
  portfolioId: string;
  commodity: string;
  plannedAmount: number;
  plannedDate: string;
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端接口（由 T-D2-api-client 提供实现）
// ---------------------------------------------------------------------------
export interface HttpClient {
  get<T>(path: string, params?: Record<string, string>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// repo: 数据访问
// ---------------------------------------------------------------------------
export class PriceRiskPlanRepo {
  constructor(private readonly http: HttpClient) {}

  async fetchPlan(query: PriceRiskPlanQuery): Promise<PriceRiskPlanData> {
    try {
      return await this.http.get<PriceRiskPlanData>('/api/tnet/page/priceRiskPlan', {
        portfolioId: query.portfolioId,
        asOfDate: query.asOfDate,
      });
    } catch (err) {
      throw toRepoError(err);
    }
  }

  async submitPlan(input: FundingPlanInput): Promise<FundingPlanRow> {
    try {
      return await this.http.post<FundingPlanRow>('/api/tnet/page/priceRiskPlan/plan', input);
    } catch (err) {
      throw toRepoError(err);
    }
  }
}

function toRepoError(err: unknown): PriceRiskPlanError {
  if (err instanceof PriceRiskPlanError) return err;
  const message = err instanceof Error ? err.message : String(err);
  return new PriceRiskPlanError(ErrorCode.NETWORK, `请求失败: ${message}`);
}

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateQuery(query: PriceRiskPlanQuery): void {
  if (!query || typeof query !== 'object') {
    throw new PriceRiskPlanError(ErrorCode.INVALID_QUERY, '查询参数缺失');
  }
  if (!query.portfolioId || query.portfolioId.trim().length === 0) {
    throw new PriceRiskPlanError(ErrorCode.INVALID_QUERY, 'portfolioId 不能为空');
  }
  if (!DATE_RE.test(query.asOfDate)) {
    throw new PriceRiskPlanError(ErrorCode.INVALID_QUERY, 'asOfDate 必须为 YYYY-MM-DD');
  }
}

export function validatePlanInput(input: FundingPlanInput): void {
  if (!input || typeof input !== 'object') {
    throw new PriceRiskPlanError(ErrorCode.INVALID_INPUT, '资金计划入参缺失');
  }
  if (!input.portfolioId || input.portfolioId.trim().length === 0) {
    throw new PriceRiskPlanError(ErrorCode.INVALID_INPUT, 'portfolioId 不能为空');
  }
  if (!input.commodity || input.commodity.trim().length === 0) {
    throw new PriceRiskPlanError(ErrorCode.INVALID_INPUT, 'commodity 不能为空');
  }
  if (!Number.isFinite(input.plannedAmount) || input.plannedAmount <= 0) {
    throw new PriceRiskPlanError(ErrorCode.INVALID_INPUT, 'plannedAmount 必须为正数');
  }
  if (!DATE_RE.test(input.plannedDate)) {
    throw new PriceRiskPlanError(ErrorCode.INVALID_INPUT, 'plannedDate 必须为 YYYY-MM-DD');
  }
}

// ---------------------------------------------------------------------------
// service: 业务计算
// ---------------------------------------------------------------------------
export function computeExposure(row: Omit<PriceExposureRow, 'exposure'>): number {
  return round2((row.marketPrice - row.avgPrice) * row.quantity);
}

export function buildFundingPlan(
  exposures: PriceExposureRow[],
  plans: FundingPlanRow[],
): { totalExposure: number; totalPlanned: number; coverageRatio: number } {
  const totalExposure = round2(exposures.reduce((s, r) => s + r.exposure, 0));
  const totalPlanned = round2(plans.reduce((s, r) => s + r.plannedAmount, 0));
  const coverageRatio = totalExposure === 0 ? 0 : round2(totalPlanned / Math.abs(totalExposure));
  return { totalExposure, totalPlanned, coverageRatio };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// ---------------------------------------------------------------------------
// 幂等提交守卫
// ---------------------------------------------------------------------------
export class SubmitGuard {
  private readonly inflight = new Set<string>();

  keyOf(input: FundingPlanInput): string {
    return `${input.portfolioId}|${input.commodity}|${input.plannedDate}|${input.plannedAmount}`;
  }

  async run<T>(input: FundingPlanInput, fn: () => Promise<T>): Promise<T> {
    const key = this.keyOf(input);
    if (this.inflight.has(key)) {
      throw new PriceRiskPlanError(ErrorCode.DUPLICATE_SUBMIT, '重复提交，请稍候');
    }
    this.inflight.add(key);
    try {
      return await fn();
    } finally {
      this.inflight.delete(key);
    }
  }
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------
export interface PriceRiskPlanPageProps {
  http: HttpClient;
  portfolioId: string;
  asOfDate: string;
}

export function PriceRiskPlanPage(props: PriceRiskPlanPageProps): JSX.Element {
  const { http, portfolioId, asOfDate } = props;
  const repo = useMemo(() => new PriceRiskPlanRepo(http), [http]);
  const guard = useMemo(() => new SubmitGuard(), []);

  const [data, setData] = useState<PriceRiskPlanData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query: PriceRiskPlanQuery = { portfolioId, asOfDate };
      validateQuery(query);
      const result = await repo.fetchPlan(query);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [repo, portfolioId, asOfDate]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(
    () => (data ? buildFundingPlan(data.exposures, data.plans) : null),
    [data],
  );

  const handleSubmit = useCallback(
    async (input: FundingPlanInput) => {
      try {
        validatePlanInput(input);
        await guard.run(input, () => repo.submitPlan(input));
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    [guard, repo, load],
  );

  return (
    <div className="price-risk-plan-page" data-testid="price-risk-plan-page">
      <header className="page-header">
        <h1>价格敞口与资金计划</h1>
        <span className="page-meta">
          {portfolioId} / {asOfDate}
        </span>
      </header>

      {loading && <div className="page-loading">加载中…</div>}
      {error && (
        <div className="page-error" role="alert">
          {error}
        </div>
      )}

      {summary && (
        <section className="summary" data-testid="summary">
          <div>总敞口：{summary.totalExposure}</div>
          <div>计划资金：{summary.totalPlanned}</div>
          <div>覆盖率：{(summary.coverageRatio * 100).toFixed(2)}%</div>
        </section>
      )}

      <section className="exposures">
        <h2>价格敞口</h2>
        <table>
          <thead>
            <tr>
              <th>品种</th>
              <th>数量</th>
              <th>均价</th>
              <th>市价</th>
              <th>敞口</th>
            </tr>
          </thead>
          <tbody>
            {(data?.exposures ?? []).map((row) => (
              <tr key={row.id}>
                <td>{row.commodity}</td>
                <td>{row.quantity}</td>
                <td>{row.avgPrice}</td>
                <td>{row.marketPrice}</td>
                <td>{row.exposure}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="plans">
        <h2>资金计划</h2>
        <table>
          <thead>
            <tr>
              <th>品种</th>
              <th>计划金额</th>
              <th>计划日期</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {(data?.plans ?? []).map((row) => (
              <tr key={row.id}>
                <td>{row.commodity}</td>
                <td>{row.plannedAmount}</td>
                <td>{row.plannedDate}</td>
                <td>{row.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          type="button"
          onClick={() =>
            void handleSubmit({
              portfolioId,
              commodity: 'DEFAULT',
              plannedAmount: 1000,
              plannedDate: asOfDate,
            })
          }
        >
          新增资金计划
        </button>
      </section>
    </div>
  );
}

export default PriceRiskPlanPage;
