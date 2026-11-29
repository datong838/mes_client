import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface CustomerEngineeringConfirmation {
  id: string;
  customerCode: string;
  customerName: string;
  projectCode: string;
  projectName: string;
  bomRevisionId: string;
  bomRevisionCode: string;
  status: 'PENDING' | 'CONFIRMED' | 'REJECTED';
  requestedBy: string;
  requestedAt: string;
  confirmedBy: string | null;
  confirmedAt: string | null;
  remark: string;
}

export interface CustomerEngineeringListResult {
  items: CustomerEngineeringConfirmation[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CustomerEngineeringQuery {
  keyword?: string;
  status?: 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'ALL';
  page?: number;
  pageSize?: number;
}

export interface ConfirmPayload {
  id: string;
  decision: 'CONFIRMED' | 'REJECTED';
  remark?: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

export interface HttpClientLike {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
}

const API_BASE = '/api/tnet/customer-engineering';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new ApiError('INVALID_RESPONSE', `字段 ${field} 类型非法`);
  }
  return value;
}

function asNullableString(value: unknown, field: string): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return asString(value, field);
}

function asStatus(value: unknown): CustomerEngineeringConfirmation['status'] {
  if (value === 'PENDING' || value === 'CONFIRMED' || value === 'REJECTED') {
    return value;
  }
  throw new ApiError('INVALID_RESPONSE', '字段 status 取值非法');
}

function parseItem(raw: unknown): CustomerEngineeringConfirmation {
  if (!isRecord(raw)) {
    throw new ApiError('INVALID_RESPONSE', '列表项不是对象');
  }
  return {
    id: asString(raw.id, 'id'),
    customerCode: asString(raw.customerCode, 'customerCode'),
    customerName: asString(raw.customerName, 'customerName'),
    projectCode: asString(raw.projectCode, 'projectCode'),
    projectName: asString(raw.projectName, 'projectName'),
    bomRevisionId: asString(raw.bomRevisionId, 'bomRevisionId'),
    bomRevisionCode: asString(raw.bomRevisionCode, 'bomRevisionCode'),
    status: asStatus(raw.status),
    requestedBy: asString(raw.requestedBy, 'requestedBy'),
    requestedAt: asString(raw.requestedAt, 'requestedAt'),
    confirmedBy: asNullableString(raw.confirmedBy, 'confirmedBy'),
    confirmedAt: asNullableString(raw.confirmedAt, 'confirmedAt'),
    remark: typeof raw.remark === 'string' ? raw.remark : '',
  };
}

function parseListResult(raw: unknown): CustomerEngineeringListResult {
  if (!isRecord(raw)) {
    throw new ApiError('INVALID_RESPONSE', '列表响应不是对象');
  }
  const itemsRaw = raw.items;
  if (!Array.isArray(itemsRaw)) {
    throw new ApiError('INVALID_RESPONSE', '字段 items 不是数组');
  }
  const total = typeof raw.total === 'number' ? raw.total : itemsRaw.length;
  const page = typeof raw.page === 'number' ? raw.page : 1;
  const pageSize = typeof raw.pageSize === 'number' ? raw.pageSize : itemsRaw.length;
  return {
    items: itemsRaw.map(parseItem),
    total,
    page,
    pageSize,
  };
}

export function validateQuery(query: CustomerEngineeringQuery): CustomerEngineeringQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new ApiError('INVALID_ARGUMENT', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ApiError('INVALID_ARGUMENT', 'pageSize 必须为 1..200 的整数');
  }
  const status = query.status ?? 'ALL';
  if (status !== 'ALL' && status !== 'PENDING' && status !== 'CONFIRMED' && status !== 'REJECTED') {
    throw new ApiError('INVALID_ARGUMENT', 'status 取值非法');
  }
  const keyword = (query.keyword ?? '').trim();
  return { keyword, status, page, pageSize };
}

export function validateConfirmPayload(payload: ConfirmPayload): ConfirmPayload {
  if (!payload || typeof payload.id !== 'string' || payload.id.trim() === '') {
    throw new ApiError('INVALID_ARGUMENT', 'id 不能为空');
  }
  if (payload.decision !== 'CONFIRMED' && payload.decision !== 'REJECTED') {
    throw new ApiError('INVALID_ARGUMENT', 'decision 取值非法');
  }
  const remark = (payload.remark ?? '').trim();
  if (remark.length > 500) {
    throw new ApiError('INVALID_ARGUMENT', 'remark 长度不能超过 500');
  }
  return { id: payload.id.trim(), decision: payload.decision, remark };
}

