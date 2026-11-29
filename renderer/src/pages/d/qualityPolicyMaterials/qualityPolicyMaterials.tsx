import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-qualityPolicyMaterials
 * API: D.page.qualityPolicyMaterials (module TNET, domain page)
 *
 * 质量完整材料编制页面。
 * 通过类型化 HTTP 客户端（T-D2-api-client）访问真实 API，不 mock。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type MaterialStatus = 'draft' | 'compiling' | 'reviewing' | 'approved' | 'rejected';

export interface QualityPolicyMaterial {
  id: string;
  code: string;
  title: string;
  category: string;
  status: MaterialStatus;
  version: string;
  owner: string;
  updatedAt: string;
  remark?: string;
}

export interface MaterialListQuery {
  keyword?: string;
  status?: MaterialStatus | 'all';
  page: number;
  pageSize: number;
}

export interface MaterialListResult {
  items: QualityPolicyMaterial[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateMaterialInput {
  code: string;
  title: string;
  category: string;
  owner: string;
  remark?: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  INVALID_INPUT: 'E_INVALID_INPUT',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export function validateListQuery(query: MaterialListQuery): ApiResult<MaterialListQuery> {
  if (!Number.isInteger(query.page) || query.page < 1) {
    return { ok: false, error: { code: ErrorCodes.INVALID_QUERY, message: 'page 必须为 >=1 的整数' } };
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    return { ok: false, error: { code: ErrorCodes.INVALID_QUERY, message: 'pageSize 必须为 1..200 的整数' } };
  }
  if (query.keyword !== undefined && query.keyword.length > 100) {
    return { ok: false, error: { code: ErrorCodes.INVALID_QUERY, message: 'keyword 长度不能超过 100' } };
  }
  return { ok: true, data: query };
}

export function validateCreateInput(input: CreateMaterialInput): ApiResult<CreateMaterialInput> {
  const code = (input.code ?? '').trim();
  const title = (input.title ?? '').trim();
  const category = (input.category ?? '').trim();
  const owner = (input.owner ?? '').trim();
  if (code.length < 2 || code.length > 64) {
    return { ok: false, error: { code: ErrorCodes.INVALID_INPUT, message: 'code 长度必须为 2..64' } };
  }
  if (title.length < 2 || title.length > 200) {
    return { ok: false, error: { code: ErrorCodes.INVALID_INPUT, message: 'title 长度必须为 2..200' } };
  }
  if (category.length < 1) {
    return { ok: false, error: { code: ErrorCodes.INVALID_INPUT, message: 'category 不能为空' } };
  }
  if (owner.length < 1) {
    return { ok: false, error: { code: ErrorCodes.INVALID_INPUT, message: 'owner 不能为空' } };
  }
  return { ok: true, data: { code, title, category, owner, remark: input.remark?.trim() } };
}

// ---------------------------------------------------------------------------
// Service 层：编排 + 幂等
// ---------------------------------------------------------------------------

export interface MaterialService {
  list(query: MaterialListQuery): Promise<ApiResult<MaterialListResult>>;
  create(input: CreateMaterialInput): Promise<ApiResult<QualityPolicyMaterial>>;
}

export function createMaterialService(http: HttpClient): MaterialService {
  const submittedCodes = new Set<string>();

  return {
    async list(query) {
      const checked = validateListQuery(query);
      if (!checked.ok) return checked;
      try {
        const data = await http.get<MaterialListResult>('/api/tnet/page/qualityPolicyMaterials', {
          keyword: checked.data.keyword,
          status: checked.data.status === 'all' ? undefined : checked.data.status,
          page: checked.data.page,
          pageSize: checked.data.pageSize,
        });
        return { ok: true, data };
      } catch (err) {
        return { ok: false, error: toApiError(err) };
      }
    },

    async create(input) {
      const checked = validateCreateInput(input);
      if (!checked.ok) return checked;
      const key = checked.data.code.toLowerCase();
      if (submittedCodes.has(key)) {
        return {
          ok: false,
          error: { code: ErrorCodes.DUPLICATE_SUBMIT, message: `材料编码 ${checked.data.code} 已提交，请勿重复提交` },
        };
      }
      submittedCodes.add(key);
      try {
        const data = await http.post<QualityPolicyMaterial>(
          '/api/tnet/page/qualityPolicyMaterials',
          checked.data,
        );
        return { ok: true, data };
      } catch (err) {
        submittedCodes.delete(key);
        return { ok: false, error: toApiError(err) };
      }
    },
  };
}

function toApiError(err: unknown): ApiError {
  if (err && typeof err === 'object') {
    const maybe = err as { code?: unknown; message?: unknown };
    if (typeof maybe.code === 'string' && typeof maybe.message === 'string') {
      return { code: maybe.code, message: maybe.message };
    }
    if (typeof maybe.message === 'string') {
      return { code: ErrorCodes.NETWORK, message: maybe.message };
    }
  }
  return { code: ErrorCodes.UNKNOWN, message: '未知错误' };
}

// ---------------------------------------------------------------------------
// 默认 HTTP 客户端（基于 fetch，接真 API）
// ---------------------------------------------------------------------------

export function createFetchHttpClient(baseUrl = ''): HttpClient {
  const buildUrl = (path: string, query?: Record<string, string | number | undefined>): string => {
    const url = `${baseUrl}${path}`;
    if (!query) return url;
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== '') params.set(k, String(v));
    }
    const qs = params.toString();
    return qs ? `${url}?${qs}` : url;
  };

  const handle = async <T,>(res: Response): Promise<T> => {
    const text = await res.text();
    const body: unknown = text ? JSON.parse(text) : null;
    if (!res.ok) {
      const b = body as { code?: string; message?: string } | null;
      throw { code: b?.code ?? `HTTP_${res.status}`, message: b?.message ?? res.statusText };
    }
    return body as T;
  };

  return {
    async get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
      const res = await fetch(buildUrl(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      return handle<T>(res);
    },
    async post<T>(path: string, body?: unknown): Promise<T> {
      const res = await fetch(buildUrl(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body ?? {}),
      });
      return handle<T>(res);
    },
  };
}

// ---------------------------------------------------------------------------
// 状态展示
// ---------------------------------------------------------------------------

export const STATUS_LABELS: Record<MaterialStatus, string> = {
  draft: '草稿',
  compiling: '编制中',
  reviewing: '审核中',
  approved: '已批准',
  rejected: '已驳回',
};

export const STATUS_OPTIONS: Array<{ value: MaterialStatus | 'all'; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'draft', label: '草稿' },
  { value: 'compiling', label: '编制中' },
  { value: 'reviewing', label: '审核中' },
  { value: 'approved', label: '已批准' },
  { value: 'rejected', label: '已驳回' },
];

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface QualityPolicyMaterialsPageProps {
  http?: HttpClient;
}

