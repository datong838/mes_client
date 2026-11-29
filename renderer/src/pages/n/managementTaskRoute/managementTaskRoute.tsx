import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * N.page.managementTaskRoute —— 经营查看与跟进 页面
 *
 * 分层（同文件内）：
 *  - handler: 入参校验 + 编排 + 错误码
 *  - service: 业务规则（分页、筛选、状态流转）
 *  - repo:    数据访问（走 T-D2-api-client 类型化 HTTP 客户端，接真 API，不 mock）
 */

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export const ManagementTaskRouteErrorCode = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  INVALID_PAGE: 'E_INVALID_PAGE',
  INVALID_PAGE_SIZE: 'E_INVALID_PAGE_SIZE',
  INVALID_STATUS: 'E_INVALID_STATUS',
  INVALID_TASK_ID: 'E_INVALID_TASK_ID',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK_ERROR: 'E_NETWORK_ERROR',
  UNEXPECTED: 'E_UNEXPECTED',
} as const;

export type ManagementTaskRouteErrorCode =
  (typeof ManagementTaskRouteErrorCode)[keyof typeof ManagementTaskRouteErrorCode];

export class ManagementTaskRouteError extends Error {
  public readonly code: ManagementTaskRouteErrorCode;
  public readonly detail?: unknown;

  constructor(code: ManagementTaskRouteErrorCode, message: string, detail?: unknown) {
    super(message);
    this.name = 'ManagementTaskRouteError';
    this.code = code;
    this.detail = detail;
  }
}

/* ------------------------------------------------------------------ */
/* 领域类型                                                            */
/* ------------------------------------------------------------------ */

