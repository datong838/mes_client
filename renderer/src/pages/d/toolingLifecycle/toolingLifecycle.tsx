import * as React from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.toolingLifecycle（模块 TNET / 域 page）
 * 工装使用寿命、维护与受控复用 页面。
 * 页面通过类型化 HTTP 客户端请求真实接口 GET /api/tnet/tooling/lifecycle。
 */

export const TOOLING_LIFECYCLE_API_PATH = '/api/tnet/tooling/lifecycle';

/**
 * 'unlimited' = 老库没有给这付工装设设计寿命（designLife=0），
 * 服务端明确返回 status: 'UNLIMITED'。这不是「已到期」，而是「不按寿命管控」。
 */
export type LifecycleStatus = 'normal' | 'warning' | 'expired' | 'unlimited';
export type LifecycleStatusFilter = LifecycleStatus | 'all';

export type ToolingLifecycleErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NETWORK_ERROR'
  | 'HTTP_ERROR'
  | 'PARSE_ERROR'
  | 'ABORTED';

export class ToolingLifecycleError extends Error {
  readonly code: ToolingLifecycleErrorCode;
  readonly status: number | undefined;

  constructor(code: ToolingLifecycleErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'ToolingLifecycleError';
    this.code = code;
    this.status = status;
  }
}

export interface ToolingLifecycleRecord {
  id: string;
  toolingCode: string;
  toolingName: string;
  usedCount: number;
  /** 设计寿命(次)；0 = 不限（老库未设） */
  designLife: number;
  /** 剩余寿命(次)；不限或未算时为 null */
  remainingLife: number | null;
  lastMaintainedAt: string | null;
  maintenanceCount: number;
  controlledReuse: boolean;
  status: LifecycleStatus;
}

export interface ListToolingLifecycleQuery {
  keyword?: string;
  status?: LifecycleStatusFilter;
  page?: number;
  pageSize?: number;
}

export interface NormalizedListQuery {
  keyword: string;
  status: LifecycleStatusFilter;
  page: number;
  pageSize: number;
}

export interface ListToolingLifecycleResult {
  items: ToolingLifecycleRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface FetchResponseLike {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

export interface FetchInitLike {
  method?: string;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export type FetchLike = (url: string, init?: FetchInitLike) => Promise<FetchResponseLike>;

export interface ListRequestOptions {
  signal?: AbortSignal;
}

export interface ToolingLifecycleClient {
  list: (
    query?: ListToolingLifecycleQuery,
    options?: ListRequestOptions,
  ) => Promise<ListToolingLifecycleResult>;
}

export interface ToolingLifecycleClientOptions {
  fetchImpl?: FetchLike;
  baseUrl?: string;
}

/** 剩余寿命占设计寿命比例低于该阈值即视为临近寿命。 */
export const WARNING_RATIO = 0.2;

const MAX_KEYWORD_LENGTH = 64;
const MAX_PAGE_SIZE = 200;
const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;

export function computeLifecycleStatus(
  remainingLife: number | null,
  designLife: number,
): LifecycleStatus {
  // 设计寿命为 0 表示「不按寿命管控」，不能当成已到期
  if (designLife <= 0) return 'unlimited';
  if (remainingLife === null) return 'normal';
  if (remainingLife <= 0) return 'expired';
  if (remainingLife / designLife <= WARNING_RATIO) return 'warning';
  return 'normal';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLifecycleStatusFilter(value: unknown): value is LifecycleStatusFilter {
  return value === 'all' || value === 'normal' || value === 'warning' || value === 'expired';
}

function trimTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value[end - 1] === '/') {
    end -= 1;
  }
  return value.slice(0, end);
}

function readRequiredString(source: Record<string, unknown>, field: string, label: string): string {
  const value = source[field];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ToolingLifecycleError('PARSE_ERROR', label + ' 字段 ' + field + ' 必须是非空字符串');
  }
  return value;
}

function readInteger(
  source: Record<string, unknown>,
  field: string,
  label: string,
  min: number,
): number {
  const value = source[field];
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
    throw new ToolingLifecycleError(
      'PARSE_ERROR',
      label + ' 字段 ' + field + ' 必须是大于等于 ' + String(min) + ' 的整数',
    );
  }
  return value;
}

