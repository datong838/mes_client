import * as React from 'react';

/**
 * T-N-improvementCases 跨部门改进事项（模块 TNET / 域 page）
 *
 * 同文件内分层（全部为可独立测试的纯函数）：
 * - handler：parseListQuery / parseCreateInput 负责入参校验；createHandler 负责编排与幂等
 * - service：normalizeCase / parsePage 负责响应归一、业务默认值与错误码
 * - repo：createHttpRepo 通过类型化 HTTP 客户端调用真 API（不 mock）
 *
 * 页面组件：改进事项列表 + 发起表单，可由 T-N1-shell 直接挂载。
 */

export type ImprovementStatus = 'open' | 'in_progress' | 'done' | 'cancelled';
export type ImprovementPriority = 'low' | 'medium' | 'high';

export const IMPROVEMENT_STATUSES: readonly ImprovementStatus[] = ['open', 'in_progress', 'done', 'cancelled'];
export const IMPROVEMENT_PRIORITIES: readonly ImprovementPriority[] = ['low', 'medium', 'high'];

export interface ImprovementCase {
  id: string;
  requestId: string;
  title: string;
  fromDept: string;
  toDept: string;
  owner: string;
  status: ImprovementStatus;
  priority: ImprovementPriority;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ImprovementCasePage {
  items: ImprovementCase[];
  total: number;
}

export type ErrorCode = 'E_INVALID_ARGUMENT' | 'E_NETWORK' | 'E_BAD_RESPONSE' | 'E_SERVER';

export interface ApiError {
  code: ErrorCode;
  message: string;
  details?: string[];
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: ApiError };

function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

function fail<T>(code: ErrorCode, message: string, details?: string[]): Result<T> {
  return details === undefined
    ? { ok: false, error: { code, message } }
    : { ok: false, error: { code, message, details } };
}

function isImprovementStatus(value: unknown): value is ImprovementStatus {
  return typeof value === 'string' && (IMPROVEMENT_STATUSES as readonly string[]).indexOf(value) >= 0;
}

function isImprovementPriority(value: unknown): value is ImprovementPriority {
  return typeof value === 'string' && (IMPROVEMENT_PRIORITIES as readonly string[]).indexOf(value) >= 0;
}

function isDigits(value: string): boolean {
  if (value.length === 0) return false;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 48 || code > 57) return false;
  }
  return true;
}

function isIsoDate(value: string): boolean {
  if (value.length !== 10) return false;
  if (value.charAt(4) !== '-' || value.charAt(7) !== '-') return false;
  const year = value.slice(0, 4);
  const month = value.slice(5, 7);
  const day = value.slice(8, 10);
  if (!isDigits(year) || !isDigits(month) || !isDigits(day)) return false;
  const monthNumber = Number(month);
  const dayNumber = Number(day);
  return monthNumber >= 1 && monthNumber <= 12 && dayNumber >= 1 && dayNumber <= 31;
}

/* ----------------------------- handler：入参校验 ----------------------------- */

export interface ListQuery {
  page: number;
  pageSize: number;
  status?: ImprovementStatus;
  keyword?: string;
}

export interface CreateImprovementInput {
  requestId: string;
  title: string;
  fromDept: string;
  toDept: string;
  owner: string;
  priority: ImprovementPriority;
  dueDate: string;
}

export function parseListQuery(raw: Record<string, unknown>): Result<ListQuery> {
  const details: string[] = [];

  const page = raw.page === undefined ? 1 : Number(raw.page);
  if (!Number.isInteger(page) || page < 1) {
    details.push('page 必须为大于等于 1 的整数');
  }

  const pageSize = raw.pageSize === undefined ? 10 : Number(raw.pageSize);
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    details.push('pageSize 必须为 1-100 的整数');
  }

  const statusValue = raw.status;
  const status = isImprovementStatus(statusValue) ? statusValue : undefined;
  if (statusValue !== undefined && statusValue !== '' && status === undefined) {
    details.push('status 必须为 open|in_progress|done|cancelled');
  }

  const keywordValue = raw.keyword;
  let keyword: string | undefined;
  if (typeof keywordValue === 'string') {
    const trimmed = keywordValue.trim();
    if (trimmed.length > 64) {
      details.push('keyword 长度不能超过 64');
    } else if (trimmed.length > 0) {
      keyword = trimmed;
    }
  } else if (keywordValue !== undefined && keywordValue !== '') {
    details.push('keyword 必须为字符串');
  }

  if (details.length > 0) {
    return fail('E_INVALID_ARGUMENT', '查询参数不合法', details);
  }

  const query: ListQuery = { page, pageSize };
  if (status !== undefined) query.status = status;
  if (keyword !== undefined) query.keyword = keyword;
  return ok(query);
}

