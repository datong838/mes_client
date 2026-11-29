import * as React from 'react';

/* ============================== 公共类型 ============================== */

export type ReviewStatus = 'draft' | 'submitted' | 'reviewed';

export const REVIEW_STATUSES: readonly ReviewStatus[] = ['draft', 'submitted', 'reviewed'];

export const STATUS_LABELS: Record<ReviewStatus, string> = {
  draft: '草稿',
  submitted: '已提交',
  reviewed: '已复盘',
};

export interface SalesReviewItem {
  id: string;
  customerName: string;
  ownerName: string;
  period: string;
  revenue: number;
  target: number;
  completionRate: number;
  status: ReviewStatus;
  updatedAt: string;
}

export interface OverviewKpis {
  totalRevenue: number;
  totalTarget: number;
  completionRate: number;
  customerCount: number;
  reviewCount: number;
}

export interface OverviewPage {
  items: SalesReviewItem[];
  kpis: OverviewKpis;
  page: number;
  pageSize: number;
  total: number;
}

export interface OverviewQuery {
  period: string;
  keyword: string;
  status: ReviewStatus | '';
  page: number;
  pageSize: number;
}

export type ApiErrorCode = 'INVALID_ARGUMENT' | 'NETWORK_ERROR' | 'UPSTREAM_ERROR';

export interface ApiFailure {
  ok: false;
  code: ApiErrorCode;
  message: string;
}

export interface ApiSuccess<T> {
  ok: true;
  data: T;
}

export type ApiResult<T> = ApiSuccess<T> | ApiFailure;

export const SALES_REVIEW_OVERVIEW_PATH = '/api/w/sales-review-overview';
export const SALES_REVIEW_SUBMIT_PATH = '/api/w/sales-review-submit';
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const MAX_KEYWORD_LENGTH = 50;
export const DEFAULT_API_BASE_URL = '';

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function ok<T>(data: T): ApiSuccess<T> {
  return { ok: true, data };
}

export function fail(code: ApiErrorCode, message: string): ApiFailure {
  return { ok: false, code, message };
}

/* ============================== HTTP 客户端 ============================== */

export interface HttpRequestOptions {
  method?: 'GET' | 'POST';
  path: string;
  query?: Record<string, string | number | undefined | null>;
  body?: unknown;
  headers?: Record<string, string>;
}

export interface HttpClientLike {
  request<T>(options: HttpRequestOptions): Promise<T>;
}

export type HttpErrorKind = 'NETWORK' | 'HTTP' | 'UPSTREAM';

export class HttpError extends Error {
  public readonly kind: HttpErrorKind;
  public readonly status: number;

  constructor(kind: HttpErrorKind, message: string, status = 0) {
    super(message);
    this.name = 'HttpError';
    this.kind = kind;
    this.status = status;
    Object.setPrototypeOf(this, HttpError.prototype);
  }
}

export function buildQueryString(query?: Record<string, string | number | undefined | null>): string {
  if (!query) return '';
  const parts: string[] = [];
  for (const key of Object.keys(query)) {
    const value = query[key];
    if (value === undefined || value === null || value === '') continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

interface FetchResponseLike {
  ok: boolean;
  status: number;
  text(): Promise<string>;
}

type FetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<FetchResponseLike>;

/**
 * 极简类型化 HTTP 客户端（同源真接口，不 mock）。
 * 约定：后端返回 { data: T } 或直接返回 T，二者都兼容。
 */
export function createFetchHttpClient(baseUrl: string): HttpClientLike {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  return {
    async request<T>(options: HttpRequestOptions): Promise<T> {
      const scope = globalThis as unknown as { fetch?: FetchLike };
      const fetchImpl = scope.fetch;
      if (!fetchImpl) throw new HttpError('NETWORK', '当前运行环境不支持 fetch');
      const url = `${normalizedBase}${options.path}${buildQueryString(options.query)}`;
      const headers: Record<string, string> = { Accept: 'application/json', ...(options.headers ?? {}) };
      const init: { method?: string; headers?: Record<string, string>; body?: string } = {
        method: options.method ?? 'GET',
        headers,
      };
      if (options.body !== undefined) {
        init.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
        if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
      }
      let response: FetchResponseLike;
      try {
        response = await fetchImpl(url, init);
      } catch (error) {
        const message = error instanceof Error ? error.message : '网络请求失败';
        throw new HttpError('NETWORK', `请求 ${options.path} 失败：${message}`);
      }
      if (!response.ok) {
        throw new HttpError('HTTP', `请求 ${options.path} 返回 HTTP ${response.status}`, response.status);
      }
      const text = await response.text();
      if (text.trim() === '') return undefined as unknown as T;
      let parsed: unknown;
      try {
        parsed = JSON.parse(text) as unknown;
      } catch {
        throw new HttpError('UPSTREAM', `请求 ${options.path} 返回内容不是合法 JSON`);
      }
      if (typeof parsed === 'object' && parsed !== null && 'data' in (parsed as Record<string, unknown>)) {
        return (parsed as { data: T }).data;
      }
      return parsed as T;
    },
  };
}

/* ============================== 入参校验 ============================== */

export function toInteger(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

export function toNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value.trim()))) {
    return Number(value.trim());
  }
  return null;
}

