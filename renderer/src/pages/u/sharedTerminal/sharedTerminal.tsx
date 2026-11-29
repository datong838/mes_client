import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface SharedTerminalSession {
  id: string;
  name: string;
  owner: string;
  status: 'online' | 'offline' | 'busy';
  participants: number;
  updatedAt: string;
}

export interface SharedTerminalApi {
  listSessions(): Promise<SharedTerminalSession[]>;
  joinSession(sessionId: string, operator: string): Promise<SharedTerminalSession>;
}

export type SharedTerminalErrorCode =
  | 'INVALID_OPERATOR'
  | 'INVALID_SESSION_ID'
  | 'ALREADY_JOINED'
  | 'SESSION_NOT_FOUND'
  | 'NETWORK_ERROR';

export class SharedTerminalError extends Error {
  public readonly code: SharedTerminalErrorCode;

  constructor(code: SharedTerminalErrorCode, message: string) {
    super(message);
    this.name = 'SharedTerminalError';
    this.code = code;
  }
}

export interface SharedTerminalPageProps {
  api: SharedTerminalApi;
  operator: string;
}

export interface SharedTerminalPageState {
  sessions: SharedTerminalSession[];
  loading: boolean;
  error: string | null;
  joinedIds: string[];
}

const OPERATOR_PATTERN = /^[A-Za-z0-9_.@-]{2,64}$/;
const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function validateOperator(operator: string): void {
  if (typeof operator !== 'string' || !OPERATOR_PATTERN.test(operator)) {
    throw new SharedTerminalError(
      'INVALID_OPERATOR',
      '当前操作人不合法：需为 2-64 位字母、数字或 _ . @ - 字符',
    );
  }
}

export function validateSessionId(sessionId: string): void {
  if (typeof sessionId !== 'string' || !SESSION_ID_PATTERN.test(sessionId)) {
    throw new SharedTerminalError(
      'INVALID_SESSION_ID',
      '会话 ID 不合法：需为 1-64 位字母、数字或 _ - 字符',
    );
  }
}

export function statusLabel(status: SharedTerminalSession['status']): string {
  switch (status) {
    case 'online':
      return '在线';
    case 'busy':
      return '占用中';
    case 'offline':
      return '离线';
    default:
      return '未知';
  }
}

export function SharedTerminalPage(props: SharedTerminalPageProps): JSX.Element {
  const { api, operator } = props;
  const [state, setState] = useState<SharedTerminalPageState>({
    sessions: [],
    loading: true,
    error: null,
    joinedIds: [],
  });
  const [pendingId, setPendingId] = useState<string | null>(null);

  const loadSessions = useCallback(async (): Promise<void> => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      validateOperator(operator);
      const sessions = await api.listSessions();
      setState((prev) => ({ ...prev, sessions, loading: false, error: null }));
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载共享终端会话失败';
      setState((prev) => ({ ...prev, loading: false, error: message }));
    }
  }, [api, operator]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleJoin = useCallback(
    async (sessionId: string): Promise<void> => {
      if (pendingId !== null) {
        return;
      }
      setPendingId(sessionId);
      try {
        validateOperator(operator);
        validateSessionId(sessionId);
        if (state.joinedIds.includes(sessionId)) {
          throw new SharedTerminalError('ALREADY_JOINED', '已加入该共享终端会话，请勿重复提交');
        }
        const updated = await api.joinSession(sessionId, operator);
        setState((prev) => ({
          ...prev,
          error: null,
          joinedIds: prev.joinedIds.includes(sessionId)
            ? prev.joinedIds
            : [...prev.joinedIds, sessionId],
          sessions: prev.sessions.map((s) => (s.id === updated.id ? updated : s)),
        }));
      } catch (err) {
        const message = err instanceof Error ? err.message : '加入共享终端会话失败';
        setState((prev) => ({ ...prev, error: message }));
      } finally {
        setPendingId(null);
      }
    },
    [api, operator, pendingId, state.joinedIds],
  );

  const rows = useMemo(
    () =>
      state.sessions.map((session) => {
        const joined = state.joinedIds.includes(session.id);
        return (
          <tr key={session.id} data-testid={`session-row-${session.id}`}>
            <td>{session.name}</td>
            <td>{session.owner}</td>
            <td>{statusLabel(session.status)}</td>
            <td>{session.participants}</td>
            <td>{session.updatedAt}</td>
            <td>
              <button
                type="button"
                disabled={joined || pendingId !== null || session.status === 'offline'}
                onClick={() => {
                  void handleJoin(session.id);
                }}
              >
                {joined ? '已加入' : pendingId === session.id ? '加入中…' : '加入'}
              </button>
            </td>
          </tr>
        );
      }),
    [state.sessions, state.joinedIds, pendingId, handleJoin],
  );

  return (
    <section className="page-shared-terminal" data-testid="page-shared-terminal">
      <header className="page-shared-terminal__header">
        <h1>共享终端</h1>
        <p data-testid="current-operator">当前操作人：{operator}</p>
      </header>
      {state.error !== null ? (
        <div className="page-shared-terminal__error" role="alert" data-testid="page-error">
          {state.error}
        </div>
      ) : null}
      {state.loading ? (
        <div data-testid="page-loading">加载中…</div>
      ) : state.sessions.length === 0 ? (
        <div data-testid="page-empty">暂无共享终端会话</div>
      ) : (
        <table className="page-shared-terminal__table">
          <thead>
            <tr>
              <th>会话名称</th>
              <th>所有者</th>
              <th>状态</th>
              <th>参与人数</th>
              <th>更新时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>{rows}</tbody>
        </table>
      )}
      <footer className="page-shared-terminal__footer">
        <button type="button" onClick={() => void loadSessions()} disabled={state.loading}>
          刷新
        </button>
      </footer>
    </section>
  );
}

export default SharedTerminalPage;
