import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-openingBalance
 * 客户期初应付 页面（模块 TNET / 域 page）
 *
 * 通过 T-D2-api-client 的类型化 HTTP 客户端访问真实 API：
 *   GET  /api/tnet/opening-balance?customerId=&page=&pageSize=
 *   POST /api/tnet/opening-balance
 *
 * 页面不 mock 数据，所有数据均来自真实后端。
 */

export interface OpeningBalanceRow {
  id: string;
  customerId: string;
  customerName: string;
  currency: string;
  openingAmount: number;
  balanceDate: string;
  remark?: string;
}

export interface OpeningBalanceQuery {
  customerId?: string;
  page: number;
  pageSize: number;
}

export interface OpeningBalanceListResult {
  items: OpeningBalanceRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateOpeningBalanceInput {
  customerId: string;
  customerName: string;
  currency: string;
  openingAmount: number;
  balanceDate: string;
  remark?: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export const OPENING_BALANCE_API = '/api/tnet/opening-balance';

/** 错误码定义（输入校验与后端错误码统一）。 */
export const ErrorCodes = {
  INVALID_CUSTOMER_ID: 'E_INVALID_CUSTOMER_ID',
  INVALID_CUSTOMER_NAME: 'E_INVALID_CUSTOMER_NAME',
  INVALID_CURRENCY: 'E_INVALID_CURRENCY',
  INVALID_AMOUNT: 'E_INVALID_AMOUNT',
  INVALID_DATE: 'E_INVALID_DATE',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

export class OpeningBalanceError extends Error {
  public readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'OpeningBalanceError';
    this.code = code;
  }
}

const CURRENCY_RE = /^[A-Z]{3}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 输入校验：返回规范化后的输入，非法则抛 OpeningBalanceError。 */
export function validateCreateInput(raw: unknown): CreateOpeningBalanceInput {
  if (typeof raw !== 'object' || raw === null) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_CUSTOMER_ID, '请求体必须为对象');
  }
  const input = raw as Record<string, unknown>;

  const customerId = typeof input.customerId === 'string' ? input.customerId.trim() : '';
  if (customerId.length === 0) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_CUSTOMER_ID, '客户编号不能为空');
  }

  const customerName = typeof input.customerName === 'string' ? input.customerName.trim() : '';
  if (customerName.length === 0) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_CUSTOMER_NAME, '客户名称不能为空');
  }

  const currency = typeof input.currency === 'string' ? input.currency.trim().toUpperCase() : '';
  if (!CURRENCY_RE.test(currency)) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_CURRENCY, '币种必须为 3 位大写字母');
  }

  const openingAmount = typeof input.openingAmount === 'number' ? input.openingAmount : Number.NaN;
  if (!Number.isFinite(openingAmount)) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_AMOUNT, '期初金额必须为有效数字');
  }

  const balanceDate = typeof input.balanceDate === 'string' ? input.balanceDate.trim() : '';
  if (!DATE_RE.test(balanceDate) || Number.isNaN(Date.parse(balanceDate))) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_DATE, '期初日期格式必须为 YYYY-MM-DD');
  }

  const remark = typeof input.remark === 'string' ? input.remark.trim() : undefined;

  return { customerId, customerName, currency, openingAmount, balanceDate, remark };
}

/** 幂等键：同一客户 + 币种 + 日期 视为同一笔期初应付。 */
export function buildIdempotencyKey(input: CreateOpeningBalanceInput): string {
  return `${input.customerId}|${input.currency}|${input.balanceDate}`;
}

/** 提交去重器：防止重复提交（幂等）。 */
export class SubmitGuard {
  private readonly inflight = new Set<string>();
  private readonly done = new Set<string>();

  public begin(key: string): void {
    if (this.inflight.has(key) || this.done.has(key)) {
      throw new OpeningBalanceError(ErrorCodes.DUPLICATE_SUBMIT, '该期初应付已提交，请勿重复提交');
    }
    this.inflight.add(key);
  }

  public succeed(key: string): void {
    this.inflight.delete(key);
    this.done.add(key);
  }

  public fail(key: string): void {
    this.inflight.delete(key);
  }

  public has(key: string): boolean {
    return this.inflight.has(key) || this.done.has(key);
  }
}

/** 服务层：列表查询。 */
export async function fetchOpeningBalances(
  client: TypedHttpClient,
  query: OpeningBalanceQuery,
): Promise<OpeningBalanceListResult> {
  if (!Number.isInteger(query.page) || query.page < 1) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_AMOUNT, 'page 必须为正整数');
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    throw new OpeningBalanceError(ErrorCodes.INVALID_AMOUNT, 'pageSize 必须在 1..200 之间');
  }
  try {
    return await client.get<OpeningBalanceListResult>(OPENING_BALANCE_API, {
      customerId: query.customerId,
      page: query.page,
      pageSize: query.pageSize,
    });
  } catch (err) {
    throw toOpeningBalanceError(err);
  }
}

/** 服务层：创建期初应付（含校验 + 幂等）。 */
export async function createOpeningBalance(
  client: TypedHttpClient,
  raw: unknown,
  guard: SubmitGuard,
): Promise<OpeningBalanceRow> {
  const input = validateCreateInput(raw);
  const key = buildIdempotencyKey(input);
  guard.begin(key);
  try {
    const row = await client.post<OpeningBalanceRow>(OPENING_BALANCE_API, input);
    guard.succeed(key);
    return row;
  } catch (err) {
    guard.fail(key);
    throw toOpeningBalanceError(err);
  }
}

