import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.peopleTaskRoute (module TNET, domain page)
 *
 * 页面：从「人员资料」到「工资支付」的任务路线视图。
 * 数据来自真实 API（T-D2-api-client 提供的类型化 HTTP 客户端），不做 mock。
 */

export interface PeopleTaskRouteStep {
  id: string;
  title: string;
  status: 'done' | 'active' | 'pending' | 'blocked';
  owner: string;
  updatedAt: string;
}

export interface PeopleTaskRoutePayload {
  routeId: string;
  personName: string;
  personId: string;
  steps: PeopleTaskRouteStep[];
}

export interface HttpClientLike {
  get<T>(path: string): Promise<T>;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; data: PeopleTaskRoutePayload }
  | { kind: 'error'; code: string; message: string };

export const PEOPLE_TASK_ROUTE_ENDPOINT = '/api/tnet/page/people-task-route';

export const ERROR_CODES = {
  INVALID_PERSON_ID: 'E_INVALID_PERSON_ID',
  NETWORK: 'E_NETWORK',
  BAD_PAYLOAD: 'E_BAD_PAYLOAD',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class PeopleTaskRouteError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'PeopleTaskRouteError';
    this.code = code;
  }
}

/** 入参校验：personId 必须为非空字符串（去空白后）。 */
export function validatePersonId(personId: unknown): string {
  if (typeof personId !== 'string' || personId.trim().length === 0) {
    throw new PeopleTaskRouteError(
      ERROR_CODES.INVALID_PERSON_ID,
      'personId 必须为非空字符串',
    );
  }
  return personId.trim();
}

function isStep(value: unknown): value is PeopleTaskRouteStep {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.title === 'string' &&
    typeof v.owner === 'string' &&
    typeof v.updatedAt === 'string' &&
    (v.status === 'done' ||
      v.status === 'active' ||
      v.status === 'pending' ||
      v.status === 'blocked')
  );
}

/** 响应体校验：确保接真 API 后结构符合预期。 */
export function parsePayload(raw: unknown): PeopleTaskRoutePayload {
  if (typeof raw !== 'object' || raw === null) {
    throw new PeopleTaskRouteError(ERROR_CODES.BAD_PAYLOAD, '响应体不是对象');
  }
  const v = raw as Record<string, unknown>;
  if (
    typeof v.routeId !== 'string' ||
    typeof v.personName !== 'string' ||
    typeof v.personId !== 'string' ||
    !Array.isArray(v.steps) ||
    !v.steps.every(isStep)
  ) {
    throw new PeopleTaskRouteError(ERROR_CODES.BAD_PAYLOAD, '响应体字段不合法');
  }
  return {
    routeId: v.routeId,
    personName: v.personName,
    personId: v.personId,
    steps: v.steps as PeopleTaskRouteStep[],
  };
}

/** service：编排校验 + 请求 + 解析。 */
export async function fetchPeopleTaskRoute(
  client: HttpClientLike,
  personId: unknown,
): Promise<PeopleTaskRoutePayload> {
  const id = validatePersonId(personId);
  let raw: unknown;
  try {
    raw = await client.get<unknown>(
      `${PEOPLE_TASK_ROUTE_ENDPOINT}?personId=${encodeURIComponent(id)}`,
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : '网络请求失败';
    throw new PeopleTaskRouteError(ERROR_CODES.NETWORK, message);
  }
  return parsePayload(raw);
}

export interface PeopleTaskRouteProps {
  client: HttpClientLike;
  personId: string;
}

const STATUS_LABEL: Record<PeopleTaskRouteStep['status'], string> = {
  done: '已完成',
  active: '进行中',
  pending: '待开始',
  blocked: '受阻',
};

export function PeopleTaskRoute(props: PeopleTaskRouteProps): React.ReactElement {
  const { client, personId } = props;
  const [state, setState] = useState<LoadState>({ kind: 'idle' });

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const data = await fetchPeopleTaskRoute(client, personId);
      setState({ kind: 'ready', data });
    } catch (err) {
      if (err instanceof PeopleTaskRouteError) {
        setState({ kind: 'error', code: err.code, message: err.message });
      } else {
        const message = err instanceof Error ? err.message : '未知错误';
        setState({ kind: 'error', code: ERROR_CODES.NETWORK, message });
      }
    }
  }, [client, personId]);

  useEffect(() => {
    void load();
  }, [load]);

  const content = useMemo(() => {
    if (state.kind === 'loading' || state.kind === 'idle') {
      return <p data-testid="ptr-loading">加载中…</p>;
    }
    if (state.kind === 'error') {
      return (
        <p data-testid="ptr-error" role="alert">
          [{state.code}] {state.message}
        </p>
      );
    }
    const { data } = state;
    return (
      <div data-testid="ptr-ready">
        <h2>
          {data.personName}（{data.personId}）的任务路线
        </h2>
        <ol>
          {data.steps.map((step) => (
            <li key={step.id} data-status={step.status}>
              <strong>{step.title}</strong> — {STATUS_LABEL[step.status]} · 负责人：
              {step.owner} · 更新于 {step.updatedAt}
            </li>
          ))}
        </ol>
      </div>
    );
  }, [state]);

  return (
    <section data-page="peopleTaskRoute">
      <h1>人员资料 → 工资支付</h1>
      <button type="button" onClick={() => void load()}>
        刷新
      </button>
      {content}
    </section>
  );
}

export default PeopleTaskRoute;
