import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface SalesFeeSettlementRow {
  id: string;
  settlementNo: string;
  customerName: string;
  feeType: string;
  amount: number;
  currency: string;
  status: 'draft' | 'pending' | 'settled' | 'rejected';
  acceptanceProvenanceId: string | null;
  createdAt: string;
}

export interface SalesFeeSettlementQuery {
  keyword?: string;
  status?: SalesFeeSettlementRow['status'] | 'all';
  page: number;
  pageSize: number;
}

export interface SalesFeeSettlementPage {
  items: SalesFeeSettlementRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TypedHttpClient {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
}

export interface SalesFeeSettlementApi {
  list(query: SalesFeeSettlementQuery): Promise<SalesFeeSettlementPage>;
  settle(id: string, idempotencyKey: string): Promise<SalesFeeSettlementRow>;
}

export const SALES_FEE_SETTLEMENT_ENDPOINTS = {
  list: '/api/tnet/page/salesFeeSettlement/list',
  settle: '/api/tnet/page/salesFeeSettlement/settle',
} as const;

export function createSalesFeeSettlementApi(http: TypedHttpClient): SalesFeeSettlementApi {
  return {
    async list(query: SalesFeeSettlementQuery): Promise<SalesFeeSettlementPage> {
      const res = await http.get<SalesFeeSettlementPage>(SALES_FEE_SETTLEMENT_ENDPOINTS.list, {
        keyword: query.keyword ?? '',
        status: query.status ?? 'all',
        page: query.page,
        pageSize: query.pageSize,
      });
      return normalizePage(res, query);
    },
    async settle(id: string, idempotencyKey: string): Promise<SalesFeeSettlementRow> {
      const res = await http.post<SalesFeeSettlementRow>(SALES_FEE_SETTLEMENT_ENDPOINTS.settle, {
        id,
        idempotencyKey,
      });
      return res;
    },
  };
}

function normalizePage(
  res: SalesFeeSettlementPage | null | undefined,
  query: SalesFeeSettlementQuery,
): SalesFeeSettlementPage {
  if (!res || !Array.isArray(res.items)) {
    return { items: [], total: 0, page: query.page, pageSize: query.pageSize };
  }
  return {
    items: res.items,
    total: typeof res.total === 'number' ? res.total : res.items.length,
    page: typeof res.page === 'number' ? res.page : query.page,
    pageSize: typeof res.pageSize === 'number' ? res.pageSize : query.pageSize,
  };
}

export interface ValidationResult {
  ok: boolean;
  code?: 'INVALID_PAGE' | 'INVALID_PAGE_SIZE' | 'INVALID_KEYWORD' | 'INVALID_STATUS';
  message?: string;
}

const VALID_STATUSES: ReadonlyArray<SalesFeeSettlementRow['status'] | 'all'> = [
  'all',
  'draft',
  'pending',
  'settled',
  'rejected',
];

export function validateQuery(query: SalesFeeSettlementQuery): ValidationResult {
  if (!Number.isInteger(query.page) || query.page < 1) {
    return { ok: false, code: 'INVALID_PAGE', message: 'page 必须为 >=1 的整数' };
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    return { ok: false, code: 'INVALID_PAGE_SIZE', message: 'pageSize 必须为 1..200 的整数' };
  }
  if (query.keyword !== undefined && query.keyword.length > 100) {
    return { ok: false, code: 'INVALID_KEYWORD', message: 'keyword 长度不得超过 100' };
  }
  if (query.status !== undefined && !VALID_STATUSES.includes(query.status)) {
    return { ok: false, code: 'INVALID_STATUS', message: 'status 非法' };
  }
  return { ok: true };
}

export function validateSettle(id: string, idempotencyKey: string): ValidationResult {
  if (!id || typeof id !== 'string' || id.trim().length === 0) {
    return { ok: false, code: 'INVALID_KEYWORD', message: 'id 不能为空' };
  }
  if (!idempotencyKey || typeof idempotencyKey !== 'string' || idempotencyKey.trim().length === 0) {
    return { ok: false, code: 'INVALID_KEYWORD', message: 'idempotencyKey 不能为空' };
  }
  return { ok: true };
}

export function formatAmount(amount: number, currency: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency || 'CNY'} ${safe.toFixed(2)}`;
}

export interface SalesFeeSettlementPageProps {
  api: SalesFeeSettlementApi;
  initialPageSize?: number;
}

export function SalesFeeSettlementPage(props: SalesFeeSettlementPageProps): JSX.Element {
  const { api, initialPageSize = 20 } = props;
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<SalesFeeSettlementRow['status'] | 'all'>('all');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(initialPageSize);
  const [data, setData] = useState<SalesFeeSettlementPage>({
    items: [],
    total: 0,
    page: 1,
    pageSize: initialPageSize,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settlingId, setSettlingId] = useState<string | null>(null);

  const query = useMemo<SalesFeeSettlementQuery>(
    () => ({ keyword, status, page, pageSize }),
    [keyword, status, page, pageSize],
  );

  const load = useCallback(async () => {
    const check = validateQuery(query);
    if (!check.ok) {
      setError(check.message ?? '参数非法');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.list(query);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [api, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSettle = useCallback(
    async (row: SalesFeeSettlementRow) => {
      const idempotencyKey = `settle:${row.id}:${row.settlementNo}`;
      const check = validateSettle(row.id, idempotencyKey);
      if (!check.ok) {
        setError(check.message ?? '参数非法');
        return;
      }
      setSettlingId(row.id);
      setError(null);
      try {
        const updated = await api.settle(row.id, idempotencyKey);
        setData((prev) => ({
          ...prev,
          items: prev.items.map((it) => (it.id === updated.id ? updated : it)),
        }));
      } catch (e) {
        setError(e instanceof Error ? e.message : '结算失败');
      } finally {
        setSettlingId(null);
      }
    },
    [api],
  );

  const totalPages = Math.max(1, Math.ceil(data.total / Math.max(1, data.pageSize)));

  return (
    <div className="sales-fee-settlement-page" data-testid="sales-fee-settlement-page">
      <header className="page-header">
        <h1>业务费用结算</h1>
        <p className="subtitle">TNET / page / salesFeeSettlement</p>
      </header>

      <section className="filters" data-testid="filters">
        <input
          aria-label="关键字"
          placeholder="结算单号 / 客户名称"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as SalesFeeSettlementRow['status'] | 'all');
            setPage(1);
          }}
        >
          <option value="all">全部</option>
          <option value="draft">草稿</option>
          <option value="pending">待结算</option>
          <option value="settled">已结算</option>
          <option value="rejected">已驳回</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="error" role="alert" data-testid="error">
          {error}
        </div>
      ) : null}

      <table className="settlement-table" data-testid="settlement-table">
        <thead>
          <tr>
            <th>结算单号</th>
            <th>客户</th>
            <th>费用类型</th>
            <th>金额</th>
            <th>状态</th>
            <th>创建时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {data.items.length === 0 ? (
            <tr>
              <td colSpan={7} className="empty">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          ) : (
            data.items.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>{row.settlementNo}</td>
                <td>{row.customerName}</td>
                <td>{row.feeType}</td>
                <td>{formatAmount(row.amount, row.currency)}</td>
                <td>{row.status}</td>
                <td>{row.createdAt}</td>
                <td>
                  <button
                    type="button"
                    disabled={row.status === 'settled' || settlingId === row.id}
                    onClick={() => void handleSettle(row)}
                  >
                    {settlingId === row.id ? '结算中…' : '结算'}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="pager" data-testid="pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
          上一页
        </button>
        <span>
          第 {data.page} / {totalPages} 页，共 {data.total} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default SalesFeeSettlementPage;
