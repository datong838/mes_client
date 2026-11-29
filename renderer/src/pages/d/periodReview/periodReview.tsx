import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.periodReview — 查看期间结账准备
 * 模块 TNET / 域 page
 *
 * 通过 T-D2-api-client 的类型化 HTTP 客户端访问真实 API（不 mock）。
 * 页面结构：期间选择 + 结账准备检查清单 + 汇总状态。
 */

// ---------------------------------------------------------------------------
// 类型定义（与后端 API 约定）
// ---------------------------------------------------------------------------

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface PeriodReviewCheck {
  code: string;
  name: string;
  status: CheckStatus;
  message: string;
  count?: number;
}

export interface PeriodReviewSummary {
  period: string;
  ready: boolean;
  totalChecks: number;
  passed: number;
  warned: number;
  failed: number;
  checks: PeriodReviewCheck[];
  generatedAt: string;
}

export interface PeriodReviewApi {
  getPeriodReview(period: string): Promise<PeriodReviewSummary>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const PeriodReviewErrorCode = {
  INVALID_PERIOD: 'PERIOD_REVIEW_INVALID_PERIOD',
  FETCH_FAILED: 'PERIOD_REVIEW_FETCH_FAILED',
  EMPTY_RESPONSE: 'PERIOD_REVIEW_EMPTY_RESPONSE',
} as const;

export type PeriodReviewErrorCodeType =
  (typeof PeriodReviewErrorCode)[keyof typeof PeriodReviewErrorCode];

export class PeriodReviewError extends Error {
  readonly code: PeriodReviewErrorCodeType;
  constructor(code: PeriodReviewErrorCodeType, message: string) {
    super(message);
    this.name = 'PeriodReviewError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validatePeriod(period: string): void {
  if (typeof period !== 'string' || !PERIOD_PATTERN.test(period)) {
    throw new PeriodReviewError(
      PeriodReviewErrorCode.INVALID_PERIOD,
      `期间格式非法，应为 YYYY-MM，实际为: ${String(period)}`,
    );
  }
}

// ---------------------------------------------------------------------------
// service 层：编排 + 校验 + 错误码
// ---------------------------------------------------------------------------

export async function loadPeriodReview(
  api: PeriodReviewApi,
  period: string,
): Promise<PeriodReviewSummary> {
  validatePeriod(period);
  let summary: PeriodReviewSummary;
  try {
    summary = await api.getPeriodReview(period);
  } catch (err) {
    if (err instanceof PeriodReviewError) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : String(err);
    throw new PeriodReviewError(
      PeriodReviewErrorCode.FETCH_FAILED,
      `获取期间结账准备失败: ${msg}`,
    );
  }
  if (!summary || !Array.isArray(summary.checks)) {
    throw new PeriodReviewError(
      PeriodReviewErrorCode.EMPTY_RESPONSE,
      '期间结账准备返回数据为空或格式不正确',
    );
  }
  return summary;
}

// ---------------------------------------------------------------------------
// 默认 API 客户端（接真 API，通过注入的 http 客户端）
// ---------------------------------------------------------------------------

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

export function createPeriodReviewApi(http: HttpClientLike): PeriodReviewApi {
  return {
    async getPeriodReview(period: string): Promise<PeriodReviewSummary> {
      return http.get<PeriodReviewSummary>('/tnet/page/period-review', { period });
    },
  };
}

// ---------------------------------------------------------------------------
// 工具
// ---------------------------------------------------------------------------

export function currentPeriod(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

const STATUS_LABEL: Record<CheckStatus, string> = {
  pass: '通过',
  warn: '警告',
  fail: '未通过',
};

const STATUS_COLOR: Record<CheckStatus, string> = {
  pass: '#1a7f37',
  warn: '#b26a00',
  fail: '#c62828',
};

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface PeriodReviewPageProps {
  api: PeriodReviewApi;
  initialPeriod?: string;
}

export function PeriodReviewPage(props: PeriodReviewPageProps): React.ReactElement {
  const { api, initialPeriod } = props;
  const [period, setPeriod] = useState<string>(initialPeriod ?? currentPeriod());
  const [summary, setSummary] = useState<PeriodReviewSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(
    async (target: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const data = await loadPeriodReview(api, target);
        setSummary(data);
      } catch (err) {
        setSummary(null);
        if (err instanceof PeriodReviewError) {
          setError(`[${err.code}] ${err.message}`);
        } else {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    void fetchData(period);
    // 仅在挂载时按初始期间加载
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onQuery = useCallback((): void => {
    void fetchData(period);
  }, [fetchData, period]);

  const readyText = useMemo(() => {
    if (!summary) return '';
    return summary.ready ? '可以结账' : '存在未通过项，暂不可结账';
  }, [summary]);

  return (
    <div className="period-review-page" data-testid="period-review-page">
      <header className="period-review-header">
        <h1>查看期间结账准备</h1>
        <p className="period-review-subtitle">
          检查指定会计期间的结账前置条件，确认是否具备结账条件。
        </p>
      </header>

      <section className="period-review-toolbar">
        <label htmlFor="period-input">会计期间</label>
        <input
          id="period-input"
          data-testid="period-input"
          type="text"
          value={period}
          placeholder="YYYY-MM"
          onChange={(e) => setPeriod(e.target.value)}
        />
        <button
          type="button"
          data-testid="query-button"
          onClick={onQuery}
          disabled={loading}
        >
          {loading ? '查询中…' : '查询'}
        </button>
      </section>

      {error !== null && (
        <div className="period-review-error" data-testid="period-review-error" role="alert">
          {error}
        </div>
      )}

      {summary !== null && (
        <section className="period-review-summary" data-testid="period-review-summary">
          <div className="period-review-summary-line">
            <span>期间：{summary.period}</span>
            <span data-testid="ready-state" style={{ color: summary.ready ? STATUS_COLOR.pass : STATUS_COLOR.fail }}>
              {readyText}
            </span>
          </div>
          <div className="period-review-summary-line">
            <span>检查项：{summary.totalChecks}</span>
            <span style={{ color: STATUS_COLOR.pass }}>通过 {summary.passed}</span>
            <span style={{ color: STATUS_COLOR.warn }}>警告 {summary.warned}</span>
            <span style={{ color: STATUS_COLOR.fail }}>未通过 {summary.failed}</span>
          </div>
          <div className="period-review-generated-at">生成时间：{summary.generatedAt}</div>
        </section>
      )}

      {summary !== null && (
        <table className="period-review-table" data-testid="period-review-table">
          <thead>
            <tr>
              <th>检查项</th>
              <th>编码</th>
              <th>状态</th>
              <th>说明</th>
              <th>数量</th>
            </tr>
          </thead>
          <tbody>
            {summary.checks.map((check) => (
              <tr key={check.code} data-testid={`check-row-${check.code}`}>
                <td>{check.name}</td>
                <td>{check.code}</td>
                <td style={{ color: STATUS_COLOR[check.status] }}>
                  {STATUS_LABEL[check.status]}
                </td>
                <td>{check.message}</td>
                <td>{check.count ?? '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {summary === null && !loading && error === null && (
        <div className="period-review-empty" data-testid="period-review-empty">
          暂无数据，请输入期间后查询。
        </div>
      )}
    </div>
  );
}

export default PeriodReviewPage;
