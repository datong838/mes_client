/**
 * T-D3-module-gate
 * 模块级访问控制：根据当前 actor 的 module 白名单，过滤菜单树、隐藏端壳、拦截路由。
 */

export type ModuleId = string;

export interface Actor {
  readonly id: string;
  readonly roles: readonly string[];
  /** 当前 actor 的 module 白名单（来自 T-D3-iam 角色模型） */
  readonly modules: readonly ModuleId[];
}

export interface MenuNode {
  readonly id: string;
  readonly title: string;
  /** 该菜单项所属 module；无 module 视为公共项 */
  readonly module?: ModuleId;
  readonly children?: readonly MenuNode[];
}

export interface MenuResponse {
  /** 已过滤的菜单树 */
  readonly menu: readonly MenuNode[];
  /** 已开通 module 集合 */
  readonly modules: readonly ModuleId[];
}

export interface WhoamiResponse {
  readonly actor: Actor;
}

export interface ApiClient {
  get<T>(path: string): Promise<T>;
}

export type ModuleGateErrorCode =
  | 'INVALID_INPUT'
  | 'UNAUTHORIZED'
  | 'UPSTREAM_ERROR';

export class ModuleGateError extends Error {
  readonly code: ModuleGateErrorCode;

  constructor(code: ModuleGateErrorCode, message: string) {
    super(message);
    this.name = 'ModuleGateError';
    this.code = code;
  }
}

export interface RouteLike {
  readonly path: string;
  /** 路由所属 module；无 module 视为公共路由 */
  readonly module?: ModuleId;
}

export type RouteGuardResult =
  | { readonly allowed: true; readonly path: string }
  | { readonly allowed: false; readonly path: string; readonly redirectTo: string };

export interface ModuleGateState {
  readonly actor: Actor;
  readonly modules: ReadonlySet<ModuleId>;
  readonly menu: readonly MenuNode[];
}

