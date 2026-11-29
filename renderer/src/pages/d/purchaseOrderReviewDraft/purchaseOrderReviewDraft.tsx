import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-purchaseOrderReviewDraft
 * 采购单审核意见 页面（模块 TNET / 域 page）
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateReviewInput / submitReview）
 *  - service: 业务规则（buildReviewPayload / 幂等键生成）
 *  - repo:    数据访问（httpClient 注入，接真 API，不 mock）
 */

export interface HttpClient {
  get<T>(url: string, init?: { query?: Record<string, string | number | boolean> }): Promise<T>;
  post<T>(url: string, body: unknown, init?: { headers?: Record<string, string> }): Promise<T>;
}

export type ReviewDecision = 'APPROVE' | 'REJECT' | 'RETURN';

export interface PurchaseOrderSummary {
  id: string;
  code: string;
  supplierName: string;
  totalAmount: number;
  currency: string;
  status: string;
  createdAt: string;
}

export interface ReviewDraft {
  orderId: string;
  decision: ReviewDecision;
  comment: string;
  reviewer: string;
  idempotencyKey: string;
}

export interface ReviewResult {
  reviewId: string;
  orderId: string;
  decision: ReviewDecision;
  status: string;
  submittedAt: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export class ValidationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
  }
}

export const ERROR_CODES = {
  ORDER_ID_REQUIRED: 'E_ORDER_ID_REQUIRED',
  DECISION_INVALID: 'E_DECISION_INVALID',
  COMMENT_REQUIRED: 'E_COMMENT_REQUIRED',
  COMMENT_TOO_LONG: 'E_COMMENT_TOO_LONG',
  REVIEWER_REQUIRED: 'E_REVIEWER_REQUIRED',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  API_FAILED: 'E_API_FAILED',
} as const;

const DECISIONS: readonly ReviewDecision[] = ['APPROVE', 'REJECT', 'RETURN'];
const MAX_COMMENT_LENGTH = 500;

/* ------------------------------ handler 层 ------------------------------ */

export interface ReviewInput {
  orderId: string;
  decision: string;
  comment: string;
  reviewer: string;
}

export function validateReviewInput(input: ReviewInput): ReviewDraft {
  const orderId = (input.orderId ?? '').trim();
  if (orderId.length === 0) {
    throw new ValidationError(ERROR_CODES.ORDER_ID_REQUIRED, '采购单 ID 不能为空');
  }
  const decision = (input.decision ?? '').trim().toUpperCase();
  if (!DECISIONS.includes(decision as ReviewDecision)) {
    throw new ValidationError(ERROR_CODES.DECISION_INVALID, `审核结论非法: ${input.decision}`);
  }
  const reviewer = (input.reviewer ?? '').trim();
  if (reviewer.length === 0) {
    throw new ValidationError(ERROR_CODES.REVIEWER_REQUIRED, '审核人不能为空');
  }
  const comment = (input.comment ?? '').trim();
  if (decision === 'REJECT' && comment.length === 0) {
    throw new ValidationError(ERROR_CODES.COMMENT_REQUIRED, '驳回时必须填写审核意见');
  }
  if (comment.length > MAX_COMMENT_LENGTH) {
    throw new ValidationError(
      ERROR_CODES.COMMENT_TOO_LONG,
      `审核意见不能超过 ${MAX_COMMENT_LENGTH} 字`,
    );
  }
  return {
    orderId,
    decision: decision as ReviewDecision,
    comment,
    reviewer,
    idempotencyKey: buildIdempotencyKey(orderId, decision as ReviewDecision, reviewer, comment),
  };
}

/* ------------------------------ service 层 ------------------------------ */

