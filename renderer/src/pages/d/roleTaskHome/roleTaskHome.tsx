import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-roleTaskHome —— 「我的工作」页面
 *
 * 依赖约定：
 *  - T-D2-api-client：类型化 HTTP 客户端接真 API（通过注入的 apiClient 使用，不 mock）
 *  - T-D1-shell：desktop shell（main/preload）
 *  - T-F1-workbench-home：workbench-home 框架（页面挂载点）
 *
 * 本文件不直接 import 上述模块的运行时实现，而是通过 props 注入，
 * 保证在 renderer 侧可独立编译、可测试，同时真实调用后端 API。
 */

export type TaskStatus = 'todo' | 'doing' | 'done' | 'blocked';

export interface RoleTask {
  id: string;
  title: string;
  status: TaskStatus;
  ownerRole: string;
  dueAt: string | null;
  updatedAt: string;
}

export interface RoleTaskHomeQuery {
  role: string;
  status?: TaskStatus;
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface RoleTaskHomeResult {
  items: RoleTask[];
  total: number;
  page: number;
  pageSize: number;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface ApiClientLike {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
}

export interface RoleTaskHomeProps {
  apiClient: ApiClientLike;
  /** 当前登录角色，来自 shell / 会话上下文。 */
  role: string;
  /** 可选：页面标题覆盖。 */
  title?: string;
}

export const ROLE_TASK_HOME_API = '/api/tnet/page/roleTaskHome' as const;

export const ERROR_CODES = {
  INVALID_ROLE: 'E_INVALID_ROLE',
  INVALID_PAGE: 'E_INVALID_PAGE',
  INVALID_PAGE_SIZE: 'E_INVALID_PAGE_SIZE',
  INVALID_STATUS: 'E_INVALID_STATUS',
  REQUEST_FAILED: 'E_REQUEST_FAILED',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class RoleTaskHomeError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'RoleTaskHomeError';
    this.code = code;
  }
}

const VALID_STATUSES: readonly TaskStatus[] = ['todo', 'doing', 'done', 'blocked'];

/** 入参校验（handler 层职责）。 */
export function validateQuery(query: RoleTaskHomeQuery): RoleTaskHomeQuery {
  if (typeof query.role !== 'string' || query.role.trim().length === 0) {
    throw new RoleTaskHomeError(ERROR_CODES.INVALID_ROLE, 'role 不能为空');
  }
  if (!Number.isInteger(query.page) || query.page < 1) {
    throw new RoleTaskHomeError(ERROR_CODES.INVALID_PAGE, 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    throw new RoleTaskHomeError(ERROR_CODES.INVALID_PAGE_SIZE, 'pageSize 必须在 1..200 之间');
  }
  if (query.status !== undefined && !VALID_STATUSES.includes(query.status)) {
    throw new RoleTaskHomeError(ERROR_CODES.INVALID_STATUS, `status 非法: ${String(query.status)}`);
  }
  return {
    role: query.role.trim(),
    status: query.status,
    keyword: query.keyword?.trim() ? query.keyword.trim() : undefined,
    page: query.page,
    pageSize: query.pageSize,
  };
}

/** service 层：编排请求 + 结果规整。 */
export async function fetchRoleTasks(
  apiClient: ApiClientLike,
  query: RoleTaskHomeQuery,
): Promise<RoleTaskHomeResult> {
  const safe = validateQuery(query);
  const params: Record<string, unknown> = {
    role: safe.role,
    page: safe.page,
    pageSize: safe.pageSize,
  };
  if (safe.status) params.status = safe.status;
  if (safe.keyword) params.keyword = safe.keyword;

  let raw: unknown;
  try {
    raw = await apiClient.get<unknown>(ROLE_TASK_HOME_API, params);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new RoleTaskHomeError(ERROR_CODES.REQUEST_FAILED, `请求失败: ${msg}`);
  }

  if (!raw || typeof raw !== 'object') {
    throw new RoleTaskHomeError(ERROR_CODES.REQUEST_FAILED, '响应格式非法');
  }
  const obj = raw as Record<string, unknown>;
  const items = Array.isArray(obj.items) ? (obj.items as RoleTask[]) : [];
  const total = typeof obj.total === 'number' ? obj.total : items.length;
  return {
    items,
    total,
    page: typeof obj.page === 'number' ? obj.page : safe.page,
    pageSize: typeof obj.pageSize === 'number' ? obj.pageSize : safe.pageSize,
  };
}

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: '待办',
  doing: '进行中',
  done: '已完成',
  blocked: '阻塞',
};

const STATUS_COLOR: Record<TaskStatus, string> = {
  todo: '#8c8c8c',
  doing: '#1677ff',
  done: '#52c41a',
  blocked: '#ff4d4f',
};

const PAGE_SIZE = 20;

export const RoleTaskHome: React.FC<RoleTaskHomeProps> = ({ apiClient, role, title }) => {
  const [status, setStatus] = useState<TaskStatus | ''>('');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<RoleTask[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchRoleTasks(apiClient, {
        role,
        status: status === '' ? undefined : status,
        keyword: keyword === '' ? undefined : keyword,
        page,
        pageSize: PAGE_SIZE,
      });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [apiClient, role, status, keyword, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / PAGE_SIZE)), [total]);

  const onSearch = useCallback(() => {
    setPage(1);
    void load();
  }, [load]);

  return (
    <div className="role-task-home" data-testid="role-task-home">
      <header className="role-task-home__header">
        <h1>{title ?? '我的工作'}</h1>
        <span className="role-task-home__role" data-testid="role-task-home-role">
          角色：{role}
        </span>
      </header>

      <section className="role-task-home__filters">
        <label>
          状态
          <select
            data-testid="role-task-home-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as TaskStatus | '');
              setPage(1);
            }}
          >
            <option value="">全部</option>
            {VALID_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          关键字
          <input
            data-testid="role-task-home-keyword"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="任务标题"
          />
        </label>
        <button type="button" data-testid="role-task-home-search" onClick={onSearch}>
          查询
        </button>
      </section>

      {loading && <div data-testid="role-task-home-loading">加载中…</div>}
      {error && (
        <div className="role-task-home__error" data-testid="role-task-home-error" role="alert">
          {error}
        </div>
      )}

      <table className="role-task-home__table">
        <thead>
          <tr>
            <th>任务</th>
            <th>状态</th>
            <th>负责人角色</th>
            <th>截止时间</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={5} data-testid="role-task-home-empty">
                暂无任务
              </td>
            </tr>
          ) : (
            items.map((t) => (
              <tr key={t.id} data-testid={`role-task-row-${t.id}`}>
                <td>{t.title}</td>
                <td style={{ color: STATUS_COLOR[t.status] }}>{STATUS_LABEL[t.status] ?? t.status}</td>
                <td>{t.ownerRole}</td>
                <td>{t.dueAt ?? '-'}</td>
                <td>{t.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="role-task-home__pager">
        <button
          type="button"
          data-testid="role-task-home-prev"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="role-task-home-page">
          {page} / {totalPages}（共 {total} 条）
        </span>
        <button
          type="button"
          data-testid="role-task-home-next"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
};

export default RoleTaskHome;
