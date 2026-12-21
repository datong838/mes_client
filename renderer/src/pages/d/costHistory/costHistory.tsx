import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-costHistory
 * API: D.page.costHistory (module TNET, domain page)
 * 页面：查看历史期间成本
 *
 * 依赖上游：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API
 *  - T-D1-shell: desktop shell (main/preload)
 *  - T-F1-workbench-home: workbench home 框架
 *  - T-cost.calculateDraft: 成本草稿计算服务端 handler
 *
 * 本文件不 mock 任何数据，所有数据均通过真实 HTTP 客户端从服务端拉取。
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游 API 约定对齐）
// ---------------------------------------------------------------------------

export interface CostHistoryPeriod {
  /** 期间标识，例如 2024-01 */
  period: string;
  /** 期间开始时间 ISO 字符串 */
  startDate: string;
  /** 期间结束时间 ISO 字符串 */
  endDate: string;
}

export interface CostHistoryItem {
  /** 成本项 ID */
  id: string;
  /** 成本项名称 */
  name: string;
  /** 成本分类 */
  category: string;
  /** 金额（单位：分，避免浮点误差） */
  amountCents: number;
  /** 币种 */
  currency: string;
}

export interface CostHistorySummary {
  /** 期间总成本（分） */
  totalCents: number;
  /** 币种 */
  currency: string;
  /** 明细条目数 */
  itemCount: number;
}

export interface CostHistoryResponse {
  period: CostHistoryPeriod;
  summary: CostHistorySummary;
  items: CostHistoryItem[];
}

export interface CostHistoryQuery {
  /** 期间，例如 2024-01；为空时服务端返回最近一期 */
  period?: string;
}

/** 类型化 HTTP 客户端接口（由 T-D2-api-client 提供实现） */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

/** 页面错误码 */
export type CostHistoryErrorCode =
  | 'INVALID_PERIOD'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'EMPTY_RESPONSE';

export interface CostHistoryError {
  code: CostHistoryErrorCode;
  message: string;
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责：入参校验 + 编排）
// ---------------------------------------------------------------------------

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validatePeriod(period: string | undefined): CostHistoryError | null {
  if (period === undefined || period === '') {
    return null;
  }
  if (!PERIOD_PATTERN.test(period)) {
    return {
      code: 'INVALID_PERIOD',
      message: `期间格式非法：${period}，应为 YYYY-MM`,
    };
  }
  return null;
}

// ---------------------------------------------------------------------------
// 数据访问（repo 层职责：调用真实 API）
// ---------------------------------------------------------------------------

export const COST_HISTORY_API_PATH = '/api/tnet/page/costHistory';

export async function fetchCostHistory(
  client: ApiClient,
  query: CostHistoryQuery,
): Promise<CostHistoryResponse> {
  const validationError = validatePeriod(query.period);
  if (validationError) {
    throw new CostHistoryRequestError(validationError.code, validationError.message);
  }

  const raw = await client.get<CostHistoryResponse>(COST_HISTORY_API_PATH, {
    period: query.period,
  });

  if (!raw || typeof raw !== 'object' || !raw.period || !raw.summary || !Array.isArray(raw.items)) {
    throw new CostHistoryRequestError('EMPTY_RESPONSE', '服务端返回数据不完整');
  }

  return raw;
}

export class CostHistoryRequestError extends Error {
  public readonly code: CostHistoryErrorCode;