export function parseCreateInput(raw: Record<string, unknown>): Result<CreateImprovementInput> {
  const details: string[] = [];

  const requestId = typeof raw.requestId === 'string' ? raw.requestId.trim() : '';
  if (requestId.length === 0 || requestId.length > 64) {
    details.push('requestId 必须为 1-64 位非空字符串');
  }

  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (title.length === 0 || title.length > 200) {
    details.push('title 必须为 1-200 位非空字符串');
  }

  const fromDept = typeof raw.fromDept === 'string' ? raw.fromDept.trim() : '';
  if (fromDept.length === 0 || fromDept.length > 64) {
    details.push('fromDept 必须为 1-64 位非空字符串');
  }

  const toDept = typeof raw.toDept === 'string' ? raw.toDept.trim() : '';
  if (toDept.length === 0 || toDept.length > 64) {
    details.push('toDept 必须为 1-64 位非空字符串');
  }

  if (fromDept.length > 0 && fromDept === toDept) {
    details.push('fromDept 与 toDept 不能相同，跨部门改进需指向不同部门');
  }

  const owner = typeof raw.owner === 'string' ? raw.owner.trim() : '';
  if (owner.length > 64) {
    details.push('owner 长度不能超过 64');
  }

  const priority = isImprovementPriority(raw.priority) ? raw.priority : 'medium';
  if (raw.priority !== undefined && !isImprovementPriority(raw.priority)) {
    details.push('priority 必须为 low|medium|high');
  }

  const dueDate = typeof raw.dueDate === 'string' ? raw.dueDate.trim() : '';
  if (dueDate.length > 0 && !isIsoDate(dueDate)) {
    details.push('dueDate 必须为 YYYY-MM-DD');
  }

  if (details.length > 0) {
    return fail('E_INVALID_ARGUMENT', '提交参数不合法', details);
  }

  return ok({ requestId, title, fromDept, toDept, owner, priority, dueDate });
}

/* ----------------------------- service：响应归一 ----------------------------- */

function normalizeCase(raw: unknown): Result<ImprovementCase> {
  if (typeof raw !== 'object' || raw === null) {
    return fail('E_BAD_RESPONSE', '改进事项数据不是对象');
  }
  const record = raw as Record<string, unknown>;

  const id = typeof record.id === 'string' ? record.id : '';
  const title = typeof record.title === 'string' ? record.title : '';
  const fromDept = typeof record.fromDept === 'string' ? record.fromDept : '';
  const toDept = typeof record.toDept === 'string' ? record.toDept : '';

  const missing: string[] = [];
  if (id === '') missing.push('id');
  if (title === '') missing.push('title');
  if (fromDept === '') missing.push('fromDept');
  if (toDept === '') missing.push('toDept');
  if (missing.length > 0) {
    return fail('E_BAD_RESPONSE', `改进事项缺少必填字段: ${missing.join(',')}`);
  }

  return ok({
    id,
    requestId: typeof record.requestId === 'string' ? record.requestId : '',
    title,
    fromDept,
    toDept,
    owner: typeof record.owner === 'string' ? record.owner : '',
    status: isImprovementStatus(record.status) ? record.status : 'open',
    priority: isImprovementPriority(record.priority) ? record.priority : 'medium',
    dueDate: typeof record.dueDate === 'string' ? record.dueDate : '',
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : '',
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : '',
  });
}

