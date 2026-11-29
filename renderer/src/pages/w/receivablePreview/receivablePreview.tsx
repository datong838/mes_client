import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.receivablePreview —— 应收与收款跟进 页面
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 页面结构对齐原型「应收与收款跟进」域：
 *   - 顶部汇总卡片（应收总额 / 已收 / 未收 / 逾期）
 *   - 筛选条（客户、状态、账期区间）
 *   - 明细表格（客户、单据号、应收金额、已收金额、未收金额、到期日、状态、跟进）
 *   - 分页
 */

// ---------------------------------------------------------------------------
// 类型定义（与后端 TNET 域接口对齐）
// ---------------------------------------------------------------------------

export type ReceivableStatus = 'open' | 'partial' | 'settled' | 'overdue';

export interface ReceivableRow {
  id: string;
  customerName: string;
  billNo: string;
  receivableAmount: number;
  receivedAmount: number;
  outstandingAmount: number;
  dueDate: string;
  status: ReceivableStatus;
  followUpNote: string;
}

export interface ReceivableSummary {
  totalReceivable: number;
  totalReceived: number;
  totalOutstanding: number;
  overdueCount: number;
}

export interface ReceivableQuery {
  customerName?: string;
  status?: ReceivableStatus | '';
  dueFrom?: string;
  dueTo?: string;
  page: number;
  pageSize: number;
}

