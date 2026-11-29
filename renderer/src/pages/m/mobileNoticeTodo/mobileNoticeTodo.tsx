import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * M.page.mobileNoticeTodo (模块 TNET, 域 page)
 * 移动端「通知待办」页面：拉取真实 API 的通知待办列表，支持筛选、标记已读、刷新。
 * 依赖：T-D2-api-client 类型化 HTTP 客户端（接真 API，不 mock）。
 */

export interface NoticeTodoItem {
  id: string;
  title: string;
  content: string;
  /** 通知类型：notice=通知, todo=待办 */
  type: 'notice' | 'todo';
  /** 是否已读 */
  read: boolean;
  /** 优先级，数字越大越紧急 */
  priority: number;
  /** ISO 时间字符串 */
  createdAt: string;
  /** 关联业务单据号，可选 */
  bizNo?: string;
}

export interface NoticeTodoListResult {
  items: NoticeTodoItem[];
  total: number;
}

export type NoticeTodoFilter = 'all' | 'notice' | 'todo' | 'unread';

export interface NoticeTodoApi {
  list(params: { filter: NoticeTodoFilter; page: number; pageSize: number }): Promise<NoticeTodoListResult>;
  markRead(id: string): Promise<void>;
}

export interface MobileNoticeTodoProps {
  /** 类型化 HTTP 客户端注入（来自 T-D2-api-client） */
  api: NoticeTodoApi;
  /** 每页条数，默认 20 */
  pageSize?: number;
}

export type LoadState = 'idle' | 'loading' | 'success' | 'error';

export interface MobileNoticeTodoState {
  state: LoadState;
  items: NoticeTodoItem[];
  total: number;
  error: string | null;
  filter: NoticeTodoFilter;
  page: number;
  pendingIds: string[];
}

export const FILTER_LABELS: Record<NoticeTodoFilter, string> = {
  all: '全部',
  notice: '通知',
  todo: '待办',
  unread: '未读',
};

export const FILTERS: NoticeTodoFilter[] = ['all', 'notice', 'todo', 'unread'];

/** 输入校验：filter 必须合法，page/pageSize 必须为正整数 */
export function validateListParams(params: {
  filter: NoticeTodoFilter;
  page: number;
  pageSize: number;
}): { ok: true } | { ok: false; code: string; message: string } {
  if (!FILTERS.includes(params.filter)) {
    return { ok: false, code: 'E_INVALID_FILTER', message: `非法的筛选条件: ${String(params.filter)}` };
  }
  if (!Number.isInteger(params.page) || params.page < 1) {
    return { ok: false, code: 'E_INVALID_PAGE', message: '页码必须为正整数' };
  }
  if (!Number.isInteger(params.pageSize) || params.pageSize < 1 || params.pageSize > 100) {
    return { ok: false, code: 'E_INVALID_PAGE_SIZE', message: '每页条数必须在 1-100 之间' };
  }
  return { ok: true };
}

/** 输入校验：id 必须为非空字符串 */
export function validateMarkRead(id: string): { ok: true } | { ok: false; code: string; message: string } {
  if (typeof id !== 'string' || id.trim().length === 0) {
    return { ok: false, code: 'E_INVALID_ID', message: '通知 id 不能为空' };
  }
  return { ok: true };
}

