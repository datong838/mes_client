import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * 质量异常处理页面（TNET / page 域）
 *
 * 数据来源：真实 HTTP API（不 mock）。
 * 通过注入的 apiClient（类型化 HTTP 客户端，来自 T-D2-api-client）访问后端。
 * 后端接口约定：
 *   GET  /api/tnet/quality/exception-followup?status=&keyword=&page=&pageSize=
 *   POST /api/tnet/quality/exception-followup/:id/followup
 *   POST /api/tnet/quality/exception-followup/:id/close
 */

export type QualityExceptionStatus = 'OPEN' | 'PROCESSING' | 'CLOSED';

export interface QualityExceptionItem {
  id: string;
  code: string;
  title: string;
  status: QualityExceptionStatus;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  owner: string;
  createdAt: string;
  updatedAt: string;
  remark?: string;
}

export interface QualityExceptionListQuery {
  status?: QualityExceptionStatus | '';
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface QualityExceptionListResult {
  items: QualityExceptionItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface FollowupPayload {
  exceptionId: string;
  content: string;
  operator: string;
}

export interface ClosePayload {
  exceptionId: string;
  resolution: string;
  operator: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现）。 */
export interface ApiClientLike {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
}

export interface QualityExceptionFollowupProps {
  apiClient: ApiClientLike;
  /** 当前操作人，用于跟进/关闭提交。 */
  operator?: string;
  /** 初始筛选状态，便于测试与深链。 */
  initialStatus?: QualityExceptionStatus | '';
  initialKeyword?: string;
  pageSize?: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class QualityExceptionApiError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'QualityExceptionApiError';
    this.code = code;
  }
}

const BASE_URL = '/api/tnet/quality/exception-followup';

const STATUS_LABEL: Record<QualityExceptionStatus, string> = {
  OPEN: '待处理',
  PROCESSING: '处理中',
  CLOSED: '已关闭',
};

const SEVERITY_LABEL: Record<QualityExceptionItem['severity'], string> = {
  LOW: '低',
  MEDIUM: '中',
  HIGH: '高',
};

/** 入参校验：分页参数必须为正整数。 */
export function validateListQuery(query: QualityExceptionListQuery): ApiErrorShape | null {
  if (!Number.isInteger(query.page) || query.page < 1) {
    return { code: 'INVALID_PAGE', message: '页码必须为大于等于 1 的整数' };
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    return { code: 'INVALID_PAGE_SIZE', message: '每页条数必须在 1 到 200 之间' };
  }
  if (query.status && !['OPEN', 'PROCESSING', 'CLOSED'].includes(query.status)) {
    return { code: 'INVALID_STATUS', message: '状态取值非法' };
  }
  return null;
}

/** 入参校验：跟进内容与操作人必填。 */
export function validateFollowupPayload(payload: FollowupPayload): ApiErrorShape | null {
  if (!payload.exceptionId || payload.exceptionId.trim().length === 0) {
    return { code: 'INVALID_EXCEPTION_ID', message: '异常单号不能为空' };
  }
  if (!payload.content || payload.content.trim().length === 0) {
    return { code: 'INVALID_CONTENT', message: '跟进内容不能为空' };
  }
  if (payload.content.trim().length > 500) {
    return { code: 'CONTENT_TOO_LONG', message: '跟进内容不能超过 500 字' };
  }
  if (!payload.operator || payload.operator.trim().length === 0) {
    return { code: 'INVALID_OPERATOR', message: '操作人不能为空' };
  }
  return null;
}

/** 入参校验：关闭原因与操作人必填。 */
export function validateClosePayload(payload: ClosePayload): ApiErrorShape | null {
  if (!payload.exceptionId || payload.exceptionId.trim().length === 0) {
    return { code: 'INVALID_EXCEPTION_ID', message: '异常单号不能为空' };
  }
  if (!payload.resolution || payload.resolution.trim().length === 0) {
    return { code: 'INVALID_RESOLUTION', message: '关闭原因不能为空' };
  }
  if (!payload.operator || payload.operator.trim().length === 0) {
    return { code: 'INVALID_OPERATOR', message: '操作人不能为空' };
  }
  return null;
}

/** 幂等键：同一异常单 + 同一操作 + 同一内容视为重复提交。 */
export function buildIdempotencyKey(exceptionId: string, action: string, content: string): string {
  return `${exceptionId}::${action}::${content.trim()}`;
}

/** 数据访问层：封装真实 HTTP 调用。 */
export class QualityExceptionRepo {
  constructor(private readonly client: ApiClientLike) {}

  async list(query: QualityExceptionListQuery): Promise<QualityExceptionListResult> {
    const err = validateListQuery(query);
    if (err) {
      throw new QualityExceptionApiError(err.code, err.message);
    }
    const params: Record<string, unknown> = {
      page: query.page,
      pageSize: query.pageSize,
    };
    if (query.status) params.status = query.status;
    if (query.keyword && query.keyword.trim().length > 0) params.keyword = query.keyword.trim();
    return this.client.get<QualityExceptionListResult>(BASE_URL, params);
  }

  async followup(payload: FollowupPayload): Promise<QualityExceptionItem> {
    const err = validateFollowupPayload(payload);
    if (err) {
      throw new QualityExceptionApiError(err.code, err.message);
    }
    return this.client.post<QualityExceptionItem>(
      `${BASE_URL}/${encodeURIComponent(payload.exceptionId)}/followup`,
      { content: payload.content.trim(), operator: payload.operator.trim() },
    );
  }

  async close(payload: ClosePayload): Promise<QualityExceptionItem> {
    const err = validateClosePayload(payload);
    if (err) {
      throw new QualityExceptionApiError(err.code, err.message);
    }
    return this.client.post<QualityExceptionItem>(
      `${BASE_URL}/${encodeURIComponent(payload.exceptionId)}/close`,
      { resolution: payload.resolution.trim(), operator: payload.operator.trim() },
    );
  }
}

/** 业务层：编排列表加载与提交动作，含幂等去重。 */
export class QualityExceptionService {
  private readonly repo: QualityExceptionRepo;
  private readonly submitted = new Set<string>();

  constructor(client: ApiClientLike) {
    this.repo = new QualityExceptionRepo(client);
  }

  list(query: QualityExceptionListQuery): Promise<QualityExceptionListResult> {
    return this.repo.list(query);
  }

  async submitFollowup(payload: FollowupPayload): Promise<QualityExceptionItem> {
    const key = buildIdempotencyKey(payload.exceptionId, 'followup', payload.content);
    if (this.submitted.has(key)) {
      throw new QualityExceptionApiError('DUPLICATE_SUBMIT', '该跟进内容已提交，请勿重复操作');
    }
    const result = await this.repo.followup(payload);
    this.submitted.add(key);
    return result;
  }

  async submitClose(payload: ClosePayload): Promise<QualityExceptionItem> {
    const key = buildIdempotencyKey(payload.exceptionId, 'close', payload.resolution);
    if (this.submitted.has(key)) {
      throw new QualityExceptionApiError('DUPLICATE_SUBMIT', '该关闭操作已提交，请勿重复操作');
    }
    const result = await this.repo.close(payload);
    this.submitted.add(key);
    return result;
  }
}

interface FollowupFormState {
  exceptionId: string;
  content: string;
}

interface CloseFormState {
  exceptionId: string;
  resolution: string;
}

export const QualityExceptionFollowup: React.FC<QualityExceptionFollowupProps> = ({
  apiClient,
  operator = 'system',
  initialStatus = '',
  initialKeyword = '',
  pageSize = 20,
}) => {
  const service = useMemo(() => new QualityExceptionService(apiClient), [apiClient]);

  const [status, setStatus] = useState<QualityExceptionStatus | ''>(initialStatus);
  const [keyword, setKeyword] = useState<string>(initialKeyword);
  const [page, setPage] = useState<number>(1);
  const [items, setItems] = useState<QualityExceptionItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  const [followupForm, setFollowupForm] = useState<FollowupFormState>({ exceptionId: '', content: '' });
  const [closeForm, setCloseForm] = useState<CloseFormState>({ exceptionId: '', resolution: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await service.list({ status, keyword, page, pageSize });
      setItems(result.items);
      setTotal(result.total);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '加载质量异常列表失败';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [service, status, keyword, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleFollowup = useCallback(async () => {
    setError('');
    setNotice('');
    try {
      await service.submitFollowup({
        exceptionId: followupForm.exceptionId,
        content: followupForm.content,
        operator,
      });
      setNotice('跟进已提交');
      setFollowupForm({ exceptionId: '', content: '' });
      await load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : '跟进提交失败';
      setError(msg);
    }
  }, [service, followupForm, operator, load]);

  const handleClose = useCallback(async () => {
    setError('');
    setNotice('');
    try {
      await service.submitClose({
        exceptionId: closeForm.exceptionId,
        resolution: closeForm.resolution,
        operator,
      });
      setNotice('异常已关闭');
      setCloseForm({ exceptionId: '', resolution: '' });
      await load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : '关闭失败';
      setError(msg);
    }
  }, [service, closeForm, operator, load]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="quality-exception-followup" data-testid="quality-exception-followup">
      <header className="qef-header">
        <h2>质量异常处理</h2>
        <span className="qef-total" data-testid="qef-total">
          共 {total} 条
        </span>
      </header>

      <section className="qef-filters">
        <label>
          状态
          <select
            data-testid="qef-status-filter"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as QualityExceptionStatus | '');
              setPage(1);
            }}
          >
            <option value="">全部</option>
            <option value="OPEN">待处理</option>
            <option value="PROCESSING">处理中</option>
            <option value="CLOSED">已关闭</option>
          </select>
        </label>
        <label>
          关键字
          <input
            data-testid="qef-keyword"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            placeholder="异常单号/标题"
          />
        </label>
        <button type="button" data-testid="qef-refresh" onClick={() => void load()}>
          刷新
        </button>
      </section>

      {error ? (
        <div className="qef-error" data-testid="qef-error" role="alert">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="qef-notice" data-testid="qef-notice">
          {notice}
        </div>
      ) : null}

      <section className="qef-list">
        {loading ? (
          <div data-testid="qef-loading">加载中…</div>
        ) : items.length === 0 ? (
          <div data-testid="qef-empty">暂无质量异常</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>异常单号</th>
                <th>标题</th>
                <th>状态</th>
                <th>严重度</th>
                <th>责任人</th>
                <th>更新时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} data-testid={`qef-row-${item.id}`}>
                  <td>{item.code}</td>
                  <td>{item.title}</td>
                  <td>{STATUS_LABEL[item.status]}</td>
                  <td>{SEVERITY_LABEL[item.severity]}</td>
                  <td>{item.owner}</td>
                  <td>{item.updatedAt}</td>
                  <td>
                    <button
                      type="button"
                      data-testid={`qef-followup-${item.id}`}
                      onClick={() => setFollowupForm({ exceptionId: item.id, content: '' })}
                    >
                      跟进
                    </button>
                    <button
                      type="button"
                      data-testid={`qef-close-${item.id}`}
                      onClick={() => setCloseForm({ exceptionId: item.id, resolution: '' })}
                    >
                      关闭
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="qef-pagination">
        <button
          type="button"
          data-testid="qef-prev"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="qef-page-indicator">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          data-testid="qef-next"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </section>

      <section className="qef-followup-form">
        <h3>提交跟进</h3>
        <label>
          异常单号
          <input
            data-testid="qef-followup-id"
            value={followupForm.exceptionId}
            onChange={(e) => setFollowupForm((f) => ({ ...f, exceptionId: e.target.value }))}
          />
        </label>
        <label>
          跟进内容
          <textarea
            data-testid="qef-followup-content"
            value={followupForm.content}
            onChange={(e) => setFollowupForm((f) => ({ ...f, content: e.target.value }))}
          />
        </label>
        <button type="button" data-testid="qef-followup-submit" onClick={() => void handleFollowup()}>
          提交跟进
        </button>
      </section>

      <section className="qef-close-form">
        <h3>关闭异常</h3>
        <label>
          异常单号
          <input
            data-testid="qef-close-id"
            value={closeForm.exceptionId}
            onChange={(e) => setCloseForm((f) => ({ ...f, exceptionId: e.target.value }))}
          />
        </label>
        <label>
          关闭原因
          <textarea
            data-testid="qef-close-resolution"
            value={closeForm.resolution}
            onChange={(e) => setCloseForm((f) => ({ ...f, resolution: e.target.value }))}
          />
        </label>
        <button type="button" data-testid="qef-close-submit" onClick={() => void handleClose()}>
          关闭异常
        </button>
      </section>
    </div>
  );
};

export default QualityExceptionFollowup;
