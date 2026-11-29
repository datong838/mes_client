/**
 * T-F1-workbench-home
 * 我的工作首页 + 动作条 + 工作区会话
 *
 * 复用原型 src/shared 的跨岗公共工作区概念：
 *  - 工作首页（WorkbenchHome）：聚合当前用户的待办/动作/会话
 *  - 动作条（ActionBar）：首页顶部可执行动作集合
 *  - 工作区会话（WorkspaceSession）：跨岗公共工作区的会话状态
 *
 * 分层：handler（入参校验 + 编排） / service（业务） / repo（数据访问）
 * 全部合并在本文件内，但保持明确的输入校验与错误码。
 */

/* ------------------------------------------------------------------ */
/* 错误码与错误类型                                                     */
/* ------------------------------------------------------------------ */

export const WorkbenchErrorCode = {
  INVALID_INPUT: 'WORKBENCH_INVALID_INPUT',
  UNAUTHORIZED: 'WORKBENCH_UNAUTHORIZED',
  NOT_FOUND: 'WORKBENCH_NOT_FOUND',
  DUPLICATE_ACTION: 'WORKBENCH_DUPLICATE_ACTION',
  DUPLICATE_SESSION: 'WORKBENCH_DUPLICATE_SESSION',
  INTERNAL: 'WORKBENCH_INTERNAL',
} as const;

export type WorkbenchErrorCode =
  (typeof WorkbenchErrorCode)[keyof typeof WorkbenchErrorCode];

export class WorkbenchError extends Error {
  readonly code: WorkbenchErrorCode;
  readonly details?: unknown;

  constructor(code: WorkbenchErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'WorkbenchError';
    this.code = code;
    this.details = details;
  }
}

/* ------------------------------------------------------------------ */
/* 领域模型                                                             */
/* ------------------------------------------------------------------ */

export interface WorkbenchAction {
  /** 动作唯一键（幂等键） */
  readonly id: string;
  readonly label: string;
  /** 动作所属岗位域，例如 'TNET' */
  readonly domain: string;
  /** 目标路由（前端可跳转） */
  readonly route: string;
  readonly enabled: boolean;
}

export interface WorkbenchTodo {
  readonly id: string;
  readonly title: string;
  readonly domain: string;
  readonly dueAt: string | null;
  readonly done: boolean;
}

export interface WorkspaceSession {
  /** 会话唯一键（幂等键） */
  readonly sessionId: string;
  /** 跨岗公共工作区标识 */
  readonly workspaceId: string;
  readonly title: string;
  readonly participants: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface WorkbenchHome {
  readonly userId: string;
  readonly actions: readonly WorkbenchAction[];
  readonly todos: readonly WorkbenchTodo[];
  readonly sessions: readonly WorkspaceSession[];
  readonly generatedAt: string;
}

/* ------------------------------------------------------------------ */
/* 输入类型                                                             */
/* ------------------------------------------------------------------ */

export interface GetHomeInput {
  readonly userId: string;
}

export interface AddActionInput {
  readonly userId: string;
  readonly action: WorkbenchAction;
}

export interface OpenSessionInput {
  readonly userId: string;
  readonly session: WorkspaceSession;
}

/* ------------------------------------------------------------------ */
/* 校验工具                                                             */
/* ------------------------------------------------------------------ */

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function assertUserId(userId: unknown): asserts userId is string {
  if (!isNonEmptyString(userId)) {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'userId 必须为非空字符串',
      { field: 'userId' },
    );
  }
}

function assertAction(action: unknown): asserts action is WorkbenchAction {
  if (typeof action !== 'object' || action === null) {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'action 必须为对象',
      { field: 'action' },
    );
  }
  const a = action as Record<string, unknown>;
  if (!isNonEmptyString(a.id)) {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'action.id 必须为非空字符串',
      { field: 'action.id' },
    );
  }
  if (!isNonEmptyString(a.label)) {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'action.label 必须为非空字符串',
      { field: 'action.label' },
    );
  }
  if (!isNonEmptyString(a.domain)) {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'action.domain 必须为非空字符串',
      { field: 'action.domain' },
    );
  }
  if (!isNonEmptyString(a.route)) {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'action.route 必须为非空字符串',
      { field: 'action.route' },
    );
  }
  if (typeof a.enabled !== 'boolean') {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'action.enabled 必须为布尔值',
      { field: 'action.enabled' },
    );
  }
}

