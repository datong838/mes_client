import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface StockLedgerEntry {
  id: string;
  date: string;
  docNo: string;
  docType: string;
  warehouse: string;
  sku: string;
  productName: string;
  unit: string;
  inQty: number;
  outQty: number;
  balanceQty: number;
  balanceAmount: number;
  remark: string;
}

export interface StockLedgerQuery {
  sku?: string;
  warehouse?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export interface StockLedgerPage {
  items: StockLedgerEntry[];
  total: number;
  page: number;
  pageSize: number;
  summary: {
    totalInQty: number;
    totalOutQty: number;
    closingQty: number;
    closingAmount: number;
  };
}

export interface StockLedgerApi {
  fetchLedger(query: StockLedgerQuery): Promise<StockLedgerPage>;
}

export type StockLedgerErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class StockLedgerError extends Error {
  readonly code: StockLedgerErrorCode;
  constructor(code: StockLedgerErrorCode, message: string) {
    super(message);
    this.name = 'StockLedgerError';
    this.code = code;
  }
}

const DEFAULT_PAGE_SIZE = 20;

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function isValidDate(v: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
}

export function validateQuery(query: StockLedgerQuery): StockLedgerQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(page) || page < 1) {
    throw new StockLedgerError('INVALID_QUERY', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new StockLedgerError('INVALID_QUERY', 'pageSize 必须为 1..200 的整数');
  }
  if (query.dateFrom !== undefined && !isValidDate(query.dateFrom)) {
    throw new StockLedgerError('INVALID_QUERY', 'dateFrom 格式应为 YYYY-MM-DD');
  }
  if (query.dateTo !== undefined && !isValidDate(query.dateTo)) {
    throw new StockLedgerError('INVALID_QUERY', 'dateTo 格式应为 YYYY-MM-DD');
  }
  if (
    query.dateFrom !== undefined &&
    query.dateTo !== undefined &&
    query.dateFrom > query.dateTo
  ) {
    throw new StockLedgerError('INVALID_QUERY', 'dateFrom 不能晚于 dateTo');
  }
  if (query.sku !== undefined && !isNonEmptyString(query.sku)) {
    throw new StockLedgerError('INVALID_QUERY', 'sku 不能为空字符串');
  }
  if (query.warehouse !== undefined && !isNonEmptyString(query.warehouse)) {
    throw new StockLedgerError('INVALID_QUERY', 'warehouse 不能为空字符串');
  }
  const normalized: StockLedgerQuery = { page, pageSize };
  if (query.sku !== undefined) normalized.sku = query.sku.trim();
  if (query.warehouse !== undefined) normalized.warehouse = query.warehouse.trim();
  if (query.dateFrom !== undefined) normalized.dateFrom = query.dateFrom;
  if (query.dateTo !== undefined) normalized.dateTo = query.dateTo;
  return normalized;
}

export function buildQueryString(query: StockLedgerQuery): string {
  const validated = validateQuery(query);
  const params = new URLSearchParams();
  params.set('page', String(validated.page));
  params.set('pageSize', String(validated.pageSize));
  if (validated.sku) params.set('sku', validated.sku);
  if (validated.warehouse) params.set('warehouse', validated.warehouse);
  if (validated.dateFrom) params.set('dateFrom', validated.dateFrom);
  if (validated.dateTo) params.set('dateTo', validated.dateTo);
  return params.toString();
}

