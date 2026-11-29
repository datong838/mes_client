import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type PaymentKind = 'RECEIPT' | 'PAYMENT' | 'ACCEPTANCE_BILL';

export interface PaymentRow {
  id: string;
  kind: PaymentKind;
  counterparty: string;
  amount: number;
  currency: string;
  status: 'DRAFT' | 'CONFIRMED' | 'SETTLED' | 'VOID';
  occurredAt: string;
  billNo?: string;
  dueDate?: string;
}

export interface PaymentListQuery {
  kind?: PaymentKind;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface PaymentListResult {
  items: PaymentRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PaymentApiClient {
  listPayments(query: PaymentListQuery): Promise<PaymentListResult>;
  createPayment(input: CreatePaymentInput): Promise<PaymentRow>;
}

export interface CreatePaymentInput {
  kind: PaymentKind;
  counterparty: string;
  amount: number;
  currency: string;
  occurredAt: string;
  billNo?: string;
  dueDate?: string;
}

export type ApiErrorCode =
  | 'INVALID_ARGUMENT'
  | 'DUPLICATE_SUBMISSION'
  | 'NETWORK_ERROR'
  | 'INTERNAL_ERROR';

export class PaymentApiError extends Error {
  readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'PaymentApiError';
    this.code = code;
  }
}

const DEFAULT_PAGE_SIZE = 20;
const KINDS: readonly PaymentKind[] = ['RECEIPT', 'PAYMENT', 'ACCEPTANCE_BILL'];
const KIND_LABEL: Record<PaymentKind, string> = {
  RECEIPT: '实际收款',
  PAYMENT: '实际付款',
  ACCEPTANCE_BILL: '承兑票据',
};
const STATUS_LABEL: Record<PaymentRow['status'], string> = {
  DRAFT: '草稿',
  CONFIRMED: '已确认',
  SETTLED: '已结算',
  VOID: '已作废',
};

export function validateCreatePaymentInput(input: CreatePaymentInput): string | null {
  if (!KINDS.includes(input.kind)) return 'INVALID_ARGUMENT: kind 非法';
  if (!input.counterparty || input.counterparty.trim().length === 0) {
    return 'INVALID_ARGUMENT: counterparty 不能为空';
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return 'INVALID_ARGUMENT: amount 必须为正数';
  }
  if (!/^[A-Z]{3}$/.test(input.currency)) {
    return 'INVALID_ARGUMENT: currency 必须为三位大写字母代码';
  }
  if (!input.occurredAt || Number.isNaN(Date.parse(input.occurredAt))) {
    return 'INVALID_ARGUMENT: occurredAt 非法日期';
  }
  if (input.kind === 'ACCEPTANCE_BILL') {
    if (!input.billNo || input.billNo.trim().length === 0) {
      return 'INVALID_ARGUMENT: 承兑票据必须提供 billNo';
    }
    if (!input.dueDate || Number.isNaN(Date.parse(input.dueDate))) {
      return 'INVALID_ARGUMENT: 承兑票据必须提供合法 dueDate';
    }
  }
  return null;
}

export function buildIdempotencyKey(input: CreatePaymentInput): string {
  return [
    input.kind,
    input.counterparty.trim(),
    input.amount.toFixed(2),
    input.currency,
    input.occurredAt,
    input.billNo ?? '',
  ].join('|');
}

export interface PaymentsPageProps {
  api: PaymentApiClient;
}

export function PaymentsPage({ api }: PaymentsPageProps): JSX.Element {
  const [kind, setKind] = useState<PaymentKind | 'ALL'>('ALL');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, true>>({});
  const [form, setForm] = useState<CreatePaymentInput>({
    kind: 'RECEIPT',
    counterparty: '',
    amount: 0,
    currency: 'CNY',
    occurredAt: new Date().toISOString().slice(0, 10),
  });

  const query = useMemo<PaymentListQuery>(() => {
    const q: PaymentListQuery = { page, pageSize: DEFAULT_PAGE_SIZE };
    if (kind !== 'ALL') q.kind = kind;
    if (keyword.trim().length > 0) q.keyword = keyword.trim();
    return q;
  }, [kind, keyword, page]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.listPayments(query);
      setRows(result.items);
      setTotal(result.total);
    } catch (e) {
      const err = e as Error;
      setError(err.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }, [api, query]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const invalid = validateCreatePaymentInput(form);
      if (invalid) {
        setError(invalid);
        return;
      }
      const key = buildIdempotencyKey(form);
      if (submittedKeys[key]) {
        setError('DUPLICATE_SUBMISSION: 该笔收付已提交，请勿重复提交');
        return;
      }
      setSubmitting(true);
      setError(null);
      try {
        await api.createPayment(form);
        setSubmittedKeys((prev) => ({ ...prev, [key]: true }));
        setForm((prev) => ({ ...prev, counterparty: '', amount: 0, billNo: undefined, dueDate: undefined }));
        await reload();
      } catch (e) {
        const err = e as Error;
        setError(err.message || '提交失败');
      } finally {
        setSubmitting(false);
      }
    },
    [api, form, reload, submittedKeys],
  );

