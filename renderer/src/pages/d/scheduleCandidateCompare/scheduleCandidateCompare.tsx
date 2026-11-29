import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.scheduleCandidateCompare
 * 查看排程候选方案页面。
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 接口：GET /api/tnet/schedule/candidate-compare?planId=<id>
 * 返回：{ planId, candidates: CandidatePlan[] }
 */

export interface CandidatePlan {
  candidateId: string;
  planName: string;
  score: number;
  makespanMinutes: number;
  tardinessMinutes: number;
  utilizationRate: number;
  changeoverCount: number;
  recommended: boolean;
}

export interface CandidateCompareResponse {
  planId: string;
  candidates: CandidatePlan[];
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

const CANDIDATE_COMPARE_PATH = '/api/tnet/schedule/candidate-compare';

/** 入参校验：planId 必须为非空字符串。 */
export function validatePlanId(planId: unknown): string {
  if (typeof planId !== 'string' || planId.trim().length === 0) {
    throw new ApiError('E_INVALID_PLAN_ID', 'planId 不能为空');
  }
  return planId.trim();
}

/** 响应校验：结构不合法时抛错，避免脏数据进入视图。 */
export function validateResponse(raw: unknown): CandidateCompareResponse {
  if (typeof raw !== 'object' || raw === null) {
    throw new ApiError('E_INVALID_RESPONSE', '响应不是对象');
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.planId !== 'string' || obj.planId.length === 0) {
    throw new ApiError('E_INVALID_RESPONSE', '响应缺少 planId');
  }
  if (!Array.isArray(obj.candidates)) {
    throw new ApiError('E_INVALID_RESPONSE', '响应缺少 candidates 数组');
  }
  const candidates: CandidatePlan[] = obj.candidates.map((item, idx) => {
    if (typeof item !== 'object' || item === null) {
      throw new ApiError('E_INVALID_RESPONSE', `candidates[${idx}] 不是对象`);
    }
    const c = item as Record<string, unknown>;
    const num = (v: unknown, field: string): number => {
      if (typeof v !== 'number' || Number.isNaN(v)) {
        throw new ApiError('E_INVALID_RESPONSE', `candidates[${idx}].${field} 非法`);
      }
      return v;
    };
    if (typeof c.candidateId !== 'string' || c.candidateId.length === 0) {
      throw new ApiError('E_INVALID_RESPONSE', `candidates[${idx}].candidateId 非法`);
    }
    if (typeof c.planName !== 'string') {
      throw new ApiError('E_INVALID_RESPONSE', `candidates[${idx}].planName 非法`);
    }
    return {
      candidateId: c.candidateId,
      planName: c.planName,
      score: num(c.score, 'score'),
      makespanMinutes: num(c.makespanMinutes, 'makespanMinutes'),
      tardinessMinutes: num(c.tardinessMinutes, 'tardinessMinutes'),
      utilizationRate: num(c.utilizationRate, 'utilizationRate'),
      changeoverCount: num(c.changeoverCount, 'changeoverCount'),
      recommended: c.recommended === true,
    };
  });
  return { planId: obj.planId, candidates };
}

/** service：拉取候选方案并做校验。 */
export async function fetchCandidateCompare(
  client: HttpClientLike,
  planId: unknown,
): Promise<CandidateCompareResponse> {
  const id = validatePlanId(planId);
  const raw = await client.get<unknown>(CANDIDATE_COMPARE_PATH, { planId: id });
  return validateResponse(raw);
}

/** 排序：推荐优先，其次 score 降序。 */
export function sortCandidates(candidates: readonly CandidatePlan[]): CandidatePlan[] {
  return [...candidates].sort((a, b) => {
    if (a.recommended !== b.recommended) {
      return a.recommended ? -1 : 1;
    }
    return b.score - a.score;
  });
}

export interface ScheduleCandidateCompareProps {
  client: HttpClientLike;
  planId: string;
}

type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; code: string; message: string }
  | { status: 'ready'; data: CandidateCompareResponse };

export function ScheduleCandidateCompare(props: ScheduleCandidateCompareProps): JSX.Element {
  const { client, planId } = props;
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  const load = useCallback(async (): Promise<void> => {
    setState({ status: 'loading' });
    try {
      const data = await fetchCandidateCompare(client, planId);
      setState({ status: 'ready', data });
    } catch (err) {
      if (err instanceof ApiError) {
        setState({ status: 'error', code: err.code, message: err.message });
      } else {
        const message = err instanceof Error ? err.message : String(err);
        setState({ status: 'error', code: 'E_UNKNOWN', message });
      }
    }
  }, [client, planId]);

  useEffect(() => {
    void load();
  }, [load]);

  const sorted = useMemo(() => {
    if (state.status !== 'ready') {
      return [];
    }
    return sortCandidates(state.data.candidates);
  }, [state]);

  return (
    <div className="page-schedule-candidate-compare" data-testid="schedule-candidate-compare">
      <header className="page-header">
        <h1>排程候选方案对比</h1>
        <span className="plan-id" data-testid="plan-id">
          计划：{planId}
        </span>
        <button type="button" onClick={() => void load()} disabled={state.status === 'loading'}>
          刷新
        </button>
      </header>

      {state.status === 'loading' && (
        <div className="state-loading" data-testid="state-loading">
          加载中…
        </div>
      )}

      {state.status === 'error' && (
        <div className="state-error" data-testid="state-error" role="alert">
          加载失败 [{state.code}]：{state.message}
        </div>
      )}

      {state.status === 'ready' && sorted.length === 0 && (
        <div className="state-empty" data-testid="state-empty">
          暂无候选方案
        </div>
      )}

      {state.status === 'ready' && sorted.length > 0 && (
        <table className="candidate-table" data-testid="candidate-table">
          <thead>
            <tr>
              <th>方案</th>
              <th>评分</th>
              <th>完工时长(分)</th>
              <th>延期(分)</th>
              <th>利用率</th>
              <th>换型次数</th>
              <th>推荐</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => (
              <tr key={c.candidateId} data-testid={`candidate-row-${c.candidateId}`}>
                <td>{c.planName}</td>
                <td>{c.score.toFixed(2)}</td>
                <td>{c.makespanMinutes}</td>
                <td>{c.tardinessMinutes}</td>
                <td>{(c.utilizationRate * 100).toFixed(1)}%</td>
                <td>{c.changeoverCount}</td>
                <td>{c.recommended ? '★' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default ScheduleCandidateCompare;
