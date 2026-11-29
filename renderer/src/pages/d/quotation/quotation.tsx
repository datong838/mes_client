import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.quotation — 报价单页面（TNET / page 域）
 *
 * 分层：
 *  - repo:   fetchQuotationList / submitQuotation（走 T-D2-api-client 类型化 HTTP 客户端，接真 API）
 *  - service: 校验入参、幂等键生成、错误码映射
 *  - handler: 页面事件编排（加载 / 提交 / 重试）
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export interface QuotationLine {
  sku: string;
  name: string;
  qty: number;
  unitPrice: number;
}

export interface Quotation {
  id: string;
  code: string;
  customer: string;
  currency: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  totalAmount: number;
  lines: QuotationLine[];
  updatedAt: string;
}

export interface QuotationListQuery {
  keyword?: string;
  status?: Quotation['status'] | 'all';
  page?: number;
  pageSize?: number;
}

export interface QuotationListResult {
  items: Quotation[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SubmitQuotationInput {
  customer: string;
  currency: string;
  lines: QuotationLine[];
}

export interface SubmitQuotationResult {
  id: string;
  code: string;
  status: Quotation['status'];
}

/** 统一错误码 */
export type QuotationErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'DUPLICATE_SUBMIT'
  | 'UNKNOWN';

export class QuotationError extends Error {
  readonly code: QuotationErrorCode;
  readonly status?: number;

  constructor(code: QuotationErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'QuotationError';
    this.code = code;
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// T-D2-api-client 适配层
// 上游 T-D2-api-client 提供类型化 HTTP 客户端；此处按约定动态解析，
// 兼容 default / named 导出，避免编译期强耦合。
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, init?: { query?: Record<string, unknown> }): Promise<T>;
  post<T>(path: string, body: unknown, init?: { headers?: Record<string, string> }): Promise<T>;
}

type ApiClientModule = {
  apiClient?: HttpClient;
  httpClient?: HttpClient;
  default?: HttpClient | { apiClient?: HttpClient; httpClient?: HttpClient };
};

let cachedClient: HttpClient | null = null;

export function resolveApiClient(mod: ApiClientModule): HttpClient {
  const candidates: unknown[] = [
    mod.apiClient,
    mod.httpClient,
    mod.default,
    mod.default && typeof mod.default === 'object'
      ? (mod.default as { apiClient?: HttpClient }).apiClient
      : undefined,
    mod.default && typeof mod.default === 'object'
      ? (mod.default as { httpClient?: HttpClient }).httpClient
      : undefined,
  ];
  for (const c of candidates) {
    if (c && typeof (c as HttpClient).get === 'function' && typeof (c as HttpClient).post === 'function') {
      return c as HttpClient;
    }
  }
  throw new QuotationError('UNKNOWN', 'api-client 未提供可用的 HTTP 客户端');
}

async function loadApiClient(): Promise<HttpClient> {
  if (cachedClient) return cachedClient;
  const mod = (await import('../../../../../packages/api-client/src/index.js')) as ApiClientModule;
  cachedClient = resolveApiClient(mod);
  return cachedClient;
}

/** 测试注入用 */
export function __setApiClientForTest(client: HttpClient | null): void {
  cachedClient = client;
}

// ---------------------------------------------------------------------------
// repo
// ---------------------------------------------------------------------------

const BASE = '/api/tnet/quotation';

function mapHttpError(err: unknown): QuotationError {
  if (err instanceof QuotationError) return err;
  const e = err as { status?: number; code?: string; message?: string } | null;
  const status = typeof e?.status === 'number' ? e.status : undefined;
  if (status === 409 || e?.code === 'DUPLICATE_SUBMIT') {
    return new QuotationError('DUPLICATE_SUBMIT', e?.message ?? '重复提交', status);
  }
  if (status !== undefined && status >= 400 && status < 500) {
    return new QuotationError('INVALID_ARGUMENT', e?.message ?? '请求参数非法', status);
  }
  if (status !== undefined && status >= 500) {
    return new QuotationError('SERVER_ERROR', e?.message ?? '服务端错误', status);
  }
  if (e?.message && /network|fetch|ECONN/i.test(e.message)) {
    return new QuotationError('NETWORK_ERROR', e.message);
  }
  return new QuotationError('UNKNOWN', e?.message ?? '未知错误', status);
}

export async function fetchQuotationList(query: QuotationListQuery): Promise<QuotationListResult> {
  const client = await loadApiClient();
  try {
    const res = await client.get<QuotationListResult>(BASE, {
      query: {
        keyword: query.keyword ?? '',
        status: query.status ?? 'all',
        page: query.page ?? 1,
        pageSize: query.pageSize ?? 20,
      },
    });
    if (!res || !Array.isArray(res.items)) {
      throw new QuotationError('SERVER_ERROR', '响应格式非法');
    }
    return res;
  } catch (err) {
    throw mapHttpError(err);
  }
}

export async function submitQuotation(
  input: SubmitQuotationInput,
  idempotencyKey: string,
): Promise<SubmitQuotationResult> {
  const client = await loadApiClient();
  try {
    return await client.post<SubmitQuotationResult>(`${BASE}/submit`, input, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
  } catch (err) {
    throw mapHttpError(err);
  }
}

// ---------------------------------------------------------------------------
// service
// ---------------------------------------------------------------------------

export function validateListQuery(query: QuotationListQuery): QuotationListQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new QuotationError('INVALID_ARGUMENT', 'page 必须为正整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new QuotationError('INVALID_ARGUMENT', 'pageSize 必须在 1..200 之间');
  }
  const status = query.status ?? 'all';
  const allowed: Array<Quotation['status'] | 'all'> = ['all', 'draft', 'submitted', 'approved', 'rejected'];
  if (!allowed.includes(status)) {
    throw new QuotationError('INVALID_ARGUMENT', `status 非法: ${String(status)}`);
  }
  return { keyword: (query.keyword ?? '').trim(), status, page, pageSize };
}

export function validateSubmitInput(input: SubmitQuotationInput): SubmitQuotationInput {
  const customer = (input.customer ?? '').trim();
  if (customer.length === 0) {
    throw new QuotationError('INVALID_ARGUMENT', '客户名称不能为空');
  }
  const currency = (input.currency ?? '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new QuotationError('INVALID_ARGUMENT', '币种必须为 3 位字母代码');
  }
  if (!Array.isArray(input.lines) || input.lines.length === 0) {
    throw new QuotationError('INVALID_ARGUMENT', '至少需要一行报价明细');
  }
  const lines = input.lines.map((l, i) => {
    const sku = (l.sku ?? '').trim();
    if (sku.length === 0) {
      throw new QuotationError('INVALID_ARGUMENT', `第 ${i + 1} 行 SKU 不能为空`);
    }
    if (!Number.isFinite(l.qty) || l.qty <= 0) {
      throw new QuotationError('INVALID_ARGUMENT', `第 ${i + 1} 行数量必须大于 0`);
    }
    if (!Number.isFinite(l.unitPrice) || l.unitPrice < 0) {
      throw new QuotationError('INVALID_ARGUMENT', `第 ${i + 1} 行单价不能为负`);
    }
    return { sku, name: (l.name ?? '').trim(), qty: l.qty, unitPrice: l.unitPrice };
  });
  return { customer, currency, lines };
}

/** 幂等键：同一份内容 + 同一客户在会话内复用同一 key */
export function buildIdempotencyKey(input: SubmitQuotationInput): string {
  const payload = JSON.stringify({
    customer: input.customer,
    currency: input.currency,
    lines: input.lines.map((l) => [l.sku, l.qty, l.unitPrice]),
  });
  let hash = 5381;
  for (let i = 0; i < payload.length; i += 1) {
    hash = ((hash << 5) + hash + payload.charCodeAt(i)) | 0;
  }
  return `quotation-${(hash >>> 0).toString(16)}`;
}

export function calcTotal(lines: QuotationLine[]): number {
  return lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
}

// ---------------------------------------------------------------------------
// handler（页面编排）
// ---------------------------------------------------------------------------

export interface QuotationPageState {
  loading: boolean;
  submitting: boolean;
  error: QuotationError | null;
  data: QuotationListResult | null;
  lastSubmit: SubmitQuotationResult | null;
}

export function useQuotationPage(initialQuery: QuotationListQuery = {}) {
  const [query, setQuery] = useState<QuotationListQuery>(initialQuery);
  const [state, setState] = useState<QuotationPageState>({
    loading: false,
    submitting: false,
    error: null,
    data: null,
    lastSubmit: null,
  });

  const load = useCallback(async (q: QuotationListQuery) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const safe = validateListQuery(q);
      const data = await fetchQuotationList(safe);
      setState((s) => ({ ...s, loading: false, data, error: null }));
    } catch (err) {
      const e = err instanceof QuotationError ? err : new QuotationError('UNKNOWN', String(err));
      setState((s) => ({ ...s, loading: false, error: e }));
    }
  }, []);

