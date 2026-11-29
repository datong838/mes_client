import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.sessionPreview
 * 模块 TNET / 域 page
 *
 * 目标：让每一项生产任务都有清晰的下一步。
 * 页面按原型对应域布局：会话预览（Session Preview）——左侧会话列表，右侧当前会话的
 * 生产任务清单，每一项任务都给出「下一步」动作（可点击，触发真实 API 调用）。
 *
 * 接真 API：通过 T-D2-api-client 提供的类型化 HTTP 客户端（注入式），不 mock。
 */

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端契约（来自上游 T-D2-api-client）
// ---------------------------------------------------------------------------

export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: { code: string; message: string };
}

export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<ApiResponse<T>>;
  post<T>(path: string, body?: unknown): Promise<ApiResponse<T>>;
}

// ---------------------------------------------------------------------------
// 领域模型
// ---------------------------------------------------------------------------

export type TaskStatus = 'pending' | 'running' | 'blocked' | 'done';

export interface ProductionTask {
  id: string;
  title: string;
  status: TaskStatus;
  /** 下一步动作描述，例如「开始生产」「重试」「查看阻塞原因」 */
  nextStep: string;
  /** 下一步动作对应的 API 动作标识 */
  nextAction: string;
  updatedAt: string;
}

export interface SessionSummary {
  id: string;
  name: string;
  taskCount: number;
  updatedAt: string;
}

