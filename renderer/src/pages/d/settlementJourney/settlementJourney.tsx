import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-settlementJourney
 * 页面：销售结算与收款跟进（模块 TNET，域 page）
 * 接真 API：通过 T-D2-api-client 的类型化 HTTP 客户端访问后端结算接口。
 */

export interface SettlementRow {
  id: string;
  contractNo: string;
  customerName: string;
  settlementAmount: number;
  receivedAmount: number;
  currency: string;
  status: 'PENDING' | 'PARTIAL' | 'SETTLED' | 'OVERDUE';
  dueDate: string;
  acceptanceProvenanceId?: string;
}

export interface SettlementListResponse {
  items: SettlementRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SettlementQuery {
  keyword?: string;
  status?: SettlementRow['status'] | 'ALL';
  page: number;
  pageSize: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class SettlementApiError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'SettlementApiError';
    this.code = code;
  }
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface SettlementJourneyApi {
  listSettlements(query: SettlementQuery): Promise<SettlementListResponse>;
  followUpReceipt(id: string, payload: { amount: number; note?: string }): Promise<SettlementRow>;
}

export function createSettlementJourneyApi(http: HttpClient): SettlementJourneyApi {
  return {
    async listSettlements(query: SettlementQuery): Promise<SettlementListResponse> {
      const res = await http.get<SettlementListResponse>('/tnet/settlement/journey', {
        keyword: query.keyword,
        status: query.status && query.status !== 'ALL' ? query.status : undefined,
        page: query.page,
        pageSize: query.pageSize,
      });
      if (!res || !Array.isArray(res.items)) {
        throw new SettlementApiError('BAD_RESPONSE', '结算列表响应格式非法');
      }
      return res;
    },
    async followUpReceipt(id: string, payload: { amount: number; note?: string }): Promise<SettlementRow> {
      if (!id) {
        throw new SettlementApiError('INVALID_ID', '结算单 ID 不能为空');
      }
      if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
        throw new SettlementApiError('INVALID_AMOUNT', '收款金额必须为正数');
      }
      const res = await http.post<SettlementRow>(`/tnet/settlement/journey/${encodeURIComponent(id)}/receipts`, payload);
      if (!res || typeof res.id !== 'string') {
        throw new SettlementApiError('BAD_RESPONSE', '收款跟进响应格式非法');
      }
      return res;
    },
  };
}

/** 入参校验：查询参数 */
export function validateQuery(input: Partial<SettlementQuery>): { ok: true; value: SettlementQuery } | { ok: false; error: ApiErrorShape } {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    return { ok: false, error: { code: 'INVALID_PAGE', message: 'page 必须为 >=1 的整数' } };
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    return { ok: false, error: { code: 'INVALID_PAGE_SIZE', message: 'pageSize 必须为 1..200 的整数' } };
  }
  const status = input.status ?? 'ALL';
  const allowed: Array<SettlementRow['status'] | 'ALL'> = ['ALL', 'PENDING', 'PARTIAL', 'SETTLED', 'OVERDUE'];
  if (!allowed.includes(status)) {
    return { ok: false, error: { code: 'INVALID_STATUS', message: 'status 取值非法' } };
  }
  const keyword = input.keyword?.trim();
  return { ok: true, value: { keyword: keyword || undefined, status, page, pageSize } };
}

/** 入参校验：收款跟进 */
export function validateFollowUp(input: { id: string; amount: number; note?: string }): { ok: true; value: { id: string; amount: number; note?: string } } | { ok: false; error: ApiErrorShape } {
  if (!input.id || typeof input.id !== 'string') {
    return { ok: false, error: { code: 'INVALID_ID', message: '结算单 ID 不能为空' } };
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return { ok: false, error: { code: 'INVALID_AMOUNT', message: '收款金额必须为正数' } };
  }
  if (input.note !== undefined && typeof input.note !== 'string') {
    return { ok: false, error: { code: 'INVALID_NOTE', message: '备注必须为字符串' } };
  }
  return { ok: true, value: { id: input.id, amount: input.amount, note: input.note } };
}

/** 幂等键：同一结算单 + 金额 + 备注视为重复提交 */
export function buildIdempotencyKey(id: string, amount: number, note?: string): string {
  return `${id}::${amount.toFixed(2)}::${(note ?? '').trim()}`;
}

