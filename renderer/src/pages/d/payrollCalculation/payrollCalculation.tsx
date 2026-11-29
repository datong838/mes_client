import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface PayrollAdjustRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  period: string;
  baseSalary: number;
  bonus: number;
  deduction: number;
  netPay: number;
  status: 'draft' | 'confirmed' | 'paid';
  updatedAt: string;
}

export interface PayrollCalculationApi {
  listAdjustments(period: string): Promise<PayrollAdjustRecord[]>;
  calculate(period: string, records: PayrollAdjustRecord[]): Promise<PayrollAdjustRecord[]>;
}

export interface PayrollCalculationPageProps {
  api: PayrollCalculationApi;
  initialPeriod?: string;
}

export type PageErrorCode =
  | 'INVALID_PERIOD'
  | 'EMPTY_SELECTION'
  | 'DUPLICATE_SUBMIT'
  | 'API_ERROR';

export interface PageError {
  code: PageErrorCode;
  message: string;
}

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validatePeriod(period: string): PageError | null {
  if (typeof period !== 'string' || !PERIOD_PATTERN.test(period.trim())) {
    return { code: 'INVALID_PERIOD', message: '期间格式必须为 YYYY-MM' };
  }
  return null;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeNetPay(record: PayrollAdjustRecord): number {
  return round2(record.baseSalary + record.bonus - record.deduction);
}

export function summarize(records: PayrollAdjustRecord[]): {
  count: number;
  totalNetPay: number;
} {
  const totalNetPay = records.reduce((acc, r) => acc + computeNetPay(r), 0);
  return { count: records.length, totalNetPay: round2(totalNetPay) };
}

export function PayrollCalculationPage(props: PayrollCalculationPageProps): JSX.Element {
  const { api, initialPeriod } = props;
  const [period, setPeriod] = useState<string>(initialPeriod ?? '2024-01');
  const [records, setRecords] = useState<PayrollAdjustRecord[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<PageError | null>(null);
  const [message, setMessage] = useState<string>('');

  const load = useCallback(
    async (targetPeriod: string): Promise<void> => {
      const periodError = validatePeriod(targetPeriod);
      if (periodError) {
        setError(periodError);
        return;
      }
      setError(null);
      setLoading(true);
      try {
        const list = await api.listAdjustments(targetPeriod.trim());
        setRecords(list);
        setSelected({});
        setMessage(`已加载 ${list.length} 条调整记录`);
      } catch (e) {
        setError({ code: 'API_ERROR', message: e instanceof Error ? e.message : '加载失败' });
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

  const selectedRecords = useMemo(
    () => records.filter((r) => selected[r.id] === true),
    [records, selected],
  );

  const summary = useMemo(() => summarize(selectedRecords), [selectedRecords]);

  const toggle = useCallback((id: string): void => {
    setSelected((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const onSubmit = useCallback(async (): Promise<void> => {
    const periodError = validatePeriod(period);
    if (periodError) {
      setError(periodError);
      return;
    }
    if (selectedRecords.length === 0) {
      setError({ code: 'EMPTY_SELECTION', message: '请至少选择一条记录进行计算' });
      return;
    }
    if (submitting) {
      setError({ code: 'DUPLICATE_SUBMIT', message: '计算请求正在处理中，请勿重复提交' });
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const result = await api.calculate(period.trim(), selectedRecords);
      const byId = new Map(result.map((r) => [r.id, r]));
      setRecords((prev) => prev.map((r) => byId.get(r.id) ?? r));
      setMessage(`计算完成，共 ${result.length} 条`);
    } catch (e) {
      setError({ code: 'API_ERROR', message: e instanceof Error ? e.message : '计算失败' });
    } finally {
      setSubmitting(false);
    }
  }, [api, period, selectedRecords, submitting]);

  return (
    <div className="payroll-calculation-page" data-testid="payroll-calculation-page">
      <header className="page-header">
        <h1>薪资计算</h1>
        <div className="period-bar">
          <label htmlFor="payroll-period">期间</label>
          <input
            id="payroll-period"
            data-testid="period-input"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="YYYY-MM"
          />
          <button type="button" data-testid="load-button" onClick={() => void load(period)} disabled={loading}>
            {loading ? '加载中…' : '加载'}
          </button>
          <button type="button" data-testid="calculate-button" onClick={() => void onSubmit()} disabled={submitting}>
            {submitting ? '计算中…' : '计算'}
          </button>
        </div>
      </header>

      {error ? (
        <div className="page-error" data-testid="page-error" role="alert">
          [{error.code}] {error.message}
        </div>
      ) : null}
      {message ? (
        <div className="page-message" data-testid="page-message">
          {message}
        </div>
      ) : null}

      <table className="payroll-table">
        <thead>
          <tr>
            <th>选择</th>
            <th>员工</th>
            <th>基本工资</th>
            <th>奖金</th>
            <th>扣款</th>
            <th>实发</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {records.length === 0 ? (
            <tr>
              <td colSpan={7} data-testid="empty-row">
                暂无数据
              </td>
            </tr>
          ) : (
            records.map((r) => (
              <tr key={r.id} data-testid={`row-${r.id}`}>
                <td>
                  <input
                    type="checkbox"
                    data-testid={`select-${r.id}`}
                    checked={selected[r.id] === true}
                    onChange={() => toggle(r.id)}
                  />
                </td>
                <td>{r.employeeName}</td>
                <td>{r.baseSalary.toFixed(2)}</td>
                <td>{r.bonus.toFixed(2)}</td>
                <td>{r.deduction.toFixed(2)}</td>
                <td data-testid={`net-${r.id}`}>{computeNetPay(r).toFixed(2)}</td>
                <td>{r.status}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="page-summary" data-testid="page-summary">
        已选 {summary.count} 条，合计实发 {summary.totalNetPay.toFixed(2)}
      </footer>
    </div>
  );
}

export default PayrollCalculationPage;
