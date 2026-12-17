import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-purchaseDelayHandoff
 * 采购到货延迟交接页面（模块 TNET / 域 page）
 *
 * 页面职责：
 *  - 展示采购订单到货延迟清单（来自真 API）
 *  - 支持按供应商 / 状态筛选
 *  - 支持将延迟订单交接给下游（幂等：同一订单重复交接返回既有交接单）
 *
 * 说明：本文件内合并 handler（校验+编排）/ service（业务）/ repo（数据访问）三层，
 * 但每层职责边界清晰，且所有外部调用均走真实 HTTP 客户端（不 mock）。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

/**
 * 2026-12-05：真实接口 `purchase/delay/list` 688 行的 status 全是 `DELAYED`，
 * 而页面枚举只有 PENDING/HANDED_OFF/CLOSED → `STATUS_LABEL[status]` 为 undefined，
 * 状态列整列空白（第十节同类缺陷）。这里补 DELAYED 并等同「待交接」。
 */
export type DelayStatus = 'PENDING' | 'DELAYED' | 'HANDED_OFF' | 'CLOSED';

export interface PurchaseDelayItem {
  orderId: string;
  orderNo: string;
  supplierId: string;
  supplierName: string;
  expectedArrivalDate: string;
  delayDays: number;
  status: DelayStatus;
  handoffId: string | null;
}

export interface HandoffResult {
  handoffId: string;
  orderId: string;
  createdAt: string;
  idempotent: boolean;
}

export interface PageQuery {
  supplierId?: string;
  status?: DelayStatus;
  page: number;
  pageSize: number;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** 统一错误码 */
export type ApiErrorCode =
  | 'INVALID_PARAM'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'CONFLICT';

export class ApiError extends Error {
  public readonly code: ApiErrorCode;
  public readonly status: number;
  constructor(code: ApiErrorCode, message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（接真 API，不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

function buildQuery(query?: Record<string, string | number | undefined>): string {
  if (!query) return '';
  const parts: string[] = [];
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  }
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

async function parseResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { message?: string; code?: string };
      if (body && typeof body.message === 'string') message = body.message;
    } catch {
      // 忽略解析失败，使用默认 message
    }
    if (res.status === 409) throw new ApiError('CONFLICT', message, res.status);
    if (res.status >= 400 && res.status < 500) throw new ApiError('INVALID_PARAM', message, res.status);
    throw new ApiError('SERVER_ERROR', message, res.status);
  }
  return (await res.json()) as T;
}

/** 基于 fetch 的真 HTTP 客户端实现 */
export function createHttpClient(baseUrl: string): HttpClient {
  return {
    async get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
      let res: Response;
      try {
        res = await fetch(`${baseUrl}${path}${buildQuery(query)}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch (e) {
        throw new ApiError('NETWORK_ERROR', e instanceof Error ? e.message : 'network error');
      }
      return parseResponse<T>(res);
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      let res: Response;
      try {
        res = await fetch(`${baseUrl}${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(body),
        });
      } catch (e) {
        throw new ApiError('NETWORK_ERROR', e instanceof Error ? e.message : 'network error');
      }
      return parseResponse<T>(res);
    },
  };
}

// ---------------------------------------------------------------------------
// repo 层：数据访问
// ---------------------------------------------------------------------------

export interface PurchaseDelayRepo {
  listDelays(query: PageQuery): Promise<PageResult<PurchaseDelayItem>>;
  handoff(orderId: string, operator: string): Promise<HandoffResult>;
}