function parsePage(payload: unknown): Result<ImprovementCasePage> {
  if (typeof payload !== 'object' || payload === null) {
    return fail('E_BAD_RESPONSE', '列表响应不是对象');
  }
  const record = payload as Record<string, unknown>;
  const rawItems = record.items;
  if (!Array.isArray(rawItems)) {
    return fail('E_BAD_RESPONSE', '列表响应缺少 items 数组');
  }

  const items: ImprovementCase[] = [];
  const list: unknown[] = rawItems;
  for (const rawItem of list) {
    const normalized = normalizeCase(rawItem);
    if (!normalized.ok) return normalized;
    items.push(normalized.value);
  }

  const total =
    typeof record.total === 'number' && Number.isInteger(record.total) && record.total >= 0
      ? record.total
      : items.length;

  return ok({ items, total });
}

function parseCase(payload: unknown): Result<ImprovementCase> {
  if (typeof payload === 'object' && payload !== null && 'item' in payload) {
    return normalizeCase((payload as Record<string, unknown>).item);
  }
  return normalizeCase(payload);
}

/* ----------------------------- repo：真 API 访问 ----------------------------- */

export interface FetchResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export type FetchLike = (
  input: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<FetchResponseLike>;

export interface ImprovementCasesRepo {
  list(query: ListQuery): Promise<Result<ImprovementCasePage>>;
  create(input: CreateImprovementInput): Promise<Result<ImprovementCase>>;
}

function trimTrailingSlash(value: string): string {
  let result = value;
  while (result.length > 1 && result.charAt(result.length - 1) === '/') {
    result = result.slice(0, result.length - 1);
  }
  return result;
}

async function requestJson(
  fetchImpl: FetchLike,
  url: string,
  init: { method?: string; headers?: Record<string, string>; body?: string } | undefined,
): Promise<Result<unknown>> {
  let response: FetchResponseLike;
  try {
    response = init === undefined ? await fetchImpl(url) : await fetchImpl(url, init);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return fail('E_NETWORK', `请求失败：${message}`);
  }

  if (!response.ok) {
    return fail('E_SERVER', `服务端返回状态码 ${response.status}`);
  }

  try {
    return ok(await response.json());
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return fail('E_BAD_RESPONSE', `响应不是合法 JSON：${message}`);
  }
}

export function createHttpRepo(fetchImpl: FetchLike, baseUrl: string): ImprovementCasesRepo {
  const root = trimTrailingSlash(baseUrl);

  return {
    async list(query: ListQuery): Promise<Result<ImprovementCasePage>> {
      const params: string[] = [
        `page=${encodeURIComponent(String(query.page))}`,
        `pageSize=${encodeURIComponent(String(query.pageSize))}`,
      ];
      if (query.status !== undefined) params.push(`status=${encodeURIComponent(query.status)}`);
      if (query.keyword !== undefined) params.push(`keyword=${encodeURIComponent(query.keyword)}`);

      const payload = await requestJson(fetchImpl, `${root}/improvement-cases?${params.join('&')}`, {
        method: 'GET',
      });
      if (!payload.ok) return payload;
      return parsePage(payload.value);
    },

    async create(input: CreateImprovementInput): Promise<Result<ImprovementCase>> {
      const payload = await requestJson(fetchImpl, `${root}/improvement-cases`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!payload.ok) return payload;
      return parseCase(payload.value);
    },
  };
}

/* ----------------------------- handler：编排与幂等 ----------------------------- */

export interface ImprovementCasesHandler {
  list(raw: Record<string, unknown>): Promise<Result<ImprovementCasePage>>;
  submit(raw: Record<string, unknown>): Promise<Result<ImprovementCase>>;
}

export function createHandler(repo: ImprovementCasesRepo): ImprovementCasesHandler {
  const submitted = new Map<string, ImprovementCase>();
  const inflight = new Map<string, Promise<Result<ImprovementCase>>>();

  return {
    async list(raw: Record<string, unknown>): Promise<Result<ImprovementCasePage>> {
      const parsed = parseListQuery(raw);
      if (!parsed.ok) return parsed;
      return repo.list(parsed.value);
    },

    async submit(raw: Record<string, unknown>): Promise<Result<ImprovementCase>> {
      const parsed = parseCreateInput(raw);
      if (!parsed.ok) return parsed;

      const input = parsed.value;
      const cached = submitted.get(input.requestId);
      if (cached !== undefined) return ok(cached);

      const pending = inflight.get(input.requestId);
      if (pending !== undefined) return pending;

      const task = repo.create(input).then((result) => {
        inflight.delete(input.requestId);
        if (result.ok) submitted.set(input.requestId, result.value);
        return result;
      });
      inflight.set(input.requestId, task);
      return task;
    },
  };
}

/* ----------------------------- 默认实例与工具 ----------------------------- */

function resolveFetch(): FetchLike | undefined {
  const candidate = (globalThis as { fetch?: unknown }).fetch;
  return typeof candidate === 'function' ? (candidate as FetchLike) : undefined;
}

const fallbackFetch: FetchLike = () => Promise.reject(new Error('当前运行环境未提供 fetch 能力'));

export const improvementCasesHandler: ImprovementCasesHandler = createHandler(
  createHttpRepo(resolveFetch() ?? fallbackFetch, '/api/tnet'),
);

export function createRequestId(): string {
  const cryptoLike = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (cryptoLike !== undefined && typeof cryptoLike.randomUUID === 'function') {
    return cryptoLike.randomUUID();
  }
  const random = Math.random().toString(36).slice(2, 10);
  return `req-${Date.now().toString(36)}-${random}`;
}

/* ----------------------------- 页面组件 ----------------------------- */

const STATUS_LABELS: Record<ImprovementStatus, string> = {
  open: '待处理',
  in_progress: '处理中',
  done: '已完成',
  cancelled: '已取消',
};

const PRIORITY_LABELS: Record<ImprovementPriority, string> = {
  low: '低',
  medium: '中',
  high: '高',
};

interface FormState {
  title: string;
  fromDept: string;
  toDept: string;
  owner: string;
  priority: ImprovementPriority;
  dueDate: string;
}

const EMPTY_FORM: FormState = {
  title: '',
  fromDept: '',
  toDept: '',
  owner: '',
  priority: 'medium',
  dueDate: '',
};

export interface ImprovementCasesPageProps {
  handler?: ImprovementCasesHandler;
  defaultPageSize?: number;
}

export function ImprovementCasesPage(props: ImprovementCasesPageProps): React.ReactElement {
  const handler = props.handler ?? improvementCasesHandler;
  const pageSize = props.defaultPageSize === undefined ? 10 : props.defaultPageSize;

  const [items, setItems] = React.useState<readonly ImprovementCase[]>([]);
  const [total, setTotal] = React.useState<number>(0);
  const [page, setPage] = React.useState<number>(1);
  const [statusFilter, setStatusFilter] = React.useState<ImprovementStatus | ''>('');
  const [keyword, setKeyword] = React.useState<string>('');
  const [draftKeyword, setDraftKeyword] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<ApiError | null>(null);
  const [message, setMessage] = React.useState<string>('');
  const [submitting, setSubmitting] = React.useState<boolean>(false);
  const [issues, setIssues] = React.useState<readonly string[]>([]);
  const [form, setForm] = React.useState<FormState>(EMPTY_FORM);

  const loadPage = React.useCallback(
    async (targetPage: number): Promise<void> => {
      setLoading(true);
      setError(null);
      const query: Record<string, unknown> = { page: targetPage, pageSize };
      if (statusFilter !== '') query.status = statusFilter;
      if (keyword !== '') query.keyword = keyword;

      const result = await handler.list(query);
      if (result.ok) {
        setItems(result.value.items);
        setTotal(result.value.total);
      } else {
        setItems([]);
        setTotal(0);
        setError(result.error);
      }
      setLoading(false);
    },
    [handler, pageSize, statusFilter, keyword],
  );

  React.useEffect(() => {
    void loadPage(page);
  }, [loadPage, page]);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setMessage('');
    setIssues([]);
    setSubmitting(true);

    const result = await handler.submit({
      requestId: createRequestId(),
      title: form.title,
      fromDept: form.fromDept,
      toDept: form.toDept,
      owner: form.owner,
      priority: form.priority,
      dueDate: form.dueDate,
    });

    setSubmitting(false);
    if (result.ok) {
      setForm(EMPTY_FORM);
      setError(null);
      setMessage(`已提交改进事项：${result.value.title}（编号 ${result.value.id}）`);
      if (page === 1) {
        await loadPage(1);
      } else {
        setPage(1);
      }
    } else {
      setIssues(result.error.details ?? []);
      setError(result.error);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <section className='n-improvement-cases' data-testid='n-improvement-cases'>
      <header className='n-improvement-cases__header'>
        <h1>跨部门改进事项</h1>
        <p className='n-improvement-cases__summary'>共 {total} 条，第 {page} / {totalPages} 页</p>
      </header>

      <form
        className='n-improvement-cases__filters'
        onSubmit={(event) => {
          event.preventDefault();
          setKeyword(draftKeyword.trim());
          setPage(1);
        }}
      >
        <input
          aria-label='关键词'
          placeholder='搜索标题 / 部门'
          value={draftKeyword}
          onChange={(event) => setDraftKeyword(event.target.value)}
        />
        <select
          aria-label='状态筛选'
          value={statusFilter}
          onChange={(event) => {
            const value = event.target.value;
            setStatusFilter(isImprovementStatus(value) ? value : '');
            setPage(1);
          }}
        >
          <option value=''>全部状态</option>
          {IMPROVEMENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
        <button type='submit'>查询</button>
      </form>

      {error === null ? null : (
        <p role='alert' className='n-improvement-cases__error'>
          [{error.code}] {error.message}
        </p>
      )}

      {loading ? (
        <p className='n-improvement-cases__loading'>加载中…</p>
      ) : (
        <table className='n-improvement-cases__table'>
          <thead>
            <tr>
              <th>标题</th>
              <th>发起部门</th>
              <th>协作部门</th>
              <th>负责人</th>
              <th>优先级</th>
              <th>状态</th>
              <th>截止日期</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7}>暂无改进事项</td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id}>
                  <td>{item.title}</td>
                  <td>{item.fromDept}</td>
                  <td>{item.toDept}</td>
                  <td>{item.owner === '' ? '未指派' : item.owner}</td>
                  <td>{PRIORITY_LABELS[item.priority]}</td>
                  <td>{STATUS_LABELS[item.status]}</td>
                  <td>{item.dueDate === '' ? '—' : item.dueDate}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      <div className='n-improvement-cases__pager'>
        <button type='button' disabled={page <= 1} onClick={() => setPage(page - 1)}>
          上一页
        </button>
        <button type='button' disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
          下一页
        </button>
      </div>

      <form className='n-improvement-cases__form' onSubmit={onSubmit}>
        <h2>发起跨部门改进事项</h2>
        <label>
          标题
          <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
        </label>
        <label>
          发起部门
          <input value={form.fromDept} onChange={(event) => setForm({ ...form, fromDept: event.target.value })} />
        </label>
        <label>
          协作部门
          <input value={form.toDept} onChange={(event) => setForm({ ...form, toDept: event.target.value })} />
        </label>
        <label>
          负责人
          <input value={form.owner} onChange={(event) => setForm({ ...form, owner: event.target.value })} />
        </label>
        <label>
          优先级
          <select
            value={form.priority}
            onChange={(event) => {
              const value = event.target.value;
              setForm({ ...form, priority: isImprovementPriority(value) ? value : 'medium' });
            }}
          >
            {IMPROVEMENT_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>
        </label>
        <label>
          截止日期
          <input
            placeholder='YYYY-MM-DD'
            value={form.dueDate}
            onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
          />
        </label>
        <button type='submit' disabled={submitting}>
          {submitting ? '提交中…' : '提交'}
        </button>

        {message === '' ? null : (
          <p role='status' className='n-improvement-cases__message'>
            {message}
          </p>
        )}
        {issues.length === 0 ? null : (
          <ul className='n-improvement-cases__issues'>
            {issues.map((issue, index) => (
              <li key={`${index}-${issue}`}>{issue}</li>
            ))}
          </ul>
        )}
      </form>
    </section>
  );
}

export default ImprovementCasesPage;
