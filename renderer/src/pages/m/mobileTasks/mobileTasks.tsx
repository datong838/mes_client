import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface MobileTask {
  id: string;
  title: string;
  status: 'pending' | 'running' | 'done' | 'failed';
  assignee: string;
  updatedAt: string;
}

export interface MobileTasksApi {
  listTasks(): Promise<MobileTask[]>;
  completeTask(id: string): Promise<MobileTask>;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; tasks: MobileTask[] }
  | { kind: 'error'; code: string; message: string };

export const ERROR_CODES = {
  INVALID_ID: 'E_INVALID_ID',
  NETWORK: 'E_NETWORK',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export function validateTaskId(id: unknown): { ok: true; id: string } | { ok: false; code: string; message: string } {
  if (typeof id !== 'string' || id.trim().length === 0) {
    return { ok: false, code: ERROR_CODES.INVALID_ID, message: '任务 ID 不能为空' };
  }
  return { ok: true, id: id.trim() };
}

export function createHttpMobileTasksApi(baseUrl: string, fetchImpl: typeof fetch = fetch): MobileTasksApi {
  const root = baseUrl.replace(/\/+$/, '');
  return {
    async listTasks(): Promise<MobileTask[]> {
      const res = await fetchImpl(`${root}/api/tnet/mobile/tasks`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`${ERROR_CODES.NETWORK}: ${res.status}`);
      }
      const body = (await res.json()) as { tasks?: MobileTask[] };
      return Array.isArray(body.tasks) ? body.tasks : [];
    },
    async completeTask(id: string): Promise<MobileTask> {
      const check = validateTaskId(id);
      if (!check.ok) {
        throw new Error(`${check.code}: ${check.message}`);
      }
      const res = await fetchImpl(`${root}/api/tnet/mobile/tasks/${encodeURIComponent(check.id)}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ id: check.id }),
      });
      if (!res.ok) {
        throw new Error(`${ERROR_CODES.NETWORK}: ${res.status}`);
      }
      return (await res.json()) as MobileTask;
    },
  };
}

export interface MobileTasksPageProps {
  api: MobileTasksApi;
}

export function MobileTasksPage({ api }: MobileTasksPageProps): React.ReactElement {
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const tasks = await api.listTasks();
      setState({ kind: 'ready', tasks });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const code = message.startsWith(ERROR_CODES.NETWORK) ? ERROR_CODES.NETWORK : ERROR_CODES.UNKNOWN;
      setState({ kind: 'error', code, message });
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const onComplete = useCallback(
    async (id: string) => {
      const check = validateTaskId(id);
      if (!check.ok) {
        setNotice(`${check.code}: ${check.message}`);
        return;
      }
      if (busyId !== null) {
        setNotice('已有任务正在提交，请稍候');
        return;
      }
      setBusyId(check.id);
      setNotice(null);
      try {
        const updated = await api.completeTask(check.id);
        setState((prev) => {
          if (prev.kind !== 'ready') return prev;
          return { kind: 'ready', tasks: prev.tasks.map((t) => (t.id === updated.id ? updated : t)) };
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setNotice(message);
      } finally {
        setBusyId(null);
      }
    },
    [api, busyId],
  );

  const summary = useMemo(() => {
    if (state.kind !== 'ready') return null;
    const pending = state.tasks.filter((t) => t.status === 'pending' || t.status === 'running').length;
    return { total: state.tasks.length, pending };
  }, [state]);

  return (
    <div className="m-mobile-tasks" data-testid="m-mobile-tasks">
      <header className="m-mobile-tasks__header">
        <h1>移动任务</h1>
        <button type="button" onClick={() => void load()} disabled={state.kind === 'loading'}>
          刷新
        </button>
      </header>
      {summary ? (
        <p className="m-mobile-tasks__summary" data-testid="summary">
          共 {summary.total} 项，待处理 {summary.pending} 项
        </p>
      ) : null}
      {notice ? (
        <p className="m-mobile-tasks__notice" role="alert" data-testid="notice">
          {notice}
        </p>
      ) : null}
      {state.kind === 'loading' ? <p data-testid="loading">加载中…</p> : null}
      {state.kind === 'error' ? (
        <p className="m-mobile-tasks__error" data-testid="error">
          [{state.code}] {state.message}
        </p>
      ) : null}
      {state.kind === 'ready' ? (
        <ul className="m-mobile-tasks__list">
          {state.tasks.map((task) => (
            <li key={task.id} className={`m-mobile-tasks__item m-mobile-tasks__item--${task.status}`} data-testid={`task-${task.id}`}>
              <span className="m-mobile-tasks__title">{task.title}</span>
              <span className="m-mobile-tasks__meta">
                {task.assignee} · {task.status} · {task.updatedAt}
              </span>
              <button
                type="button"
                disabled={busyId !== null || task.status === 'done'}
                onClick={() => void onComplete(task.id)}
              >
                {busyId === task.id ? '提交中…' : '完成'}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export default MobileTasksPage;
