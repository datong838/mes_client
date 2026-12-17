import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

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

/**
 * 2026-12-05：后端 category 是英文码（实测 `purchase`），页面原来直接显示裸码。
 * 有映射用中文，没有原样显示（不臆造）。
 */
const CATEGORY_LABEL: Record<string, string> = {
  purchase: '采购',
  outsourcing: '外协',
  material: '物料',
  service: '服务',
};

function categoryText(category: unknown): string {
  const key = String(category ?? '');
  return CATEGORY_LABEL[key] ?? (key || '来源缺失');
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
      <ProtoPage
        eyebrow="PU-02 / 选择供应商"
        title="选择供应商"
        hint={
          <>
            从供应商库里挑一家（或几家）提交评审。<strong>评级为 0 表示现有数据从未评过分</strong>，
            这里显示「未评级」而不是 0.0 分——0 分和没评过是两件事。
          </>
        }
        tabs={[
          { label: '选择供应商（本步骤）', path: '/purchase/supplier-selector', current: true },
          { label: '比价选商', path: '/purchase/supplier-comparison' },
          { label: '采购需求分配', path: '/page/purchase-demand-allocation' },
          { label: '采购订单', path: '/page/purchase-order' },
        ]}
        stepLabel={{ title: '采购链', note: '需求 → 选商 → 比价 → 下单 → 到货' }}
        steps={[
          { title: '需求汇总', owner: '计划' },
          { title: '选商', owner: '采购', state: 'current' },
          { title: '比价', owner: '采购' },
          { title: '下单', owner: '采购' },
          { title: '到货', owner: '仓管' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '供应商', value: `${total} 家` },
              { label: '已选', value: `${selected.size} 项`, tone: 'amber' },
              { label: '本页未评级', value: `${items.filter((x) => !(x.rating > 0)).length} 家` },
            ]}
          />
        }
      >
      <ProtoSection
        title="供应商清单"
        meta={`共 ${total} 家`}
        lead="按名称或编码搜。类别是采购品类，不是准入等级；停用的供应商仍会显示，但不应再选——选之前先看状态这一列。"
      >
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

      <div className="table-scroll">
      <table className="ssr-table data-table">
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
                <td>{s.name || '来源缺失'}</td>
                <td>{categoryText(s.category)}</td>
                <td>{s.rating > 0 ? s.rating.toFixed(1) : '未评级'}</td>
                <td>{s.status === 'active' ? '启用' : '停用'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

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
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SupplierSelectorReview;