export interface ReceivablePage {
  rows: ReceivableRow[];
  total: number;
  summary: ReceivableSummary;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 实现并注入）。 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

export interface ReceivablePreviewProps {
  /** 注入的类型化 HTTP 客户端；未注入时使用全局 window.__MES_API__。 */
  api?: ApiClient;
  /** 初始筛选条件（便于从工作台跳转带参）。 */
  initialQuery?: Partial<ReceivableQuery>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ERR_INVALID_QUERY = 'E_INVALID_QUERY';
export const ERR_API_UNAVAILABLE = 'E_API_UNAVAILABLE';
export const ERR_FETCH_FAILED = 'E_FETCH_FAILED';

export class ReceivableError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ReceivableError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

const STATUS_SET: ReadonlySet<string> = new Set(['open', 'partial', 'settled', 'overdue']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateQuery(input: Partial<ReceivableQuery>): ReceivableQuery {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;

  if (!Number.isInteger(page) || page < 1) {
    throw new ReceivableError(ERR_INVALID_QUERY, 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ReceivableError(ERR_INVALID_QUERY, 'pageSize 必须为 1..200 的整数');
  }

  const status = input.status ?? '';
  if (status !== '' && !STATUS_SET.has(status)) {
    throw new ReceivableError(ERR_INVALID_QUERY, `status 非法: ${String(status)}`);
  }

  const dueFrom = input.dueFrom ?? '';
  const dueTo = input.dueTo ?? '';
  if (dueFrom !== '' && !DATE_RE.test(dueFrom)) {
    throw new ReceivableError(ERR_INVALID_QUERY, 'dueFrom 必须为 YYYY-MM-DD');
  }
  if (dueTo !== '' && !DATE_RE.test(dueTo)) {
    throw new ReceivableError(ERR_INVALID_QUERY, 'dueTo 必须为 YYYY-MM-DD');
  }
  if (dueFrom !== '' && dueTo !== '' && dueFrom > dueTo) {
    throw new ReceivableError(ERR_INVALID_QUERY, 'dueFrom 不能晚于 dueTo');
  }

  const customerName = (input.customerName ?? '').trim();
  if (customerName.length > 100) {
    throw new ReceivableError(ERR_INVALID_QUERY, 'customerName 长度不能超过 100');
  }

  return { customerName, status, dueFrom, dueTo, page, pageSize };
}

// ---------------------------------------------------------------------------
// 数据访问（repo 层职责）
// ---------------------------------------------------------------------------

export const RECEIVABLE_API_PATH = '/tnet/receivable/preview';

export function resolveApi(injected?: ApiClient): ApiClient {
  if (injected) return injected;
  const globalApi = (globalThis as { __MES_API__?: ApiClient }).__MES_API__;
  if (globalApi) return globalApi;
  throw new ReceivableError(ERR_API_UNAVAILABLE, '未找到可用的 API 客户端');
}

export async function fetchReceivablePage(api: ApiClient, query: ReceivableQuery): Promise<ReceivablePage> {
  const params: Record<string, string | number | undefined> = {
    page: query.page,
    pageSize: query.pageSize,
  };
  if (query.customerName) params.customerName = query.customerName;
  if (query.status) params.status = query.status;
  if (query.dueFrom) params.dueFrom = query.dueFrom;
  if (query.dueTo) params.dueTo = query.dueTo;

  try {
    const data = await api.get<ReceivablePage>(RECEIVABLE_API_PATH, params);
    if (!data || !Array.isArray(data.rows)) {
      throw new ReceivableError(ERR_FETCH_FAILED, '接口返回结构非法');
    }
    return data;
  } catch (err) {
    if (err instanceof ReceivableError) throw err;
    const msg = err instanceof Error ? err.message : String(err);
    throw new ReceivableError(ERR_FETCH_FAILED, `加载应收数据失败: ${msg}`);
  }
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export function formatMoney(n: number): string {
  if (!Number.isFinite(n)) return '0.00';
  return n.toFixed(2);
}

export const STATUS_LABEL: Record<ReceivableStatus, string> = {
  open: '未收款',
  partial: '部分收款',
  settled: '已结清',
  overdue: '已逾期',
};

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

const EMPTY_SUMMARY: ReceivableSummary = {
  totalReceivable: 0,
  totalReceived: 0,
  totalOutstanding: 0,
  overdueCount: 0,
};

export function ReceivablePreview(props: ReceivablePreviewProps): JSX.Element {
  const { api, initialQuery } = props;

  const [draft, setDraft] = useState<Partial<ReceivableQuery>>({
    customerName: initialQuery?.customerName ?? '',
    status: initialQuery?.status ?? '',
    dueFrom: initialQuery?.dueFrom ?? '',
    dueTo: initialQuery?.dueTo ?? '',
  });
  const [query, setQuery] = useState<ReceivableQuery>(() =>
    validateQuery({ ...initialQuery, page: initialQuery?.page ?? 1, pageSize: initialQuery?.pageSize ?? 20 }),
  );
  const [rows, setRows] = useState<ReceivableRow[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<ReceivableSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  const load = useCallback(
    async (q: ReceivableQuery) => {
      setLoading(true);
      setError('');
      try {
        const client = resolveApi(api);
        const page = await fetchReceivablePage(client, q);
        setRows(page.rows);
        setTotal(page.total);
        setSummary(page.summary ?? EMPTY_SUMMARY);
      } catch (err) {
        const e = err as ReceivableError;
        setError(e.code ? `${e.code}: ${e.message}` : String(err));
        setRows([]);
        setTotal(0);
        setSummary(EMPTY_SUMMARY);
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    void load(query);
  }, [load, query]);

  const onSearch = useCallback(() => {
    try {
      const next = validateQuery({ ...draft, page: 1, pageSize: query.pageSize });
      setQuery(next);
    } catch (err) {
      const e = err as ReceivableError;
      setError(e.code ? `${e.code}: ${e.message}` : String(err));
    }
  }, [draft, query.pageSize]);

  const onReset = useCallback(() => {
    setDraft({ customerName: '', status: '', dueFrom: '', dueTo: '' });
    setQuery(validateQuery({ page: 1, pageSize: query.pageSize }));
  }, [query.pageSize]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / query.pageSize)), [total, query.pageSize]);

  const gotoPage = useCallback(
    (p: number) => {
      const next = Math.min(Math.max(1, p), totalPages);
      setQuery((prev) => ({ ...prev, page: next }));
    },
    [totalPages],
  );

  return (
    <div className="w-receivable-preview" data-testid="w-receivable-preview">
      <header className="w-receivable-preview__header">
        <h1>应收与收款跟进</h1>
      </header>

      <section className="w-receivable-preview__summary" data-testid="summary">
        <div className="card">
          <span className="label">应收总额</span>
          <span className="value">{formatMoney(summary.totalReceivable)}</span>
        </div>
        <div className="card">
          <span className="label">已收金额</span>
          <span className="value">{formatMoney(summary.totalReceived)}</span>
        </div>
        <div className="card">
          <span className="label">未收金额</span>
          <span className="value">{formatMoney(summary.totalOutstanding)}</span>
        </div>
        <div className="card">
          <span className="label">逾期笔数</span>
          <span className="value">{summary.overdueCount}</span>
        </div>
      </section>

      <section className="w-receivable-preview__filters">
        <label>
          客户
          <input
            aria-label="客户"
            value={draft.customerName ?? ''}
            onChange={(e) => setDraft((d) => ({ ...d, customerName: e.target.value }))}
          />
        </label>
        <label>
          状态
          <select
            aria-label="状态"
            value={draft.status ?? ''}
            onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value as ReceivableStatus | '' }))}
          >
            <option value="">全部</option>
            <option value="open">未收款</option>
            <option value="partial">部分收款</option>
            <option value="settled">已结清</option>
            <option value="overdue">已逾期</option>
          </select>
        </label>
        <label>
          到期起
          <input
            aria-label="到期起"
            type="date"
            value={draft.dueFrom ?? ''}
            onChange={(e) => setDraft((d) => ({ ...d, dueFrom: e.target.value }))}
          />
        </label>
        <label>
          到期止
          <input
            aria-label="到期止"
            type="date"
            value={draft.dueTo ?? ''}
            onChange={(e) => setDraft((d) => ({ ...d, dueTo: e.target.value }))}
          />
        </label>
        <button type="button" onClick={onSearch}>
          查询
        </button>
        <button type="button" onClick={onReset}>
          重置
        </button>
      </section>

      {error !== '' && (
        <div className="w-receivable-preview__error" role="alert" data-testid="error">
          {error}
        </div>
      )}

      <section className="w-receivable-preview__table">
        <table>
          <thead>
            <tr>
              <th>客户</th>
              <th>单据号</th>
              <th>应收金额</th>
              <th>已收金额</th>
              <th>未收金额</th>
              <th>到期日</th>
              <th>状态</th>
              <th>跟进备注</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={8} data-testid="loading">
                  加载中…
                </td>
              </tr>
            )}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={8} data-testid="empty">
                  暂无数据
                </td>
              </tr>
            )}
            {!loading &&
              rows.map((r) => (
                <tr key={r.id} data-testid={`row-${r.id}`}>
                  <td>{r.customerName}</td>
                  <td>{r.billNo}</td>
                  <td>{formatMoney(r.receivableAmount)}</td>
                  <td>{formatMoney(r.receivedAmount)}</td>
                  <td>{formatMoney(r.outstandingAmount)}</td>
                  <td>{r.dueDate}</td>
                  <td>{STATUS_LABEL[r.status] ?? r.status}</td>
                  <td>{r.followUpNote}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </section>

      <footer className="w-receivable-preview__pager">
        <button type="button" disabled={query.page <= 1} onClick={() => gotoPage(query.page - 1)}>
          上一页
        </button>
        <span data-testid="pager-info">
          第 {query.page} / {totalPages} 页，共 {total} 条
        </span>
        <button type="button" disabled={query.page >= totalPages} onClick={() => gotoPage(query.page + 1)}>
          下一页
        </button>
      </footer>
    </div>
  );
}

export default ReceivablePreview;