/** 校验并归一化查询参数，非法入参统一抛出 INVALID_ARGUMENT。 */
export function normalizeListQuery(query: ListToolingLifecycleQuery = {}): NormalizedListQuery {
  if (!isRecord(query)) {
    throw new ToolingLifecycleError('INVALID_ARGUMENT', '查询参数必须是对象');
  }

  const rawKeyword: unknown = query.keyword ?? '';
  if (typeof rawKeyword !== 'string') {
    throw new ToolingLifecycleError('INVALID_ARGUMENT', 'keyword 必须是字符串');
  }
  const keyword = rawKeyword.trim();
  if (keyword.length > MAX_KEYWORD_LENGTH) {
    throw new ToolingLifecycleError(
      'INVALID_ARGUMENT',
      'keyword 长度不能超过 ' + String(MAX_KEYWORD_LENGTH) + ' 个字符',
    );
  }

  const rawStatus: unknown = query.status ?? 'all';
  if (!isLifecycleStatusFilter(rawStatus)) {
    throw new ToolingLifecycleError('INVALID_ARGUMENT', 'status 只能是 all / normal / warning / expired');
  }

  const rawPage: unknown = query.page ?? DEFAULT_PAGE;
  if (typeof rawPage !== 'number' || !Number.isInteger(rawPage) || rawPage < 1) {
    throw new ToolingLifecycleError('INVALID_ARGUMENT', 'page 必须是大于等于 1 的整数');
  }

  const rawPageSize: unknown = query.pageSize ?? DEFAULT_PAGE_SIZE;
  if (
    typeof rawPageSize !== 'number' ||
    !Number.isInteger(rawPageSize) ||
    rawPageSize < 1 ||
    rawPageSize > MAX_PAGE_SIZE
  ) {
    throw new ToolingLifecycleError(
      'INVALID_ARGUMENT',
      'pageSize 必须是 1 到 ' + String(MAX_PAGE_SIZE) + ' 之间的整数',
    );
  }

  return { keyword, status: rawStatus, page: rawPage, pageSize: rawPageSize };
}

export function buildListUrl(baseUrl: string, query: NormalizedListQuery): string {
  const params = new URLSearchParams();
  if (query.keyword.length > 0) {
    params.set('keyword', query.keyword);
  }
  if (query.status !== 'all') {
    params.set('status', query.status);
  }
  params.set('page', String(query.page));
  params.set('pageSize', String(query.pageSize));
  return trimTrailingSlashes(baseUrl) + TOOLING_LIFECYCLE_API_PATH + '?' + params.toString();
}

/** 把接口返回的单条记录归一化，字段缺失或类型错误统一抛出 PARSE_ERROR。 */
export function normalizeRecord(raw: unknown, index = 0): ToolingLifecycleRecord {
  const label = '第 ' + String(index + 1) + ' 条工装寿命记录';
  if (!isRecord(raw)) {
    throw new ToolingLifecycleError('PARSE_ERROR', label + ' 不是对象');
  }
  const id = readRequiredString(raw, 'id', label);
  const toolingCode = readRequiredString(raw, 'toolingCode', label);
  const toolingName = readRequiredString(raw, 'toolingName', label);
  const usedCount = readInteger(raw, 'usedCount', label, 0);
  const designLife = readInteger(raw, 'designLife', label, 0);
  const remainingLife =
    raw.remainingLife === null || raw.remainingLife === undefined
      ? null
      : readInteger(raw, 'remainingLife', label, 0);
  const maintenanceCount = readInteger(raw, 'maintenanceCount', label, 0);
  const rawMaintainedAt = raw.lastMaintainedAt;
  const lastMaintainedAt =
    typeof rawMaintainedAt === 'string' && rawMaintainedAt.length > 0 ? rawMaintainedAt : null;

  return {
    id,
    toolingCode,
    toolingName,
    usedCount,
    designLife,
    remainingLife,
    lastMaintainedAt,
    maintenanceCount,
    controlledReuse: raw.controlledReuse === true,
    status: computeLifecycleStatus(remainingLife, designLife),
  };
}

