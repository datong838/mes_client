import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface FinanceFlow {
  id: string;
  occurredAt: string;
  account: string;
  direction: 'in' | 'out';
  amount: number;
  currency: string;
  counterparty: string;
  memo?: string;
}

export interface FinanceDebt {
  id: string;
  creditor: string;
  principal: number;
  paid: number;
  currency: string;
  dueDate: string;
  status: 'open' | 'settled' | 'overdue';
}

export interface FinanceReconcileItem {
  debtId: string;
  creditor: string;
  debtAmount: number;
  flowAmount: number;
  diff: number;
  matched: boolean;
}

export interface FinancePageData {
  flows: FinanceFlow[];
  debts: FinanceDebt[];
  reconcile: FinanceReconcileItem[];
  summary: {
    totalIn: number;
    totalOut: number;
    netBalance: number;
    openDebt: number;
  };
}

export interface FinanceApiClient {
  get<T>(path: string): Promise<T>;
}

export type FinanceErrorCode =
  | 'INVALID_DATE_RANGE'
  | 'INVALID_DIRECTION'
  | 'INVALID_PAGE'
  | 'NETWORK_ERROR'
  | 'BAD_RESPONSE';

export interface FinanceError {
  code: FinanceErrorCode;
  message: string;
}

export interface FinanceQuery {
  from: string;
  to: string;
  direction: 'all' | 'in' | 'out';
  page: number;
  pageSize: number;
}

export const DEFAULT_QUERY: FinanceQuery = {
  from: '2024-01-01',
  to: '2024-12-31',
  direction: 'all',
  page: 1,
  pageSize: 20,
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateQuery(input: unknown): { ok: true; value: FinanceQuery } | { ok: false; error: FinanceError } {
  if (typeof input !== 'object' || input === null) {
    return { ok: false, error: { code: 'INVALID_DATE_RANGE', message: '查询参数必须是对象' } };
  }
  const q = input as Record<string, unknown>;
  const from = q.from;
  const to = q.to;
  if (typeof from !== 'string' || !DATE_RE.test(from) || typeof to !== 'string' || !DATE_RE.test(to)) {
    return { ok: false, error: { code: 'INVALID_DATE_RANGE', message: '日期格式必须为 YYYY-MM-DD' } };
  }
  if (from > to) {
    return { ok: false, error: { code: 'INVALID_DATE_RANGE', message: '起始日期不能晚于结束日期' } };
  }
  const direction = q.direction;
  if (direction !== 'all' && direction !== 'in' && direction !== 'out') {
    return { ok: false, error: { code: 'INVALID_DIRECTION', message: '方向必须为 all/in/out' } };
  }
  const page = q.page;
  const pageSize = q.pageSize;
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
    return { ok: false, error: { code: 'INVALID_PAGE', message: '页码必须为正整数' } };
  }
  if (typeof pageSize !== 'number' || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    return { ok: false, error: { code: 'INVALID_PAGE', message: '每页条数必须在 1-200 之间' } };
  }
  return { ok: true, value: { from, to, direction, page, pageSize } };
}

export function buildQueryString(query: FinanceQuery): string {
  const params = new URLSearchParams();
  params.set('from', query.from);
  params.set('to', query.to);
  params.set('direction', query.direction);
  params.set('page', String(query.page));
  params.set('pageSize', String(query.pageSize));
  return params.toString();
}

function isFinancePageData(value: unknown): value is FinancePageData {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return Array.isArray(v.flows) && Array.isArray(v.debts) && Array.isArray(v.reconcile) && typeof v.summary === 'object' && v.summary !== null;
}

