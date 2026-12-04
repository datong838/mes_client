import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.planningComparison
 * 生产排程方案比较页面。
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 上游排程变更接口：T-schedule.change（cloud/server/src/schedule/change/schedule.change.handler.ts）。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface SchedulePlan {
  id: string;
  name: string;
  version: string;
  createdAt: string;
  status: 'draft' | 'published' | 'archived';
  metrics: ScheduleMetrics;
}

export interface ScheduleMetrics {
  makespanMinutes: number;
  totalSetupMinutes: number;
  totalLateMinutes: number;
  utilizationPercent: number;
  orderCount: number;
}

export interface PlanningComparisonResponse {
  plans: SchedulePlan[];
  generatedAt: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 实现）。 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<ApiResult<T>>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const PlanningComparisonErrorCode = {
  INVALID_PLAN_IDS: 'PLANNING_COMPARISON_INVALID_PLAN_IDS',
  EMPTY_SELECTION: 'PLANNING_COMPARISON_EMPTY_SELECTION',
  FETCH_FAILED: 'PLANNING_COMPARISON_FETCH_FAILED',
  DUPLICATE_PLAN: 'PLANNING_COMPARISON_DUPLICATE_PLAN',
} as const;

export type PlanningComparisonErrorCode =
  (typeof PlanningComparisonErrorCode)[keyof typeof PlanningComparisonErrorCode];

export class PlanningComparisonError extends Error {
  public readonly code: PlanningComparisonErrorCode;

