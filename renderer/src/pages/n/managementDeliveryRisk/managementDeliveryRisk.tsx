import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type DeliveryRiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface DeliveryRiskItem {
  id: string;
  orderNo: string;
  customerName: string;
  shipmentNo: string;
  plannedDeliveryDate: string;
  riskLevel: DeliveryRiskLevel;
  riskReason: string;
  owner: string;
  followUpStatus: 'pending' | 'following' | 'resolved';
  lastUpdatedAt: string;
}

export interface DeliveryRiskListResponse {
  items: DeliveryRiskItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DeliveryRiskQuery {
  keyword?: string;
  riskLevel?: DeliveryRiskLevel | 'all';
  followUpStatus?: DeliveryRiskItem['followUpStatus'] | 'all';
  page: number;
  pageSize: number;
}

export interface DeliveryRiskApiClient {
  listDeliveryRisks(query: DeliveryRiskQuery): Promise<DeliveryRiskListResponse>;
  updateFollowUpStatus(id: string, status: DeliveryRiskItem['followUpStatus']): Promise<DeliveryRiskItem>;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class DeliveryRiskApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'DeliveryRiskApiError';
    this.code = code;
  }
}

const RISK_LEVEL_LABEL: Record<DeliveryRiskLevel, string> = {
  low: '低',
  medium: '中',
  high: '高',
  critical: '严重',
};

const FOLLOW_UP_LABEL: Record<DeliveryRiskItem['followUpStatus'], string> = {
  pending: '待跟进',
  following: '跟进中',
  resolved: '已解决',
};

const RISK_LEVEL_ORDER: DeliveryRiskLevel[] = ['critical', 'high', 'medium', 'low'];

function isRiskLevel(value: unknown): value is DeliveryRiskLevel {
  return value === 'low' || value === 'medium' || value === 'high' || value === 'critical';
}

function isFollowUpStatus(value: unknown): value is DeliveryRiskItem['followUpStatus'] {
  return value === 'pending' || value === 'following' || value === 'resolved';
}

export function validateQuery(input: unknown): DeliveryRiskQuery {
  if (typeof input !== 'object' || input === null) {
    throw new DeliveryRiskApiError('E_INVALID_QUERY', '查询参数必须为对象');
  }
  const raw = input as Record<string, unknown>;
  const page = typeof raw.page === 'number' ? raw.page : Number(raw.page);
  const pageSize = typeof raw.pageSize === 'number' ? raw.pageSize : Number(raw.pageSize);
  if (!Number.isInteger(page) || page < 1) {
    throw new DeliveryRiskApiError('E_INVALID_PAGE', 'page 必须为大于等于 1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new DeliveryRiskApiError('E_INVALID_PAGE_SIZE', 'pageSize 必须为 1-200 的整数');
  }
  const keyword = typeof raw.keyword === 'string' ? raw.keyword.trim() : '';
  const riskLevel = raw.riskLevel === undefined || raw.riskLevel === 'all' ? 'all' : raw.riskLevel;
  if (riskLevel !== 'all' && !isRiskLevel(riskLevel)) {
    throw new DeliveryRiskApiError('E_INVALID_RISK_LEVEL', 'riskLevel 取值非法');
  }
  const followUpStatus =
    raw.followUpStatus === undefined || raw.followUpStatus === 'all' ? 'all' : raw.followUpStatus;
  if (followUpStatus !== 'all' && !isFollowUpStatus(followUpStatus)) {
    throw new DeliveryRiskApiError('E_INVALID_FOLLOW_UP_STATUS', 'followUpStatus 取值非法');
  }
  return { keyword, riskLevel, followUpStatus, page, pageSize };
}

export function validateFollowUpUpdate(input: unknown): { id: string; status: DeliveryRiskItem['followUpStatus'] } {
  if (typeof input !== 'object' || input === null) {
    throw new DeliveryRiskApiError('E_INVALID_UPDATE', '更新参数必须为对象');
  }
  const raw = input as Record<string, unknown>;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    throw new DeliveryRiskApiError('E_INVALID_ID', 'id 不能为空');
  }
  if (!isFollowUpStatus(raw.status)) {
    throw new DeliveryRiskApiError('E_INVALID_STATUS', 'status 取值非法');
  }
  return { id: raw.id.trim(), status: raw.status };
}

export function sortByRisk(items: DeliveryRiskItem[]): DeliveryRiskItem[] {
  return [...items].sort((a, b) => {
    const diff = RISK_LEVEL_ORDER.indexOf(a.riskLevel) - RISK_LEVEL_ORDER.indexOf(b.riskLevel);
    if (diff !== 0) return diff;
    return a.plannedDeliveryDate.localeCompare(b.plannedDeliveryDate);
  });
}

