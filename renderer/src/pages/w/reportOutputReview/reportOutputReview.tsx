import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface ReportOutputReviewRow {
  id: string;
  reportCode: string;
  reportName: string;
  outputType: string;
  period: string;
  submittedBy: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  remark: string;
}

export interface ReportOutputReviewQuery {
  keyword?: string;
  status?: 'pending' | 'approved' | 'rejected' | 'all';
  page?: number;
  pageSize?: number;
}

export interface ReportOutputReviewListResult {
  rows: ReportOutputReviewRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReportOutputReviewApi {
  list(query: ReportOutputReviewQuery): Promise<ReportOutputReviewListResult>;
  review(id: string, decision: 'approved' | 'rejected', remark: string): Promise<ReportOutputReviewRow>;
}

export type ReportOutputReviewErrorCode =
  | 'INVALID_QUERY'
  | 'INVALID_DECISION'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'NETWORK_ERROR';

export class ReportOutputReviewError extends Error {
  public readonly code: ReportOutputReviewErrorCode;

  constructor(code: ReportOutputReviewErrorCode, message: string) {
    super(message);
    this.name = 'ReportOutputReviewError';
    this.code = code;
  }
}

const STATUS_LABEL: Record<ReportOutputReviewRow['status'], string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已驳回',
};

const DEFAULT_PAGE_SIZE = 20;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function normalizeQuery(input: ReportOutputReviewQuery): Required<Pick<ReportOutputReviewQuery, 'page' | 'pageSize'>> & {
  keyword: string;
  status: NonNullable<ReportOutputReviewQuery['status']>;
} {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(page) || page < 1) {
    throw new ReportOutputReviewError('INVALID_QUERY', 'page 必须为大于 0 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ReportOutputReviewError('INVALID_QUERY', 'pageSize 必须在 1 到 200 之间');
  }
  const status = input.status ?? 'pending';
  if (!['pending', 'approved', 'rejected', 'all'].includes(status)) {
    throw new ReportOutputReviewError('INVALID_QUERY', 'status 取值非法');
  }
  const keyword = typeof input.keyword === 'string' ? input.keyword.trim() : '';
  return { page, pageSize, status, keyword };
}

function validateDecision(decision: string): asserts decision is 'approved' | 'rejected' {
  if (decision !== 'approved' && decision !== 'rejected') {
    throw new ReportOutputReviewError('INVALID_DECISION', '审核结论必须为 approved 或 rejected');
  }
}

function validateReviewInput(id: string, decision: string, remark: string): void {
  if (!isNonEmptyString(id)) {
    throw new ReportOutputReviewError('INVALID_DECISION', '报表输出记录 id 不能为空');
  }
  validateDecision(decision);
  if (decision === 'rejected' && !isNonEmptyString(remark)) {
    throw new ReportOutputReviewError('INVALID_DECISION', '驳回时必须填写审核意见');
  }
}

function buildQueryString(query: ReturnType<typeof normalizeQuery>): string {
  const params = new URLSearchParams();
  params.set('page', String(query.page));
  params.set('pageSize', String(query.pageSize));
  params.set('status', query.status);
  if (query.keyword) {
    params.set('keyword', query.keyword);
  }
  return params.toString();
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let code: ReportOutputReviewErrorCode = 'NETWORK_ERROR';
    if (response.status === 404) {
      code = 'NOT_FOUND';
    } else if (response.status === 409) {
      code = 'CONFLICT';
    } else if (response.status === 400) {
      code = 'INVALID_QUERY';
    }
    let message = `请求失败（HTTP ${response.status}）`;
    try {
      const body = (await response.json()) as { message?: unknown };
      if (isNonEmptyString(body.message)) {
        message = body.message;
      }
    } catch {
      // 忽略非 JSON 响应体
    }
    throw new ReportOutputReviewError(code, message);
  }
  return (await response.json()) as T;
}

export function createHttpReportOutputReviewApi(baseUrl: string, fetchImpl: typeof fetch = fetch): ReportOutputReviewApi {
  const root = baseUrl.replace(/\/+$/, '');
  return {
    async list(query: ReportOutputReviewQuery): Promise<ReportOutputReviewListResult> {
      const normalized = normalizeQuery(query);
      const response = await fetchImpl(`${root}/tnet/page/report-output-review?${buildQueryString(normalized)}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      return parseJsonResponse<ReportOutputReviewListResult>(response);
    },
    async review(id: string, decision: 'approved' | 'rejected', remark: string): Promise<ReportOutputReviewRow> {
      validateReviewInput(id, decision, remark);
      const response = await fetchImpl(`${root}/tnet/page/report-output-review/${encodeURIComponent(id)}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ decision, remark: remark.trim() }),
      });
      return parseJsonResponse<ReportOutputReviewRow>(response);
    },
  };
}

