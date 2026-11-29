/**
 * T-F2-task-routes
 * 13 条任务路由框架（复用原型 src/shared + 跨岗公共工作区）
 *
 * 该模块只负责：
 *  - 定义 13 条任务路由（id / 标题 / 所属岗位 / 工作区 / 依赖）
 *  - 提供注册、查询、按岗位/工作区过滤、路由解析（含参数占位符）
 *  - 提供幂等注册（重复注册同 id 且内容一致视为幂等成功，内容冲突报错）
 *  - 明确的输入校验与错误码
 *
 * 分层：handler（校验+编排） / service（业务） / repo（内存存储）
 * 全部合并在本文件内，但边界清晰。
 */

/* ------------------------------------------------------------------ */
/* 错误码与错误类型                                                     */
/* ------------------------------------------------------------------ */

export const TaskRouteErrorCode = {
  INVALID_INPUT: 'TASK_ROUTE_INVALID_INPUT',
  NOT_FOUND: 'TASK_ROUTE_NOT_FOUND',
  DUPLICATE_CONFLICT: 'TASK_ROUTE_DUPLICATE_CONFLICT',
  UNKNOWN_WORKSPACE: 'TASK_ROUTE_UNKNOWN_WORKSPACE',
  UNKNOWN_ROLE: 'TASK_ROUTE_UNKNOWN_ROLE',
} as const;

export type TaskRouteErrorCode =
  (typeof TaskRouteErrorCode)[keyof typeof TaskRouteErrorCode];

export class TaskRouteError extends Error {
  public readonly code: TaskRouteErrorCode;
  public readonly details?: unknown;

  constructor(code: TaskRouteErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'TaskRouteError';
    this.code = code;
    this.details = details;
  }
}

/* ------------------------------------------------------------------ */
/* 领域类型                                                             */
/* ------------------------------------------------------------------ */

/** 岗位（跨岗公共工作区中的角色） */
export const TASK_ROLES = [
  'planner',
  'designer',
  'engineer',
  'qa',
  'ops',
] as const;
export type TaskRole = (typeof TASK_ROLES)[number];

/** 工作区：原型 src/shared 与跨岗公共工作区 */
export const TASK_WORKSPACES = ['shared', 'common'] as const;
export type TaskWorkspace = (typeof TASK_WORKSPACES)[number];

/** 路由参数占位符，如 :taskId */
export interface TaskRouteParam {
  readonly name: string;
  readonly required: boolean;
}

/** 单条任务路由定义 */
export interface TaskRoute {
  /** 路由唯一 id，如 'task.detail' */
  readonly id: string;
  /** 展示标题 */
  readonly title: string;
  /** 路径模板，如 '/tasks/:taskId' */
  readonly path: string;
  /** 所属岗位 */
  readonly role: TaskRole;
  /** 所属工作区 */
  readonly workspace: TaskWorkspace;
  /** 依赖的上游路由 id */
  readonly dependsOn: readonly string[];
  /** 路径参数 */
  readonly params: readonly TaskRouteParam[];
}

/** 路由解析结果 */
export interface ResolvedTaskRoute {
  readonly route: TaskRoute;
  readonly params: Readonly<Record<string, string>>;
}

/* ------------------------------------------------------------------ */
/* 13 条任务路由定义（冻结清单）                                        */
/* ------------------------------------------------------------------ */

