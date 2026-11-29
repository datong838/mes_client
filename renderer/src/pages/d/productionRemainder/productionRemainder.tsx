import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface ProductionRemainderRow {
  productionOrderNo: string;
  productCode: string;
  productName: string;
  plannedQty: number;
  finishedQty: number;
  remainderQty: number;
  unit: string;
  status: string;
  updatedAt: string;
}

export interface ProductionRemainderQuery {
  keyword?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface ProductionRemainderPage {
  rows: ProductionRemainderRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiClient {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
}

export const PRODUCTION_REMAINDER_ENDPOINT = '/api/tnet/production-remainder';

export type LoadState = 'idle' | 'loading' | 'success' | 'error';

export interface ValidationResult {
  ok: boolean;
  code?: string;
  message?: string;
  value?: Required<Pick<ProductionRemainderQuery, 'page' | 'pageSize'>> &
    Omit<ProductionRemainderQuery, 'page' | 'pageSize'>;
}

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 200;

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

export function validateQuery(input: ProductionRemainderQuery): ValidationResult {
  if (input == null || typeof input !== 'object') {
    return { ok: false, code: 'INVALID_QUERY', message: '查询参数必须是对象' };
  }

  const rawPage = input.page;
  const rawPageSize = input.pageSize;

  if (rawPage !== undefined && rawPage !== null && !isPositiveInteger(rawPage)) {
    return { ok: false, code: 'INVALID_PAGE', message: 'page 必须是正整数' };
  }
  if (rawPageSize !== undefined && rawPageSize !== null && !isPositiveInteger(rawPageSize)) {
    return { ok: false, code: 'INVALID_PAGE_SIZE', message: 'pageSize 必须是正整数' };
  }

  const page = isPositiveInteger(rawPage) ? rawPage : DEFAULT_PAGE;
  const pageSize = isPositiveInteger(rawPageSize) ? rawPageSize : DEFAULT_PAGE_SIZE;

  if (pageSize > MAX_PAGE_SIZE) {
    return {
      ok: false,
      code: 'PAGE_SIZE_TOO_LARGE',
      message: `pageSize 不能超过 ${MAX_PAGE_SIZE}`,
    };
  }

  const keyword = typeof input.keyword === 'string' ? input.keyword.trim() : undefined;
  const status = typeof input.status === 'string' ? input.status.trim() : undefined;

  const value: Required<Pick<ProductionRemainderQuery, 'page' | 'pageSize'>> &
    Omit<ProductionRemainderQuery, 'page' | 'pageSize'> = {
    page,
    pageSize,
  };
  if (keyword !== undefined && keyword !== '') {
    value.keyword = keyword;
  }
  if (status !== undefined && status !== '') {
    value.status = status;
  }

  return { ok: true, value };
}

function toNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return 0;
}

function toText(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function normalizeRow(raw: unknown): ProductionRemainderRow {
  const source: Record<string, unknown> =
    raw != null && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    productionOrderNo: toText(source.productionOrderNo),
    productCode: toText(source.productCode),
    productName: toText(source.productName),
    plannedQty: toNumber(source.plannedQty),
    finishedQty: toNumber(source.finishedQty),
    remainderQty: toNumber(source.remainderQty),
    unit: toText(source.unit),
    status: toText(source.status),
    updatedAt: toText(source.updatedAt),
  };
}

export function normalizePage(raw: unknown): ProductionRemainderPage {
  const source: Record<string, unknown> =
    raw != null && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  const rawRows = Array.isArray(source.rows) ? source.rows : [];
  const rows = rawRows.map(normalizeRow);

  const total = toNumber(source.total);
  const page = isPositiveInteger(source.page) ? source.page : DEFAULT_PAGE;
  const pageSize = isPositiveInteger(source.pageSize) ? source.pageSize : DEFAULT_PAGE_SIZE;

  return {
    rows,
    total: total >= 0 ? total : rows.length,
    page,
    pageSize,
  };
}

export async function fetchProductionRemainder(
  client: ApiClient,
  query: ProductionRemainderQuery,
): Promise<ProductionRemainderPage> {
  const validated = validateQuery(query);
  if (!validated.ok || validated.value === undefined) {
    throw new Error(validated.message ?? '查询参数非法');
  }

  const params: Record<string, unknown> = {
    page: validated.value.page,
    pageSize: validated.value.pageSize,
  };
  if (validated.value.keyword !== undefined) {
    params.keyword = validated.value.keyword;
  }
  if (validated.value.status !== undefined) {
    params.status = validated.value.status;
  }

  const response = await client.get<unknown>(PRODUCTION_REMAINDER_ENDPOINT, params);
  return normalizePage(response);
}

export interface ProductionRemainderProps {
  apiClient: ApiClient;
  initialQuery?: ProductionRemainderQuery;
}

const STATUS_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: '', label: '全部状态' },
  { value: 'PENDING', label: '待生产' },
  { value: 'IN_PROGRESS', label: '生产中' },
  { value: 'FINISHED', label: '已完工' },
  { value: 'CLOSED', label: '已关闭' },
];

