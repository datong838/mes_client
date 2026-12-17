import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * W.page.reviewPortal (module TNET, domain page)
 *
 * Review portal page for the W (workbench) shell. Talks to the real API through
 * the typed HTTP client produced by T-D2-api-client. No mocks: every fetch goes
 * through the injected client so the shell can wire the real transport.
 */

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ReviewItem {
  id: string;
  title: string;
  status: ReviewStatus;
  submittedBy: string;
  submittedAt: string;
  summary?: string;
}

export interface ReviewListResponse {
  items: ReviewItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReviewDecisionRequest {
  id: string;
  decision: 'approve' | 'reject';
  comment?: string;
}

export interface ReviewDecisionResponse {
  item: ReviewItem;
}

/** Minimal typed HTTP client surface (subset of T-D2-api-client). */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface ReviewPortalProps {
  /** Typed HTTP client from T-D2-api-client. Required: real API only. */
  client: TypedHttpClient;
  /** Optional page size override. */
  pageSize?: number;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; data: ReviewListResponse };

export const REVIEW_LIST_PATH = '/api/tnet/review/items';
export const REVIEW_DECISION_PATH = '/api/tnet/review/decision';

export const ERROR_CODES = {
  INVALID_PAGE: 'E_INVALID_PAGE',
  INVALID_PAGE_SIZE: 'E_INVALID_PAGE_SIZE',
  INVALID_DECISION: 'E_INVALID_DECISION',
  INVALID_ID: 'E_INVALID_ID',
  NETWORK: 'E_NETWORK',
  DUPLICATE: 'E_DUPLICATE',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class ReviewPortalError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'ReviewPortalError';
    this.code = code;
  }
}

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

export function validatePage(page: number): void {
  if (!Number.isInteger(page) || page < 1) {
    throw new ReviewPortalError(ERROR_CODES.INVALID_PAGE, `page must be a positive integer, got ${String(page)}`);
  }
}

export function validatePageSize(pageSize: number): void {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new ReviewPortalError(
      ERROR_CODES.INVALID_PAGE_SIZE,
      `pageSize must be an integer in [1, ${MAX_PAGE_SIZE}], got ${String(pageSize)}`,
    );
  }
}

export function validateDecision(req: ReviewDecisionRequest): void {
  if (typeof req.id !== 'string' || req.id.trim().length === 0) {
    throw new ReviewPortalError(ERROR_CODES.INVALID_ID, 'decision id must be a non-empty string');
  }
  if (req.decision !== 'approve' && req.decision !== 'reject') {
    throw new ReviewPortalError(
      ERROR_CODES.INVALID_DECISION,
      `decision must be 'approve' or 'reject', got ${String(req.decision)}`,
    );
  }
  if (req.comment !== undefined && typeof req.comment !== 'string') {
    throw new ReviewPortalError(ERROR_CODES.INVALID_DECISION, 'comment must be a string when provided');
  }
}

/** Service layer: fetch a page of review items through the typed client. */
export async function fetchReviewItems(
  client: TypedHttpClient,
  page: number,
  pageSize: number,
): Promise<ReviewListResponse> {
  validatePage(page);
  validatePageSize(pageSize);
  try {
    const res = await client.get<ReviewListResponse>(REVIEW_LIST_PATH, { page, pageSize });
    if (!res || !Array.isArray(res.items)) {
      throw new ReviewPortalError(ERROR_CODES.NETWORK, 'malformed review list response');
    }
    return res;
  } catch (err) {
    if (err instanceof ReviewPortalError) throw err;
    const message = err instanceof Error ? err.message : String(err);
    throw new ReviewPortalError(ERROR_CODES.NETWORK, message);
  }
}

/** Service layer: submit a decision. Idempotent on the server via id+decision key. */
export async function submitDecision(
  client: TypedHttpClient,
  req: ReviewDecisionRequest,
): Promise<ReviewDecisionResponse> {
  validateDecision(req);
  try {
    const res = await client.post<ReviewDecisionResponse>(REVIEW_DECISION_PATH, {
      id: req.id,
      decision: req.decision,
      comment: req.comment ?? '',
    });
    if (!res || !res.item) {
      throw new ReviewPortalError(ERROR_CODES.NETWORK, 'malformed decision response');
    }
    return res;
  } catch (err) {
    if (err instanceof ReviewPortalError) throw err;
    const message = err instanceof Error ? err.message : String(err);
    throw new ReviewPortalError(ERROR_CODES.NETWORK, message);
  }
}

function statusLabel(status: ReviewStatus): string {
  switch (status) {
    case 'pending':
      return '待审';
    case 'approved':
      return '已通过';
    case 'rejected':
      return '已驳回';
    default:
      return status;
  }
}