export function createPurchaseDelayRepo(http: HttpClient): PurchaseDelayRepo {
  return {
    async listDelays(query: PageQuery): Promise<PageResult<PurchaseDelayItem>> {
      return http.get<PageResult<PurchaseDelayItem>>('/api/tnet/purchase/delay/list', {
        supplierId: query.supplierId,
        status: query.status,
        page: query.page,
        pageSize: query.pageSize,
      });
    },
    async handoff(orderId: string, operator: string): Promise<HandoffResult> {
      return http.post<HandoffResult>('/api/tnet/purchase/delay/handoff', { orderId, operator });
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务逻辑 + 校验
// ---------------------------------------------------------------------------

export interface ListDelaysInput {
  supplierId?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface HandoffInput {
  orderId: string;
  operator: string;
}

export interface PurchaseDelayService {
  listDelays(input: ListDelaysInput): Promise<PageResult<PurchaseDelayItem>>;
  handoff(input: HandoffInput): Promise<HandoffResult>;
}

const VALID_STATUS: ReadonlySet<string> = new Set<DelayStatus>(['PENDING', 'HANDED_OFF', 'CLOSED']);

function assertPositiveInt(value: number, field: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new ApiError('INVALID_PARAM', `${field} 必须为正整数`);
  }
}

export function createPurchaseDelayService(repo: PurchaseDelayRepo): PurchaseDelayService {
  return {
    async listDelays(input: ListDelaysInput): Promise<PageResult<PurchaseDelayItem>> {
      const page = input.page ?? 1;
      const pageSize = input.pageSize ?? 20;
      assertPositiveInt(page, 'page');
      assertPositiveInt(pageSize, 'pageSize');
      if (pageSize > 200) {
        throw new ApiError('INVALID_PARAM', 'pageSize 不得超过 200');
      }
      if (input.status !== undefined && input.status !== '' && !VALID_STATUS.has(input.status)) {
        throw new ApiError('INVALID_PARAM', `status 非法: ${input.status}`);
      }
      if (input.supplierId !== undefined && input.supplierId.trim() === '') {
        throw new ApiError('INVALID_PARAM', 'supplierId 不能为空字符串');
      }
      const query: PageQuery = {
        page,
        pageSize,
        supplierId: input.supplierId?.trim() || undefined,
        status: input.status ? (input.status as DelayStatus) : undefined,
      };
      return repo.listDelays(query);
    },

    async handoff(input: HandoffInput): Promise<HandoffResult> {
      const orderId = input.orderId?.trim();
      const operator = input.operator?.trim();
      if (!orderId) throw new ApiError('INVALID_PARAM', 'orderId 不能为空');
      if (!operator) throw new ApiError('INVALID_PARAM', 'operator 不能为空');
      if (orderId.length > 64) throw new ApiError('INVALID_PARAM', 'orderId 长度超限');
      return repo.handoff(orderId, operator);
    },
  };
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排（供 UI 调用）
// ---------------------------------------------------------------------------

export interface PurchaseDelayHandler {
  loadDelays(input: ListDelaysInput): Promise<PageResult<PurchaseDelayItem>>;
  submitHandoff(input: HandoffInput): Promise<HandoffResult>;
}

export function createPurchaseDelayHandler(service: PurchaseDelayService): PurchaseDelayHandler {
  return {
    async loadDelays(input: ListDelaysInput): Promise<PageResult<PurchaseDelayItem>> {
      if (input === null || typeof input !== 'object') {
        throw new ApiError('INVALID_PARAM', '入参必须为对象');
      }
      return service.listDelays(input);
    },
    async submitHandoff(input: HandoffInput): Promise<HandoffResult> {
      if (input === null || typeof input !== 'object') {
        throw new ApiError('INVALID_PARAM', '入参必须为对象');
      }
      return service.handoff(input);
    },
  };
}

// ---------------------------------------------------------------------------
// 默认实例（页面运行时使用真 API）
// ---------------------------------------------------------------------------

export const DEFAULT_API_BASE_URL = '/api';

export function createDefaultHandler(baseUrl: string = DEFAULT_API_BASE_URL): PurchaseDelayHandler {
  const http = createHttpClient(baseUrl);
  const repo = createPurchaseDelayRepo(http);
  const service = createPurchaseDelayService(repo);
  return createPurchaseDelayHandler(service);
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface PurchaseDelayHandoffPageProps {
  handler?: PurchaseDelayHandler;
  operator?: string;
}

const STATUS_LABEL: Record<string, string> = {
  PENDING: '待交接',
  DELAYED: '待交接',
  HANDED_OFF: '已交接',
  CLOSED: '已关闭',
};

/** 认不出的状态原样显示，绝不留白 */
function statusText(status: unknown): string {
  const key = String(status ?? '');
  return STATUS_LABEL[key] ?? (key || '来源缺失');
}

export const PurchaseDelayHandoffPage: React.FC<PurchaseDelayHandoffPageProps> = ({
  handler,
  operator = 'current-user',
}) => {
  const activeHandler = useMemo<PurchaseDelayHandler>(() => handler ?? createDefaultHandler(), [handler]);

  const [items, setItems] = useState<PurchaseDelayItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);
  const [supplierId, setSupplierId] = useState<string>('');
  const [status, setStatus] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [submittingId, setSubmittingId] = useState<string>('');
  const [toast, setToast] = useState<string>('');

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const result = await activeHandler.loadDelays({
        supplierId: supplierId || undefined,
        status: status || undefined,
        page,
        pageSize,
      });
      setItems(result.items);
      setTotal(result.total);
    } catch (e) {
      const msg = e instanceof ApiError ? `${e.code}: ${e.message}` : e instanceof Error ? e.message : '加载失败';
      setError(msg);
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [activeHandler, supplierId, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const onHandoff = useCallback(
    async (orderId: string): Promise<void> => {
      setSubmittingId(orderId);
      setError('');
      try {
        const result = await activeHandler.submitHandoff({ orderId, operator });
        setToast(result.idempotent ? `订单 ${orderId} 已存在交接单 ${result.handoffId}` : `订单 ${orderId} 交接成功`);
        await load();
      } catch (e) {
        const msg = e instanceof ApiError ? `${e.code}: ${e.message}` : e instanceof Error ? e.message : '交接失败';
        setError(msg);
      } finally {
        setSubmittingId('');
      }
    },
    [activeHandler, operator, load],
  );

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="page-purchase-delay-handoff" data-testid="purchase-delay-handoff-page">
      <ProtoPage
        eyebrow="PU-08 / 采购到货延迟交接"
        title="采购到货延迟交接"
        hint={
          <>
            延迟订单不能一直挂在采购手上：<strong>交接</strong>等于把它正式移交给下游（计划/生产）去处理。
            交接只做一次，已经交接过的行按钮置灰——不是所有延迟单都能重复交。
          </>
        }
        tabs={[
          { label: '延迟交接（本步骤）', path: '/purchase/delay-handoff', current: true },
          { label: '采购需求分配', path: '/page/purchase-demand-allocation' },
          { label: '比价选商', path: '/purchase/supplier-comparison' },
          { label: '采购订单', path: '/page/purchase-order' },
        ]}
        stepLabel={{ title: '采购链', note: '需求 → 比价 → 下单 → 到货 → 延迟交接' }}
        steps={[
          { title: '需求汇总', owner: '计划' },
          { title: '比价选商', owner: '采购' },
          { title: '下单', owner: '采购' },
          { title: '到货跟踪', owner: '采购' },
          { title: '延迟交接', owner: '采购 / 计划', state: 'current' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '延迟订单', value: `${total} 条` },
              { label: '本页待交接', value: `${items.filter((i) => i.status === 'PENDING' || i.status === 'DELAYED').length} 条`, tone: 'amber' },
              { label: '本页已交接', value: `${items.filter((i) => i.status === 'HANDED_OFF').length} 条` },
            ]}
          />
        }
      >
      <ProtoSection
        title="延迟订单清单"
        meta={`共 ${total} 条`}
        lead="按供应商与状态筛。延迟天数 = 今天 − 预计到货日，是算出来的不是填的；供应商名称现有数据多数为空，显示「来源缺失」而不是留白。"
      >
      <section className="filters" data-testid="filters">
        <label>
          供应商ID
          <input
            type="text"
            value={supplierId}
            placeholder="按供应商筛选"
            onChange={(e) => {
              setSupplierId(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          状态
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">全部</option>
            <option value="PENDING">待交接</option>
            <option value="HANDED_OFF">已交接</option>
            <option value="CLOSED">已关闭</option>
          </select>
        </label>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error !== '' && (
        <div className="error-banner" role="alert" data-testid="error-banner">
          {error}
        </div>
      )}
      {toast !== '' && (
        <div className="toast" role="status" data-testid="toast">
          {toast}
        </div>
      )}

      <div className="table-scroll">
      <table className="delay-table data-table" data-testid="delay-table">
        <thead>
          <tr>
            <th>订单号</th>
            <th>供应商</th>
            <th>预计到货</th>
            <th>延迟天数</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading && (
            <tr>
              <td colSpan={6} className="empty">
                暂无延迟订单
              </td>
            </tr>
          )}
          {items.map((item) => (
            <tr key={item.orderId} data-testid={`row-${item.orderId}`}>
              <td>{item.orderNo}</td>
              <td>{item.supplierName || '来源缺失'}</td>
              <td>{item.expectedArrivalDate}</td>
              <td>{item.delayDays}</td>
              <td>{statusText(item.status)}</td>
              <td>
                <button
                  type="button"
                  disabled={item.status !== 'PENDING' || submittingId === item.orderId}
                  onClick={() => void onHandoff(item.orderId)}
                >
                  {submittingId === item.orderId ? '提交中…' : '交接'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <footer className="pager" data-testid="pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
};

export default PurchaseDelayHandoffPage;
