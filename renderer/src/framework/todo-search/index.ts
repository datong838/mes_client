/**
 * T-F4-todo-search
 * 模块 TNET / 域 framework
 *
 * 待办 + 全局搜索 + 日历 的框架层聚合入口。
 * 复用原型 src/shared 与跨岗公共工作区（通过注入的 SharedBridge 访问，
 * 避免在渲染层直接耦合具体实现，便于测试与替换）。
 *
 * 分层：
 *  - handler: 入参校验 + 编排（TodoSearchHandler）
 *  - service: 业务逻辑（TodoSearchService）
 *  - repo: 数据访问（TodoSearchRepo，内存实现，可替换）
 */

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export const TodoSearchErrorCode = {
  INVALID_ARGUMENT: 'E_INVALID_ARGUMENT',
  NOT_FOUND: 'E_NOT_FOUND',
  DUPLICATE: 'E_DUPLICATE',
  UPSTREAM_FAILURE: 'E_UPSTREAM_FAILURE',
} as const;

export type TodoSearchErrorCode =
  (typeof TodoSearchErrorCode)[keyof typeof TodoSearchErrorCode];

export class TodoSearchError extends Error {
  readonly code: TodoSearchErrorCode;
  readonly details?: unknown;

  constructor(code: TodoSearchErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'TodoSearchError';
    this.code = code;
    this.details = details;
  }
}

/* ------------------------------------------------------------------ */
/* 领域模型                                                            */
/* ------------------------------------------------------------------ */

export type TodoStatus = 'open' | 'done';

export interface TodoItem {
  readonly id: string;
  readonly title: string;
  readonly status: TodoStatus;
  /** ISO-8601 日期时间，例如 2024-05-01T09:00:00.000Z */
  readonly dueAt: string | null;
  readonly tags: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateTodoInput {
  readonly id: string;
  readonly title: string;
  readonly dueAt?: string | null;
  readonly tags?: readonly string[];
}

export interface UpdateTodoInput {
  readonly id: string;
  readonly title?: string;
  readonly status?: TodoStatus;
  readonly dueAt?: string | null;
  readonly tags?: readonly string[];
}

export interface SearchHit {
  readonly kind: 'todo' | 'global';
  readonly id: string;
  readonly title: string;
  readonly score: number;
  readonly snippet: string;
}

export interface CalendarEntry {
  readonly date: string; // YYYY-MM-DD
  readonly todos: readonly TodoItem[];
}

export interface CalendarRange {
  readonly from: string; // YYYY-MM-DD
  readonly to: string; // YYYY-MM-DD
  readonly entries: readonly CalendarEntry[];
}

/* ------------------------------------------------------------------ */
/* 跨岗公共工作区 / 原型 src/shared 桥接                                */
/* ------------------------------------------------------------------ */

export interface SharedSearchRecord {
  readonly id: string;
  readonly title: string;
  readonly body?: string;
}

/**
 * 上游（T-D1-shell / T-D2-renderer-bootstrap）注入的共享能力。
 * 全局搜索与日历的公共数据均通过该桥接获取。
 */
export interface SharedBridge {
  searchGlobal(query: string, limit: number): Promise<readonly SharedSearchRecord[]>;
  now(): string;
}

/* ------------------------------------------------------------------ */
/* repo：数据访问层                                                    */
/* ------------------------------------------------------------------ */

export interface TodoSearchRepo {
  insert(item: TodoItem): Promise<void>;
  findById(id: string): Promise<TodoItem | null>;
  update(item: TodoItem): Promise<void>;
  listAll(): Promise<readonly TodoItem[]>;
}

export class InMemoryTodoSearchRepo implements TodoSearchRepo {
  private readonly store = new Map<string, TodoItem>();

  async insert(item: TodoItem): Promise<void> {
    this.store.set(item.id, item);
  }

  async findById(id: string): Promise<TodoItem | null> {
    return this.store.get(id) ?? null;
  }

  async update(item: TodoItem): Promise<void> {
    this.store.set(item.id, item);
  }

  async listAll(): Promise<readonly TodoItem[]> {
    return [...this.store.values()];
  }
}

/* ------------------------------------------------------------------ */
/* 校验工具                                                            */
/* ------------------------------------------------------------------ */

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function assertNonEmptyString(value: unknown, field: string, maxLen = 200): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TodoSearchError(
      TodoSearchErrorCode.INVALID_ARGUMENT,
      `${field} 必须为非空字符串`,
      { field },
    );
  }
  if (value.length > maxLen) {
    throw new TodoSearchError(
      TodoSearchErrorCode.INVALID_ARGUMENT,
      `${field} 长度不得超过 ${maxLen}`,
      { field, maxLen },
    );
  }
  return value;
}

function assertId(value: unknown, field = 'id'): string {
  if (typeof value !== 'string' || !ID_PATTERN.test(value)) {
    throw new TodoSearchError(
      TodoSearchErrorCode.INVALID_ARGUMENT,
      `${field} 必须匹配 ${ID_PATTERN.source}`,
      { field },
    );
  }
  return value;
}