export function parseOverviewQuery(raw: unknown): ApiResult<OverviewQuery> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return fail('INVALID_ARGUMENT', '查询参数必须是对象');
  }
  const input = raw as Record<string, unknown>;

  const period = input.period;
  if (typeof period !== 'string' || !PERIOD_PATTERN.test(period)) {
    return fail('INVALID_ARGUMENT', `period 必须符合 YYYY-MM 格式，收到：${String(period)}`);
  }

  const pageRaw = input.page === undefined || input.page === null ? 1 : input.page;
  const page = toInteger(pageRaw);
  if (page === null || page < 1) {
    return fail('INVALID_ARGUMENT', 'page 必须是 >= 1 的整数');
  }

  const pageSizeRaw = input.pageSize === undefined || input.pageSize === null ? DEFAULT_PAGE_SIZE : input.pageSize;
  const pageSize = toInteger(pageSizeRaw);
  if (pageSize === null || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    return fail('INVALID_ARGUMENT', `pageSize 必须是 1..${MAX_PAGE_SIZE} 的整数`);
  }

  let status: ReviewStatus | '' = '';
  if (input.status !== undefined && input.status !== null && input.status !== '') {
    if (typeof input.status !== 'string' || !REVIEW_STATUSES.includes(input.status as ReviewStatus)) {
      return fail('INVALID_ARGUMENT', `status 必须是 ${REVIEW_STATUSES.join(' / ')} 之一`);
    }
    status = input.status as ReviewStatus;
  }

  let keyword = '';
  if (input.keyword !== undefined && input.keyword !== null) {
    if (typeof input.keyword !== 'string') {
      return fail('INVALID_ARGUMENT', 'keyword 必须是字符串');
    }
    keyword = input.keyword.trim();
    if (keyword.length > MAX_KEYWORD_LENGTH) {
      return fail('INVALID_ARGUMENT', `keyword 长度不能超过 ${MAX_KEYWORD_LENGTH}`);
    }
  }

  return ok({ period, keyword, status, page, pageSize });
}

/* ============================== 响应归一化 ============================== */

function normalizeItem(raw: unknown): SalesReviewItem | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const record = raw as Record<string, unknown>;
  const id = typeof record.id === 'string' && record.id !== '' ? record.id : null;
  const customerName = typeof record.customerName === 'string' ? record.customerName : null;
  const ownerName = typeof record.ownerName === 'string' ? record.ownerName : null;
  const period = typeof record.period === 'string' ? record.period : null;
  const revenue = toNumber(record.revenue);
  const target = toNumber(record.target);
  const completionRate = toNumber(record.completionRate);
  const status =
    typeof record.status === 'string' && REVIEW_STATUSES.includes(record.status as ReviewStatus)
      ? (record.status as ReviewStatus)
      : null;
  const updatedAt = typeof record.updatedAt === 'string' ? record.updatedAt : null;
  if (
    id === null ||
    customerName === null ||
    ownerName === null ||
    period === null ||
    revenue === null ||
    target === null ||
    completionRate === null ||
    status === null ||
    updatedAt === null
  ) {
    return null;
  }
  return { id, customerName, ownerName, period, revenue, target, completionRate, status, updatedAt };
}

function normalizeKpis(raw: unknown, items: SalesReviewItem[]): OverviewKpis {
  const record = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const totalRevenue = toNumber(record.totalRevenue) ?? items.reduce((sum, item) => sum + item.revenue, 0);
  const totalTarget = toNumber(record.totalTarget) ?? items.reduce((sum, item) => sum + item.target, 0);
  const completionRate =
    toNumber(record.completionRate) ?? (totalTarget > 0 ? Math.round((totalRevenue / totalTarget) * 10000) / 100 : 0);
  const customerCount = toInteger(record.customerCount) ?? new Set(items.map((item) => item.customerName)).size;
  const reviewCount = toInteger(record.reviewCount) ?? items.length;
  return { totalRevenue, totalTarget, completionRate, customerCount, reviewCount };
}