export function QualityPolicyMaterialsPage(props: QualityPolicyMaterialsPageProps): React.ReactElement {
  const http = useMemo(() => props.http ?? createFetchHttpClient(), [props.http]);
  const service = useMemo(() => createMaterialService(http), [http]);

  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<MaterialStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);

  const [items, setItems] = useState<QualityPolicyMaterial[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const [form, setForm] = useState<CreateMaterialInput>({ code: '', title: '', category: '', owner: '', remark: '' });
  const [formError, setFormError] = useState<ApiError | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await service.list({ keyword: keyword.trim() || undefined, status, page, pageSize });
    if (res.ok) {
      setItems(res.data.items);
      setTotal(res.data.total);
    } else {
      setError(res.error);
      setItems([]);
      setTotal(0);
    }
    setLoading(false);
  }, [service, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(async () => {
    setFormError(null);
    setSubmitting(true);
    const res = await service.create(form);
    setSubmitting(false);
    if (res.ok) {
      setForm({ code: '', title: '', category: '', owner: '', remark: '' });
      setPage(1);
      await load();
    } else {
      setFormError(res.error);
    }
  }, [service, form, load]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="quality-policy-materials-page" data-testid="quality-policy-materials-page">
      <header className="qpm-header">
        <h1>质量完整材料编制</h1>
        <p className="qpm-subtitle">TNET · 质量政策材料全生命周期编制与审核</p>
      </header>

      <section className="qpm-toolbar" aria-label="查询条件">
        <input
          type="text"
          placeholder="按编码/标题搜索"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          data-testid="qpm-keyword"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as MaterialStatus | 'all');
            setPage(1);
          }}
          data-testid="qpm-status"
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void load()} disabled={loading} data-testid="qpm-refresh">
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="qpm-error" role="alert" data-testid="qpm-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <section className="qpm-table-wrap" aria-label="材料列表">
        <table className="qpm-table">
          <thead>
            <tr>
              <th>编码</th>
              <th>标题</th>
              <th>类别</th>
              <th>状态</th>
              <th>版本</th>
              <th>负责人</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="qpm-empty">
                  {loading ? '加载中…' : '暂无数据'}
                </td>
              </tr>
            ) : (
              items.map((it) => (
                <tr key={it.id} data-testid={`qpm-row-${it.id}`}>
                  <td>{it.code}</td>
                  <td>{it.title}</td>
                  <td>{it.category}</td>
                  <td>{STATUS_LABELS[it.status] ?? it.status}</td>
                  <td>{it.version}</td>
                  <td>{it.owner}</td>
                  <td>{it.updatedAt}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <nav className="qpm-pager" aria-label="分页">
        <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
          上一页
        </button>
        <span data-testid="qpm-page-info">
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
          下一页
        </button>
      </nav>

      <section className="qpm-form" aria-label="新建材料">
        <h2>新建质量政策材料</h2>
        <div className="qpm-form-grid">
          <label>
            编码
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              data-testid="qpm-form-code"
            />
          </label>
          <label>
            标题
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              data-testid="qpm-form-title"
            />
          </label>
          <label>
            类别
            <input
              type="text"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              data-testid="qpm-form-category"
            />
          </label>
          <label>
            负责人
            <input
              type="text"
              value={form.owner}
              onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))}
              data-testid="qpm-form-owner"
            />
          </label>
          <label className="qpm-form-remark">
            备注
            <textarea
              value={form.remark ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, remark: e.target.value }))}
              data-testid="qpm-form-remark"
            />
          </label>
        </div>
        {formError ? (
          <div className="qpm-error" role="alert" data-testid="qpm-form-error">
            [{formError.code}] {formError.message}
          </div>
        ) : null}
        <button type="button" onClick={() => void onSubmit()} disabled={submitting} data-testid="qpm-form-submit">
          {submitting ? '提交中…' : '提交编制'}
        </button>
      </section>
    </div>
  );
}

export default QualityPolicyMaterialsPage;
