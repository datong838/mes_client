import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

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
  /** 后端给的口径说明（如「老库无持仓量，quantity 恒 0」），原样展示 */
  note?: string;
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

  /**
   * 2026-12-05：真实后端是两个接口、且都是扁平 `{items, total, note}`：
   *  - `GET page/priceRiskPlan`      → 价格敞口（每行含 exposure/priceChange，quantity 恒 0）
   *  - `GET page/priceRiskPlan/plan` → 资金计划（items，status 实测 `planned`）
   * 页面原来期望 `{exposures, plans}`，两个接口都不长这样 → 整页空表 + 汇总恒 0。
   * 这里拉两次并归一；`note` 原样带回展示，前端不自己编口径。
   */
  async fetchPlan(query: PriceRiskPlanQuery): Promise<PriceRiskPlanData> {
    try {
      const [exposureRaw, planRaw] = await Promise.all([
        this.http.get<unknown>('/api/tnet/page/priceRiskPlan', {
          portfolioId: query.portfolioId,
          asOfDate: query.asOfDate,
        }),
        this.http.get<unknown>('/api/tnet/page/priceRiskPlan/plan'),
      ]);
      return normalizePlanData(exposureRaw, planRaw);
    } catch (err) {
      throw toRepoError(err);
    }
  }

  /**
   * 2026-12-05：`page/priceRiskPlan/plan` 后端**只有 GET**（POST 实测 405），
   * 页面原来的「新增资金计划」按钮点下去必失败，而且它写死 `commodity:'DEFAULT'`
   * `plannedAmount:1000`——等于往前端编数据。已改为不可用，见 PRICE_PLAN_WRITE_AVAILABLE。
   */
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

/** 后端资金计划只提供 GET（POST 405），写入入口置灰 */
export const PRICE_PLAN_WRITE_AVAILABLE = false;

/** 资金计划状态：后端实测 `planned`，页面旧枚举只有 draft/confirmed */
const PLAN_STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  planned: '已计划',
  confirmed: '已确认',
};

function planStatusText(status: unknown): string {
  const key = String(status ?? '');
  return PLAN_STATUS_LABEL[key] ?? (key || '来源缺失');
}

function numOf(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** 把两个接口的 `{items}` 归一成页面模型 */
export function normalizePlanData(exposureRaw: unknown, planRaw: unknown): PriceRiskPlanData {
  const eo = (exposureRaw ?? {}) as Record<string, unknown>;
  const po = (planRaw ?? {}) as Record<string, unknown>;
  const exposureItems = Array.isArray(eo.items) ? (eo.items as Record<string, unknown>[]) : [];
  const planItems = Array.isArray(po.items) ? (po.items as Record<string, unknown>[]) : [];

  const exposures: PriceExposureRow[] = exposureItems.map((r, i) => ({
    id: String(r.id ?? `exp-${i}`),
    commodity: String(r.commodity ?? ''),
    unit: String(r.unit ?? ''),
    quantity: numOf(r.quantity),
    avgPrice: numOf(r.avgPrice),
    marketPrice: numOf(r.marketPrice),
    // 后端直接给 exposure；缺字段时按 (市价-均价)*数量 兜底（数量恒 0 时结果为 0，如实）
    exposure:
      r.exposure !== undefined && r.exposure !== null
        ? numOf(r.exposure)
        : round2((numOf(r.marketPrice) - numOf(r.avgPrice)) * numOf(r.quantity)),
  }));

  const plans: FundingPlanRow[] = planItems.map((r, i) => ({
    id: String(r.id ?? `plan-${i}`),
    commodity: String(r.commodity ?? ''),
    plannedAmount: numOf(r.plannedAmount),
    plannedDate: String(r.plannedDate ?? ''),
    status: String(r.status ?? '') as FundingPlanRow['status'],
  }));

  return {
    exposures,
    plans,
    note: typeof eo.note === 'string' ? eo.note : '',
  };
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
      <ProtoPage
        eyebrow="FN-07 / 价格敞口与资金计划"
        title="价格敞口与资金计划"
        hint={
          <>
            敞口 = （市价 − 均价）× 数量。现有数据<strong>没有持仓量</strong>，所以数量恒 0、
            敞口只能看当日价差方向；资金计划是另一个人工录入的清单，用来和敞口比覆盖率。
          </>
        }
        tabs={[
          { label: '价格敞口（本步骤）', path: '/finance/price-risk', current: true },
          { label: '铝价暴露', path: '/finance/aluminium-exposure' },
          { label: '锁价平仓', path: '/finance/hedge-closing' },
          { label: '采购需求分配', path: '/page/purchase-demand-allocation' },
        ]}
        status={
          summary ? (
            <ProtoStatus
              items={[
                { label: '敞口行', value: `${data?.exposures.length ?? 0} 行` },
                { label: '总敞口', value: `${summary.totalExposure} 元/吨`, tone: 'amber' },
                { label: '计划资金', value: `${(summary.totalPlanned / 10000).toFixed(1)} 万元` },
                {
                  // 2026-12-05：敞口是「元/吨 价差 × 数量(恒 0)」，计划资金是「元」——不同口径，
                  // 直接相除会得到 22935444% 这种荒谬数字。无持仓量时如实标「不可比」。
                  label: '覆盖率',
                  value: (data?.exposures ?? []).some((r) => r.quantity > 0)
                    ? `${(summary.coverageRatio * 100).toFixed(2)}%`
                    : '不可比（无持仓量）',
                },
              ]}
            />
          ) : null
        }
      >
      <ProtoSection
        title="价格敞口"
        meta={`${data?.exposures.length ?? 0} 行`}
        lead="每行是一个交易日的品种价差。数量恒 0 是现有数据事实，不是没查到——所以「敞口」在这里表达方向，不表达金额规模；也因此覆盖率不可比，页面上如实标注。"
      >
      {loading && <div className="page-loading">加载中…</div>}
      {error && (
        <div className="notice" role="alert">
          <span>{error}</span>
        </div>
      )}

      {data?.note ? (
        <div className="notice" data-testid="api-note">
          <span>{data.note}</span>
        </div>
      ) : null}

      <div className="table-scroll">
        <table className="data-table">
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
      </div>
      </ProtoSection>

      <ProtoSection
        title="资金计划"
        meta={`${data?.plans.length ?? 0} 条`}
        lead="计划金额是人工填的资金安排，不是系统算的；覆盖率 = 计划资金 ÷ |总敞口|，超过 100% 说明备的钱比敞口多。"
      >
      <div className="table-scroll">
        <table className="data-table">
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
                <td>{planStatusText(row.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
        <div className="notice" data-testid="price-plan-write-unavailable">
          <span>
            后端 `page/priceRiskPlan/plan` 只提供查询（POST 实测 405），本页只读。
            原先的「新增资金计划」按钮写死了 `commodity=DEFAULT / plannedAmount=1000`，
            点一次就会往前端编一条假计划——已移除，资金计划请在资金计划页录入。
          </span>
        </div>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default PriceRiskPlanPage;
