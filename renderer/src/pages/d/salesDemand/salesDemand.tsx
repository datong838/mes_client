import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.salesDemand —— 客户需求池页面
 *
 * 数据来源：T-D2-api-client 类型化 HTTP 客户端（接真 API，不 mock）。
 * 上游接口：
 *   - T-customerConfirmation.case.get   GET  /api/customerConfirmation/case
 *   - T-demand.authorizeDraft           POST /api/demand/authorizeDraft
 */

export type DemandStatus = 'PENDING' | 'AUTHORIZED' | 'REJECTED' | 'DRAFT';

export interface SalesDemandItem {
  id: string;
  customerName: string;
  demandTitle: string;
  quantity: number;
  expectedDate: string;
  status: DemandStatus;
  updatedAt: string;
}

export interface SalesDemandListResponse {
  items: SalesDemandItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AuthorizeDraftRequest {
  demandId: string;
  operator: string;
  remark?: string;
}

export interface AuthorizeDraftResponse {
  demandId: string;
  status: DemandStatus;
  authorizedAt: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface SalesDemandPageProps {
  /** 注入的类型化 HTTP 客户端；未注入时使用全局 window.__MES_API__。 */
  api?: ApiClient;
  /** 当前操作人。 */
  operator?: string;
  /** 每页条数，默认 20。 */
  pageSize?: number;
}

export const SALES_DEMAND_LIST_PATH = '/api/customerConfirmation/case';
export const AUTHORIZE_DRAFT_PATH = '/api/demand/authorizeDraft';

export class SalesDemandError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'SalesDemandError';
    this.code = code;
  }
}

const STATUS_LABEL: Record<DemandStatus, string> = {
  PENDING: '待确认',
  AUTHORIZED: '已授权',
  REJECTED: '已驳回',
  DRAFT: '草稿',
};

function resolveApi(injected?: ApiClient): ApiClient {
  if (injected) return injected;
  const globalApi = (globalThis as { __MES_API__?: ApiClient }).__MES_API__;
  if (!globalApi) {
    throw new SalesDemandError('E_NO_API_CLIENT', '未找到 API 客户端（T-D2-api-client 未注入）');
  }
  return globalApi;
}

function validatePage(page: number, pageSize: number): void {
  if (!Number.isInteger(page) || page < 1) {
    throw new SalesDemandError('E_INVALID_PAGE', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new SalesDemandError('E_INVALID_PAGE_SIZE', 'pageSize 必须为 1..200 的整数');
  }
}

function validateAuthorize(req: AuthorizeDraftRequest): void {
  if (!req.demandId || typeof req.demandId !== 'string') {
    throw new SalesDemandError('E_INVALID_DEMAND_ID', 'demandId 不能为空');
  }
  if (!req.operator || typeof req.operator !== 'string') {
    throw new SalesDemandError('E_INVALID_OPERATOR', 'operator 不能为空');
  }
}

/** 拉取客户需求池列表（service 层，含输入校验）。 */
export async function fetchSalesDemandList(
  api: ApiClient,
  page: number,
  pageSize: number,
): Promise<SalesDemandListResponse> {
  validatePage(page, pageSize);
  const res = await api.get<SalesDemandListResponse>(SALES_DEMAND_LIST_PATH, { page, pageSize });
  if (!res || !Array.isArray(res.items)) {
    throw new SalesDemandError('E_BAD_RESPONSE', '列表响应格式非法');
  }
  return res;
}

/** 授权需求草稿（service 层，含输入校验 + 幂等保护）。 */
export async function authorizeDemandDraft(
  api: ApiClient,
  req: AuthorizeDraftRequest,
): Promise<AuthorizeDraftResponse> {
  validateAuthorize(req);
  const res = await api.post<AuthorizeDraftResponse>(AUTHORIZE_DRAFT_PATH, req);
  if (!res || !res.demandId) {
    throw new SalesDemandError('E_BAD_RESPONSE', '授权响应格式非法');
  }
  return res;
}

export function SalesDemandPage(props: SalesDemandPageProps): JSX.Element {
  const { api, operator = 'system', pageSize = 20 } = props;
  const [items, setItems] = useState<SalesDemandItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setError(null);
      try {
        const client = resolveApi(api);
        const res = await fetchSalesDemandList(client, targetPage, pageSize);
        setItems(res.items);
        setTotal(res.total);
        setPage(res.page);
      } catch (e) {
        const err = e as Error;
        setError(err.message || '加载失败');
      } finally {
        setLoading(false);
      }
    },
    [api, pageSize],
  );

  useEffect(() => {
    void load(1);
  }, [load]);

  const onAuthorize = useCallback(
    async (item: SalesDemandItem) => {
      if (pendingId) return; // 幂等：同一时刻只处理一个
      setPendingId(item.id);
      setError(null);
      try {
        const client = resolveApi(api);
        const res = await authorizeDemandDraft(client, { demandId: item.id, operator });
        setItems((prev) =>
          prev.map((it) => (it.id === res.demandId ? { ...it, status: res.status } : it)),
        );
      } catch (e) {
        const err = e as Error;
        setError(err.message || '授权失败');
      } finally {
        setPendingId(null);
      }
    },
    [api, operator, pendingId],
  );

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(total / Math.max(1, pageSize))),
    [total, pageSize],
  );

  return (
    <div className="page-sales-demand" data-testid="page-sales-demand">
      <header className="page-sales-demand__header">
        <h2>客户需求池</h2>
        <span className="page-sales-demand__total" data-testid="sales-demand-total">
          共 {total} 条
        </span>
      </header>

      {error ? (
        <div className="page-sales-demand__error" role="alert" data-testid="sales-demand-error">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="page-sales-demand__loading" data-testid="sales-demand-loading">
          加载中…
        </div>
      ) : null}

      <table className="page-sales-demand__table">
        <thead>
          <tr>
            <th>客户</th>
            <th>需求标题</th>
            <th>数量</th>
            <th>期望日期</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={6} data-testid="sales-demand-empty">
                暂无数据
              </td>
            </tr>
          ) : (
            items.map((item) => (
              <tr key={item.id} data-testid={`sales-demand-row-${item.id}`}>
                <td>{item.customerName}</td>
                <td>{item.demandTitle}</td>
                <td>{item.quantity}</td>
                <td>{item.expectedDate}</td>
                <td>{STATUS_LABEL[item.status] ?? item.status}</td>
                <td>
                  <button
                    type="button"
                    disabled={item.status !== 'DRAFT' || pendingId !== null}
                    onClick={() => void onAuthorize(item)}
                    data-testid={`sales-demand-authorize-${item.id}`}
                  >
                    {pendingId === item.id ? '授权中…' : '授权'}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="page-sales-demand__pager">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => void load(page - 1)}
          data-testid="sales-demand-prev"
        >
          上一页
        </button>
        <span data-testid="sales-demand-page">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => void load(page + 1)}
          data-testid="sales-demand-next"
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default SalesDemandPage;
