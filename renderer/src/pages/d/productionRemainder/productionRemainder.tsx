import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';
import { statusLabel } from '../../../lib/statusLabel.js';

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
    <div data-testid="production-remainder-page">
      <ProtoPage
        eyebrow="PROD-07 / 生产单余量"
        title="生产单余量"
        hint={
          <>
            按生产单看计划量、完工量与剩余量。余量是「计划里有、实际还没发生」的部分——
            关余量只关没发生的，已发生的报废不能当没发生。
          </>
        }
        tabs={[
          { label: '生产单余量（本步骤）', path: '/page/production-remainder', current: true },
          { label: '生产产出汇总', path: '/production/output-summary' },
          { label: '作业令汇总', path: '/page/work-order-summary' },
          { label: '备料缺口', path: '/production/shortage-review' },
        ]}
        stepLabel={{ title: '生产链', note: '排程 → 执行 → 报工 → 余量处置 → 重排' }}
        steps={[
          { title: '排程开工', owner: '计划 / 车间', state: 'done' },
          { title: '现场执行', owner: '车间', state: 'done' },
          { title: '余量处置', owner: '计划', state: 'current' },
          { title: '重排', owner: '计划' },
          { title: '交付', owner: '发运' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '生产单', value: `${data.total} 条` },
              {
                label: '本页有剩余',
                value: `${data.rows.filter((r) => Number(r.remainderQty ?? 0) > 0).length} 条`,
                tone: 'amber',
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="余量清单"
        meta={`共 ${data.total} 条`}
        lead="剩余量 = 计划量 − 已完工量。原关闭额度与本次想关的是两个数，不能混成一句「关掉剩下的」；先关清楚，再重排。"
      >
      <div className="toolbar">
        <label htmlFor="prd-kw">搜索</label>
        <input
          id="prd-kw"
          type="text"
          placeholder="生产单号 / 产品编码 / 产品名称"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          data-testid="keyword-input"
        />
        <select
          aria-label="状态"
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
        <button type="button" onClick={handleSearch} data-testid="search-button">
          查询
        </button>
        <button type="button" onClick={() => void load()} data-testid="refresh-button">
          刷新
        </button>
      </div>

      {state === 'error' ? (
        <div className="notice" data-testid="error-message">
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {state === 'loading' ? <div data-testid="loading">加载中…</div> : null}

      <div className="table-scroll">
      <table data-testid="remainder-table">
        <thead>
          <tr>
            <th>生产单号</th>
            <th>产品编码</th>
            <th>产品名称</th>
            <th className="number">计划数量</th>
            <th className="number">已完工数量</th>
            <th className="number">剩余数量</th>
            <th>单位</th>
            <th>状态</th>
            <th>更新时间（无：派生量）</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.length === 0 && state !== 'loading' ? (
            <tr>
              <td colSpan={9} data-testid="empty-row">
                暂无数据
              </td>
            </tr>
          ) : (
            data.rows.map((row) => (
              <tr key={row.productionOrderNo} data-testid="remainder-row">
                <td>{row.productionOrderNo}</td>
                <td>{row.productCode}</td>
                <td>{row.productName}</td>
                <td className="number">{row.plannedQty}</td>
                <td className="number">{row.finishedQty}</td>
                <td className="number">{row.remainderQty}</td>
                <td>{row.unit}</td>
                <td>{statusLabel(row.status)}</td>
                <td>{row.updatedAt || '—'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      <div className="pager" role="group" aria-label="余量分页">
        <button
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
          type="button"
          onClick={handleNext}
          disabled={page >= totalPages}
          data-testid="next-button"
        >
          下一页
        </button>
      </div>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>两个数不能混。</strong> 「原关闭了多少」和「这次想关多少」是两个数。混成一句「把剩下的关掉」，就会出现重复关或关不干净。
        </p>
        <p>
          <strong>报废不算余量。</strong> 报废是已经发生的事实，不能当没发生关掉。余量只关「计划里有、实际没发生」的那部分。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ProductionRemainderPageView;