function assertIsoDateTime(value: unknown, field: string): string {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    throw new TodoSearchError(
      TodoSearchErrorCode.INVALID_ARGUMENT,
      `${field} 必须为合法的 ISO-8601 日期时间`,
      { field },
    );
  }
  return value;
}

function assertDateOnly(value: unknown, field: string): string {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) {
    throw new TodoSearchError(
      TodoSearchErrorCode.INVALID_ARGUMENT,
      `${field} 必须为 YYYY-MM-DD 格式`,
      { field },
    );
  }
  const parsed = Date.parse(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed)) {
    throw new TodoSearchError(
      TodoSearchErrorCode.INVALID_ARGUMENT,
      `${field} 不是合法日期`,
      { field },
    );
  }
  return value;
}

function assertTags(value: unknown, field: string): readonly string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    throw new TodoSearchError(
      TodoSearchErrorCode.INVALID_ARGUMENT,
      `${field} 必须为字符串数组`,
      { field },
    );
  }
  return value.map((tag, i) => assertNonEmptyString(tag, `${field}[${i}]`, 32));
}

function assertLimit(value: unknown, field: string, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0 || value > 100) {
    throw new TodoSearchError(
      TodoSearchErrorCode.INVALID_ARGUMENT,
      `${field} 必须为 1..100 的整数`,
      { field },
    );
  }
  return value;
}

function toDateOnly(iso: string): string {
  return iso.slice(0, 10);
}

function scoreMatch(text: string, query: string): number {
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);
  if (idx < 0) return 0;
  // 前缀命中权重更高，命中越靠前分数越高
  const positionBonus = Math.max(0, 1 - idx / Math.max(1, lowerText.length));
  return 1 + positionBonus;
}

function makeSnippet(text: string, query: string, radius = 24): string {
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx < 0) return text.slice(0, radius * 2);
  const start = Math.max(0, idx - radius);
  const end = Math.min(text.length, idx + query.length + radius);
  return text.slice(start, end);
}

/* ------------------------------------------------------------------ */
/* service：业务逻辑层                                                 */
/* ------------------------------------------------------------------ */

export class TodoSearchService {
  constructor(
    private readonly repo: TodoSearchRepo,
    private readonly bridge: SharedBridge,
  ) {}

  async createTodo(input: CreateTodoInput): Promise<TodoItem> {
    const id = assertId(input.id);
    const title = assertNonEmptyString(input.title, 'title');
    const dueAt =
      input.dueAt === undefined || input.dueAt === null
        ? null
        : assertIsoDateTime(input.dueAt, 'dueAt');
    const tags = assertTags(input.tags, 'tags');

    const existing = await this.repo.findById(id);
    if (existing !== null) {
      throw new TodoSearchError(
        TodoSearchErrorCode.DUPLICATE,
        `待办已存在: ${id}`,
        { id },
      );
    }

    const now = this.bridge.now();
    const item: TodoItem = {
      id,
      title,
      status: 'open',
      dueAt,
      tags,
      createdAt: now,
      updatedAt: now,
    };
    await this.repo.insert(item);
    return item;
  }

  async updateTodo(input: UpdateTodoInput): Promise<TodoItem> {
    const id = assertId(input.id);
    const current = await this.repo.findById(id);
    if (current === null) {
      throw new TodoSearchError(TodoSearchErrorCode.NOT_FOUND, `待办不存在: ${id}`, { id });
    }

    const title =
      input.title === undefined ? current.title : assertNonEmptyString(input.title, 'title');

    let status: TodoStatus = current.status;
    if (input.status !== undefined) {
      if (input.status !== 'open' && input.status !== 'done') {
        throw new TodoSearchError(
          TodoSearchErrorCode.INVALID_ARGUMENT,
          'status 必须为 open 或 done',
          { field: 'status' },
        );
      }
      status = input.status;
    }

    const dueAt =
      input.dueAt === undefined
        ? current.dueAt
        : input.dueAt === null
          ? null
          : assertIsoDateTime(input.dueAt, 'dueAt');

    const tags = input.tags === undefined ? current.tags : assertTags(input.tags, 'tags');

    const next: TodoItem = {
      ...current,
      title,
      status,
      dueAt,
      tags,
      updatedAt: this.bridge.now(),
    };
    await this.repo.update(next);
    return next;
  }

