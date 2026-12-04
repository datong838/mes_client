import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface CustomerQuote {
  customerId: string;
  customerName: string;
  quoteId: string;
  quoteNo: string;
  amount: number;
  currency: string;
  /** 2026-12-04：真实接口状态是大写，实测取值 DRAFT / AUDITED，
   *  原来枚举只有 4 个老值，AUDITED 一条对不上就整批判「字段缺失」→ 页面 0 条。 */
  status: 'draft' | 'submitted' | 'approved' | 'rejected' | 'audited';
  updatedAt: string;
}

export interface CustomerSelectorReviewProps {
  /** 类型化 HTTP 客户端（T-D2-api-client），接真 API，不做 mock。 */
  httpClient: HttpClient;
  /** 选中客户报价后的回调。 */
  onSelect?: (quote: CustomerQuote) => void;
  /** 页面标题，默认“选择报价客户”。 */
  title?: string;
}

export interface HttpClient {
  /**
   * 2026-12-04 修正：运行时注入的 liveClient 第二参是**扁平查询对象**。
   * 原来声明成 `{ params: {...} }` 包装，真实请求变成
   * `/api/tnet/customer-quotes?params=%5Bobject+Object%5D` —— 关键字过滤从未生效。
   */
  get<T>(url: string, query?: Record<string, string | number>): Promise<T>;
}

export type ReviewErrorCode =
  | 'INVALID_PARAMS'
  | 'NETWORK_ERROR'
  | 'EMPTY_RESULT'
  | 'DUPLICATE_SUBMIT';

export interface ReviewError {
  code: ReviewErrorCode;
  message: string;
}

const QUOTE_LIST_URL = '/api/tnet/customer-quotes';

const STATUS_LABEL: Record<CustomerQuote['status'], string> = {
  draft: '草稿',
  submitted: '已提交',
  approved: '已通过',
  rejected: '已驳回',
  audited: '已审核',
};