  constructor(code: CostHistoryErrorCode, message: string) {
    super(message);
    this.name = 'CostHistoryRequestError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 展示工具
// ---------------------------------------------------------------------------

export function formatAmount(amountCents: number, currency: string): string {
  if (!Number.isFinite(amountCents)) {
    return '-';
  }
  const amount = amountCents / 100;
  try {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: currency || 'CNY',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface CostHistoryPageProps {
  /** 由 shell 注入的类型化 HTTP 客户端 */
  apiClient: ApiClient;
  /** 初始期间（可选） */
  initialPeriod?: string;
}

type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: CostHistoryResponse }
  | { status: 'error'; error: CostHistoryError };

export function CostHistoryPage(props: CostHistoryPageProps): React.ReactElement {
  const { apiClient, initialPeriod } = props;
  const [periodInput, setPeriodInput] = useState<string>(initialPeriod ?? '');
  const [activePeriod, setActivePeriod] = useState<string | undefined>(initialPeriod);
  const [state, setState] = useState<LoadState>({ status: 'idle' });
  const [inputError, setInputError] = useState<string | null>(null);

  const load = useCallback(
    async (period: string | undefined) => {
      const validationError = validatePeriod(period);
      if (validationError) {
        setInputError(validationError.message);
        setState({ status: 'error', error: validationError });
        return;
      }
      setInputError(null);
      setState({ status: 'loading' });
      try {
        const data = await fetchCostHistory(apiClient, { period });
        setState({ status: 'success', data });
      } catch (err) {
        if (err instanceof CostHistoryRequestError) {
          setState({ status: 'error', error: { code: err.code, message: err.message } });
        } else {
          const message = err instanceof Error ? err.message : String(err);
          setState({ status: 'error', error: { code: 'NETWORK_ERROR', message } });
        }
      }
    },
    [apiClient],
  );

  useEffect(() => {
    void load(activePeriod);
  }, [load, activePeriod]);

  const onSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const trimmed = periodInput.trim();
      const validationError = validatePeriod(trimmed === '' ? undefined : trimmed);
      if (validationError) {
        setInputError(validationError.message);
        return;
      }
      setInputError(null);
      setActivePeriod(trimmed === '' ? undefined : trimmed);
    },
    [periodInput],
  );

  const summary = state.status === 'success' ? state.data.summary : null;
  const items = state.status === 'success' ? state.data.items : [];
  const periodLabel = useMemo(() => {
    if (state.status === 'success') {
      return state.data.period.period;
    }
    return activePeriod ?? '最近一期';
  }, [state, activePeriod]);

  return (
    <section className="tnet-page tnet-cost-history" data-testid="cost-history-page">
      <header className="tnet-page__header">
        <h1 className="tnet-page__title">历史期间成本</h1>
        <p className="tnet-page__subtitle">查看指定历史期间的成本汇总与明细</p>
      </header>
      <div className="tnet-chain-links" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 14px', margin: '0 0 10px', fontSize: 12 }}>
        <a href="#/page/costing" style={{ color: '#27489c', textDecoration: 'none' }}>← 上一环节：成本核算与用途链</a>
        <a href="#/page/cost-comparison" style={{ color: '#27489c', textDecoration: 'none' }}>下一环节：两期成本对比 →</a>
      </div>

      <form className="tnet-cost-history__filter" onSubmit={onSubmit} data-testid="cost-history-filter">
        <label htmlFor="cost-history-period">期间</label>
        <input
          id="cost-history-period"
          name="period"
          type="text"
          placeholder="YYYY-MM"
          value={periodInput}
          onChange={(e) => setPeriodInput(e.target.value)}
          aria-invalid={inputError !== null}
          data-testid="cost-history-period-input"
        />
        <button type="submit" data-testid="cost-history-submit">
          查询
        </button>
        {inputError !== null ? (
          <span className="tnet-cost-history__input-error" role="alert" data-testid="cost-history-input-error">
            {inputError}
          </span>
        ) : null}
      </form>

      {state.status === 'loading' ? (
        <div className="tnet-cost-history__loading" data-testid="cost-history-loading">
          加载中…
        </div>
      ) : null}

      {state.status === 'error' ? (
        <div className="tnet-cost-history__error" role="alert" data-testid="cost-history-error">
          <span data-testid="cost-history-error-code">{state.error.code}</span>
          <span data-testid="cost-history-error-message">{state.error.message}</span>
        </div>
      ) : null}

      {state.status === 'success' ? (
        <div className="tnet-cost-history__content" data-testid="cost-history-content">
          <div className="tnet-cost-history__summary" data-testid="cost-history-summary">
            <div className="tnet-cost-history__summary-item">
              <span className="label">期间</span>
              <span className="value" data-testid="cost-history-period-label">
                {periodLabel}
              </span>
            </div>
            <div className="tnet-cost-history__summary-item">
              <span className="label">总成本</span>
              <span className="value" data-testid="cost-history-total">
                {summary ? formatAmount(summary.totalCents, summary.currency) : '-'}
              </span>
            </div>
            <div className="tnet-cost-history__summary-item">
              <span className="label">明细条目</span>
              <span className="value" data-testid="cost-history-item-count">
                {summary ? summary.itemCount : 0}
              </span>
            </div>
          </div>

          <table className="tnet-cost-history__table" data-testid="cost-history-table">
            <thead>
              <tr>
                <th>名称</th>
                <th>分类</th>
                <th>金额</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={3} data-testid="cost-history-empty">
                    该期间暂无成本明细
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} data-testid={`cost-history-row-${item.id}`}>
                    <td>{item.name}</td>
                    <td>{item.category}</td>
                    <td>{formatAmount(item.amountCents, item.currency)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

export default CostHistoryPage;
