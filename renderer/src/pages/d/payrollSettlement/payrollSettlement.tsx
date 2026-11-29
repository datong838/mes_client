import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface PayrollSettlementRow {
  id: string;
  employeeId: string;
  employeeName: string;
  period: string;
  grossAmount: number;
  deductionAmount: number;
  netAmount: number;
  status: 'pending' | 'published' | 'settled';
  publishedAt: string | null;
  settledAt: string | null;
}

export interface PayrollSettlementApi {
  list(period: string): Promise<PayrollSettlementRow[]>;
  publish(ids: string[]): Promise<{ published: string[] }>;
  settle(ids: string[]): Promise<{ settled: string[] }>;
}

export interface PayrollSettlementPageProps {
  api: PayrollSettlementApi;
  initialPeriod?: string;
}

export type PageError = { code: string; message: string };

export const ERROR_CODES = {
  INVALID_PERIOD: 'E_INVALID_PERIOD',
  EMPTY_SELECTION: 'E_EMPTY_SELECTION',
  INVALID_TRANSITION: 'E_INVALID_TRANSITION',
  API_FAILURE: 'E_API_FAILURE',
} as const;

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validatePeriod(period: string): PageError | null {
  if (typeof period !== 'string' || !PERIOD_PATTERN.test(period)) {
    return { code: ERROR_CODES.INVALID_PERIOD, message: '结算周期格式必须为 YYYY-MM' };
  }
  return null;
}

export function validateSelection(ids: string[]): PageError | null {
  if (!Array.isArray(ids) || ids.length === 0) {
    return { code: ERROR_CODES.EMPTY_SELECTION, message: '请至少选择一条工资记录' };
  }
  if (ids.some((id) => typeof id !== 'string' || id.trim().length === 0)) {
    return { code: ERROR_CODES.EMPTY_SELECTION, message: '选择项包含非法记录标识' };
  }
  return null;
}

export function validateTransition(
  rows: PayrollSettlementRow[],
  ids: string[],
  action: 'publish' | 'settle',
): PageError | null {
  const map = new Map(rows.map((r) => [r.id, r]));
  for (const id of ids) {
    const row = map.get(id);
    if (!row) {
      return { code: ERROR_CODES.INVALID_TRANSITION, message: `记录不存在: ${id}` };
    }
    if (action === 'publish' && row.status !== 'pending') {
      return { code: ERROR_CODES.INVALID_TRANSITION, message: `记录 ${id} 当前状态不可发布` };
    }
    if (action === 'settle' && row.status !== 'published') {
      return { code: ERROR_CODES.INVALID_TRANSITION, message: `记录 ${id} 当前状态不可清偿` };
    }
  }
  return null;
}

function formatAmount(value: number): string {
  return value.toFixed(2);
}

export function PayrollSettlementPage(props: PayrollSettlementPageProps): React.ReactElement {
  const { api, initialPeriod } = props;
  const [period, setPeriod] = useState<string>(initialPeriod ?? '2024-01');
  const [rows, setRows] = useState<PayrollSettlementRow[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<PageError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);

  const load = useCallback(
    async (targetPeriod: string) => {
      const periodError = validatePeriod(targetPeriod);
      if (periodError) {
        setError(periodError);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await api.list(targetPeriod);
        setRows(data);
        setSelected([]);
      } catch (e) {
        setError({ code: ERROR_CODES.API_FAILURE, message: (e as Error).message || '加载失败' });
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    void load(period);
  }, [load, period]);

  const toggle = useCallback((id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const runAction = useCallback(
    async (action: 'publish' | 'settle') => {
      const selectionError = validateSelection(selected);
      if (selectionError) {
        setError(selectionError);
        return;
      }
      const transitionError = validateTransition(rows, selected, action);
      if (transitionError) {
        setError(transitionError);
        return;
      }
      setBusy(true);
      setError(null);
      try {
        if (action === 'publish') {
          await api.publish(selected);
        } else {
          await api.settle(selected);
        }
        await load(period);
      } catch (e) {
        setError({ code: ERROR_CODES.API_FAILURE, message: (e as Error).message || '操作失败' });
      } finally {
        setBusy(false);
      }
    },
    [api, load, period, rows, selected],
  );

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => {
        acc.gross += r.grossAmount;
        acc.deduction += r.deductionAmount;
        acc.net += r.netAmount;
        return acc;
      },
      { gross: 0, deduction: 0, net: 0 },
    );
  }, [rows]);

  return (
    <div className="payroll-settlement-page" data-testid="payroll-settlement-page">
      <header className="payroll-settlement-header">
        <h1>工资发布与清偿</h1>
        <div className="payroll-settlement-controls">
          <label>
            结算周期
            <input
              data-testid="period-input"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder="YYYY-MM"
            />
          </label>
          <button type="button" data-testid="reload-button" onClick={() => void load(period)} disabled={loading}>
            查询
          </button>
          <button
            type="button"
            data-testid="publish-button"
            onClick={() => void runAction('publish')}
            disabled={busy}
          >
            发布工资
          </button>
          <button
            type="button"
            data-testid="settle-button"
            onClick={() => void runAction('settle')}
            disabled={busy}
          >
            清偿
          </button>
        </div>
      </header>

      {error ? (
        <div className="payroll-settlement-error" data-testid="error-banner" role="alert">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <table className="payroll-settlement-table">
        <thead>
          <tr>
            <th>选择</th>
            <th>员工</th>
            <th>周期</th>
            <th>应发</th>
            <th>扣款</th>
            <th>实发</th>
            <th>状态</th>
            <th>发布时间</th>
            <th>清偿时间</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} data-testid={`row-${row.id}`}>
              <td>
                <input
                  type="checkbox"
                  data-testid={`select-${row.id}`}
                  checked={selected.includes(row.id)}
                  onChange={() => toggle(row.id)}
                />
              </td>
              <td>{row.employeeName}</td>
              <td>{row.period}</td>
              <td>{formatAmount(row.grossAmount)}</td>
              <td>{formatAmount(row.deductionAmount)}</td>
              <td>{formatAmount(row.netAmount)}</td>
              <td>{row.status}</td>
              <td>{row.publishedAt ?? '-'}</td>
              <td>{row.settledAt ?? '-'}</td>
            </tr>
          ))}
          {rows.length === 0 && !loading ? (
            <tr>
              <td colSpan={9} data-testid="empty-row">
                暂无工资记录
              </td>
            </tr>
          ) : null}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3}>合计</td>
            <td data-testid="total-gross">{formatAmount(totals.gross)}</td>
            <td data-testid="total-deduction">{formatAmount(totals.deduction)}</td>
            <td data-testid="total-net">{formatAmount(totals.net)}</td>
            <td colSpan={3} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export default PayrollSettlementPage;