export function normalizeOverviewPage(raw: unknown, fallback: OverviewQuery): ApiResult<OverviewPage> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return fail('UPSTREAM_ERROR', '接口返回体必须是对象');
  }
  const record = raw as Record<string, unknown>;
  if (!Array.isArray(record.items)) {
    return fail('UPSTREAM_ERROR', '接口返回体缺少 items 数组');
  }
  const items: SalesReviewItem[] = [];
  for (let index = 0; index < record.items.length; index += 1) {
    const item = normalizeItem(record.items[index]);
    if (item === null) {
      return fail('UPSTREAM_ERROR', `接口返回体 items[${index}] 字段不合法`);
    }
    items.push(item);
  }
  const page = toInteger(record.page) ?? fallback.page;
  const pageSize = toInteger(record.pageSize) ?? fallback.pageSize;
  const total = toInteger(record.total) ?? items.length;
  return ok({ items, kpis: normalizeKpis(record.kpis, items), page, pageSize, total });
}

export function toFailure(error: unknown): ApiFailure {
  if (error instanceof HttpError) {
    if (error.kind === 'NETWORK') return fail('NETWORK_ERROR', error.message);
    return fail('UPSTREAM_ERROR', error.message);
  }
  if (error instanceof Error) return fail('UPSTREAM_ERROR', error.message);
  return fail('UPSTREAM_ERROR', '未知错误');
}

/* ============================== 数据加载 ============================== */

export async function loadOverview(client: HttpClientLike, query: OverviewQuery): Promise<ApiResult<OverviewPage>> {
  const parsed = parseOverviewQuery(query as unknown);
  if (!parsed.ok) return parsed;
  const valid = parsed.data;
  try {
    const raw = await client.request<unknown>({
      method: 'GET',
      path: SALES_REVIEW_OVERVIEW_PATH,
      query: {
        period: valid.period,
        keyword: valid.keyword === '' ? undefined : valid.keyword,
        status: valid.status === '' ? undefined : valid.status,
        page: valid.page,
        pageSize: valid.pageSize,
      },
    });
    return normalizeOverviewPage(raw, valid);
  } catch (error) {
    return toFailure(error);
  }
}

/* ============================== 复盘提交（幂等） ============================== */

export interface ReviewSubmitPayload {
  reviewId: string;
  idempotencyKey: string;
  conclusion: string;
  nextActions?: string;
}

export interface ReviewSubmitResult {
  reviewId: string;
  status: ReviewStatus;
  submittedAt: string;
  idempotencyKey: string;
}

export interface ReviewSubmitter {
  submit(payload: ReviewSubmitPayload): Promise<ApiResult<ReviewSubmitResult>>;
  inFlightCount(): number;
  completedCount(): number;
}

export function validateSubmitPayload(payload: unknown): ApiResult<ReviewSubmitPayload> {
  if (typeof payload !== 'object' || payload === null) {
    return fail('INVALID_ARGUMENT', '提交内容必须是对象');
  }
  const record = payload as Record<string, unknown>;
  if (typeof record.reviewId !== 'string' || record.reviewId.trim() === '') {
    return fail('INVALID_ARGUMENT', 'reviewId 不能为空');
  }
  if (typeof record.idempotencyKey !== 'string' || record.idempotencyKey.trim() === '') {
    return fail('INVALID_ARGUMENT', 'idempotencyKey 不能为空');
  }
  if (typeof record.conclusion !== 'string' || record.conclusion.trim() === '') {
    return fail('INVALID_ARGUMENT', 'conclusion 不能为空');
  }
  if (record.conclusion.trim().length > 2000) {
    return fail('INVALID_ARGUMENT', 'conclusion 长度不能超过 2000');
  }
  if (record.nextActions !== undefined && record.nextActions !== null && typeof record.nextActions !== 'string') {
    return fail('INVALID_ARGUMENT', 'nextActions 必须是字符串');
  }
  const nextActions = typeof record.nextActions === 'string' ? record.nextActions.trim() : '';
  if (nextActions.length > 2000) {
    return fail('INVALID_ARGUMENT', 'nextActions 长度不能超过 2000');
  }
  const validated: ReviewSubmitPayload = {
    reviewId: record.reviewId.trim(),
    idempotencyKey: record.idempotencyKey.trim(),
    conclusion: record.conclusion.trim(),
  };
  if (nextActions !== '') validated.nextActions = nextActions;
  return ok(validated);
}

