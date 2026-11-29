import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.scheduleReview — 查看排程候选方案
 * 模块 TNET / 域 page
 *
 * 数据来源：T-D2-api-client 类型化 HTTP 客户端（接真 API，不 mock）。
 * 上游：T-schedule.change 提供候选方案变更接口。
 */

// ---------------------------------------------------------------------------
// 类型定义（与 T-D2-api-client 约定对齐）
// ---------------------------------------------------------------------------

export type ScheduleCandidateStatus = 'pending' | 'accepted' | 'rejected';

export interface ScheduleCandidate {
  id: string;
  planName: string;
  score: number;
  status: ScheduleCandidateStatus;
  createdAt: string;
  updatedAt: string;
  detail?: string;
}

export interface ScheduleReviewListResponse {
  items: ScheduleCandidate[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ScheduleReviewQuery {
  page?: number;
  pageSize?: number;
  status?: ScheduleCandidateStatus | 'all';
  keyword?: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 注入） */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ScheduleReviewErrorCode = {
  INVALID_QUERY: 'SCHEDULE_REVIEW_INVALID_QUERY',
  FETCH_FAILED: 'SCHEDULE_REVIEW_FETCH_FAILED',
  DUPLICATE_SUBMIT: 'SCHEDULE_REVIEW_DUPLICATE_SUBMIT',
  INVALID_ACTION: 'SCHEDULE_REVIEW_INVALID_ACTION',
} as const;

export type ScheduleReviewErrorCodeType =
  (typeof ScheduleReviewErrorCode)[keyof typeof ScheduleReviewErrorCode];

export class ScheduleReviewError extends Error {
  public readonly code: ScheduleReviewErrorCodeType;
  constructor(code: ScheduleReviewErrorCodeType, message: string) {
    super(message);
    this.name = 'ScheduleReviewError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

const VALID_STATUS: ReadonlyArray<ScheduleCandidateStatus | 'all'> = [
  'all',
  'pending',
  'accepted',
  'rejected',
];

export function validateQuery(input: ScheduleReviewQuery): Required<ScheduleReviewQuery> {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;
  const status = input.status ?? 'all';
  const keyword = (input.keyword ?? '').trim();

  if (!Number.isInteger(page) || page < 1) {
    throw new ScheduleReviewError(
      ScheduleReviewErrorCode.INVALID_QUERY,
      `page 必须为 >=1 的整数，收到: ${String(input.page)}`,
    );
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new ScheduleReviewError(
      ScheduleReviewErrorCode.INVALID_QUERY,
      `pageSize 必须为 1..${MAX_PAGE_SIZE} 的整数，收到: ${String(input.pageSize)}`,
    );
  }
  if (!VALID_STATUS.includes(status)) {
    throw new ScheduleReviewError(
      ScheduleReviewErrorCode.INVALID_QUERY,
      `status 非法，收到: ${String(status)}`,
    );
  }
  if (keyword.length > 100) {
    throw new ScheduleReviewError(
      ScheduleReviewErrorCode.INVALID_QUERY,
      'keyword 长度不得超过 100',
    );
  }
  return { page, pageSize, status, keyword };
}

// ---------------------------------------------------------------------------
// service 层：拉取候选方案
// ---------------------------------------------------------------------------

export const SCHEDULE_REVIEW_LIST_PATH = '/api/tnet/schedule/candidates';
export const SCHEDULE_REVIEW_ACTION_PATH = '/api/tnet/schedule/candidates/action';

export async function fetchScheduleCandidates(
  client: TypedHttpClient,
  query: ScheduleReviewQuery,
): Promise<ScheduleReviewListResponse> {
  const safe = validateQuery(query);
  try {
    const res = await client.get<ScheduleReviewListResponse>(SCHEDULE_REVIEW_LIST_PATH, {
      page: safe.page,
      pageSize: safe.pageSize,
      status: safe.status,
      keyword: safe.keyword || undefined,
    });
    if (!res || !Array.isArray(res.items)) {
      throw new ScheduleReviewError(
        ScheduleReviewErrorCode.FETCH_FAILED,
        '服务端返回结构非法：缺少 items',
      );
    }
    return res;
  } catch (err) {
    if (err instanceof ScheduleReviewError) throw err;
    const message = err instanceof Error ? err.message : String(err);
    throw new ScheduleReviewError(
      ScheduleReviewErrorCode.FETCH_FAILED,
      `拉取排程候选方案失败: ${message}`,
    );
  }
}

// ---------------------------------------------------------------------------
// 幂等提交：同一候选方案同一动作只提交一次
// ---------------------------------------------------------------------------

export type ScheduleReviewAction = 'accept' | 'reject';

const VALID_ACTION: ReadonlyArray<ScheduleReviewAction> = ['accept', 'reject'];

export function actionKey(candidateId: string, action: ScheduleReviewAction): string {
  return `${candidateId}::${action}`;
}

export async function submitCandidateAction(
  client: TypedHttpClient,
  candidateId: string,
  action: ScheduleReviewAction,
  submitted: Set<string>,
): Promise<{ id: string; status: ScheduleCandidateStatus }> {
  if (!candidateId || typeof candidateId !== 'string') {
    throw new ScheduleReviewError(
      ScheduleReviewErrorCode.INVALID_ACTION,
      'candidateId 不能为空',
    );
  }
  if (!VALID_ACTION.includes(action)) {
    throw new ScheduleReviewError(
      ScheduleReviewErrorCode.INVALID_ACTION,
      `action 非法，收到: ${String(action)}`,
    );
  }
  const key = actionKey(candidateId, action);
  if (submitted.has(key)) {
    throw new ScheduleReviewError(
      ScheduleReviewErrorCode.DUPLICATE_SUBMIT,
      `重复提交: ${key}`,
    );
  }
  submitted.add(key);
  try {
    return await client.post<{ id: string; status: ScheduleCandidateStatus }>(
      SCHEDULE_REVIEW_ACTION_PATH,
      { id: candidateId, action },
    );
  } catch (err) {
    submitted.delete(key);
    const message = err instanceof Error ? err.message : String(err);
    throw new ScheduleReviewError(
      ScheduleReviewErrorCode.FETCH_FAILED,
      `提交候选方案动作失败: ${message}`,
    );
  }
}

// ---------------------------------------------------------------------------
// 视图组件
// ---------------------------------------------------------------------------

export interface ScheduleReviewPageProps {
  client: TypedHttpClient;
  initialQuery?: ScheduleReviewQuery;
}

export function ScheduleReviewPage(props: ScheduleReviewPageProps): React.ReactElement {
  const { client, initialQuery } = props;
  const [query, setQuery] = useState<Required<ScheduleReviewQuery>>(() => {
    try {
      return validateQuery(initialQuery ?? {});
    } catch {
      return validateQuery({});
    }
  });
  const [data, setData] = useState<ScheduleReviewListResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted] = useState<Set<string>>(() => new Set<string>());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchScheduleCandidates(client, query);
      setData(res);
    } catch (err) {
      const e = err as ScheduleReviewError;
      setError(e.code ? `${e.code}: ${e.message}` : String(err));
    } finally {
      setLoading(false);
    }
  }, [client, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const onAction = useCallback(
    async (candidateId: string, action: ScheduleReviewAction) => {
      try {
        const res = await submitCandidateAction(client, candidateId, action, submitted);
        setData((prev) =>
          prev
            ? {
                ...prev,
                items: prev.items.map((it) =>
                  it.id === res.id ? { ...it, status: res.status } : it,
                ),
              }
            : prev,
        );
      } catch (err) {
        const e = err as ScheduleReviewError;
        setError(e.code ? `${e.code}: ${e.message}` : String(err));
      }
    },
    [client, submitted],
  );

  const rows = useMemo(() => data?.items ?? [], [data]);

  return (
    <div className="schedule-review-page" data-testid="schedule-review-page">
      <header className="schedule-review-header">
        <h1>查看排程候选方案</h1>
        <div className="schedule-review-filters">
          <label>
            状态
            <select
              data-testid="status-filter"
              value={query.status}
              onChange={(e) =>
                setQuery((q) => ({ ...q, status: e.target.value as ScheduleReviewQuery['status'] & string, page: 1 }))
              }
            >
              <option value="all">全部</option>
              <option value="pending">待处理</option>
              <option value="accepted">已接受</option>
              <option value="rejected">已拒绝</option>
            </select>
          </label>
          <label>
            关键字
            <input
              data-testid="keyword-input"
              type="text"
              value={query.keyword}
              onChange={(e) => setQuery((q) => ({ ...q, keyword: e.target.value, page: 1 }))}
            />
          </label>
          <button type="button" data-testid="refresh-btn" onClick={() => void load()}>
            刷新
          </button>
        </div>
      </header>

      {loading ? <div data-testid="loading">加载中…</div> : null}
      {error ? (
        <div data-testid="error" role="alert" className="schedule-review-error">
          {error}
        </div>
      ) : null}

      <table className="schedule-review-table">
        <thead>
          <tr>
            <th>方案名</th>
            <th>评分</th>
            <th>状态</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && !loading ? (
            <tr>
              <td colSpan={5} data-testid="empty">
                暂无候选方案
              </td>
            </tr>
          ) : null}
          {rows.map((row) => (
            <tr key={row.id} data-testid={`row-${row.id}`}>
              <td>{row.planName}</td>
              <td>{row.score.toFixed(2)}</td>
              <td>{row.status}</td>
              <td>{row.updatedAt}</td>
              <td>
                <button
                  type="button"
                  data-testid={`accept-${row.id}`}
                  disabled={row.status !== 'pending'}
                  onClick={() => void onAction(row.id, 'accept')}
                >
                  接受
                </button>
                <button
                  type="button"
                  data-testid={`reject-${row.id}`}
                  disabled={row.status !== 'pending'}
                  onClick={() => void onAction(row.id, 'reject')}
                >
                  拒绝
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer className="schedule-review-pager">
        <button
          type="button"
          data-testid="prev-page"
          disabled={query.page <= 1}
          onClick={() => setQuery((q) => ({ ...q, page: Math.max(1, q.page - 1) }))}
        >
          上一页
        </button>
        <span data-testid="page-info">
          第 {query.page} 页 / 共 {data ? Math.max(1, Math.ceil(data.total / query.pageSize)) : 1} 页
        </span>
        <button
          type="button"
          data-testid="next-page"
          disabled={data ? query.page * query.pageSize >= data.total : true}
          onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default ScheduleReviewPage;
