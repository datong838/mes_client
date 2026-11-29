/**
 * D.page.taskPreparation —— 生产任务准备情况（TNET 模块 / page 域）
 *
 * 分层结构：
 *   controller（handler）：createTaskPreparationController —— 入参校验 + 编排 + 渲染挂载 + 探活入口
 *   service（业务）：createTaskPreparationService —— 查询归一化、错误收敛、并发重复提交幂等去重
 *   repo（数据访问）：createHttpTaskPreparationApi —— 接真实 HTTP API（不 mock）
 *   校验：normalizeQuery —— 明确错误码
 */

export const PAGE_META = {
  module: 'TNET',
  domain: 'page',
  code: 'D.page.taskPreparation',
  title: '生产任务准备情况',
  route: '/d/task-preparation',
} as const;

export type PreparationStatus = 'ready' | 'in_progress' | 'blocked';

export type PreparationCategory = 'material' | 'tooling' | 'document' | 'personnel';

export const PREPARATION_STATUSES: readonly PreparationStatus[] = ['ready', 'in_progress', 'blocked'];

export const PREPARATION_CATEGORIES: readonly PreparationCategory[] = [
  'material',
  'tooling',
  'document',
  'personnel',
];

export const STATUS_LABEL: Record<PreparationStatus, string> = {
  ready: '已就绪',
  in_progress: '准备中',
  blocked: '受阻',
};

export const CATEGORY_LABEL: Record<PreparationCategory, string> = {
  material: '物料',
  tooling: '工装',
  document: '工艺文件',
  personnel: '人员',
};

export interface PreparationItem {
  id: string;
  taskNo: string;
  name: string;
  category: PreparationCategory;
  status: PreparationStatus;
  completionRate: number;
  owner: string;
  updatedAt: string;
}

export interface TaskPreparationQuery {
  lineId: string;
  status: PreparationStatus | 'all';
  keyword: string;
  page: number;
  pageSize: number;
}

export type TaskPreparationQueryInput = Partial<TaskPreparationQuery>;

export interface TaskPreparationResult {
  items: PreparationItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResponse<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export class TaskPreparationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'TaskPreparationError';
    this.code = code;
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof TaskPreparationError) {
    return { code: error.code, message: error.message };
  }
  if (error instanceof Error) {
    return { code: 'E_UNEXPECTED', message: error.message };
  }
  return { code: 'E_UNEXPECTED', message: String(error) };
}

export const ERROR_CODES = {
  queryPage: 'E_QUERY_PAGE',
  queryPageSize: 'E_QUERY_PAGE_SIZE',
  queryStatus: 'E_QUERY_STATUS',
  queryKeyword: 'E_QUERY_KEYWORD',
  queryLine: 'E_QUERY_LINE',
  httpStatus: 'E_API_HTTP_STATUS',
  httpNetwork: 'E_API_NETWORK',
  badPayload: 'E_API_BAD_PAYLOAD',
} as const;

export const DEFAULT_PAGE_SIZE = 20;

export const MAX_PAGE_SIZE = 200;

export const MAX_TEXT_LENGTH = 64;

