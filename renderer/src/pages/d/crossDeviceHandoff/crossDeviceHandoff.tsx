import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-crossDeviceHandoff
 * API: D.page.crossDeviceHandoff (module TNET, domain page)
 * 跨端接力 · 来料核对
 *
 * 页面职责：
 *  - 展示当前设备与目标设备之间的接力会话（handoff session）
 *  - 对来料（incoming payload）做逐项核对：确认 / 驳回
 *  - 通过类型化 HTTP 客户端接真 API（不 mock），失败时展示错误码
 */

export type HandoffItemStatus = 'pending' | 'confirmed' | 'rejected';

export interface HandoffItem {
  id: string;
  label: string;
  value: string;
  status: HandoffItemStatus;
}

export interface HandoffSession {
  sessionId: string;
  sourceDevice: string;
  targetDevice: string;
  createdAt: string;
  items: HandoffItem[];
}

export interface ApiError {
  code: string;
  message: string;
}

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface CrossDeviceHandoffProps {
  /** 类型化 HTTP 客户端（由 T-D2-api-client 注入），接真 API */
  client: HttpClient;
  /** 可选：会话 id，缺省时由服务端返回当前活跃会话 */
  sessionId?: string;
}

export const HANDOFF_BASE_PATH = '/api/tnet/page/crossDeviceHandoff';

export const ERROR_CODES = {
  INVALID_SESSION_ID: 'E_INVALID_SESSION_ID',
  INVALID_ITEM_ID: 'E_INVALID_ITEM_ID',
  INVALID_ACTION: 'E_INVALID_ACTION',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
} as const;

export type HandoffErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class HandoffValidationError extends Error {
  readonly code: HandoffErrorCode;
  constructor(code: HandoffErrorCode, message: string) {
    super(message);
    this.name = 'HandoffValidationError';
    this.code = code;
  }
}

const SESSION_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const ITEM_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const VALID_ACTIONS: ReadonlyArray<HandoffAction> = ['confirm', 'reject'];

export type HandoffAction = 'confirm' | 'reject';

export interface SubmitReviewInput {
  sessionId: string;
  itemId: string;
  action: HandoffAction;
}

export interface SubmitReviewResult {
  sessionId: string;
  itemId: string;
  status: HandoffItemStatus;
  idempotent: boolean;
}

/** 入参校验（handler 层职责） */
export function validateSessionId(sessionId: unknown): string {
  if (typeof sessionId !== 'string' || !SESSION_ID_RE.test(sessionId)) {
    throw new HandoffValidationError(
      ERROR_CODES.INVALID_SESSION_ID,
      'sessionId 非法：需为 1-64 位字母/数字/下划线/短横线',
    );
  }
  return sessionId;
}

export function validateSubmitReviewInput(input: unknown): SubmitReviewInput {
  if (typeof input !== 'object' || input === null) {
    throw new HandoffValidationError(ERROR_CODES.INVALID_ITEM_ID, '入参必须为对象');
  }
  const raw = input as Record<string, unknown>;
  const sessionId = validateSessionId(raw.sessionId);
  if (typeof raw.itemId !== 'string' || !ITEM_ID_RE.test(raw.itemId)) {
    throw new HandoffValidationError(
      ERROR_CODES.INVALID_ITEM_ID,
      'itemId 非法：需为 1-64 位字母/数字/下划线/短横线',
    );
  }
  if (typeof raw.action !== 'string' || !VALID_ACTIONS.includes(raw.action as HandoffAction)) {
    throw new HandoffValidationError(ERROR_CODES.INVALID_ACTION, 'action 非法：仅支持 confirm/reject');
  }
  return { sessionId, itemId: raw.itemId, action: raw.action as HandoffAction };
}

/** 幂等键：同一会话同一来料项只允许一次有效提交 */
export function buildIdempotencyKey(sessionId: string, itemId: string): string {
  return `${sessionId}::${itemId}`;
}

/** service 层：拉取接力会话 */
export async function fetchHandoffSession(
  client: HttpClient,
  sessionId?: string,
): Promise<HandoffSession> {
  const query = sessionId ? `?sessionId=${encodeURIComponent(validateSessionId(sessionId))}` : '';
  try {
    const session = await client.get<HandoffSession>(`${HANDOFF_BASE_PATH}${query}`);
    if (!session || typeof session.sessionId !== 'string' || !Array.isArray(session.items)) {
      throw new HandoffValidationError(ERROR_CODES.NETWORK, '服务端返回结构非法');
    }
    return session;
  } catch (err) {
    if (err instanceof HandoffValidationError) throw err;
    throw new HandoffValidationError(ERROR_CODES.NETWORK, '拉取接力会话失败');
  }
}

