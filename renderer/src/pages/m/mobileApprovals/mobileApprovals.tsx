import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * M.page.mobileApprovals
 * 移动端审批列表页（TNET / page 域）。
 *
 * 依赖约定：
 * - T-D2-api-client: 类型化 HTTP 客户端接真 API（通过注入的 apiClient 使用，不 mock）
 * - T-M1-shell: client/renderer/src/shell/m/shell.tsx（页面由 shell 挂载）
 * - T-F1-workbench-home: client/renderer/src/framework/workbench-home/index.ts
 */

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ApprovalItem {
  id: string;
  title: string;
  applicant: string;
  submittedAt: string;
  status: ApprovalStatus;
  amount?: number;
}

export interface ApprovalListQuery {
  status?: ApprovalStatus;
  page?: number;
  pageSize?: number;
}

export interface ApprovalListResult {
  items: ApprovalItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApprovalActionPayload {
  id: string;
  action: 'approve' | 'reject';
  comment?: string;
}

export interface ApprovalActionRequest {
  idempotencyKey: string;
  payload: ApprovalActionPayload;
}

export interface ApprovalActionResponse {
  id: string;
  status: ApprovalStatus;
  idempotencyKey: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现）。 */
export interface ApiClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

export const APPROVALS_LIST_PATH = '/api/tnet/mobile/approvals';
export const APPROVALS_ACTION_PATH = '/api/tnet/mobile/approvals/action';

export type ErrorCode =
  | 'INVALID_QUERY'
  | 'INVALID_ACTION'
  | 'DUPLICATE_SUBMIT'
  | 'NETWORK_ERROR';

export interface PageError {
  code: ErrorCode;
  message: string;
}

export class MobileApprovalsError extends Error {
  public readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'MobileApprovalsError';
    this.code = code;
  }
}

const VALID_STATUSES: readonly ApprovalStatus[] = ['pending', 'approved', 'rejected'];

/** handler 层：入参校验 + 编排。 */
export function validateListQuery(query: ApprovalListQuery): ApprovalListQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new MobileApprovalsError('INVALID_QUERY', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new MobileApprovalsError('INVALID_QUERY', 'pageSize 必须为 1..100 的整数');
  }
  if (query.status !== undefined && !VALID_STATUSES.includes(query.status)) {
    throw new MobileApprovalsError('INVALID_QUERY', 'status 非法');
  }
  return { status: query.status, page, pageSize };
}

/** service 层：拉取审批列表（接真 API）。 */
export async function fetchApprovals(
  client: ApiClient,
  query: ApprovalListQuery,
): Promise<ApprovalListResult> {
  const safe = validateListQuery(query);
  try {
    const result = await client.get<ApprovalListResult>(APPROVALS_LIST_PATH, {
      status: safe.status,
      page: safe.page,
      pageSize: safe.pageSize,
    });
    if (!result || !Array.isArray(result.items)) {
      throw new MobileApprovalsError('NETWORK_ERROR', '返回数据格式非法');
    }
    return result;
  } catch (err) {
    if (err instanceof MobileApprovalsError) throw err;
    throw new MobileApprovalsError(
      'NETWORK_ERROR',
      err instanceof Error ? err.message : '网络请求失败',
    );
  }
}

/** handler 层：审批动作入参校验。 */
export function validateAction(payload: ApprovalActionPayload): ApprovalActionPayload {
  if (!payload || typeof payload.id !== 'string' || payload.id.trim() === '') {
    throw new MobileApprovalsError('INVALID_ACTION', 'id 不能为空');
  }
  if (payload.action !== 'approve' && payload.action !== 'reject') {
    throw new MobileApprovalsError('INVALID_ACTION', 'action 非法');
  }
  if (payload.comment !== undefined && typeof payload.comment !== 'string') {
    throw new MobileApprovalsError('INVALID_ACTION', 'comment 必须为字符串');
  }
  return { id: payload.id.trim(), action: payload.action, comment: payload.comment };
}

/** 幂等键生成（同一审批项 + 动作 + 内容 只提交一次）。 */
export function buildIdempotencyKey(payload: ApprovalActionPayload): string {
  return `${payload.id}:${payload.action}:${payload.comment ?? ''}`;
}

