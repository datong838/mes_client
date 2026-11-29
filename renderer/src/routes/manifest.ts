/**
 * T-D2 router-pages — 路由表 + 页面骨架（六端入口 / 域路由注册）
 *
 * 该模块是渲染进程路由的唯一事实来源：
 *  - 定义六端入口（desktop / web / mobile / tablet / kiosk / embed）
 *  - 定义域（domain）与域内路由
 *  - 提供注册、查找、校验、序列化能力
 *  - 与 T-D1-shell 的 IPC 契约对齐：路由 id 即 IPC channel 的命名空间前缀
 *
 * 纯 TypeScript，无运行时依赖，可在 Node / Electron renderer 中直接使用。
 */

/** 六端入口标识 */
export type SurfaceId =
  | 'desktop'
  | 'web'
  | 'mobile'
  | 'tablet'
  | 'kiosk'
  | 'embed';

/** 业务域标识（与 TNET 模块划分一致） */
export type DomainId =
  | 'desktop'
  | 'tnet'
  | 'mes'
  | 'wms'
  | 'qms'
  | 'sys';

/** 页面骨架类型：决定渲染容器 */
export type PageKind =
  | 'shell' // 应用外壳（含导航/状态栏）
  | 'list' // 列表页
  | 'detail' // 详情页
  | 'form' // 表单页
  | 'dashboard' // 看板页
  | 'error'; // 错误页

/** 单个路由定义 */
export interface RouteDef {
  /** 全局唯一路由 id，形如 `tnet.device.list` */
  readonly id: string;
  /** 所属域 */
  readonly domain: DomainId;
  /** 路径模板，支持 `:param` 占位 */
  readonly path: string;
  /** 页面骨架类型 */
  readonly kind: PageKind;
  /** 页面标题（i18n key 或字面量） */
  readonly title: string;
  /** 允许进入的端；缺省表示全部端可用 */
  readonly surfaces?: readonly SurfaceId[];
  /** 是否需要登录 */
  readonly requiresAuth: boolean;
  /** 是否作为该域的默认入口 */
  readonly isDefault?: boolean;
}

/** 端入口定义 */
export interface SurfaceDef {
  readonly id: SurfaceId;
  /** 入口默认路由 id */
  readonly entryRouteId: string;
  /** 该端启用的域 */
  readonly domains: readonly DomainId[];
}

/** 路由注册错误码 */
export type RouteErrorCode =
  | 'E_ROUTE_ID_EMPTY'
  | 'E_ROUTE_ID_DUPLICATE'
  | 'E_ROUTE_PATH_INVALID'
  | 'E_ROUTE_DOMAIN_UNKNOWN'
  | 'E_ROUTE_SURFACE_UNKNOWN'
  | 'E_ROUTE_NOT_FOUND'
  | 'E_SURFACE_UNKNOWN'
  | 'E_SURFACE_ENTRY_MISSING'
  | 'E_SURFACE_DOMAIN_UNKNOWN'
  | 'E_PARAM_MISSING';

/** 结构化错误 */
export class RouteError extends Error {
  public readonly code: RouteErrorCode;
  public readonly detail?: string;

  constructor(code: RouteErrorCode, message: string, detail?: string) {
    super(message);
    this.name = 'RouteError';
    this.code = code;
    if (detail !== undefined) {
      this.detail = detail;
    }
  }
}

/** 已知域集合 */
export const DOMAIN_IDS: readonly DomainId[] = [
  'desktop',
  'tnet',
  'mes',
  'wms',
  'qms',
  'sys',
];

/** 已知端集合 */
export const SURFACE_IDS: readonly SurfaceId[] = [
  'desktop',
  'web',
  'mobile',
  'tablet',
  'kiosk',
  'embed',
];

const ROUTE_ID_RE = /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/;
const PATH_RE = /^\/[A-Za-z0-9_\-/:]*$/;
const PARAM_RE = /:([A-Za-z_][A-Za-z0-9_]*)/g;

function isDomainId(v: string): v is DomainId {
  return (DOMAIN_IDS as readonly string[]).includes(v);
}

function isSurfaceId(v: string): v is SurfaceId {
  return (SURFACE_IDS as readonly string[]).includes(v);
}

