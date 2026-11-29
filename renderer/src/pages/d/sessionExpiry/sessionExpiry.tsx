import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface SessionExpiryItem {
  id: string;
  sessionId: string;
  userId: string;
  userName: string;
  expiresAt: string;
  status: 'active' | 'expiring' | 'expired';
  lastActiveAt: string;
}

export interface SessionExpiryApi {
  list(): Promise<SessionExpiryItem[]>;
  extend(sessionId: string): Promise<SessionExpiryItem>;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; items: SessionExpiryItem[] }
  | { kind: 'error'; code: string; message: string };

export const ERROR_CODES = {
  INVALID_SESSION_ID: 'E_INVALID_SESSION_ID',
  NETWORK: 'E_NETWORK',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export function validateSessionId(sessionId: unknown): { ok: true; value: string } | { ok: false; code: string; message: string } {
  if (typeof sessionId !== 'string' || sessionId.trim().length === 0) {
    return { ok: false, code: ERROR_CODES.INVALID_SESSION_ID, message: 'sessionId 不能为空' };
  }
  return { ok: true, value: sessionId.trim() };
}

export function classifyStatus(expiresAt: string, now: number = Date.now()): SessionExpiryItem['status'] {
  const ts = Date.parse(expiresAt);
  if (Number.isNaN(ts)) return 'expired';
  const diff = ts - now;
  if (diff <= 0) return 'expired';
  if (diff <= 5 * 60 * 1000) return 'expiring';
  return 'active';
}

export function sortByExpiry(items: SessionExpiryItem[]): SessionExpiryItem[] {
  return [...items].sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt));
}

export interface SessionExpiryPageProps {
  api: SessionExpiryApi;
  now?: () => number;
}

export function SessionExpiryPage(props: SessionExpiryPageProps): JSX.Element {
  const { api } = props;
  const now = props.now ?? (() => Date.now());
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const items = await api.list();
      setState({ kind: 'ready', items: sortByExpiry(items) });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setState({ kind: 'error', code: ERROR_CODES.NETWORK, message });
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const onExtend = useCallback(
    async (sessionId: string) => {
      const check = validateSessionId(sessionId);
      if (!check.ok) {
        setActionError(`${check.code}: ${check.message}`);
        return;
      }
      if (pending[check.value]) return;
      setPending((p) => ({ ...p, [check.value]: true }));
      setActionError(null);
      try {
        const updated = await api.extend(check.value);
        setState((prev) => {
          if (prev.kind !== 'ready') return prev;
          const next = prev.items.map((it) => (it.sessionId === updated.sessionId ? updated : it));
          return { kind: 'ready', items: sortByExpiry(next) };
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setActionError(`${ERROR_CODES.UNKNOWN}: ${message}`);
      } finally {
        setPending((p) => {
          const next = { ...p };
          delete next[check.value];
          return next;
        });
      }
    },
    [api, pending],
  );

  const body = useMemo(() => {
    if (state.kind === 'loading' || state.kind === 'idle') {
      return <div data-testid="session-expiry-loading">加载中…</div>;
    }
    if (state.kind === 'error') {
      return (
        <div data-testid="session-expiry-error" role="alert">
          {state.code}: {state.message}
          <button type="button" onClick={() => void load()}>
            重试
          </button>
        </div>
      );
    }
    if (state.items.length === 0) {
      return <div data-testid="session-expiry-empty">暂无待办会话</div>;
    }
    const current = now();
    return (
      <table data-testid="session-expiry-table">
        <thead>
          <tr>
            <th>用户</th>
            <th>会话</th>
            <th>过期时间</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {state.items.map((it) => {
            const status = classifyStatus(it.expiresAt, current);
            return (
              <tr key={it.id} data-testid={`session-row-${it.sessionId}`}>
                <td>{it.userName}</td>
                <td>{it.sessionId}</td>
                <td>{it.expiresAt}</td>
                <td data-status={status}>{status}</td>
                <td>
                  <button
                    type="button"
                    disabled={Boolean(pending[it.sessionId])}
                    onClick={() => void onExtend(it.sessionId)}
                  >
                    {pending[it.sessionId] ? '续期中…' : '续期'}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }, [state, pending, onExtend, load, now]);

  return (
    <section data-page="d/sessionExpiry">
      <header>
        <h1>会话过期 · 待办</h1>
        <button type="button" onClick={() => void load()}>
          刷新
        </button>
      </header>
      {actionError ? (
        <div data-testid="session-expiry-action-error" role="alert">
          {actionError}
        </div>
      ) : null}
      {body}
    </section>
  );
}

export default SessionExpiryPage;