/** service 层：提交来料核对结果（幂等） */
export async function submitReview(
  client: HttpClient,
  input: unknown,
  submittedKeys: Set<string>,
): Promise<SubmitReviewResult> {
  const valid = validateSubmitReviewInput(input);
  const key = buildIdempotencyKey(valid.sessionId, valid.itemId);
  if (submittedKeys.has(key)) {
    throw new HandoffValidationError(ERROR_CODES.DUPLICATE_SUBMIT, '该来料项已提交核对结果');
  }
  submittedKeys.add(key);
  try {
    const result = await client.post<SubmitReviewResult>(`${HANDOFF_BASE_PATH}/review`, {
      ...valid,
      idempotencyKey: key,
    });
    if (!result || typeof result.status !== 'string') {
      throw new HandoffValidationError(ERROR_CODES.NETWORK, '服务端返回结构非法');
    }
    return result;
  } catch (err) {
    if (err instanceof HandoffValidationError) throw err;
    submittedKeys.delete(key);
    throw new HandoffValidationError(ERROR_CODES.NETWORK, '提交核对结果失败');
  }
}

export function statusLabel(status: HandoffItemStatus): string {
  switch (status) {
    case 'confirmed':
      return '已确认';
    case 'rejected':
      return '已驳回';
    default:
      return '待核对';
  }
}

export function CrossDeviceHandoff(props: CrossDeviceHandoffProps): JSX.Element {
  const { client, sessionId } = props;
  const [session, setSession] = useState<HandoffSession | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const submittedKeys = useMemo<Set<string>>(() => new Set<string>(), []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchHandoffSession(client, sessionId);
      setSession(data);
    } catch (err) {
      const e = err as HandoffValidationError;
      setError({ code: e.code ?? ERROR_CODES.NETWORK, message: e.message });
    } finally {
      setLoading(false);
    }
  }, [client, sessionId]);

  useEffect(() => {
    void load();
  }, [load]);

  const onReview = useCallback(
    async (itemId: string, action: HandoffAction) => {
      if (!session) return;
      setSubmittingId(itemId);
      setError(null);
      try {
        const result = await submitReview(
          client,
          { sessionId: session.sessionId, itemId, action },
          submittedKeys,
        );
        setSession((prev) =>
          prev
            ? {
                ...prev,
                items: prev.items.map((it) =>
                  it.id === result.itemId ? { ...it, status: result.status } : it,
                ),
              }
            : prev,
        );
      } catch (err) {
        const e = err as HandoffValidationError;
        setError({ code: e.code ?? ERROR_CODES.NETWORK, message: e.message });
      } finally {
        setSubmittingId(null);
      }
    },
    [client, session, submittedKeys],
  );

  const pendingCount = session ? session.items.filter((it) => it.status === 'pending').length : 0;

  return (
    <section className="page-cross-device-handoff" data-testid="page-cross-device-handoff">
      <header className="page-cross-device-handoff__header">
        <h1>跨端接力 · 来料核对</h1>
        {session ? (
          <p className="page-cross-device-handoff__route">
            {session.sourceDevice} → {session.targetDevice}
            <span className="page-cross-device-handoff__pending">待核对 {pendingCount} 项</span>
          </p>
        ) : null}
      </header>

      {loading ? <div data-testid="handoff-loading">加载中…</div> : null}

      {error ? (
        <div className="page-cross-device-handoff__error" data-testid="handoff-error" role="alert">
          [{error.code}] {error.message}
          <button type="button" onClick={() => void load()}>
            重试
          </button>
        </div>
      ) : null}

      {!loading && session ? (
        <table className="page-cross-device-handoff__table">
          <thead>
            <tr>
              <th>来料项</th>
              <th>内容</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {session.items.map((item) => (
              <tr key={item.id} data-testid={`handoff-item-${item.id}`}>
                <td>{item.label}</td>
                <td>{item.value}</td>
                <td>{statusLabel(item.status)}</td>
                <td>
                  <button
                    type="button"
                    disabled={item.status !== 'pending' || submittingId === item.id}
                    onClick={() => void onReview(item.id, 'confirm')}
                  >
                    确认
                  </button>
                  <button
                    type="button"
                    disabled={item.status !== 'pending' || submittingId === item.id}
                    onClick={() => void onReview(item.id, 'reject')}
                  >
                    驳回
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}

export default CrossDeviceHandoff;