/** 校验单个路由定义，非法时抛 RouteError */
export function validateRoute(route: RouteDef): void {
  if (typeof route.id !== 'string' || route.id.trim() === '') {
    throw new RouteError('E_ROUTE_ID_EMPTY', 'route id 不能为空');
  }
  if (!ROUTE_ID_RE.test(route.id)) {
    throw new RouteError(
      'E_ROUTE_ID_EMPTY',
      `route id 格式非法: ${route.id}`,
      '期望形如 domain.page.action',
    );
  }
  if (typeof route.path !== 'string' || !PATH_RE.test(route.path)) {
    throw new RouteError(
      'E_ROUTE_PATH_INVALID',
      `route path 非法: ${String(route.path)}`,
      '必须以 / 开头且仅含字母数字 _ - / :',
    );
  }
  if (!isDomainId(route.domain)) {
    throw new RouteError(
      'E_ROUTE_DOMAIN_UNKNOWN',
      `未知域: ${String(route.domain)}`,
    );
  }
  if (route.surfaces !== undefined) {
    for (const s of route.surfaces) {
      if (!isSurfaceId(s)) {
        throw new RouteError('E_ROUTE_SURFACE_UNKNOWN', `未知端: ${String(s)}`);
      }
    }
  }
  if (typeof route.title !== 'string' || route.title.trim() === '') {
    throw new RouteError('E_ROUTE_PATH_INVALID', `route title 不能为空: ${route.id}`);
  }
}

/** 路由表：不可变注册中心 */
export class RouteTable {
  private readonly routes = new Map<string, RouteDef>();
  private readonly byPath = new Map<string, RouteDef>();

  /** 注册路由；重复 id 抛 E_ROUTE_ID_DUPLICATE（幂等：同 id 同内容视为成功） */
  register(route: RouteDef): void {
    validateRoute(route);
    const existing = this.routes.get(route.id);
    if (existing !== undefined) {
      if (sameRoute(existing, route)) {
        return; // 幂等
      }
      throw new RouteError(
        'E_ROUTE_ID_DUPLICATE',
        `route id 重复: ${route.id}`,
      );
    }
    const pathOwner = this.byPath.get(route.path);
    if (pathOwner !== undefined && pathOwner.id !== route.id) {
      throw new RouteError(
        'E_ROUTE_ID_DUPLICATE',
        `route path 冲突: ${route.path} 已被 ${pathOwner.id} 占用`,
      );
    }
    this.routes.set(route.id, route);
    this.byPath.set(route.path, route);
  }

  /** 批量注册 */
  registerAll(routes: readonly RouteDef[]): void {
    for (const r of routes) {
      this.register(r);
    }
  }

  /** 按 id 查找，未找到抛 E_ROUTE_NOT_FOUND */
  get(id: string): RouteDef {
    const r = this.routes.get(id);
    if (r === undefined) {
      throw new RouteError('E_ROUTE_NOT_FOUND', `路由不存在: ${id}`);
    }
    return r;
  }

  /** 按 id 查找，未找到返回 undefined */
  tryGet(id: string): RouteDef | undefined {
    return this.routes.get(id);
  }

  /** 按域列出路由 */
  listByDomain(domain: DomainId): readonly RouteDef[] {
    if (!isDomainId(domain)) {
      throw new RouteError('E_ROUTE_DOMAIN_UNKNOWN', `未知域: ${String(domain)}`);
    }
    return [...this.routes.values()].filter((r) => r.domain === domain);
  }

  /** 按端列出可用路由 */
  listBySurface(surface: SurfaceId): readonly RouteDef[] {
    if (!isSurfaceId(surface)) {
      throw new RouteError('E_SURFACE_UNKNOWN', `未知端: ${String(surface)}`);
    }
    return [...this.routes.values()].filter(
      (r) => r.surfaces === undefined || r.surfaces.includes(surface),
    );
  }

  /** 全部路由（快照） */
  all(): readonly RouteDef[] {
    return [...this.routes.values()];
  }

  /** 路由数量 */
  get size(): number {
    return this.routes.size;
  }

