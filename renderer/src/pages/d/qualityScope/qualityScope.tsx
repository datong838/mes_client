import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type QualityScopeMode = 'exempt' | 'piece';

export interface QualityScopeItem {
  id: string;
  code: string;
  name: string;
  scope: QualityScopeMode;
  enabled: boolean;
  updatedAt: string;
}

export interface QualityScopeApi {
  list(params: { scope: QualityScopeMode }): Promise<QualityScopeItem[]>;
  toggle(params: { id: string; enabled: boolean }): Promise<QualityScopeItem>;
}

export interface QualityScopePageProps {
  api: QualityScopeApi;
  initialScope?: QualityScopeMode;
}

export type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; items: QualityScopeItem[] }
  | { status: 'error'; code: string; message: string };

export const ERROR_CODES = {
  INVALID_SCOPE: 'E_INVALID_SCOPE',
  INVALID_ID: 'E_INVALID_ID',
  INVALID_ENABLED: 'E_INVALID_ENABLED',
  NETWORK: 'E_NETWORK',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export function validateScope(scope: unknown): QualityScopeMode {
  if (scope === 'exempt' || scope === 'piece') {
    return scope;
  }
  throw new Error(ERROR_CODES.INVALID_SCOPE);
}

export function validateToggleInput(input: { id: unknown; enabled: unknown }): {
  id: string;
  enabled: boolean;
} {
  if (typeof input.id !== 'string' || input.id.trim().length === 0) {
    throw new Error(ERROR_CODES.INVALID_ID);
  }
  if (typeof input.enabled !== 'boolean') {
    throw new Error(ERROR_CODES.INVALID_ENABLED);
  }
  return { id: input.id.trim(), enabled: input.enabled };
}

function toErrorMessage(err: unknown): { code: string; message: string } {
  if (err instanceof Error) {
    const code = err.message.startsWith('E_') ? err.message : ERROR_CODES.UNKNOWN;
    return { code, message: err.message };
  }
  return { code: ERROR_CODES.UNKNOWN, message: 'unknown error' };
}

const SCOPE_LABELS: Record<QualityScopeMode, string> = {
  exempt: '免检',
  piece: '件质量',
};

export function QualityScopePage(props: QualityScopePageProps): JSX.Element {
  const { api, initialScope = 'exempt' } = props;
  const [scope, setScope] = useState<QualityScopeMode>(initialScope);
  const [state, setState] = useState<LoadState>({ status: 'idle' });
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(
    async (target: QualityScopeMode): Promise<void> => {
      let validScope: QualityScopeMode;
      try {
        validScope = validateScope(target);
      } catch (err) {
        const info = toErrorMessage(err);
        setState({ status: 'error', code: info.code, message: info.message });
        return;
      }
      setState({ status: 'loading' });
      try {
        const items = await api.list({ scope: validScope });
        setState({ status: 'ready', items });
      } catch (err) {
        const info = toErrorMessage(err);
        setState({ status: 'error', code: info.code, message: info.message });
      }
    },
    [api],
  );

  useEffect(() => {
    void load(scope);
  }, [load, scope]);

  const onToggle = useCallback(
    async (id: string, enabled: boolean): Promise<void> => {
      let input: { id: string; enabled: boolean };
      try {
        input = validateToggleInput({ id, enabled });
      } catch (err) {
        const info = toErrorMessage(err);
        setState({ status: 'error', code: info.code, message: info.message });
        return;
      }
      if (pendingId !== null) {
        return;
      }
      setPendingId(input.id);
      try {
        const updated = await api.toggle(input);
        setState((prev) => {
          if (prev.status !== 'ready') {
            return prev;
          }
          return {
            status: 'ready',
            items: prev.items.map((it) => (it.id === updated.id ? updated : it)),
          };
        });
      } catch (err) {
        const info = toErrorMessage(err);
        setState({ status: 'error', code: info.code, message: info.message });
      } finally {
        setPendingId(null);
      }
    },
    [api, pendingId],
  );

  const header = useMemo(
    () => (
      <header className="quality-scope__header">
        <h1 className="quality-scope__title">质量范围</h1>
        <nav className="quality-scope__tabs" role="tablist">
          {(Object.keys(SCOPE_LABELS) as QualityScopeMode[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={scope === key}
              className={scope === key ? 'is-active' : ''}
              onClick={() => setScope(key)}
            >
              {SCOPE_LABELS[key]}
            </button>
          ))}
        </nav>
      </header>
    ),
    [scope],
  );

  return (
    <section className="quality-scope" data-scope={scope}>
      {header}
      {state.status === 'loading' && <p className="quality-scope__loading">加载中…</p>}
      {state.status === 'error' && (
        <p className="quality-scope__error" role="alert">
          [{state.code}] {state.message}
        </p>
      )}
      {state.status === 'ready' && state.items.length === 0 && (
        <p className="quality-scope__empty">暂无数据</p>
      )}
      {state.status === 'ready' && state.items.length > 0 && (
        <table className="quality-scope__table">
          <thead>
            <tr>
              <th>编码</th>
              <th>名称</th>
              <th>范围</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {state.items.map((item) => (
              <tr key={item.id} data-id={item.id}>
                <td>{item.code}</td>
                <td>{item.name}</td>
                <td>{SCOPE_LABELS[item.scope]}</td>
                <td>{item.enabled ? '启用' : '停用'}</td>
                <td>
                  <button
                    type="button"
                    disabled={pendingId === item.id}
                    onClick={() => void onToggle(item.id, !item.enabled)}
                  >
                    {item.enabled ? '停用' : '启用'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default QualityScopePage;
