import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-offlineQueue
 * 页面：弱网记录队列（离线队列）
 * 依赖：T-D2-api-client 类型化 HTTP 客户端（接真 API，不 mock）
 */

export type OfflineQueueItemStatus = 'pending' | 'syncing' | 'failed' | 'done';

export interface OfflineQueueItem {
  id: string;
  method: string;
  path: string;
  status: OfflineQueueItemStatus;
  attempts: number;
  createdAt: string;
  lastError?: string | null;
}

export interface OfflineQueueListResponse {
  items: OfflineQueueItem[];
  total: number;
}

export interface ApiClientLike {
  get<T>(path: string, init?: { query?: Record<string, string | number | boolean> }): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface OfflineQueuePageProps {
  api: ApiClientLike;
  pageSize?: number;
}

export const OFFLINE_QUEUE_ENDPOINT = '/api/tnet/offline-queue';

export class OfflineQueueError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'OfflineQueueError';
    this.code = code;
  }
}

const STATUS_LABEL: Record<OfflineQueueItemStatus, string> = {
  pending: '待同步',
  syncing: '同步中',
  failed: '失败',
  done: '已完成',
};

const STATUS_ORDER: OfflineQueueItemStatus[] = ['pending', 'syncing', 'failed', 'done'];

export function validatePageSize(pageSize: number): number {
  if (!Number.isInteger(pageSize) || pageSize <= 0 || pageSize > 200) {
    throw new OfflineQueueError('E_INVALID_PAGE_SIZE', `pageSize 非法: ${String(pageSize)}`);
  }
  return pageSize;
}

export function validateItemId(id: string): string {
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new OfflineQueueError('E_INVALID_ID', '队列项 id 不能为空');
  }
  return id.trim();
}

export function normalizeListResponse(raw: unknown): OfflineQueueListResponse {
  if (raw === null || typeof raw !== 'object') {
    throw new OfflineQueueError('E_BAD_RESPONSE', '响应不是对象');
  }
  const obj = raw as { items?: unknown; total?: unknown };
  if (!Array.isArray(obj.items)) {
    throw new OfflineQueueError('E_BAD_RESPONSE', '响应缺少 items 数组');
  }
  const items: OfflineQueueItem[] = obj.items.map((it, idx) => {
    if (it === null || typeof it !== 'object') {
      throw new OfflineQueueError('E_BAD_RESPONSE', `items[${idx}] 不是对象`);
    }
    const rec = it as Record<string, unknown>;
    const status = rec.status;
    if (typeof status !== 'string' || !STATUS_ORDER.includes(status as OfflineQueueItemStatus)) {
      throw new OfflineQueueError('E_BAD_RESPONSE', `items[${idx}].status 非法`);
    }
    return {
      id: String(rec.id ?? ''),
      method: String(rec.method ?? 'GET'),
      path: String(rec.path ?? ''),
      status: status as OfflineQueueItemStatus,
      attempts: typeof rec.attempts === 'number' ? rec.attempts : 0,
      createdAt: String(rec.createdAt ?? ''),
      lastError: rec.lastError == null ? null : String(rec.lastError),
    };
  });
  const total = typeof obj.total === 'number' ? obj.total : items.length;
  return { items, total };
}

export async function fetchOfflineQueue(
  api: ApiClientLike,
  pageSize: number,
): Promise<OfflineQueueListResponse> {
  const size = validatePageSize(pageSize);
  const raw = await api.get<unknown>(OFFLINE_QUEUE_ENDPOINT, { query: { limit: size } });
  return normalizeListResponse(raw);
}

export async function retryOfflineQueueItem(
  api: ApiClientLike,
  id: string,
): Promise<{ id: string; status: OfflineQueueItemStatus }> {
  const safeId = validateItemId(id);
  const raw = await api.post<unknown>(`${OFFLINE_QUEUE_ENDPOINT}/${encodeURIComponent(safeId)}/retry`, {});
  if (raw === null || typeof raw !== 'object') {
    throw new OfflineQueueError('E_BAD_RESPONSE', '重试响应不是对象');
  }
  const rec = raw as Record<string, unknown>;
  const status = rec.status;
  if (typeof status !== 'string' || !STATUS_ORDER.includes(status as OfflineQueueItemStatus)) {
    throw new OfflineQueueError('E_BAD_RESPONSE', '重试响应 status 非法');
  }
  return { id: safeId, status: status as OfflineQueueItemStatus };
}

export function OfflineQueuePage(props: OfflineQueuePageProps): JSX.Element {
  const { api } = props;
  const pageSize = props.pageSize ?? 50;
  const [items, setItems] = useState<OfflineQueueItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchOfflineQueue(api, pageSize);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [api, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const onRetry = useCallback(
    async (id: string) => {
      setBusyId(id);
      setError(null);
      try {
        await retryOfflineQueueItem(api, id);
        await load();
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
      } finally {
        setBusyId(null);
      }
    },
    [api, load],
  );

  const summary = useMemo(() => {
    const counts: Record<OfflineQueueItemStatus, number> = { pending: 0, syncing: 0, failed: 0, done: 0 };
    for (const it of items) counts[it.status] += 1;
    return counts;
  }, [items]);

  return (
    <div className="page-offline-queue" data-testid="page-offline-queue">
      <header className="page-offline-queue__header">
        <h1>弱网记录队列</h1>
        <div className="page-offline-queue__summary" data-testid="offline-queue-summary">
          <span>总计 {total}</span>
          {STATUS_ORDER.map((s) => (
            <span key={s} data-status={s}>
              {STATUS_LABEL[s]} {summary[s]}
            </span>
          ))}
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} data-testid="offline-queue-refresh">
          {loading ? '刷新中…' : '刷新'}
        </button>
      </header>

      {error !== null ? (
        <div className="page-offline-queue__error" role="alert" data-testid="offline-queue-error">
          {error}
        </div>
      ) : null}

      {items.length === 0 && !loading ? (
        <div className="page-offline-queue__empty" data-testid="offline-queue-empty">
          暂无弱网记录
        </div>
      ) : (
        <table className="page-offline-queue__table">
          <thead>
            <tr>
              <th>ID</th>
              <th>方法</th>
              <th>路径</th>
              <th>状态</th>
              <th>尝试次数</th>
              <th>创建时间</th>
              <th>最近错误</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} data-testid={`offline-queue-row-${it.id}`}>
                <td>{it.id}</td>
                <td>{it.method}</td>
                <td>{it.path}</td>
                <td data-status={it.status}>{STATUS_LABEL[it.status]}</td>
                <td>{it.attempts}</td>
                <td>{it.createdAt}</td>
                <td>{it.lastError ?? '-'}</td>
                <td>
                  <button
                    type="button"
                    disabled={busyId === it.id || it.status === 'syncing'}
                    onClick={() => void onRetry(it.id)}
                    data-testid={`offline-queue-retry-${it.id}`}
                  >
                    {busyId === it.id ? '重试中…' : '重试'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default OfflineQueuePage;