/** 认不出的状态兜底成 submitted，避免「一条脏状态整批判失败、页面 0 条」。 */
function normalizeStatus(v: unknown): CustomerQuote['status'] {
  const s = String(v ?? '').toLowerCase();
  if (Object.prototype.hasOwnProperty.call(STATUS_LABEL, s)) {
    return s as CustomerQuote['status'];
  }
  return 'submitted';
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isCustomerQuote(value: unknown): value is CustomerQuote {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const v = value as Record<string, unknown>;
  return (
    isNonEmptyString(v.customerId) &&
    isNonEmptyString(v.customerName) &&
    isNonEmptyString(v.quoteId) &&
    isNonEmptyString(v.quoteNo) &&
    typeof v.amount === 'number' &&
    Number.isFinite(v.amount) &&
    isNonEmptyString(v.currency) &&
    typeof v.status === 'string' &&
    Object.prototype.hasOwnProperty.call(STATUS_LABEL, v.status) &&
    isNonEmptyString(v.updatedAt)
  );
}

/** 入参校验：关键字过滤条件。 */
export function validateKeyword(keyword: string): ReviewError | null {
  if (typeof keyword !== 'string') {
    return { code: 'INVALID_PARAMS', message: '关键字必须为字符串' };
  }
  if (keyword.length > 64) {
    return { code: 'INVALID_PARAMS', message: '关键字长度不能超过 64 个字符' };
  }
  return null;
}

/** 数据访问 + 业务：拉取报价客户列表并做结构校验。 */
export async function fetchCustomerQuotes(
  httpClient: HttpClient,
  keyword: string,
): Promise<{ quotes: CustomerQuote[]; error: ReviewError | null }> {
  const invalid = validateKeyword(keyword);
  if (invalid) {
    return { quotes: [], error: invalid };
  }
  try {
    const params: Record<string, string | number> = {};
    const trimmed = keyword.trim();
    if (trimmed.length > 0) {
      params.keyword = trimmed;
    }
    const response = await httpClient.get<unknown>(QUOTE_LIST_URL, params);
    // 真实接口返回 { items: [...] }；老形状是 { data: [...] } 或裸数组，三种都接
    const rec = (response ?? {}) as Record<string, unknown>;
    const payload: unknown = Array.isArray(response)
      ? response
      : Array.isArray(rec.data)
        ? rec.data
        : Array.isArray(rec.items)
          ? rec.items
          : null;
    if (!Array.isArray(payload)) {
      return { quotes: [], error: { code: 'NETWORK_ERROR', message: '接口返回格式非法' } };
    }
    const quotes: CustomerQuote[] = [];
    for (const rawItem of payload) {
      // 真实接口：status 是大写（DRAFT）、没有 updatedAt（有 quotedOn）
      let item = rawItem;
      if (rawItem !== null && typeof rawItem === 'object') {
        const r = rawItem as Record<string, unknown>;
        item = {
          ...r,
          status: normalizeStatus(r.status),
          updatedAt:
            typeof r.updatedAt === 'string'
              ? r.updatedAt
              : typeof r.quotedOn === 'string'
                ? r.quotedOn
                : '',
        };
      }
      if (!isCustomerQuote(item)) {
        return { quotes: [], error: { code: 'NETWORK_ERROR', message: '接口返回数据字段缺失' } };
      }
      quotes.push(item);
    }
    if (quotes.length === 0) {
      return { quotes: [], error: { code: 'EMPTY_RESULT', message: '未找到匹配的报价客户' } };
    }
    return { quotes, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : '网络请求失败';
    return { quotes: [], error: { code: 'NETWORK_ERROR', message } };
  }
}

/** 幂等提交：同一 quoteId 在提交中或已提交时拒绝重复提交。 */
export function submitSelection(
  submitted: ReadonlySet<string>,
  pending: ReadonlySet<string>,
  quoteId: string,
): ReviewError | null {
  if (!isNonEmptyString(quoteId)) {
    return { code: 'INVALID_PARAMS', message: '报价单号不能为空' };
  }
  if (pending.has(quoteId)) {
    return { code: 'DUPLICATE_SUBMIT', message: '该报价正在提交中，请勿重复操作' };
  }
  if (submitted.has(quoteId)) {
    return { code: 'DUPLICATE_SUBMIT', message: '该报价已选择，请勿重复提交' };
  }
  return null;
}

export function CustomerSelectorReview(props: CustomerSelectorReviewProps): React.ReactElement {
  const { httpClient, onSelect, title = '选择报价客户' } = props;
  const [keyword, setKeyword] = useState<string>('');
  const [quotes, setQuotes] = useState<CustomerQuote[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ReviewError | null>(null);
  const [submitted, setSubmitted] = useState<ReadonlySet<string>>(() => new Set<string>());
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set<string>());

  const load = useCallback(
    async (kw: string): Promise<void> => {
      setLoading(true);
      setError(null);
      const result = await fetchCustomerQuotes(httpClient, kw);
      setQuotes(result.quotes);
      setError(result.error);
      setLoading(false);
    },
    [httpClient],
  );

  useEffect(() => {
    void load('');
  }, [load]);

  const handleSearch = useCallback((): void => {
    void load(keyword);
  }, [keyword, load]);

  const handleSelect = useCallback(
    (quote: CustomerQuote): void => {
      const dup = submitSelection(submitted, pending, quote.quoteId);
      if (dup) {
        setError(dup);
        return;
      }
      setPending((prev) => {
        const next = new Set(prev);
        next.add(quote.quoteId);
        return next;
      });
      setSubmitted((prev) => {
        const next = new Set(prev);
        next.add(quote.quoteId);
        return next;
      });
      setPending((prev) => {
        const next = new Set(prev);
        next.delete(quote.quoteId);
        return next;
      });
      setError(null);
      if (onSelect) {
        onSelect(quote);
      }
    },
    [onSelect, pending, submitted],
  );

  const total = useMemo(
    () => quotes.reduce((sum, q) => sum + q.amount, 0),
    [quotes],
  );

  return (
    <div className="customer-selector-review" data-testid="customer-selector-review">
      <header className="customer-selector-review__header">
        <h1 className="customer-selector-review__title">{title}</h1>
        <span className="customer-selector-review__count" data-testid="quote-count">
          共 {quotes.length} 条
        </span>
      </header>

      <div className="customer-selector-review__toolbar">
        <input
          className="customer-selector-review__input"
          data-testid="keyword-input"
          type="text"
          value={keyword}
          placeholder="输入客户名称或报价单号"
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleSearch();
            }
          }}
        />
        <button
          className="customer-selector-review__search"
          data-testid="search-button"
          type="button"
          disabled={loading}
          onClick={handleSearch}
        >
          {loading ? '查询中…' : '查询'}
        </button>
      </div>

      {error ? (
        <div className="customer-selector-review__error" data-testid="error-banner" role="alert">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <table className="customer-selector-review__table">
        <thead>
          <tr>
            <th>客户</th>
            <th>报价单号</th>
            <th>金额</th>
            <th>状态</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {quotes.map((quote) => {
            const selected = submitted.has(quote.quoteId);
            return (
              <tr key={quote.quoteId} data-testid={`quote-row-${quote.quoteId}`}>
                <td>{quote.customerName}</td>
                <td>{quote.quoteNo}</td>
                <td>
                  {quote.amount.toFixed(2)} {quote.currency}
                </td>
                <td>{STATUS_LABEL[quote.status]}</td>
                <td>{quote.updatedAt}</td>
                <td>
                  <button
                    className="customer-selector-review__select"
                    data-testid={`select-${quote.quoteId}`}
                    type="button"
                    disabled={selected || pending.has(quote.quoteId)}
                    onClick={() => handleSelect(quote)}
                  >
                    {selected ? '已选择' : '选择'}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={2}>合计</td>
            <td data-testid="total-amount">{total.toFixed(2)}</td>
            <td colSpan={3} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export default CustomerSelectorReview;
