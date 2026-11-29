import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.supplierDeliveryFollowupWorkspace
 * 模块 TNET / 域 page
 * 跟进供应商交期工作台页面。
 *
 * 数据来源：真实 HTTP API（不 mock）。
 *  - GET  /api/tnet/delivery/supplier-followup?status=&keyword=&page=&pageSize=
 *  - POST /api/tnet/delivery/supplier-followup/:id/followup  { note, promisedDate }
 */

export type FollowupStatus = 'PENDING' | 'FOLLOWING' | 'CONFIRMED' | 'DELAYED' | 'CLOSED';

export interface SupplierDeliveryFollowupItem {
  id: string;
  supplierCode: string;
  supplierName: string;
  poNo: string;
  materialCode: string;
  materialName: string;
  qty: number;
  unit: string;
  requiredDate: string;
  promisedDate: string | null;
  status: FollowupStatus;
  delayDays: number;
  lastFollowupAt: string | null;
  lastFollowupNote: string | null;
}

export interface FollowupListQuery {
  status?: FollowupStatus | 'ALL';
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface FollowupListResult {
  items: SupplierDeliveryFollowupItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SubmitFollowupInput {
  id: string;
  note: string;
  promisedDate: string;
}

export interface SubmitFollowupResult {
  id: string;
  status: FollowupStatus;
  promisedDate: string;
  lastFollowupAt: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  public readonly code: string;
  public readonly httpStatus: number;
  constructor(code: string, message: string, httpStatus: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

const API_BASE = '/api/tnet/delivery/supplier-followup';

function buildQueryString(query: Record<string, string | number | undefined>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  }
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

async function parseError(res: Response): Promise<ApiError> {
  let code = `HTTP_${res.status}`;
  let message = res.statusText || 'request failed';
  try {
    const body = (await res.json()) as Partial<ApiErrorShape>;
    if (typeof body.code === 'string' && body.code.length > 0) code = body.code;
    if (typeof body.message === 'string' && body.message.length > 0) message = body.message;
  } catch {
    // ignore non-json body
  }
  return new ApiError(code, message, res.status);
}

/** 默认 fetch 实现，接真 API。 */
export const defaultHttpClient: HttpClientLike = {
  async get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
    const url = `${path}${query ? buildQueryString(query) : ''}`;
    const res = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' } });
    if (!res.ok) throw await parseError(res);
    return (await res.json()) as T;
  },
  async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw await parseError(res);
    return (await res.json()) as T;
  },
};

/** 入参校验：列表查询 */
export function validateListQuery(q: FollowupListQuery): ApiErrorShape | null {
  if (!Number.isInteger(q.page) || q.page < 1) {
    return { code: 'INVALID_PAGE', message: 'page 必须为 >=1 的整数' };
  }
  if (!Number.isInteger(q.pageSize) || q.pageSize < 1 || q.pageSize > 200) {
    return { code: 'INVALID_PAGE_SIZE', message: 'pageSize 必须为 1..200 的整数' };
  }
  if (q.keyword !== undefined && q.keyword.length > 100) {
    return { code: 'INVALID_KEYWORD', message: 'keyword 长度不能超过 100' };
  }
  return null;
}

/** 入参校验：提交跟进 */
export function validateSubmitInput(input: SubmitFollowupInput): ApiErrorShape | null {
  if (!input.id || input.id.trim().length === 0) {
    return { code: 'INVALID_ID', message: 'id 不能为空' };
  }
  const note = input.note.trim();
  if (note.length === 0) {
    return { code: 'INVALID_NOTE', message: '跟进备注不能为空' };
  }
  if (note.length > 500) {
    return { code: 'INVALID_NOTE', message: '跟进备注不能超过 500 字' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.promisedDate)) {
    return { code: 'INVALID_PROMISED_DATE', message: '承诺交期格式必须为 YYYY-MM-DD' };
  }
  return null;
}

/** service 层：拉取列表 */
export async function fetchFollowupList(
  client: HttpClientLike,
  query: FollowupListQuery,
): Promise<FollowupListResult> {
  const err = validateListQuery(query);
  if (err) throw new ApiError(err.code, err.message, 400);
  return client.get<FollowupListResult>(API_BASE, {
    status: query.status && query.status !== 'ALL' ? query.status : undefined,
    keyword: query.keyword && query.keyword.trim().length > 0 ? query.keyword.trim() : undefined,
    page: query.page,
    pageSize: query.pageSize,
  });
}

/** service 层：提交跟进（幂等由后端按 id+promisedDate+note 去重，前端做重复点击保护） */
export async function submitFollowup(
  client: HttpClientLike,
  input: SubmitFollowupInput,
): Promise<SubmitFollowupResult> {
  const err = validateSubmitInput(input);
  if (err) throw new ApiError(err.code, err.message, 400);
  return client.post<SubmitFollowupResult>(`${API_BASE}/${encodeURIComponent(input.id)}/followup`, {
    note: input.note.trim(),
    promisedDate: input.promisedDate,
  });
}

const STATUS_LABEL: Record<FollowupStatus, string> = {
  PENDING: '待跟进',
  FOLLOWING: '跟进中',
  CONFIRMED: '已确认',
  DELAYED: '已延期',
  CLOSED: '已关闭',
};

const STATUS_COLOR: Record<FollowupStatus, string> = {
  PENDING: '#8c8c8c',
  FOLLOWING: '#1677ff',
  CONFIRMED: '#52c41a',
  DELAYED: '#fa541c',
  CLOSED: '#595959',
};

const STATUS_OPTIONS: Array<{ value: FollowupStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: '全部' },
  { value: 'PENDING', label: '待跟进' },
  { value: 'FOLLOWING', label: '跟进中' },
  { value: 'CONFIRMED', label: '已确认' },
  { value: 'DELAYED', label: '已延期' },
  { value: 'CLOSED', label: '已关闭' },
];

export interface SupplierDeliveryFollowupWorkspaceProps {
  client?: HttpClientLike;
  initialPageSize?: number;
}

export function SupplierDeliveryFollowupWorkspace(
  props: SupplierDeliveryFollowupWorkspaceProps,
): JSX.Element {
  const client = props.client ?? defaultHttpClient;
  const pageSize = props.initialPageSize ?? 20;

  const [status, setStatus] = useState<FollowupStatus | 'ALL'>('ALL');
  const [keyword, setKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [items, setItems] = useState<SupplierDeliveryFollowupItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [note, setNote] = useState<string>('');
  const [promisedDate, setPromisedDate] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitOk, setSubmitOk] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchFollowupList(client, { status, keyword, page, pageSize });
      setItems(result.items);
      setTotal(result.total);
    } catch (e) {
      const msg = e instanceof ApiError ? `${e.code}: ${e.message}` : String(e);
      setError(msg);
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [client, status, keyword, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const openFollowup = useCallback((item: SupplierDeliveryFollowupItem) => {
    setActiveId(item.id);
    setNote(item.lastFollowupNote ?? '');
    setPromisedDate(item.promisedDate ?? item.requiredDate);
    setSubmitError(null);
    setSubmitOk(null);
  }, []);

  const closeFollowup = useCallback(() => {
    setActiveId(null);
    setNote('');
    setPromisedDate('');
    setSubmitError(null);
    setSubmitOk(null);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (activeId === null) return;
    if (submitting) return; // 重复提交保护
    const input: SubmitFollowupInput = { id: activeId, note, promisedDate };
    const invalid = validateSubmitInput(input);
    if (invalid) {
      setSubmitError(`${invalid.code}: ${invalid.message}`);
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    setSubmitOk(null);
    try {
      const result = await submitFollowup(client, input);
      setSubmitOk(`已提交，状态：${STATUS_LABEL[result.status]}`);
      setItems((prev) =>
        prev.map((it) =>
          it.id === result.id
            ? {
                ...it,
                status: result.status,
                promisedDate: result.promisedDate,
                lastFollowupAt: result.lastFollowupAt,
                lastFollowupNote: input.note.trim(),
              }
            : it,
        ),
      );
    } catch (e) {
      const msg = e instanceof ApiError ? `${e.code}: ${e.message}` : String(e);
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  }, [activeId, client, note, promisedDate, submitting]);

  return (
    <div className="supplier-delivery-followup-workspace" data-testid="supplier-delivery-followup-workspace">
      <header className="sdfw-header">
        <h1>供应商交期跟进</h1>
        <p className="sdfw-subtitle">跟进采购订单的供应商承诺交期，记录沟通结果并更新状态。</p>
      </header>

      <section className="sdfw-toolbar" aria-label="筛选条件">
        <label>
          状态
          <select
            data-testid="sdfw-status-filter"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as FollowupStatus | 'ALL');
              setPage(1);
            }}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          关键字
          <input
            data-testid="sdfw-keyword-input"
            type="text"
            value={keyword}
            placeholder="供应商 / PO / 物料"
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <button type="button" data-testid="sdfw-refresh" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error !== null && (
        <div className="sdfw-error" role="alert" data-testid="sdfw-error">
          {error}
        </div>
      )}

      <section className="sdfw-table-wrap">
        <table className="sdfw-table" data-testid="sdfw-table">
          <thead>
            <tr>
              <th>供应商</th>
              <th>PO 号</th>
              <th>物料</th>
              <th>数量</th>
              <th>需求日期</th>
              <th>承诺交期</th>
              <th>延期(天)</th>
              <th>状态</th>
              <th>最近跟进</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && !loading && (
              <tr>
                <td colSpan={10} className="sdfw-empty">
                  暂无数据
                </td>
              </tr>
            )}
            {items.map((item) => (
              <tr key={item.id} data-testid={`sdfw-row-${item.id}`}>
                <td>
                  <div className="sdfw-supplier-name">{item.supplierName}</div>
                  <div className="sdfw-supplier-code">{item.supplierCode}</div>
                </td>
                <td>{item.poNo}</td>
                <td>
                  <div>{item.materialName}</div>
                  <div className="sdfw-material-code">{item.materialCode}</div>
                </td>
                <td>
                  {item.qty} {item.unit}
                </td>
                <td>{item.requiredDate}</td>
                <td>{item.promisedDate ?? '-'}</td>
                <td className={item.delayDays > 0 ? 'sdfw-delay' : ''}>{item.delayDays}</td>
                <td>
                  <span
                    className="sdfw-status"
                    style={{ color: STATUS_COLOR[item.status] }}
                    data-testid={`sdfw-status-${item.id}`}
                  >
                    {STATUS_LABEL[item.status]}
                  </span>
                </td>
                <td>
                  <div>{item.lastFollowupAt ?? '-'}</div>
                  <div className="sdfw-note">{item.lastFollowupNote ?? ''}</div>
                </td>
                <td>
                  <button
                    type="button"
                    data-testid={`sdfw-followup-${item.id}`}
                    onClick={() => openFollowup(item)}
                  >
                    跟进
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <footer className="sdfw-pager">
        <span data-testid="sdfw-total">共 {total} 条</span>
        <button
          type="button"
          data-testid="sdfw-prev"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="sdfw-page-indicator">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          data-testid="sdfw-next"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>

      {activeId !== null && (
        <div className="sdfw-dialog-mask" role="dialog" aria-modal="true" data-testid="sdfw-dialog">
          <div className="sdfw-dialog">
            <h2>跟进交期</h2>
            <label>
              承诺交期
              <input
                data-testid="sdfw-promised-date"
                type="date"
                value={promisedDate}
                onChange={(e) => setPromisedDate(e.target.value)}
              />
            </label>
            <label>
              跟进备注
              <textarea
                data-testid="sdfw-note"
                value={note}
                maxLength={500}
                rows={4}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            {submitError !== null && (
              <div className="sdfw-error" role="alert" data-testid="sdfw-submit-error">
                {submitError}
              </div>
            )}
            {submitOk !== null && (
              <div className="sdfw-ok" data-testid="sdfw-submit-ok">
                {submitOk}
              </div>
            )}
            <div className="sdfw-dialog-actions">
              <button type="button" data-testid="sdfw-cancel" onClick={closeFollowup} disabled={submitting}>
                取消
              </button>
              <button
                type="button"
                data-testid="sdfw-submit"
                onClick={() => void handleSubmit()}
                disabled={submitting}
              >
                {submitting ? '提交中…' : '提交'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SupplierDeliveryFollowupWorkspace;