  useEffect(() => {
    void load(query);
  }, [load, query]);

  const submit = useCallback(async (input: SubmitQuotationInput) => {
    setState((s) => ({ ...s, submitting: true, error: null }));
    try {
      const safe = validateSubmitInput(input);
      const key = buildIdempotencyKey(safe);
      const result = await submitQuotation(safe, key);
      setState((s) => ({ ...s, submitting: false, lastSubmit: result, error: null }));
      return result;
    } catch (err) {
      const e = err instanceof QuotationError ? err : new QuotationError('UNKNOWN', String(err));
      setState((s) => ({ ...s, submitting: false, error: e }));
      throw e;
    }
  }, []);

  return { query, setQuery, state, reload: () => load(query), submit };
}

// ---------------------------------------------------------------------------
// 视图
// ---------------------------------------------------------------------------

const STATUS_LABEL: Record<Quotation['status'], string> = {
  draft: '草稿',
  submitted: '已提交',
  approved: '已批准',
  rejected: '已驳回',
};

function formatMoney(amount: number, currency: string): string {
  return `${currency} ${amount.toFixed(2)}`;
}

export interface QuotationPageProps {
  initialQuery?: QuotationListQuery;
}

export default function QuotationPage({ initialQuery }: QuotationPageProps): React.ReactElement {
  const { query, setQuery, state, reload, submit } = useQuotationPage(initialQuery);
  const [keyword, setKeyword] = useState(query.keyword ?? '');
  const [status, setStatus] = useState<Quotation['status'] | 'all'>(query.status ?? 'all');
  const [customer, setCustomer] = useState('');
  const [currency, setCurrency] = useState('CNY');
  const [lines, setLines] = useState<QuotationLine[]>([{ sku: '', name: '', qty: 1, unitPrice: 0 }]);

  const total = useMemo(() => calcTotal(lines), [lines]);

  const onSearch = useCallback(() => {
    setQuery({ keyword, status, page: 1, pageSize: query.pageSize ?? 20 });
  }, [keyword, status, query.pageSize, setQuery]);

  const onSubmit = useCallback(async () => {
    try {
      await submit({ customer, currency, lines });
      setCustomer('');
      setLines([{ sku: '', name: '', qty: 1, unitPrice: 0 }]);
      reload();
    } catch {
      /* 错误已写入 state.error */
    }
  }, [submit, customer, currency, lines, reload]);

  const updateLine = useCallback((idx: number, patch: Partial<QuotationLine>) => {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  }, []);

  return (
    <div className="quotation-page" data-testid="quotation-page">
      <header className="quotation-page__header">
        <h1>报价单</h1>
        <span className="quotation-page__count">共 {state.data?.total ?? 0} 条</span>
      </header>

      <section className="quotation-page__filters">
        <input
          aria-label="关键字"
          placeholder="编号 / 客户"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => setStatus(e.target.value as Quotation['status'] | 'all')}
        >
          <option value="all">全部</option>
          <option value="draft">草稿</option>
          <option value="submitted">已提交</option>
          <option value="approved">已批准</option>
          <option value="rejected">已驳回</option>
        </select>
        <button type="button" onClick={onSearch} disabled={state.loading}>
          {state.loading ? '查询中…' : '查询'}
        </button>
      </section>

      {state.error ? (
        <div className="quotation-page__error" role="alert" data-testid="quotation-error">
          [{state.error.code}] {state.error.message}
        </div>
      ) : null}

      <table className="quotation-page__table">
        <thead>
          <tr>
            <th>编号</th>
            <th>客户</th>
            <th>状态</th>
            <th>金额</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {(state.data?.items ?? []).map((q) => (
            <tr key={q.id} data-testid={`quotation-row-${q.id}`}>
              <td>{q.code}</td>
              <td>{q.customer}</td>
              <td>{STATUS_LABEL[q.status]}</td>
              <td>{formatMoney(q.totalAmount, q.currency)}</td>
              <td>{q.updatedAt}</td>
            </tr>
          ))}
          {state.data && state.data.items.length === 0 ? (
            <tr>
              <td colSpan={5}>暂无数据</td>
            </tr>
          ) : null}
        </tbody>
      </table>

      <section className="quotation-page__create">
        <h2>新建报价单</h2>
        <input
          aria-label="客户"
          placeholder="客户名称"
          value={customer}
          onChange={(e) => setCustomer(e.target.value)}
        />
        <input
          aria-label="币种"
          placeholder="币种"
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
        />
        {lines.map((line, idx) => (
          <div className="quotation-page__line" key={idx}>
            <input
              aria-label={`SKU-${idx}`}
              placeholder="SKU"
              value={line.sku}
              onChange={(e) => updateLine(idx, { sku: e.target.value })}
            />
            <input
              aria-label={`名称-${idx}`}
              placeholder="名称"
              value={line.name}
              onChange={(e) => updateLine(idx, { name: e.target.value })}
            />
            <input
              aria-label={`数量-${idx}`}
              type="number"
              value={line.qty}
              onChange={(e) => updateLine(idx, { qty: Number(e.target.value) })}
            />
            <input
              aria-label={`单价-${idx}`}
              type="number"
              value={line.unitPrice}
              onChange={(e) => updateLine(idx, { unitPrice: Number(e.target.value) })}
            />
          </div>
        ))}
        <div className="quotation-page__total">合计：{formatMoney(total, currency)}</div>
        <button
          type="button"
          onClick={() => setLines((prev) => [...prev, { sku: '', name: '', qty: 1, unitPrice: 0 }])}
        >
          添加明细
        </button>
        <button type="button" onClick={onSubmit} disabled={state.submitting}>
          {state.submitting ? '提交中…' : '提交报价单'}
        </button>
        {state.lastSubmit ? (
          <div className="quotation-page__submitted" data-testid="quotation-submitted">
            已提交：{state.lastSubmit.code}（{STATUS_LABEL[state.lastSubmit.status]}）
          </div>
        ) : null}
      </section>
    </div>
  );
}
