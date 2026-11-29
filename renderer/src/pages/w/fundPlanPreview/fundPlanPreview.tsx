import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.fundPlanPreview
 * 期间资金计划预览页（模块 TNET，域 page）
 * 接真 API：GET /api/tnet/fundPlan/preview?period=YYYY-MM
 */

export interface FundPlanPreviewItem {
  id: string;
  category: string;
  plannedAmount: number;
  actualAmount: number;
  currency: string;
  remark?: string;
}

export interface FundPlanPreviewSummary {
  period: string;
  totalPlanned: number;
  totalActual: number;
  currency: string;
  items: FundPlanPreviewItem[];
}

export interface FundPlanPreviewApi {
  fetchPreview(period: string): Promise<FundPlanPreviewSummary>;
}

export type FundPlanPreviewErrorCode =
  | 'INVALID_PERIOD'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class FundPlanPreviewError extends Error {
  readonly code: FundPlanPreviewErrorCode;
  constructor(code: FundPlanPreviewErrorCode, message: string) {
    super(message);
    this.name = 'FundPlanPreviewError';
    this.code = code;
  }
}

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validatePeriod(period: string): void {
  if (typeof period !== 'string' || !PERIOD_PATTERN.test(period)) {
    throw new FundPlanPreviewError(
      'INVALID_PERIOD',
      `期间格式非法，应为 YYYY-MM，实际为: ${String(period)}`,
    );
  }
}

/** 默认 HTTP 客户端实现（接真 API，不 mock） */
export function createHttpFundPlanPreviewApi(
  baseUrl = '',
  fetchImpl: typeof fetch = fetch,
): FundPlanPreviewApi {
  return {
    async fetchPreview(period: string): Promise<FundPlanPreviewSummary> {
      validatePeriod(period);
      const url = `${baseUrl}/api/tnet/fundPlan/preview?period=${encodeURIComponent(period)}`;
      let res: Response;
      try {
        res = await fetchImpl(url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch (err) {
        throw new FundPlanPreviewError(
          'NETWORK_ERROR',
          `请求资金计划预览失败: ${(err as Error).message}`,
        );
      }
      if (!res.ok) {
        throw new FundPlanPreviewError(
          'SERVER_ERROR',
          `服务端返回错误状态: ${res.status}`,
        );
      }
      const data = (await res.json()) as FundPlanPreviewSummary;
      if (!data || typeof data.period !== 'string' || !Array.isArray(data.items)) {
        throw new FundPlanPreviewError('SERVER_ERROR', '服务端返回数据格式非法');
      }
      return data;
    },
  };
}

function formatAmount(amount: number, currency: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency} ${safe.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function currentPeriod(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export interface FundPlanPreviewProps {
  api?: FundPlanPreviewApi;
  initialPeriod?: string;
}

export function FundPlanPreview(props: FundPlanPreviewProps): JSX.Element {
  const api = useMemo(
    () => props.api ?? createHttpFundPlanPreviewApi(),
    [props.api],
  );
  const [period, setPeriod] = useState<string>(props.initialPeriod ?? currentPeriod());
  const [data, setData] = useState<FundPlanPreviewSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (target: string) => {
      setError(null);
      try {
        validatePeriod(target);
      } catch (err) {
        setError((err as FundPlanPreviewError).message);
        setData(null);
        return;
      }
      setLoading(true);
      try {
        const result = await api.fetchPreview(target);
        setData(result);
      } catch (err) {
        setError((err as Error).message);
        setData(null);
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    void load(period);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    void load(period);
  };

  return (
    <div className="tnet-page tnet-fund-plan-preview" data-testid="fund-plan-preview">
      <header className="tnet-page__header">
        <h1>期间资金计划预览</h1>
      </header>
      <form className="tnet-page__toolbar" onSubmit={onSubmit}>
        <label htmlFor="fund-plan-period">期间</label>
        <input
          id="fund-plan-period"
          data-testid="period-input"
          type="month"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        />
        <button type="submit" data-testid="query-button" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>
      {error ? (
        <div className="tnet-page__error" role="alert" data-testid="error">
          {error}
        </div>
      ) : null}
      {data ? (
        <section className="tnet-page__content" data-testid="content">
          <div className="tnet-summary" data-testid="summary">
            <span>期间：{data.period}</span>
            <span>计划合计：{formatAmount(data.totalPlanned, data.currency)}</span>
            <span>实际合计：{formatAmount(data.totalActual, data.currency)}</span>
          </div>
          <table className="tnet-table" data-testid="items-table">
            <thead>
              <tr>
                <th>类别</th>
                <th>计划金额</th>
                <th>实际金额</th>
                <th>币种</th>
                <th>备注</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.id} data-testid={`item-${item.id}`}>
                  <td>{item.category}</td>
                  <td>{formatAmount(item.plannedAmount, item.currency)}</td>
                  <td>{formatAmount(item.actualAmount, item.currency)}</td>
                  <td>{item.currency}</td>
                  <td>{item.remark ?? '-'}</td>
                </tr>
              ))}
              {data.items.length === 0 ? (
                <tr>
                  <td colSpan={5} data-testid="empty">
                    暂无数据
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}

export default FundPlanPreview;
