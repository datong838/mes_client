/**
 * 质量异常处理跟进页面（API：D.page.qualityExceptionJourney，模块 TNET，域 page）。
 *
 * 页面通过 T-D2-api-client 提供的类型化 HTTP 客户端访问真实后端接口，不做任何 mock：
 *  - GET  /tnet/page/qualityExceptionJourney  拉取质量异常处理跟进分页数据
 *  - POST /qualityCase/close                  关闭质量异常案例（对接 T-qualityCase.close）
 *
 * 设计要点：
 * 1. 入参校验集中在 normalizeQuery / normalizeCloseInput，非法入参直接抛带错误码的 ApiError；
 * 2. 关闭案例按幂等键去重，重复提交返回同一结果；服务端 409 QUALITY_CASE_ALREADY_CLOSED 折算为幂等成功；
 * 3. 视图渲染是纯函数（返回 HTML 串），便于在 shell / workbench-home 中挂载，也便于 vitest 直接断言。
 */

export type QualityExceptionStatus = 'OPEN' | 'IN_PROGRESS' | 'CLOSED';

export interface QualityExceptionJourneyItem {
  id: string;
  caseNo: string;
  productName: string;
  batchNo: string;
  status: QualityExceptionStatus;
  inspector: string;
  updatedAt: string;
  closedAt: string | null;
}

export interface PageQuery {
  page: number;
  pageSize: number;
  status?: QualityExceptionStatus;
  keyword?: string;
}

export interface PageResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface TransportQuery {
  [key: string]: string | number | undefined;
}

export interface TransportResponse {
  status: number;
  body: unknown;
}

/** 类型化 HTTP 客户端在页面侧的最小契约（由 T-D2-api-client 适配实现）。 */
export interface QualityExceptionJourneyTransport {
  get(path: string, query?: TransportQuery): Promise<TransportResponse>;
  post(path: string, body: unknown): Promise<TransportResponse>;
}

export const API_PATHS = {
  list: '/tnet/page/qualityExceptionJourney',
  closeCase: '/qualityCase/close',
} as const;

export const PAGE_ROUTE = '/d/qualityExceptionJourney';

export const ERROR_CODES = {
  INVALID_QUERY: 'INVALID_QUERY',
  INVALID_PAYLOAD: 'INVALID_PAYLOAD',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  NETWORK_ERROR: 'NETWORK_ERROR',
  ALREADY_CLOSED: 'QUALITY_CASE_ALREADY_CLOSED',
} as const;

export const STATUS_LABELS: Record<QualityExceptionStatus, string> = {
  OPEN: '待处理',
  IN_PROGRESS: '处理中',
  CLOSED: '已关闭',
};

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 200;
const MAX_KEYWORD_LENGTH = 64;

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isQualityExceptionStatus(value: unknown): value is QualityExceptionStatus {
  return value === 'OPEN' || value === 'IN_PROGRESS' || value === 'CLOSED';
}

function requireText(value: unknown, field: string, min: number, max: number): string {
  if (typeof value !== 'string') {
    throw new ApiError(ERROR_CODES.INVALID_PAYLOAD, field + ' 必须为字符串');
  }
  const text = value.trim();
  if (text.length < min || text.length > max) {
    throw new ApiError(ERROR_CODES.INVALID_PAYLOAD, field + ' 长度必须在 ' + min + '~' + max + ' 之间');
  }
  return text;
}