/** 解析列表响应，兼容 { data: { items } } 与直接 { items } 两种信封。 */
export function parseListResponse(payload: unknown): ListToolingLifecycleResult {
  if (!isRecord(payload)) {
    throw new ToolingLifecycleError('PARSE_ERROR', '接口响应不是 JSON 对象');
  }
  const envelope = isRecord(payload.data) ? payload.data : payload;
  const rawItems = envelope.items;
  if (!Array.isArray(rawItems)) {
    throw new ToolingLifecycleError('PARSE_ERROR', '接口响应缺少 items 数组');
  }
  const items = rawItems.map((raw, index) => normalizeRecord(raw, index));
  const rawTotal = envelope.total;
  const rawPage = envelope.page;
  const rawPageSize = envelope.pageSize;
  return {
    items,
    total: typeof rawTotal === 'number' && Number.isFinite(rawTotal) ? rawTotal : items.length,
    page: typeof rawPage === 'number' && Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1,
    pageSize:
      typeof rawPageSize === 'number' && Number.isInteger(rawPageSize) && rawPageSize > 0
        ? rawPageSize
        : items.length,
  };
}

function isAbortError(error: unknown): boolean {
  return isRecord(error) && error.name === 'AbortError';
}

async function requestList(
  fetchImpl: FetchLike | undefined,
  url: string,
  signal: AbortSignal | undefined,
): Promise<ListToolingLifecycleResult> {
  if (fetchImpl === undefined) {
    throw new ToolingLifecycleError('NETWORK_ERROR', '当前运行环境不支持 fetch，无法访问工装寿命接口');
  }
  let response: FetchResponseLike;
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw new ToolingLifecycleError('ABORTED', '请求已取消');
    }
    throw new ToolingLifecycleError(
      'NETWORK_ERROR',
      error instanceof Error ? error.message : '网络请求失败',
    );
  }
  if (!response.ok) {
    throw new ToolingLifecycleError('HTTP_ERROR', '接口返回状态码 ' + String(response.status), response.status);
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    throw new ToolingLifecycleError(
      'PARSE_ERROR',
      error instanceof Error ? error.message : '接口响应不是合法 JSON',
    );
  }
  return parseListResponse(payload);
}

function resolveGlobalFetch(): FetchLike | undefined {
  const candidate = (globalThis as unknown as { fetch?: unknown }).fetch;
  if (typeof candidate !== 'function') return undefined;
  return candidate as unknown as FetchLike;
}

export function resolveApiBaseUrl(): string {
  const candidate = (globalThis as unknown as { __MES_API_BASE_URL__?: unknown }).__MES_API_BASE_URL__;
  if (typeof candidate === 'string' && candidate.length > 0) {
    return trimTrailingSlashes(candidate);
  }
  return '';
}

/**
 * 创建类型化客户端；相同 URL 的并发请求只发起一次真实调用（幂等去重）。
 */
export function createToolingLifecycleClient(
  options: ToolingLifecycleClientOptions = {},
): ToolingLifecycleClient {
  const fetchImpl = options.fetchImpl ?? resolveGlobalFetch();
  const baseUrl = options.baseUrl ?? resolveApiBaseUrl();
  const inflight = new Map<string, Promise<ListToolingLifecycleResult>>();

  const list = (
    query: ListToolingLifecycleQuery = {},
    listOptions: ListRequestOptions = {},
  ): Promise<ListToolingLifecycleResult> => {
    let normalized: NormalizedListQuery;
    try {
      normalized = normalizeListQuery(query);
    } catch (error) {
      return Promise.reject(error);
    }
    const url = buildListUrl(baseUrl, normalized);
    if (listOptions.signal !== undefined) {
      return requestList(fetchImpl, url, listOptions.signal);
    }
    const existing = inflight.get(url);
    if (existing !== undefined) {
      return existing;
    }
    const pending = requestList(fetchImpl, url, undefined);
    inflight.set(url, pending);
    pending.then(
      () => {
        inflight.delete(url);
      },
      () => {
        inflight.delete(url);
      },
    );
    return pending;
  };

  return { list };
}

const STATUS_LABELS: Record<LifecycleStatus, string> = {
  normal: '正常',
  warning: '临近寿命',
  expired: '已到期',
  unlimited: '不限寿命',
};

export interface ToolingLifecyclePageProps {
  client?: ToolingLifecycleClient;
  initialQuery?: ListToolingLifecycleQuery;
}

