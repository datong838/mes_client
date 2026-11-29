import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-cashForecastReview
 * 资金预测与审阅页面（模块 TNET / 域 page）。
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（真实 API，不 mock）。
 * 页面职责：
 *  - 拉取资金预测列表（按期间/状态过滤）
 *  - 展示预测明细与汇总
 *  - 提交审阅动作（通过 / 驳回），带幂等键防重复提交
 */

export type ForecastStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export interface CashForecastItem {
  id: string;
  period: string;
  accountName: string;
  currency: string;
  forecastInflow: number;
  forecastOutflow: number;
  netCashFlow: number;
  status: ForecastStatus;
  updatedAt: string;
}

export interface CashForecastSummary {
  totalInflow: number;
  totalOutflow: number;
  netCashFlow: number;
  itemCount: number;
}

export interface CashForecastListResponse {
  items: CashForecastItem[];
  summary: CashForecastSummary;
}

export interface ReviewActionPayload {
  forecastId: string;
  decision: 'approve' | 'reject';
  comment?: string;
  idempotencyKey: string;
}

export interface ReviewActionResult {
  forecastId: string;
  status: ForecastStatus;
  reviewedAt: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 实现并注入）。 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

export interface CashForecastReviewProps {
  apiClient: ApiClient;
  /** 初始期间过滤，默认空表示全部 */
  initialPeriod?: string;
  /** 审阅提交成功回调 */
  onReviewed?: (result: ReviewActionResult) => void;
}

export type PageErrorCode =
  | 'INVALID_PERIOD'
  | 'INVALID_DECISION'
  | 'INVALID_COMMENT'
  | 'MISSING_IDEMPOTENCY_KEY'
  | 'DUPLICATE_SUBMIT'
  | 'LOAD_FAILED'
  | 'REVIEW_FAILED';

export interface PageError {
  code: PageErrorCode;
  message: string;
}

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const MAX_COMMENT_LENGTH = 500;

/** 输入校验：期间格式 YYYY-MM。 */
export function validatePeriod(period: string): PageError | null {
  if (period === '') return null;
  if (!PERIOD_PATTERN.test(period)) {
    return { code: 'INVALID_PERIOD', message: '期间格式应为 YYYY-MM' };
  }
  return null;
}

/** 输入校验：审阅动作。 */
export function validateReviewPayload(payload: ReviewActionPayload): PageError | null {
  if (payload.decision !== 'approve' && payload.decision !== 'reject') {
    return { code: 'INVALID_DECISION', message: '审阅决定非法' };
  }
  if (payload.comment !== undefined && payload.comment.length > MAX_COMMENT_LENGTH) {
    return { code: 'INVALID_COMMENT', message: `审阅意见不得超过 ${MAX_COMMENT_LENGTH} 字` };
  }
  if (!payload.idempotencyKey || payload.idempotencyKey.trim() === '') {
    return { code: 'MISSING_IDEMPOTENCY_KEY', message: '缺少幂等键' };
  }
  return null;
}

/** 生成幂等键（同一预测 + 决定 + 时间片内唯一）。 */
export function buildIdempotencyKey(forecastId: string, decision: string, nonce: string): string {
  return `${forecastId}:${decision}:${nonce}`;
}

function formatAmount(value: number, currency: string): string {
  const fixed = Number.isFinite(value) ? value.toFixed(2) : '0.00';
  return `${currency} ${fixed}`;
}

const STATUS_LABEL: Record<ForecastStatus, string> = {
  draft: '草稿',
  pending: '待审阅',
  approved: '已通过',
  rejected: '已驳回',
};

export const CashForecastReview: React.FC<CashForecastReviewProps> = ({
  apiClient,
  initialPeriod = '',
  onReviewed,
}) => {
  const [period, setPeriod] = useState<string>(initialPeriod);
  const [items, setItems] = useState<CashForecastItem[]>([]);
  const [summary, setSummary] = useState<CashForecastSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<PageError | null>(null);
  const [comment, setComment] = useState<string>('');
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, true>>({});

  const load = useCallback(async () => {
    const periodError = validatePeriod(period);
    if (periodError) {
      setError(periodError);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const query: Record<string, string | number | undefined> = {};
      if (period !== '') query.period = period;
      const res = await apiClient.get<CashForecastListResponse>(
        '/tnet/cash-forecast/review',
        query,
      );
      setItems(Array.isArray(res.items) ? res.items : []);
      setSummary(res.summary ?? null);
    } catch (e) {
      setError({
        code: 'LOAD_FAILED',
        message: e instanceof Error ? e.message : '加载资金预测失败',
      });
    } finally {
      setLoading(false);
    }
  }, [apiClient, period]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleReview = useCallback(
    async (item: CashForecastItem, decision: 'approve' | 'reject') => {
      const idempotencyKey = buildIdempotencyKey(item.id, decision, String(Date.now()));
      const payload: ReviewActionPayload = {
        forecastId: item.id,
        decision,
        comment: comment.trim() === '' ? undefined : comment.trim(),
        idempotencyKey,
      };
      const payloadError = validateReviewPayload(payload);
      if (payloadError) {
        setError(payloadError);
        return;
      }
      if (submittedKeys[idempotencyKey]) {
        setError({ code: 'DUPLICATE_SUBMIT', message: '该审阅已提交，请勿重复操作' });
        return;
      }
      setSubmittingId(item.id);
      setError(null);
      try {
        const result = await apiClient.post<ReviewActionResult>(
          '/tnet/cash-forecast/review',
          payload,
          { 'Idempotency-Key': idempotencyKey },
        );
        setSubmittedKeys((prev) => ({ ...prev, [idempotencyKey]: true }));
        setItems((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, status: result.status } : it)),
        );
        if (onReviewed) onReviewed(result);
      } catch (e) {
        setError({
          code: 'REVIEW_FAILED',
          message: e instanceof Error ? e.message : '审阅提交失败',
        });
      } finally {
        setSubmittingId(null);
      }
    },
    [apiClient, comment, onReviewed, submittedKeys],
  );