export function createHttpStockLedgerApi(
  baseUrl: string,
  fetchImpl: typeof fetch = fetch,
): StockLedgerApi {
  const base = baseUrl.replace(/\/+$/, '');
  return {
    async fetchLedger(query: StockLedgerQuery): Promise<StockLedgerPage> {
      const qs = buildQueryString(query);
      let res: Response;
      try {
        res = await fetchImpl(`${base}/api/tnet/stock-ledger?${qs}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch (err) {
        throw new StockLedgerError(
          'NETWORK_ERROR',
          `请求库存明细账失败: ${(err as Error).message}`,
        );
      }
      if (!res.ok) {
        throw new StockLedgerError(
          'SERVER_ERROR',
          `库存明细账接口返回 ${res.status}`,
        );
      }
      const body = (await res.json()) as Partial<StockLedgerPage>;
      if (!Array.isArray(body.items)) {
        throw new StockLedgerError('SERVER_ERROR', '响应缺少 items 数组');
      }
      return {
        items: body.items,
        total: typeof body.total === 'number' ? body.total : body.items.length,
        page: typeof body.page === 'number' ? body.page : 1,
        pageSize:
          typeof body.pageSize === 'number' ? body.pageSize : DEFAULT_PAGE_SIZE,
        summary: {
          totalInQty: body.summary?.totalInQty ?? 0,
          totalOutQty: body.summary?.totalOutQty ?? 0,
          closingQty: body.summary?.closingQty ?? 0,
          closingAmount: body.summary?.closingAmount ?? 0,
        },
      };
    },
  };
}

export interface StockLedgerProps {
  api: StockLedgerApi;
  initialQuery?: StockLedgerQuery;
}

export function StockLedger(props: StockLedgerProps): JSX.Element {
  const { api, initialQuery } = props;
  const [sku, setSku] = useState<string>(initialQuery?.sku ?? '');
  const [warehouse, setWarehouse] = useState<string>(initialQuery?.warehouse ?? '');
  const [dateFrom, setDateFrom] = useState<string>(initialQuery?.dateFrom ?? '');
  const [dateTo, setDateTo] = useState<string>(initialQuery?.dateTo ?? '');
  const [page, setPage] = useState<number>(initialQuery?.page ?? 1);
  const [data, setData] = useState<StockLedgerPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query: StockLedgerQuery = { page, pageSize: DEFAULT_PAGE_SIZE };
      if (sku.trim()) query.sku = sku.trim();
      if (warehouse.trim()) query.warehouse = warehouse.trim();
      if (dateFrom) query.dateFrom = dateFrom;
      if (dateTo) query.dateTo = dateTo;
      const result = await api.fetchLedger(query);
      setData(result);
    } catch (err) {
      if (err instanceof StockLedgerError) {
        setError(`[${err.code}] ${err.message}`);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  }, [api, page, sku, warehouse, dateFrom, dateTo]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setPage(1);
    void load();
  };

  return (
    <div className="stock-ledger-page" data-testid="stock-ledger-page">
      <header className="stock-ledger-header">
        <h1>库存明细账 / 进出存</h1>
      </header>
      <form className="stock-ledger-filters" onSubmit={onSubmit}>
        <label>
          商品编码
          <input
            data-testid="filter-sku"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder="SKU"
          />
        </label>
        <label>
          仓库
          <input
            data-testid="filter-warehouse"
            value={warehouse}
            onChange={(e) => setWarehouse(e.target.value)}
            placeholder="仓库"
          />
        </label>
        <label>
          起始日期
          <input
            data-testid="filter-date-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </label>
        <label>
          截止日期
          <input
            data-testid="filter-date-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </label>
        <button type="submit" data-testid="btn-query" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error ? (
        <div className="stock-ledger-error" data-testid="ledger-error" role="alert">
          {error}
        </div>
      ) : null}

      {data ? (
        <section className="stock-ledger-summary" data-testid="ledger-summary">
          <span>入库合计：{data.summary.totalInQty}</span>
          <span>出库合计：{data.summary.totalOutQty}</span>
          <span>结存数量：{data.summary.closingQty}</span>
          <span>结存金额：{data.summary.closingAmount}</span>
        </section>
      ) : null}

      <table className="stock-ledger-table" data-testid="ledger-table">
        <thead>
          <tr>
            <th>日期</th>
            <th>单据号</th>
            <th>单据类型</th>
            <th>仓库</th>
            <th>商品</th>
            <th>单位</th>
            <th>入库</th>
            <th>出库</th>
            <th>结存数量</th>
            <th>结存金额</th>
            <th>备注</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((row) => (
              <tr key={row.id} data-testid={`ledger-row-${row.id}`}>
                <td>{row.date}</td>
                <td>{row.docNo}</td>
                <td>{row.docType}</td>
                <td>{row.warehouse}</td>
                <td>{row.productName}</td>
                <td>{row.unit}</td>
                <td>{row.inQty}</td>
                <td>{row.outQty}</td>
                <td>{row.balanceQty}</td>
                <td>{row.balanceAmount}</td>
                <td>{row.remark}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={11} data-testid="ledger-empty">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="stock-ledger-pager">
        <button
          type="button"
          data-testid="btn-prev"
          disabled={loading || page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="pager-info">
          第 {page} / {totalPages} 页
        </span>
        <button
          type="button"
          data-testid="btn-next"
          disabled={loading || page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default StockLedger;