const ROUTE_DEFINITIONS: readonly TaskRoute[] = [
  {
    id: 'task.list',
    title: '任务列表',
    path: '/tasks',
    role: 'planner',
    workspace: 'shared',
    dependsOn: [],
    params: [],
  },
  {
    id: 'task.create',
    title: '创建任务',
    path: '/tasks/new',
    role: 'planner',
    workspace: 'shared',
    dependsOn: ['task.list'],
    params: [],
  },
  {
    id: 'task.detail',
    title: '任务详情',
    path: '/tasks/:taskId',
    role: 'planner',
    workspace: 'shared',
    dependsOn: ['task.list'],
    params: [{ name: 'taskId', required: true }],
  },
  {
    id: 'task.edit',
    title: '编辑任务',
    path: '/tasks/:taskId/edit',
    role: 'planner',
    workspace: 'shared',
    dependsOn: ['task.detail'],
    params: [{ name: 'taskId', required: true }],
  },
  {
    id: 'task.design',
    title: '任务设计',
    path: '/tasks/:taskId/design',
    role: 'designer',
    workspace: 'shared',
    dependsOn: ['task.detail'],
    params: [{ name: 'taskId', required: true }],
  },
  {
    id: 'task.implement',
    title: '任务实现',
    path: '/tasks/:taskId/implement',
    role: 'engineer',
    workspace: 'shared',
    dependsOn: ['task.design'],
    params: [{ name: 'taskId', required: true }],
  },
  {
    id: 'task.review',
    title: '任务评审',
    path: '/tasks/:taskId/review',
    role: 'qa',
    workspace: 'shared',
    dependsOn: ['task.implement'],
    params: [{ name: 'taskId', required: true }],
  },
  {
    id: 'task.verify',
    title: '任务验收',
    path: '/tasks/:taskId/verify',
    role: 'qa',
    workspace: 'shared',
    dependsOn: ['task.review'],
    params: [{ name: 'taskId', required: true }],
  },
  {
    id: 'task.deploy',
    title: '任务发布',
    path: '/tasks/:taskId/deploy',
    role: 'ops',
    workspace: 'shared',
    dependsOn: ['task.verify'],
    params: [{ name: 'taskId', required: true }],
  },
  {
    id: 'workspace.common',
    title: '跨岗公共工作区',
    path: '/workspace/common',
    role: 'planner',
    workspace: 'common',
    dependsOn: [],
    params: [],
  },
  {
    id: 'workspace.common.board',
    title: '公共工作区看板',
    path: '/workspace/common/board',
    role: 'planner',
    workspace: 'common',
    dependsOn: ['workspace.common'],
    params: [],
  },
  {
    id: 'workspace.common.handoff',
    title: '跨岗交接',
    path: '/workspace/common/handoff/:taskId',
    role: 'engineer',
    workspace: 'common',
    dependsOn: ['workspace.common', 'task.detail'],
    params: [{ name: 'taskId', required: true }],
  },
  {
    id: 'workspace.common.archive',
    title: '公共工作区归档',
    path: '/workspace/common/archive',
    role: 'ops',
    workspace: 'common',
    dependsOn: ['workspace.common'],
    params: [],
  },
];

/** 13 条任务路由的冻结数量 */
export const TASK_ROUTE_COUNT = 13;

/* ------------------------------------------------------------------ */
/* 校验工具                                                             */
/* ------------------------------------------------------------------ */

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isTaskRole(value: unknown): value is TaskRole {
  return typeof value === 'string' && (TASK_ROLES as readonly string[]).includes(value);
}

function isTaskWorkspace(value: unknown): value is TaskWorkspace {
  return (
    typeof value === 'string' &&
    (TASK_WORKSPACES as readonly string[]).includes(value)
  );
}

function parsePathParams(path: string): TaskRouteParam[] {
  const params: TaskRouteParam[] = [];
  const segments = path.split('/');
  for (const segment of segments) {
    if (segment.startsWith(':')) {
      const name = segment.slice(1);
      if (!isNonEmptyString(name)) {
        throw new TaskRouteError(
          TaskRouteErrorCode.INVALID_INPUT,
          `路由路径存在空参数占位符: ${path}`,
          { path },
        );
      }
      params.push({ name, required: true });
    }
  }
  return params;
}

