import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.taskFilterRecoveryWorkspace
 * 待办任务与筛选恢复页面。
 *
 * 该页面负责：
 *  - 从真实 API 拉取待办任务列表（不 mock）
 *  - 支持按状态 / 关键字筛选
 *  - 将筛选条件持久化到 localStorage，并在页面重新进入时恢复
 *  - 提供筛选条件重置能力
 */

export type TaskStatus = 'pending' | 'in_progress' | 'done' | 'blocked';

export interface TaskItem {
  id: string;
  title: string;
  status: TaskStatus;
  assignee: string;
  updatedAt: string;
}

export interface TaskFilter {
  keyword: string;
  status: TaskStatus | 'all';
}

export interface TaskListResponse {
  items: TaskItem[];
  total: number;
}

export interface TaskFilterRecoveryWorkspaceProps {
  /** 类型化 HTTP 客户端（来自 T-D2-api-client），必须接真 API。 */
  apiClient: {
    get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  };
  /** 筛选条件持久化 key，默认 taskFilterRecoveryWorkspace.filter */
  storageKey?: string;
  /** 可注入的 storage，便于测试；默认 window.localStorage */
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
}

export const DEFAULT_FILTER: TaskFilter = { keyword: '', status: 'all' };
export const DEFAULT_STORAGE_KEY = 'taskFilterRecoveryWorkspace.filter';

const STATUS_OPTIONS: Array<{ value: TaskStatus | 'all'; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'pending', label: '待处理' },
  { value: 'in_progress', label: '进行中' },
  { value: 'done', label: '已完成' },
  { value: 'blocked', label: '已阻塞' },
];

const VALID_STATUS: ReadonlySet<string> = new Set(['all', 'pending', 'in_progress', 'done', 'blocked']);

/** 校验并规范化筛选条件；非法输入回退到默认值。 */
export function normalizeFilter(raw: unknown): TaskFilter {
  if (raw === null || typeof raw !== 'object') {
    return { ...DEFAULT_FILTER };
  }
  const obj = raw as Record<string, unknown>;
  const keyword = typeof obj.keyword === 'string' ? obj.keyword : '';
  const status = typeof obj.status === 'string' && VALID_STATUS.has(obj.status)
    ? (obj.status as TaskStatus | 'all')
    : 'all';
  return { keyword, status };
}

/** 从 storage 恢复筛选条件。 */
export function loadFilter(
  storage: Pick<Storage, 'getItem'> | undefined,
  storageKey: string,
): TaskFilter {
  if (!storage) return { ...DEFAULT_FILTER };
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return { ...DEFAULT_FILTER };
    return normalizeFilter(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_FILTER };
  }
}

/** 持久化筛选条件。 */
export function saveFilter(
  storage: Pick<Storage, 'setItem'> | undefined,
  storageKey: string,
  filter: TaskFilter,
): void {
  if (!storage) return;
  try {
    storage.setItem(storageKey, JSON.stringify(filter));
  } catch {
    // 存储不可用时静默降级，不影响主流程
  }
}

/** 根据筛选条件过滤任务（本地二次过滤，服务端已按条件返回时保持幂等）。 */
export function applyFilter(items: TaskItem[], filter: TaskFilter): TaskItem[] {
  const kw = filter.keyword.trim().toLowerCase();
  return items.filter((item) => {
    if (filter.status !== 'all' && item.status !== filter.status) return false;
    if (!kw) return true;
    return (
      item.title.toLowerCase().includes(kw) ||
      item.assignee.toLowerCase().includes(kw) ||
      item.id.toLowerCase().includes(kw)
    );
  });
}

function resolveStorage(
  injected: TaskFilterRecoveryWorkspaceProps['storage'],
): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined {
  if (injected) return injected;
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  return undefined;
}