/** 列表查询入参校验与归一化。 */
export function normalizeQuery(raw: unknown): PageQuery {
  if (!isRecord(raw)) {
    throw new ApiError(ERROR_CODES.INVALID_QUERY, '查询参数必须为对象');
  }

  const rawPage = raw.page === undefined || raw.page === null ? 1 : raw.page;
  if (typeof rawPage !== 'number' || !Number.isInteger(rawPage) || rawPage < 1) {
    throw new ApiError(ERROR_CODES.INVALID_QUERY, 'page 必须为大于 0 的整数');
  }

  const rawPageSize = raw.pageSize === undefined || raw.pageSize === null ? DEFAULT_PAGE_SIZE : raw.pageSize;
  if (
    typeof rawPageSize !== 'number' ||
    !Number.isInteger(rawPageSize) ||
    rawPageSize < 1 ||
    rawPageSize > MAX_PAGE_SIZE
  ) {
    throw new ApiError(ERROR_CODES.INVALID_QUERY, 'pageSize 必须为 1~' + MAX_PAGE_SIZE + ' 的整数');
  }

  const query: PageQuery = { page: rawPage, pageSize: rawPageSize };

  if (raw.status !== undefined && raw.status !== null && raw.status !== '') {
    if (!isQualityExceptionStatus(raw.status)) {
      throw new ApiError(ERROR_CODES.INVALID_QUERY, 'status 非法：' + String(raw.status));
    }
    query.status = raw.status;
  }

  if (raw.keyword !== undefined && raw.keyword !== null) {
    if (typeof raw.keyword !== 'string') {
      throw new ApiError(ERROR_CODES.INVALID_QUERY, 'keyword 必须为字符串');
    }
    const keyword = raw.keyword.trim();
    if (keyword.length > MAX_KEYWORD_LENGTH) {
      throw new ApiError(ERROR_CODES.INVALID_QUERY, 'keyword 长度不能超过 ' + MAX_KEYWORD_LENGTH);
    }
    if (keyword.length > 0) {
      query.keyword = keyword;
    }
  }

  return query;
}

export interface CloseCaseInput {
  caseId: string;
  reason: string;
  operator: string;
  idempotencyKey: string;
}

export interface CloseCaseResult {
  caseId: string;
  status: QualityExceptionStatus;
  closedAt: string | null;
  alreadyClosed: boolean;
}

/** 关闭质量案例入参校验与归一化。 */
export function normalizeCloseInput(raw: unknown): CloseCaseInput {
  if (!isRecord(raw)) {
    throw new ApiError(ERROR_CODES.INVALID_PAYLOAD, '关闭质量案例参数必须为对象');
  }
  return {
    caseId: requireText(raw.caseId, 'caseId', 1, 64),
    reason: requireText(raw.reason, 'reason', 2, 200),
    operator: requireText(raw.operator, 'operator', 1, 64),
    idempotencyKey: requireText(raw.idempotencyKey, 'idempotencyKey', 1, 128),
  };
}

function toTransportQuery(query: PageQuery): TransportQuery {
  const result: TransportQuery = { page: query.page, pageSize: query.pageSize };
  if (query.status !== undefined) {
    result.status = query.status;
  }
  if (query.keyword !== undefined) {
    result.keyword = query.keyword;
  }
  return result;
}

function toApiError(response: TransportResponse, fallbackMessage: string): ApiError {
  const body = isRecord(response.body) ? response.body : {};
  const code = typeof body.code === 'string' && body.code.length > 0 ? body.code : ERROR_CODES.INVALID_RESPONSE;
  const message =
    typeof body.message === 'string' && body.message.length > 0 ? body.message : fallbackMessage;
  return new ApiError(code, message, response.status);
}

function readPositiveInt(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : fallback;
}

function readNonNegativeInt(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : fallback;
}

function normalizeItem(value: unknown): QualityExceptionJourneyItem {
  if (!isRecord(value)) {
    throw new ApiError(ERROR_CODES.INVALID_RESPONSE, '列表项格式非法');
  }
  const id = typeof value.id === 'string' && value.id.length > 0 ? value.id : '';
  const caseNo = typeof value.caseNo === 'string' && value.caseNo.length > 0 ? value.caseNo : '';
  if (id === '' || caseNo === '') {
    throw new ApiError(ERROR_CODES.INVALID_RESPONSE, '列表项缺少 id 或 caseNo');
  }
  return {
    id,
    caseNo,
    productName: typeof value.productName === 'string' ? value.productName : '',
    batchNo: typeof value.batchNo === 'string' ? value.batchNo : '',
    status: isQualityExceptionStatus(value.status) ? value.status : 'OPEN',
    inspector: typeof value.inspector === 'string' ? value.inspector : '',
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : '',
    closedAt: typeof value.closedAt === 'string' ? value.closedAt : null,
  };
}