export function formatMoney(amount: number, currency: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency} ${safe.toFixed(2)}`;
}

export function remainingAmount(row: SettlementRow): number {
  return Math.max(0, row.settlementAmount - row.receivedAmount);
}

export interface SettlementJourneyProps {
  api: SettlementJourneyApi;
  initialQuery?: Partial<SettlementQuery>;
}

export function SettlementJourney({ api, initialQuery }: SettlementJourneyProps): JSX.Element {
  const [query, setQuery] = useState<SettlementQuery>(() => {
    const v = validateQuery(initialQuery ?? {});
    return v.ok ? v.value : { page: 1, pageSize: 20, status: 'ALL' };
  });
  const [rows, setRows] = useState<SettlementRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, true>>({});
  const [amountInput, setAmountInput] = useState<string>('');
  const [noteInput, setNoteInput] = useState<string>('');
  const [activeId, setActiveId] = useState<string | null>(null);

  const load = useCallback(async (q: SettlementQuery) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listSettlements(q);
      setRows(res.items);
      setTotal(res.total);
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError({ code: err.code ?? 'UNKNOWN', message: err.message ?? '加载结算列表失败' });
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load(query);
  }, [load, query]);

  const onSearch = useCallback((keyword: string) => {
    const v = validateQuery({ ...query, keyword, page: 1 });
    if (!v.ok) {
      setError(v.error);
      return;
    }
    setQuery(v.value);
  }, [query]);

  const onFollowUp = useCallback(async (id: string) => {
    const amount = Number(amountInput);
    const v = validateFollowUp({ id, amount, note: noteInput || undefined });
    if (!v.ok) {
      setError(v.error);
      return;
    }
    const key = buildIdempotencyKey(v.value.id, v.value.amount, v.value.note);
    if (submittedKeys[key]) {
      setError({ code: 'DUPLICATE_SUBMIT', message: '该收款记录已提交，请勿重复操作' });
      return;
    }
    setSubmittedKeys((prev) => ({ ...prev, [key]: true }));
    setActiveId(id);
    setError(null);
    try {
      const updated = await api.followUpReceipt(v.value.id, { amount: v.value.amount, note: v.value.note });
      setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setAmountInput('');
      setNoteInput('');
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError({ code: err.code ?? 'UNKNOWN', message: err.message ?? '收款跟进失败' });
      setSubmittedKeys((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    } finally {
      setActiveId(null);
    }
  }, [amountInput, noteInput, submittedKeys, api]);

  const summary = useMemo(() => {
    const totalAmount = rows.reduce((s, r) => s + r.settlementAmount, 0);
    const received = rows.reduce((s, r) => s + r.receivedAmount, 0);
    return { totalAmount, received, remaining: Math.max(0, totalAmount - received) };
  }, [rows]);

  return (
    <div className="settlement-journey" data-testid="settlement-journey">
      <header className="settlement-journey__header">
        <h1>销售结算与收款跟进</h1>
        <div className="settlement-journey__summary" data-testid="summary">
          <span>应收合计：{formatMoney(summary.totalAmount, 'CNY')}</span>
          <span>已收合计：{formatMoney(summary.received, 'CNY')}</span>
          <span>待收合计：{formatMoney(summary.remaining, 'CNY')}</span>
        </div>
      </header>

      <section className="settlement-journey__toolbar">
        <input
          aria-label="搜索合同或客户"
          placeholder="搜索合同号 / 客户"
          defaultValue={query.keyword ?? ''}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              onSearch((e.target as HTMLInputElement).value);
            }
          }}
        />
        <select
          aria-label="结算状态"
          value={query.status ?? 'ALL'}
          onChange={(e) => {
            const v = validateQuery({ ...query, status: e.target.value as SettlementQuery['status'], page: 1 });
            if (v.ok) setQuery(v.value);
            else setError(v.error);
          }}
        >
          <option value="ALL">全部</option>
          <option value="PENDING">待结算</option>
          <option value="PARTIAL">部分收款</option>
          <option value="SETTLED">已结清</option>
          <option value="OVERDUE">逾期</option>
        </select>
        <button type="button" onClick={() => void load(query)} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="settlement-journey__error" role="alert" data-testid="error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <table className="settlement-journey__table">
        <thead>
          <tr>
            <th>合同号</th>
            <th>客户</th>
            <th>结算金额</th>
            <th>已收</th>
            <th>待收</th>
            <th>状态</th>
            <th>到期日</th>
            <th>收款跟进</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} data-testid={`row-${row.id}`}>
              <td>{row.contractNo}</td>
              <td>{row.customerName}</td>
              <td>{formatMoney(row.settlementAmount, row.currency)}</td>
              <td>{formatMoney(row.receivedAmount, row.currency)}</td>
              <td>{formatMoney(remainingAmount(row), row.currency)}</td>
              <td>{row.status}</td>
              <td>{row.dueDate}</td>
              <td>
                <input
                  aria-label={`收款金额-${row.id}`}
                  placeholder="金额"
                  value={activeId === row.id ? amountInput : amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                />
                <input
                  aria-label={`备注-${row.id}`}
                  placeholder="备注"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                />
                <button
                  type="button"
                  disabled={activeId === row.id}
                  onClick={() => void onFollowUp(row.id)}
                >
                  {activeId === row.id ? '提交中…' : '登记收款'}
                </button>
              </td>
            </tr>
          ))}
          {rows.length === 0 && !loading ? (
            <tr>
              <td colSpan={8}>暂无结算数据</td>
            </tr>
          ) : null}
        </tbody>
      </table>

      <footer className="settlement-journey__pager">
        <span>共 {total} 条</span>
        <button
          type="button"
          disabled={query.page <= 1 || loading}
          onClick={() => setQuery({ ...query, page: query.page - 1 })}
        >
          上一页
        </button>
        <span>第 {query.page} 页</span>
        <button
          type="button"
          disabled={query.page * query.pageSize >= total || loading}
          onClick={() => setQuery({ ...query, page: query.page + 1 })}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default SettlementJourney;