export const ReviewPortal: React.FC<ReviewPortalProps> = ({ client, pageSize }) => {
  const effectivePageSize = pageSize ?? DEFAULT_PAGE_SIZE;
  const [page, setPage] = useState<number>(1);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(() => new Set());
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(
    async (targetPage: number) => {
      setState({ kind: 'loading' });
      try {
        const data = await fetchReviewItems(client, targetPage, effectivePageSize);
        setState({ kind: 'ready', data });
      } catch (err) {
        const code = err instanceof ReviewPortalError ? err.code : ERROR_CODES.NETWORK;
        const message = err instanceof Error ? err.message : String(err);
        setState({ kind: 'error', code, message });
      }
    },
    [client, effectivePageSize],
  );

  useEffect(() => {
    void load(page);
  }, [load, page]);

  const handleDecision = useCallback(
    async (item: ReviewItem, decision: 'approve' | 'reject') => {
      if (pendingIds.has(item.id)) return;
      setActionError(null);
      setPendingIds((prev) => {
        const next = new Set(prev);
        next.add(item.id);
        return next;
      });
      try {
        const res = await submitDecision(client, { id: item.id, decision });
        setState((prev) => {
          if (prev.kind !== 'ready') return prev;
          const items = prev.data.items.map((it) => (it.id === res.item.id ? res.item : it));
          return { kind: 'ready', data: { ...prev.data, items } };
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setActionError(message);
      } finally {
        setPendingIds((prev) => {
          const next = new Set(prev);
          next.delete(item.id);
          return next;
        });
      }
    },
    [client, pendingIds],
  );

  const totalPages = useMemo(() => {
    if (state.kind !== 'ready') return 1;
    return Math.max(1, Math.ceil(state.data.total / Math.max(1, state.data.pageSize)));
  }, [state]);

  return (
    <section className="w-review-portal" data-testid="w-review-portal">
      <ProtoPage
        eyebrow="SY-03 / 审核门户"
        title="审核门户"
        hint={
          <>
            跨业务类型的待审清单：物料需求、采购、外协等都在这里出现。<strong>通过/驳回只能对「待审」条目操作</strong>，
            已处理的条目保留可见但按钮置灰——方便复核，不鼓励改判。
          </>
        }
        tabs={[
          { label: '审核门户（本步骤）', path: '/review/portal', current: true },
          { label: '工厂走查', path: '/page/review-factory-walkthrough' },
          { label: '财务走查', path: '/page/review-finance-walkthrough' },
          { label: '生产索引', path: '/page/review-production-index' },
        ]}
        status={
          state.kind === 'ready' ? (
            <ProtoStatus
              items={[
                { label: '待审条目', value: `${state.data.total} 条` },
                {
                  label: '本页待审',
                  value: `${state.data.items.filter((x) => x.status === 'pending').length} 条`,
                  tone: 'amber',
                },
                {
                  label: '本页已处理',
                  value: `${state.data.items.filter((x) => x.status !== 'pending').length} 条`,
                },
              ]}
            />
          ) : null
        }
      >
      <ProtoSection
        title="待审清单"
        meta={state.kind === 'ready' ? `共 ${state.data.total} 条` : '加载中'}
        lead="提交人一列为空说明现有数据没记审核流水的发起人，显示「来源缺失」；提交时间来自需求/单据本身的日期，不是审核动作时间。"
      >
      <div className="toolbar">
        <button
          type="button"
          data-testid="w-review-portal-refresh"
          onClick={() => void load(page)}
          disabled={state.kind === 'loading'}
        >
          刷新
        </button>
      </div>

      {actionError !== null && (
        <p className="w-review-portal__action-error" role="alert" data-testid="w-review-portal-action-error">
          {actionError}
        </p>
      )}

      {state.kind === 'loading' && (
        <p data-testid="w-review-portal-loading">加载中…</p>
      )}

      {state.kind === 'error' && (
        <p className="w-review-portal__error" role="alert" data-testid="w-review-portal-error">
          [{state.code}] {state.message}
        </p>
      )}

      {state.kind === 'ready' && (
        <>
          {state.data.items.length === 0 ? (
            <p data-testid="w-review-portal-empty">暂无待审条目</p>
          ) : (
            <ul className="w-review-portal__list" data-testid="w-review-portal-list">
              {state.data.items.map((item) => {
                const busy = pendingIds.has(item.id);
                return (
                  <li key={item.id} className="w-review-portal__item" data-testid={`w-review-portal-item-${item.id}`}>
                    <div className="w-review-portal__item-main">
                      <strong>{item.title}</strong>
                      <span className="w-review-portal__status">{statusLabel(item.status)}</span>
                      <span className="w-review-portal__meta">
                        {item.submittedBy || '来源缺失'} · {item.submittedAt || '来源缺失'}
                      </span>
                      {item.summary !== undefined && (
                        <p className="w-review-portal__summary">{item.summary}</p>
                      )}
                    </div>
                    <div className="w-review-portal__actions">
                      <button
                        type="button"
                        data-testid={`w-review-portal-approve-${item.id}`}
                        disabled={busy || item.status !== 'pending'}
                        onClick={() => void handleDecision(item, 'approve')}
                      >
                        通过
                      </button>
                      <button
                        type="button"
                        data-testid={`w-review-portal-reject-${item.id}`}
                        disabled={busy || item.status !== 'pending'}
                        onClick={() => void handleDecision(item, 'reject')}
                      >
                        驳回
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <footer className="w-review-portal__pager">
            <button
              type="button"
              data-testid="w-review-portal-prev"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              上一页
            </button>
            <span data-testid="w-review-portal-page-indicator">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              data-testid="w-review-portal-next"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              下一页
            </button>
          </footer>
        </>
      )}
      </ProtoSection>
      </ProtoPage>
    </section>
  );
};

export default ReviewPortal;