function assertSession(session: unknown): asserts session is WorkspaceSession {
  if (typeof session !== 'object' || session === null) {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'session 必须为对象',
      { field: 'session' },
    );
  }
  const s = session as Record<string, unknown>;
  if (!isNonEmptyString(s.sessionId)) {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'session.sessionId 必须为非空字符串',
      { field: 'session.sessionId' },
    );
  }
  if (!isNonEmptyString(s.workspaceId)) {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'session.workspaceId 必须为非空字符串',
      { field: 'session.workspaceId' },
    );
  }
  if (!isNonEmptyString(s.title)) {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'session.title 必须为非空字符串',
      { field: 'session.title' },
    );
  }
  if (!Array.isArray(s.participants)) {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'session.participants 必须为数组',
      { field: 'session.participants' },
    );
  }
  for (const p of s.participants) {
    if (!isNonEmptyString(p)) {
      throw new WorkbenchError(
        WorkbenchErrorCode.INVALID_INPUT,
        'session.participants 元素必须为非空字符串',
        { field: 'session.participants' },
      );
    }
  }
  if (!isNonEmptyString(s.createdAt)) {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'session.createdAt 必须为非空字符串',
      { field: 'session.createdAt' },
    );
  }
  if (!isNonEmptyString(s.updatedAt)) {
    throw new WorkbenchError(
      WorkbenchErrorCode.INVALID_INPUT,
      'session.updatedAt 必须为非空字符串',
      { field: 'session.updatedAt' },
    );
  }
}

/* ------------------------------------------------------------------ */
/* repo：内存数据访问（按 userId 隔离）                                  */
/* ------------------------------------------------------------------ */

interface UserBucket {
  actions: Map<string, WorkbenchAction>;
  todos: Map<string, WorkbenchTodo>;
  sessions: Map<string, WorkspaceSession>;
}

export class WorkbenchRepo {
  private readonly buckets = new Map<string, UserBucket>();

  private bucket(userId: string): UserBucket {
    let b = this.buckets.get(userId);
    if (!b) {
      b = {
        actions: new Map(),
        todos: new Map(),
        sessions: new Map(),
      };
      this.buckets.set(userId, b);
    }
    return b;
  }

  listActions(userId: string): WorkbenchAction[] {
    return [...this.bucket(userId).actions.values()];
  }

  getAction(userId: string, actionId: string): WorkbenchAction | undefined {
    return this.bucket(userId).actions.get(actionId);
  }

  saveAction(userId: string, action: WorkbenchAction): void {
    this.bucket(userId).actions.set(action.id, action);
  }

  listTodos(userId: string): WorkbenchTodo[] {
    return [...this.bucket(userId).todos.values()];
  }

  saveTodo(userId: string, todo: WorkbenchTodo): void {
    this.bucket(userId).todos.set(todo.id, todo);
  }

  listSessions(userId: string): WorkspaceSession[] {
    return [...this.bucket(userId).sessions.values()];
  }

  getSession(userId: string, sessionId: string): WorkspaceSession | undefined {
    return this.bucket(userId).sessions.get(sessionId);
  }

  saveSession(userId: string, session: WorkspaceSession): void {
    this.bucket(userId).sessions.set(session.sessionId, session);
  }
}

/* ------------------------------------------------------------------ */
/* service：业务逻辑                                                     */
/* ------------------------------------------------------------------ */

export interface Clock {
  now(): Date;
}

const systemClock: Clock = { now: () => new Date() };

export class WorkbenchService {
  constructor(
    private readonly repo: WorkbenchRepo,
    private readonly clock: Clock = systemClock,
  ) {}

