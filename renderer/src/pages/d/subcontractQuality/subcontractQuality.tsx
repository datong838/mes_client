import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.subcontractQuality —— 委外回收质量与返工 页面
 *
 * 数据来源：真实 HTTP API（不 mock）。
 *  - 列表：GET  /api/subcontract/quality/recovery?status=&keyword=
 *  - 详情：GET  /api/subcontract/quality/recovery/:id
 *  - 返工：POST /api/subcontract/quality/rework   （幂等键 Idempotency-Key）
 *  - 关闭：POST /api/subcontract/quality/close    （幂等键 Idempotency-Key）
 */

export type RecoveryStatus = 'PENDING' | 'INSPECTING' | 'REWORK' | 'CLOSED';

export interface RecoveryRecord {
  id: string;
  dispatchNo: string;
  supplierName: string;
  materialCode: string;
  materialName: string;
  receivedQty: number;
  qualifiedQty: number;
  rejectedQty: number;
  status: RecoveryStatus;
  receivedAt: string;
  inspector: string;
  remark: string;
}

export interface RecoveryListQuery {
  status?: RecoveryStatus | '';
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface RecoveryListResult {
  items: RecoveryRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReworkPayload {
  recordId: string;
  reworkQty: number;
  reason: string;
}

export interface ClosePayload {
  recordId: string;
  conclusion: string;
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
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

const API_BASE = '/api/subcontract/quality';

function buildQuery(query: Record<string, string | number | undefined>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === '') continue;
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  }
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

async function parseResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let body: unknown = undefined;
  if (text.length > 0) {
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      body = text;
    }
  }
  if (!res.ok) {
    const err = body as Partial<ApiErrorShape> | undefined;
    throw new ApiError(
      typeof err?.code === 'string' ? err.code : `HTTP_${res.status}`,
      typeof err?.message === 'string' ? err.message : `请求失败（HTTP ${res.status}）`,
    );
  }
  return body as T;
}

/** 默认基于 fetch 的真实 HTTP 客户端实现。 */
export function createFetchHttpClient(fetchImpl: typeof fetch = fetch): HttpClientLike {
  return {
    async get<T>(path: string, query: Record<string, string | number | undefined> = {}): Promise<T> {
      const res = await fetchImpl(`${API_BASE}${path}${buildQuery(query)}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'include',
      });
      return parseResponse<T>(res);
    },
    async post<T>(path: string, body: unknown, headers: Record<string, string> = {}): Promise<T> {
      const res = await fetchImpl(`${API_BASE}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
        credentials: 'include',
        body: JSON.stringify(body),
      });
      return parseResponse<T>(res);
    },
  };
}

/* ------------------------------ 校验层 ------------------------------ */

export function validateListQuery(query: RecoveryListQuery): ApiErrorShape | null {
  if (query.page !== undefined && (!Number.isInteger(query.page) || query.page < 1)) {
    return { code: 'INVALID_PAGE', message: '页码必须为大于 0 的整数' };
  }
  if (query.pageSize !== undefined && (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200)) {
    return { code: 'INVALID_PAGE_SIZE', message: '每页条数必须在 1~200 之间' };
  }
  if (query.status !== undefined && query.status !== '' && !['PENDING', 'INSPECTING', 'REWORK', 'CLOSED'].includes(query.status)) {
    return { code: 'INVALID_STATUS', message: '状态取值非法' };
  }
  return null;
}

export function validateReworkPayload(payload: ReworkPayload): ApiErrorShape | null {
  if (!payload.recordId || payload.recordId.trim().length === 0) {
    return { code: 'INVALID_RECORD_ID', message: '回收记录 ID 不能为空' };
  }
  if (!Number.isFinite(payload.reworkQty) || payload.reworkQty <= 0) {
    return { code: 'INVALID_REWORK_QTY', message: '返工数量必须大于 0' };
  }
  if (!payload.reason || payload.reason.trim().length < 2) {
    return { code: 'INVALID_REASON', message: '返工原因至少 2 个字符' };
  }
  return null;
}

export function validateClosePayload(payload: ClosePayload): ApiErrorShape | null {
  if (!payload.recordId || payload.recordId.trim().length === 0) {
    return { code: 'INVALID_RECORD_ID', message: '回收记录 ID 不能为空' };
  }
  if (!payload.conclusion || payload.conclusion.trim().length < 2) {
    return { code: 'INVALID_CONCLUSION', message: '关闭结论至少 2 个字符' };
  }
  return null;
}

/* ------------------------------ 服务层 ------------------------------ */