  constructor(code: PlanningComparisonErrorCode, message: string) {
    super(message);
    this.name = 'PlanningComparisonError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层）
// ---------------------------------------------------------------------------

export interface ComparisonQueryInput {
  planIds: string[];
}

export function validateComparisonInput(input: ComparisonQueryInput): ComparisonQueryInput {
  if (!input || !Array.isArray(input.planIds)) {
    throw new PlanningComparisonError(
      PlanningComparisonErrorCode.INVALID_PLAN_IDS,
      'planIds 必须是字符串数组',
    );
  }
  if (input.planIds.length === 0) {
    throw new PlanningComparisonError(
      PlanningComparisonErrorCode.EMPTY_SELECTION,
      '至少选择一个排程方案进行比较',
    );
  }
  const seen = new Set<string>();
  for (const id of input.planIds) {
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new PlanningComparisonError(
        PlanningComparisonErrorCode.INVALID_PLAN_IDS,
        'planIds 中存在非法方案 ID',
      );
    }
    if (seen.has(id)) {
      throw new PlanningComparisonError(
        PlanningComparisonErrorCode.DUPLICATE_PLAN,
        `方案 ID 重复: ${id}`,
      );
    }
    seen.add(id);
  }
  return { planIds: [...seen] };
}

// ---------------------------------------------------------------------------
// 数据访问（repo 层）
// ---------------------------------------------------------------------------

export const PLANNING_COMPARISON_ENDPOINT = '/api/tnet/planning/comparison';

export async function fetchPlanningComparison(
  client: HttpClient,
  input: ComparisonQueryInput,
): Promise<PlanningComparisonResponse> {
  const validated = validateComparisonInput(input);
  const result = await client.get<PlanningComparisonResponse>(PLANNING_COMPARISON_ENDPOINT, {
    planIds: validated.planIds.join(','),
  });
  if (!result.ok) {
    throw new PlanningComparisonError(
      PlanningComparisonErrorCode.FETCH_FAILED,
      result.error.message || '获取排程方案比较数据失败',
    );
  }
  return result.data;
}

// ---------------------------------------------------------------------------
// 指标比较工具
// ---------------------------------------------------------------------------

export interface MetricRow {
  key: keyof ScheduleMetrics;
  label: string;
  lowerIsBetter: boolean;
  format: (value: number) => string;
}

export const METRIC_ROWS: MetricRow[] = [
  {
    key: 'makespanMinutes',
    label: '总工期(分钟)',
    lowerIsBetter: true,
    format: (v) => `${v}`,
  },
  {
    key: 'totalSetupMinutes',
    label: '换型总时长(分钟)',
    lowerIsBetter: true,
    format: (v) => `${v}`,
  },
  {
    key: 'totalLateMinutes',
    label: '延期总时长(分钟)',
    lowerIsBetter: true,
    format: (v) => `${v}`,
  },
  {
    key: 'utilizationPercent',
    label: '设备利用率(%)',
    lowerIsBetter: false,
    format: (v) => `${v.toFixed(1)}%`,
  },
  {
    key: 'orderCount',
    label: '订单数',
    lowerIsBetter: false,
    format: (v) => `${v}`,
  },
];

export function findBestPlanId(plans: SchedulePlan[], row: MetricRow): string | null {
  if (plans.length === 0) return null;
  let best = plans[0];
  for (const plan of plans) {
    const current = plan.metrics[row.key];
    const bestValue = best.metrics[row.key];
    if (row.lowerIsBetter ? current < bestValue : current > bestValue) {
      best = plan;
    }
  }
  return best.id;
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface PlanningComparisonPageProps {
  client: HttpClient;
  initialPlanIds?: string[];
}

type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: PlanningComparisonResponse }
  | { status: 'error'; error: ApiError };

export function PlanningComparisonPage(props: PlanningComparisonPageProps): JSX.Element {
  const { client, initialPlanIds } = props;
  const [planIds, setPlanIds] = useState<string[]>(initialPlanIds ?? []);
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  const load = useCallback(
    async (ids: string[]) => {
      setState({ status: 'loading' });
      try {
        const data = await fetchPlanningComparison(client, { planIds: ids });
        setState({ status: 'success', data });
      } catch (err) {
        const error: ApiError =
          err instanceof PlanningComparisonError
            ? { code: err.code, message: err.message }
            : { code: PlanningComparisonErrorCode.FETCH_FAILED, message: '未知错误' };
        setState({ status: 'error', error });
      }
    },
    [client],
  );

  useEffect(() => {
    if (planIds.length > 0) {
      void load(planIds);
    }
  }, [load, planIds]);

  const plans = state.status === 'success' ? state.data.plans : [];

  const bestByMetric = useMemo(() => {
    const map = new Map<keyof ScheduleMetrics, string | null>();
    for (const row of METRIC_ROWS) {
      map.set(row.key, findBestPlanId(plans, row));
    }
    return map;
  }, [plans]);

  const handleTogglePlan = useCallback((id: string) => {
    setPlanIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  }, []);

  return (
    <div data-testid="planning-comparison-page">
      <ProtoPage
        eyebrow="PROD-02 / 生产排程方案比较"
        title="生产排程方案比较"
        hint={
          <>
            对比多个排程方案的关键指标，辅助生产计划决策。
            方案比较的价值在「差多少」——哪个方案多占几小时、少换几次模，比看绝对值有用。
          </>
        }
        tabs={[
          { label: '方案比较（本步骤）', path: '/page/planning-comparison', current: true },
          { label: '排程候选方案', path: '/page/schedule-review' },
          { label: '设备日程与负荷', path: '/page/resource-load' },
          { label: '生产日历', path: '/planning/calendar' },
        ]}
        stepLabel={{ title: '计划链', note: '排程 → 方案比较 → 冻结 → 发布 → 执行' }}
        steps={[
          { title: '生成方案', owner: '计划', state: 'done' },
          { title: '方案比较', owner: '计划', state: 'current' },
          { title: '冻结方案', owner: '计划' },
          { title: '独立批准', owner: '主管' },
          { title: '发布执行', owner: '车间' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '方案', value: `${plans.length} 个` },
              { label: '比较指标', value: `${METRIC_ROWS.length} 项` },
            ]}
          />
        }
      >
      {state.status === 'loading' && (
        <div className="planning-comparison-page__loading" data-testid="loading">
          正在加载比较数据…
        </div>
      )}

      {state.status === 'error' && (
        <div className="notice" role="alert" data-testid="error">
          <span>
            [{state.error.code}] {state.error.message}
          </span>
        </div>
      )}

      {state.status === 'success' && plans.length === 0 && (
        <ProtoSection title="方案比较" meta="0 个方案" bleed={false} lead="选择方案后在同一张表里并排比较各指标，最优值标 ★。">
          <div className="planning-comparison-page__empty" data-testid="empty">
            暂无可比较的排程方案。老库没有独立的「排程方案」表，方案来自排程试算结果；当前没有可选方案，就不摆一张空指标表充数。
          </div>
        </ProtoSection>
      )}

      {plans.length > 0 && (
        <ProtoSection
          title="方案比较"
          meta={`${plans.length} 个方案`}
          lead="横向比指标、纵向比方案，最优值标 ★。冻结与批准是两步——冻住了不等于批准了。"
        >
        <div className="table-scroll">
        <table className="planning-comparison-page__table" data-testid="comparison-table">
          <thead>
            <tr>
              <th>指标</th>
              {plans.map((plan) => (
                <th key={plan.id} data-testid={`plan-header-${plan.id}`}>
                  <button
                    type="button"
                    className="planning-comparison-page__plan-toggle"
                    onClick={() => handleTogglePlan(plan.id)}
                  >
                    {plan.name} (v{plan.version})
                  </button>
                  <span className="planning-comparison-page__plan-status">{statusLabel(plan.status)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {METRIC_ROWS.map((row) => (
              <tr key={row.key} data-testid={`metric-row-${row.key}`}>
                <th scope="row">{row.label}</th>
                {plans.map((plan) => {
                  const isBest = bestByMetric.get(row.key) === plan.id;
                  return (
                    <td
                      key={plan.id}
                      className={isBest ? 'planning-comparison-page__best' : undefined}
                      data-testid={`cell-${row.key}-${plan.id}`}
                    >
                      {row.format(plan.metrics[row.key])}
                      {isBest ? ' ★' : ''}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        </ProtoSection>
      )}

      <ProtoSection title="这页的口径" bleed={false} meta="2 条">
        <p>
          <strong>比较看差异，不看绝对值。</strong> 方案 A 比 B 多 8 小时、少一次换模——这种对比才是排程最值钱的地方。只看单个方案的总工时，看不出该选哪个。
        </p>
        <p>
          <strong>冻结 ≠ 批准。</strong> 冻结只是「这个方案可以拿去批」，把资源时段占住；独立批准是另一道。三步混在一起，就会「计划改了但没人知道」。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default PlanningComparisonPage;