export interface ReportOutputReviewPageProps {
  api: ReportOutputReviewApi;
  initialKeyword?: string;
  initialStatus?: NonNullable<ReportOutputReviewQuery['status']>;
}

export function ReportOutputReviewPage(props: ReportOutputReviewPageProps): React.ReactElement {
  const { api, initialKeyword = '', initialStatus = 'pending' } = props;
  const [keyword, setKeyword] = useState<string>(initialKeyword);
  const [status, setStatus] = useState<NonNullable<ReportOutputReviewQuery['status']>>(initialStatus);
  const [page, setPage] = useState<number>(1);
  const [rows, setRows] = useState<ReportOutputReviewRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [activeId, setActiveId] = useState<string>('');
  const [remark, setRemark] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const pageSize = DEFAULT_PAGE_SIZE;

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const result = await api.list({ keyword, status, page, pageSize });
      setRows(result.rows);
      setTotal(result.total);
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载报表输出对照失败';
      setError(message);
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [api, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo<number>(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const handleSearch = useCallback((): void => {
    setPage(1);
    void load();
  }, [load]);

  const handleOpenReview = useCallback((row: ReportOutputReviewRow): void => {
    setActiveId(row.id);
    setRemark(row.remark ?? '');
  }, []);

  const handleSubmit = useCallback(
    async (decision: 'approved' | 'rejected'): Promise<void> => {
      if (!activeId) {
        setError('请先选择一条报表输出记录');
        return;
      }
      setSubmitting(true);
      setError('');
      try {
        validateReviewInput(activeId, decision, remark);
        const updated = await api.review(activeId, decision, remark);
        setRows((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
        setActiveId('');
        setRemark('');
      } catch (err) {
        const message = err instanceof Error ? err.message : '提交审核失败';
        setError(message);
      } finally {
        setSubmitting(false);
      }
    },
    [api, activeId, remark],
  );

  return (
    <div className="tnet-page tnet-report-output-review" data-testid="report-output-review-page">
      <header className="tnet-page__header">
        <h1>报表输出对照审核</h1>
        <p className="tnet-page__desc">查看受控报表输出对照，核对后提交审核结论。</p>
      </header>

      <section className="tnet-page__toolbar" aria-label="查询条件">
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="报表编码 / 名称 / 提交人"
            onChange={(event) => setKeyword(event.target.value)}
          />
        </label>
        <label>
          状态
          <select value={status} onChange={(event) => setStatus(event.target.value as NonNullable<ReportOutputReviewQuery['status']>)}>
            <option value="pending">待审核</option>
            <option value="approved">已通过</option>
            <option value="rejected">已驳回</option>
            <option value="all">全部</option>
          </select>
        </label>
        <button type="button" onClick={handleSearch} disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="tnet-page__error" role="alert" data-testid="report-output-review-error">
          {error}
        </div>
      ) : null}

      <section className="tnet-page__table" aria-label="报表输出对照列表">
        <table>
          <thead>
            <tr>
              <th>报表编码</th>
              <th>报表名称</th>
              <th>输出类型</th>
              <th>期间</th>
              <th>提交人</th>
              <th>提交时间</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && !loading ? (
              <tr>
                <td colSpan={8} className="tnet-page__empty">
                  暂无数据
                </td>
              </tr>
            ) : null}
            {rows.map((row) => (
              <tr key={row.id} data-testid={`report-output-review-row-${row.id}`}>
                <td>{row.reportCode}</td>
                <td>{row.reportName}</td>
                <td>{row.outputType}</td>
                <td>{row.period}</td>
                <td>{row.submittedBy}</td>
                <td>{row.submittedAt}</td>
                <td>{STATUS_LABEL[row.status]}</td>
                <td>
                  <button type="button" onClick={() => handleOpenReview(row)} disabled={row.status !== 'pending'}>
                    审核
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="tnet-page__pager" aria-label="分页">
        <button type="button" onClick={() => setPage((prev) => Math.max(1, prev - 1))} disabled={page <= 1 || loading}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
          disabled={page >= totalPages || loading}
        >
          下一页
        </button>
      </section>

      {activeId ? (
        <section className="tnet-page__review" aria-label="审核面板" data-testid="report-output-review-panel">
          <h2>审核意见</h2>
          <textarea
            value={remark}
            placeholder="驳回时必填"
            onChange={(event) => setRemark(event.target.value)}
            rows={4}
          />
          <div className="tnet-page__review-actions">
            <button type="button" onClick={() => void handleSubmit('approved')} disabled={submitting}>
              通过
            </button>
            <button type="button" onClick={() => void handleSubmit('rejected')} disabled={submitting}>
              驳回
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveId('');
                setRemark('');
              }}
              disabled={submitting}
            >
              取消
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default ReportOutputReviewPage;