  async listTodos(): Promise<readonly TodoItem[]> {
    const all = await this.repo.listAll();
    return [...all].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  /** 全局搜索：待办 + 共享工作区（原型 src/shared）合并排序 */
  async search(query: string, limit?: number): Promise<readonly SearchHit[]> {
    const q = assertNonEmptyString(query, 'query', 100);
    const max = assertLimit(limit, 'limit', 20);

    const todos = await this.repo.listAll();
    const todoHits: SearchHit[] = [];
    for (const todo of todos) {
      const haystack = `${todo.title} ${todo.tags.join(' ')}`;
      const score = scoreMatch(haystack, q);
      if (score > 0) {
        todoHits.push({
          kind: 'todo',
          id: todo.id,
          title: todo.title,
          score,
          snippet: makeSnippet(haystack, q),
        });
      }
    }

    let globalRecords: readonly SharedSearchRecord[];
    try {
      globalRecords = await this.bridge.searchGlobal(q, max);
    } catch (err) {
      throw new TodoSearchError(
        TodoSearchErrorCode.UPSTREAM_FAILURE,
        '共享工作区搜索失败',
        err,
      );
    }

    const globalHits: SearchHit[] = [];
    for (const record of globalRecords) {
      const haystack = `${record.title} ${record.body ?? ''}`;
      const score = scoreMatch(haystack, q);
      if (score > 0) {
        globalHits.push({
          kind: 'global',
          id: record.id,
          title: record.title,
          score,
          snippet: makeSnippet(haystack, q),
        });
      }
    }

    return [...todoHits, ...globalHits]
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
      .slice(0, max);
  }

  /** 日历视图：按 dueAt 日期聚合待办 */
  async calendar(from: string, to: string): Promise<CalendarRange> {
    const fromDate = assertDateOnly(from, 'from');
    const toDate = assertDateOnly(to, 'to');
    if (fromDate > toDate) {
      throw new TodoSearchError(
        TodoSearchErrorCode.INVALID_ARGUMENT,
        'from 不得晚于 to',
        { from: fromDate, to: toDate },
      );
    }

    const todos = await this.repo.listAll();
    const buckets = new Map<string, TodoItem[]>();
    for (const todo of todos) {
      if (todo.dueAt === null) continue;
      const day = toDateOnly(todo.dueAt);
      if (day < fromDate || day > toDate) continue;
      const bucket = buckets.get(day);
      if (bucket === undefined) {
        buckets.set(day, [todo]);
      } else {
        bucket.push(todo);
      }
    }

    const entries: CalendarEntry[] = [...buckets.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, items]) => ({
        date,
        todos: [...items].sort((a, b) => (a.dueAt ?? '').localeCompare(b.dueAt ?? '')),
      }));

    return { from: fromDate, to: toDate, entries };
  }
}

/* ------------------------------------------------------------------ */
/* handler：入参校验 + 编排                                            */
/* ------------------------------------------------------------------ */

export interface HandlerResult<T> {
  readonly ok: boolean;
  readonly data?: T;
  readonly error?: { readonly code: TodoSearchErrorCode; readonly message: string };
}

export class TodoSearchHandler {
  constructor(private readonly service: TodoSearchService) {}

  private async run<T>(fn: () => Promise<T>): Promise<HandlerResult<T>> {
    try {
      const data = await fn();
      return { ok: true, data };
    } catch (err) {
      if (err instanceof TodoSearchError) {
        return { ok: false, error: { code: err.code, message: err.message } };
      }
      return {
        ok: false,
        error: {
          code: TodoSearchErrorCode.UPSTREAM_FAILURE,
          message: err instanceof Error ? err.message : String(err),
        },
      };
    }
  }

  createTodo(input: unknown): Promise<HandlerResult<TodoItem>> {
    return this.run(() => {
      if (typeof input !== 'object' || input === null) {
        throw new TodoSearchError(
          TodoSearchErrorCode.INVALID_ARGUMENT,
          'createTodo 入参必须为对象',
        );
      }
      return this.service.createTodo(input as CreateTodoInput);
    });
  }

  updateTodo(input: unknown): Promise<HandlerResult<TodoItem>> {
    return this.run(() => {
      if (typeof input !== 'object' || input === null) {
        throw new TodoSearchError(
          TodoSearchErrorCode.INVALID_ARGUMENT,
          'updateTodo 入参必须为对象',
        );
      }
      return this.service.updateTodo(input as UpdateTodoInput);
    });
  }

  listTodos(): Promise<HandlerResult<readonly TodoItem[]>> {
    return this.run(() => this.service.listTodos());
  }

  search(query: unknown, limit?: unknown): Promise<HandlerResult<readonly SearchHit[]>> {
    return this.run(() => this.service.search(query as string, limit as number | undefined));
  }

  calendar(from: unknown, to: unknown): Promise<HandlerResult<CalendarRange>> {
    return this.run(() => this.service.calendar(from as string, to as string));
  }
}

/* ------------------------------------------------------------------ */
/* 工厂：供 T-D2-renderer-bootstrap 装配                               */
/* ------------------------------------------------------------------ */

export interface TodoSearchModule {
  readonly handler: TodoSearchHandler;
  readonly service: TodoSearchService;
  readonly repo: TodoSearchRepo;
}

export function createTodoSearchModule(options: {
  bridge: SharedBridge;
  repo?: TodoSearchRepo;
}): TodoSearchModule {
  if (options === null || typeof options !== 'object' || options.bridge === undefined) {
    throw new TodoSearchError(
      TodoSearchErrorCode.INVALID_ARGUMENT,
      'createTodoSearchModule 需要 bridge',
    );
  }
  const repo = options.repo ?? new InMemoryTodoSearchRepo();
  const service = new TodoSearchService(repo, options.bridge);
  const handler = new TodoSearchHandler(service);
  return { handler, service, repo };
}

export default createTodoSearchModule;