function normalizeRoute(input: unknown): TaskRoute {
  if (typeof input !== 'object' || input === null) {
    throw new TaskRouteError(
      TaskRouteErrorCode.INVALID_INPUT,
      '路由定义必须是对象',
      { input },
    );
  }
  const raw = input as Record<string, unknown>;

  if (!isNonEmptyString(raw.id)) {
    throw new TaskRouteError(
      TaskRouteErrorCode.INVALID_INPUT,
      '路由 id 必须是非空字符串',
      { id: raw.id },
    );
  }
  if (!isNonEmptyString(raw.title)) {
    throw new TaskRouteError(
      TaskRouteErrorCode.INVALID_INPUT,
      '路由 title 必须是非空字符串',
      { id: raw.id, title: raw.title },
    );
  }
  if (!isNonEmptyString(raw.path) || !raw.path.startsWith('/')) {
    throw new TaskRouteError(
      TaskRouteErrorCode.INVALID_INPUT,
      '路由 path 必须以 / 开头的非空字符串',
      { id: raw.id, path: raw.path },
    );
  }
  if (!isTaskRole(raw.role)) {
    throw new TaskRouteError(
      TaskRouteErrorCode.UNKNOWN_ROLE,
      `未知岗位: ${String(raw.role)}`,
      { id: raw.id, role: raw.role },
    );
  }
  if (!isTaskWorkspace(raw.workspace)) {
    throw new TaskRouteError(
      TaskRouteErrorCode.UNKNOWN_WORKSPACE,
      `未知工作区: ${String(raw.workspace)}`,
      { id: raw.id, workspace: raw.workspace },
    );
  }

  const dependsOnRaw = raw.dependsOn ?? [];
  if (!Array.isArray(dependsOnRaw) || !dependsOnRaw.every(isNonEmptyString)) {
    throw new TaskRouteError(
      TaskRouteErrorCode.INVALID_INPUT,
      'dependsOn 必须是字符串数组',
      { id: raw.id, dependsOn: raw.dependsOn },
    );
  }

  const params = parsePathParams(raw.path);

  return {
    id: raw.id,
    title: raw.title,
    path: raw.path,
    role: raw.role,
    workspace: raw.workspace,
    dependsOn: [...dependsOnRaw],
    params,
  };
}

function routeSignature(route: TaskRoute): string {
  return JSON.stringify({
    id: route.id,
    title: route.title,
    path: route.path,
    role: route.role,
    workspace: route.workspace,
    dependsOn: [...route.dependsOn].sort(),
    params: route.params.map((p) => `${p.name}:${p.required}`),
  });
}

/* ------------------------------------------------------------------ */
/* repo：内存存储                                                       */
/* ------------------------------------------------------------------ */

class TaskRouteRepo {
  private readonly store = new Map<string, TaskRoute>();

  has(id: string): boolean {
    return this.store.has(id);
  }

  get(id: string): TaskRoute | undefined {
    return this.store.get(id);
  }

  put(route: TaskRoute): void {
    this.store.set(route.id, route);
  }

  all(): TaskRoute[] {
    return [...this.store.values()];
  }

  clear(): void {
    this.store.clear();
  }
}

/* ------------------------------------------------------------------ */
/* service：业务逻辑                                                    */
/* ------------------------------------------------------------------ */

export interface RegisterResult {
  readonly route: TaskRoute;
  /** true 表示本次为幂等命中（已存在且内容一致） */
  readonly idempotent: boolean;
}

export class TaskRouteService {
  constructor(private readonly repo: TaskRouteRepo) {}

  register(input: unknown): RegisterResult {
    const route = normalizeRoute(input);
    const existing = this.repo.get(route.id);
    if (existing) {
      if (routeSignature(existing) === routeSignature(route)) {
        return { route: existing, idempotent: true };
      }
      throw new TaskRouteError(
        TaskRouteErrorCode.DUPLICATE_CONFLICT,
        `路由 id 已存在且内容冲突: ${route.id}`,
        { id: route.id },
      );
    }
    this.repo.put(route);
    return { route, idempotent: false };
  }

  registerMany(inputs: readonly unknown[]): RegisterResult[] {
    if (!Array.isArray(inputs)) {
      throw new TaskRouteError(
        TaskRouteErrorCode.INVALID_INPUT,
        'registerMany 入参必须是数组',
        { inputs },
      );
    }
    return inputs.map((item) => this.register(item));
  }

  get(id: string): TaskRoute {
    if (!isNonEmptyString(id)) {
      throw new TaskRouteError(
        TaskRouteErrorCode.INVALID_INPUT,
        '路由 id 必须是非空字符串',
        { id },
      );
    }
    const route = this.repo.get(id);
    if (!route) {
      throw new TaskRouteError(
        TaskRouteErrorCode.NOT_FOUND,
        `路由不存在: ${id}`,
        { id },
      );
    }
    return route;
  }

  list(filter?: { role?: TaskRole; workspace?: TaskWorkspace }): TaskRoute[] {
    let routes = this.repo.all();
    if (filter?.role !== undefined) {
      if (!isTaskRole(filter.role)) {
        throw new TaskRouteError(
          TaskRouteErrorCode.UNKNOWN_ROLE,
          `未知岗位: ${String(filter.role)}`,
          { role: filter.role },
        );
      }
      routes = routes.filter((r) => r.role === filter.role);
    }
    if (filter?.workspace !== undefined) {
      if (!isTaskWorkspace(filter.workspace)) {
        throw new TaskRouteError(
          TaskRouteErrorCode.UNKNOWN_WORKSPACE,
          `未知工作区: ${String(filter.workspace)}`,
          { workspace: filter.workspace },
        );
      }
      routes = routes.filter((r) => r.workspace === filter.workspace);
    }
    return routes.sort((a, b) => a.id.localeCompare(b.id));
  }

