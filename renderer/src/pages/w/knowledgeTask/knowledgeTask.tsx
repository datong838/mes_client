import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

export interface KnowledgeTaskItem {
  id: string;
  title: string;
  source: string;
  status: 'pending' | 'accepted' | 'rejected';
  updatedAt: string;
}

export interface KnowledgeTaskApi {
  listTasks(): Promise<KnowledgeTaskItem[]>;
  acceptTask(id: string): Promise<KnowledgeTaskItem>;
  rejectTask(id: string): Promise<KnowledgeTaskItem>;
}

export interface KnowledgeTaskPageProps {
  api: KnowledgeTaskApi;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; items: KnowledgeTaskItem[] }
  | { kind: 'error'; code: string; message: string };

export const ERROR_CODES = {
  INVALID_API: 'E_INVALID_API',
  INVALID_ID: 'E_INVALID_ID',
  LOAD_FAILED: 'E_LOAD_FAILED',
  ACTION_FAILED: 'E_ACTION_FAILED',
  DUPLICATE_ACTION: 'E_DUPLICATE_ACTION',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export function validateApi(api: unknown): api is KnowledgeTaskApi {
  if (api === null || typeof api !== 'object') return false;
  const candidate = api as Record<string, unknown>;
  return (
    typeof candidate.listTasks === 'function' &&
    typeof candidate.acceptTask === 'function' &&
    typeof candidate.rejectTask === 'function'
  );
}

export function validateTaskId(id: unknown): id is string {
  return typeof id === 'string' && id.trim().length > 0;
}

export function normalizeError(err: unknown, fallback: ErrorCode): { code: string; message: string } {
  if (err !== null && typeof err === 'object') {
    const e = err as Record<string, unknown>;
    const code = typeof e.code === 'string' && e.code.length > 0 ? e.code : fallback;
    const message = typeof e.message === 'string' && e.message.length > 0 ? e.message : 'unknown error';
    return { code, message };
  }
  if (typeof err === 'string' && err.length > 0) return { code: fallback, message: err };
  return { code: fallback, message: 'unknown error' };
}

export function KnowledgeTaskPage(props: KnowledgeTaskPageProps): React.ReactElement {
  const { api } = props;
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ code: string; message: string } | null>(null);

  const load = useCallback(async () => {
    if (!validateApi(api)) {
      setState({ kind: 'error', code: ERROR_CODES.INVALID_API, message: 'api client is invalid' });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const items = await api.listTasks();
      if (!Array.isArray(items)) {
        setState({ kind: 'error', code: ERROR_CODES.LOAD_FAILED, message: 'listTasks returned non-array' });
        return;
      }
      setState({ kind: 'ready', items });
    } catch (err) {
      const normalized = normalizeError(err, ERROR_CODES.LOAD_FAILED);
      setState({ kind: 'error', code: normalized.code, message: normalized.message });
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const runAction = useCallback(
    async (id: string, action: 'accept' | 'reject') => {
      if (!validateTaskId(id)) {
        setActionError({ code: ERROR_CODES.INVALID_ID, message: 'task id is required' });
        return;
      }
      if (busyId !== null) {
        setActionError({ code: ERROR_CODES.DUPLICATE_ACTION, message: 'another action is in progress' });
        return;
      }
      setBusyId(id);
      setActionError(null);
      try {
        const updated = action === 'accept' ? await api.acceptTask(id) : await api.rejectTask(id);
        setState((prev) => {
          if (prev.kind !== 'ready') return prev;
          const items = prev.items.map((it) => (it.id === updated.id ? updated : it));
          return { kind: 'ready', items };
        });
      } catch (err) {
        const normalized = normalizeError(err, ERROR_CODES.ACTION_FAILED);
        setActionError(normalized);
      } finally {
        setBusyId(null);
      }
    },
    [api, busyId],
  );

  const pendingCount = useMemo(() => {
    if (state.kind !== 'ready') return 0;
    return state.items.filter((it) => it.status === 'pending').length;
  }, [state]);

  return (
    <section className="knowledge-task-page" data-testid="knowledge-task-page">
      <header className="knowledge-task-header">
        <h1>来料任务知识参考</h1>
        <p className="knowledge-task-subtitle">
          待处理任务：<strong data-testid="pending-count">{pendingCount}</strong>
        </p>
        <button type="button" onClick={() => void load()} data-testid="reload-btn">
          刷新
        </button>
      </header>

      {actionError !== null ? (
        <div className="knowledge-task-error" role="alert" data-testid="action-error">
          [{actionError.code}] {actionError.message}
        </div>
      ) : null}

      {state.kind === 'loading' ? <div data-testid="loading">加载中…</div> : null}

      {state.kind === 'error' ? (
        <div className="knowledge-task-error" role="alert" data-testid="load-error">
          [{state.code}] {state.message}
        </div>
      ) : null}

      {state.kind === 'ready' ? (
        state.items.length === 0 ? (
          <div data-testid="empty">暂无来料任务</div>
        ) : (
          <table className="knowledge-task-table">
            <thead>
              <tr>
                <th>标题</th>
                <th>来源</th>
                <th>状态</th>
                <th>更新时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {state.items.map((item) => (
                <tr key={item.id} data-testid={`task-row-${item.id}`}>
                  <td>{item.title}</td>
                  <td>{item.source}</td>
                  <td>{statusLabel(item.status)}</td>
                  <td>{item.updatedAt}</td>
                  <td>
                    <button
                      type="button"
                      disabled={busyId !== null || item.status !== 'pending'}
                      onClick={() => void runAction(item.id, 'accept')}
                      data-testid={`accept-${item.id}`}
                    >
                      采纳
                    </button>
                    <button
                      type="button"
                      disabled={busyId !== null || item.status !== 'pending'}
                      onClick={() => void runAction(item.id, 'reject')}
                      data-testid={`reject-${item.id}`}
                    >
                      驳回
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      ) : null}
    </section>
  );
}

export default KnowledgeTaskPage;
