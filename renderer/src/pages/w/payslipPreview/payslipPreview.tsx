import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface PayslipItem {
  code: string;
  name: string;
  amount: number;
}

export interface Payslip {
  period: string;
  employeeId: string;
  employeeName: string;
  grossPay: number;
  netPay: number;
  currency: string;
  items: PayslipItem[];
}

export interface ApiError {
  code: string;
  message: string;
}

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: ApiError;
}

export interface PayslipApiClient {
  getMyPayslip(period: string): Promise<ApiResult<Payslip>>;
}

export type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; error: ApiError }
  | { status: 'success'; payslip: Payslip };

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validatePeriod(period: string): ApiError | null {
  if (typeof period !== 'string' || period.trim().length === 0) {
    return { code: 'INVALID_PERIOD', message: '工资期间不能为空' };
  }
  if (!PERIOD_PATTERN.test(period)) {
    return { code: 'INVALID_PERIOD', message: '工资期间格式应为 YYYY-MM' };
  }
  return null;
}

export function formatAmount(amount: number, currency: string): string {
  if (!Number.isFinite(amount)) {
    return '-';
  }
  return `${currency} ${amount.toFixed(2)}`;
}

export interface PayslipPreviewProps {
  api: PayslipApiClient;
  initialPeriod?: string;
}

export function PayslipPreview({ api, initialPeriod }: PayslipPreviewProps): React.ReactElement {
  const [period, setPeriod] = useState<string>(initialPeriod ?? currentPeriod());
  const [state, setState] = useState<LoadState>({ status: 'idle' });
  const [validationError, setValidationError] = useState<ApiError | null>(null);

  const load = useCallback(
    async (targetPeriod: string): Promise<void> => {
      const invalid = validatePeriod(targetPeriod);
      if (invalid) {
        setValidationError(invalid);
        setState({ status: 'idle' });
        return;
      }
      setValidationError(null);
      setState({ status: 'loading' });
      try {
        const result = await api.getMyPayslip(targetPeriod);
        if (!result.ok || !result.data) {
          setState({
            status: 'error',
            error: result.error ?? { code: 'UNKNOWN', message: '加载工资明细失败' },
          });
          return;
        }
        setState({ status: 'success', payslip: result.data });
      } catch (err) {
        setState({
          status: 'error',
          error: { code: 'NETWORK_ERROR', message: err instanceof Error ? err.message : '网络异常' },
        });
      }
    },
    [api],
  );

  useEffect(() => {
    void load(period);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      void load(period);
    },
    [load, period],
  );

  const body = useMemo((): React.ReactElement => {
    if (validationError) {
      return (
        <div data-testid="payslip-validation-error" role="alert">
          {validationError.message}
        </div>
      );
    }
    if (state.status === 'loading') {
      return <div data-testid="payslip-loading">加载中…</div>;
    }
    if (state.status === 'error') {
      return (
        <div data-testid="payslip-error" role="alert">
          {state.error.code}: {state.error.message}
        </div>
      );
    }
    if (state.status === 'success') {
      const { payslip } = state;
      return (
        <div data-testid="payslip-detail">
          <header>
            <h2>{payslip.period} 工资明细</h2>
            <p>
              {payslip.employeeName}（{payslip.employeeId}）
            </p>
          </header>
          <table>
            <thead>
              <tr>
                <th>项目编码</th>
                <th>项目名称</th>
                <th>金额</th>
              </tr>
            </thead>
            <tbody>
              {payslip.items.map((item) => (
                <tr key={item.code}>
                  <td>{item.code}</td>
                  <td>{item.name}</td>
                  <td>{formatAmount(item.amount, payslip.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <footer>
            <p data-testid="payslip-gross">应发：{formatAmount(payslip.grossPay, payslip.currency)}</p>
            <p data-testid="payslip-net">实发：{formatAmount(payslip.netPay, payslip.currency)}</p>
          </footer>
        </div>
      );
    }
    return <div data-testid="payslip-idle">请选择工资期间后查询</div>;
  }, [state, validationError]);

  return (
    <section data-page="w.payslipPreview">
      <h1>工资明细预览</h1>
      <form onSubmit={onSubmit}>
        <label htmlFor="payslip-period">工资期间</label>
        <input
          id="payslip-period"
          name="period"
          value={period}
          placeholder="YYYY-MM"
          onChange={(e) => setPeriod(e.target.value)}
        />
        <button type="submit">查询</button>
      </form>
      {body}
    </section>
  );
}

function currentPeriod(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${now.getFullYear()}-${month}`;
}

export default PayslipPreview;