export function TaskFilterRecoveryWorkspace(
  props: TaskFilterRecoveryWorkspaceProps,
): React.ReactElement {
  const { apiClient } = props;
  const storageKey = props.storageKey ?? DEFAULT_STORAGE_KEY;
  const storage = useMemo(() => resolveStorage(props.storage), [props.storage]);

  const [filter, setFilter] = useState<TaskFilter>(() => loadFilter(storage, storageKey));
  const [items, setItems] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [recovered, setRecovered] = useState<boolean>(false);

  // 首次挂载时标记筛选条件已恢复
  useEffect(() => {
    setRecovered(true);
  }, []);

  const fetchTasks = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const query: Record<string, string | number | undefined> = {};
      if (filter.status !== 'all') query.status = filter.status;
      if (filter.keyword.trim()) query.keyword = filter.keyword.trim();
      const res = await apiClient.get<TaskListResponse>('/api/tnet/tasks', query);
      if (!res || !Array.isArray(res.items)) {
        throw new Error('INVALID_RESPONSE');
      }
      setItems(res.items);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'UNKNOWN_ERROR';
      setError(message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [apiClient, filter.keyword, filter.status]);

  useEffect(() => {
    void fetchTasks();
  }, [fetchTasks]);

  const handleKeywordChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const next: TaskFilter = { ...filter, keyword: e.target.value };
      setFilter(next);
      saveFilter(storage, storageKey, next);
    },
    [filter, storage, storageKey],
  );

  const handleStatusChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const next: TaskFilter = { ...filter, status: e.target.value as TaskStatus | 'all' };
      setFilter(next);
      saveFilter(storage, storageKey, next);
    },
    [filter, storage, storageKey],
  );

  const handleReset = useCallback(() => {
    const next: TaskFilter = { ...DEFAULT_FILTER };
    setFilter(next);
    if (storage) {
      try {
        storage.removeItem(storageKey);
      } catch {
        // ignore
      }
    }
  }, [storage, storageKey]);

  const visibleItems = useMemo(() => applyFilter(items, filter), [items, filter]);

  return (
    <section className="task-filter-recovery-workspace" data-testid="task-filter-recovery-workspace">
      <header className="task-filter-recovery-workspace__header">
        <h1>待办任务与筛选恢复</h1>
        <span className="task-filter-recovery-workspace__recovered" data-testid="filter-recovered">
          {recovered ? '筛选条件已恢复' : '正在恢复筛选条件'}
        </span>
      </header>

      <div className="task-filter-recovery-workspace__filters">
        <label>
          关键字
          <input
            type="text"
            data-testid="filter-keyword"
            value={filter.keyword}
            placeholder="按标题 / 负责人 / ID 搜索"
            onChange={handleKeywordChange}
          />
        </label>
        <label>
          状态
          <select
            data-testid="filter-status"
            value={filter.status}
            onChange={handleStatusChange}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <button type="button" data-testid="filter-reset" onClick={handleReset}>
          重置筛选
        </button>
        <button type="button" data-testid="filter-refresh" onClick={() => void fetchTasks()}>
          刷新
        </button>
      </div>

      {loading && <p data-testid="task-loading">加载中…</p>}
      {error && (
        <p className="task-filter-recovery-workspace__error" data-testid="task-error">
          加载失败：{error}
        </p>
      )}

      {!loading && !error && visibleItems.length === 0 && (
        <p data-testid="task-empty">暂无符合条件的待办任务</p>
      )}

      {!loading && !error && visibleItems.length > 0 && (
        <ul className="task-filter-recovery-workspace__list" data-testid="task-list">
          {visibleItems.map((item) => (
            <li key={item.id} data-testid={`task-item-${item.id}`}>
              <span className="task-filter-recovery-workspace__title">{item.title}</span>
              <span className="task-filter-recovery-workspace__status">{item.status}</span>
              <span className="task-filter-recovery-workspace__assignee">{item.assignee}</span>
              <span className="task-filter-recovery-workspace__updated">{item.updatedAt}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default TaskFilterRecoveryWorkspace;