  /**
   * 解析具体路径到路由 + 参数。
   * 例：`/tnet/device/42` 匹配 `/tnet/device/:id` -> { route, params: { id: '42' } }
   */
  match(pathname: string): { route: RouteDef; params: Record<string, string> } {
    if (typeof pathname !== 'string' || !pathname.startsWith('/')) {
      throw new RouteError('E_ROUTE_PATH_INVALID', `路径非法: ${String(pathname)}`);
    }
    const segments = splitPath(pathname);
    for (const route of this.routes.values()) {
      const params = matchSegments(splitPath(route.path), segments);
      if (params !== null) {
        return { route, params };
      }
    }
    throw new RouteError('E_ROUTE_NOT_FOUND', `无匹配路由: ${pathname}`);
  }

  /** 用参数填充路由路径模板，缺参抛 E_PARAM_MISSING */
  buildPath(id: string, params: Record<string, string> = {}): string {
    const route = this.get(id);
    return route.path.replace(PARAM_RE, (_m, name: string) => {
      const v = params[name];
      if (v === undefined || v === '') {
        throw new RouteError(
          'E_PARAM_MISSING',
          `路由 ${id} 缺少参数: ${name}`,
        );
      }
      return encodeURIComponent(v);
    });
  }
}

function sameRoute(a: RouteDef, b: RouteDef): boolean {
  return (
    a.id === b.id &&
    a.domain === b.domain &&
    a.path === b.path &&
    a.kind === b.kind &&
    a.title === b.title &&
    a.requiresAuth === b.requiresAuth &&
    (a.isDefault ?? false) === (b.isDefault ?? false) &&
    sameStringArray(a.surfaces, b.surfaces)
  );
}

function sameStringArray(
  a: readonly string[] | undefined,
  b: readonly string[] | undefined,
): boolean {
  if (a === undefined && b === undefined) return true;
  if (a === undefined || b === undefined) return false;
  if (a.length !== b.length) return false;
  return a.every((v, i) => v === b[i]);
}

function splitPath(p: string): string[] {
  return p.split('/').filter((s) => s.length > 0);
}

function matchSegments(
  pattern: readonly string[],
  actual: readonly string[],
): Record<string, string> | null {
  if (pattern.length !== actual.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < pattern.length; i += 1) {
    const p = pattern[i] as string;
    const a = actual[i] as string;
    if (p.startsWith(':')) {
      params[p.slice(1)] = decodeURIComponent(a);
    } else if (p !== a) {
      return null;
    }
  }
  return params;
}

/** 六端入口定义 */
export const SURFACES: readonly SurfaceDef[] = [
  {
    id: 'desktop',
    entryRouteId: 'desktop.home',
    domains: ['desktop', 'tnet', 'mes', 'wms', 'qms', 'sys'],
  },
  {
    id: 'web',
    entryRouteId: 'desktop.home',
    domains: ['desktop', 'tnet', 'mes', 'wms', 'qms', 'sys'],
  },
  {
    id: 'mobile',
    entryRouteId: 'tnet.device.list',
    domains: ['tnet', 'mes', 'wms'],
  },
  {
    id: 'tablet',
    entryRouteId: 'tnet.device.list',
    domains: ['tnet', 'mes', 'wms', 'qms'],
  },
  {
    id: 'kiosk',
    entryRouteId: 'tnet.device.dashboard',
    domains: ['tnet'],
  },
  {
    id: 'embed',
    entryRouteId: 'tnet.device.detail',
    domains: ['tnet'],
  },
];