function normalizePage(body: unknown): PageResult<QualityExceptionJourneyItem> {
  if (!isRecord(body)) {
    throw new ApiError(ERROR_CODES.INVALID_RESPONSE, '列表响应格式非法');
  }
  if (!Array.isArray(body.items)) {
    throw new ApiError(ERROR_CODES.INVALID_RESPONSE, '列表响应缺少 items 数组');
  }
  const items = body.items.map(normalizeItem);
  return {
    items,
    page: readPositiveInt(body.page, 1),
    pageSize: readPositiveInt(body.pageSize, items.length > 0 ? items.length : DEFAULT_PAGE_SIZE),
    total: readNonNegativeInt(body.total, items.length),
  };
}

function normalizeCloseResult(caseId: string, body: unknown): CloseCaseResult {
  if (!isRecord(body)) {
    throw new ApiError(ERROR_CODES.INVALID_RESPONSE, '关闭结果格式非法');
  }
  if (!isQualityExceptionStatus(body.status)) {
    throw new ApiError(ERROR_CODES.INVALID_RESPONSE, '关闭结果 status 非法');
  }
  return {
    caseId: typeof body.caseId === 'string' && body.caseId.length > 0 ? body.caseId : caseId,
    status: body.status,
    closedAt: typeof body.closedAt === 'string' ? body.closedAt : null,
    alreadyClosed: body.alreadyClosed === true,
  };
}

/** 页面数据访问层：封装真 API 调用、校验、错误码与幂等去重。 */
export class QualityExceptionJourneyApi {
  private readonly transport: QualityExceptionJourneyTransport;
  private readonly completed = new Map<string, CloseCaseResult>();

  constructor(transport: QualityExceptionJourneyTransport) {
    this.transport = transport;
  }

  async list(rawQuery: unknown): Promise<PageResult<QualityExceptionJourneyItem>> {
    const query = normalizeQuery(rawQuery);
    const response = await this.send(() => this.transport.get(API_PATHS.list, toTransportQuery(query)));
    if (response.status < 200 || response.status >= 300) {
      throw toApiError(response, '加载质量异常跟进列表失败');
    }
    return normalizePage(response.body);
  }

  async closeCase(rawInput: unknown): Promise<CloseCaseResult> {
    const input = normalizeCloseInput(rawInput);
    const cached = this.completed.get(input.idempotencyKey);
    if (cached !== undefined) {
      return cached;
    }

    const response = await this.send(() => this.transport.post(API_PATHS.closeCase, input));

    if (response.status === 409) {
      const body = isRecord(response.body) ? response.body : {};
      if (body.code === ERROR_CODES.ALREADY_CLOSED) {
        const result: CloseCaseResult = {
          caseId: input.caseId,
          status: 'CLOSED',
          closedAt: typeof body.closedAt === 'string' ? body.closedAt : null,
          alreadyClosed: true,
        };
        this.completed.set(input.idempotencyKey, result);
        return result;
      }
    }

    if (response.status < 200 || response.status >= 300) {
      throw toApiError(response, '关闭质量案例失败');
    }

    const result = normalizeCloseResult(input.caseId, response.body);
    this.completed.set(input.idempotencyKey, result);
    return result;
  }

  private async send(run: () => Promise<TransportResponse>): Promise<TransportResponse> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError(
        ERROR_CODES.NETWORK_ERROR,
        error instanceof Error ? error.message : '网络请求失败',
      );
    }
  }
}

export interface QualityExceptionJourneySummary {
  total: number;
  open: number;
  inProgress: number;
  closed: number;
}

