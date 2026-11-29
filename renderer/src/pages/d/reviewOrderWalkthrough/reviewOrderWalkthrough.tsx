import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.reviewOrderWalkthrough (TNET / page)
 *
 * 订单交付浏览路线页面：按订单交付流程展示一条可浏览的路线（步骤列表），
 * 支持选中步骤、查看步骤详情、标记已浏览，并通过类型化 HTTP 客户端接真 API。
 *
 * 分层（同文件内）：
 *  - handler: 入参校验 + 编排（loadWalkthrough / markStepVisited）
 *  - service: 业务规则（步骤排序、进度计算、幂等去重）
 *  - repo:    数据访问（fetch 真 API）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface WalkthroughStep {
  readonly id: string;
  readonly orderId: string;
  readonly seq: number;
  readonly title: string;
  readonly description: string;
  readonly status: 'pending' | 'active' | 'done';
  readonly visitedAt: string | null;
}

export interface WalkthroughRoute {
  readonly orderId: string;
  readonly orderNo: string;
  readonly customerName: string;
  readonly steps: readonly WalkthroughStep[];
}

export interface ApiErrorShape {
  readonly code: string;
  readonly message: string;
}

export type ApiResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: ApiErrorShape };

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface TypedHttpClient {
  get<T>(path: string): Promise<ApiResult<T>>;
  post<T>(path: string, body: unknown): Promise<ApiResult<T>>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_ORDER_ID: 'E_INVALID_ORDER_ID',
  INVALID_STEP_ID: 'E_INVALID_STEP_ID',
  NETWORK: 'E_NETWORK',
  BAD_RESPONSE: 'E_BAD_RESPONSE',
  NOT_FOUND: 'E_NOT_FOUND',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

const ORDER_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const STEP_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function validateOrderId(orderId: unknown): ApiResult<string> {
  if (typeof orderId !== 'string' || !ORDER_ID_PATTERN.test(orderId)) {
    return {
      ok: false,
      error: {
        code: ErrorCodes.INVALID_ORDER_ID,
        message: 'orderId 必须为 1-64 位字母、数字、下划线或连字符',
      },
    };
  }
  return { ok: true, data: orderId };
}

export function validateStepId(stepId: unknown): ApiResult<string> {
  if (typeof stepId !== 'string' || !STEP_ID_PATTERN.test(stepId)) {
    return {
      ok: false,
      error: {
        code: ErrorCodes.INVALID_STEP_ID,
        message: 'stepId 必须为 1-64 位字母、数字、下划线或连字符',
      },
    };
  }
  return { ok: true, data: stepId };
}

// ---------------------------------------------------------------------------
// repo: 数据访问（真 API）
// ---------------------------------------------------------------------------

export interface WalkthroughRepo {
  fetchRoute(orderId: string): Promise<ApiResult<WalkthroughRoute>>;
  markVisited(orderId: string, stepId: string): Promise<ApiResult<WalkthroughStep>>;
}

export function createWalkthroughRepo(http: TypedHttpClient): WalkthroughRepo {
  return {
    async fetchRoute(orderId: string): Promise<ApiResult<WalkthroughRoute>> {
      try {
        const res = await http.get<WalkthroughRoute>(
          `/api/tnet/orders/${encodeURIComponent(orderId)}/walkthrough`,
        );
        if (!res.ok) {
          return res;
        }
        const route = res.data;
        if (!route || !Array.isArray(route.steps)) {
          return {
            ok: false,
            error: { code: ErrorCodes.BAD_RESPONSE, message: '交付路线响应格式非法' },
          };
        }
        return { ok: true, data: route };
      } catch (err) {
        return {
          ok: false,
          error: {
            code: ErrorCodes.NETWORK,
            message: err instanceof Error ? err.message : '网络请求失败',
          },
        };
      }
    },

    async markVisited(orderId: string, stepId: string): Promise<ApiResult<WalkthroughStep>> {
      try {
        const res = await http.post<WalkthroughStep>(
          `/api/tnet/orders/${encodeURIComponent(orderId)}/walkthrough/steps/${encodeURIComponent(
            stepId,
          )}/visit`,
          {},
        );
        if (!res.ok) {
          return res;
        }
        if (!res.data || typeof res.data.id !== 'string') {
          return {
            ok: false,
            error: { code: ErrorCodes.BAD_RESPONSE, message: '步骤响应格式非法' },
          };
        }
        return { ok: true, data: res.data };
      } catch (err) {
        return {
          ok: false,
          error: {
            code: ErrorCodes.NETWORK,
            message: err instanceof Error ? err.message : '网络请求失败',
          },
        };
      }
    },
  };
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export function sortSteps(steps: readonly WalkthroughStep[]): WalkthroughStep[] {
  return [...steps].sort((a, b) => a.seq - b.seq);
}

export function computeProgress(steps: readonly WalkthroughStep[]): {
  total: number;
  visited: number;
  percent: number;
} {
  const total = steps.length;
  const visited = steps.filter((s) => s.status === 'done' || s.visitedAt !== null).length;
  const percent = total === 0 ? 0 : Math.round((visited / total) * 100);
  return { total, visited, percent };
}

/** 幂等合并：已存在的步骤以服务端返回为准，不重复追加。 */
export function mergeVisitedStep(
  steps: readonly WalkthroughStep[],
  updated: WalkthroughStep,
): WalkthroughStep[] {
  const exists = steps.some((s) => s.id === updated.id);
  if (!exists) {
    return sortSteps([...steps, updated]);
  }
  return sortSteps(steps.map((s) => (s.id === updated.id ? updated : s)));
}

// ---------------------------------------------------------------------------
// handler: 编排
// ---------------------------------------------------------------------------

export interface LoadWalkthroughDeps {
  readonly repo: WalkthroughRepo;
}

export async function loadWalkthrough(
  deps: LoadWalkthroughDeps,
  orderId: unknown,
): Promise<ApiResult<WalkthroughRoute>> {
  const checked = validateOrderId(orderId);
  if (!checked.ok) {
    return checked;
  }
  const res = await deps.repo.fetchRoute(checked.data);
  if (!res.ok) {
    return res;
  }
  return { ok: true, data: { ...res.data, steps: sortSteps(res.data.steps) } };
}

export async function markStepVisited(
  deps: LoadWalkthroughDeps,
  orderId: unknown,
  stepId: unknown,
): Promise<ApiResult<WalkthroughStep>> {
  const checkedOrder = validateOrderId(orderId);
  if (!checkedOrder.ok) {
    return checkedOrder;
  }
  const checkedStep = validateStepId(stepId);
  if (!checkedStep.ok) {
    return checkedStep;
  }
  return deps.repo.markVisited(checkedOrder.data, checkedStep.data);
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface ReviewOrderWalkthroughProps {
  readonly http: TypedHttpClient;
  readonly orderId: string;
}

type LoadState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'loading' }
  | { readonly kind: 'error'; readonly error: ApiErrorShape }
  | { readonly kind: 'ready'; readonly route: WalkthroughRoute };

export function ReviewOrderWalkthrough(props: ReviewOrderWalkthroughProps): JSX.Element {
  const { http, orderId } = props;
  const repo = useMemo(() => createWalkthroughRepo(http), [http]);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [busyStepId, setBusyStepId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<ApiErrorShape | null>(null);

  const reload = useCallback(async () => {
    setState({ kind: 'loading' });
    setActionError(null);
    const res = await loadWalkthrough({ repo }, orderId);
    if (res.ok) {
      setState({ kind: 'ready', route: res.data });
      setSelectedStepId((prev) => prev ?? res.data.steps[0]?.id ?? null);
    } else {
      setState({ kind: 'error', error: res.error });
    }
  }, [repo, orderId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleVisit = useCallback(
    async (stepId: string) => {
      if (busyStepId !== null) {
        return;
      }
      setBusyStepId(stepId);
      setActionError(null);
      const res = await markStepVisited({ repo }, orderId, stepId);
      setBusyStepId(null);
      if (!res.ok) {
        setActionError(res.error);
        return;
      }
      setState((prev) => {
        if (prev.kind !== 'ready') {
          return prev;
        }
        return {
          kind: 'ready',
          route: { ...prev.route, steps: mergeVisitedStep(prev.route.steps, res.data) },
        };
      });
    },
    [busyStepId, repo, orderId],
  );

  if (state.kind === 'loading' || state.kind === 'idle') {
    return (
      <section data-testid="review-order-walkthrough" aria-busy="true">
        <p>正在加载订单交付浏览路线…</p>
      </section>
    );
  }

  if (state.kind === 'error') {
    return (
      <section data-testid="review-order-walkthrough" role="alert">
        <p>加载失败（{state.error.code}）：{state.error.message}</p>
        <button type="button" onClick={() => void reload()}>
          重试
        </button>
      </section>
    );
  }

  const { route } = state;
  const progress = computeProgress(route.steps);
  const selected = route.steps.find((s) => s.id === selectedStepId) ?? null;

  return (
    <section data-testid="review-order-walkthrough">
      <header>
        <h1>订单交付浏览路线</h1>
        <p data-testid="order-meta">
          订单号：{route.orderNo} ｜ 客户：{route.customerName}
        </p>
        <p data-testid="progress">
          已浏览 {progress.visited}/{progress.total}（{progress.percent}%）
        </p>
      </header>

      {actionError ? (
        <p role="alert" data-testid="action-error">
          操作失败（{actionError.code}）：{actionError.message}
        </p>
      ) : null}

      <ol data-testid="step-list">
        {route.steps.map((step) => {
          const isSelected = step.id === selectedStepId;
          const isDone = step.status === 'done' || step.visitedAt !== null;
          return (
            <li
              key={step.id}
              data-testid={`step-${step.id}`}
              data-status={step.status}
              aria-current={isSelected ? 'step' : undefined}
            >
              <button type="button" onClick={() => setSelectedStepId(step.id)}>
                {step.seq}. {step.title}
              </button>
              <span>{isDone ? '已浏览' : '未浏览'}</span>
              <button
                type="button"
                disabled={isDone || busyStepId !== null}
                onClick={() => void handleVisit(step.id)}
              >
                {busyStepId === step.id ? '提交中…' : '标记已浏览'}
              </button>
            </li>
          );
        })}
      </ol>

      {selected ? (
        <aside data-testid="step-detail">
          <h2>{selected.title}</h2>
          <p>{selected.description}</p>
          <p>状态：{selected.status}</p>
          <p>浏览时间：{selected.visitedAt ?? '—'}</p>
        </aside>
      ) : (
        <p data-testid="step-detail-empty">请选择一个步骤查看详情</p>
      )}
    </section>
  );
}

export default ReviewOrderWalkthrough;
