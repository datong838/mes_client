import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface Factory {
  id: string;
  name: string;
  code: string;
  region: string;
  status: 'active' | 'inactive';
}

export interface FactorySelectorReviewProps {
  /** 类型化 HTTP 客户端（来自 T-D2-api-client），接真 API，不 mock */
  apiClient: ApiClient;
  /** 选中工厂后的回调 */
  onConfirm?: (factory: Factory) => void;
  /** 初始选中的工厂 id */
  initialSelectedId?: string;
}

export interface ApiClient {
  get<T>(path: string, params?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; factories: Factory[] };

export const FACTORY_LIST_PATH = '/api/tnet/factories';
export const FACTORY_REVIEW_PATH = '/api/tnet/factories/review';

export const ERR_INVALID_RESPONSE = 'E_INVALID_RESPONSE';
export const ERR_NETWORK = 'E_NETWORK';
export const ERR_NO_SELECTION = 'E_NO_SELECTION';
export const ERR_DUPLICATE_SUBMIT = 'E_DUPLICATE_SUBMIT';

export function validateFactoryList(raw: unknown): Factory[] {
  // 服务端 factories 返回 { items, total, page, pageSize, note }；裸数组也兼容
  const list = Array.isArray(raw)
    ? raw
    : raw !== null && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items)
      ? ((raw as { items: unknown[] }).items)
      : null;
  if (list === null) {
    throw new Error(ERR_INVALID_RESPONSE);
  }
  return list.map((item, idx) => {
    if (typeof item !== 'object' || item === null) {
      throw new Error(`${ERR_INVALID_RESPONSE}: item[${idx}] not object`);
    }
    const rec = item as Record<string, unknown>;
    const id = rec['id'];
    const name = rec['name'];
    const code = rec['code'];
    const region = rec['region'];
    const status = rec['status'];
    if (typeof id !== 'string' || id.length === 0) {
      throw new Error(`${ERR_INVALID_RESPONSE}: item[${idx}].id invalid`);
    }
    if (typeof name !== 'string' || name.length === 0) {
      throw new Error(`${ERR_INVALID_RESPONSE}: item[${idx}].name invalid`);
    }
    if (typeof code !== 'string') {
      throw new Error(`${ERR_INVALID_RESPONSE}: item[${idx}].code invalid`);
    }
    if (typeof region !== 'string') {
      throw new Error(`${ERR_INVALID_RESPONSE}: item[${idx}].region invalid`);
    }
    if (status !== 'active' && status !== 'inactive') {
      throw new Error(`${ERR_INVALID_RESPONSE}: item[${idx}].status invalid`);
    }
    return { id, name, code, region, status };
  });
}

export function validateSelection(factories: Factory[], selectedId: string | null): Factory {
  if (!selectedId) {
    throw new Error(ERR_NO_SELECTION);
  }
  const found = factories.find((f) => f.id === selectedId);
  if (!found) {
    throw new Error(ERR_NO_SELECTION);
  }
  return found;
}

export function FactorySelectorReview(props: FactorySelectorReviewProps): React.ReactElement {
  const { apiClient, onConfirm, initialSelectedId } = props;
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId ?? null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<boolean>(false);

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const raw = await apiClient.get<unknown>(FACTORY_LIST_PATH);
      const factories = validateFactoryList(raw);
      setState({ kind: 'ready', factories });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const code = message.startsWith(ERR_INVALID_RESPONSE) ? ERR_INVALID_RESPONSE : ERR_NETWORK;
      setState({ kind: 'error', code, message });
    }
  }, [apiClient]);

  useEffect(() => {
    void load();
  }, [load]);

  const factories = state.kind === 'ready' ? state.factories : [];

  const handleSelect = useCallback((id: string) => {
    setSelectedId(id);
    setSubmitError(null);
    setSubmitted(false);
  }, []);

  const handleConfirm = useCallback(async () => {
    if (submitting) {
      setSubmitError(ERR_DUPLICATE_SUBMIT);
      return;
    }
    let factory: Factory;
    try {
      factory = validateSelection(factories, selectedId);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : String(err));
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      // 服务端 POST factories/review 要 { targetId, requestId }（requestId 作幂等键），
      // targetId 必须存在于 pubbmxx；原写 { factoryId } 会被 400 拒掉
      await apiClient.post<unknown>(FACTORY_REVIEW_PATH, {
        targetId: factory.id,
        requestId: `FACTORY-REVIEW-${factory.id}-${Date.now()}`,
        kind: 'department',
      });
      setSubmitted(true);
      if (onConfirm) {
        onConfirm(factory);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }, [apiClient, factories, onConfirm, selectedId, submitting]);

  const selectedFactory = useMemo(
    () => factories.find((f) => f.id === selectedId) ?? null,
    [factories, selectedId],
  );

  return (
    <div className="factory-selector-review" data-testid="factory-selector-review">
      <header className="factory-selector-review__header">
        <h1>选择部门（厂区归属）</h1>
        <p className="factory-selector-review__subtitle">
          现有数据没有「厂区」表，厂区归属用部门层级（pubbmxx 部门表）表达；选中即提交一条归属审核记录。
        </p>
      </header>

      {state.kind === 'loading' && (
        <div className="factory-selector-review__loading" data-testid="loading">
          加载中…
        </div>
      )}

      {state.kind === 'error' && (
        <div className="factory-selector-review__error" data-testid="error" role="alert">
          <span>{`加载失败（${state.code}）：${state.message}`}</span>
          <button type="button" onClick={() => void load()} data-testid="retry">
            重试
          </button>
        </div>
      )}

      {state.kind === 'ready' && (
        <table className="factory-selector-review__table" data-testid="factory-list">
          <thead>
            <tr>
              <th style={{ width: 48 }}>选择</th>
              <th>部门编码</th>
              <th>部门名称</th>
              <th>区域</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {factories.length === 0 && (
              <tr>
                <td colSpan={5} className="factory-selector-review__empty" data-testid="empty">
                  暂无可用部门
                </td>
              </tr>
            )}
            {factories.map((factory) => (
              <tr
                key={factory.id}
                className={
                  'factory-selector-review__item' +
                  (factory.id === selectedId ? ' factory-selector-review__item--selected' : '')
                }
                data-testid={`factory-item-${factory.id}`}
                onClick={() => {
                  if (factory.status === 'active') handleSelect(factory.id);
                }}
                style={{ cursor: factory.status === 'active' ? 'pointer' : 'not-allowed' }}
              >
                <td>
                  <input
                    type="radio"
                    name="factory"
                    value={factory.id}
                    aria-label={`选择 ${factory.name}`}
                    checked={factory.id === selectedId}
                    onChange={() => handleSelect(factory.id)}
                    disabled={factory.status === 'inactive'}
                  />
                </td>
                <td>{factory.code}</td>
                <td>{factory.name}</td>
                <td>{factory.region || '—'}</td>
                <td>{factory.status === 'active' ? '启用' : '停用'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <footer className="factory-selector-review__footer">
        {submitError && (
          <div className="factory-selector-review__submit-error" data-testid="submit-error" role="alert">
            {submitError}
          </div>
        )}
        {submitted && selectedFactory && (
          <div className="factory-selector-review__submitted" data-testid="submitted">
            {`已提交：${selectedFactory.name}`}
          </div>
        )}
        <button
          type="button"
          className="factory-selector-review__confirm"
          onClick={() => void handleConfirm()}
          disabled={submitting || state.kind !== 'ready'}
          data-testid="confirm"
        >
          {submitting ? '提交中…' : '确认选择'}
        </button>
      </footer>
    </div>
  );
}

export default FactorySelectorReview;
