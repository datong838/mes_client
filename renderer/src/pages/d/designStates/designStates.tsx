import React, { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';

/**
 * D.page.designStates — 设计状态页面（模块 TNET / 域 page）
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（loadStates / submitState）
 *  - service: 业务规则（状态机流转、幂等键生成）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type DesignStateStatus = 'draft' | 'in_review' | 'approved' | 'rejected' | 'archived';

export interface DesignState {
  readonly id: string;
  readonly name: string;
  readonly status: DesignStateStatus;
  readonly updatedAt: string;
  readonly revision: number;
}

export interface DesignStatesResponse {
  readonly items: readonly DesignState[];
  readonly total: number;
}

export interface CreateDesignStateInput {
  readonly name: string;
  readonly status: DesignStateStatus;
}

export interface ApiError {
  readonly code: string;
  readonly message: string;
  readonly status: number;
}

/** 类型化 HTTP 客户端（由 T-D2-api-client 提供，此处按约定注入）。 */
export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_NAME: 'E_INVALID_NAME',
  INVALID_STATUS: 'E_INVALID_STATUS',
  NETWORK: 'E_NETWORK',
  CONFLICT: 'E_CONFLICT',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

export class DesignStatesError extends Error {
  public readonly code: ErrorCode;
  public readonly status: number;

  constructor(code: ErrorCode, message: string, status = 0) {
    super(message);
    this.name = 'DesignStatesError';
    this.code = code;
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// 常量
// ---------------------------------------------------------------------------

export const API_BASE = '/api/tnet/page/design-states';

export const ALLOWED_STATUSES: readonly DesignStateStatus[] = [
  'draft',
  'in_review',
  'approved',
  'rejected',
  'archived',
];

const STATUS_LABELS: Record<DesignStateStatus, string> = {
  draft: '草稿',
  in_review: '评审中',
  approved: '已通过',
  rejected: '已驳回',
  archived: '已归档',
};

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

export function validateCreateInput(input: unknown): CreateDesignStateInput {
  if (typeof input !== 'object' || input === null) {
    throw new DesignStatesError(ErrorCodes.INVALID_NAME, '请求体必须是对象', 400);
  }
  const raw = input as Record<string, unknown>;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (name.length === 0 || name.length > 120) {
    throw new DesignStatesError(ErrorCodes.INVALID_NAME, '名称长度必须在 1-120 之间', 400);
  }
  const status = raw.status;
  if (typeof status !== 'string' || !ALLOWED_STATUSES.includes(status as DesignStateStatus)) {
    throw new DesignStatesError(ErrorCodes.INVALID_STATUS, '状态取值非法', 400);
  }
  return { name, status: status as DesignStateStatus };
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export function buildIdempotencyKey(name: string, status: DesignStateStatus): string {
  return `design-state:${status}:${name.toLowerCase()}`;
}

export function isTerminalStatus(status: DesignStateStatus): boolean {
  return status === 'archived';
}

// ---------------------------------------------------------------------------
// repo: 数据访问（真 API）
// ---------------------------------------------------------------------------

export interface DesignStatesRepo {
  list(): Promise<DesignStatesResponse>;
  create(input: CreateDesignStateInput, idempotencyKey: string): Promise<DesignState>;
}

export function createDesignStatesRepo(http: HttpClient): DesignStatesRepo {
  return {
    async list(): Promise<DesignStatesResponse> {
      try {
        const res = await http.get<DesignStatesResponse>(API_BASE);
        if (!res || !Array.isArray(res.items)) {
          throw new DesignStatesError(ErrorCodes.UNKNOWN, '响应格式非法', 502);
        }
        return res;
      } catch (err) {
        throw toDesignStatesError(err);
      }
    },
    async create(input: CreateDesignStateInput, idempotencyKey: string): Promise<DesignState> {
      try {
        return await http.post<DesignState>(API_BASE, input, {
          'Idempotency-Key': idempotencyKey,
        });
      } catch (err) {
        throw toDesignStatesError(err);
      }
    },
  };
}

function toDesignStatesError(err: unknown): DesignStatesError {
  if (err instanceof DesignStatesError) {
    return err;
  }
  if (typeof err === 'object' && err !== null) {
    const e = err as Partial<ApiError> & { status?: number };
    if (e.status === 409) {
      return new DesignStatesError(ErrorCodes.CONFLICT, e.message ?? '重复提交', 409);
    }
    if (typeof e.code === 'string' && typeof e.message === 'string') {
      return new DesignStatesError(ErrorCodes.NETWORK, e.message, e.status ?? 0);
    }
  }
  return new DesignStatesError(ErrorCodes.NETWORK, '网络请求失败', 0);
}

// ---------------------------------------------------------------------------
// 状态管理
// ---------------------------------------------------------------------------

export interface ViewState {
  readonly items: readonly DesignState[];
  readonly loading: boolean;
  readonly submitting: boolean;
  readonly error: string | null;
  readonly notice: string | null;
}

type Action =
  | { type: 'load_start' }
  | { type: 'load_success'; items: readonly DesignState[] }
  | { type: 'load_error'; message: string }
  | { type: 'submit_start' }
  | { type: 'submit_success'; item: DesignState }
  | { type: 'submit_error'; message: string }
  | { type: 'clear_notice' };

export const initialState: ViewState = {
  items: [],
  loading: false,
  submitting: false,
  error: null,
  notice: null,
};

export function reducer(state: ViewState, action: Action): ViewState {
  switch (action.type) {
    case 'load_start':
      return { ...state, loading: true, error: null };
    case 'load_success':
      return { ...state, loading: false, items: action.items, error: null };
    case 'load_error':
      return { ...state, loading: false, error: action.message };
    case 'submit_start':
      return { ...state, submitting: true, error: null, notice: null };
    case 'submit_success':
      return {
        ...state,
        submitting: false,
        items: [action.item, ...state.items],
        notice: `已创建：${action.item.name}`,
      };
    case 'submit_error':
      return { ...state, submitting: false, error: action.message };
    case 'clear_notice':
      return { ...state, notice: null };
    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// React 组件
// ---------------------------------------------------------------------------

export interface DesignStatesPageProps {
  readonly http: HttpClient;
}

export function DesignStatesPage({ http }: DesignStatesPageProps): React.ReactElement {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [name, setName] = React.useState<string>('');
  const [status, setStatus] = React.useState<DesignStateStatus>('draft');
  const repo = useMemo(() => createDesignStatesRepo(http), [http]);
  const mounted = useRef<boolean>(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async (): Promise<void> => {
    dispatch({ type: 'load_start' });
    try {
      const res = await repo.list();
      if (mounted.current) {
        dispatch({ type: 'load_success', items: res.items });
      }
    } catch (err) {
      if (mounted.current) {
        dispatch({ type: 'load_error', message: errorMessage(err) });
      }
    }
  }, [repo]);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      let input: CreateDesignStateInput;
      try {
        input = validateCreateInput({ name, status });
      } catch (err) {
        dispatch({ type: 'submit_error', message: errorMessage(err) });
        return;
      }
      dispatch({ type: 'submit_start' });
      try {
        const created = await repo.create(input, buildIdempotencyKey(input.name, input.status));
        if (mounted.current) {
          dispatch({ type: 'submit_success', item: created });
          setName('');
        }
      } catch (err) {
        if (mounted.current) {
          dispatch({ type: 'submit_error', message: errorMessage(err) });
        }
      }
    },
    [name, status, repo],
  );

  return (
    <section className="design-states-page" data-testid="design-states-page">
      <header className="design-states-page__header">
        <h1>设计状态</h1>
        <button type="button" onClick={() => void load()} disabled={state.loading}>
          {state.loading ? '刷新中…' : '刷新'}
        </button>
      </header>

      {state.error !== null ? (
        <div role="alert" className="design-states-page__error" data-testid="error-banner">
          {state.error}
        </div>
      ) : null}

      {state.notice !== null ? (
        <div role="status" className="design-states-page__notice" data-testid="notice-banner">
          {state.notice}
        </div>
      ) : null}

      <form className="design-states-page__form" onSubmit={(e) => void submit(e)}>
        <label>
          名称
          <input
            type="text"
            value={name}
            maxLength={120}
            onChange={(e) => setName(e.target.value)}
            placeholder="输入设计状态名称"
          />
        </label>
        <label>
          状态
          <select value={status} onChange={(e) => setStatus(e.target.value as DesignStateStatus)}>
            {ALLOWED_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={state.submitting}>
          {state.submitting ? '提交中…' : '创建'}
        </button>
      </form>

      <table className="design-states-page__table">
        <thead>
          <tr>
            <th>名称</th>
            <th>状态</th>
            <th>修订</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {state.items.length === 0 ? (
            <tr>
              <td colSpan={4}>{state.loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          ) : (
            state.items.map((item) => (
              <tr key={item.id} data-testid={`row-${item.id}`}>
                <td>{item.name}</td>
                <td>{STATUS_LABELS[item.status] ?? item.status}</td>
                <td>{item.revision}</td>
                <td>{item.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </section>
  );
}

function errorMessage(err: unknown): string {
  if (err instanceof DesignStatesError) {
    return `${err.code}: ${err.message}`;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return '未知错误';
}

export default DesignStatesPage;