/** 幂等：已读项再次标记直接跳过 */
export function isAlreadyRead(items: NoticeTodoItem[], id: string): boolean {
  const target = items.find((it) => it.id === id);
  return target ? target.read : false;
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number): string => (n < 10 ? `0${n}` : String(n));
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function MobileNoticeTodo(props: MobileNoticeTodoProps): React.ReactElement {
  const { api, pageSize = 20 } = props;
  const [state, setState] = useState<MobileNoticeTodoState>({
    state: 'idle',
    items: [],
    total: 0,
    error: null,
    filter: 'all',
    page: 1,
    pendingIds: [],
  });

  const load = useCallback(
    async (filter: NoticeTodoFilter, page: number): Promise<void> => {
      const check = validateListParams({ filter, page, pageSize });
      if (!check.ok) {
        setState((prev) => ({ ...prev, state: 'error', error: `${check.code}: ${check.message}` }));
        return;
      }
      setState((prev) => ({ ...prev, state: 'loading', error: null, filter, page }));
      try {
        const result = await api.list({ filter, page, pageSize });
        setState((prev) => ({
          ...prev,
          state: 'success',
          items: result.items,
          total: result.total,
          error: null,
        }));
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setState((prev) => ({ ...prev, state: 'error', error: message }));
      }
    },
    [api, pageSize],
  );

  useEffect(() => {
    void load('all', 1);
  }, [load]);

  const handleFilter = useCallback(
    (filter: NoticeTodoFilter): void => {
      void load(filter, 1);
    },
    [load],
  );

  const handleMarkRead = useCallback(
    async (id: string): Promise<void> => {
      const check = validateMarkRead(id);
      if (!check.ok) {
        setState((prev) => ({ ...prev, error: `${check.code}: ${check.message}` }));
        return;
      }
      if (isAlreadyRead(state.items, id)) {
        return;
      }
      if (state.pendingIds.includes(id)) {
        return;
      }
      setState((prev) => ({ ...prev, pendingIds: [...prev.pendingIds, id] }));
      try {
        await api.markRead(id);
        setState((prev) => ({
          ...prev,
          items: prev.items.map((it) => (it.id === id ? { ...it, read: true } : it)),
          pendingIds: prev.pendingIds.filter((pid) => pid !== id),
        }));
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setState((prev) => ({
          ...prev,
          error: message,
          pendingIds: prev.pendingIds.filter((pid) => pid !== id),
        }));
      }
    },
    [api, state.items, state.pendingIds],
  );

  const unreadCount = useMemo(() => state.items.filter((it) => !it.read).length, [state.items]);

  return (
    <div className="m-page m-notice-todo" data-testid="mobile-notice-todo">
      <header className="m-notice-todo__header">
        <h1 className="m-notice-todo__title">通知待办</h1>
        <span className="m-notice-todo__unread" data-testid="unread-count">
          未读 {unreadCount}
        </span>
      </header>

      <nav className="m-notice-todo__filters" role="tablist">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={state.filter === f}
            className={`m-notice-todo__filter${state.filter === f ? ' is-active' : ''}`}
            data-testid={`filter-${f}`}
            onClick={() => handleFilter(f)}
          >
            {FILTER_LABELS[f]}
          </button>
        ))}
      </nav>

      {state.state === 'loading' && (
        <div className="m-notice-todo__loading" data-testid="loading">
          加载中…
        </div>
      )}

      {state.state === 'error' && (
        <div className="m-notice-todo__error" role="alert" data-testid="error">
          {state.error}
          <button type="button" onClick={() => void load(state.filter, state.page)}>
            重试
          </button>
        </div>
      )}

      {state.state === 'success' && state.items.length === 0 && (
        <div className="m-notice-todo__empty" data-testid="empty">
          暂无通知待办
        </div>
      )}

      <ul className="m-notice-todo__list" data-testid="list">
        {state.items.map((item) => (
          <li
            key={item.id}
            className={`m-notice-todo__item${item.read ? ' is-read' : ''}`}
            data-testid={`item-${item.id}`}
          >
            <div className="m-notice-todo__item-head">
              <span className={`m-notice-todo__badge m-notice-todo__badge--${item.type}`}>
                {item.type === 'todo' ? '待办' : '通知'}
              </span>
              <span className="m-notice-todo__item-title">{item.title}</span>
              {!item.read && <span className="m-notice-todo__dot" aria-label="未读" />}
            </div>
            <p className="m-notice-todo__item-content">{item.content}</p>
            <div className="m-notice-todo__item-foot">
              <span className="m-notice-todo__time">{formatTime(item.createdAt)}</span>
              {item.bizNo && <span className="m-notice-todo__biz">{item.bizNo}</span>}
              {!item.read && (
                <button
                  type="button"
                  className="m-notice-todo__read-btn"
                  data-testid={`mark-read-${item.id}`}
                  disabled={state.pendingIds.includes(item.id)}
                  onClick={() => void handleMarkRead(item.id)}
                >
                  {state.pendingIds.includes(item.id) ? '处理中…' : '标记已读'}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <footer className="m-notice-todo__footer">
        <span data-testid="total">共 {state.total} 条</span>
        <button
          type="button"
          className="m-notice-todo__refresh"
          data-testid="refresh"
          onClick={() => void load(state.filter, state.page)}
        >
          刷新
        </button>
      </footer>
    </div>
  );
}

export default MobileNoticeTodo;