/** service 层：提交审批动作，带幂等去重（接真 API）。 */
export async function submitApproval(
  client: ApiClient,
  payload: ApprovalActionPayload,
  submittedKeys: Set<string>,
): Promise<ApprovalActionResponse> {
  const safe = validateAction(payload);
  const idempotencyKey = buildIdempotencyKey(safe);
  if (submittedKeys.has(idempotencyKey)) {
    throw new MobileApprovalsError('DUPLICATE_SUBMIT', '该审批已提交，请勿重复操作');
  }
  submittedKeys.add(idempotencyKey);
  try {
    const res = await client.post<ApprovalActionResponse>(
      APPROVALS_ACTION_PATH,
      safe,
      { 'Idempotency-Key': idempotencyKey },
    );
    if (!res || res.id !== safe.id) {
      throw new MobileApprovalsError('NETWORK_ERROR', '返回数据格式非法');
    }
    return res;
  } catch (err) {
    submittedKeys.delete(idempotencyKey);
    if (err instanceof MobileApprovalsError) throw err;
    throw new MobileApprovalsError(
      'NETWORK_ERROR',
      err instanceof Error ? err.message : '网络请求失败',
    );
  }
}

export interface MobileApprovalsProps {
  apiClient: ApiClient;
  initialStatus?: ApprovalStatus;
}

const STATUS_LABEL: Record<ApprovalStatus, string> = {
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
};

export function MobileApprovals(props: MobileApprovalsProps): JSX.Element {
  const { apiClient, initialStatus } = props;
  const [status, setStatus] = useState<ApprovalStatus | undefined>(initialStatus);
  const [items, setItems] = useState<ApprovalItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<PageError | null>(null);
  const submittedKeys = useMemo<Set<string>>(() => new Set<string>(), []);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchApprovals(apiClient, { status, page: 1, pageSize: 20 });
      setItems(result.items);
    } catch (err) {
      const e = err instanceof MobileApprovalsError
        ? err
        : new MobileApprovalsError('NETWORK_ERROR', '加载失败');
      setError({ code: e.code, message: e.message });
    } finally {
      setLoading(false);
    }
  }, [apiClient, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAction = useCallback(
    async (item: ApprovalItem, action: 'approve' | 'reject'): Promise<void> => {
      try {
        const res = await submitApproval(
          apiClient,
          { id: item.id, action },
          submittedKeys,
        );
        setItems((prev) =>
          prev.map((it) => (it.id === res.id ? { ...it, status: res.status } : it)),
        );
      } catch (err) {
        const e = err instanceof MobileApprovalsError
          ? err
          : new MobileApprovalsError('NETWORK_ERROR', '操作失败');
        setError({ code: e.code, message: e.message });
      }
    },
    [apiClient, submittedKeys],
  );

  return (
    <div className="m-mobile-approvals" data-testid="m-mobile-approvals">
      <header className="m-mobile-approvals__header">
        <h1>移动审批</h1>
        <div className="m-mobile-approvals__filters">
          {VALID_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              data-testid={`filter-${s}`}
              aria-pressed={status === s}
              onClick={() => setStatus(status === s ? undefined : s)}
            >
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </header>

      {loading ? <p data-testid="loading">加载中…</p> : null}
      {error ? (
        <p data-testid="error" role="alert" data-error-code={error.code}>
          {error.message}
        </p>
      ) : null}

      <ul className="m-mobile-approvals__list">
        {items.map((item) => (
          <li key={item.id} data-testid={`approval-${item.id}`}>
            <div className="m-mobile-approvals__title">{item.title}</div>
            <div className="m-mobile-approvals__meta">
              {item.applicant} · {item.submittedAt} · {STATUS_LABEL[item.status]}
            </div>
            {item.status === 'pending' ? (
              <div className="m-mobile-approvals__actions">
                <button
                  type="button"
                  data-testid={`approve-${item.id}`}
                  onClick={() => void handleAction(item, 'approve')}
                >
                  通过
                </button>
                <button
                  type="button"
                  data-testid={`reject-${item.id}`}
                  onClick={() => void handleAction(item, 'reject')}
                >
                  驳回
                </button>
              </div>
            ) : null}
          </li>
        ))}
        {!loading && items.length === 0 ? (
          <li data-testid="empty">暂无审批数据</li>
        ) : null}
      </ul>
    </div>
  );
}

export default MobileApprovals;