export function ToolingLifecyclePage(props: ToolingLifecyclePageProps): React.ReactElement {
  const client = React.useMemo<ToolingLifecycleClient>(
    () => (props.client !== undefined ? props.client : createToolingLifecycleClient()),
    [props.client],
  );

  const [query, setQuery] = React.useState<ListToolingLifecycleQuery>(
    props.initialQuery ?? { keyword: '', status: 'all', page: DEFAULT_PAGE, pageSize: DEFAULT_PAGE_SIZE },
  );
  const [result, setResult] = React.useState<ListToolingLifecycleResult | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [reloadToken, setReloadToken] = React.useState<number>(0);

  React.useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setErrorMessage(null);
    client
      .list(query, { signal: controller.signal })
      .then((response) => {
        if (!active) return;
        setResult(response);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ToolingLifecycleError && error.code === 'ABORTED') return;
        setErrorMessage(error instanceof Error ? error.message : String(error));
        setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [client, query, reloadToken]);

  const items = result === null ? [] : result.items;
  const total = result === null ? 0 : result.total;
  const currentPage = result === null ? (query.page ?? DEFAULT_PAGE) : result.page;
  const currentPageSize = result === null ? (query.pageSize ?? DEFAULT_PAGE_SIZE) : result.pageSize;
  const totalPages = currentPageSize > 0 ? Math.max(1, Math.ceil(total / currentPageSize)) : 1;

  const onKeywordChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const keyword = event.target.value;
    setQuery((prev) => ({ ...prev, keyword, page: 1 }));
  };

  const onStatusChange = (event: React.ChangeEvent<HTMLSelectElement>): void => {
    const status = event.target.value as LifecycleStatusFilter;
    setQuery((prev) => ({ ...prev, status, page: 1 }));
  };

  const onRefresh = (): void => {
    setReloadToken((token) => token + 1);
  };

  const onPrevPage = (): void => {
    if (currentPage <= 1) return;
    setQuery((prev) => ({ ...prev, page: currentPage - 1 }));
  };

  const onNextPage = (): void => {
    if (currentPage >= totalPages) return;
    setQuery((prev) => ({ ...prev, page: currentPage + 1 }));
  };

  const filters = React.createElement(
    'section',
    { className: 'tl-filters' },
    React.createElement(
      'label',
      { className: 'tl-field' },
      React.createElement('span', { className: 'tl-field-label' }, '关键字'),
      React.createElement('input', {
        className: 'tl-input',
        type: 'search',
        value: query.keyword ?? '',
        placeholder: '工装编码 / 工装名称',
        onChange: onKeywordChange,
      }),
    ),
    React.createElement(
      'label',
      { className: 'tl-field' },
      React.createElement('span', { className: 'tl-field-label' }, '寿命状态'),
      React.createElement(
        'select',
        { className: 'tl-select', value: query.status ?? 'all', onChange: onStatusChange },
        React.createElement('option', { value: 'all' }, '全部'),
        React.createElement('option', { value: 'normal' }, '正常'),
        React.createElement('option', { value: 'warning' }, '临近寿命'),
        React.createElement('option', { value: 'expired' }, '已到期'),
        React.createElement('option', { value: 'unlimited' }, '不限寿命'),
      ),
    ),
    React.createElement(
      'button',
      { className: 'tl-button', type: 'button', onClick: onRefresh, disabled: loading },
      loading ? '加载中…' : '刷新',
    ),
  );

  const columnTitles: ReadonlyArray<string> = [
    '工装编码',
    '工装名称',
    '使用次数',
    '设计寿命',
    '剩余寿命（需录设计寿命）',
    '维护次数',
    '受控复用',
    '寿命状态',
  ];

  const headRow = React.createElement(
    'tr',
    null,
    columnTitles.map((title) => React.createElement('th', { key: title, scope: 'col' }, title)),
  );

  const bodyRows = items.map((record) =>
    React.createElement(
      'tr',
      { key: record.id, className: 'tl-row' },
      React.createElement('td', null, record.toolingCode),
      React.createElement('td', null, record.toolingName),
      React.createElement('td', null, String(record.usedCount)),
      React.createElement('td', null, record.designLife > 0 ? String(record.designLife) : '不限'),
      React.createElement('td', null, record.remainingLife === null ? '—' : String(record.remainingLife)),
      React.createElement('td', null, String(record.maintenanceCount)),
      React.createElement('td', null, record.controlledReuse ? '允许' : '禁止'),
      React.createElement(
        'td',
        { className: 'tl-status tl-status-' + record.status },
        STATUS_LABELS[record.status],
      ),
    ),
  );

  const emptyRow = React.createElement(
    'tr',
    { className: 'tl-empty' },
    React.createElement(
      'td',
      { colSpan: columnTitles.length },
      loading ? '正在加载工装寿命数据…' : '暂无工装寿命记录',
    ),
  );

  const table = React.createElement(
    'table',
    { className: 'tl-table' },
    React.createElement('thead', null, headRow),
    React.createElement('tbody', null, items.length === 0 ? emptyRow : bodyRows),
  );

  const footer = React.createElement(
    'footer',
    { className: 'tl-footer' },
    React.createElement(
      'button',
      { className: 'tl-button', type: 'button', onClick: onPrevPage, disabled: loading || currentPage <= 1 },
      '上一页',
    ),
    React.createElement(
      'span',
      { className: 'tl-page-info' },
      '第 ' + String(currentPage) + ' / ' + String(totalPages) + ' 页',
    ),
    React.createElement(
      'button',
      { className: 'tl-button', type: 'button', onClick: onNextPage, disabled: loading || currentPage >= totalPages },
      '下一页',
    ),
  );

  return React.createElement(
    'div',
    { className: 'tl-page', id: 'tooling-lifecycle-page' },
    React.createElement(
      ProtoPage,
      {
        eyebrow: 'MD-06 / 工装使用寿命与维护',
        title: '工装使用寿命 · 维护 · 受控复用',
        hint:
          '共 ' +
          String(total) +
          ' 条工装寿命记录。寿命是「还能用多少次」，受控复用是「允许不允许再用」——两个判断，别混。',
        tabs: [
          { label: '工装寿命（本步骤）', path: '/page/tooling-lifecycle', current: true },
          { label: '模具寿命', path: '/more/mold-life' },
          { label: '模具台账', path: '/more/tooling' },
          { label: '模具处置台账', path: '/more/mold-records' },
        ],
        stepLabel: { title: '模具链', note: '建档 → 上机累计 → 维护 → 寿命判定 → 复用/退役' },
        steps: [
          { title: '建档', owner: '模具岗', state: 'done' },
          { title: '上机累计', owner: '车间', state: 'done' },
          { title: '维护', owner: '维修', state: 'done' },
          { title: '寿命判定', owner: '工程', state: 'current' },
          { title: '复用 / 退役', owner: '模具岗' },
        ],
        status: React.createElement(ProtoStatus, {
          items: [
            { label: '模具', value: `${total} 副` },
            { label: '本页已到期', value: `${items.filter((r) => r.status === 'expired').length} 条`, tone: 'amber' },
            { label: '受控复用禁止', value: `${items.filter((r) => !r.controlledReuse).length} 条`, tone: 'amber' },
          ],
        }),
        children: [
          React.createElement(ProtoSection, {
            key: 'list',
            title: '工装寿命清单',
            meta: `共 ${total} 条`,
            lead: '使用次数对设计寿命即剩余寿命。剩余寿命为「不限」的是设计上不限次数的工装；受控复用「禁止」表示即使没到期也不许再用。',
            children: [
              filters,
              errorMessage === null
                ? null
                : React.createElement('div', { key: 'err', className: 'notice', role: 'alert' }, React.createElement('span', null, errorMessage)),
              React.createElement('div', { key: 'tbl', className: 'table-scroll' }, table),
              footer,
            ],
          }),
          React.createElement(ProtoSection, {
            key: 'caliber',
            title: '这页的口径',
            bleed: false,
            meta: '2 条',
            children: [
              React.createElement(
                'p',
                { key: 'p1' },
                React.createElement('strong', null, '寿命与受控复用是两个判断。'),
                '剩余寿命够了不代表能继续用——受控复用「禁止」的工装即使没到期也不许上机，这是工程/质量的判定。',
              ),
              React.createElement(
                'p',
                { key: 'p2' },
                React.createElement('strong', null, '「不限」不是「无限」。'),
                '设计上不限次数的工装，寿命栏显示「不限」，但仍受维护与复验约束。',
              ),
            ],
          }),
        ],
      },
    ),
  );
}

export default ToolingLifecyclePage;