function toOpeningBalanceError(err: unknown): OpeningBalanceError {
  if (err instanceof OpeningBalanceError) {
    return err;
  }
  if (typeof err === 'object' && err !== null) {
    const shape = err as Partial<ApiErrorShape>;
    if (typeof shape.code === 'string' && typeof shape.message === 'string') {
      return new OpeningBalanceError(shape.code as ErrorCode, shape.message);
    }
  }
  const message = err instanceof Error ? err.message : '网络请求失败';
  return new OpeningBalanceError(ErrorCodes.NETWORK, message);
}

export interface OpeningBalancePageProps {
  client: TypedHttpClient;
}

const PAGE_SIZE = 20;

/** 页面组件：客户期初应付。 */
export function OpeningBalancePage({ client }: OpeningBalancePageProps): React.ReactElement {
  const [rows, setRows] = useState<OpeningBalanceRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [customerFilter, setCustomerFilter] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [form, setForm] = useState<CreateOpeningBalanceInput>({
    customerId: '',
    customerName: '',
    currency: 'CNY',
    openingAmount: 0,
    balanceDate: new Date().toISOString().slice(0, 10),
    remark: '',
  });
  const guard = useMemo(() => new SubmitGuard(), []);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchOpeningBalances(client, {
        customerId: customerFilter.trim() === '' ? undefined : customerFilter.trim(),
        page,
        pageSize: PAGE_SIZE,
      });
      setRows(result.items);
      setTotal(result.total);
    } catch (err) {
      const e = toOpeningBalanceError(err);
      setError(`${e.code}: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }, [client, customerFilter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setError('');
      try {
        await createOpeningBalance(client, form, guard);
        setForm((prev) => ({ ...prev, customerId: '', customerName: '', openingAmount: 0, remark: '' }));
        await load();
      } catch (err) {
        const e = toOpeningBalanceError(err);
        setError(`${e.code}: ${e.message}`);
      }
    },
    [client, form, guard, load],
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="tnet-opening-balance" data-testid="opening-balance-page">
      <header className="tnet-opening-balance__header">
        <h1>客户期初应付</h1>
        <span className="tnet-opening-balance__total" data-testid="opening-balance-total">
          共 {total} 条
        </span>
      </header>

      <section className="tnet-opening-balance__toolbar">
        <label>
          客户编号
          <input
            type="text"
            value={customerFilter}
            data-testid="opening-balance-filter"
            onChange={(e) => {
              setCustomerFilter(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
      </section>

      {error !== '' && (
        <div className="tnet-opening-balance__error" role="alert" data-testid="opening-balance-error">
          {error}
        </div>
      )}

      <table className="tnet-opening-balance__table">
        <thead>
          <tr>
            <th>客户编号</th>
            <th>客户名称</th>
            <th>币种</th>
            <th>期初应付</th>
            <th>期初日期</th>
            <th>备注</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={6} data-testid="opening-balance-empty">
                暂无数据
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id} data-testid={`opening-balance-row-${row.id}`}>
                <td>{row.customerId}</td>
                <td>{row.customerName}</td>
                <td>{row.currency}</td>
                <td>{row.openingAmount.toFixed(2)}</td>
                <td>{row.balanceDate}</td>
                <td>{row.remark ?? ''}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <nav className="tnet-opening-balance__pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </nav>

      <form className="tnet-opening-balance__form" onSubmit={(e) => void onSubmit(e)}>
        <h2>新增期初应付</h2>
        <label>
          客户编号
          <input
            type="text"
            value={form.customerId}
            data-testid="opening-balance-form-customer-id"
            onChange={(e) => setForm((prev) => ({ ...prev, customerId: e.target.value }))}
          />
        </label>
        <label>
          客户名称
          <input
            type="text"
            value={form.customerName}
            data-testid="opening-balance-form-customer-name"
            onChange={(e) => setForm((prev) => ({ ...prev, customerName: e.target.value }))}
          />
        </label>
        <label>
          币种
          <input
            type="text"
            value={form.currency}
            data-testid="opening-balance-form-currency"
            onChange={(e) => setForm((prev) => ({ ...prev, currency: e.target.value }))}
          />
        </label>
        <label>
          期初应付
          <input
            type="number"
            step="0.01"
            value={form.openingAmount}
            data-testid="opening-balance-form-amount"
            onChange={(e) => setForm((prev) => ({ ...prev, openingAmount: Number(e.target.value) }))}
          />
        </label>
        <label>
          期初日期
          <input
            type="date"
            value={form.balanceDate}
            data-testid="opening-balance-form-date"
            onChange={(e) => setForm((prev) => ({ ...prev, balanceDate: e.target.value }))}
          />
        </label>
        <label>
          备注
          <input
            type="text"
            value={form.remark ?? ''}
            data-testid="opening-balance-form-remark"
            onChange={(e) => setForm((prev) => ({ ...prev, remark: e.target.value }))}
          />
        </label>
        <button type="submit" data-testid="opening-balance-form-submit">
          提交
        </button>
      </form>
    </div>
  );
}

export default OpeningBalancePage;