export interface QualityExceptionJourneyViewModel {
  query: PageQuery;
  items: QualityExceptionJourneyItem[];
  page: number;
  pageSize: number;
  total: number;
  summary: QualityExceptionJourneySummary;
}

export function buildViewModel(
  query: PageQuery,
  result: PageResult<QualityExceptionJourneyItem>,
): QualityExceptionJourneyViewModel {
  const summary: QualityExceptionJourneySummary = {
    total: result.total,
    open: 0,
    inProgress: 0,
    closed: 0,
  };
  for (const item of result.items) {
    if (item.status === 'OPEN') {
      summary.open += 1;
    } else if (item.status === 'IN_PROGRESS') {
      summary.inProgress += 1;
    } else {
      summary.closed += 1;
    }
  }
  return {
    query,
    items: result.items,
    page: result.page,
    pageSize: result.pageSize,
    total: result.total,
    summary,
  };
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}

/** 纯函数视图：输出质量异常处理跟进页面 HTML。 */
export function renderJourneyView(viewModel: QualityExceptionJourneyViewModel): string {
  const rows = viewModel.items
    .map((item) =>
      [
        '      <tr data-case-id="' + escapeHtml(item.id) + '">',
        '        <td>' + escapeHtml(item.caseNo) + '</td>',
        '        <td>' + escapeHtml(item.productName) + '</td>',
        '        <td>' + escapeHtml(item.batchNo) + '</td>',
        '        <td><span class="status status-' +
          item.status.toLowerCase() +
          '">' +
          escapeHtml(STATUS_LABELS[item.status] ?? item.status) +
          '</span></td>',
        '        <td>' + escapeHtml(item.inspector) + '</td>',
        '        <td>' + escapeHtml(item.updatedAt) + '</td>',
        '      </tr>',
      ].join('\n'),
    )
    .join('\n');

  const summaryText =
    '共 ' +
    String(viewModel.total) +
    ' 条 · 待处理 ' +
    String(viewModel.summary.open) +
    ' · 处理中 ' +
    String(viewModel.summary.inProgress) +
    ' · 已关闭 ' +
    String(viewModel.summary.closed);

  const emptyRow =
    '      <tr class="quality-exception-journey__empty"><td colspan="6">暂无质量异常跟进记录</td></tr>';

  return [
    '<section class="quality-exception-journey" data-page="' + PAGE_ROUTE + '">',
    '  <header class="quality-exception-journey__header">',
    '    <h1>质量异常处理跟进</h1>',
    '    <p class="quality-exception-journey__summary">' + summaryText + '</p>',
    '  </header>',
    '  <table class="quality-exception-journey__table">',
    '    <thead>',
    '      <tr><th>案例编号</th><th>产品</th><th>批次</th><th>状态</th><th>跟进人</th><th>更新时间</th></tr>',
    '    </thead>',
    '    <tbody>',
    rows.length > 0 ? rows : emptyRow,
    '    </tbody>',
    '  </table>',
    '</section>',
  ].join('\n');
}

export interface QualityExceptionJourneyPage {
  load(rawQuery: unknown): Promise<QualityExceptionJourneyViewModel>;
  closeCase(rawInput: unknown): Promise<CloseCaseResult>;
  render(viewModel: QualityExceptionJourneyViewModel): string;
}

/** 页面编排层：校验 + 调用 service + 产出视图模型。 */
export function createQualityExceptionJourneyPage(
  api: QualityExceptionJourneyApi,
): QualityExceptionJourneyPage {
  return {
    async load(rawQuery: unknown): Promise<QualityExceptionJourneyViewModel> {
      const query = normalizeQuery(rawQuery);
      const result = await api.list(query);
      return buildViewModel(query, result);
    },
    closeCase(rawInput: unknown): Promise<CloseCaseResult> {
      return api.closeCase(rawInput);
    },
    render(viewModel: QualityExceptionJourneyViewModel): string {
      return renderJourneyView(viewModel);
    },
  };
}

export default createQualityExceptionJourneyPage;
