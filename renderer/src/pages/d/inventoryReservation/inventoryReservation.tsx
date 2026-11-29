import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type ReservationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'PICKED' | 'RETURNED';

export interface InventoryReservationItem {
  id: string;
  sku: string;
  name: string;
  quantity: number;
  unit: string;
  status: ReservationStatus;
  applicant: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReservationListResponse {
  items: InventoryReservationItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReservationQuery {
  keyword?: string;
  status?: ReservationStatus | 'ALL';
  page: number;
  pageSize: number;
}

export interface CreateReservationInput {
  sku: string;
  name: string;
  quantity: number;
  unit: string;
  applicant: string;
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
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

const API_BASE = '/api/inventory/reservations';

function buildQueryString(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs.length > 0 ? `?${qs}` : '';
}

async function parseErrorResponse(res: Response): Promise<ApiError> {
  let code = `HTTP_${res.status}`;
  let message = res.statusText || 'request failed';
  try {
    const body = (await res.json()) as Partial<ApiErrorShape>;
    if (typeof body.code === 'string' && body.code.length > 0) code = body.code;
    if (typeof body.message === 'string' && body.message.length > 0) message = body.message;
  } catch {
    // body not json, keep defaults
  }
  return new ApiError(code, message);
}

export function createFetchHttpClient(fetchImpl: typeof fetch = fetch): HttpClientLike {
  return {
    async get<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
      const res = await fetchImpl(`${path}${buildQueryString(params)}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw await parseErrorResponse(res);
      return (await res.json()) as T;
    },
    async post<T>(path: string, body?: unknown): Promise<T> {
      const res = await fetchImpl(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (!res.ok) throw await parseErrorResponse(res);
      return (await res.json()) as T;
    },
  };
}

export interface ValidationResult {
  ok: boolean;
  errors: Record<string, string>;
}

export function validateCreateInput(input: Partial<CreateReservationInput>): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.sku || input.sku.trim().length === 0) errors.sku = 'SKU 不能为空';
  if (!input.name || input.name.trim().length === 0) errors.name = '名称不能为空';
  if (!input.unit || input.unit.trim().length === 0) errors.unit = '单位不能为空';
  if (!input.applicant || input.applicant.trim().length === 0) errors.applicant = '申请人不能为空';
  if (typeof input.quantity !== 'number' || !Number.isFinite(input.quantity) || input.quantity <= 0) {
    errors.quantity = '数量必须为正数';
  }
  return { ok: Object.keys(errors).length === 0, errors };
}

export interface ReservationService {
  list(query: ReservationQuery): Promise<ReservationListResponse>;
  create(input: CreateReservationInput): Promise<InventoryReservationItem>;
}

export function createReservationService(http: HttpClientLike): ReservationService {
  return {
    async list(query: ReservationQuery): Promise<ReservationListResponse> {
      if (!Number.isInteger(query.page) || query.page < 1) {
        throw new ApiError('INVALID_PAGE', 'page 必须为 >=1 的整数');
      }
      if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
        throw new ApiError('INVALID_PAGE_SIZE', 'pageSize 必须在 1..200 之间');
      }
      return http.get<ReservationListResponse>(API_BASE, {
        keyword: query.keyword,
        status: query.status === 'ALL' ? undefined : query.status,
        page: query.page,
        pageSize: query.pageSize,
      });
    },
    async create(input: CreateReservationInput): Promise<InventoryReservationItem> {
      const validation = validateCreateInput(input);
      if (!validation.ok) {
        throw new ApiError('INVALID_INPUT', Object.values(validation.errors).join('; '));
      }
      return http.post<InventoryReservationItem>(API_BASE, {
        sku: input.sku.trim(),
        name: input.name.trim(),
        quantity: input.quantity,
        unit: input.unit.trim(),
        applicant: input.applicant.trim(),
      });
    },
  };
}

const STATUS_LABELS: Record<ReservationStatus, string> = {
  PENDING: '待审批',
  APPROVED: '已批准',
  REJECTED: '已驳回',
  PICKED: '已领用',
  RETURNED: '已退回',
};

const STATUS_OPTIONS: Array<ReservationStatus | 'ALL'> = [
  'ALL',
  'PENDING',
  'APPROVED',
  'REJECTED',
  'PICKED',
  'RETURNED',
];

const EMPTY_FORM: CreateReservationInput = {
  sku: '',
  name: '',
  quantity: 1,
  unit: '',
  applicant: '',
};

export interface InventoryReservationPageProps {
  service?: ReservationService;
}

export function InventoryReservationPage(props: InventoryReservationPageProps): JSX.Element {
  const service = useMemo<ReservationService>(() => {
    if (props.service) return props.service;
    return createReservationService(createFetchHttpClient());
  }, [props.service]);

  const [keyword, setKeyword] = useState<string>('');
  const [status, setStatus] = useState<ReservationStatus | 'ALL'>('ALL');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);
  const [items, setItems] = useState<InventoryReservationItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [form, setForm] = useState<CreateReservationInput>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [notice, setNotice] = useState<string>('');

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const res = await service.list({ keyword: keyword.trim(), status, page, pageSize });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [service, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      if (submitting) return;
      const validation = validateCreateInput(form);
      setFormErrors(validation.errors);
      if (!validation.ok) return;
      setSubmitting(true);
      setNotice('');
      setError('');
      try {
        await service.create(form);
        setForm(EMPTY_FORM);
        setNotice('预约已提交');
        await load();
      } catch (err) {
        const message = err instanceof Error ? err.message : '提交失败';
        setError(message);
      } finally {
        setSubmitting(false);
      }
    },
    [form, submitting, service, load],
  );

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="inventory-reservation-page" data-testid="inventory-reservation-page">
      <header className="page-header">
        <h1>库存预约与领退</h1>
        <p className="page-subtitle">预约库存、跟踪审批与领退状态</p>
      </header>

      <section className="filters" aria-label="筛选">
        <input
          type="text"
          placeholder="按 SKU / 名称搜索"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          aria-label="搜索关键字"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ReservationStatus | 'ALL');
            setPage(1);
          }}
          aria-label="状态筛选"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'ALL' ? '全部状态' : STATUS_LABELS[opt]}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="error-banner" role="alert">
          {error}
        </div>
      ) : null}
      {notice ? <div className="notice-banner">{notice}</div> : null}

      <section className="list" aria-label="预约列表">
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>名称</th>
              <th>数量</th>
              <th>单位</th>
              <th>状态</th>
              <th>申请人</th>
              <th>创建时间</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty">
                  {loading ? '加载中…' : '暂无数据'}
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} data-testid={`reservation-row-${item.id}`}>
                  <td>{item.sku}</td>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td>{item.unit}</td>
                  <td>{STATUS_LABELS[item.status]}</td>
                  <td>{item.applicant}</td>
                  <td>{item.createdAt}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="pagination">
          <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            上一页
          </button>
          <span>
            第 {page} / {totalPages} 页，共 {total} 条
          </span>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            下一页
          </button>
        </div>
      </section>

      <section className="create-form" aria-label="新建预约">
        <h2>新建预约</h2>
        <form onSubmit={(e) => void onSubmit(e)}>
          <label>
            SKU
            <input
              type="text"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              aria-label="SKU"
            />
            {formErrors.sku ? <span className="field-error">{formErrors.sku}</span> : null}
          </label>
          <label>
            名称
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              aria-label="名称"
            />
            {formErrors.name ? <span className="field-error">{formErrors.name}</span> : null}
          </label>
          <label>
            数量
            <input
              type="number"
              min={1}
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
              aria-label="数量"
            />
            {formErrors.quantity ? <span className="field-error">{formErrors.quantity}</span> : null}
          </label>
          <label>
            单位
            <input
              type="text"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              aria-label="单位"
            />
            {formErrors.unit ? <span className="field-error">{formErrors.unit}</span> : null}
          </label>
          <label>
            申请人
            <input
              type="text"
              value={form.applicant}
              onChange={(e) => setForm({ ...form, applicant: e.target.value })}
              aria-label="申请人"
            />
            {formErrors.applicant ? <span className="field-error">{formErrors.applicant}</span> : null}
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交预约'}
          </button>
        </form>
      </section>
    </div>
  );
}

export default InventoryReservationPage;