export async function fetchFinanceData(client: FinanceApiClient, query: FinanceQuery): Promise<FinancePageData> {
  const validated = validateQuery(query);
  if (!validated.ok) {
    throw new Error(`${validated.error.code}: ${validated.error.message}`);
  }
  let raw: unknown;
  try {
    raw = await client.get<unknown>(`/api/tnet/finance?${buildQueryString(validated.value)}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`NETWORK_ERROR: ${message}`);
  }
  if (!isFinancePageData(raw)) {
    throw new Error('BAD_RESPONSE: 资金数据格式不正确');
  }
  return raw;
}

export function formatAmount(amount: number, currency: string): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  return `${sign}${currency} ${abs.toFixed(2)}`;
}

export interface FinancePageProps {
  client: FinanceApiClient;
  initialQuery?: FinanceQuery;
}

export function FinancePage(props: FinancePageProps): JSX.Element {
  const [query, setQuery] = useState<FinanceQuery>(props.initialQuery ?? DEFAULT_QUERY);
  const [data, setData] = useState<FinancePageData | null>(null);
  const [error, setError] = useState<FinanceError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const load = useCallback(async (q: FinanceQuery) => {
    const validated = validateQuery(q);
    if (!validated.ok) {
      setError(validated.error);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await fetchFinanceData(props.client, validated.value);
      setData(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const code: FinanceErrorCode = message.startsWith('NETWORK_ERROR') ? 'NETWORK_ERROR' : 'BAD_RESPONSE';
      setError({ code, message });
    } finally {
      setLoading(false);
    }
  }, [props.client]);

  useEffect(() => {
    void load(query);
  }, [load, query]);

  const summary = data?.summary;
  const reconcileRows = useMemo(() => data?.reconcile ?? [], [data]);

  return (
    <div className="finance-page" data-testid="finance-page">
      <header className="finance-header">
        <h1>资金流水与债务核对</h1>
        <form
          className="finance-filters"
          onSubmit={(e) => {
            e.preventDefault();
            void load(query);
          }}
        >
          <label>
            起始日期
            <input
              type="date"
              value={query.from}
              onChange={(e) => setQuery({ ...query, from: e.target.value, page: 1 })}
            />
          </label>
          <label>
            结束日期
            <input
              type="date"
              value={query.to}
              onChange={(e) => setQuery({ ...query, to: e.target.value, page: 1 })}
            />
          </label>
          <label>
            方向
            <select
              value={query.direction}
              onChange={(e) =>
                setQuery({ ...query, direction: e.target.value as FinanceQuery['direction'], page: 1 })
              }
            >
              <option value="all">全部</option>
              <option value="in">流入</option>
              <option value="out">流出</option>
            </select>
          </label>
          <button type="submit" disabled={loading}>
            {loading ? '加载中…' : '查询'}
          </button>
        </form>
      </header>

      {error ? (
        <div className="finance-error" role="alert" data-testid="finance-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {summary ? (
        <section className="finance-summary" data-testid="finance-summary">
          <div>流入合计：{formatAmount(summary.totalIn, 'CNY')}</div>
          <div>流出合计：{formatAmount(summary.totalOut, 'CNY')}</div>
          <div>净余额：{formatAmount(summary.netBalance, 'CNY')}</div>
          <div>未结债务：{formatAmount(summary.openDebt, 'CNY')}</div>
        </section>
      ) : null}

      <section className="finance-flows">
        <h2>资金流水</h2>
        <table>
          <thead>
            <tr>
              <th>发生时间</th>
              <th>账户</th>
              <th>方向</th>
              <th>金额</th>
              <th>对方</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {(data?.flows ?? []).map((flow) => (
              <tr key={flow.id} data-testid={`flow-${flow.id}`}>
                <td>{flow.occurredAt}</td>
                <td>{flow.account}</td>
                <td>{flow.direction === 'in' ? '流入' : '流出'}</td>
                <td>{formatAmount(flow.amount, flow.currency)}</td>
                <td>{flow.counterparty}</td>
                <td>{flow.memo ?? '-'}</td>
              </tr>
            ))}
            {(data?.flows ?? []).length === 0 ? (
              <tr>
                <td colSpan={6}>暂无流水</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>

      <section className="finance-reconcile">
        <h2>债务核对</h2>
        <table>
          <thead>
            <tr>
              <th>债务编号</th>
              <th>债权人</th>
              <th>债务金额</th>
              <th>流水金额</th>
              <th>差额</th>
              <th>核对结果</th>
            </tr>
          </thead>
          <tbody>
            {reconcileRows.map((row) => (
              <tr key={row.debtId} data-testid={`reconcile-${row.debtId}`}>
                <td>{row.debtId}</td>
                <td>{row.creditor}</td>
                <td>{formatAmount(row.debtAmount, 'CNY')}</td>
                <td>{formatAmount(row.flowAmount, 'CNY')}</td>
                <td>{formatAmount(row.diff, 'CNY')}</td>
                <td>{row.matched ? '已核对' : '存在差异'}</td>
              </tr>
            ))}
            {reconcileRows.length === 0 ? (
              <tr>
                <td colSpan={6}>暂无核对数据</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default FinancePage;