export function buildIdempotencyKey(
  orderId: string,
  decision: ReviewDecision,
  reviewer: string,
  comment: string,
): string {
  const raw = `${orderId}|${decision}|${reviewer}|${comment}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) | 0;
  }
  return `por-${orderId}-${(hash >>> 0).toString(16)}`;
}

export function buildReviewPayload(draft: ReviewDraft): Record<string, unknown> {
  return {
    orderId: draft.orderId,
    decision: draft.decision,
    comment: draft.comment,
    reviewer: draft.reviewer,
    idempotencyKey: draft.idempotencyKey,
  };
}

/* ------------------------------- repo 层 ------------------------------- */

export const API_PATHS = {
  orderDetail: (orderId: string) => `/api/tnet/purchase/orders/${encodeURIComponent(orderId)}`,
  submitReview: '/api/tnet/purchase/orders/review',
} as const;

export async function fetchOrderDetail(
  http: HttpClient,
  orderId: string,
): Promise<PurchaseOrderSummary> {
  try {
    return await http.get<PurchaseOrderSummary>(API_PATHS.orderDetail(orderId));
  } catch (err) {
    throw new ValidationError(ERROR_CODES.API_FAILED, `加载采购单失败: ${toMessage(err)}`);
  }
}

export async function submitReview(
  http: HttpClient,
  input: ReviewInput,
): Promise<ReviewResult> {
  const draft = validateReviewInput(input);
  try {
    return await http.post<ReviewResult>(API_PATHS.submitReview, buildReviewPayload(draft), {
      headers: { 'Idempotency-Key': draft.idempotencyKey },
    });
  } catch (err) {
    throw new ValidationError(ERROR_CODES.API_FAILED, `提交审核失败: ${toMessage(err)}`);
  }
}

function toMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return 'unknown error';
}

/* ------------------------------- UI 组件 ------------------------------- */

export interface PurchaseOrderReviewDraftProps {
  http: HttpClient;
  orderId: string;
  reviewer: string;
  onSubmitted?: (result: ReviewResult) => void;
}

export function PurchaseOrderReviewDraft(
  props: PurchaseOrderReviewDraftProps,
): React.ReactElement {
  const { http, orderId, reviewer, onSubmitted } = props;
  const [order, setOrder] = useState<PurchaseOrderSummary | null>(null);
  const [decision, setDecision] = useState<ReviewDecision>('APPROVE');
  const [comment, setComment] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<ReviewResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    fetchOrderDetail(http, orderId)
      .then((data) => {
        if (!cancelled) setOrder(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [http, orderId]);

  const canSubmit = useMemo(() => {
    if (submitting) return false;
    if (decision === 'REJECT' && comment.trim().length === 0) return false;
    return true;
  }, [decision, comment, submitting]);

  const handleSubmit = useCallback(async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await submitReview(http, { orderId, decision, comment, reviewer });
      setResult(res);
      if (onSubmitted) onSubmitted(res);
    } catch (err) {
      setError(toMessage(err));
    } finally {
      setSubmitting(false);
    }
  }, [http, orderId, decision, comment, reviewer, onSubmitted]);

  return (
    <div className="page-purchase-order-review-draft" data-testid="purchaseOrderReviewDraft">
      <header className="page-header">
        <h1>采购单审核意见</h1>
        <span className="page-subtitle">TNET / page / purchaseOrderReviewDraft</span>
      </header>

      {loading && <div data-testid="loading">加载中…</div>}
      {error && (
        <div className="error-banner" role="alert" data-testid="error">
          {error}
        </div>
      )}

      {order && (
        <section className="order-summary" data-testid="order-summary">
          <div>采购单号：{order.code}</div>
          <div>供应商：{order.supplierName}</div>
          <div>
            金额：{order.totalAmount} {order.currency}
          </div>
          <div>状态：{order.status}</div>
        </section>
      )}

      <section className="review-form">
        <label htmlFor="review-decision">审核结论</label>
        <select
          id="review-decision"
          data-testid="decision-select"
          value={decision}
          onChange={(e) => setDecision(e.target.value as ReviewDecision)}
        >
          <option value="APPROVE">通过</option>
          <option value="REJECT">驳回</option>
          <option value="RETURN">退回修改</option>
        </select>

        <label htmlFor="review-comment">审核意见</label>
        <textarea
          id="review-comment"
          data-testid="comment-input"
          value={comment}
          maxLength={MAX_COMMENT_LENGTH}
          onChange={(e) => setComment(e.target.value)}
          placeholder="请输入审核意见"
        />

        <button
          type="button"
          data-testid="submit-button"
          disabled={!canSubmit}
          onClick={() => {
            void handleSubmit();
          }}
        >
          {submitting ? '提交中…' : '提交审核'}
        </button>
      </section>

      {result && (
        <section className="review-result" data-testid="review-result">
          <div>审核单号：{result.reviewId}</div>
          <div>结论：{result.decision}</div>
          <div>状态：{result.status}</div>
          <div>提交时间：{result.submittedAt}</div>
        </section>
      )}
    </div>
  );
}

export default PurchaseOrderReviewDraft;
