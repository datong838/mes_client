import React, { useCallback, useEffect, useMemo, useState } from 'react';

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
    <div className="planning-comparison-page" data-testid="planning-comparison-page">
      <header className="planning-comparison-page__header">
        <h1>生产排程方案比较</h1>
        <p className="planning-comparison-page__subtitle">
          对比多个排程方案的关键指标，辅助生产计划决策。
        </p>
      </header>

      {state.status === 'loading' && (
        <div className="planning-comparison-page__loading" data-testid="loading">
          正在加载比较数据…
        </div>
      )}

      {state.status === 'error' && (
        <div className="planning-comparison-page__error" role="alert" data-testid="error">
          [{state.error.code}] {state.error.message}
        </div>
      )}

      {state.status === 'success' && plans.length === 0 && (
        <div className="planning-comparison-page__empty" data-testid="empty">
          暂无可比较的排程方案。
        </div>
      )}

      {plans.length > 0 && (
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
                  <span className="planning-comparison-page__plan-status">{plan.status}</span>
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
      )}
    </div>
  );
}

export default PlanningComparisonPage;