export interface SessionPreview {
  session: SessionSummary;
  tasks: ProductionTask[];
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const SessionPreviewErrorCode = {
  INVALID_SESSION_ID: 'INVALID_SESSION_ID',
  INVALID_ACTION: 'INVALID_ACTION',
  NETWORK_ERROR: 'NETWORK_ERROR',
  API_ERROR: 'API_ERROR',
  DUPLICATE_SUBMIT: 'DUPLICATE_SUBMIT',
} as const;

export type SessionPreviewErrorCode =
  (typeof SessionPreviewErrorCode)[keyof typeof SessionPreviewErrorCode];

export interface SessionPreviewError {
  code: SessionPreviewErrorCode;
  message: string;
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const ACTION_PATTERN = /^[a-z][a-z0-9_.-]{0,63}$/;

export function validateSessionId(sessionId: unknown): SessionPreviewError | null {
  if (typeof sessionId !== 'string' || !SESSION_ID_PATTERN.test(sessionId)) {
    return {
      code: SessionPreviewErrorCode.INVALID_SESSION_ID,
      message: 'sessionId 必须为 1-64 位字母、数字、下划线或短横线',
    };
  }
  return null;
}

export function validateAction(action: unknown): SessionPreviewError | null {
  if (typeof action !== 'string' || !ACTION_PATTERN.test(action)) {
    return {
      code: SessionPreviewErrorCode.INVALID_ACTION,
      message: 'action 必须为小写字母开头的动作标识',
    };
  }
  return null;
}

// ---------------------------------------------------------------------------
// service 层：加载会话预览
// ---------------------------------------------------------------------------

export async function loadSessionPreview(
  client: TypedHttpClient,
  sessionId: string,
): Promise<{ data?: SessionPreview; error?: SessionPreviewError }> {
  const invalid = validateSessionId(sessionId);
  if (invalid) {
    return { error: invalid };
  }

  let res: ApiResponse<SessionPreview>;
  try {
    res = await client.get<SessionPreview>('/api/tnet/page/session-preview', { sessionId });
  } catch (e) {
    return {
      error: {
        code: SessionPreviewErrorCode.NETWORK_ERROR,
        message: e instanceof Error ? e.message : '网络请求失败',
      },
    };
  }

  if (!res.ok || !res.data) {
    return {
      error: {
        code: SessionPreviewErrorCode.API_ERROR,
        message: res.error?.message ?? `接口返回异常状态 ${res.status}`,
      },
    };
  }

  return { data: res.data };
}

// ---------------------------------------------------------------------------
// service 层：执行下一步动作（幂等：同一 sessionId+taskId+action 进行中不重复提交）
// ---------------------------------------------------------------------------

export interface AdvanceResult {
  task: ProductionTask;
}

export async function advanceTask(
  client: TypedHttpClient,
  sessionId: string,
  taskId: string,
  action: string,
): Promise<{ data?: AdvanceResult; error?: SessionPreviewError }> {
  const invalidSession = validateSessionId(sessionId);
  if (invalidSession) {
    return { error: invalidSession };
  }
  const invalidAction = validateAction(action);
  if (invalidAction) {
    return { error: invalidAction };
  }
  if (typeof taskId !== 'string' || taskId.length === 0) {
    return {
      error: { code: SessionPreviewErrorCode.INVALID_ACTION, message: 'taskId 不能为空' },
    };
  }

  let res: ApiResponse<AdvanceResult>;
  try {
    res = await client.post<AdvanceResult>('/api/tnet/page/session-preview/advance', {
      sessionId,
      taskId,
      action,
    });
  } catch (e) {
    return {
      error: {
        code: SessionPreviewErrorCode.NETWORK_ERROR,
        message: e instanceof Error ? e.message : '网络请求失败',
      },
    };
  }

  if (!res.ok || !res.data) {
    return {
      error: {
        code: SessionPreviewErrorCode.API_ERROR,
        message: res.error?.message ?? `接口返回异常状态 ${res.status}`,
      },
    };
  }

  return { data: res.data };
}

// ---------------------------------------------------------------------------
// 幂等键
// ---------------------------------------------------------------------------

export function submitKey(sessionId: string, taskId: string, action: string): string {
  return `${sessionId}::${taskId}::${action}`;
}

// ---------------------------------------------------------------------------
// UI 组件
// ---------------------------------------------------------------------------

export interface SessionPreviewPageProps {
  client: TypedHttpClient;
  /** 初始会话 id；为空时展示空态 */
  initialSessionId?: string;
  /** 会话列表（由 shell 或上游注入） */
  sessions?: SessionSummary[];
}

const STATUS_LABEL: Record<TaskStatus, string> = {
  pending: '待开始',
  running: '进行中',
  blocked: '已阻塞',
  done: '已完成',
};

export function SessionPreviewPage(props: SessionPreviewPageProps): React.ReactElement {
  const { client, initialSessionId, sessions } = props;
  const [activeSessionId, setActiveSessionId] = useState<string>(initialSessionId ?? '');
  const [preview, setPreview] = useState<SessionPreview | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<SessionPreviewError | null>(null);
  const [pendingKeys, setPendingKeys] = useState<Record<string, boolean>>({});

  const refresh = useCallback(
    async (sessionId: string) => {
      if (!sessionId) {
        setPreview(null);
        return;
      }
      setLoading(true);
      setError(null);
      const result = await loadSessionPreview(client, sessionId);
      if (result.error) {
        setError(result.error);
        setPreview(null);
      } else if (result.data) {
        setPreview(result.data);
      }
      setLoading(false);
    },
    [client],
  );

  useEffect(() => {
    void refresh(activeSessionId);
  }, [activeSessionId, refresh]);

  const handleAdvance = useCallback(
    async (task: ProductionTask) => {
      if (!preview) {
        return;
      }
      const sessionId = preview.session.id;
      const key = submitKey(sessionId, task.id, task.nextAction);
      if (pendingKeys[key]) {
        setError({
          code: SessionPreviewErrorCode.DUPLICATE_SUBMIT,
          message: '该操作正在提交中，请勿重复点击',
        });
        return;
      }
      setPendingKeys((prev) => ({ ...prev, [key]: true }));
      setError(null);
      const result = await advanceTask(client, sessionId, task.id, task.nextAction);
      setPendingKeys((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.data) {
        setPreview((prev) => {
          if (!prev) {
            return prev;
          }
          return {
            ...prev,
            tasks: prev.tasks.map((t) => (t.id === result.data!.task.id ? result.data!.task : t)),
          };
        });
      }
    },
    [client, pendingKeys, preview],
  );

  const sessionList = useMemo<SessionSummary[]>(() => sessions ?? [], [sessions]);

  return (
    <div className="w-session-preview" data-testid="w-session-preview">
      <aside className="w-session-preview__list" aria-label="会话列表">
        <h2>会话</h2>
        {sessionList.length === 0 ? (
          <p className="w-session-preview__empty">暂无会话</p>
        ) : (
          <ul>
            {sessionList.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  aria-pressed={s.id === activeSessionId}
                  onClick={() => setActiveSessionId(s.id)}
                >
                  {s.name}（{s.taskCount}）
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      <main className="w-session-preview__main">
        <header>
          <h1>会话预览</h1>
          {preview ? <p data-testid="session-name">{preview.session.name}</p> : null}
        </header>

        {loading ? <p data-testid="loading">加载中…</p> : null}

        {error ? (
          <p role="alert" data-testid="error" data-code={error.code}>
            {error.message}
          </p>
        ) : null}

        {!loading && !error && !preview ? (
          <p className="w-session-preview__empty">请选择一个会话查看生产任务</p>
        ) : null}

        {preview ? (
          <ul className="w-session-preview__tasks" aria-label="生产任务">
            {preview.tasks.map((task) => {
              const key = submitKey(preview.session.id, task.id, task.nextAction);
              const busy = Boolean(pendingKeys[key]);
              return (
                <li key={task.id} data-testid={`task-${task.id}`} data-status={task.status}>
                  <span className="w-session-preview__task-title">{task.title}</span>
                  <span className="w-session-preview__task-status">{STATUS_LABEL[task.status]}</span>
                  <button
                    type="button"
                    disabled={busy || task.status === 'done'}
                    onClick={() => void handleAdvance(task)}
                  >
                    {busy ? '提交中…' : task.nextStep}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </main>
    </div>
  );
}

export default SessionPreviewPage;