const styles = {
  container: { padding: 16, fontFamily: 'system-ui, sans-serif' } as React.CSSProperties,
  toolbar: { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 } as React.CSSProperties,
  input: { padding: '4px 8px', border: '1px solid #ccc', borderRadius: 4 } as React.CSSProperties,
  button: { padding: '4px 12px', cursor: 'pointer' } as React.CSSProperties,
  table: { width: '100%', borderCollapse: 'collapse' as const },
  th: { border: '1px solid #ddd', padding: 6, background: '#fafafa', textAlign: 'left' as const },
  td: { border: '1px solid #ddd', padding: 6 },
  error: { color: '#c0392b', marginBottom: 8 } as React.CSSProperties,
  pager: { display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 } as React.CSSProperties,
};

export function ProductionRemainderPageView(props: ProductionRemainderProps): JSX.Element {
  const { apiClient, initialQuery } = props;

  const [keyword, setKeyword] = useState<string>(initialQuery?.keyword ?? '');
  const [status, setStatus] = useState<string>(initialQuery?.status ?? '');
  const [page, setPage] = useState<number>(
    isPositiveInteger(initialQuery?.page) ? initialQuery.page : DEFAULT_PAGE,
  );
  const [pageSize] = useState<number>(
    isPositiveInteger(initialQuery?.pageSize) ? initialQuery.pageSize : DEFAULT_PAGE_SIZE,
  );

  const [data, setData] = useState<ProductionRemainderPage>({
    rows: [],
    total: 0,
    page: DEFAULT_PAGE,
    pageSize: DEFAULT_PAGE_SIZE,
  });
  const [state, setState] = useState<LoadState>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const query = useMemo<ProductionRemainderQuery>(() => {
    const q: ProductionRemainderQuery = { page, pageSize };
    if (keyword.trim() !== '') {
      q.keyword = keyword.trim();
    }
    if (status !== '') {
      q.status = status;
    }
    return q;
  }, [keyword, status, page, pageSize]);

  const load = useCallback(async (): Promise<void> => {
    const validated = validateQuery(query);
    if (!validated.ok) {
      setState('error');
      setErrorMessage(validated.message ?? '查询参数非法');
      return;
    }
    setState('loading');
    setErrorMessage('');
    try {
      const result = await fetchProductionRemainder(apiClient, query);
      setData(result);
      setState('success');
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载生产单余量失败';
      setErrorMessage(message);
      setState('error');
    }
  }, [apiClient, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = data.pageSize > 0 ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const handleSearch = useCallback((): void => {
    setPage(DEFAULT_PAGE);
  }, []);

  const handlePrev = useCallback((): void => {
    setPage((prev) => (prev > 1 ? prev - 1 : 1));
  }, []);

  const handleNext = useCallback((): void => {
    setPage((prev) => (prev < totalPages ? prev + 1 : prev));
  }, [totalPages]);

  return (
    <div style={styles.container} data-testid="production-remainder-page">
      <h2>生产单余量</h2>
      <div style={styles.toolbar}>
        <input
          style={styles.input}
          type="text"
          placeholder="生产单号 / 产品编码 / 产品名称"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          data-testid="keyword-input"
        />
        <select
          style={styles.input}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          data-testid="status-select"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button style={styles.button} type="button" onClick={handleSearch} data-testid="search-button">
          查询
        </button>
        <button style={styles.button} type="button" onClick={() => void load()} data-testid="refresh-button">
          刷新
        </button>
      </div>

      {state === 'error' ? (
        <div style={styles.error} data-testid="error-message">
          {errorMessage}
        </div>
      ) : null}

      {state === 'loading' ? <div data-testid="loading">加载中…</div> : null}

      <table style={styles.table} data-testid="remainder-table">
        <thead>
          <tr>
            <th style={styles.th}>生产单号</th>
            <th style={styles.th}>产品编码</th>
            <th style={styles.th}>产品名称</th>
            <th style={styles.th}>计划数量</th>
            <th style={styles.th}>已完工数量</th>
            <th style={styles.th}>剩余数量</th>
            <th style={styles.th}>单位</th>
            <th style={styles.th}>状态</th>
            <th style={styles.th}>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.length === 0 && state !== 'loading' ? (
            <tr>
              <td style={styles.td} colSpan={9} data-testid="empty-row">
                暂无数据
              </td>
            </tr>
          ) : (
            data.rows.map((row) => (
              <tr key={row.productionOrderNo} data-testid="remainder-row">
                <td style={styles.td}>{row.productionOrderNo}</td>
                <td style={styles.td}>{row.productCode}</td>
                <td style={styles.td}>{row.productName}</td>
                <td style={styles.td}>{row.plannedQty}</td>
                <td style={styles.td}>{row.finishedQty}</td>
                <td style={styles.td}>{row.remainderQty}</td>
                <td style={styles.td}>{row.unit}</td>
                <td style={styles.td}>{row.status}</td>
                <td style={styles.td}>{row.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div style={styles.pager}>
        <button
          style={styles.button}
          type="button"
          onClick={handlePrev}
          disabled={page <= 1}
          data-testid="prev-button"
        >
          上一页
        </button>
        <span data-testid="page-indicator">
          第 {page} / {totalPages} 页，共 {data.total} 条
        </span>
        <button
          style={styles.button}
          type="button"
          onClick={handleNext}
          disabled={page >= totalPages}
          data-testid="next-button"
        >
          下一页
        </button>
      </div>
    </div>
  );
}

export default ProductionRemainderPageView;