export function normalizeSubmitResult(raw: unknown, payload: ReviewSubmitPayload): ReviewSubmitResult {
  const record = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const status =
    typeof record.status === 'string' && REVIEW_STATUSES.includes(record.status as ReviewStatus)
      ? (record.status as ReviewStatus)
      : 'submitted';
  return {
    reviewId: typeof record.reviewId === 'string' && record.reviewId !== '' ? record.reviewId : payload.reviewId,
    status,
    submittedAt:
      typeof record.submittedAt === 'string' && record.submittedAt !== ''
        ? record.submittedAt
        : new Date().toISOString(),
    idempotencyKey:
      typeof record.idempotencyKey === 'string' && record.idempotencyKey !== ''
        ? record.idempotencyKey
        : payload.idempotencyKey,
  };
}

export function createReviewSubmitter(client: HttpClientLike): ReviewSubmitter {
  const inFlight = new Map<string, Promise<ApiResult<ReviewSubmitResult>>>();
  const completed = new Map<string, ApiResult<ReviewSubmitResult>>();

  const submit = async (payload: ReviewSubmitPayload): Promise<ApiResult<ReviewSubmitResult>> => {
    const validated = validateSubmitPayload(payload);
    if (!validated.ok) return validated;
    const data = validated.data;
    const key = `${data.reviewId}::${data.idempotencyKey}`;

    const settled = completed.get(key);
    if (settled) return settled;
    const pending = inFlight.get(key);
    if (pending) return pending;

    const task = (async (): Promise<ApiResult<ReviewSubmitResult>> => {
      try {
        const raw = await client.request<unknown>({
          method: 'POST',
          path: SALES_REVIEW_SUBMIT_PATH,
          headers: { 'Idempotency-Key': data.idempotencyKey },
          body: data,
        });
        const success = ok(normalizeSubmitResult(raw, data));
        completed.set(key, success);
        return success;
      } catch (error) {
        return toFailure(error);
      } finally {
        inFlight.delete(key);
      }
    })();

    inFlight.set(key, task);
    return task;
  };

  return {
    submit,
    inFlightCount: () => inFlight.size,
    completedCount: () => completed.size,
  };
}

/* ============================== 展示辅助 ============================== */

export function currentPeriod(date: Date = new Date()): string {
  const month = date.getMonth() + 1;
  const padded = month < 10 ? `0${month}` : String(month);
  return `${date.getFullYear()}-${padded}`;
}

export function formatMoney(value: number): string {
  return Number.isFinite(value) ? value.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) : '—';
}

export function formatPercent(value: number): string {
  return Number.isFinite(value) ? `${value.toFixed(2)}%` : '—';
}

function kpiCard(label: string, value: string, hint: string): React.ReactElement {
  return React.createElement(
    'div',
    { className: 'sales-review-overview__kpi', key: label },
    React.createElement('span', { className: 'sales-review-overview__kpi-label' }, label),
    React.createElement('strong', { className: 'sales-review-overview__kpi-value' }, value),
    React.createElement('span', { className: 'sales-review-overview__kpi-hint' }, hint),
  );
}

/* ============================== 页面组件 ============================== */

export interface SalesReviewOverviewProps {
  client?: HttpClientLike;
  initialPeriod?: string;
  pageSize?: number;
  onSelect?: (item: SalesReviewItem) => void;
}

