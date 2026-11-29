import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type InspectionTaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';

export interface IncomingInspectionTask {
  id: string;
  taskNo: string;
  materialCode: string;
  materialName: string;
  supplierName: string;
  batchNo: string;
  quantity: number;
  unit: string;
  status: InspectionTaskStatus;
  receivedAt: string;
  inspector: string | null;
}

export interface PageQuery {
  page: number;
  pageSize: number;
  status?: InspectionTaskStatus;
  keyword?: string;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface IncomingInspectionQueueProps {
  client: ApiClient;
  onSelectTask?: (task: IncomingInspectionTask) => void;
}

export const INCOMING_INSPECTION_QUEUE_PATH = '/tnet/page/incomingInspectionQueue';

export const STATUS_LABELS: Record<InspectionTaskStatus, string> = {
  PENDING: '待检验',
  IN_PROGRESS: '检验中',
  COMPLETED: '已完成',
  REJECTED: '已驳回',
};

export class ValidationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
  }
}

export function validateQuery(input: PageQuery): PageQuery {
  if (!Number.isInteger(input.page) || input.page < 1) {
    throw new ValidationError('INVALID_PAGE', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(input.pageSize) || input.pageSize < 1 || input.pageSize > 200) {
    throw new ValidationError('INVALID_PAGE_SIZE', 'pageSize 必须为 1..200 的整数');
  }
  if (input.status !== undefined && !(input.status in STATUS_LABELS)) {
    throw new ValidationError('INVALID_STATUS', 'status 非法');
  }
  if (input.keyword !== undefined && input.keyword.length > 100) {
    throw new ValidationError('INVALID_KEYWORD', 'keyword 长度不能超过 100');
  }
  return input;
}

export async function fetchIncomingInspectionQueue(
  client: ApiClient,
  query: PageQuery,
): Promise<PageResult<IncomingInspectionTask>> {
  const valid = validateQuery(query);
  const params: Record<string, string | number | undefined> = {
    page: valid.page,
    pageSize: valid.pageSize,
  };
  if (valid.status !== undefined) params.status = valid.status;
  if (valid.keyword !== undefined && valid.keyword.trim() !== '') params.keyword = valid.keyword.trim();
  const result = await client.get<PageResult<IncomingInspectionTask>>(
    INCOMING_INSPECTION_QUEUE_PATH,
    params,
  );
  if (!result || !Array.isArray(result.items)) {
    throw new ValidationError('INVALID_RESPONSE', '服务端返回结构非法');
  }
  return result;
}

export function IncomingInspectionQueue(props: IncomingInspectionQueueProps): JSX.Element {
  const { client, onSelectTask } = props;
  const [items, setItems] = useState<IncomingInspectionTask[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);
  const [status, setStatus] = useState<InspectionTaskStatus | ''>('');
  const [keyword, setKeyword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query: PageQuery = { page, pageSize };
      if (status !== '') query.status = status;
      if (keyword.trim() !== '') query.keyword = keyword.trim();
      const result = await fetchIncomingInspectionQueue(client, query);
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败';
      setError(message);
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [client, page, pageSize, status, keyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div className="incoming-inspection-queue" data-testid="incoming-inspection-queue">
      <header className="iiq-header">
        <h2>来料检验任务</h2>
        <div className="iiq-filters">
          <select
            data-testid="iiq-status-filter"
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value as InspectionTaskStatus | '');
            }}
          >
            <option value="">全部状态</option>
            {(Object.keys(STATUS_LABELS) as InspectionTaskStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <input
            data-testid="iiq-keyword"
            placeholder="物料编码/名称/批次号"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <button
            type="button"
            data-testid="iiq-search"
            onClick={() => {
              setPage(1);
              void load();
            }}
          >
            查询
          </button>
        </div>
      </header>

      {error !== null ? (
        <div className="iiq-error" role="alert" data-testid="iiq-error">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div data-testid="iiq-loading">加载中…</div>
      ) : (
        <table className="iiq-table">
          <thead>
            <tr>
              <th>任务号</th>
              <th>物料编码</th>
              <th>物料名称</th>
              <th>供应商</th>
              <th>批次号</th>
              <th>数量</th>
              <th>状态</th>
              <th>检验员</th>
              <th>收货时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={10} data-testid="iiq-empty">
                  暂无来料检验任务
                </td>
              </tr>
            ) : (
              items.map((task) => (
                <tr key={task.id} data-testid={`iiq-row-${task.id}`}>
                  <td>{task.taskNo}</td>
                  <td>{task.materialCode}</td>
                  <td>{task.materialName}</td>
                  <td>{task.supplierName}</td>
                  <td>{task.batchNo}</td>
                  <td>
                    {task.quantity} {task.unit}
                  </td>
                  <td>{STATUS_LABELS[task.status]}</td>
                  <td>{task.inspector ?? '-'}</td>
                  <td>{task.receivedAt}</td>
                  <td>
                    <button
                      type="button"
                      data-testid={`iiq-select-${task.id}`}
                      onClick={() => onSelectTask?.(task)}
                    >
                      处理
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      <footer className="iiq-pager">
        <button
          type="button"
          data-testid="iiq-prev"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="iiq-page-info">
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          data-testid="iiq-next"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default IncomingInspectionQueue;
