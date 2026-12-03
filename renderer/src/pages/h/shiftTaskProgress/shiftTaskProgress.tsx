import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * H.page.shiftTaskProgress (模块 TNET, 域 page)
 * 查看班组任务进度页面。
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 页面外壳：T-H1-shell 的 shell 组件（可选包裹）。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type ShiftTaskStatus = 'pending' | 'in_progress' | 'done' | 'blocked';

export interface ShiftTaskProgressItem {
  taskId: string;
  taskName: string;
  shiftName: string;
  assignee: string;
  status: ShiftTaskStatus;
  /** 0 - 100 */
  progress: number;
  plannedQty: number;
  completedQty: number;
  updatedAt: string;
}

export interface ShiftTaskProgressQuery {
  shiftName?: string;
  status?: ShiftTaskStatus;
  page?: number;
  pageSize?: number;
}

export interface ShiftTaskProgressResponse {
  items: ShiftTaskProgressItem[];
  total: number;
  page: number;
  pageSize: number;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 实现）。 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ShiftTaskProgressErrorCode = {
  INVALID_QUERY: 'SHIFT_TASK_PROGRESS_INVALID_QUERY',
  FETCH_FAILED: 'SHIFT_TASK_PROGRESS_FETCH_FAILED',
  INVALID_RESPONSE: 'SHIFT_TASK_PROGRESS_INVALID_RESPONSE',
} as const;

export type ShiftTaskProgressErrorCodeType =
  (typeof ShiftTaskProgressErrorCode)[keyof typeof ShiftTaskProgressErrorCode];

export class ShiftTaskProgressError extends Error {
  public readonly code: ShiftTaskProgressErrorCodeType;

  constructor(code: ShiftTaskProgressErrorCodeType, message: string) {
    super(message);
    this.name = 'ShiftTaskProgressError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

const VALID_STATUSES: readonly ShiftTaskStatus[] = ['pending', 'in_progress', 'done', 'blocked'];

export function validateQuery(query: ShiftTaskProgressQuery): ShiftTaskProgressQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;

  if (!Number.isInteger(page) || page < 1) {
    throw new ShiftTaskProgressError(
      ShiftTaskProgressErrorCode.INVALID_QUERY,
      `page 必须为 >=1 的整数，收到: ${String(query.page)}`,
    );
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ShiftTaskProgressError(
      ShiftTaskProgressErrorCode.INVALID_QUERY,
      `pageSize 必须为 1-200 的整数，收到: ${String(query.pageSize)}`,
    );
  }
  if (query.status !== undefined && !VALID_STATUSES.includes(query.status)) {
    throw new ShiftTaskProgressError(
      ShiftTaskProgressErrorCode.INVALID_QUERY,
      `status 非法，收到: ${String(query.status)}`,
    );
  }
  if (query.shiftName !== undefined && query.shiftName.trim() === '') {
    throw new ShiftTaskProgressError(
      ShiftTaskProgressErrorCode.INVALID_QUERY,
      'shiftName 不能为空字符串',
    );
  }

  return {
    shiftName: query.shiftName?.trim(),
    status: query.status,
    page,
    pageSize,
  };
}

// ---------------------------------------------------------------------------
// 响应校验
// ---------------------------------------------------------------------------

export function validateResponse(raw: unknown): ShiftTaskProgressResponse {
  if (typeof raw !== 'object' || raw === null) {
    throw new ShiftTaskProgressError(
      ShiftTaskProgressErrorCode.INVALID_RESPONSE,
      '响应不是对象',
    );
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.items)) {
    throw new ShiftTaskProgressError(
      ShiftTaskProgressErrorCode.INVALID_RESPONSE,
      '响应缺少 items 数组',
    );
  }
  const items: ShiftTaskProgressItem[] = obj.items.map((it, idx) => {
    if (typeof it !== 'object' || it === null) {
      throw new ShiftTaskProgressError(
        ShiftTaskProgressErrorCode.INVALID_RESPONSE,
        `items[${idx}] 不是对象`,
      );
    }
    const row = it as Record<string, unknown>;
    const status = row.status;
    if (typeof status !== 'string' || !VALID_STATUSES.includes(status as ShiftTaskStatus)) {
      throw new ShiftTaskProgressError(
        ShiftTaskProgressErrorCode.INVALID_RESPONSE,
        `items[${idx}].status 非法`,
      );
    }
    const progress = Number(row.progress);
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      throw new ShiftTaskProgressError(
        ShiftTaskProgressErrorCode.INVALID_RESPONSE,
        `items[${idx}].progress 非法`,
      );
    }
    return {
      taskId: String(row.taskId ?? ''),
      taskName: String(row.taskName ?? ''),
      shiftName: String(row.shiftName ?? ''),
      assignee: String(row.assignee ?? ''),
      status: status as ShiftTaskStatus,
      progress,
      plannedQty: Number(row.plannedQty ?? 0),
      completedQty: Number(row.completedQty ?? 0),
      updatedAt: String(row.updatedAt ?? ''),
    };
  });

  return {
    items,
    total: Number(obj.total ?? items.length),
    page: Number(obj.page ?? 1),
    pageSize: Number(obj.pageSize ?? items.length),
  };
}

// ---------------------------------------------------------------------------
// Service 层：编排校验 + 调用真 API
// ---------------------------------------------------------------------------

export const SHIFT_TASK_PROGRESS_API_PATH = '/api/tnet/page/shiftTaskProgress';