export interface QualityService {
  list(query: RecoveryListQuery): Promise<RecoveryListResult>;
  detail(id: string): Promise<RecoveryRecord>;
  rework(payload: ReworkPayload, idempotencyKey: string): Promise<RecoveryRecord>;
  close(payload: ClosePayload, idempotencyKey: string): Promise<RecoveryRecord>;
}

export function createQualityService(http: HttpClientLike): QualityService {
  return {
    async list(query) {
      const invalid = validateListQuery(query);
      if (invalid) throw new ApiError(invalid.code, invalid.message);
      return http.get<RecoveryListResult>('/recovery', {
        status: query.status,
        keyword: query.keyword,
        page: query.page,
        pageSize: query.pageSize,
      });
    },
    async detail(id) {
      if (!id || id.trim().length === 0) {
        throw new ApiError('INVALID_RECORD_ID', '回收记录 ID 不能为空');
      }
      return http.get<RecoveryRecord>(`/recovery/${encodeURIComponent(id)}`);
    },
    async rework(payload, idempotencyKey) {
      const invalid = validateReworkPayload(payload);
      if (invalid) throw new ApiError(invalid.code, invalid.message);
      if (!idempotencyKey) throw new ApiError('MISSING_IDEMPOTENCY_KEY', '缺少幂等键');
      return http.post<RecoveryRecord>('/rework', payload, { 'Idempotency-Key': idempotencyKey });
    },
    async close(payload, idempotencyKey) {
      const invalid = validateClosePayload(payload);
      if (invalid) throw new ApiError(invalid.code, invalid.message);
      if (!idempotencyKey) throw new ApiError('MISSING_IDEMPOTENCY_KEY', '缺少幂等键');
      return http.post<RecoveryRecord>('/close', payload, { 'Idempotency-Key': idempotencyKey });
    },
  };
}

/* ------------------------------ 视图层 ------------------------------ */

export interface SubcontractQualityPageProps {
  /** 注入 HTTP 客户端；默认使用 fetch 真实请求。 */
  http?: HttpClientLike;
  /** 幂等键生成器，默认基于时间戳+随机数。 */
  idempotencyKeyFactory?: () => string;
}

const STATUS_LABEL: Record<RecoveryStatus, string> = {
  PENDING: '待检验',
  INSPECTING: '检验中',
  REWORK: '返工中',
  CLOSED: '已关闭',
};

