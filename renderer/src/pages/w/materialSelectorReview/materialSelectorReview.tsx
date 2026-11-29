import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface MaterialItem {
  id: string;
  code: string;
  name: string;
  spec: string;
  unit: string;
  supplier: string;
  price: number;
  currency: string;
  status: 'active' | 'inactive';
}

export interface MaterialQuery {
  keyword?: string;
  supplier?: string;
  status?: 'active' | 'inactive' | 'all';
  page?: number;
  pageSize?: number;
}

export interface MaterialPage {
  items: MaterialItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export interface MaterialApiClient {
  listMaterials(query: MaterialQuery): Promise<ApiResult<MaterialPage>>;
  submitSelection(payload: SelectionPayload): Promise<ApiResult<SelectionResult>>;
}

export interface SelectionPayload {
  requestId: string;
  materialIds: string[];
  remark?: string;
}

export interface SelectionResult {
  requestId: string;
  accepted: number;
  submittedAt: string;
}

export const MATERIAL_SELECTOR_REVIEW_ROUTE = '/w/materialSelectorReview';

export const ERROR_CODES = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  INVALID_SELECTION: 'E_INVALID_SELECTION',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
} as const;

export function validateQuery(raw: unknown): ApiResult<Required<Pick<MaterialQuery, 'page' | 'pageSize'>> & MaterialQuery> {
  if (raw === null || typeof raw !== 'object') {
    return { ok: false, error: { code: ERROR_CODES.INVALID_QUERY, message: 'query must be an object' } };
  }
  const q = raw as Record<string, unknown>;
  const page = q.page === undefined ? 1 : Number(q.page);
  const pageSize = q.pageSize === undefined ? 20 : Number(q.pageSize);
  if (!Number.isInteger(page) || page < 1) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_QUERY, message: 'page must be a positive integer' } };
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_QUERY, message: 'pageSize must be 1..200' } };
  }
  const status = q.status === undefined ? 'all' : q.status;
  if (status !== 'active' && status !== 'inactive' && status !== 'all') {
    return { ok: false, error: { code: ERROR_CODES.INVALID_QUERY, message: 'status must be active|inactive|all' } };
  }
  const keyword = typeof q.keyword === 'string' ? q.keyword.trim() : undefined;
  const supplier = typeof q.supplier === 'string' ? q.supplier.trim() : undefined;
  return { ok: true, data: { page, pageSize, status, keyword, supplier } };
}

export function validateSelection(raw: unknown): ApiResult<SelectionPayload> {
  if (raw === null || typeof raw !== 'object') {
    return { ok: false, error: { code: ERROR_CODES.INVALID_SELECTION, message: 'payload must be an object' } };
  }
  const p = raw as Record<string, unknown>;
  if (typeof p.requestId !== 'string' || p.requestId.trim().length === 0) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_SELECTION, message: 'requestId is required' } };
  }
  if (!Array.isArray(p.materialIds) || p.materialIds.length === 0) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_SELECTION, message: 'materialIds must be a non-empty array' } };
  }
  const ids: string[] = [];
  for (const id of p.materialIds) {
    if (typeof id !== 'string' || id.trim().length === 0) {
      return { ok: false, error: { code: ERROR_CODES.INVALID_SELECTION, message: 'materialIds contains invalid id' } };
    }
    if (!ids.includes(id)) ids.push(id);
  }
  const remark = typeof p.remark === 'string' ? p.remark.trim() : undefined;
  return { ok: true, data: { requestId: p.requestId.trim(), materialIds: ids, remark } };
}