export function createHttpDeliveryRiskClient(baseUrl: string, fetcher: typeof fetch = fetch): DeliveryRiskApiClient {
  const root = baseUrl.replace(/\/+$/, '');
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetcher(`${root}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
    const text = await res.text();
    let body: unknown = null;
    if (text.length > 0) {
      try {
        body = JSON.parse(text);
      } catch {
        throw new DeliveryRiskApiError('E_BAD_RESPONSE', '响应不是合法 JSON');
      }
    }
    if (!res.ok) {
      const err = body as Partial<ApiErrorShape> | null;
      throw new DeliveryRiskApiError(err?.code ?? `E_HTTP_${res.status}`, err?.message ?? '请求失败');
    }
    return body as T;
  }
  return {
    async listDeliveryRisks(query: DeliveryRiskQuery): Promise<DeliveryRiskListResponse> {
      const q = validateQuery(query);
      const params = new URLSearchParams();
      params.set('page', String(q.page));
      params.set('pageSize', String(q.pageSize));
      if (q.keyword) params.set('keyword', q.keyword);
      if (q.riskLevel && q.riskLevel !== 'all') params.set('riskLevel', q.riskLevel);
      if (q.followUpStatus && q.followUpStatus !== 'all') params.set('followUpStatus', q.followUpStatus);
      return request<DeliveryRiskListResponse>(`/delivery/risks?${params.toString()}`);
    },
    async updateFollowUpStatus(id: string, status: DeliveryRiskItem['followUpStatus']): Promise<DeliveryRiskItem> {
      const payload = validateFollowUpUpdate({ id, status });
      return request<DeliveryRiskItem>(`/delivery/risks/${encodeURIComponent(payload.id)}/follow-up`, {
        method: 'POST',
        body: JSON.stringify({ status: payload.status }),
      });
    },
  };
}

export interface ManagementDeliveryRiskProps {
  client: DeliveryRiskApiClient;
  pageSize?: number;
}

export function ManagementDeliveryRisk({ client, pageSize = 20 }: ManagementDeliveryRiskProps): React.ReactElement {
  const [keyword, setKeyword] = useState('');
  const [riskLevel, setRiskLevel] = useState<DeliveryRiskLevel | 'all'>('all');
  const [followUpStatus, setFollowUpStatus] = useState<DeliveryRiskItem['followUpStatus'] | 'all'>('all');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<DeliveryRiskItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = validateQuery({ keyword, riskLevel, followUpStatus, page, pageSize });
      const res = await client.listDeliveryRisks(query);
      setItems(sortByRisk(res.items));
      setTotal(res.total);
    } catch (e) {
      const err = e as Partial<DeliveryRiskApiError>;
      setError(err.message ?? '加载交付风险失败');
    } finally {
      setLoading(false);
    }
  }, [client, keyword, riskLevel, followUpStatus, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const onUpdateStatus = useCallback(
    async (item: DeliveryRiskItem, next: DeliveryRiskItem['followUpStatus']) => {
      if (pendingId !== null) return;
      setPendingId(item.id);
      setError(null);
      try {
        const updated = await client.updateFollowUpStatus(item.id, next);
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      } catch (e) {
        const err = e as Partial<DeliveryRiskApiError>;
        setError(err.message ?? '更新跟进状态失败');
      } finally {
        setPendingId(null);
      }
    },
    [client, pendingId],
  );

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div className="management-delivery-risk" data-testid="management-delivery-risk">
      <header className="mdr-header">
        <h1>订单交付风险跟进</h1>
        <span className="mdr-total" data-testid="mdr-total">
          共 {total} 条风险
        </span>
      </header>

      <section className="mdr-filters">
        <input
          aria-label="关键字"
          placeholder="订单号 / 客户 / 发运单号"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="风险等级"
          value={riskLevel}
          onChange={(e) => {
            setRiskLevel(e.target.value as DeliveryRiskLevel | 'all');
            setPage(1);
          }}
        >
          <option value="all">全部等级</option>
          {RISK_LEVEL_ORDER.map((lv) => (
            <option key={lv} value={lv}>
              {RISK_LEVEL_LABEL[lv]}
            </option>
          ))}
        </select>
        <select
          aria-label="跟进状态"
          value={followUpStatus}
          onChange={(e) => {
            setFollowUpStatus(e.target.value as DeliveryRiskItem['followUpStatus'] | 'all');
            setPage(1);
          }}
        >
          <option value="all">全部状态</option>
          <option value="pending">待跟进</option>
          <option value="following">跟进中</option>
          <option value="resolved">已解决</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          刷新
        </button>
      </section>

      {error !== null && (
        <div className="mdr-error" role="alert" data-testid="mdr-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mdr-loading">加载中…</div>
      ) : items.length === 0 ? (
        <div className="mdr-empty" data-testid="mdr-empty">
          暂无交付风险
        </div>
      ) : (
        <table className="mdr-table">
          <thead>
            <tr>
              <th>订单号</th>
              <th>客户</th>
              <th>发运单号</th>
              <th>计划交付</th>
              <th>风险等级</th>
              <th>风险原因</th>
              <th>负责人</th>
              <th>跟进状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} data-testid={`mdr-row-${item.id}`}>
                <td>{item.orderNo}</td>
                <td>{item.customerName}</td>
                <td>{item.shipmentNo}</td>
                <td>{item.plannedDeliveryDate}</td>
                <td className={`mdr-risk mdr-risk-${item.riskLevel}`}>{RISK_LEVEL_LABEL[item.riskLevel]}</td>
                <td>{item.riskReason}</td>
                <td>{item.owner}</td>
                <td>{FOLLOW_UP_LABEL[item.followUpStatus]}</td>
                <td>
                  <select
                    aria-label={`更新跟进状态-${item.orderNo}`}
                    value={item.followUpStatus}
                    disabled={pendingId === item.id}
                    onChange={(e) => {
                      const next = e.target.value;
                      if (isFollowUpStatus(next)) {
                        void onUpdateStatus(item, next);
                      }
                    }}
                  >
                    <option value="pending">待跟进</option>
                    <option value="following">跟进中</option>
                    <option value="resolved">已解决</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <footer className="mdr-pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span data-testid="mdr-page">
          第 {page} / {totalPages} 页
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default ManagementDeliveryRisk;
