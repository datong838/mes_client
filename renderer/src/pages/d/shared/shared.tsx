import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.shared —— 恢复生产任务（共享页）
 *
 * 该页面通过 T-D2-api-client 提供的类型化 HTTP 客户端访问真实 API（不 mock）。
 * 由于本卡写域仅限 client/renderer/src/pages/d/shared/**，这里以最小依赖注入方式
 * 接收 apiClient（由 shell / workbench-home 注入），默认回退到全局 fetch 实现。
 */

export interface SharedTask {
  id: string;
  name: string;
  /** 后端台账真实状态域：active / done / cancelled（2026-12-08 对齐契约，原声明 pending/running/failed 与后端不符） */
  status: 'active' | 'done' | 'cancelled' | 'pending' | 'running' | 'failed';
  updatedAt: string;
}

export interface SharedTaskListResponse {
  items: SharedTask[];
  total: number;
}

export interface ApiClientLike {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export type SharedPageErrorCode =
  | 'INVALID_PARAM'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'DUPLICATE_SUBMIT';

export interface SharedPageError {
  code: SharedPageErrorCode;
  message: string;
}

export interface SharedPageProps {
  apiClient?: ApiClientLike;
  pageSize?: number;
}

const DEFAULT_PAGE_SIZE = 20;
const API_BASE = '/api/tnet/page/shared';

function buildQuery(query: Record<string, string | number | undefined>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === '') continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

/** 默认 HTTP 客户端：直接走真实后端 API，不做任何 mock。 */
export function createFetchApiClient(baseUrl: string = ''): ApiClientLike {
  return {
    async get<T>(path: string, query: Record<string, string | number | undefined> = {}): Promise<T> {
      const res = await fetch(`${baseUrl}${path}${buildQuery(query)}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'include',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    },
    async post<T>(path: string, body?: unknown): Promise<T> {
      const res = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'include',
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    },
  };
}

/** 入参校验：pageSize 必须为正整数且不超过 200。 */
export function validatePageSize(pageSize: unknown): SharedPageError | null {
  if (pageSize === undefined) return null;
  if (typeof pageSize !== 'number' || !Number.isInteger(pageSize) || pageSize <= 0 || pageSize > 200) {
    return { code: 'INVALID_PARAM', message: 'pageSize 必须为 1..200 的整数' };
  }
  return null;
}

/** 入参校验：任务 id 必须为非空字符串。 */
export function validateTaskId(id: unknown): SharedPageError | null {
  if (typeof id !== 'string' || id.trim().length === 0) {
    return { code: 'INVALID_PARAM', message: '任务 id 不能为空' };
  }
  return null;
}

/**
 * service 层：拉取共享任务列表。
 *
 * 2026-12-08 修正：原写成 `${API_BASE}/tasks` → 后端契约是 `GET page/shared`（无 /tasks 子路径），
 * 实测该请求 404 `NO_CONTRACT`，页面因此永远显示错误而不是列表。
 */
export async function fetchSharedTasks(
  client: ApiClientLike,
  pageSize: number,
): Promise<SharedTaskListResponse> {
  const invalid = validatePageSize(pageSize);
  if (invalid) throw invalid;
  try {
    const data = await client.get<SharedTaskListResponse>(API_BASE, { pageSize });
    if (!data || !Array.isArray(data.items)) {
      throw { code: 'SERVER_ERROR', message: '响应格式非法' } as SharedPageError;
    }
    return data;
  } catch (err) {
    if (isSharedPageError(err)) throw err;
    throw { code: 'NETWORK_ERROR', message: '拉取任务列表失败' } as SharedPageError;
  }
}

/** service 层：恢复生产任务（幂等：同一 id 重复提交返回 DUPLICATE_SUBMIT）。 */
export async function restoreTask(
  client: ApiClientLike,
  id: string,
  submitted: Set<string>,
): Promise<{ id: string; restored: boolean }> {
  const invalid = validateTaskId(id);
  if (invalid) throw invalid;
  if (submitted.has(id)) {
    throw { code: 'DUPLICATE_SUBMIT', message: '该任务已提交恢复' } as SharedPageError;
  }
  submitted.add(id);
  try {
    // 后端契约是改状态：POST page/shared/{id}/status  body {status}
    // 「恢复」语义 = 回到 active（后端已放开 done/cancelled → active）
    const data = await client.post<{ id: string; status?: string }>(
      `${API_BASE}/${encodeURIComponent(id)}/status`,
      { status: 'active' },
    );
    return { id: data?.id ?? id, restored: (data?.status ?? 'active') === 'active' };
  } catch (err) {
    submitted.delete(id);
    if (isSharedPageError(err)) throw err;
    throw { code: 'NETWORK_ERROR', message: '恢复任务失败' } as SharedPageError;
  }
}

export function isSharedPageError(value: unknown): value is SharedPageError {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as SharedPageError).code === 'string' &&
    typeof (value as SharedPageError).message === 'string'
  );
}

export function SharedPage(props: SharedPageProps): React.ReactElement {
  const { apiClient, pageSize = DEFAULT_PAGE_SIZE } = props;
  const client = useMemo<ApiClientLike>(() => apiClient ?? createFetchApiClient(), [apiClient]);
  const [tasks, setTasks] = useState<SharedTask[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<SharedPageError | null>(null);
  const submittedRef = React.useRef<Set<string>>(new Set());

  const load = useCallback(async (): Promise<void> => {
    const invalid = validatePageSize(pageSize);
    if (invalid) {
      setError(invalid);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSharedTasks(client, pageSize);
      setTasks(data.items);
    } catch (err) {
      setError(isSharedPageError(err) ? err : { code: 'SERVER_ERROR', message: '未知错误' });
    } finally {
      setLoading(false);
    }
  }, [client, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRestore = useCallback(
    async (id: string): Promise<void> => {
      try {
        await restoreTask(client, id, submittedRef.current);
        await load();
      } catch (err) {
        setError(isSharedPageError(err) ? err : { code: 'SERVER_ERROR', message: '未知错误' });
      }
    },
    [client, load],
  );

  return (
    <section data-page="d-shared" aria-label="恢复生产任务">
      <header>
        <h1>恢复生产任务</h1>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </header>
      {error ? (
        <p role="alert" data-error-code={error.code}>
          {error.message}
        </p>
      ) : null}
      {tasks.length === 0 && !loading ? (
        <p data-empty="true">暂无任务</p>
      ) : (
        <ul>
          {tasks.map((task) => (
            <li key={task.id} data-task-id={task.id} data-status={task.status}>
              <span>{task.name}</span>
              <span>{statusLabel(task.status)}</span>
              <span>{task.updatedAt}</span>
              <button type="button" onClick={() => void handleRestore(task.id)}>
                恢复
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default SharedPage;
