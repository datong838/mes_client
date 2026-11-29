import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-payrollSources
 * 页面：工资草算来源（TNET / page 域）
 * 数据来源：真实 HTTP API（不 mock），通过注入的 ApiClient 访问。
 */

export interface PayrollSourceRow {
  id: string;
  employeeId: string;
  employeeName: string;
  period: string;
  sourceType: 'attendance' | 'adjustment' | 'allowance' | 'deduction';
  amount: number;
  currency: string;
  status: 'draft' | 'confirmed' | 'void';
  updatedAt: string;
}

export interface PayrollSourcesQuery {
  period: string;
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface PayrollSourcesPage {
  items: PayrollSourceRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; data: PayrollSourcesPage };

export const PAYROLL_SOURCES_ENDPOINT = '/tnet/payroll/sources';

export function validateQuery(input: PayrollSourcesQuery): { ok: true } | { ok: false; code: string; message: string } {
  if (!input.period || !/^\d{4}-(0[1-9]|1[0-2])$/.test(input.period)) {
    return { ok: false, code: 'E_PERIOD_INVALID', message: 'period 必须为 YYYY-MM 格式' };
  }
  if (!Number.isInteger(input.page) || input.page < 1) {
    return { ok: false, code: 'E_PAGE_INVALID', message: 'page 必须为 >=1 的整数' };
  }
  if (!Number.isInteger(input.pageSize) || input.pageSize < 1 || input.pageSize > 200) {
    return { ok: false, code: 'E_PAGE_SIZE_INVALID', message: 'pageSize 必须为 1..200 的整数' };
  }
  if (input.keyword !== undefined && input.keyword.length > 64) {
    return { ok: false, code: 'E_KEYWORD_TOO_LONG', message: 'keyword 长度不得超过 64' };
  }
  return { ok: true };
}

export async function fetchPayrollSources(client: ApiClient, query: PayrollSourcesQuery): Promise<PayrollSourcesPage> {
  const check = validateQuery(query);
  if (!check.ok) {
    throw new PayrollSourcesError(check.code, check.message);
  }
  const raw = await client.get<PayrollSourcesPage>(PAYROLL_SOURCES_ENDPOINT, {
    period: query.period,
    keyword: query.keyword,
    page: query.page,
    pageSize: query.pageSize,
  });
  if (!raw || !Array.isArray(raw.items)) {
    throw new PayrollSourcesError('E_BAD_RESPONSE', '服务端返回结构非法');
  }
  return raw;
}

export class PayrollSourcesError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'PayrollSourcesError';
    this.code = code;
  }
}

export interface PayrollSourcesPageProps {
  client: ApiClient;
  initialPeriod?: string;
  initialPageSize?: number;
}

export function PayrollSourcesPage(props: PayrollSourcesPageProps): JSX.Element {
  const initialPeriod = props.initialPeriod ?? currentPeriod();
  const initialPageSize = props.initialPageSize ?? 20;

  const [period, setPeriod] = useState<string>(initialPeriod);
  const [keyword, setKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(initialPageSize);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });

  const load = useCallback(async () => {
    const query: PayrollSourcesQuery = { period, keyword: keyword.trim() || undefined, page, pageSize };
    const check = validateQuery(query);
    if (!check.ok) {
      setState({ kind: 'error', code: check.code, message: check.message });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const data = await fetchPayrollSources(props.client, query);
      setState({ kind: 'ready', data });
    } catch (err) {
      if (err instanceof PayrollSourcesError) {
        setState({ kind: 'error', code: err.code, message: err.message });
      } else {
        const message = err instanceof Error ? err.message : '未知错误';
        setState({ kind: 'error', code: 'E_NETWORK', message });
      }
    }
  }, [props.client, period, keyword, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (state.kind !== 'ready') return 1;
    return Math.max(1, Math.ceil(state.data.total / state.data.pageSize));
  }, [state]);

  return (
    <div className="payroll-sources-page" data-testid="payroll-sources-page">
      <header className="payroll-sources-page__header">
        <h1>工资草算来源</h1>
        <p className="payroll-sources-page__subtitle">按期间汇总考勤、调整、津贴与扣款来源明细</p>
      </header>

      <form
        className="payroll-sources-page__filters"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          void load();
        }}
      >
        <label>
          期间
          <input
            type="month"
            value={period}
            data-testid="filter-period"
            onChange={(e) => setPeriod(e.target.value)}
          />
        </label>
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="工号 / 姓名"
            data-testid="filter-keyword"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <button type="submit" data-testid="filter-submit">查询</button>
      </form>

      {state.kind === 'loading' && <div data-testid="state-loading">加载中…</div>}
      {state.kind === 'error' && (
        <div className="payroll-sources-page__error" data-testid="state-error">
          <span>[{state.code}]</span> {state.message}
          <button type="button" onClick={() => void load()}>重试</button>
        </div>
      )}
      {state.kind === 'ready' && (
        <>
          <table className="payroll-sources-page__table" data-testid="sources-table">
            <thead>
              <tr>
                <th>工号</th>
                <th>姓名</th>
                <th>期间</th>
                <th>来源类型</th>
                <th>金额</th>
                <th>状态</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {state.data.items.length === 0 && (
                <tr>
                  <td colSpan={7} data-testid="empty-row">暂无数据</td>
                </tr>
              )}
              {state.data.items.map((row) => (
                <tr key={row.id} data-testid={`row-${row.id}`}>
                  <td>{row.employeeId}</td>
                  <td>{row.employeeName}</td>
                  <td>{row.period}</td>
                  <td>{sourceTypeLabel(row.sourceType)}</td>
                  <td>{formatAmount(row.amount, row.currency)}</td>
                  <td>{statusLabel(row.status)}</td>
                  <td>{row.updatedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <nav className="payroll-sources-page__pager" data-testid="pager">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              上一页
            </button>
            <span data-testid="pager-info">
              第 {state.data.page} / {totalPages} 页，共 {state.data.total} 条
            </span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              下一页
            </button>
          </nav>
        </>
      )}
    </div>
  );
}

export function sourceTypeLabel(t: PayrollSourceRow['sourceType']): string {
  switch (t) {
    case 'attendance':
      return '考勤';
    case 'adjustment':
      return '调整';
    case 'allowance':
      return '津贴';
    case 'deduction':
      return '扣款';
    default:
      return String(t);
  }
}

export function statusLabel(s: PayrollSourceRow['status']): string {
  switch (s) {
    case 'draft':
      return '草稿';
    case 'confirmed':
      return '已确认';
    case 'void':
      return '作废';
    default:
      return String(s);
  }
}

export function formatAmount(amount: number, currency: string): string {
  const fixed = Number.isFinite(amount) ? amount.toFixed(2) : '0.00';
  return `${currency} ${fixed}`;
}

export function currentPeriod(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export default PayrollSourcesPage;
