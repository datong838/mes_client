import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.incomingHandoffRoute
 * 来料跨岗交接页面（TNET / page 域）。
 *
 * 数据访问通过注入的 HTTP 客户端（T-D2-api-client 的类型化客户端）完成，
 * 页面本身不 mock 数据，所有数据均来自真实 API。
 */

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export type HandoffStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface IncomingHandoffItem {
  id: string;
  materialCode: string;
  materialName: string;
  quantity: number;
  unit: string;
  fromStation: string;
  toStation: string;
  fromOperator: string;
  toOperator: string;
  status: HandoffStatus;
  createdAt: string;
}

export interface HandoffListResponse {
  items: IncomingHandoffItem[];
  total: number;
}

export interface HandoffActionResponse {
  id: string;
  status: HandoffStatus;
}

export interface IncomingHandoffRouteProps {
  client: HttpClient;
  /** 可选：默认交接目标岗位过滤 */
  station?: string;
}

export const API_BASE = '/api/tnet/incoming-handoff';

export const ERROR_CODES = {
  INVALID_STATION: 'E_INVALID_STATION',
  INVALID_ID: 'E_INVALID_ID',
  INVALID_ACTION: 'E_INVALID_ACTION',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  REQUEST_FAILED: 'E_REQUEST_FAILED',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class HandoffError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'HandoffError';
    this.code = code;
  }
}

export type HandoffAction = 'accept' | 'reject';

const VALID_ACTIONS: readonly HandoffAction[] = ['accept', 'reject'];

/** 入参校验：岗位过滤参数 */
export function validateStation(station: string | undefined): string | undefined {
  if (station === undefined) return undefined;
  const trimmed = station.trim();
  if (trimmed.length === 0) {
    throw new HandoffError(ERROR_CODES.INVALID_STATION, 'station 不能为空字符串');
  }
  if (trimmed.length > 64) {
    throw new HandoffError(ERROR_CODES.INVALID_STATION, 'station 长度不能超过 64');
  }
  return trimmed;
}

/** 入参校验：交接单 id */
export function validateHandoffId(id: string): string {
  const trimmed = typeof id === 'string' ? id.trim() : '';
  if (trimmed.length === 0) {
    throw new HandoffError(ERROR_CODES.INVALID_ID, '交接单 id 不能为空');
  }
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(trimmed)) {
    throw new HandoffError(ERROR_CODES.INVALID_ID, '交接单 id 格式非法');
  }
  return trimmed;
}

/** 入参校验：动作 */
export function validateAction(action: string): HandoffAction {
  if (!VALID_ACTIONS.includes(action as HandoffAction)) {
    throw new HandoffError(ERROR_CODES.INVALID_ACTION, `不支持的动作: ${action}`);
  }
  return action as HandoffAction;
}

/** 幂等键：同一交接单同一动作只提交一次 */
export function buildIdempotencyKey(id: string, action: HandoffAction): string {
  return `${id}:${action}`;
}

/** service：拉取待交接列表 */
export async function fetchHandoffs(
  client: HttpClient,
  station?: string,
): Promise<HandoffListResponse> {
  const validStation = validateStation(station);
  try {
    const res = await client.get<HandoffListResponse>(API_BASE, {
      station: validStation,
      status: 'PENDING',
    });
    if (!res || !Array.isArray(res.items)) {
      throw new HandoffError(ERROR_CODES.REQUEST_FAILED, '接口返回结构非法');
    }
    return res;
  } catch (err) {
    if (err instanceof HandoffError) throw err;
    throw new HandoffError(
      ERROR_CODES.REQUEST_FAILED,
      err instanceof Error ? err.message : '拉取交接列表失败',
    );
  }
}

/** service：执行交接动作（带幂等保护） */
export async function submitHandoffAction(
  client: HttpClient,
  id: string,
  action: string,
  submitted: Set<string>,
): Promise<HandoffActionResponse> {
  const validId = validateHandoffId(id);
  const validAction = validateAction(action);
  const key = buildIdempotencyKey(validId, validAction);
  if (submitted.has(key)) {
    throw new HandoffError(ERROR_CODES.DUPLICATE_SUBMIT, '该交接动作已提交，请勿重复操作');
  }
  submitted.add(key);
  try {
    const res = await client.post<HandoffActionResponse>(
      `${API_BASE}/${encodeURIComponent(validId)}/${validAction}`,
      { idempotencyKey: key },
    );
    if (!res || typeof res.id !== 'string') {
      throw new HandoffError(ERROR_CODES.REQUEST_FAILED, '接口返回结构非法');
    }
    return res;
  } catch (err) {
    submitted.delete(key);
    if (err instanceof HandoffError) throw err;
    throw new HandoffError(
      ERROR_CODES.REQUEST_FAILED,
      err instanceof Error ? err.message : '提交交接动作失败',
    );
  }
}

export function IncomingHandoffRoute({ client, station }: IncomingHandoffRouteProps): JSX.Element {
  const [items, setItems] = useState<IncomingHandoffItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const submittedRef = React.useRef<Set<string>>(new Set());

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchHandoffs(client, station);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [client, station]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAction = useCallback(
    async (id: string, action: HandoffAction): Promise<void> => {
      setError(null);
      try {
        const res = await submitHandoffAction(client, id, action, submittedRef.current);
        setItems((prev) =>
          prev.map((it) => (it.id === res.id ? { ...it, status: res.status } : it)),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : '操作失败');
      }
    },
    [client],
  );

  const pendingCount = useMemo(
    () => items.filter((it) => it.status === 'PENDING').length,
    [items],
  );

  return (
    <section className="incoming-handoff-route" data-testid="incoming-handoff-route">
      <header className="incoming-handoff-route__header">
        <h1>来料跨岗交接</h1>
        <span className="incoming-handoff-route__count" data-testid="pending-count">
          待交接 {pendingCount} 项
        </span>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </header>

      {error !== null && (
        <p className="incoming-handoff-route__error" role="alert" data-testid="error">
          {error}
        </p>
      )}

      {items.length === 0 && !loading ? (
        <p className="incoming-handoff-route__empty" data-testid="empty">
          暂无待交接来料
        </p>
      ) : (
        <table className="incoming-handoff-route__table">
          <thead>
            <tr>
              <th>物料编码</th>
              <th>物料名称</th>
              <th>数量</th>
              <th>交出岗位</th>
              <th>接收岗位</th>
              <th>交出人</th>
              <th>接收人</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} data-testid={`row-${it.id}`}>
                <td>{it.materialCode}</td>
                <td>{it.materialName}</td>
                <td>
                  {it.quantity} {it.unit}
                </td>
                <td>{it.fromStation}</td>
                <td>{it.toStation}</td>
                <td>{it.fromOperator}</td>
                <td>{it.toOperator}</td>
                <td>{statusLabel(it.status)}</td>
                <td>
                  <button
                    type="button"
                    disabled={it.status !== 'PENDING'}
                    onClick={() => void handleAction(it.id, 'accept')}
                  >
                    接收
                  </button>
                  <button
                    type="button"
                    disabled={it.status !== 'PENDING'}
                    onClick={() => void handleAction(it.id, 'reject')}
                  >
                    退回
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

export default IncomingHandoffRoute;