export interface ModuleGateRepo {
  fetchWhoami(): Promise<WhoamiResponse>;
  fetchMenu(): Promise<MenuResponse>;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isActor(value: unknown): value is Actor {
  if (value == null || typeof value !== 'object') {
    return false;
  }
  const candidate = value as { id?: unknown; roles?: unknown; modules?: unknown };
  return (
    isNonEmptyString(candidate.id) &&
    isStringArray(candidate.roles) &&
    isStringArray(candidate.modules)
  );
}

function isMenuNode(value: unknown): value is MenuNode {
  if (value == null || typeof value !== 'object') {
    return false;
  }
  const candidate = value as {
    id?: unknown;
    title?: unknown;
    module?: unknown;
    children?: unknown;
  };
  if (!isNonEmptyString(candidate.id) || typeof candidate.title !== 'string') {
    return false;
  }
  if (candidate.module !== undefined && typeof candidate.module !== 'string') {
    return false;
  }
  if (candidate.children !== undefined) {
    if (!Array.isArray(candidate.children)) {
      return false;
    }
    if (!candidate.children.every((child) => isMenuNode(child))) {
      return false;
    }
  }
  return true;
}

function isMenuNodeArray(value: unknown): value is readonly MenuNode[] {
  return Array.isArray(value) && value.every((item) => isMenuNode(item));
}

function isWhoamiResponse(value: unknown): value is WhoamiResponse {
  if (value == null || typeof value !== 'object') {
    return false;
  }
  const candidate = value as { actor?: unknown };
  return isActor(candidate.actor);
}

function isMenuResponse(value: unknown): value is MenuResponse {
  if (value == null || typeof value !== 'object') {
    return false;
  }
  const candidate = value as { menu?: unknown; modules?: unknown };
  return isMenuNodeArray(candidate.menu) && isStringArray(candidate.modules);
}

export function createModuleGateRepo(api: ApiClient): ModuleGateRepo {
  if (api == null || typeof api.get !== 'function') {
    throw new ModuleGateError('INVALID_INPUT', 'api client is required');
  }
  return {
    async fetchWhoami(): Promise<WhoamiResponse> {
      const raw = await api.get<unknown>('/auth/whoami');
      if (!isWhoamiResponse(raw)) {
        throw new ModuleGateError('UPSTREAM_ERROR', 'invalid whoami response');
      }
      return raw;
    },
    async fetchMenu(): Promise<MenuResponse> {
      const raw = await api.get<unknown>('/authz/menu');
      if (!isMenuResponse(raw)) {
        throw new ModuleGateError('UPSTREAM_ERROR', 'invalid menu response');
      }
      return raw;
    },
  };
}

export function resolveGrantedModules(actor: Actor, menu: MenuResponse): Set<ModuleId> {
  const granted = new Set<ModuleId>();
  for (const moduleId of actor.modules) {
    granted.add(moduleId);
  }
  for (const moduleId of menu.modules) {
    granted.add(moduleId);
  }
  return granted;
}

export function filterMenuTree(
  nodes: readonly MenuNode[],
  granted: ReadonlySet<ModuleId>,
): MenuNode[] {
  const result: MenuNode[] = [];
  for (const node of nodes) {
    const selfVisible = node.module === undefined || granted.has(node.module);
    const children = node.children ? filterMenuTree(node.children, granted) : undefined;
    const hasVisibleChildren = children !== undefined && children.length > 0;
    if (!selfVisible && !hasVisibleChildren) {
      continue;
    }
    const next: MenuNode = {
      id: node.id,
      title: node.title,
      ...(node.module !== undefined ? { module: node.module } : {}),
      ...(children !== undefined ? { children } : {}),
    };
    result.push(next);
  }
  return result;
}

export function guardRoute(
  route: RouteLike,
  granted: ReadonlySet<ModuleId>,
  redirectTo = '/403',
): RouteGuardResult {
  if (route == null || typeof route !== 'object' || !isNonEmptyString(route.path)) {
    throw new ModuleGateError('INVALID_INPUT', 'route.path is required');
  }
  if (route.module === undefined || granted.has(route.module)) {
    return { allowed: true, path: route.path };
  }
  return { allowed: false, path: route.path, redirectTo };
}

export function isShellVisible(module: ModuleId, granted: ReadonlySet<ModuleId>): boolean {
  return granted.has(module);
}

export interface LoadModuleGateInput {
  readonly api: ApiClient;
}

export interface LoadModuleGateOutput {
  readonly state: ModuleGateState;
  readonly visibleMenu: readonly MenuNode[];
}

export async function loadModuleGate(input: LoadModuleGateInput): Promise<LoadModuleGateOutput> {
  if (input == null || typeof input !== 'object' || input.api == null) {
    throw new ModuleGateError('INVALID_INPUT', 'api client is required');
  }
  const repo = createModuleGateRepo(input.api);
  const [whoami, menu] = await Promise.all([repo.fetchWhoami(), repo.fetchMenu()]);
  const actor = whoami.actor;
  if (actor.modules.length === 0 && menu.modules.length === 0) {
    throw new ModuleGateError('UNAUTHORIZED', 'actor has no granted modules');
  }
  const granted = resolveGrantedModules(actor, menu);
  const visibleMenu = filterMenuTree(menu.menu, granted);
  const state: ModuleGateState = {
    actor,
    modules: granted,
    menu: visibleMenu,
  };
  return { state, visibleMenu };
}

export async function checkRouteAccess(
  input: LoadModuleGateInput,
  route: RouteLike,
  redirectTo = '/403',
): Promise<RouteGuardResult> {
  if (route == null || typeof route !== 'object' || !isNonEmptyString(route.path)) {
    throw new ModuleGateError('INVALID_INPUT', 'route.path is required');
  }
  const { state } = await loadModuleGate(input);
  return guardRoute(route, state.modules, redirectTo);
}
