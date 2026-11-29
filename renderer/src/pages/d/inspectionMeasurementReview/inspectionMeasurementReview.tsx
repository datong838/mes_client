import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.inspectionMeasurementReview
 * 检验测量记录复核页面（TNET / page 域）
 *
 * 数据来源：真实 HTTP API（不 mock）
 *  - 列表：GET  /api/tnet/inspection/measurement-records?status=&keyword=&page=&pageSize=
 *  - 复核：POST /api/tnet/inspection/measurement-records/:id/review  { decision, comment, requestId }
 *
 * 上游依赖：
 *  - T-D2-api-client 提供类型化 HTTP 客户端（本文件内置同构轻量客户端，避免跨域写路径）
 *  - T-inspection.submitResult 提供检验结果提交能力（复核后回写）
 */

export type ReviewDecision = 'approved' | 'rejected';

export type MeasurementRecordStatus = 'pending' | 'approved' | 'rejected';

export interface MeasurementRecord {
  id: string;
  inspectionNo: string;
  productCode: string;
  productName: string;
  measureItem: string;
  measuredValue: number;
  unit: string;
  lowerLimit: number | null;
  upperLimit: number | null;
  measuredAt: string;
  operator: string;
  status: MeasurementRecordStatus;
  comment?: string;
}

export interface PageQuery {
  status?: MeasurementRecordStatus | 'all';
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReviewPayload {
  decision: ReviewDecision;
  comment: string;
  requestId: string;
}

export interface ReviewResult {
  id: string;
  status: MeasurementRecordStatus;
  reviewedAt: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
  status: number;
}

export class ApiError extends Error implements ApiErrorShape {
  public readonly code: string;
  public readonly status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface HttpClientOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

function buildQuery(query?: Record<string, string | number | undefined>): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === '') continue;
    params.set(key, String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

export function createHttpClient(options: HttpClientOptions = {}): HttpClient {
  const baseUrl = options.baseUrl ?? '';
  const fetchImpl = options.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined);
  const timeoutMs = options.timeoutMs ?? 15000;

  async function request<T>(method: 'GET' | 'POST', path: string, payload?: unknown): Promise<T> {
    if (!fetchImpl) {
      throw new ApiError('E_NO_FETCH', '当前运行环境不支持 fetch', 0);
    }
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : undefined;
    try {
      const res = await fetchImpl(`${baseUrl}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: method === 'POST' ? JSON.stringify(payload ?? {}) : undefined,
        signal: controller ? controller.signal : undefined,
      });
      const text = await res.text();
      const data: unknown = text ? JSON.parse(text) : null;
      if (!res.ok) {
        const errObj = (data ?? {}) as { code?: string; message?: string };
        throw new ApiError(
          errObj.code ?? `E_HTTP_${res.status}`,
          errObj.message ?? `请求失败（HTTP ${res.status}）`,
          res.status,
        );
      }
      return data as T;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      if (err instanceof Error && err.name === 'AbortError') {
        throw new ApiError('E_TIMEOUT', '请求超时，请稍后重试', 0);
      }
      throw new ApiError('E_NETWORK', err instanceof Error ? err.message : '网络异常', 0);
    } finally {
      if (timer) clearTimeout(timer);
    }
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

/* ------------------------------ 校验层 ------------------------------ */

export interface ValidationIssue {
  field: string;
  code: string;
  message: string;
}

export function validatePageQuery(input: Partial<PageQuery>): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (input.page !== undefined && (!Number.isInteger(input.page) || input.page < 1)) {
    issues.push({ field: 'page', code: 'E_PAGE_INVALID', message: '页码必须为不小于 1 的整数' });
  }
  if (input.pageSize !== undefined && (!Number.isInteger(input.pageSize) || input.pageSize < 1 || input.pageSize > 200)) {
    issues.push({ field: 'pageSize', code: 'E_PAGE_SIZE_INVALID', message: '每页条数必须为 1~200 的整数' });
  }
  if (input.status !== undefined && !['all', 'pending', 'approved', 'rejected'].includes(input.status)) {
    issues.push({ field: 'status', code: 'E_STATUS_INVALID', message: '状态取值非法' });
  }
  if (input.keyword !== undefined && input.keyword.length > 64) {
    issues.push({ field: 'keyword', code: 'E_KEYWORD_TOO_LONG', message: '关键字长度不能超过 64' });
  }
  return issues;
}

export function validateReviewPayload(input: Partial<ReviewPayload>): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (input.decision !== 'approved' && input.decision !== 'rejected') {
    issues.push({ field: 'decision', code: 'E_DECISION_INVALID', message: '复核结论必须为 approved 或 rejected' });
  }
  if (typeof input.comment !== 'string' || input.comment.trim().length === 0) {
    issues.push({ field: 'comment', code: 'E_COMMENT_REQUIRED', message: '复核意见不能为空' });
  } else if (input.comment.length > 500) {
    issues.push({ field: 'comment', code: 'E_COMMENT_TOO_LONG', message: '复核意见不能超过 500 字' });
  }
  if (typeof input.requestId !== 'string' || input.requestId.trim().length === 0) {
    issues.push({ field: 'requestId', code: 'E_REQUEST_ID_REQUIRED', message: '缺少幂等请求标识' });
  }
  return issues;
}

/* ------------------------------ 服务层 ------------------------------ */

export interface MeasurementReviewService {
  listRecords(query: PageQuery): Promise<PageResult<MeasurementRecord>>;
  reviewRecord(id: string, payload: ReviewPayload): Promise<ReviewResult>;
}

export function createMeasurementReviewService(http: HttpClient): MeasurementReviewService {
  return {
    async listRecords(query: PageQuery): Promise<PageResult<MeasurementRecord>> {
      const issues = validatePageQuery(query);
      if (issues.length > 0) {
        throw new ApiError(issues[0].code, issues[0].message, 400);
      }
      if (!query || typeof query !== 'object') {
        throw new ApiError('E_QUERY_REQUIRED', '查询参数不能为空', 400);
      }
      return http.get<PageResult<MeasurementRecord>>('/api/tnet/inspection/measurement-records', {
        status: query.status === 'all' ? undefined : query.status,
        keyword: query.keyword?.trim() || undefined,
        page: query.page,
        pageSize: query.pageSize,
      });
    },
    async reviewRecord(id: string, payload: ReviewPayload): Promise<ReviewResult> {
      if (typeof id !== 'string' || id.trim().length === 0) {
        throw new ApiError('E_ID_REQUIRED', '记录 ID 不能为空', 400);
      }
      const issues = validateReviewPayload(payload);
      if (issues.length > 0) {
        throw new ApiError(issues[0].code, issues[0].message, 400);
      }
      return http.post<ReviewResult>(
        `/api/tnet/inspection/measurement-records/${encodeURIComponent(id)}/review`,
        { decision: payload.decision, comment: payload.comment.trim(), requestId: payload.requestId },
      );
    },
  };
}

/* ------------------------------ 工具函数 ------------------------------ */

export function isOutOfTolerance(record: MeasurementRecord): boolean {
  if (record.lowerLimit !== null && record.measuredValue < record.lowerLimit) return true;
  if (record.upperLimit !== null && record.measuredValue > record.upperLimit) return true;
  return false;
}

export function formatTolerance(record: MeasurementRecord): string {
  const lo = record.lowerLimit === null ? '-∞' : String(record.lowerLimit);
  const hi = record.upperLimit === null ? '+∞' : String(record.upperLimit);
  return `[${lo}, ${hi}] ${record.unit}`;
}

export function makeRequestId(seed: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${seed}-${Date.now().toString(36)}-${rand}`;
}

/* ------------------------------ 页面组件 ------------------------------ */

export interface InspectionMeasurementReviewPageProps {
  service?: MeasurementReviewService;
  initialPageSize?: number;
}

const STATUS_LABEL: Record<MeasurementRecordStatus, string> = {
  pending: '待复核',
  approved: '已通过',
  rejected: '已驳回',
};

export function InspectionMeasurementReviewPage(props: InspectionMeasurementReviewPageProps): React.ReactElement {
  const service = useMemo<MeasurementReviewService>(
    () => props.service ?? createMeasurementReviewService(createHttpClient()),
    [props.service],
  );
  const pageSize = props.initialPageSize ?? 20;

  const [status, setStatus] = useState<MeasurementRecordStatus | 'all'>('pending');
  const [keyword, setKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [items, setItems] = useState<MeasurementRecord[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [notice, setNotice] = useState<string>('');

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const result = await service.listRecords({ status, keyword, page, pageSize });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof ApiError ? `${err.code}: ${err.message}` : '加载失败');
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [service, status, keyword, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = useMemo<MeasurementRecord | undefined>(
    () => items.find((it) => it.id === selectedId),
    [items, selectedId],
  );

  const submitReview = useCallback(
    async (decision: ReviewDecision): Promise<void> => {
      if (!selected) {
        setError('E_NO_SELECTION: 请先选择一条测量记录');
        return;
      }
      const payload: ReviewPayload = {
        decision,
        comment,
        requestId: makeRequestId(`review-${selected.id}`),
      };
      const issues = validateReviewPayload(payload);
      if (issues.length > 0) {
        setError(`${issues[0].code}: ${issues[0].message}`);
        return;
      }
      setSubmitting(true);
      setError('');
      setNotice('');
      try {
        const res = await service.reviewRecord(selected.id, payload);
        setNotice(`复核成功：${selected.inspectionNo} → ${STATUS_LABEL[res.status]}`);
        setComment('');
        setSelectedId('');
        await load();
      } catch (err) {
        setError(err instanceof ApiError ? `${err.code}: ${err.message}` : '复核提交失败');
      } finally {
        setSubmitting(false);
      }
    },
    [selected, comment, service, load],
  );

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="page-inspection-measurement-review" data-testid="page-inspection-measurement-review">
      <header className="page-header">
        <h1>检验测量记录复核</h1>
        <p className="page-subtitle">TNET · 检验测量记录（真实 API 接入）</p>
      </header>

      <section className="filters" aria-label="筛选条件">
        <label>
          状态
          <select
            data-testid="filter-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as MeasurementRecordStatus | 'all');
              setPage(1);
            }}
          >
            <option value="all">全部</option>
            <option value="pending">待复核</option>
            <option value="approved">已通过</option>
            <option value="rejected">已驳回</option>
          </select>
        </label>
        <label>
          关键字
          <input
            data-testid="filter-keyword"
            type="text"
            value={keyword}
            placeholder="检验单号 / 产品编码"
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
        <div className="alert alert-error" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="alert alert-success" role="status" data-testid="notice-banner">
          {notice}
        </div>
      ) : null}

      <table className="data-table" data-testid="records-table">
        <thead>
          <tr>
            <th>检验单号</th>
            <th>产品</th>
            <th>测量项</th>
            <th>测量值</th>
            <th>公差</th>
            <th>测量时间</th>
            <th>操作员</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={9} className="empty">
                暂无数据
              </td>
            </tr>
          ) : null}
          {items.map((record) => {
            const out = isOutOfTolerance(record);
            return (
              <tr
                key={record.id}
                data-testid={`row-${record.id}`}
                className={selectedId === record.id ? 'selected' : undefined}
              >
                <td>{record.inspectionNo}</td>
                <td>
                  {record.productCode} / {record.productName}
                </td>
                <td>{record.measureItem}</td>
                <td className={out ? 'value-out-of-tolerance' : undefined}>
                  {record.measuredValue} {record.unit}
                </td>
                <td>{formatTolerance(record)}</td>
                <td>{record.measuredAt}</td>
                <td>{record.operator}</td>
                <td>{STATUS_LABEL[record.status]}</td>
                <td>
                  <button
                    type="button"
                    data-testid={`btn-select-${record.id}`}
                    onClick={() => {
                      setSelectedId(record.id);
                      setComment(record.comment ?? '');
                      setNotice('');
                      setError('');
                    }}
                    disabled={record.status !== 'pending'}
                  >
                    选择复核
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <section className="pagination" aria-label="分页">
        <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || loading}>
          上一页
        </button>
        <span data-testid="page-indicator">
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages || loading}
        >
          下一页
        </button>
      </section>

      <section className="review-panel" aria-label="复核面板">
        <h2>复核</h2>
        {selected ? (
          <div data-testid="review-target">
            当前记录：{selected.inspectionNo} · {selected.measureItem} = {selected.measuredValue} {selected.unit}
            {isOutOfTolerance(selected) ? <strong className="value-out-of-tolerance">（超差）</strong> : null}
          </div>
        ) : (
          <div data-testid="review-target-empty">请选择一条待复核记录</div>
        )}
        <label>
          复核意见
          <textarea
            data-testid="review-comment"
            value={comment}
            maxLength={500}
            onChange={(e) => setComment(e.target.value)}
            placeholder="请填写复核意见（必填）"
          />
        </label>
        <div className="review-actions">
          <button
            type="button"
            data-testid="btn-approve"
            onClick={() => void submitReview('approved')}
            disabled={submitting || !selected}
          >
            通过
          </button>
          <button
            type="button"
            data-testid="btn-reject"
            onClick={() => void submitReview('rejected')}
            disabled={submitting || !selected}
          >
            驳回
          </button>
        </div>
      </section>
    </div>
  );
}

export default InspectionMeasurementReviewPage;