export function SalesReviewOverview(props: SalesReviewOverviewProps): React.ReactElement {
  const pageSize = props.pageSize ?? DEFAULT_PAGE_SIZE;
  const client = React.useMemo<HttpClientLike>(
    () => props.client ?? createFetchHttpClient(DEFAULT_API_BASE_URL),
    [props.client],
  );
  const [period, setPeriod] = React.useState<string>(props.initialPeriod ?? currentPeriod());
  const [status, setStatus] = React.useState<ReviewStatus | ''>('');
  const [keyword, setKeyword] = React.useState<string>('');
  const [page, setPage] = React.useState<number>(1);
  const [reloadToken, setReloadToken] = React.useState<number>(0);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<OverviewPage | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    const parsed = parseOverviewQuery({ period, status, keyword, page, pageSize });
    if (!parsed.ok) {
      setError(parsed.message);
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }
    setLoading(true);
    setError(null);
    loadOverview(client, parsed.data)
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setData(result.data);
        } else {
          setError(result.message);
        }
        setLoading(false);
      })
      .catch((unknownError: unknown) => {
        if (cancelled) return;
        setError(unknownError instanceof Error ? unknownError.message : '加载销售复盘数据失败');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, period, status, keyword, page, pageSize, reloadToken]);

  const items = data === null ? [] : data.items;
  const kpis = data === null ? null : data.kpis;
  const total = data === null ? 0 : data.total;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return React.createElement(
    'div',
    { className: 'sales-review-overview', id: 'sales-review-overview' },
    React.createElement(
      'header',
      { className: 'sales-review-overview__header' },
      React.createElement('h1', { className: 'sales-review-overview__title' }, '销售复盘总览'),
      React.createElement(
        'p',
        { className: 'sales-review-overview__subtitle' },
        '销售与客户协同：按周期复盘目标达成、客户覆盖与下一步动作',
      ),
    ),
    React.createElement(
      'section',
      { className: 'sales-review-overview__filters' },
      React.createElement(
        'label',
        { className: 'sales-review-overview__field' },
        '周期',
        React.createElement('input', {
          type: 'month',
          value: period,
          onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
            setPeriod(event.target.value);
            setPage(1);
          },
        }),
      ),
      React.createElement(
        'label',
        { className: 'sales-review-overview__field' },
        '状态',
        React.createElement(
          'select',
          {
            value: status,
            onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
              setStatus(event.target.value as ReviewStatus | '');
              setPage(1);
            },
          },
          React.createElement('option', { value: '' }, '全部'),
          REVIEW_STATUSES.map((item) =>
            React.createElement('option', { key: item, value: item }, STATUS_LABELS[item]),
          ),
        ),
      ),
      React.createElement(
        'label',
        { className: 'sales-review-overview__field' },
        '关键字',
        React.createElement('input', {
          type: 'search',
          value: keyword,
          placeholder: '客户名称 / 负责人',
          onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
            setKeyword(event.target.value);
            setPage(1);
          },
        }),
      ),
      React.createElement(
        'button',
        {
          type: 'button',
          className: 'sales-review-overview__refresh',
          disabled: loading,
          onClick: () => setReloadToken((token) => token + 1),
        },
        loading ? '加载中…' : '刷新',
      ),
    ),
    error === null ? null : React.createElement('div', { className: 'sales-review-overview__error', role: 'alert' }, error),
    React.createElement(
      'section',
      { className: 'sales-review-overview__kpis' },
      kpiCard('总营收', kpis === null ? '—' : formatMoney(kpis.totalRevenue), `周期 ${period}`),
      kpiCard('总目标', kpis === null ? '—' : formatMoney(kpis.totalTarget), '口径：客户复盘目标'),
      kpiCard('达成率', kpis === null ? '—' : formatPercent(kpis.completionRate), '营收 / 目标'),
      kpiCard('覆盖客户', kpis === null ? '—' : String(kpis.customerCount), '去重客户数'),
      kpiCard('复盘数', kpis === null ? '—' : String(kpis.reviewCount), '本周期复盘条数'),
    ),
    React.createElement(
      'table',
      { className: 'sales-review-overview__table' },
      React.createElement(
        'thead',
        null,
        React.createElement(
          'tr',
          null,
          ['客户', '负责人', '周期', '营收', '目标', '达成率', '状态', '更新时间'].map((title) =>
            React.createElement('th', { key: title }, title),
          ),
        ),
      ),
      React.createElement(
        'tbody',
        null,
        items.length === 0
          ? React.createElement(
              'tr',
              null,
              React.createElement('td', { colSpan: 8 }, loading ? '加载中…' : '暂无数据'),
            )
          : items.map((item) =>
              React.createElement(
                'tr',
                {
                  key: item.id,
                  className: 'sales-review-overview__row',
                  onClick: props.onSelect ? () => props.onSelect?.(item) : undefined,
                },
                React.createElement('td', null, item.customerName),
                React.createElement('td', null, item.ownerName),
                React.createElement('td', null, item.period),
                React.createElement('td', null, formatMoney(item.revenue)),
                React.createElement('td', null, formatMoney(item.target)),
                React.createElement('td', null, formatPercent(item.completionRate)),
                React.createElement('td', null, STATUS_LABELS[item.status]),
                React.createElement('td', null, item.updatedAt),
              ),
            ),
      ),
    ),
    React.createElement(
      'footer',
      { className: 'sales-review-overview__pagination' },
      React.createElement(
        'button',
        { type: 'button', disabled: page <= 1 || loading, onClick: () => setPage((value) => Math.max(1, value - 1)) },
        '上一页',
      ),
      React.createElement('span', null, `第 ${page} / ${totalPages} 页 · 共 ${total} 条`),
      React.createElement(
        'button',
        { type: 'button', disabled: page >= totalPages || loading, onClick: () => setPage((value) => value + 1) },
        '下一页',
      ),
    ),
  );
}

export default SalesReviewOverview;
