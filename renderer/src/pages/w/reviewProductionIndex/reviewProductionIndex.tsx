import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

export interface ProductionExecutionRecord {
  id: string;
  orderNo: string;
  productName: string;
  lineName: string;
  status: 'pending' | 'running' | 'paused' | 'done' | 'aborted';
  plannedQty: number;
  completedQty: number;
  startedAt: string | null;
  updatedAt: string;
}

export interface ReviewProductionIndexQuery {
  keyword?: string;
  status?: ProductionExecutionRecord['status'] | 'all';
  page?: number;
  pageSize?: number;
}

export interface ReviewProductionIndexResult {
  items: ProductionExecutionRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiClientLike {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
}

export interface ReviewProductionIndexProps {
  apiClient: ApiClientLike;
  onOpenDetail?: (record: ProductionExecutionRecord) => void;
}

export type ReviewProductionIndexErrorCode =
  | 'INVALID_QUERY'
  | 'INVALID_RESPONSE'
  | 'FETCH_FAILED';

export interface ReviewProductionIndexError {
  code: ReviewProductionIndexErrorCode;
  message: string;
}

const STATUS_VALUES: ReadonlyArray<ProductionExecutionRecord['status']> = [
  'pending',
  'running',
  'paused',
  'done',
  'aborted',
];

const STATUS_LABELS: Record<ProductionExecutionRecord['status'], string> = {
  pending: '待开始',
  running: '进行中',
  paused: '已暂停',
  done: '已完成',
  aborted: '已中止',
};

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 200;
const PRODUCTION_INDEX_PATH = '/api/tnet/production-executions';

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isProductionStatus(value: unknown): value is ProductionExecutionRecord['status'] {
  return typeof value === 'string' && (STATUS_VALUES as ReadonlyArray<string>).includes(value);
}

export function validateQuery(query: ReviewProductionIndexQuery): ReviewProductionIndexError | null {
  if (query == null || typeof query !== 'object') {
    return { code: 'INVALID_QUERY', message: '查询参数不能为空' };
  }
  if (query.keyword != null && typeof query.keyword !== 'string') {
    return { code: 'INVALID_QUERY', message: 'keyword 必须为字符串' };
  }
  if (query.status != null && query.status !== 'all' && !isProductionStatus(query.status)) {
    return { code: 'INVALID_QUERY', message: 'status 取值非法' };
  }
  if (query.page != null && !isPositiveInt(query.page)) {
    return { code: 'INVALID_QUERY', message: 'page 必须为正整数' };
  }
  if (query.pageSize != null && (!isPositiveInt(query.pageSize) || query.pageSize > MAX_PAGE_SIZE)) {
    return { code: 'INVALID_QUERY', message: `pageSize 必须为 1~${MAX_PAGE_SIZE} 的整数` };
  }
  return null;
}

export function buildRequestParams(query: ReviewProductionIndexQuery): Record<string, unknown> {
  const params: Record<string, unknown> = {
    page: isPositiveInt(query.page) ? query.page : DEFAULT_PAGE,
    pageSize: isPositiveInt(query.pageSize) ? query.pageSize : DEFAULT_PAGE_SIZE,
  };
  const keyword = typeof query.keyword === 'string' ? query.keyword.trim() : '';
  if (keyword.length > 0) {
    params.keyword = keyword;
  }
  if (query.status != null && query.status !== 'all' && isProductionStatus(query.status)) {
    params.status = query.status;
  }
  return params;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseRecord(raw: unknown): ProductionExecutionRecord | null {
  if (!isRecord(raw)) {
    return null;
  }
  const id = raw.id;
  const orderNo = raw.orderNo;
  const productName = raw.productName;
  const lineName = raw.lineName;
  // 真实接口（GET production-executions）用 completed，且没有 startedAt/updatedAt 而是 lastReportedAt
  const STATUS_ALIAS: Record<string, ProductionExecutionRecord['status']> = {
    completed: 'done',
    done: 'done',
    running: 'running',
    in_progress: 'running',
    pending: 'pending',
    paused: 'paused',
    aborted: 'aborted',
    cancelled: 'aborted',
  };
  const rawStatus = typeof raw.status === 'string' ? raw.status.toLowerCase() : '';
  const status = STATUS_ALIAS[rawStatus] ?? (isProductionStatus(raw.status) ? raw.status : 'done');
  const plannedQty = raw.plannedQty;
  const completedQty = raw.completedQty;
  const startedAt = raw.startedAt === undefined ? null : raw.startedAt;
  const updatedAt =
    typeof raw.updatedAt === 'string'
      ? raw.updatedAt
      : typeof raw.lastReportedAt === 'string'
        ? raw.lastReportedAt
        : '';
  if (
    typeof id !== 'string' ||
    typeof orderNo !== 'string' ||
    typeof productName !== 'string' ||
    typeof lineName !== 'string' ||
    !isProductionStatus(status) ||
    typeof plannedQty !== 'number' ||
    typeof completedQty !== 'number' ||
    !(startedAt === null || typeof startedAt === 'string') ||
    typeof updatedAt !== 'string'
  ) {
    return null;
  }
  return {
    id,
    orderNo,
    productName,
    lineName,
    status,
    plannedQty,
    completedQty,
    startedAt,
    updatedAt,
  };
}

function parseResult(raw: unknown, fallbackPage: number, fallbackPageSize: number): ReviewProductionIndexResult {
  if (!isRecord(raw)) {
    throw new Error('响应格式非法');
  }
  const rawItems = raw.items;
  if (!Array.isArray(rawItems)) {
    throw new Error('响应 items 非法');
  }
  const items: ProductionExecutionRecord[] = [];
  for (const entry of rawItems) {
    const parsed = parseRecord(entry);
    if (parsed == null) {
      throw new Error('响应记录格式非法');
    }
    items.push(parsed);
  }
  const total = typeof raw.total === 'number' && raw.total >= 0 ? raw.total : items.length;
  const page = isPositiveInt(raw.page) ? raw.page : fallbackPage;
  const pageSize = isPositiveInt(raw.pageSize) ? raw.pageSize : fallbackPageSize;
  return { items, total, page, pageSize };
}

export async function fetchProductionIndex(
  apiClient: ApiClientLike,
  query: ReviewProductionIndexQuery,
): Promise<ReviewProductionIndexResult> {
  const invalid = validateQuery(query);
  if (invalid != null) {
    throw new Error(`${invalid.code}: ${invalid.message}`);
  }
  const params = buildRequestParams(query);
  const raw = await apiClient.get<unknown>(PRODUCTION_INDEX_PATH, params);
  const page = typeof params.page === 'number' ? params.page : DEFAULT_PAGE;
  const pageSize = typeof params.pageSize === 'number' ? params.pageSize : DEFAULT_PAGE_SIZE;
  return parseResult(raw, page, pageSize);
}

function formatDateTime(value: string | null): string {
  if (value == null || value.length === 0) {
    return '-';
  }
  return value.replace('T', ' ').replace(/\..*$/, '');
}

function progressPercent(record: ProductionExecutionRecord): number {
  if (record.plannedQty <= 0) {
    return 0;
  }
  const ratio = (record.completedQty / record.plannedQty) * 100;
  return Math.max(0, Math.min(100, Math.round(ratio)));
}

export function ReviewProductionIndex(props: ReviewProductionIndexProps): JSX.Element {
  const { apiClient, onOpenDetail } = props;
  const [keyword, setKeyword] = useState<string>('');
  const [status, setStatus] = useState<ProductionExecutionRecord['status'] | 'all'>('all');
  const [page, setPage] = useState<number>(DEFAULT_PAGE);
  const [pageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const [result, setResult] = useState<ReviewProductionIndexResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ReviewProductionIndexError | null>(null);
  const [reloadToken, setReloadToken] = useState<number>(0);

  const query = useMemo<ReviewProductionIndexQuery>(() => {
    const q: ReviewProductionIndexQuery = { page, pageSize };
    const trimmed = keyword.trim();
    if (trimmed.length > 0) {
      q.keyword = trimmed;
    }
    if (status !== 'all') {
      q.status = status;
    }
    return q;
  }, [keyword, status, page, pageSize]);

  useEffect(() => {
    let cancelled = false;
    const invalid = validateQuery(query);
    if (invalid != null) {
      setError(invalid);
      setResult(null);
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }
    setLoading(true);
    setError(null);
    fetchProductionIndex(apiClient, query)
      .then((data) => {
        if (!cancelled) {
          setResult(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : '加载失败';
          setError({ code: 'FETCH_FAILED', message });
          setResult(null);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [apiClient, query, reloadToken]);

  const handleSearch = useCallback(() => {
    setPage(DEFAULT_PAGE);
    setReloadToken((token) => token + 1);
  }, []);

  const handleReset = useCallback(() => {
    setKeyword('');
    setStatus('all');
    setPage(DEFAULT_PAGE);
    setReloadToken((token) => token + 1);
  }, []);

  const handleOpenDetail = useCallback(
    (record: ProductionExecutionRecord) => {
      if (onOpenDetail != null) {
        onOpenDetail(record);
      }
    },
    [onOpenDetail],
  );

  const total = result != null ? result.total : 0;
  const currentPage = result != null ? result.page : page;
  const currentPageSize = result != null ? result.pageSize : pageSize;
  const totalPages = currentPageSize > 0 ? Math.max(1, Math.ceil(total / currentPageSize)) : 1;
  const items = result != null ? result.items : [];

  return (
    <div className="review-production-index" data-testid="review-production-index">
      <ProtoPage
        eyebrow="REV-02 / 生产执行记录审核"
        title="生产执行记录审核"
        hint={
          <>
            工单的计划量、完成量、进度与实际状态。<strong>进度按完成量/计划量算，不等于「状态已完工」</strong>——
            100% 也可能还没终检通过。
          </>
        }
        tabs={[
          { label: '工厂走查评审', path: '/page/review-factory-walkthrough' },
          { label: '生产执行记录审核（本步骤）', path: '/page/review-production-index', current: true },
          { label: '现场观察事项', path: '/page/shop-observation' },
          { label: '本班工序卡', path: '/page/shop-floor' },
        ]}
        steps={[
          { title: '来料走查', owner: '评审组' },
          { title: '现场走查', owner: '评审组' },
          { title: '交付走查', owner: '评审组', state: 'current' },
          { title: '出结论', owner: '评审组' },
          { title: '整改闭环', owner: '责任人' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '记录', value: `${total} 条` },
              { label: '本页显示', value: `${items.length} 行` },
              { label: '当前状态筛选', value: status === 'all' ? '全部' : STATUS_LABELS[status] },
            ]}
          />
        }
      >
        <div className="toolbar">
        <input
          type="text"
          placeholder="按工单号 / 产品 / 产线搜索"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          data-testid="keyword-input"
        />
        <select
          value={status}
          onChange={(event) => {
            const next = event.target.value;
            if (next === 'all' || isProductionStatus(next)) {
              setStatus(next);
            }
          }}
          data-testid="status-select"
        >
          <option value="all">全部状态</option>
          {STATUS_VALUES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </select>
        <button type="button" onClick={handleSearch} data-testid="search-button">
          查询
        </button>
        <button type="button" onClick={handleReset} data-testid="reset-button">
          重置
        </button>
        </div>

      {loading ? <div>加载中…</div> : null}

      {error != null ? (
        <div className="notice" role="alert" data-testid="error-banner">
          <span>{error.message}</span>
        </div>
      ) : null}

        <ProtoSection
          title="工单执行记录"
          meta={`共 ${total} 条`}
          lead="看三件事：计划与完成的差、进度、状态。进度到 100% 但状态还停在「生产中」的，多半是没做终检或没报完工。"
        >
          <div className="table-scroll">
      {!loading && error == null ? (
        <table className="review-production-index__table">
          <thead>
            <tr>
              <th>工单号（完工明细无订单号）</th>
              <th>产品</th>
              <th>产线</th>
              <th>状态</th>
              <th>计划数量</th>
              <th>完成数量</th>
              <th>进度</th>
              <th>开始时间</th>
              <th>更新时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={10} className="review-production-index__empty">
                  暂无数据
                </td>
              </tr>
            ) : (
              items.map((record) => (
                <tr key={record.id} data-testid={`row-${record.id}`}>
                  <td>{record.orderNo || '来源缺失'}</td>
                  <td>{record.productName}</td>
                  <td>{record.lineName}</td>
                  <td>{STATUS_LABELS[record.status]}</td>
                  <td>{record.plannedQty}</td>
                  <td>{record.completedQty}</td>
                  <td>{progressPercent(record)}%</td>
                  <td>{formatDateTime(record.startedAt)}</td>
                  <td>{formatDateTime(record.updatedAt)}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleOpenDetail(record)}
                      data-testid={`detail-${record.id}`}
                    >
                      查看
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      ) : null}
          </div>

      <footer className="review-production-index__pager">
        <span data-testid="total-count">共 {total} 条</span>
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => setPage((prev) => Math.max(1, prev - 1))}
          data-testid="prev-page"
        >
          上一页
        </button>
        <span data-testid="page-indicator">
          {currentPage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => setPage((prev) => prev + 1)}
          data-testid="next-page"
        >
          下一页
        </button>
      </footer>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>进度不是状态。</strong> 进度 = 完成量 / 计划量，是数量口径；状态是流程口径。数量到 100% 但没终检、没报完工，状态仍是「生产中」。
          </p>
          <p>
            <strong>超产要单独看。</strong> 完成量大于计划量是超产还是数量填错，要在明细里确认。直接按 100% 截断会把超产藏掉。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ReviewProductionIndex;
