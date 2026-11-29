import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-productionJourney
 * 生产任务跟进页面（模块 TNET / 域 page）
 *
 * 依赖约定：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API（通过注入的 apiClient 使用，不 mock）
 *  - T-D1-shell: desktop shell 提供 window 桥接（可选）
 *  - T-F1-workbench-home: 工作台首页入口
 *  - T-production.startExecution: 服务端启动执行接口
 */

export type ProductionTaskStatus =
  | 'pending'
  | 'running'
  | 'paused'
  | 'completed'
  | 'failed';

export interface ProductionTask {
  id: string;
  code: string;
  name: string;
  status: ProductionTaskStatus;
  progress: number;
  plannedQty: number;
  completedQty: number;
  owner: string;
  updatedAt: string;
}

export interface ProductionJourneyQuery {
  keyword?: string;
  status?: ProductionTaskStatus | 'all';
  page?: number;
  pageSize?: number;
}

export interface ProductionJourneyPage {
  items: ProductionTask[];
  total: number;
  page: number;
  pageSize: number;
}

export interface StartExecutionResult {
  taskId: string;
  executionId: string;
  startedAt: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface ApiClient {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface ProductionJourneyProps {
  apiClient: ApiClient;
  /** 可选：外部注入的初始查询条件 */
  initialQuery?: ProductionJourneyQuery;
  /** 可选：启动执行成功回调 */
  onExecutionStarted?: (result: StartExecutionResult) => void;
}

export const PRODUCTION_JOURNEY_ENDPOINT = '/api/tnet/page/productionJourney';
export const START_EXECUTION_ENDPOINT = '/api/production/startExecution';

export const STATUS_LABELS: Record<ProductionTaskStatus, string> = {
  pending: '待开始',
  running: '进行中',
  paused: '已暂停',
  completed: '已完成',
  failed: '异常',
};

export const STATUS_OPTIONS: Array<{ value: ProductionTaskStatus | 'all'; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'pending', label: STATUS_LABELS.pending },
  { value: 'running', label: STATUS_LABELS.running },
  { value: 'paused', label: STATUS_LABELS.paused },
  { value: 'completed', label: STATUS_LABELS.completed },
  { value: 'failed', label: STATUS_LABELS.failed },
];

const DEFAULT_PAGE_SIZE = 20;

export interface ValidationError {
  code: 'INVALID_QUERY' | 'INVALID_TASK_ID';
  message: string;
}

export class ProductionJourneyError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ProductionJourneyError';
    this.code = code;
  }
}

/** 入参校验：查询条件 */
export function validateQuery(query: ProductionJourneyQuery): ValidationError | null {
  if (query.page !== undefined && (!Number.isInteger(query.page) || query.page < 1)) {
    return { code: 'INVALID_QUERY', message: 'page 必须为 >= 1 的整数' };
  }
  if (
    query.pageSize !== undefined &&
    (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200)
  ) {
    return { code: 'INVALID_QUERY', message: 'pageSize 必须为 1~200 的整数' };
  }
  if (query.status !== undefined && query.status !== 'all') {
    const allowed: ProductionTaskStatus[] = ['pending', 'running', 'paused', 'completed', 'failed'];
    if (!allowed.includes(query.status)) {
      return { code: 'INVALID_QUERY', message: `非法状态: ${String(query.status)}` };
    }
  }
  if (query.keyword !== undefined && query.keyword.length > 100) {
    return { code: 'INVALID_QUERY', message: 'keyword 长度不能超过 100' };
  }
  return null;
}

/** 入参校验：任务 ID */
export function validateTaskId(taskId: string): ValidationError | null {
  if (typeof taskId !== 'string' || taskId.trim().length === 0) {
    return { code: 'INVALID_TASK_ID', message: 'taskId 不能为空' };
  }
  if (taskId.length > 64) {
    return { code: 'INVALID_TASK_ID', message: 'taskId 长度不能超过 64' };
  }
  return null;
}

/** 归一化查询参数 */
export function normalizeQuery(query: ProductionJourneyQuery): Required<ProductionJourneyQuery> {
  return {
    keyword: (query.keyword ?? '').trim(),
    status: query.status ?? 'all',
    page: query.page ?? 1,
    pageSize: query.pageSize ?? DEFAULT_PAGE_SIZE,
  };
}

/** 数据访问：拉取生产任务跟进分页数据（真 API） */
export async function fetchProductionJourney(
  apiClient: ApiClient,
  query: ProductionJourneyQuery,
): Promise<ProductionJourneyPage> {
  const err = validateQuery(query);
  if (err) {
    throw new ProductionJourneyError(err.code, err.message);
  }
  const normalized = normalizeQuery(query);
  const params: Record<string, unknown> = {
    page: normalized.page,
    pageSize: normalized.pageSize,
  };
  if (normalized.keyword) params.keyword = normalized.keyword;
  if (normalized.status !== 'all') params.status = normalized.status;

  const res = await apiClient.get<ProductionJourneyPage>(PRODUCTION_JOURNEY_ENDPOINT, params);
  if (!res || !Array.isArray(res.items)) {
    throw new ProductionJourneyError('BAD_RESPONSE', '生产任务跟进接口返回格式非法');
  }
  return {
    items: res.items,
    total: typeof res.total === 'number' ? res.total : res.items.length,
    page: typeof res.page === 'number' ? res.page : normalized.page,
    pageSize: typeof res.pageSize === 'number' ? res.pageSize : normalized.pageSize,
  };
}

