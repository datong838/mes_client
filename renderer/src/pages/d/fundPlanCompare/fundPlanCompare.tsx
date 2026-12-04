import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

export interface FundPlanAdjustment {
  id: string;
  planCode: string;
  planName: string;
  period: string;
  originalAmount: number;
  adjustedAmount: number;
  currency: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  updatedAt: string;
}

export interface FundPlanCompareApi {
  listAdjustments(params: { period?: string; status?: string }): Promise<FundPlanAdjustment[]>;
}

export interface FundPlanCompareProps {
  api: FundPlanCompareApi;
  initialPeriod?: string;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; rows: FundPlanAdjustment[] };

export const ERROR_CODES = {
  INVALID_PERIOD: 'E_INVALID_PERIOD',
  INVALID_STATUS: 'E_INVALID_STATUS',
  FETCH_FAILED: 'E_FETCH_FAILED',
} as const;

const VALID_STATUSES = ['pending', 'approved', 'rejected'] as const;
const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validateQuery(input: { period?: string; status?: string }):
  | { ok: true; value: { period?: string; status?: string } }
  | { ok: false; code: string; message: string } {
  const period = input.period?.trim();
  const status = input.status?.trim();
  if (period !== undefined && period !== '' && !PERIOD_PATTERN.test(period)) {
    return { ok: false, code: ERROR_CODES.INVALID_PERIOD, message: '期间格式应为 YYYY-MM' };
  }
  if (status !== undefined && status !== '' && !(VALID_STATUSES as readonly string[]).includes(status)) {
    return { ok: false, code: ERROR_CODES.INVALID_STATUS, message: '状态取值非法' };
  }
  const value: { period?: string; status?: string } = {};
  if (period) value.period = period;
  if (status) value.status = status;
  return { ok: true, value };
}

export function diffAmount(row: FundPlanAdjustment): number {
  return row.adjustedAmount - row.originalAmount;
}

export function formatAmount(amount: number, currency: string): string {
  const fixed = amount.toFixed(2);
  return `${currency} ${fixed}`;
}

export function FundPlanCompare({ api, initialPeriod }: FundPlanCompareProps): JSX.Element {
  const [period, setPeriod] = useState<string>(initialPeriod ?? '');
  const [status, setStatus] = useState<string>('');
  const [state, setState] = useState<LoadState>({ kind: 'idle' });

  const load = useCallback(async () => {
    const validated = validateQuery({ period, status });
    if (!validated.ok) {
      setState({ kind: 'error', code: validated.code, message: validated.message });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const rows = await api.listAdjustments(validated.value);
      setState({ kind: 'ready', rows });
    } catch (err) {
      const message = err instanceof Error ? err.message : '未知错误';
      setState({ kind: 'error', code: ERROR_CODES.FETCH_FAILED, message });
    }
  }, [api, period, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(() => {
    if (state.kind !== 'ready') return null;
    let totalDiff = 0;
    for (const row of state.rows) totalDiff += diffAmount(row);
    return { count: state.rows.length, totalDiff };
  }, [state]);

  return (
    <div className="fund-plan-compare" data-testid="fund-plan-compare">
      <header className="fund-plan-compare__header">
        <h1>资金计划调整对比</h1>
      </header>
      <section className="fund-plan-compare__filters">
        <label>
          期间
          <input
            data-testid="filter-period"
            value={period}
            placeholder="YYYY-MM"
            onChange={(e) => setPeriod(e.target.value)}
          />
        </label>
        <label>
          状态
          <select data-testid="filter-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">全部</option>
            <option value="pending">待审批</option>
            <option value="approved">已通过</option>
            <option value="rejected">已驳回</option>
          </select>
        </label>
        <button type="button" data-testid="btn-refresh" onClick={() => void load()}>
          刷新
        </button>
      </section>

      {state.kind === 'loading' && <p data-testid="state-loading">加载中…</p>}
      {state.kind === 'error' && (
        <p data-testid="state-error" role="alert">
          [{state.code}] {state.message}
        </p>
      )}
      {state.kind === 'ready' && (
        <>
          <table className="fund-plan-compare__table" data-testid="compare-table">
            <thead>
              <tr>
                <th>计划编码</th>
                <th>计划名称</th>
                <th>期间</th>
                <th>原金额</th>
                <th>调整后金额</th>
                <th>差额</th>
                <th>状态</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {state.rows.map((row) => (
                <tr key={row.id} data-testid={`row-${row.id}`}>
                  <td>{row.planCode}</td>
                  <td>{row.planName}</td>
                  <td>{row.period}</td>
                  <td>{formatAmount(row.originalAmount, row.currency)}</td>
                  <td>{formatAmount(row.adjustedAmount, row.currency)}</td>
                  <td>{formatAmount(diffAmount(row), row.currency)}</td>
                  <td>{statusLabel(row.status)}</td>
                  <td>{row.updatedAt}</td>
                </tr>
              ))}
              {state.rows.length === 0 && (
                <tr>
                  <td colSpan={8} data-testid="empty-row">
                    暂无调整记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {summary && (
            <footer className="fund-plan-compare__summary" data-testid="summary">
              共 {summary.count} 条，差额合计 {summary.totalDiff.toFixed(2)}
            </footer>
          )}
        </>
      )}
    </div>
  );
}

export default FundPlanCompare;
