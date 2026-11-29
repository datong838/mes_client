import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-payrollVariance
 * 工资草算差异核对页面（模块 TNET / 域 page）。
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 上游：T-payroll.adjust 提供调整单数据，用于差异核对。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface PayrollVarianceRow {
  /** 员工工号 */
  employeeId: string;
  /** 员工姓名 */
  employeeName: string;
  /** 所属部门 */
  department: string;
  /** 草算金额（分） */
  draftAmount: number;
  /** 调整后金额（分） */
  adjustedAmount: number;
  /** 差异金额（分）= adjustedAmount - draftAmount */
  varianceAmount: number;
  /** 差异原因 */
  reason: string;
}

export interface PayrollVarianceQuery {
  /** 工资周期，例如 2025-01 */
  period: string;
  /** 部门过滤（可选） */
  department?: string;
  /** 仅显示有差异的行 */
  onlyVariance?: boolean;
}

export interface PayrollVarianceResponse {
  period: string;
  rows: PayrollVarianceRow[];
  /** 汇总差异金额（分） */
  totalVariance: number;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean | undefined>): Promise<T>;
}

export type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: PayrollVarianceResponse }
  | { status: 'error'; code: string; message: string };

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ERR_INVALID_PERIOD = 'E_INVALID_PERIOD';
export const ERR_INVALID_DEPARTMENT = 'E_INVALID_DEPARTMENT';
export const ERR_FETCH_FAILED = 'E_FETCH_FAILED';
export const ERR_BAD_RESPONSE = 'E_BAD_RESPONSE';

// ---------------------------------------------------------------------------
// 校验
// ---------------------------------------------------------------------------

const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const DEPARTMENT_RE = /^[\u4e00-\u9fa5A-Za-z0-9_-]{1,64}$/;

export interface ValidationResult {
  ok: boolean;
  code?: string;
  message?: string;
}

export function validateQuery(query: PayrollVarianceQuery): ValidationResult {
  if (typeof query.period !== 'string' || !PERIOD_RE.test(query.period)) {
    return { ok: false, code: ERR_INVALID_PERIOD, message: '工资周期格式应为 YYYY-MM' };
  }
  if (query.department !== undefined && query.department !== '') {
    if (typeof query.department !== 'string' || !DEPARTMENT_RE.test(query.department)) {
      return { ok: false, code: ERR_INVALID_DEPARTMENT, message: '部门名称非法' };
    }
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// 数据访问（repo 层，接真 API）
// ---------------------------------------------------------------------------

export const PAYROLL_VARIANCE_ENDPOINT = '/api/tnet/payroll/variance';

export async function fetchPayrollVariance(
  client: HttpClient,
  query: PayrollVarianceQuery,
): Promise<PayrollVarianceResponse> {
  const raw = await client.get<PayrollVarianceResponse>(PAYROLL_VARIANCE_ENDPOINT, {
    period: query.period,
    department: query.department || undefined,
    onlyVariance: query.onlyVariance ? true : undefined,
  });
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.rows)) {
    throw new Error(ERR_BAD_RESPONSE);
  }
  return raw;
}

// ---------------------------------------------------------------------------
// 工具
// ---------------------------------------------------------------------------

export function formatCents(cents: number): string {
  if (!Number.isFinite(cents)) return '0.00';
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.round(cents));
  const yuan = Math.floor(abs / 100);
  const fen = abs % 100;
  return `${sign}${yuan}.${fen.toString().padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface PayrollVariancePageProps {
  client: HttpClient;
  /** 初始周期，默认当前月 */
  initialPeriod?: string;
}

function currentPeriod(): string {
  const now = new Date();
  const m = (now.getMonth() + 1).toString().padStart(2, '0');
  return `${now.getFullYear()}-${m}`;
}

export function PayrollVariancePage(props: PayrollVariancePageProps): JSX.Element {
  const { client } = props;
  const [period, setPeriod] = useState<string>(props.initialPeriod ?? currentPeriod());
  const [department, setDepartment] = useState<string>('');
  const [onlyVariance, setOnlyVariance] = useState<boolean>(true);
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  const load = useCallback(async () => {
    const query: PayrollVarianceQuery = {
      period,
      department: department.trim() || undefined,
      onlyVariance,
    };
    const v = validateQuery(query);
    if (!v.ok) {
      setState({ status: 'error', code: v.code ?? ERR_FETCH_FAILED, message: v.message ?? '参数非法' });
      return;
    }
    setState({ status: 'loading' });
    try {
      const data = await fetchPayrollVariance(client, query);
      setState({ status: 'success', data });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const code = message === ERR_BAD_RESPONSE ? ERR_BAD_RESPONSE : ERR_FETCH_FAILED;
      setState({ status: 'error', code, message });
    }
  }, [client, period, department, onlyVariance]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = useMemo<PayrollVarianceRow[]>(() => {
    if (state.status !== 'success') return [];
    return state.data.rows;
  }, [state]);

  const totalVariance = state.status === 'success' ? state.data.totalVariance : 0;

  return (
    <div className="payroll-variance-page" data-testid="payroll-variance-page">
      <header className="payroll-variance-header">
        <h1>工资草算差异核对</h1>
      </header>

      <section className="payroll-variance-filters" aria-label="筛选条件">
        <label>
          工资周期
          <input
            type="text"
            data-testid="period-input"
            value={period}
            placeholder="YYYY-MM"
            onChange={(e) => setPeriod(e.target.value)}
          />
        </label>
        <label>
          部门
          <input
            type="text"
            data-testid="department-input"
            value={department}
            placeholder="全部部门"
            onChange={(e) => setDepartment(e.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            data-testid="only-variance-checkbox"
            checked={onlyVariance}
            onChange={(e) => setOnlyVariance(e.target.checked)}
          />
          仅显示有差异
        </label>
        <button type="button" data-testid="refresh-button" onClick={() => void load()}>
          刷新
        </button>
      </section>

      {state.status === 'loading' && (
        <div className="payroll-variance-loading" data-testid="loading">
          加载中…
        </div>
      )}

      {state.status === 'error' && (
        <div className="payroll-variance-error" data-testid="error" role="alert">
          [{state.code}] {state.message}
        </div>
      )}

      {state.status === 'success' && (
        <>
          <div className="payroll-variance-summary" data-testid="summary">
            周期 {state.data.period} · 共 {rows.length} 条 · 差异合计 {formatCents(totalVariance)} 元
          </div>
          <table className="payroll-variance-table" data-testid="variance-table">
            <thead>
              <tr>
                <th>工号</th>
                <th>姓名</th>
                <th>部门</th>
                <th>草算金额</th>
                <th>调整后金额</th>
                <th>差异</th>
                <th>原因</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} data-testid="empty-row">
                    无差异记录
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.employeeId} data-testid={`row-${row.employeeId}`}>
                    <td>{row.employeeId}</td>
                    <td>{row.employeeName}</td>
                    <td>{row.department}</td>
                    <td>{formatCents(row.draftAmount)}</td>
                    <td>{formatCents(row.adjustedAmount)}</td>
                    <td className={row.varianceAmount === 0 ? '' : 'variance-nonzero'}>
                      {formatCents(row.varianceAmount)}
                    </td>
                    <td>{row.reason}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

export default PayrollVariancePage;