  getHome(userId: string): WorkbenchHome {
    const actions = this.repo
      .listActions(userId)
      .slice()
      .sort((a, b) => a.id.localeCompare(b.id));
    const todos = this.repo
      .listTodos(userId)
      .slice()
      .sort((a, b) => a.id.localeCompare(b.id));
    const sessions = this.repo
      .listSessions(userId)
      .slice()
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    return {
      userId,
      actions,
      todos,
      sessions,
      generatedAt: this.clock.now().toISOString(),
    };
  }

  addAction(userId: string, action: WorkbenchAction): WorkbenchAction {
    const existing = this.repo.getAction(userId, action.id);
    if (existing) {
      // 幂等：同 id 且内容一致视为重复提交，直接返回已存在项
      if (
        existing.label === action.label &&
        existing.domain === action.domain &&
        existing.route === action.route &&
        existing.enabled === action.enabled
      ) {
        return existing;
      }
      throw new WorkbenchError(
        WorkbenchErrorCode.DUPLICATE_ACTION,
        `动作已存在且内容不一致: ${action.id}`,
        { actionId: action.id },
      );
    }
    this.repo.saveAction(userId, action);
    return action;
  }

  openSession(userId: string, session: WorkspaceSession): WorkspaceSession {
    const existing = this.repo.getSession(userId, session.sessionId);
    if (existing) {
      // 幂等：同 sessionId 重复打开，返回已存在会话
      return existing;
    }
    this.repo.saveSession(userId, session);
    return session;
  }

  addTodo(userId: string, todo: WorkbenchTodo): WorkbenchTodo {
    const existing = this.repo.listTodos(userId).find((t) => t.id === todo.id);
    if (existing) {
      return existing;
    }
    this.repo.saveTodo(userId, todo);
    return todo;
  }
}

/* ------------------------------------------------------------------ */
/* handler：入参校验 + 编排                                             */
/* ------------------------------------------------------------------ */

export interface HandlerResult<T> {
  readonly ok: boolean;
  readonly data?: T;
  readonly error?: { code: WorkbenchErrorCode; message: string; details?: unknown };
}

function toResult<T>(fn: () => T): HandlerResult<T> {
  try {
    return { ok: true, data: fn() };
  } catch (err) {
    if (err instanceof WorkbenchError) {
      return {
        ok: false,
        error: { code: err.code, message: err.message, details: err.details },
      };
    }
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: { code: WorkbenchErrorCode.INTERNAL, message },
    };
  }
}

export class WorkbenchHandler {
  constructor(private readonly service: WorkbenchService) {}

  /** F.workbench-home：获取我的工作首页 */
  getHome(input: GetHomeInput): HandlerResult<WorkbenchHome> {
    return toResult(() => {
      assertUserId(input?.userId);
      return this.service.getHome(input.userId);
    });
  }

  /** 动作条：新增动作（幂等） */
  addAction(input: AddActionInput): HandlerResult<WorkbenchAction> {
    return toResult(() => {
      assertUserId(input?.userId);
      assertAction(input.action);
      return this.service.addAction(input.userId, input.action);
    });
  }

  /** 工作区会话：打开会话（幂等） */
  openSession(input: OpenSessionInput): HandlerResult<WorkspaceSession> {
    return toResult(() => {
      assertUserId(input?.userId);
      assertSession(input.session);
      return this.service.openSession(input.userId, input.session);
    });
  }
}

/* ------------------------------------------------------------------ */
/* 工厂：默认装配                                                       */
/* ------------------------------------------------------------------ */

export interface WorkbenchHomeModule {
  readonly repo: WorkbenchRepo;
  readonly service: WorkbenchService;
  readonly handler: WorkbenchHandler;
}

export function createWorkbenchHomeModule(clock?: Clock): WorkbenchHomeModule {
  const repo = new WorkbenchRepo();
  const service = new WorkbenchService(repo, clock);
  const handler = new WorkbenchHandler(service);
  return { repo, service, handler };
}

export default createWorkbenchHomeModule;
