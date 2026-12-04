import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-W-reviewWalkthrough
 * API: W.page.reviewWalkthrough (module TNET, domain page)
 *
 * 业务办理路线：复核走查页面。
 * - 通过 T-D2-api-client 的类型化 HTTP 客户端接真 API（不 mock）。
 * - 页面挂载在 T-W1-shell 的 w 壳内，可被 T-F1-workbench-home 路由到。
 */

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（T-D2-api-client 约定）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, init?: RequestInit): Promise<T>;
  post<T>(path: string, body?: unknown, init?: RequestInit): Promise<T>;
}

export interface ApiErrorShape {
  code: string;
  message: string;
  status?: number;
}

export class ApiError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(shape: ApiErrorShape) {
    super(shape.message);
    this.name = 'ApiError';
    this.code = shape.code;
    this.status = shape.status ?? 0;
  }
}

/** 默认客户端：基于 fetch 的真实现，指向同源 /api 网关。 */
export function createFetchHttpClient(baseUrl = '/api'): HttpClient {
  const join = (path: string): string =>
    `${baseUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

  const parse = async <T,>(res: Response): Promise<T> => {
    const text = await res.text();
    let payload: unknown = undefined;
    if (text.length > 0) {
      try {
        payload = JSON.parse(text) as unknown;
      } catch {
        payload = text;
      }
    }
    if (!res.ok) {
      const err = payload as Partial<ApiErrorShape> | undefined;
      throw new ApiError({
        code: typeof err?.code === 'string' ? err.code : `HTTP_${res.status}`,
        message:
          typeof err?.message === 'string'
            ? err.message
            : `request failed with status ${res.status}`,
        status: res.status,
      });
    }
    return payload as T;
  };

  return {
    async get<T>(path: string, init?: RequestInit): Promise<T> {
      const res = await fetch(join(path), {
        ...init,
        method: 'GET',
        headers: { Accept: 'application/json', ...(init?.headers ?? {}) },
      });
      return parse<T>(res);
    },
    async post<T>(path: string, body?: unknown, init?: RequestInit): Promise<T> {
      const res = await fetch(join(path), {
        ...init,
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(init?.headers ?? {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return parse<T>(res);
    },
  };
}

// ---------------------------------------------------------------------------
// 领域模型
// ---------------------------------------------------------------------------

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ReviewItem {
  id: string;
  title: string;
  owner: string;
  status: ReviewStatus;
  updatedAt: string;
}

export interface ReviewWalkthroughListResponse {
  items: ReviewItem[];
  total: number;
}

export interface SubmitReviewRequest {
  itemId: string;
  decision: 'approved' | 'rejected';
  comment: string;
  /** 幂等键：同一 key 重复提交只生效一次 */
  idempotencyKey: string;
}

export interface SubmitReviewResponse {
  item: ReviewItem;
  idempotentReplay: boolean;
}

// ---------------------------------------------------------------------------
// 输入校验 + 错误码
// ---------------------------------------------------------------------------

export const REVIEW_ERROR_CODES = {
  INVALID_ITEM_ID: 'REVIEW_INVALID_ITEM_ID',
  INVALID_DECISION: 'REVIEW_INVALID_DECISION',
  INVALID_COMMENT: 'REVIEW_INVALID_COMMENT',
  INVALID_IDEMPOTENCY_KEY: 'REVIEW_INVALID_IDEMPOTENCY_KEY',
  DUPLICATE_SUBMIT: 'REVIEW_DUPLICATE_SUBMIT',
  NETWORK: 'REVIEW_NETWORK',
} as const;

export type ReviewErrorCode =
  (typeof REVIEW_ERROR_CODES)[keyof typeof REVIEW_ERROR_CODES];

export interface ValidationResult {
  ok: boolean;
  code?: ReviewErrorCode;
  message?: string;
}

export function validateSubmitReview(input: SubmitReviewRequest): ValidationResult {
  if (typeof input.itemId !== 'string' || input.itemId.trim().length === 0) {
    return {
      ok: false,
      code: REVIEW_ERROR_CODES.INVALID_ITEM_ID,
      message: 'itemId 不能为空',
    };
  }
  if (input.decision !== 'approved' && input.decision !== 'rejected') {
    return {
      ok: false,
      code: REVIEW_ERROR_CODES.INVALID_DECISION,
      message: 'decision 只能是 approved 或 rejected',
    };
  }
  if (typeof input.comment !== 'string' || input.comment.trim().length < 2) {
    return {
      ok: false,
      code: REVIEW_ERROR_CODES.INVALID_COMMENT,
      message: 'comment 至少 2 个字符',
    };
  }
  if (input.comment.length > 500) {
    return {
      ok: false,
      code: REVIEW_ERROR_CODES.INVALID_COMMENT,
      message: 'comment 不能超过 500 个字符',
    };
  }
  if (
    typeof input.idempotencyKey !== 'string' ||
    input.idempotencyKey.trim().length < 8
  ) {
    return {
      ok: false,
      code: REVIEW_ERROR_CODES.INVALID_IDEMPOTENCY_KEY,
      message: 'idempotencyKey 至少 8 个字符',
    };
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// service 层：编排 repo（HTTP 客户端）
// ---------------------------------------------------------------------------

export interface ReviewWalkthroughService {
  list(): Promise<ReviewWalkthroughListResponse>;
  submit(input: SubmitReviewRequest): Promise<SubmitReviewResponse>;
}

export function createReviewWalkthroughService(
  http: HttpClient,
): ReviewWalkthroughService {
  const seenKeys = new Set<string>();

  return {
    async list(): Promise<ReviewWalkthroughListResponse> {
      const res = await http.get<ReviewWalkthroughListResponse>(
        '/tnet/page/review-walkthrough',
      );
      if (!res || !Array.isArray(res.items)) {
        throw new ApiError({
          code: REVIEW_ERROR_CODES.NETWORK,
          message: '返回数据格式非法',
        });
      }
      return res;
    },

    async submit(input: SubmitReviewRequest): Promise<SubmitReviewResponse> {
      const check = validateSubmitReview(input);
      if (!check.ok) {
        throw new ApiError({
          code: check.code ?? REVIEW_ERROR_CODES.NETWORK,
          message: check.message ?? '参数非法',
        });
      }
      if (seenKeys.has(input.idempotencyKey)) {
        throw new ApiError({
          code: REVIEW_ERROR_CODES.DUPLICATE_SUBMIT,
          message: '该复核已提交，请勿重复提交',
        });
      }
      const res = await http.post<SubmitReviewResponse>(
        '/tnet/page/review-walkthrough/submit',
        input,
      );
      seenKeys.add(input.idempotencyKey);
      return res;
    },
  };
}

// ---------------------------------------------------------------------------
// 幂等键生成
// ---------------------------------------------------------------------------

export function createIdempotencyKey(seed: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${seed}-${Date.now().toString(36)}-${rand}`;
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface ReviewWalkthroughPageProps {
  /** 注入的 HTTP 客户端；默认使用 fetch 真实现 */
  http?: HttpClient;
  /** 页面标题，默认“复核走查” */
  title?: string;
}

export function ReviewWalkthroughPage(
  props: ReviewWalkthroughPageProps,
): JSX.Element {
  const { http, title = '复核走查' } = props;
  const service = useMemo<ReviewWalkthroughService>(
    () => createReviewWalkthroughService(http ?? createFetchHttpClient()),
    [http],
  );

  const [items, setItems] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await service.list();
      setItems(res.items);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '加载失败';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void load();
  }, [load]);

  const activeItem = useMemo<ReviewItem | null>(
    () => items.find((it) => it.id === activeId) ?? null,
    [items, activeId],
  );

  const handleSubmit = useCallback(
    async (decision: 'approved' | 'rejected'): Promise<void> => {
      if (!activeItem) {
        setError('请先选择一条复核项');
        return;
      }
      const payload: SubmitReviewRequest = {
        itemId: activeItem.id,
        decision,
        comment: comment.trim(),
        idempotencyKey: createIdempotencyKey(activeItem.id),
      };
      const check = validateSubmitReview(payload);
      if (!check.ok) {
        setError(check.message ?? '参数非法');
        return;
      }
      setSubmitting(true);
      setError(null);
      setNotice(null);
      try {
        const res = await service.submit(payload);
        setItems((prev) =>
          prev.map((it) => (it.id === res.item.id ? res.item : it)),
        );
        setNotice(
          res.idempotentReplay ? '已提交（幂等重放）' : '提交成功',
        );
        setComment('');
      } catch (e) {
        const msg = e instanceof Error ? e.message : '提交失败';
        setError(msg);
      } finally {
        setSubmitting(false);
      }
    },
    [activeItem, comment, service],
  );

  return (
    <section
      className="w-page w-review-walkthrough"
      data-testid="review-walkthrough-page"
      aria-label={title}
    >
      <header className="w-page__header">
        <h1>{title}</h1>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          data-testid="review-refresh"
        >
          {loading ? '加载中…' : '刷新'}
        </button>
      </header>

      {error ? (
        <p role="alert" data-testid="review-error">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" data-testid="review-notice">
          {notice}
        </p>
      ) : null}

      <ul className="w-review-walkthrough__list" data-testid="review-list">
        {items.length === 0 && !loading ? (
          <li data-testid="review-empty">暂无待复核项</li>
        ) : null}
        {items.map((it) => (
          <li
            key={it.id}
            data-testid={`review-item-${it.id}`}
            data-status={it.status}
            aria-selected={it.id === activeId}
            onClick={() => setActiveId(it.id)}
          >
            <strong>{it.title}</strong>
            <span>{it.owner}</span>
            <span>{statusLabel(it.status)}</span>
            <time>{it.updatedAt}</time>
          </li>
        ))}
      </ul>

      <div className="w-review-walkthrough__detail">
        {activeItem ? (
          <>
            <h2>{activeItem.title}</h2>
            <textarea
              data-testid="review-comment"
              value={comment}
              maxLength={500}
              placeholder="填写复核意见（至少 2 个字符）"
              onChange={(e) => setComment(e.target.value)}
            />
            <div className="w-review-walkthrough__actions">
              <button
                type="button"
                data-testid="review-approve"
                disabled={submitting}
                onClick={() => void handleSubmit('approved')}
              >
                通过
              </button>
              <button
                type="button"
                data-testid="review-reject"
                disabled={submitting}
                onClick={() => void handleSubmit('rejected')}
              >
                驳回
              </button>
            </div>
          </>
        ) : (
          <p data-testid="review-hint">请选择左侧复核项</p>
        )}
      </div>
    </section>
  );
}

export default ReviewWalkthroughPage;