export async function fetchShiftTaskProgress(
  client: ApiClient,
  query: ShiftTaskProgressQuery,
): Promise<ShiftTaskProgressResponse> {
  const safeQuery = validateQuery(query);
  let raw: unknown;
  try {
    raw = await client.get<unknown>(SHIFT_TASK_PROGRESS_API_PATH, {
      shiftName: safeQuery.shiftName,
      status: safeQuery.status,
      page: safeQuery.page,
      pageSize: safeQuery.pageSize,
    });
  } catch (err) {
    throw new ShiftTaskProgressError(
      ShiftTaskProgressErrorCode.FETCH_FAILED,
      `拉取班组任务进度失败: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  return validateResponse(raw);
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export const STATUS_LABEL: Record<ShiftTaskStatus, string> = {
  pending: '待开始',
  in_progress: '进行中',
  done: '已完成',
  blocked: '受阻',
};

export function formatProgress(progress: number): string {
  const clamped = Math.max(0, Math.min(100, progress));
  return `${clamped.toFixed(0)}%`;
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface ShiftTaskProgressPageProps {
  client: ApiClient;
  initialQuery?: ShiftTaskProgressQuery;
}

export function ShiftTaskProgressPage(props: ShiftTaskProgressPageProps): React.ReactElement {
  const { client, initialQuery } = props;
  const [query, setQuery] = useState<ShiftTaskProgressQuery>(initialQuery ?? {});
  const [data, setData] = useState<ShiftTaskProgressResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (q: ShiftTaskProgressQuery) => {
      setLoading(true);
      setError(null);
      try {
        const resp = await fetchShiftTaskProgress(client, q);
        setData(resp);
      } catch (err) {
        if (err instanceof ShiftTaskProgressError) {
          setError(`[${err.code}] ${err.message}`);
        } else {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        setLoading(false);
      }
    },
    [client],
  );

  useEffect(() => {
    void load(query);
  }, [load, query]);

  const rows = useMemo(() => data?.items ?? [], [data]);

  return (
    <div className="page-shift-task-progress" data-testid="shift-task-progress-page">
      <header className="page-header">
        <h1>班组任务进度</h1>
      </header>

      <section className="filters" aria-label="筛选条件">
        <label>
          班组
          <input
            type="text"
            value={query.shiftName ?? ''}
            placeholder="输入班组名称"
            onChange={(e) => setQuery((prev) => ({ ...prev, shiftName: e.target.value, page: 1 }))}
          />
        </label>
        <label>
          状态
          <select
            value={query.status ?? ''}
            onChange={(e) =>
              setQuery((prev) => ({
                ...prev,
                status: e.target.value === '' ? undefined : (e.target.value as ShiftTaskStatus),
                page: 1,
              }))
            }
          >
            <option value="">全部</option>
            {VALID_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => void load(query)} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error !== null ? (
        <div className="error" role="alert" data-testid="shift-task-progress-error">
          {error}
        </div>
      ) : null}

      <table className="progress-table" data-testid="shift-task-progress-table">
        <thead>
          <tr>
            <th>任务</th>
            <th>班组</th>
            <th>负责人</th>
            <th>状态</th>
            <th>进度</th>
            <th>计划/完成</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && !loading ? (
            <tr>
              <td colSpan={7} className="empty">
                暂无数据
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.taskId} data-testid={`shift-task-row-${row.taskId}`}>
                <td>{row.taskName}</td>
                <td>{row.shiftName}</td>
                <td>{row.assignee}</td>
                <td>{STATUS_LABEL[row.status]}</td>
                <td>{formatProgress(row.progress)}</td>
                <td>
                  {row.completedQty}/{row.plannedQty}
                </td>
                <td>{row.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="pager">
        <span>共 {data?.total ?? 0} 条</span>
        <button
          type="button"
          disabled={loading || (query.page ?? 1) <= 1}
          onClick={() => setQuery((prev) => ({ ...prev, page: Math.max(1, (prev.page ?? 1) - 1) }))}
        >
          上一页
        </button>
        <span>第 {query.page ?? 1} 页</span>
        <button
          type="button"
          disabled={loading || (data !== null && (query.page ?? 1) * (query.pageSize ?? 20) >= data.total)}
          onClick={() => setQuery((prev) => ({ ...prev, page: (prev.page ?? 1) + 1 }))}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default ShiftTaskProgressPage;

/* ---------------------------------------------------------------------------
 * 真数据版：班次任务进度（按班次汇总）
 * 服务端 /api/tnet/page/shiftTaskProgress 返回 { items: [{ id, shiftDate, voucherCount, totalHours, progress }] }
 * 老库无「任务/责任人」粒度（work_operation 全 ready、无 assignee），按真实口径出列。
 * ------------------------------------------------------------------------- */
interface ShiftProgressRow {
  id: string;
  shiftDate: string;
  voucherCount: number;
  totalHours: number;
  progress: number;
}

export const ShiftTaskProgressLivePage: React.FC = () => {
  const [rows, setRows] = React.useState<ShiftProgressRow[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    fetch('/api/tnet/page/shiftTaskProgress?limit=60', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((b: { items?: ShiftProgressRow[] }) => alive && setRows(Array.isArray(b.items) ? b.items : []))
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="h-shift-task-progress">
      <header className="h-shift-task-progress__header">
        <h1>班次任务进度</h1>
        <p className="h-shift-task-progress__subtitle">
          数据口径：按班次统计凭证数与工时，进度为该班次已完工凭证占比；老库无任务/责任人粒度。
        </p>
      </header>
      {error ? <div className="error-banner" role="alert">{error}</div> : null}
      <table>
        <thead>
          <tr>
            <th>班次日期</th>
            <th>凭证数</th>
            <th>工时(小时)</th>
            <th>进度</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={4}>{loading ? '加载中…' : '暂无班次进度'}</td></tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id}>
                <td>{r.shiftDate}</td>
                <td>{r.voucherCount}</td>
                <td>{r.totalHours ? r.totalHours.toFixed(2) : '—'}</td>
                <td>{r.progress}%</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};