export function createHttpMaterialApiClient(baseUrl: string, fetchImpl: typeof fetch): MaterialApiClient {
  const root = baseUrl.replace(/\/+$/, '');
  return {
    async listMaterials(query: MaterialQuery): Promise<ApiResult<MaterialPage>> {
      const checked = validateQuery(query);
      if (!checked.ok) return checked;
      const params = new URLSearchParams();
      params.set('page', String(checked.data.page));
      params.set('pageSize', String(checked.data.pageSize));
      if (checked.data.status) params.set('status', checked.data.status);
      if (checked.data.keyword) params.set('keyword', checked.data.keyword);
      if (checked.data.supplier) params.set('supplier', checked.data.supplier);
      try {
        const res = await fetchImpl(`${root}/api/tnet/materials?${params.toString()}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) {
          return { ok: false, error: { code: ERROR_CODES.NETWORK, message: `HTTP ${res.status}` } };
        }
        const body = (await res.json()) as MaterialPage;
        return { ok: true, data: body };
      } catch (err) {
        return { ok: false, error: { code: ERROR_CODES.NETWORK, message: String(err) } };
      }
    },
    async submitSelection(payload: SelectionPayload): Promise<ApiResult<SelectionResult>> {
      const checked = validateSelection(payload);
      if (!checked.ok) return checked;
      try {
        const res = await fetchImpl(`${root}/api/tnet/material-selections`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(checked.data),
        });
        if (res.status === 409) {
          return { ok: false, error: { code: ERROR_CODES.DUPLICATE_SUBMIT, message: 'duplicate submit' } };
        }
        if (!res.ok) {
          return { ok: false, error: { code: ERROR_CODES.NETWORK, message: `HTTP ${res.status}` } };
        }
        const body = (await res.json()) as SelectionResult;
        return { ok: true, data: body };
      } catch (err) {
        return { ok: false, error: { code: ERROR_CODES.NETWORK, message: String(err) } };
      }
    },
  };
}

export interface MaterialSelectorReviewProps {
  client: MaterialApiClient;
  requestId: string;
  onSubmitted?: (result: SelectionResult) => void;
}

export function MaterialSelectorReview(props: MaterialSelectorReviewProps): JSX.Element {
  const { client, requestId, onSubmitted } = props;
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive' | 'all'>('active');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [items, setItems] = useState<MaterialItem[]>([]);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SelectionResult | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await client.listMaterials({ keyword, status, page, pageSize });
    if (result.ok) {
      setItems(result.data.items);
      setTotal(result.data.total);
    } else {
      setError(result.error);
      setItems([]);
      setTotal(0);
    }
    setLoading(false);
  }, [client, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggle = useCallback((id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const submit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    const result = await client.submitSelection({ requestId, materialIds: selected });
    if (result.ok) {
      setSubmitted(result.data);
      setSelected([]);
      if (onSubmitted) onSubmitted(result.data);
    } else {
      setError(result.error);
    }
    setSubmitting(false);
  }, [client, requestId, selected, submitting, onSubmitted]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div className="w-material-selector-review" data-testid="material-selector-review">
      <header className="w-msr-header">
        <h1>选择采购物料</h1>
        <span className="w-msr-request">申请单：{requestId}</span>
      </header>
      <section className="w-msr-filters">
        <input
          aria-label="关键字"
          placeholder="物料编码/名称"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as 'active' | 'inactive' | 'all');
            setPage(1);
          }}
        >
          <option value="active">启用</option>
          <option value="inactive">停用</option>
          <option value="all">全部</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          查询
        </button>
      </section>
      {error ? (
        <div className="w-msr-error" role="alert" data-testid="msr-error">
          [{error.code}] {error.message}
        </div>
      ) : null}
      {submitted ? (
        <div className="w-msr-success" data-testid="msr-success">
          已提交 {submitted.accepted} 项，时间 {submitted.submittedAt}
        </div>
      ) : null}
      <table className="w-msr-table">
        <thead>
          <tr>
            <th>选择</th>
            <th>编码</th>
            <th>名称</th>
            <th>规格</th>
            <th>单位</th>
            <th>供应商</th>
            <th>单价</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {items.map((m) => (
            <tr key={m.id} data-testid={`msr-row-${m.id}`}>
              <td>
                <input
                  type="checkbox"
                  aria-label={`选择 ${m.code}`}
                  checked={selected.includes(m.id)}
                  onChange={() => toggle(m.id)}
                />
              </td>
              <td>{m.code}</td>
              <td>{m.name}</td>
              <td>{m.spec}</td>
              <td>{m.unit}</td>
              <td>{m.supplier}</td>
              <td>
                {m.price.toFixed(2)} {m.currency}
              </td>
              <td>{m.status === 'active' ? '启用' : '停用'}</td>
            </tr>
          ))}
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={8}>暂无数据</td>
            </tr>
          ) : null}
        </tbody>
      </table>
      <footer className="w-msr-footer">
        <span data-testid="msr-selected-count">已选 {selected.length} 项</span>
        <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || loading}>
          上一页
        </button>
        <span>
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages || loading}
        >
          下一页
        </button>
        <button
          type="button"
          data-testid="msr-submit"
          onClick={() => void submit()}
          disabled={submitting || selected.length === 0}
        >
          {submitting ? '提交中…' : '提交选择'}
        </button>
      </footer>
    </div>
  );
}

export default MaterialSelectorReview;