function defaultIdempotencyKey(): string {
  return `sq-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function SubcontractQualityPage(props: SubcontractQualityPageProps): JSX.Element {
  const http = useMemo<HttpClientLike>(() => props.http ?? createFetchHttpClient(), [props.http]);
  const service = useMemo<QualityService>(() => createQualityService(http), [http]);
  const keyFactory = props.idempotencyKeyFactory ?? defaultIdempotencyKey;

  const [status, setStatus] = useState<RecoveryStatus | ''>('');
  const [keyword, setKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);

  const [items, setItems] = useState<RecoveryRecord[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');

  const [selected, setSelected] = useState<RecoveryRecord | null>(null);
  const [reworkQty, setReworkQty] = useState<string>('');
  const [reworkReason, setReworkReason] = useState<string>('');
  const [conclusion, setConclusion] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const result = await service.list({ status, keyword, page, pageSize });
      setItems(result.items);
      setTotal(result.total);
    } catch (e) {
      const err = e as ApiError;
      setError(err.message || '加载失败');
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [service, status, keyword, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSelect = useCallback(async (id: string): Promise<void> => {
    setError('');
    try {
      const record = await service.detail(id);
      setSelected(record);
      setReworkQty(String(record.rejectedQty > 0 ? record.rejectedQty : ''));
      setReworkReason('');
      setConclusion('');
    } catch (e) {
      const err = e as ApiError;
      setError(err.message || '详情加载失败');
    }
  }, [service]);

  const onSubmitRework = useCallback(async (): Promise<void> => {
    if (!selected) {
      setError('请先选择一条回收记录');
      return;
    }
    const payload: ReworkPayload = {
      recordId: selected.id,
      reworkQty: Number(reworkQty),
      reason: reworkReason,
    };
    const invalid = validateReworkPayload(payload);
    if (invalid) {
      setError(invalid.message);
      return;
    }
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const updated = await service.rework(payload, keyFactory());
      setSelected(updated);
      setNotice(`返工单已提交：${updated.id}`);
      await load();
    } catch (e) {
      const err = e as ApiError;
      setError(err.message || '返工提交失败');
    } finally {
      setSubmitting(false);
    }
  }, [selected, reworkQty, reworkReason, service, keyFactory, load]);

  const onSubmitClose = useCallback(async (): Promise<void> => {
    if (!selected) {
      setError('请先选择一条回收记录');
      return;
    }
    const payload: ClosePayload = { recordId: selected.id, conclusion };
    const invalid = validateClosePayload(payload);
    if (invalid) {
      setError(invalid.message);
      return;
    }
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const updated = await service.close(payload, keyFactory());
      setSelected(updated);
      setNotice(`回收记录已关闭：${updated.id}`);
      await load();
    } catch (e) {
      const err = e as ApiError;
      setError(err.message || '关闭失败');
    } finally {
      setSubmitting(false);
    }
  }, [selected, conclusion, service, keyFactory, load]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="page-subcontract-quality" data-testid="page-subcontract-quality">
      <header className="page-header">
        <h1>委外回收质量与返工</h1>
        <p className="page-desc">跟踪委外回收批次的检验结果、返工处理与关闭结论。</p>
      </header>

      <section className="toolbar" aria-label="筛选">
        <label>
          状态
          <select
            data-testid="filter-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as RecoveryStatus | '');
              setPage(1);
            }}
          >
            <option value="">全部</option>
            <option value="PENDING">待检验</option>
            <option value="INSPECTING">检验中</option>
            <option value="REWORK">返工中</option>
            <option value="CLOSED">已关闭</option>
          </select>
        </label>
        <label>
          关键字
          <input
            data-testid="filter-keyword"
            type="text"
            value={keyword}
            placeholder="派工单号 / 物料编码"
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <button type="button" data-testid="btn-refresh" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="alert alert-error" role="alert" data-testid="page-error">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="alert alert-success" role="status" data-testid="page-notice">
          {notice}
        </div>
      ) : null}

      <section className="table-wrap" aria-label="回收记录列表">
        <table data-testid="recovery-table">
          <thead>
            <tr>
              <th>派工单号</th>
              <th>供应商</th>
              <th>物料</th>
              <th>回收数量</th>
              <th>合格</th>
              <th>不合格</th>
              <th>状态</th>
              <th>回收时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={9} data-testid="empty-row">
                  {loading ? '加载中…' : '暂无数据'}
                </td>
              </tr>
            ) : (
              items.map((row) => (
                <tr key={row.id} data-testid={`row-${row.id}`}>
                  <td>{row.dispatchNo}</td>
                  <td>{row.supplierName}</td>
                  <td>
                    {row.materialCode} / {row.materialName}
                  </td>
                  <td>{row.receivedQty}</td>
                  <td>{row.qualifiedQty}</td>
                  <td>{row.rejectedQty}</td>
                  <td>{STATUS_LABEL[row.status]}</td>
                  <td>{row.receivedAt}</td>
                  <td>
                    <button type="button" data-testid={`btn-detail-${row.id}`} onClick={() => void onSelect(row.id)}>
                      详情
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="pager">
          <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            上一页
          </button>
          <span data-testid="pager-info">
            第 {page} / {totalPages} 页，共 {total} 条
          </span>
          <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)}>
            下一页
          </button>
        </div>
      </section>

      {selected ? (
        <section className="detail-panel" aria-label="回收记录详情" data-testid="detail-panel">
          <h2>详情：{selected.dispatchNo}</h2>
          <dl>
            <dt>供应商</dt>
            <dd>{selected.supplierName}</dd>
            <dt>物料</dt>
            <dd>
              {selected.materialCode} / {selected.materialName}
            </dd>
            <dt>回收 / 合格 / 不合格</dt>
            <dd>
              {selected.receivedQty} / {selected.qualifiedQty} / {selected.rejectedQty}
            </dd>
            <dt>检验员</dt>
            <dd>{selected.inspector}</dd>
            <dt>备注</dt>
            <dd>{selected.remark}</dd>
          </dl>

          <fieldset>
            <legend>返工处理</legend>
            <label>
              返工数量
              <input
                data-testid="input-rework-qty"
                type="number"
                min={1}
                value={reworkQty}
                onChange={(e) => setReworkQty(e.target.value)}
              />
            </label>
            <label>
              返工原因
              <input
                data-testid="input-rework-reason"
                type="text"
                value={reworkReason}
                onChange={(e) => setReworkReason(e.target.value)}
              />
            </label>
            <button type="button" data-testid="btn-rework" disabled={submitting} onClick={() => void onSubmitRework()}>
              提交返工
            </button>
          </fieldset>

          <fieldset>
            <legend>关闭结论</legend>
            <label>
              结论
              <input
                data-testid="input-conclusion"
                type="text"
                value={conclusion}
                onChange={(e) => setConclusion(e.target.value)}
              />
            </label>
            <button type="button" data-testid="btn-close" disabled={submitting} onClick={() => void onSubmitClose()}>
              关闭记录
            </button>
          </fieldset>
        </section>
      ) : null}
    </div>
  );
}

export default SubcontractQualityPage;