  const totalPages = Math.max(1, Math.ceil(total / DEFAULT_PAGE_SIZE));

  return (
    <div className="page-payments" data-testid="page-payments">
      <header className="page-payments__header">
        <h1>实际收付与承兑票据</h1>
        <p className="page-payments__subtitle">TNET / page / payments</p>
      </header>

      <section className="page-payments__filters">
        <label>
          类型
          <select
            data-testid="filter-kind"
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as PaymentKind | 'ALL');
              setPage(1);
            }}
          >
            <option value="ALL">全部</option>
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        <label>
          关键字
          <input
            data-testid="filter-keyword"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            placeholder="往来单位 / 票据号"
          />
        </label>
        <button type="button" onClick={() => void reload()} disabled={loading}>
          刷新
        </button>
      </section>

      {error ? (
        <div className="page-payments__error" role="alert" data-testid="page-error">
          {error}
        </div>
      ) : null}

      <section className="page-payments__table">
        <table>
          <thead>
            <tr>
              <th>类型</th>
              <th>往来单位</th>
              <th>金额</th>
              <th>币种</th>
              <th>状态</th>
              <th>发生日期</th>
              <th>票据号</th>
              <th>到期日</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && !loading ? (
              <tr>
                <td colSpan={8} data-testid="empty-row">
                  暂无数据
                </td>
              </tr>
            ) : null}
            {rows.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>{KIND_LABEL[row.kind]}</td>
                <td>{row.counterparty}</td>
                <td>{row.amount.toFixed(2)}</td>
                <td>{row.currency}</td>
                <td>{STATUS_LABEL[row.status]}</td>
                <td>{row.occurredAt}</td>
                <td>{row.billNo ?? '-'}</td>
                <td>{row.dueDate ?? '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="page-payments__pager">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            上一页
          </button>
          <span data-testid="pager-info">
            {page} / {totalPages}（共 {total} 条）
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            下一页
          </button>
        </div>
      </section>

      <section className="page-payments__form">
        <h2>新增收付 / 票据</h2>
        <form onSubmit={(e) => void onSubmit(e)} data-testid="create-form">
          <label>
            类型
            <select
              data-testid="form-kind"
              value={form.kind}
              onChange={(e) => setForm((prev) => ({ ...prev, kind: e.target.value as PaymentKind }))}
            >
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          <label>
            往来单位
            <input
              data-testid="form-counterparty"
              value={form.counterparty}
              onChange={(e) => setForm((prev) => ({ ...prev, counterparty: e.target.value }))}
            />
          </label>
          <label>
            金额
            <input
              data-testid="form-amount"
              type="number"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm((prev) => ({ ...prev, amount: Number(e.target.value) }))}
            />
          </label>
          <label>
            币种
            <input
              data-testid="form-currency"
              value={form.currency}
              onChange={(e) => setForm((prev) => ({ ...prev, currency: e.target.value.toUpperCase() }))}
            />
          </label>
          <label>
            发生日期
            <input
              data-testid="form-occurred-at"
              type="date"
              value={form.occurredAt}
              onChange={(e) => setForm((prev) => ({ ...prev, occurredAt: e.target.value }))}
            />
          </label>
          {form.kind === 'ACCEPTANCE_BILL' ? (
            <>
              <label>
                票据号
                <input
                  data-testid="form-bill-no"
                  value={form.billNo ?? ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, billNo: e.target.value }))}
                />
              </label>
              <label>
                到期日
                <input
                  data-testid="form-due-date"
                  type="date"
                  value={form.dueDate ?? ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, dueDate: e.target.value }))}
                />
              </label>
            </>
          ) : null}
          <button type="submit" disabled={submitting} data-testid="form-submit">
            {submitting ? '提交中…' : '提交'}
          </button>
        </form>
      </section>
    </div>
  );
}

export default PaymentsPage;