export interface CustomerEngineeringService {
  list(query: CustomerEngineeringQuery): Promise<CustomerEngineeringListResult>;
  confirm(payload: ConfirmPayload): Promise<CustomerEngineeringConfirmation>;
}

export function createCustomerEngineeringService(http: HttpClientLike): CustomerEngineeringService {
  return {
    async list(query: CustomerEngineeringQuery): Promise<CustomerEngineeringListResult> {
      const valid = validateQuery(query);
      const raw = await http.get<unknown>(`${API_BASE}/list`, {
        keyword: valid.keyword,
        status: valid.status,
        page: valid.page,
        pageSize: valid.pageSize,
      });
      return parseListResult(raw);
    },
    async confirm(payload: ConfirmPayload): Promise<CustomerEngineeringConfirmation> {
      const valid = validateConfirmPayload(payload);
      const raw = await http.post<unknown>(`${API_BASE}/confirm`, valid);
      return parseItem(raw);
    },
  };
}

export interface CustomerEngineeringPageProps {
  service: CustomerEngineeringService;
}

const STATUS_LABEL: Record<CustomerEngineeringConfirmation['status'], string> = {
  PENDING: '待确认',
  CONFIRMED: '已确认',
  REJECTED: '已驳回',
};

export function CustomerEngineeringPage(props: CustomerEngineeringPageProps): React.ReactElement {
  const { service } = props;
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<CustomerEngineeringQuery['status']>('ALL');
  const [items, setItems] = useState<CustomerEngineeringConfirmation[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await service.list({ keyword, status, page: 1, pageSize: 20 });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      const message = err instanceof ApiError ? `${err.code}: ${err.message}` : '加载失败';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [service, keyword, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleConfirm = useCallback(
    async (item: CustomerEngineeringConfirmation, decision: 'CONFIRMED' | 'REJECTED') => {
      if (submittingId !== null) {
        return;
      }
      setSubmittingId(item.id);
      setError(null);
      try {
        const updated = await service.confirm({ id: item.id, decision });
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      } catch (err) {
        const message = err instanceof ApiError ? `${err.code}: ${err.message}` : '提交失败';
        setError(message);
      } finally {
        setSubmittingId(null);
      }
    },
    [service, submittingId],
  );

  const pendingCount = useMemo(() => items.filter((it) => it.status === 'PENDING').length, [items]);

  return (
    <div className="page-customer-engineering" data-testid="page-customer-engineering">
      <header className="page-header">
        <h1>客户工程确认协同</h1>
        <span className="page-summary" data-testid="summary">
          共 {total} 条，待确认 {pendingCount} 条
        </span>
      </header>

      <section className="page-toolbar">
        <input
          type="text"
          placeholder="客户 / 项目 / BOM 版本"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          data-testid="keyword-input"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as CustomerEngineeringQuery['status'])}
          data-testid="status-select"
        >
          <option value="ALL">全部</option>
          <option value="PENDING">待确认</option>
          <option value="CONFIRMED">已确认</option>
          <option value="REJECTED">已驳回</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading} data-testid="refresh-btn">
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error !== null ? (
        <div className="page-error" role="alert" data-testid="error">
          {error}
        </div>
      ) : null}

      <table className="page-table">
        <thead>
          <tr>
            <th>客户</th>
            <th>项目</th>
            <th>BOM 版本</th>
            <th>状态</th>
            <th>申请人</th>
            <th>申请时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={7} data-testid="empty-row">
                暂无数据
              </td>
            </tr>
          ) : null}
          {items.map((item) => (
            <tr key={item.id} data-testid={`row-${item.id}`}>
              <td>
                {item.customerCode} / {item.customerName}
              </td>
              <td>
                {item.projectCode} / {item.projectName}
              </td>
              <td>{item.bomRevisionCode}</td>
              <td data-testid={`status-${item.id}`}>{STATUS_LABEL[item.status]}</td>
              <td>{item.requestedBy}</td>
              <td>{item.requestedAt}</td>
              <td>
                <button
                  type="button"
                  disabled={item.status !== 'PENDING' || submittingId !== null}
                  onClick={() => void handleConfirm(item, 'CONFIRMED')}
                  data-testid={`confirm-${item.id}`}
                >
                  确认
                </button>
                <button
                  type="button"
                  disabled={item.status !== 'PENDING' || submittingId !== null}
                  onClick={() => void handleConfirm(item, 'REJECTED')}
                  data-testid={`reject-${item.id}`}
                >
                  驳回
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default CustomerEngineeringPage;
