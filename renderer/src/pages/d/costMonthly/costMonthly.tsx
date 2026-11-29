import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface CostMonthlyRow {
  month: string;
  costCenter: string;
  amount: number;
  currency: string;
}

export interface CostMonthlySummary {
  totalAmount: number;
  currency: string;
  rows: CostMonthlyRow[];
}

export interface CostMonthlyApi {
  fetchSummary(params: { year: number; costCenter?: string }): Promise<CostMonthlySummary>;
}

export type CostMonthlyErrorCode =
  | 'INVALID_YEAR'
  | 'INVALID_COST_CENTER'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export interface CostMonthlyError {
  code: CostMonthlyErrorCode;
  message: string;
}

export interface CostMonthlyPageProps {
  api: CostMonthlyApi;
  initialYear?: number;
  initialCostCenter?: string;
}

const CURRENT_YEAR = new Date().getFullYear();
const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

function validateYear(raw: string): { ok: true; value: number } | { ok: false; error: CostMonthlyError } {
  const trimmed = raw.trim();
  if (!/^\d{4}$/.test(trimmed)) {
    return { ok: false, error: { code: 'INVALID_YEAR', message: '年份必须是 4 位数字' } };
  }
  const value = Number(trimmed);
  if (value < MIN_YEAR || value > MAX_YEAR) {
    return {
      ok: false,
      error: { code: 'INVALID_YEAR', message: `年份必须在 ${MIN_YEAR} 到 ${MAX_YEAR} 之间` },
    };
  }
  return { ok: true, value };
}

function validateCostCenter(raw: string): { ok: true; value: string | undefined } | { ok: false; error: CostMonthlyError } {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: true, value: undefined };
  }
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(trimmed)) {
    return {
      ok: false,
      error: { code: 'INVALID_COST_CENTER', message: '成本中心只能包含字母、数字、下划线和短横线，长度 1-32' },
    };
  }
  return { ok: true, value: trimmed };
}

function formatAmount(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('zh-CN', { style: 'currency', currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export function CostMonthlyPage(props: CostMonthlyPageProps): JSX.Element {
  const { api, initialYear, initialCostCenter } = props;
  const [yearInput, setYearInput] = useState<string>(String(initialYear ?? CURRENT_YEAR));
  const [costCenterInput, setCostCenterInput] = useState<string>(initialCostCenter ?? '');
  const [summary, setSummary] = useState<CostMonthlySummary | null>(null);
  const [error, setError] = useState<CostMonthlyError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [requestSeq, setRequestSeq] = useState<number>(0);

  const load = useCallback(
    async (year: number, costCenter: string | undefined, seq: number): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const result = await api.fetchSummary({ year, costCenter });
        setRequestSeq((prev) => (prev === seq ? prev : prev));
        setSummary(result);
      } catch (err) {
        const message = err instanceof Error ? err.message : '未知错误';
        setError({ code: 'NETWORK_ERROR', message });
        setSummary(null);
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    const yearResult = validateYear(String(initialYear ?? CURRENT_YEAR));
    const ccResult = validateCostCenter(initialCostCenter ?? '');
    if (yearResult.ok && ccResult.ok) {
      void load(yearResult.value, ccResult.value, 0);
    }
  }, [initialYear, initialCostCenter, load]);

  const onSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      const yearResult = validateYear(yearInput);
      if (!yearResult.ok) {
        setError(yearResult.error);
        return;
      }
      const ccResult = validateCostCenter(costCenterInput);
      if (!ccResult.ok) {
        setError(ccResult.error);
        return;
      }
      const nextSeq = requestSeq + 1;
      setRequestSeq(nextSeq);
      void load(yearResult.value, ccResult.value, nextSeq);
    },
    [yearInput, costCenterInput, requestSeq, load],
  );

  const rows = useMemo<CostMonthlyRow[]>(() => summary?.rows ?? [], [summary]);

  return (
    <div className="cost-monthly-page" data-testid="cost-monthly-page">
      <header className="cost-monthly-page__header">
        <h1>成本月度汇总</h1>
      </header>
      <form className="cost-monthly-page__filters" onSubmit={onSubmit} data-testid="cost-monthly-form">
        <label>
          年份
          <input
            type="text"
            name="year"
            value={yearInput}
            onChange={(e) => setYearInput(e.target.value)}
            data-testid="cost-monthly-year"
          />
        </label>
        <label>
          成本中心
          <input
            type="text"
            name="costCenter"
            value={costCenterInput}
            onChange={(e) => setCostCenterInput(e.target.value)}
            placeholder="可选"
            data-testid="cost-monthly-cost-center"
          />
        </label>
        <button type="submit" disabled={loading} data-testid="cost-monthly-submit">
          {loading ? '查询中…' : '查询'}
        </button>
      </form>
      {error ? (
        <div className="cost-monthly-page__error" role="alert" data-testid="cost-monthly-error">
          [{error.code}] {error.message}
        </div>
      ) : null}
      {summary ? (
        <section className="cost-monthly-page__summary" data-testid="cost-monthly-summary">
          <div className="cost-monthly-page__total">
            合计：{formatAmount(summary.totalAmount, summary.currency)}
          </div>
          <table className="cost-monthly-page__table">
            <thead>
              <tr>
                <th>月份</th>
                <th>成本中心</th>
                <th>金额</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={3}>暂无数据</td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={`${row.month}-${row.costCenter}`}>
                    <td>{row.month}</td>
                    <td>{row.costCenter}</td>
                    <td>{formatAmount(row.amount, row.currency)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}

export default CostMonthlyPage;