/** 业务：启动执行（幂等由服务端保证，前端做重复点击保护） */
export async function startExecution(
  apiClient: ApiClient,
  taskId: string,
): Promise<StartExecutionResult> {
  const err = validateTaskId(taskId);
  if (err) {
    throw new ProductionJourneyError(err.code, err.message);
  }
  const res = await apiClient.post<StartExecutionResult>(START_EXECUTION_ENDPOINT, { taskId });
  if (!res || typeof res.executionId !== 'string' || res.executionId.length === 0) {
    throw new ProductionJourneyError('BAD_RESPONSE', '启动执行接口返回格式非法');
  }
  return res;
}

function formatPercent(progress: number): string {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  return `${clamped}%`;
}

export const ProductionJourney: React.FC<ProductionJourneyProps> = ({
  apiClient,
  initialQuery,
  onExecutionStarted,
}) => {
  const [keyword, setKeyword] = useState<string>(initialQuery?.keyword ?? '');
  const [status, setStatus] = useState<ProductionTaskStatus | 'all'>(initialQuery?.status ?? 'all');
  const [page, setPage] = useState<number>(initialQuery?.page ?? 1);
  const [pageSize] = useState<number>(initialQuery?.pageSize ?? DEFAULT_PAGE_SIZE);

  const [data, setData] = useState<ProductionJourneyPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);

  const query = useMemo<ProductionJourneyQuery>(
    () => ({ keyword, status, page, pageSize }),
    [keyword, status, page, pageSize],
  );

  const load = useCallback(async () => {
    const validation = validateQuery(query);
    if (validation) {
      setError(validation.message);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await fetchProductionJourney(apiClient, query);
      setData(result);
    } catch (e) {
      const message = e instanceof Error ? e.message : '加载生产任务跟进失败';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [apiClient, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleStart = useCallback(
    async (taskId: string) => {
      if (startingId !== null) return; // 防重复提交
      const validation = validateTaskId(taskId);
      if (validation) {
        setError(validation.message);
        return;
      }
      setStartingId(taskId);
      setError(null);
      try {
        const result = await startExecution(apiClient, taskId);
        onExecutionStarted?.(result);
        await load();
      } catch (e) {
        const message = e instanceof Error ? e.message : '启动执行失败';
        setError(message);
      } finally {
        setStartingId(null);
      }
    },
    [apiClient, load, onExecutionStarted, startingId],
  );

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="production-journey" data-testid="production-journey">
      <header className="production-journey__header">
        <h1 className="production-journey__title">生产任务跟进</h1>
        <div className="production-journey__filters">
          <input
            className="production-journey__keyword"
            data-testid="pj-keyword"
            type="text"
            placeholder="搜索任务编号 / 名称 / 负责人"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
          <select
            className="production-journey__status"
            data-testid="pj-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as ProductionTaskStatus | 'all');
              setPage(1);
            }}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            className="production-journey__refresh"
            data-testid="pj-refresh"
            type="button"
            onClick={() => void load()}
            disabled={loading}
          >
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>
      </header>

      {error ? (
        <div className="production-journey__error" data-testid="pj-error" role="alert">
          {error}
        </div>
      ) : null}

      <table className="production-journey__table" data-testid="pj-table">
        <thead>
          <tr>
            <th>任务编号</th>
            <th>任务名称</th>
            <th>状态</th>
            <th>进度</th>
            <th>计划/完成</th>
            <th>负责人</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((task) => (
              <tr key={task.id} data-testid={`pj-row-${task.id}`}>
                <td>{task.code}</td>
                <td>{task.name}</td>
                <td>
                  <span className={`pj-status pj-status--${task.status}`}>
                    {STATUS_LABELS[task.status] ?? task.status}
                  </span>
                </td>
                <td>
                  <div className="pj-progress" aria-label={`进度 ${formatPercent(task.progress)}`}>
                    <div
                      className="pj-progress__bar"
                      style={{ width: formatPercent(task.progress) }}
                    />
                    <span className="pj-progress__text">{formatPercent(task.progress)}</span>
                  </div>
                </td>
                <td>
                  {task.completedQty} / {task.plannedQty}
                </td>
                <td>{task.owner}</td>
                <td>{task.updatedAt}</td>
                <td>
                  <button
                    type="button"
                    data-testid={`pj-start-${task.id}`}
                    disabled={
                      startingId !== null ||
                      task.status === 'running' ||
                      task.status === 'completed'
                    }
                    onClick={() => void handleStart(task.id)}
                  >
                    {startingId === task.id ? '启动中…' : '启动执行'}
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={8} className="production-journey__empty" data-testid="pj-empty">
                {loading ? '加载中…' : '暂无生产任务'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="production-journey__pager">
        <button
          type="button"
          data-testid="pj-prev"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="pj-page-info">
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          data-testid="pj-next"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
};

export default ProductionJourney;
