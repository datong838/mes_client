import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.taskHandoffTimeline
 * 查看订单交接进展（TNET / page 域）
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 页面结构：订单交接进展时间线 + 状态筛选 + 刷新。
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游 API 约定对齐）
// ---------------------------------------------------------------------------

export type HandoffStatus = 'pending' | 'in_progress' | 'completed' | 'failed';

export interface HandoffTimelineNode {
  id: string;
  orderId: string;
  stage: string;
  status: HandoffStatus;
  operator: string;
  occurredAt: string;
  remark?: string;
}

export interface HandoffTimelineResponse {
  orderId: string;
  nodes: HandoffTimelineNode[];
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 注入）。 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

/** 页面错误码。 */
export type HandoffErrorCode =
  | 'INVALID_ORDER_ID'
  | 'INVALID_STATUS_FILTER'
  | 'FETCH_FAILED';

export interface HandoffError {
  code: HandoffErrorCode;
  message: string;
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

const ORDER_ID_PATTERN = /^[A-Za-z0-9_-]{4,64}$/;
const VALID_STATUS: readonly HandoffStatus[] = ['pending', 'in_progress', 'completed', 'failed'];

export function validateOrderId(orderId: string): HandoffError | null {
  if (typeof orderId !== 'string' || !ORDER_ID_PATTERN.test(orderId.trim())) {
    return { code: 'INVALID_ORDER_ID', message: '订单号格式非法（4-64 位字母/数字/下划线/中划线）' };
  }
  return null;
}

export function validateStatusFilter(filter: string): HandoffError | null {
  if (filter === 'all') return null;
  if (!VALID_STATUS.includes(filter as HandoffStatus)) {
    return { code: 'INVALID_STATUS_FILTER', message: `状态筛选非法：${filter}` };
  }
  return null;
}

// ---------------------------------------------------------------------------
// service / repo 层（合并于本文件）
// ---------------------------------------------------------------------------

export async function fetchHandoffTimeline(
  client: ApiClient,
  orderId: string,
): Promise<HandoffTimelineResponse> {
  const err = validateOrderId(orderId);
  if (err) throw err;
  try {
    const res = await client.get<HandoffTimelineResponse>(
      `/tnet/orders/${encodeURIComponent(orderId.trim())}/handoff-timeline`,
    );
    if (!res || !Array.isArray(res.nodes)) {
      throw { code: 'FETCH_FAILED', message: '接口返回结构非法' } as HandoffError;
    }
    return res;
  } catch (e) {
    if (e && typeof e === 'object' && 'code' in e) throw e as HandoffError;
    throw { code: 'FETCH_FAILED', message: '交接进展加载失败' } as HandoffError;
  }
}

export function filterNodes(
  nodes: readonly HandoffTimelineNode[],
  filter: string,
): HandoffTimelineNode[] {
  if (filter === 'all') return [...nodes];
  return nodes.filter((n) => n.status === filter);
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

const STATUS_LABEL: Record<HandoffStatus, string> = {
  pending: '待处理',
  in_progress: '进行中',
  completed: '已完成',
  failed: '失败',
};

const STATUS_COLOR: Record<HandoffStatus, string> = {
  pending: '#8c8c8c',
  in_progress: '#1677ff',
  completed: '#52c41a',
  failed: '#ff4d4f',
};

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface TaskHandoffTimelineProps {
  client: ApiClient;
  orderId: string;
  initialFilter?: string;
}

export function TaskHandoffTimeline(props: TaskHandoffTimelineProps): React.ReactElement {
  const { client, orderId, initialFilter = 'all' } = props;
  const [nodes, setNodes] = useState<HandoffTimelineNode[]>([]);
  const [filter, setFilter] = useState<string>(initialFilter);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<HandoffError | null>(null);

  const load = useCallback(async (): Promise<void> => {
    const orderErr = validateOrderId(orderId);
    if (orderErr) {
      setError(orderErr);
      setNodes([]);
      return;
    }
    const filterErr = validateStatusFilter(filter);
    if (filterErr) {
      setError(filterErr);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchHandoffTimeline(client, orderId);
      setNodes(res.nodes);
    } catch (e) {
      setError(e as HandoffError);
      setNodes([]);
    } finally {
      setLoading(false);
    }
  }, [client, orderId, filter]);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => filterNodes(nodes, filter), [nodes, filter]);

  return (
    <section
      className="task-handoff-timeline"
      data-testid="task-handoff-timeline"
      aria-label="订单交接进展"
    >
      <header className="task-handoff-timeline__header">
        <h2>订单交接进展</h2>
        <span className="task-handoff-timeline__order">订单号：{orderId}</span>
        <label className="task-handoff-timeline__filter">
          状态筛选
          <select
            data-testid="handoff-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">全部</option>
            <option value="pending">待处理</option>
            <option value="in_progress">进行中</option>
            <option value="completed">已完成</option>
            <option value="failed">失败</option>
          </select>
        </label>
        <button type="button" data-testid="handoff-refresh" onClick={() => void load()}>
          刷新
        </button>
      </header>

      {loading && <p data-testid="handoff-loading">加载中…</p>}

      {error && (
        <p data-testid="handoff-error" role="alert" style={{ color: STATUS_COLOR.failed }}>
          [{error.code}] {error.message}
        </p>
      )}

      {!loading && !error && visible.length === 0 && (
        <p data-testid="handoff-empty">暂无交接记录</p>
      )}

      {!loading && !error && visible.length > 0 && (
        <ol className="task-handoff-timeline__list" data-testid="handoff-list">
          {visible.map((node) => (
            <li
              key={node.id}
              className="task-handoff-timeline__item"
              data-testid={`handoff-node-${node.id}`}
              data-status={node.status}
            >
              <div className="task-handoff-timeline__stage">{node.stage}</div>
              <div className="task-handoff-timeline__meta">
                <span
                  className="task-handoff-timeline__status"
                  style={{ color: STATUS_COLOR[node.status] }}
                >
                  {STATUS_LABEL[node.status]}
                </span>
                <span className="task-handoff-timeline__operator">{node.operator}</span>
                <time dateTime={node.occurredAt}>{formatTime(node.occurredAt)}</time>
              </div>
              {node.remark && (
                <div className="task-handoff-timeline__remark">{node.remark}</div>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default TaskHandoffTimeline;