  resolve(pathname: string): ResolvedTaskRoute {
    if (!isNonEmptyString(pathname) || !pathname.startsWith('/')) {
      throw new TaskRouteError(
        TaskRouteErrorCode.INVALID_INPUT,
        'pathname 必须是以 / 开头的非空字符串',
        { pathname },
      );
    }
    const targetSegments = splitPath(pathname);
    for (const route of this.repo.all()) {
      const routeSegments = splitPath(route.path);
      if (routeSegments.length !== targetSegments.length) {
        continue;
      }
      const params: Record<string, string> = {};
      let matched = true;
      for (let i = 0; i < routeSegments.length; i += 1) {
        const routeSeg = routeSegments[i] as string;
        const targetSeg = targetSegments[i] as string;
        if (routeSeg.startsWith(':')) {
          if (targetSeg.length === 0) {
            matched = false;
            break;
          }
          params[routeSeg.slice(1)] = decodeURIComponent(targetSeg);
        } else if (routeSeg !== targetSeg) {
          matched = false;
          break;
        }
      }
      if (matched) {
        return { route, params };
      }
    }
    throw new TaskRouteError(
      TaskRouteErrorCode.NOT_FOUND,
      `未匹配到任务路由: ${pathname}`,
      { pathname },
    );
  }

  buildPath(id: string, params?: Readonly<Record<string, string>>): string {
    const route = this.get(id);
    const provided = params ?? {};
    const segments = splitPath(route.path).map((segment) => {
      if (!segment.startsWith(':')) {
        return segment;
      }
      const name = segment.slice(1);
      const value = provided[name];
      if (!isNonEmptyString(value)) {
        throw new TaskRouteError(
          TaskRouteErrorCode.INVALID_INPUT,
          `缺少路由参数: ${name}`,
          { id, name },
        );
      }
      return encodeURIComponent(value);
    });
    return `/${segments.join('/')}`;
  }
}

function splitPath(path: string): string[] {
  return path.split('/').filter((s) => s.length > 0);
}

/* ------------------------------------------------------------------ */
/* handler：入参校验 + 编排（对外 API）                                 */
/* ------------------------------------------------------------------ */

export interface TaskRoutesApi {
  register(input: unknown): RegisterResult;
  registerMany(inputs: readonly unknown[]): RegisterResult[];
  get(id: string): TaskRoute;
  list(filter?: { role?: TaskRole; workspace?: TaskWorkspace }): TaskRoute[];
  resolve(pathname: string): ResolvedTaskRoute;
  buildPath(id: string, params?: Readonly<Record<string, string>>): string;
  count(): number;
}

/**
 * 创建任务路由框架实例。
 * 默认会注册 13 条冻结路由；传入 { seed: false } 可得到空实例（便于测试）。
 */
export function createTaskRoutes(options?: { seed?: boolean }): TaskRoutesApi {
  const seed = options?.seed ?? true;
  const repo = new TaskRouteRepo();
  const service = new TaskRouteService(repo);

  if (seed) {
    service.registerMany(ROUTE_DEFINITIONS);
  }

  return {
    register: (input) => service.register(input),
    registerMany: (inputs) => service.registerMany(inputs),
    get: (id) => service.get(id),
    list: (filter) => service.list(filter),
    resolve: (pathname) => service.resolve(pathname),
    buildPath: (id, params) => service.buildPath(id, params),
    count: () => repo.all().length,
  };
}

/** 13 条冻结路由定义（只读副本） */
export function getTaskRouteDefinitions(): readonly TaskRoute[] {
  return ROUTE_DEFINITIONS.map((route) => ({
    ...route,
    dependsOn: [...route.dependsOn],
    params: route.params.map((p) => ({ ...p })),
  }));
}

/** 默认单例（已注册 13 条路由） */
export const taskRoutes: TaskRoutesApi = createTaskRoutes();

export default taskRoutes;