export const TASK_STATUSES = ['pending', 'following', 'done', 'closed'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface ManagementTask {
  id: string;
  title: string;
  owner: string;
  status: TaskStatus;
  dueDate: string;
  progress: number;
  updatedAt: string;
}

export interface TaskQuery {
  keyword?: string;
  status?: TaskStatus;
  page: number;
  pageSize: number;
}

export interface TaskPage {
  items: ManagementTask[];
  total: number;
  page: number;
  pageSize: number;
}

/* ------------------------------------------------------------------ */
/* 类型化 HTTP 客户端（T-D2-api-client 约定）                          */
/* ------------------------------------------------------------------ */

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

/** 默认客户端：基于 fetch 的真实 HTTP 调用（不 mock）。 */
export function createFetchHttpClient(baseUrl = ''): HttpClient {
  const buildUrl = (path: string, query?: Record<string, string | number | undefined>): string => {
    const url = `${baseUrl}${path}`;
    if (!query) return url;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined) continue;
      params.set(key, String(value));
    }
    const qs = params.toString();
    return qs ? `${url}?${qs}` : url;
  };

  return {
    async get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
      const res = await fetch(buildUrl(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new ManagementTaskRouteError(
          ManagementTaskRouteErrorCode.NETWORK_ERROR,
          `GET ${path} failed with status ${res.status}`,
          { status: res.status },
        );
      }
      return (await res.json()) as T;
    },
    async post<T>(path: string, body?: unknown): Promise<T> {
      const res = await fetch(buildUrl(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (!res.ok) {
        throw new ManagementTaskRouteError(
          ManagementTaskRouteErrorCode.NETWORK_ERROR,
          `POST ${path} failed with status ${res.status}`,
          { status: res.status },
        );
      }
      return (await res.json()) as T;
    },
  };
}

/* ------------------------------------------------------------------ */
/* repo：数据访问                                                      */
/* ------------------------------------------------------------------ */

export const MANAGEMENT_TASK_ROUTE_API = {
  list: '/api/n/management-task-route/tasks',
  follow: (taskId: string) => `/api/n/management-task-route/tasks/${encodeURIComponent(taskId)}/follow`,
} as const;

export interface ManagementTaskRouteRepo {
  listTasks(query: TaskQuery): Promise<TaskPage>;
  followTask(taskId: string, note: string): Promise<ManagementTask>;
}

export function createManagementTaskRouteRepo(http: HttpClient): ManagementTaskRouteRepo {
  return {
    async listTasks(query: TaskQuery): Promise<TaskPage> {
      const raw = await http.get<TaskPage>(MANAGEMENT_TASK_ROUTE_API.list, {
        keyword: query.keyword,
        status: query.status,
        page: query.page,
        pageSize: query.pageSize,
      });
      return raw;
    },
    async followTask(taskId: string, note: string): Promise<ManagementTask> {
      const raw = await http.post<ManagementTask>(MANAGEMENT_TASK_ROUTE_API.follow(taskId), { note });
      return raw;
    },
  };
}

/* ------------------------------------------------------------------ */
/* service：业务规则                                                   */
/* ------------------------------------------------------------------ */

export interface ManagementTaskRouteService {
  loadTasks(query: TaskQuery): Promise<TaskPage>;
  followTask(taskId: string, note: string): Promise<ManagementTask>;
}

export function createManagementTaskRouteService(repo: ManagementTaskRouteRepo): ManagementTaskRouteService {
  return {
    async loadTasks(query: TaskQuery): Promise<TaskPage> {
      const page = await repo.listTasks(query);
      const items = Array.isArray(page.items) ? page.items : [];
      const total = typeof page.total === 'number' && page.total >= 0 ? page.total : items.length;
      return { items, total, page: query.page, pageSize: query.pageSize };
    },
    async followTask(taskId: string, note: string): Promise<ManagementTask> {
      return repo.followTask(taskId, note);
    },
  };
}

/* ------------------------------------------------------------------ */
/* handler：入参校验 + 编排                                            */
/* ------------------------------------------------------------------ */

export function validateTaskQuery(input: unknown): TaskQuery {
  if (typeof input !== 'object' || input === null) {
    throw new ManagementTaskRouteError(ManagementTaskRouteErrorCode.INVALID_QUERY, 'query must be an object');
  }
  const raw = input as Record<string, unknown>;

  const page = raw.page;
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
    throw new ManagementTaskRouteError(ManagementTaskRouteErrorCode.INVALID_PAGE, 'page must be an integer >= 1');
  }

  const pageSize = raw.pageSize;
  if (typeof pageSize !== 'number' || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ManagementTaskRouteError(
      ManagementTaskRouteErrorCode.INVALID_PAGE_SIZE,
      'pageSize must be an integer in [1, 200]',
    );
  }

  let status: TaskStatus | undefined;
  if (raw.status !== undefined && raw.status !== null && raw.status !== '') {
    if (typeof raw.status !== 'string' || !(TASK_STATUSES as readonly string[]).includes(raw.status)) {
      throw new ManagementTaskRouteError(
        ManagementTaskRouteErrorCode.INVALID_STATUS,
        `status must be one of ${TASK_STATUSES.join(', ')}`,
      );
    }
    status = raw.status as TaskStatus;
  }

  let keyword: string | undefined;
  if (raw.keyword !== undefined && raw.keyword !== null) {
    if (typeof raw.keyword !== 'string') {
      throw new ManagementTaskRouteError(ManagementTaskRouteErrorCode.INVALID_QUERY, 'keyword must be a string');
    }
    const trimmed = raw.keyword.trim();
    keyword = trimmed.length > 0 ? trimmed : undefined;
  }

  return { keyword, status, page, pageSize };
}

export function validateFollowInput(taskId: unknown, note: unknown): { taskId: string; note: string } {
  if (typeof taskId !== 'string' || taskId.trim().length === 0) {
    throw new ManagementTaskRouteError(ManagementTaskRouteErrorCode.INVALID_TASK_ID, 'taskId must be a non-empty string');
  }
  if (typeof note !== 'string') {
    throw new ManagementTaskRouteError(ManagementTaskRouteErrorCode.INVALID_QUERY, 'note must be a string');
  }
  return { taskId: taskId.trim(), note: note.trim() };
}

/** 幂等键：同一 taskId + note 在提交中/已提交时拒绝重复提交。 */
export function createSubmitGuard(): (key: string) => boolean {
  const seen = new Set<string>();
  return (key: string): boolean => {
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };
}

export interface ManagementTaskRouteHandler {
  handleList(input: unknown): Promise<TaskPage>;
  handleFollow(taskId: unknown, note: unknown): Promise<ManagementTask>;
}

