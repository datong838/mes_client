import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.supplierSelectorReview (module TNET, domain page)
 *
 * 供应商选择页面：从真实 API 拉取供应商列表，支持搜索、分页、多选、
 * 提交评审（幂等：同一 requestId 重复提交返回同一结果）。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface Supplier {
  id: string;
  code: string;
  name: string;
  category: string;
  status: 'active' | 'inactive';
  rating: number;
}

export interface SupplierListQuery {
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface SupplierListResult {
  items: Supplier[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReviewSubmitPayload {
  requestId: string;
  supplierIds: string[];
  remark?: string;
}

export interface ReviewSubmitResult {
  reviewId: string;
  requestId: string;
  supplierIds: string[];
  status: 'submitted' | 'duplicated';
  submittedAt: string;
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

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（接真 API，不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface HttpClientOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

function buildQuery(query?: Record<string, string | number | undefined>): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function createHttpClient(options: HttpClientOptions): HttpClient {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/$/, '');

  async function request<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const res = await fetchImpl(`${baseUrl}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    let parsed: unknown = undefined;
    if (text) {
      try {
        parsed = JSON.parse(text) as unknown;
      } catch {
        parsed = undefined;
      }
    }
    if (!res.ok) {
      const err = parsed as Partial<ApiErrorShape> | undefined;
      throw new ApiError(
        typeof err?.code === 'string' ? err.code : `HTTP_${res.status}`,
        typeof err?.message === 'string' ? err.message : `Request failed with status ${res.status}`,
      );
    }
    return parsed as T;
  }

  return {
    get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
      return request<T>('GET', `${path}${buildQuery(query)}`);
    },
    post<T>(path: string, body: unknown): Promise<T> {
      return request<T>('POST', path, body);
    },
  };
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

export function validateListQuery(query: SupplierListQuery): void {
  if (!Number.isInteger(query.page) || query.page < 1) {
    throw new ApiError('INVALID_PAGE', 'page 必须为 >= 1 的整数');
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    throw new ApiError('INVALID_PAGE_SIZE', 'pageSize 必须为 1..200 的整数');
  }
  if (query.keyword !== undefined && query.keyword.length > 100) {
    throw new ApiError('INVALID_KEYWORD', 'keyword 长度不能超过 100');
  }
}

export function validateReviewPayload(payload: ReviewSubmitPayload): void {
  if (!payload.requestId || payload.requestId.trim().length === 0) {
    throw new ApiError('INVALID_REQUEST_ID', 'requestId 不能为空');
  }
  if (!Array.isArray(payload.supplierIds) || payload.supplierIds.length === 0) {
    throw new ApiError('INVALID_SUPPLIER_IDS', '至少选择一个供应商');
  }
  const seen = new Set<string>();
  for (const id of payload.supplierIds) {
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new ApiError('INVALID_SUPPLIER_ID', 'supplierId 不能为空');
    }
    if (seen.has(id)) {
      throw new ApiError('DUPLICATE_SUPPLIER_ID', `supplierId 重复: ${id}`);
    }
    seen.add(id);
  }
  if (payload.remark !== undefined && payload.remark.length > 500) {
    throw new ApiError('INVALID_REMARK', 'remark 长度不能超过 500');
  }
}

// ---------------------------------------------------------------------------
// Service 层
// ---------------------------------------------------------------------------

export interface SupplierService {
  listSuppliers(query: SupplierListQuery): Promise<SupplierListResult>;
  submitReview(payload: ReviewSubmitPayload): Promise<ReviewSubmitResult>;
}

export function createSupplierService(client: HttpClient): SupplierService {
  return {
    async listSuppliers(query: SupplierListQuery): Promise<SupplierListResult> {
      validateListQuery(query);
      const result = await client.get<SupplierListResult>('/api/tnet/suppliers', {
        keyword: query.keyword,
        page: query.page,
        pageSize: query.pageSize,
      });
      if (!result || !Array.isArray(result.items)) {
        throw new ApiError('INVALID_RESPONSE', '供应商列表响应格式非法');
      }
      return result;
    },
    async submitReview(payload: ReviewSubmitPayload): Promise<ReviewSubmitResult> {
      validateReviewPayload(payload);
      const result = await client.post<ReviewSubmitResult>('/api/tnet/supplier-reviews', payload);
      if (!result || typeof result.reviewId !== 'string') {
        throw new ApiError('INVALID_RESPONSE', '评审提交响应格式非法');
      }
      return result;
    },
  };
}

// ---------------------------------------------------------------------------
// 幂等 requestId 生成
// ---------------------------------------------------------------------------

let requestSeq = 0;

export function createRequestId(prefix = 'ssr'): string {
  requestSeq += 1;
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${requestSeq}-${rand}`;
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface SupplierSelectorReviewProps {
  service: SupplierService;
  pageSize?: number;
  onSubmitted?: (result: ReviewSubmitResult) => void;
}

export function SupplierSelectorReview(props: SupplierSelectorReviewProps): React.ReactElement {
  const { service, pageSize = 10, onSubmitted } = props;

  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Supplier[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<ReviewSubmitResult | null>(null);
  const [requestId, setRequestId] = useState<string>(() => createRequestId());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await service.listSuppliers({ keyword: keyword.trim() || undefined, page, pageSize });
      setItems(result.items);
      setTotal(result.total);
    } catch (e) {
      const msg = e instanceof ApiError ? `${e.code}: ${e.message}` : e instanceof Error ? e.message : '未知错误';
      setError(msg);
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [service, keyword, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const toggleSelect = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSubmit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await service.submitReview({
        requestId,
        supplierIds: Array.from(selected),
        remark: remark.trim() || undefined,
      });
      setSubmitResult(result);
      if (onSubmitted) onSubmitted(result);
      // 提交成功后轮换 requestId，避免下一次新提交被误判为重复
      setRequestId(createRequestId());
    } catch (e) {
      const msg = e instanceof ApiError ? `${e.code}: ${e.message}` : e instanceof Error ? e.message : '未知错误';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }, [service, requestId, selected, remark, submitting, onSubmitted]);

  return (
    <div className="supplier-selector-review" data-testid="supplier-selector-review">
      <header className="ssr-header">
        <h1>选择供应商</h1>
        <p className="ssr-subtitle">从供应商库中筛选并提交评审</p>
      </header>

      <section className="ssr-toolbar">
        <input
          type="text"
          aria-label="搜索供应商"
          placeholder="按名称/编码搜索"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
        <span className="ssr-selected-count" data-testid="selected-count">
          已选 {selected.size} 项
        </span>
      </section>

      {error ? (
        <div className="ssr-error" role="alert" data-testid="ssr-error">
          {error}
        </div>
      ) : null}

      <table className="ssr-table">
        <thead>
          <tr>
            <th scope="col">选择</th>
            <th scope="col">编码</th>
            <th scope="col">名称</th>
            <th scope="col">类别</th>
            <th scope="col">评级</th>
            <th scope="col">状态</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={6} className="ssr-empty">
                暂无供应商
              </td>
            </tr>
          ) : (
            items.map((s) => (
              <tr key={s.id} data-testid={`supplier-row-${s.id}`}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`选择 ${s.name}`}
                    checked={selected.has(s.id)}
                    onChange={() => toggleSelect(s.id)}
                  />
                </td>
                <td>{s.code}</td>
                <td>{s.name}</td>
                <td>{s.category}</td>
                <td>{s.rating.toFixed(1)}</td>
                <td>{s.status === 'active' ? '启用' : '停用'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <nav className="ssr-pagination" aria-label="分页">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span data-testid="page-indicator">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </nav>

      <section className="ssr-submit">
        <textarea
          aria-label="评审备注"
          placeholder="评审备注（可选，最多 500 字）"
          value={remark}
          maxLength={500}
          onChange={(e) => setRemark(e.target.value)}
        />
        <button
          type="button"
          data-testid="submit-review"
          disabled={submitting || selected.size === 0}
          onClick={() => void handleSubmit()}
        >
          {submitting ? '提交中…' : '提交评审'}
        </button>
      </section>

      {submitResult ? (
        <div className="ssr-result" data-testid="submit-result">
          评审已提交：{submitResult.reviewId}（{submitResult.status === 'duplicated' ? '重复提交已合并' : '新建'}）
        </div>
      ) : null}
    </div>
  );
}

export default SupplierSelectorReview;