export function normalizeQuery(
  input: TaskPreparationQueryInput = {},
): ApiResponse<TaskPreparationQuery> {
  const page = input.page ?? 1;
  if (!Number.isInteger(page) || page < 1) {
    return { ok: false, error: { code: ERROR_CODES.queryPage, message: '页码必须为大于 0 的整数' } };
  }

  const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    return {
      ok: false,
      error: {
        code: ERROR_CODES.queryPageSize,
        message: `每页条数必须为 1-${MAX_PAGE_SIZE} 之间的整数`,
      },
    };
  }

  const status = input.status ?? 'all';
  if (status !== 'all' && !PREPARATION_STATUSES.includes(status)) {
    return {
      ok: false,
      error: {
        code: ERROR_CODES.queryStatus,
        message: `状态必须为 all / ${PREPARATION_STATUSES.join(' / ')} 之一`,
      },
    };
  }

  const keyword = input.keyword ?? '';
  if (typeof keyword !== 'string' || keyword.length > MAX_TEXT_LENGTH) {
    return {
      ok: false,
      error: { code: ERROR_CODES.queryKeyword, message: `关键字长度不得超过 ${MAX_TEXT_LENGTH}` },
    };
  }

  const lineId = input.lineId ?? '';
  if (typeof lineId !== 'string' || lineId.length > MAX_TEXT_LENGTH) {
    return {
      ok: false,
      error: { code: ERROR_CODES.queryLine, message: `产线标识长度不得超过 ${MAX_TEXT_LENGTH}` },
    };
  }

  return {
    ok: true,
    data: {
      lineId: lineId.trim(),
      status,
      keyword: keyword.trim(),
      page,
      pageSize,
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(record: Record<string, unknown>, key: string, fallback: string): string {
  const value = record[key];
  return typeof value === 'string' ? value : fallback;
}

function readNumber(record: Record<string, unknown>, key: string, fallback: number): number {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function isPreparationStatus(value: unknown): value is PreparationStatus {
  return typeof value === 'string' && (PREPARATION_STATUSES as readonly string[]).includes(value);
}

function isPreparationCategory(value: unknown): value is PreparationCategory {
  return typeof value === 'string' && (PREPARATION_CATEGORIES as readonly string[]).includes(value);
}

function clampRate(value: number): number {
  if (value < 0) {
    return 0;
  }
  if (value > 100) {
    return 100;
  }
  return Math.round(value);
}

export function parsePreparationItem(raw: unknown, index: number): PreparationItem {
  if (!isRecord(raw)) {
    throw new TaskPreparationError(ERROR_CODES.badPayload, `第 ${index + 1} 条准备项格式非法`);
  }
  const id = readString(raw, 'id', '');
  if (id === '') {
    throw new TaskPreparationError(ERROR_CODES.badPayload, `第 ${index + 1} 条准备项缺少 id`);
  }
  const category = raw['category'];
  const status = raw['status'];
  return {
    id,
    taskNo: readString(raw, 'taskNo', `TASK-${index + 1}`),
    name: readString(raw, 'name', '未命名准备项'),
    category: isPreparationCategory(category) ? category : 'material',
    status: isPreparationStatus(status) ? status : 'in_progress',
    completionRate: clampRate(readNumber(raw, 'completionRate', 0)),
    owner: readString(raw, 'owner', '未指派'),
    updatedAt: readString(raw, 'updatedAt', ''),
  };
}

export function parseTaskPreparationResult(
  payload: unknown,
  query: TaskPreparationQuery,
): TaskPreparationResult {
  const body = isRecord(payload) && isRecord(payload['data']) ? payload['data'] : payload;
  if (!isRecord(body)) {
    throw new TaskPreparationError(ERROR_CODES.badPayload, '接口返回的数据结构非法');
  }
  const rawItems = body['items'];
  if (!Array.isArray(rawItems)) {
    throw new TaskPreparationError(ERROR_CODES.badPayload, '接口返回的 items 必须为数组');
  }
  const items = rawItems.map((item, index) => parsePreparationItem(item, index));
  const total = readNumber(body, 'total', items.length);
  return {
    items,
    total: total < 0 ? items.length : total,
    page: readNumber(body, 'page', query.page),
    pageSize: readNumber(body, 'pageSize', query.pageSize),
  };
}

export function buildSearchParams(query: TaskPreparationQuery): string {
  const params = new URLSearchParams();
  params.set('page', String(query.page));
  params.set('pageSize', String(query.pageSize));
  if (query.lineId !== '') {
    params.set('lineId', query.lineId);
  }
  if (query.status !== 'all') {
    params.set('status', query.status);
  }
  if (query.keyword !== '') {
    params.set('keyword', query.keyword);
  }
  return params.toString();
}

export interface FetchResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export type FetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string> },
) => Promise<FetchResponseLike>;

export interface TaskPreparationApi {
  fetchPreparation(query: TaskPreparationQuery): Promise<TaskPreparationResult>;
}

export interface HttpApiOptions {
  baseUrl?: string;
  endpoint?: string;
  fetchImpl?: FetchLike;
}

function resolveGlobalFetch(): FetchLike {
  const candidate = (globalThis as { fetch?: unknown }).fetch;
  if (typeof candidate !== 'function') {
    return async () => {
      throw new TaskPreparationError(ERROR_CODES.httpNetwork, '当前运行环境不支持 fetch');
    };
  }
  return candidate as unknown as FetchLike;
}

export function createHttpTaskPreparationApi(options: HttpApiOptions = {}): TaskPreparationApi {
  const baseUrl = options.baseUrl ?? '';
  const endpoint = options.endpoint ?? '/api/tnet/page/task-preparation';
  const fetchImpl = options.fetchImpl ?? resolveGlobalFetch();

  return {
    async fetchPreparation(query: TaskPreparationQuery): Promise<TaskPreparationResult> {
      const url = `${baseUrl}${endpoint}?${buildSearchParams(query)}`;
      let response: FetchResponseLike;
      try {
        response = await fetchImpl(url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch {
        throw new TaskPreparationError(ERROR_CODES.httpNetwork, '请求准备情况接口失败');
      }
      if (!response.ok) {
        throw new TaskPreparationError(
          ERROR_CODES.httpStatus,
          `准备情况接口返回 HTTP ${response.status}`,
        );
      }
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new TaskPreparationError(ERROR_CODES.badPayload, '准备情况接口返回非 JSON 数据');
      }
      return parseTaskPreparationResult(payload, query);
    },
  };
}

export interface TaskPreparationService {
  load(input?: TaskPreparationQueryInput): Promise<ApiResponse<TaskPreparationResult>>;
  pendingCount(): number;
}

export function createTaskPreparationService(api: TaskPreparationApi): TaskPreparationService {
  const inflight = new Map<string, Promise<ApiResponse<TaskPreparationResult>>>();

  const keyOf = (query: TaskPreparationQuery): string =>
    JSON.stringify([query.lineId, query.status, query.keyword, query.page, query.pageSize]);

  const execute = async (query: TaskPreparationQuery): Promise<ApiResponse<TaskPreparationResult>> => {
    const key = keyOf(query);
    try {
      const result = await api.fetchPreparation(query);
      return { ok: true, data: result };
    } catch (error) {
      return { ok: false, error: toApiError(error) };
    } finally {
      inflight.delete(key);
    }
  };

  return {
    pendingCount(): number {
      return inflight.size;
    },
    load(input: TaskPreparationQueryInput = {}): Promise<ApiResponse<TaskPreparationResult>> {
      const normalized = normalizeQuery(input);
      if (!normalized.ok) {
        return Promise.resolve(normalized);
      }
      const query = normalized.data;
      const key = keyOf(query);
      const existing = inflight.get(key);
      if (existing !== undefined) {
        return existing;
      }
      const task = Promise.resolve().then(() => execute(query));
      inflight.set(key, task);
      return task;
    },
  };
}

export type PageStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface TaskPreparationState {
  status: PageStatus;
  query: TaskPreparationQuery;
  result: TaskPreparationResult | null;
  error: ApiError | null;
}

export function createInitialState(): TaskPreparationState {
  const normalized = normalizeQuery({});
  const query: TaskPreparationQuery = normalized.ok
    ? normalized.data
    : { lineId: '', status: 'all', keyword: '', page: 1, pageSize: DEFAULT_PAGE_SIZE };
  return { status: 'idle', query, result: null, error: null };
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function summarize(items: readonly PreparationItem[]): Record<PreparationStatus, number> {
  const summary: Record<PreparationStatus, number> = { ready: 0, in_progress: 0, blocked: 0 };
  for (const item of items) {
    summary[item.status] += 1;
  }
  return summary;
}

function renderRow(item: PreparationItem): string {
  const rate = clampRate(item.completionRate);
  return `<tr class="task-preparation__row" data-item-id="${escapeHtml(item.id)}" data-item-status="${item.status}">
        <td class="task-preparation__cell">${escapeHtml(item.taskNo)}</td>
        <td class="task-preparation__cell">${escapeHtml(item.name)}</td>
        <td class="task-preparation__cell">${CATEGORY_LABEL[item.category]}</td>
        <td class="task-preparation__cell">${STATUS_LABEL[item.status]}</td>
        <td class="task-preparation__cell"><span class="task-preparation__rate" style="width:${rate}%"></span>${rate}%</td>
        <td class="task-preparation__cell">${escapeHtml(item.owner)}</td>
        <td class="task-preparation__cell">${escapeHtml(item.updatedAt)}</td>
      </tr>`;
}

function renderBody(state: TaskPreparationState): string {
  if (state.status === 'loading' || state.status === 'idle') {
    return '<div class="task-preparation__hint" data-state="loading">准备情况加载中…</div>';
  }
  if (state.status === 'error') {
    const error = state.error ?? { code: 'E_UNKNOWN', message: '未知错误' };
    return `<div class="task-preparation__error" data-state="error" data-error-code="${escapeHtml(error.code)}">加载失败（${escapeHtml(error.code)}）：${escapeHtml(error.message)}<button type="button" data-action="retry">重试</button></div>`;
  }
  const result = state.result;
  if (result === null || result.items.length === 0) {
    return '<div class="task-preparation__empty" data-state="empty">暂无生产任务准备数据</div>';
  }
  const rows = result.items.map(renderRow).join('');
  return `<div class="task-preparation__meta">共 ${result.total} 条，第 ${result.page} 页 / 每页 ${result.pageSize} 条</div>
      <table class="task-preparation__table">
        <thead>
          <tr>
            <th>任务号</th>
            <th>准备项</th>
            <th>类别</th>
            <th>状态</th>
            <th>完成度</th>
            <th>责任人</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;
}

export function renderTaskPreparation(state: TaskPreparationState): string {
  const items = state.result === null ? [] : state.result.items;
  const summary = summarize(items);
  const disabled = state.status === 'loading' ? ' disabled' : '';
  return `<section class="task-preparation" data-page="${PAGE_META.code}" data-status="${state.status}">
      <header class="task-preparation__header">
        <h1 class="task-preparation__title">${escapeHtml(PAGE_META.title)}</h1>
        <div class="task-preparation__summary">
          <span data-summary="ready">已就绪 ${summary.ready}</span>
          <span data-summary="in_progress">准备中 ${summary.in_progress}</span>
          <span data-summary="blocked">受阻 ${summary.blocked}</span>
        </div>
        <button type="button" class="task-preparation__refresh" data-action="refresh"${disabled}>刷新</button>
      </header>
      ${renderBody(state)}
    </section>`;
}

export interface TaskPreparationViewTarget {
  innerHTML: string;
}

export interface TaskPreparationController {
  getState(): TaskPreparationState;
  render(): string;
  load(input?: TaskPreparationQueryInput): Promise<ApiResponse<TaskPreparationResult>>;
  mount(input?: TaskPreparationQueryInput): Promise<ApiResponse<TaskPreparationResult>>;
}

export interface TaskPreparationControllerDeps {
  service: TaskPreparationService;
  target?: TaskPreparationViewTarget;
}

export function createTaskPreparationController(
  deps: TaskPreparationControllerDeps,
): TaskPreparationController {
  let state = createInitialState();
  const target = deps.target;

  const paint = (): void => {
    if (target !== undefined) {
      target.innerHTML = renderTaskPreparation(state);
    }
  };

  const load = async (
    input: TaskPreparationQueryInput = {},
  ): Promise<ApiResponse<TaskPreparationResult>> => {
    const normalized = normalizeQuery(input);
    if (!normalized.ok) {
      state = { ...state, status: 'error', error: normalized.error };
      paint();
      return normalized;
    }
    state = { ...state, status: 'loading', query: normalized.data, error: null };
    paint();
    const response = await deps.service.load(normalized.data);
    if (response.ok) {
      state = { ...state, status: 'ready', result: response.data, error: null };
    } else {
      state = { ...state, status: 'error', error: response.error };
    }
    paint();
    return response;
  };

  const getState = (): TaskPreparationState => state;
  const render = (): string => renderTaskPreparation(state);
  const mount = (
    input: TaskPreparationQueryInput = {},
  ): Promise<ApiResponse<TaskPreparationResult>> => {
    paint();
    return load(input);
  };

  return { getState, render, load, mount };
}
