import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface QuoteLineItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface ReviewComment {
  id: string;
  author: string;
  content: string;
  createdAt: string;
  resolved: boolean;
}

export interface QuoteReviewData {
  quoteId: string;
  title: string;
  status: 'draft' | 'pending_review' | 'approved' | 'rejected';
  currency: string;
  totalAmount: number;
  items: QuoteLineItem[];
  comments: ReviewComment[];
  updatedAt: string;
}

export interface QuoteReviewApi {
  getQuoteReview(quoteId: string): Promise<QuoteReviewData>;
  submitReview(quoteId: string, decision: 'approve' | 'reject', comment: string): Promise<QuoteReviewData>;
}

export type QuoteReviewErrorCode =
  | 'INVALID_QUOTE_ID'
  | 'INVALID_DECISION'
  | 'EMPTY_COMMENT'
  | 'DUPLICATE_SUBMISSION'
  | 'NETWORK_ERROR';

export class QuoteReviewError extends Error {
  readonly code: QuoteReviewErrorCode;

  constructor(code: QuoteReviewErrorCode, message: string) {
    super(message);
    this.name = 'QuoteReviewError';
    this.code = code;
  }
}

export interface QuoteReviewProps {
  api: QuoteReviewApi;
  quoteId: string;
}

const STATUS_LABEL: Record<QuoteReviewData['status'], string> = {
  draft: '草稿',
  pending_review: '待审阅',
  approved: '已通过',
  rejected: '已驳回',
};

function formatMoney(amount: number, currency: string): string {
  const fixed = Number.isFinite(amount) ? amount.toFixed(2) : '0.00';
  return `${currency} ${fixed}`;
}

function validateQuoteId(quoteId: string): void {
  if (typeof quoteId !== 'string' || quoteId.trim().length === 0) {
    throw new QuoteReviewError('INVALID_QUOTE_ID', '报价单 ID 不能为空');
  }
}

function validateDecision(decision: string): asserts decision is 'approve' | 'reject' {
  if (decision !== 'approve' && decision !== 'reject') {
    throw new QuoteReviewError('INVALID_DECISION', '审阅结论必须为 approve 或 reject');
  }
}

function validateComment(comment: string): void {
  if (typeof comment !== 'string' || comment.trim().length === 0) {
    throw new QuoteReviewError('EMPTY_COMMENT', '审阅意见不能为空');
  }
}

export function QuoteReviewPage(props: QuoteReviewProps): JSX.Element {
  const { api, quoteId } = props;
  const [data, setData] = useState<QuoteReviewData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      validateQuoteId(quoteId);
      const result = await api.getQuoteReview(quoteId);
      setData(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载报价审阅数据失败';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [api, quoteId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = useCallback(
    async (decision: 'approve' | 'reject'): Promise<void> => {
      if (submitting || submitted) {
        setError('该报价单已提交审阅，请勿重复提交');
        return;
      }
      setSubmitting(true);
      setError(null);
      try {
        validateQuoteId(quoteId);
        validateDecision(decision);
        validateComment(comment);
        const result = await api.submitReview(quoteId, decision, comment.trim());
        setData(result);
        setSubmitted(true);
        setComment('');
      } catch (err) {
        const message = err instanceof Error ? err.message : '提交审阅失败';
        setError(message);
      } finally {
        setSubmitting(false);
      }
    },
    [api, comment, quoteId, submitted, submitting],
  );

  const totalDisplay = useMemo(() => {
    if (!data) {
      return '-';
    }
    return formatMoney(data.totalAmount, data.currency);
  }, [data]);

  if (loading) {
    return (
      <section className="quote-review" data-testid="quote-review-loading">
        <p>正在加载报价审阅数据…</p>
      </section>
    );
  }

  if (error && !data) {
    return (
      <section className="quote-review" data-testid="quote-review-error">
        <p role="alert">{error}</p>
        <button type="button" onClick={() => void load()}>
          重试
        </button>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="quote-review" data-testid="quote-review-empty">
        <p>暂无报价审阅数据</p>
      </section>
    );
  }

  return (
    <section className="quote-review" data-testid="quote-review-page">
      <header className="quote-review__header">
        <h1>{data.title}</h1>
        <span className="quote-review__status" data-testid="quote-review-status">
          {STATUS_LABEL[data.status]}
        </span>
      </header>

      <div className="quote-review__summary">
        <span>报价单号：{data.quoteId}</span>
        <span>合计金额：{totalDisplay}</span>
        <span>更新时间：{data.updatedAt}</span>
      </div>

      <table className="quote-review__items">
        <thead>
          <tr>
            <th>项目</th>
            <th>数量</th>
            <th>单价</th>
            <th>金额</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((item) => (
            <tr key={item.id}>
              <td>{item.name}</td>
              <td>{item.quantity}</td>
              <td>{formatMoney(item.unitPrice, data.currency)}</td>
              <td>{formatMoney(item.amount, data.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="quote-review__comments">
        <h2>审阅意见</h2>
        {data.comments.length === 0 ? (
          <p data-testid="quote-review-no-comments">暂无审阅意见</p>
        ) : (
          <ul>
            {data.comments.map((c) => (
              <li key={c.id} data-testid="quote-review-comment">
                <strong>{c.author}</strong>
                <span>{c.createdAt}</span>
                <p>{c.content}</p>
                <em>{c.resolved ? '已处理' : '待处理'}</em>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="quote-review__form">
        <label htmlFor="quote-review-comment-input">填写审阅意见</label>
        <textarea
          id="quote-review-comment-input"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          disabled={submitting || submitted}
          rows={4}
        />
        {error ? <p role="alert">{error}</p> : null}
        <div className="quote-review__actions">
          <button
            type="button"
            disabled={submitting || submitted}
            onClick={() => void handleSubmit('approve')}
          >
            通过
          </button>
          <button
            type="button"
            disabled={submitting || submitted}
            onClick={() => void handleSubmit('reject')}
          >
            驳回
          </button>
        </div>
      </section>
    </section>
  );
}

export default QuoteReviewPage;
