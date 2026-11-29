import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.orderChangeHandoff
 * 订单变更交接 · 批次明细 页面
 *
 * 接真 API：通过上游 T-D2-api-client 的类型化 HTTP 客户端访问
 * cloud/server/src/order/applyApprovedChange 相关端点。
 * 本文件同时包含 handler（入参校验 + 编排）、service（业务）、repo（数据访问）三层，
 * 每层都有明确的输入校验与错误码。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface OrderChangeBatchItem {
  batchId: string;
  orderNo: string;
  skuCode: string;
  skuName: string;
  quantity: number;
  unit: string;
  changeType: 'ADD' | 'UPDATE' | 'CANCEL';
  status: 'PENDING' | 'HANDED_OVER' | 'REJECTED';
  handoffAt: string | null;
  operator: string;
}

export interface OrderChangeHandoffQuery {
  orderNo?: string;
  status?: OrderChangeBatchItem['status'];
  page: number;
  pageSize: number;
}

export interface OrderChangeHandoffPage {
  items: OrderChangeBatchItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface HandoffResult {
  batchId: string;
  status: OrderChangeBatchItem['status'];
  handoffAt: string;
}

/** 统一错误码 */
export type OrderChangeHandoffErrorCode =
  | 'INVALID_QUERY'
  | 'INVALID_BATCH_ID'
  | 'NETWORK_ERROR'
  | 'HTTP_ERROR'
  | 'INVALID_RESPONSE';

export class OrderChangeHandoffError extends Error {
  readonly code: OrderChangeHandoffErrorCode;
  readonly status?: number;