  const summaryView = useMemo(() => {
    if (!summary) return null;
    return (
      <div data-testid="cash-forecast-summary" className="cfr-summary">
        <span>流入合计：{summary.totalInflow.toFixed(2)}</span>
        <span>流出合计：{summary.totalOutflow.toFixed(2)}</span>
        <span>净现金流：{summary.netCashFlow.toFixed(2)}</span>
        <span>条目数：{summary.itemCount}</span>
      </div>
    );
  }, [summary]);

  return (
    <div className="cash-forecast-review" data-testid="cash-forecast-review-page">
      <header className="cfr-header">
        <h1>资金预测与审阅</h1>
        <div className="cfr-filters">
          <label htmlFor="cfr-period">期间</label>
          <input
            id="cfr-period"
            data-testid="cfr-period-input"
            placeholder="YYYY-MM"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          />
          <button type="button" data-testid="cfr-refresh" onClick={() => void load()}>
            刷新
          </button>
        </div>
      </header>

      {error ? (
        <div className="cfr-error" data-testid="cfr-error" role="alert">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {loading ? <div data-testid="cfr-loading">加载中…</div> : null}

      {summaryView}

      <table className="cfr-table" data-testid="cfr-table">
        <thead>
          <tr>
            <th>期间</th>
            <th>账户</th>
            <th>币种</th>
            <th>预测流入</th>
            <th>预测流出</th>
            <th>净现金流</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={8} data-testid="cfr-empty">
                暂无资金预测数据
              </td>
            </tr>
          ) : null}
          {items.map((item) => (
            <tr key={item.id} data-testid={`cfr-row-${item.id}`}>
              <td>{item.period}</td>
              <td>{item.accountName}</td>
              <td>{item.currency}</td>
              <td>{formatAmount(item.forecastInflow, item.currency)}</td>
              <td>{formatAmount(item.forecastOutflow, item.currency)}</td>
              <td>{formatAmount(item.netCashFlow, item.currency)}</td>
              <td>{STATUS_LABEL[item.status] ?? item.status}</td>
              <td>
                <button
                  type="button"
                  data-testid={`cfr-approve-${item.id}`}
                  disabled={submittingId === item.id || item.status === 'approved'}
                  onClick={() => void handleReview(item, 'approve')}
                >
                  通过
                </button>
                <button
                  type="button"
                  data-testid={`cfr-reject-${item.id}`}
                  disabled={submittingId === item.id || item.status === 'rejected'}
                  onClick={() => void handleReview(item, 'reject')}
                >
                  驳回
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="cfr-comment">
        <label htmlFor="cfr-comment">审阅意见</label>
        <textarea
          id="cfr-comment"
          data-testid="cfr-comment"
          maxLength={MAX_COMMENT_LENGTH}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>
    </div>
  );
};

export default CashForecastReview;