/** 内置路由表（页面骨架） */
export const ROUTES: readonly RouteDef[] = [
  {
    id: 'desktop.home',
    domain: 'desktop',
    path: '/',
    kind: 'shell',
    title: 'nav.home',
    requiresAuth: false,
    isDefault: true,
  },
  {
    id: 'desktop.login',
    domain: 'desktop',
    path: '/login',
    kind: 'form',
    title: 'nav.login',
    requiresAuth: false,
  },
  {
    id: 'desktop.error',
    domain: 'desktop',
    path: '/error',
    kind: 'error',
    title: 'nav.error',
    requiresAuth: false,
  },
  {
    id: 'tnet.device.list',
    domain: 'tnet',
    path: '/tnet/device',
    kind: 'list',
    title: 'tnet.device.list',
    requiresAuth: true,
    isDefault: true,
  },
  {
    id: 'tnet.device.detail',
    domain: 'tnet',
    path: '/tnet/device/:id',
    kind: 'detail',
    title: 'tnet.device.detail',
    requiresAuth: true,
  },
  {
    id: 'tnet.device.dashboard',
    domain: 'tnet',
    path: '/tnet/device/dashboard',
    kind: 'dashboard',
    title: 'tnet.device.dashboard',
    requiresAuth: true,
  },
  {
    id: 'tnet.device.form',
    domain: 'tnet',
    path: '/tnet/device/:id/edit',
    kind: 'form',
    title: 'tnet.device.edit',
    requiresAuth: true,
    surfaces: ['desktop', 'web', 'tablet'],
  },
  {
    id: 'mes.order.list',
    domain: 'mes',
    path: '/mes/order',
    kind: 'list',
    title: 'mes.order.list',
    requiresAuth: true,
    isDefault: true,
  },
  {
    id: 'mes.order.detail',
    domain: 'mes',
    path: '/mes/order/:id',
    kind: 'detail',
    title: 'mes.order.detail',
    requiresAuth: true,
  },
  {
    id: 'wms.stock.list',
    domain: 'wms',
    path: '/wms/stock',
    kind: 'list',
    title: 'wms.stock.list',
    requiresAuth: true,
    isDefault: true,
  },
  {
    id: 'qms.inspect.list',
    domain: 'qms',
    path: '/qms/inspect',
    kind: 'list',
    title: 'qms.inspect.list',
    requiresAuth: true,
    isDefault: true,
  },
  {
    id: 'sys.user.list',
    domain: 'sys',
    path: '/sys/user',
    kind: 'list',
    title: 'sys.user.list',
    requiresAuth: true,
    isDefault: true,
  },
];

/** 创建并校验内置路由表 */
export function createRouteTable(
  routes: readonly RouteDef[] = ROUTES,
): RouteTable {
  const table = new RouteTable();
  table.registerAll(routes);
  return table;
}

/** 校验端定义：入口路由必须存在且在该端可用，域必须已知 */
export function validateSurface(def: SurfaceDef, table: RouteTable): void {
  if (!isSurfaceId(def.id)) {
    throw new RouteError('E_SURFACE_UNKNOWN', `未知端: ${String(def.id)}`);
  }
  const entry = table.tryGet(def.entryRouteId);
  if (entry === undefined) {
    throw new RouteError(
      'E_SURFACE_ENTRY_MISSING',
      `端 ${def.id} 的入口路由不存在: ${def.entryRouteId}`,
    );
  }
  if (entry.surfaces !== undefined && !entry.surfaces.includes(def.id)) {
    throw new RouteError(
      'E_SURFACE_ENTRY_MISSING',
      `端 ${def.id} 的入口路由不可用: ${def.entryRouteId}`,
    );
  }
  for (const d of def.domains) {
    if (!isDomainId(d)) {
      throw new RouteError(
        'E_SURFACE_DOMAIN_UNKNOWN',
        `端 ${def.id} 引用了未知域: ${String(d)}`,
      );
    }
  }
}

/** 校验全部端定义 */
export function validateSurfaces(
  surfaces: readonly SurfaceDef[],
  table: RouteTable,
): void {
  for (const s of surfaces) {
    validateSurface(s, table);
  }
}

/** 端入口解析结果 */
export interface SurfaceEntry {
  readonly surface: SurfaceDef;
  readonly route: RouteDef;
  readonly path: string;
}

/** 解析端入口（含默认路由与路径） */
export function resolveSurfaceEntry(
  surfaceId: SurfaceId,
  table: RouteTable,
): SurfaceEntry {
  const surface = SURFACES.find((s) => s.id === surfaceId);
  if (surface === undefined) {
    throw new RouteError('E_SURFACE_UNKNOWN', `未知端: ${String(surfaceId)}`);
  }
  validateSurface(surface, table);
  const route = table.get(surface.entryRouteId);
  return { surface, route, path: route.path };
}

/** 序列化路由表（用于调试 / IPC 下发） */
export function serializeManifest(table: RouteTable): string {
  return JSON.stringify(
    {
      version: 1,
      surfaces: SURFACES,
      routes: table.all(),
    },
    null,
    2,
  );
}

/** 默认单例路由表 */
export const routeTable: RouteTable = createRouteTable();

/** 默认清单（供 T-D1-shell 的 IPC 契约消费） */
export const manifest = {
  version: 1 as const,
  surfaces: SURFACES,
  routes: ROUTES,
};

export default manifest;