export function createManagementTaskRouteHandler(service: ManagementTaskRouteService): ManagementTaskRouteHandler {
  const guard = createSubmitGuard();
  return {
    async handleList(input: unknown): Promise<TaskPage> {
      const query = validateTaskQuery(input);
      try {
        return await service.loadTasks(query);
      } catch (err) {
        if (err instanceof ManagementTaskRouteError) throw err;
        throw new ManagementTaskRouteError(
          ManagementTaskRouteErrorCode.UNEXPECTED,
          err instanceof Error ? err.message : 'unknown error',
          err,
        );
      }
    },
    async handleFollow(taskId: unknown, note: unknown): Promise<ManagementTask> {
      const input = validateFollowInput(taskId, note);
      const key = `${input.taskId}::${input.note}`;
      if (!guard(key)) {
        throw new ManagementTaskRouteError(
          ManagementTaskRouteErrorCode.DUPLICATE_SUBMIT,
          'duplicate follow submission',
          { taskId: input.taskId },
        );
      }
      try {
        return await service.followTask(input.taskId, input.note);
      } catch (err) {
        if (err instanceof ManagementTaskRouteError) throw err;
        throw new ManagementTaskRouteError(
          ManagementTaskRouteErrorCode.UNEXPECTED,
          err instanceof Error ? err.message : 'unknown error',
          err,
        );
      }
    },
  };
}

/* ------------------------------------------------------------------ */
/* React 页面                                                          */
/* ------------------------------------------------------------------ */

export interface ManagementTaskRoutePageProps {
  http?: HttpClient;
  initialPageSize?: number;
}

const STATUS_LABEL: Record<TaskStatus, string> = {
  pending: '待跟进',
  following: '跟进中',
  done: '已完成',
  closed: '已关闭',
};

export function ManagementTaskRoutePage(props: ManagementTaskRoutePageProps): React.ReactElement {
  const { http, initialPageSize = 10 } = props;

  const handler = useMemo<ManagementTaskRouteHandler>(() => {
    const client = http ?? createFetchHttpClient();
    const repo = createManagementTaskRouteRepo(client);
    const service = createManagementTaskRouteService(repo);
    return createManagementTaskRouteHandler(service);
  }, [http]);

  const [keyword, setKeyword] = useState<string>('');
  const [status, setStatus] = useState<TaskStatus | ''>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(initialPageSize);
  const [data, setData] = useState<TaskPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string>('');
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await handler.handleList({
        keyword,
        status: status === '' ? undefined : status,
        page,
        pageSize,
      });
      setData(result);
    } catch (err) {
      const message =
        err instanceof ManagementTaskRouteError ? `${err.code}: ${err.message}` : '加载失败';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [handler, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const onFollow = useCallback(
    async (taskId: string): Promise<void> => {
      setError(null);
      try {
        await handler.handleFollow(taskId, note);
        setNote('');
        setActiveTaskId(null);
        await load();
      } catch (err) {
        const message =
          err instanceof ManagementTaskRouteError ? `${err.code}: ${err.message}` : '跟进失败';
        setError(message);
      }
    },
    [handler, note, load],
  );

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="management-task-route" data-testid="management-task-route">
      <header className="management-task-route__header">
        <h1>经营查看与跟进</h1>
      </header>

      <section className="management-task-route__filters">
        <input
          aria-label="关键词"
          placeholder="按标题/负责人搜索"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as TaskStatus | '');
            setPage(1);
          }}
        >
          <option value="">全部状态</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="management-task-route__error" role="alert">
          {error}
        </div>
      ) : null}

      <table className="management-task-route__table">
        <thead>
          <tr>
            <th>任务</th>
            <th>负责人</th>
            <th>状态</th>
            <th>截止日期</th>
            <th>进度</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((task) => (
              <tr key={task.id} data-testid={`task-row-${task.id}`}>
                <td>{task.title}</td>
                <td>{task.owner}</td>
                <td>{STATUS_LABEL[task.status] ?? task.status}</td>
                <td>{task.dueDate}</td>
                <td>{task.progress}%</td>
                <td>
                  {activeTaskId === task.id ? (
                    <span>
                      <input
                        aria-label={`跟进备注-${task.id}`}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                      />
                      <button type="button" onClick={() => void onFollow(task.id)}>
                        提交
                      </button>
                      <button type="button" onClick={() => setActiveTaskId(null)}>
                        取消
                      </button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setActiveTaskId(task.id)}>
                      跟进
                    </button>
                  )}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="management-task-route__pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default ManagementTaskRoutePage;