  constructor(code: OrderChangeHandoffErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'OrderChangeHandoffError';
    this.code = code;
    this.status = status;
  }
}

/** 类型化 HTTP 客户端（由上游 T-D2-api-client 提供实现，此处仅依赖接口） */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// repo 层：数据访问
// ---------------------------------------------------------------------------

export interface OrderChangeHandoffRepo {
  fetchPage(query: OrderChangeHandoffQuery): Promise<OrderChangeHandoffPage>;
  submitHandoff(batchId: string): Promise<HandoffResult>;
}

export function createOrderChangeHandoffRepo(http: TypedHttpClient): OrderChangeHandoffRepo {
  return {
    async fetchPage(query: OrderChangeHandoffQuery): Promise<OrderChangeHandoffPage> {
      try {
        const raw = await http.get<unknown>('/api/order/applyApprovedChange/batches', {
          orderNo: query.orderNo,
          status: query.status,
          page: query.page,
          pageSize: query.pageSize,
        });
        return parsePage(raw);
      } catch (err) {
        if (err instanceof OrderChangeHandoffError) {
          throw err;
        }
        throw new OrderChangeHandoffError(
          'NETWORK_ERROR',
          err instanceof Error ? err.message : '网络请求失败',
        );
      }
    },

    async submitHandoff(batchId: string): Promise<HandoffResult> {
      try {
        const raw = await http.post<unknown>('/api/order/applyApprovedChange/handoff', {
          batchId,
        });
        return parseHandoffResult(raw);
      } catch (err) {
        if (err instanceof OrderChangeHandoffError) {
          throw err;
        }
        throw new OrderChangeHandoffError(
          'NETWORK_ERROR',
          err instanceof Error ? err.message : '网络请求失败',
        );
      }
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parsePage(raw: unknown): OrderChangeHandoffPage {
  if (!isRecord(raw)) {
    throw new OrderChangeHandoffError('INVALID_RESPONSE', '响应格式非法：非对象');
  }
  const itemsRaw = raw.items;
  if (!Array.isArray(itemsRaw)) {
    throw new OrderChangeHandoffError('INVALID_RESPONSE', '响应格式非法：items 非数组');
  }
  const items: OrderChangeBatchItem[] = itemsRaw.map((item, index) => parseItem(item, index));
  const total = typeof raw.total === 'number' ? raw.total : items.length;
  const page = typeof raw.page === 'number' ? raw.page : 1;
  const pageSize = typeof raw.pageSize === 'number' ? raw.pageSize : items.length;
  return { items, total, page, pageSize };
}

function parseItem(raw: unknown, index: number): OrderChangeBatchItem {
  if (!isRecord(raw)) {
    throw new OrderChangeHandoffError('INVALID_RESPONSE', `第 ${index} 条批次明细格式非法`);
  }
  const changeType = raw.changeType;
  const status = raw.status;
  if (changeType !== 'ADD' && changeType !== 'UPDATE' && changeType !== 'CANCEL') {
    throw new OrderChangeHandoffError('INVALID_RESPONSE', `第 ${index} 条 changeType 非法`);
  }
  if (status !== 'PENDING' && status !== 'HANDED_OVER' && status !== 'REJECTED') {
    throw new OrderChangeHandoffError('INVALID_RESPONSE', `第 ${index} 条 status 非法`);
  }
  return {
    batchId: String(raw.batchId ?? ''),
    orderNo: String(raw.orderNo ?? ''),
    skuCode: String(raw.skuCode ?? ''),
    skuName: String(raw.skuName ?? ''),
    quantity: typeof raw.quantity === 'number' ? raw.quantity : 0,
    unit: String(raw.unit ?? ''),
    changeType,
    status,
    handoffAt: typeof raw.handoffAt === 'string' ? raw.handoffAt : null,
    operator: String(raw.operator ?? ''),
  };
}

function parseHandoffResult(raw: unknown): HandoffResult {
  if (!isRecord(raw)) {
    throw new OrderChangeHandoffError('INVALID_RESPONSE', '交接响应格式非法');
  }
  const status = raw.status;
  if (status !== 'PENDING' && status !== 'HANDED_OVER' && status !== 'REJECTED') {
    throw new OrderChangeHandoffError('INVALID_RESPONSE', '交接响应 status 非法');
  }
  return {
    batchId: String(raw.batchId ?? ''),
    status,
    handoffAt: typeof raw.handoffAt === 'string' ? raw.handoffAt : new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// service 层：业务逻辑
// ---------------------------------------------------------------------------

export interface OrderChangeHandoffService {
  loadPage(query: OrderChangeHandoffQuery): Promise<OrderChangeHandoffPage>;
  handoff(batchId: string): Promise<HandoffResult>;
}

export function createOrderChangeHandoffService(
  repo: OrderChangeHandoffRepo,
): OrderChangeHandoffService {
  return {
    async loadPage(query: OrderChangeHandoffQuery): Promise<OrderChangeHandoffPage> {
      const normalized = validateQuery(query);
      return repo.fetchPage(normalized);
    },

    async handoff(batchId: string): Promise<HandoffResult> {
      const id = validateBatchId(batchId);
      return repo.submitHandoff(id);
    },
  };
}

function validateQuery(query: OrderChangeHandoffQuery): OrderChangeHandoffQuery {
  if (!isRecord(query)) {
    throw new OrderChangeHandoffError('INVALID_QUERY', '查询参数非法：非对象');
  }
  const page = query.page;
  const pageSize = query.pageSize;
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
    throw new OrderChangeHandoffError('INVALID_QUERY', '查询参数非法：page 必须为正整数');
  }
  if (typeof pageSize !== 'number' || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new OrderChangeHandoffError('INVALID_QUERY', '查询参数非法：pageSize 必须在 1-200 之间');
  }
  if (query.orderNo !== undefined && typeof query.orderNo !== 'string') {
    throw new OrderChangeHandoffError('INVALID_QUERY', '查询参数非法：orderNo 必须为字符串');
  }
  if (
    query.status !== undefined &&
    query.status !== 'PENDING' &&
    query.status !== 'HANDED_OVER' &&
    query.status !== 'REJECTED'
  ) {
    throw new OrderChangeHandoffError('INVALID_QUERY', '查询参数非法：status 取值非法');
  }
  return {
    orderNo: query.orderNo?.trim() || undefined,
    status: query.status,
    page,
    pageSize,
  };
}

function validateBatchId(batchId: string): string {
  if (typeof batchId !== 'string' || batchId.trim().length === 0) {
    throw new OrderChangeHandoffError('INVALID_BATCH_ID', '批次 ID 非法：不能为空');
  }
  return batchId.trim();
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排
// ---------------------------------------------------------------------------

export interface OrderChangeHandoffHandler {
  handleLoad(query: OrderChangeHandoffQuery): Promise<OrderChangeHandoffPage>;
  handleHandoff(batchId: string): Promise<HandoffResult>;
}

export function createOrderChangeHandoffHandler(
  service: OrderChangeHandoffService,
): OrderChangeHandoffHandler {
  return {
    async handleLoad(query: OrderChangeHandoffQuery): Promise<OrderChangeHandoffPage> {
      try {
        return await service.loadPage(query);
      } catch (err) {
        throw normalizeError(err);
      }
    },
    async handleHandoff(batchId: string): Promise<HandoffResult> {
      try {
        return await service.handoff(batchId);
      } catch (err) {
        throw normalizeError(err);
      }
    },
  };
}

function normalizeError(err: unknown): OrderChangeHandoffError {
  if (err instanceof OrderChangeHandoffError) {
    return err;
  }
  return new OrderChangeHandoffError(
    'HTTP_ERROR',
    err instanceof Error ? err.message : '未知错误',
  );
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export const CHANGE_TYPE_LABEL: Record<OrderChangeBatchItem['changeType'], string> = {
  ADD: '新增',
  UPDATE: '变更',
  CANCEL: '取消',
};

export const STATUS_LABEL: Record<OrderChangeBatchItem['status'], string> = {
  PENDING: '待交接',
  HANDED_OVER: '已交接',
  REJECTED: '已驳回',
};

export function formatHandoffAt(value: string | null): string {
  if (!value) {
    return '-';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface OrderChangeHandoffPageProps {
  /** 由上游注入的类型化 HTTP 客户端（接真 API，不 mock） */
  http: TypedHttpClient;
  /** 初始订单号过滤条件 */
  initialOrderNo?: string;
}

export function OrderChangeHandoffPage(props: OrderChangeHandoffPageProps): React.ReactElement {
  const { http, initialOrderNo } = props;

  const handler = useMemo<OrderChangeHandoffHandler>(() => {
    const repo = createOrderChangeHandoffRepo(http);
    const service = createOrderChangeHandoffService(repo);
    return createOrderChangeHandoffHandler(service);
  }, [http]);

  const [orderNo, setOrderNo] = useState<string>(initialOrderNo ?? '');
  const [status, setStatus] = useState<OrderChangeBatchItem['status'] | ''>('');
  const [page, setPage] = useState<number>(1);
  const pageSize = 20;

  const [data, setData] = useState<OrderChangeHandoffPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await handler.handleLoad({
        orderNo: orderNo.trim() || undefined,
        status: status === '' ? undefined : status,
        page,
        pageSize,
      });
      setData(result);
    } catch (err) {
      const e = normalizeError(err);
      setError(`${e.code}: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }, [handler, orderNo, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const onHandoff = useCallback(
    async (batchId: string): Promise<void> => {
      setSubmittingId(batchId);
      setError(null);
      try {
        await handler.handleHandoff(batchId);
        await load();
      } catch (err) {
        const e = normalizeError(err);
        setError(`${e.code}: ${e.message}`);
      } finally {
        setSubmittingId(null);
      }
    },
    [handler, load],
  );

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="order-change-handoff-page" data-testid="order-change-handoff-page">
      <header className="order-change-handoff-header">
        <h1>订单变更交接 · 批次明细</h1>
      </header>

      <section className="order-change-handoff-filters">
        <label>
          订单号
          <input
            type="text"
            value={orderNo}
            placeholder="输入订单号"
            onChange={(e) => {
              setOrderNo(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          状态
          <select
            value={status}
            onChange={(e) => {
              const v = e.target.value;
              setStatus(v === '' ? '' : (v as OrderChangeBatchItem['status']));
              setPage(1);
            }}
          >
            <option value="">全部</option>
            <option value="PENDING">待交接</option>
            <option value="HANDED_OVER">已交接</option>
            <option value="REJECTED">已驳回</option>
          </select>
        </label>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="order-change-handoff-error" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}

      <table className="order-change-handoff-table">
        <thead>
          <tr>
            <th>批次号</th>
            <th>订单号</th>
            <th>SKU 编码</th>
            <th>SKU 名称</th>
            <th>数量</th>
            <th>变更类型</th>
            <th>状态</th>
            <th>交接时间</th>
            <th>操作人</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.batchId} data-testid={`row-${item.batchId}`}>
                <td>{item.batchId}</td>
                <td>{item.orderNo}</td>
                <td>{item.skuCode}</td>
                <td>{item.skuName}</td>
                <td>
                  {item.quantity} {item.unit}
                </td>
                <td>{CHANGE_TYPE_LABEL[item.changeType]}</td>
                <td>{STATUS_LABEL[item.status]}</td>
                <td>{formatHandoffAt(item.handoffAt)}</td>
                <td>{item.operator}</td>
                <td>
                  <button
                    type="button"
                    disabled={item.status !== 'PENDING' || submittingId === item.batchId}
                    onClick={() => void onHandoff(item.batchId)}
                  >
                    {submittingId === item.batchId ? '提交中…' : '交接'}
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={10} className="order-change-handoff-empty">
                {loading ? '加载中…' : '暂无批次明细'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="order-change-handoff-pager">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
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

export default OrderChangeHandoffPage;
