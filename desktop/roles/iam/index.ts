/**
 * T-D3-iam — IAM 角色权限模型
 *
 * 域: iam / 模块: TNET
 * 依赖约定:
 *  - T-D1-shell: Electron 壳（本模块不直接依赖，仅暴露纯逻辑供壳层调用）
 *  - T-D2-api-client: 类型化 HTTP 客户端（通过注入的 IamApiClient 接口解耦）
 *
 * 模型要点:
 *  - 租户(tenant) 隔离
 *  - actor（用户/服务主体）
 *  - 岗位(position)
 *  - 端型(endpoint type: desktop / web / mobile / service)
 *  - module 白名单（未授权 module 不得出现在角色可视图）
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export type TenantId = string;
export type ActorId = string;
export type PositionId = string;
export type RoleId = string;
export type ModuleId = string;

export type EndpointType = 'desktop' | 'web' | 'mobile' | 'service';

export const ENDPOINT_TYPES: readonly EndpointType[] = [
  'desktop',
  'web',
  'mobile',
  'service',
] as const;

export interface Tenant {
  readonly id: TenantId;
  readonly name: string;
  /** 该租户允许启用的 module 全集（租户级白名单） */
  readonly enabledModules: readonly ModuleId[];
}

export interface Actor {
  readonly id: ActorId;
  readonly tenantId: TenantId;
  readonly displayName: string;
  /** 该 actor 所属岗位 */
  readonly positionIds: readonly PositionId[];
}

export interface Position {
  readonly id: PositionId;
  readonly tenantId: TenantId;
  readonly name: string;
  /** 岗位默认授予的 module 白名单 */
  readonly moduleWhitelist: readonly ModuleId[];
}

export interface Role {
  readonly id: RoleId;
  readonly tenantId: TenantId;
  readonly name: string;
  /** 角色显式授予的 module 白名单 */
  readonly moduleWhitelist: readonly ModuleId[];
  /** 角色适用的端型；空数组表示不限制端型 */
  readonly endpointTypes: readonly EndpointType[];
}

/** 角色可视图条目：仅包含已授权 module */

export interface RoleView {
  readonly roleId: RoleId;
  readonly roleName: string;
  readonly tenantId: TenantId;
  readonly endpointTypes: readonly EndpointType[];
  /** 已授权（且租户启用）的 module 列表 */
  readonly modules: readonly ModuleId[];
}

/** 授权判定结果 */
export interface AuthorizationResult {
  readonly allowed: boolean;
  readonly reason:
    | 'ok'
    | 'tenant_mismatch'
    | 'module_not_enabled'
    | 'module_not_granted'
    | 'endpoint_not_allowed'
    | 'actor_not_found'
    | 'role_not_found';
  readonly grantedModules: readonly ModuleId[];
}

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export type IamErrorCode =
  | 'IAM_INVALID_INPUT'
  | 'IAM_TENANT_NOT_FOUND'
  | 'IAM_ACTOR_NOT_FOUND'
  | 'IAM_ROLE_NOT_FOUND'
  | 'IAM_POSITION_NOT_FOUND'
  | 'IAM_DUPLICATE_ROLE'
  | 'IAM_DUPLICATE_ACTOR'
  | 'IAM_DUPLICATE_POSITION';

export class IamError extends Error {
  public readonly code: IamErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(code: IamErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'IamError';
    this.code = code;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

/* ------------------------------------------------------------------ */
/* 上游依赖：T-D2-api-client 类型化 HTTP 客户端（注入）                 */
/* ------------------------------------------------------------------ */

export interface IamApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/* ------------------------------------------------------------------ */
/* 输入校验                                                            */
/* ------------------------------------------------------------------ */

function assertNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new IamError('IAM_INVALID_INPUT', `字段 ${field} 必须为非空字符串`, { field });
  }
  return value;
}

function assertEndpointType(value: unknown, field: string): EndpointType {
  if (typeof value !== 'string' || !ENDPOINT_TYPES.includes(value as EndpointType)) {
    throw new IamError('IAM_INVALID_INPUT', `字段 ${field} 必须为合法端型`, {
      field,
      allowed: ENDPOINT_TYPES,
    });
  }
  return value as EndpointType;
}

function assertStringArray(value: unknown, field: string): readonly string[] {
  if (!Array.isArray(value) || value.some((v) => typeof v !== 'string' || v.trim().length === 0)) {
    throw new IamError('IAM_INVALID_INPUT', `字段 ${field} 必须为非空字符串数组`, { field });
  }
  return value as readonly string[];
}

function assertEndpointTypeArray(value: unknown, field: string): readonly EndpointType[] {
  if (!Array.isArray(value)) {
    throw new IamError('IAM_INVALID_INPUT', `字段 ${field} 必须为端型数组`, { field });
  }
  return value.map((v, i) => assertEndpointType(v, `${field}[${i}]`));
}

/* ------------------------------------------------------------------ */
/* 仓储层（内存实现，可替换为 HTTP 实现）                              */
/* ------------------------------------------------------------------ */

export interface IamRepository {
  getTenant(tenantId: TenantId): Tenant | undefined;
  getActor(tenantId: TenantId, actorId: ActorId): Actor | undefined;
  getRole(tenantId: TenantId, roleId: RoleId): Role | undefined;
  getPosition(tenantId: TenantId, positionId: PositionId): Position | undefined;
  listRoles(tenantId: TenantId): readonly Role[];
  saveRole(role: Role): void;
  saveActor(actor: Actor): void;
  savePosition(position: Position): void;
  saveTenant(tenant: Tenant): void;
}

export class InMemoryIamRepository implements IamRepository {
  private readonly tenants = new Map<TenantId, Tenant>();
  private readonly actors = new Map<string, Actor>();
  private readonly roles = new Map<string, Role>();
  private readonly positions = new Map<string, Position>();

  private static actorKey(tenantId: TenantId, actorId: ActorId): string {
    return `${tenantId}::${actorId}`;
  }
  private static roleKey(tenantId: TenantId, roleId: RoleId): string {
    return `${tenantId}::${roleId}`;
  }
  private static positionKey(tenantId: TenantId, positionId: PositionId): string {
    return `${tenantId}::${positionId}`;
  }

  getTenant(tenantId: TenantId): Tenant | undefined {
    return this.tenants.get(tenantId);
  }

  getActor(tenantId: TenantId, actorId: ActorId): Actor | undefined {
    return this.actors.get(InMemoryIamRepository.actorKey(tenantId, actorId));
  }

  getRole(tenantId: TenantId, roleId: RoleId): Role | undefined {
    return this.roles.get(InMemoryIamRepository.roleKey(tenantId, roleId));
  }

  getPosition(tenantId: TenantId, positionId: PositionId): Position | undefined {
    return this.positions.get(InMemoryIamRepository.positionKey(tenantId, positionId));
  }

  listRoles(tenantId: TenantId): readonly Role[] {
    const out: Role[] = [];
    for (const role of this.roles.values()) {
      if (role.tenantId === tenantId) out.push(role);
    }
    return out;
  }

  saveRole(role: Role): void {
    this.roles.set(InMemoryIamRepository.roleKey(role.tenantId, role.id), role);
  }

  saveActor(actor: Actor): void {
    this.actors.set(InMemoryIamRepository.actorKey(actor.tenantId, actor.id), actor);
  }

  savePosition(position: Position): void {
    this.positions.set(InMemoryIamRepository.positionKey(position.tenantId, position.id), position);
  }

  saveTenant(tenant: Tenant): void {
    this.tenants.set(tenant.id, tenant);
  }
}

/* ------------------------------------------------------------------ */
/* 服务层                                                              */
/* ------------------------------------------------------------------ */

export interface CreateRoleInput {
  tenantId: TenantId;
  roleId: RoleId;
  name: string;
  moduleWhitelist: readonly ModuleId[];
  endpointTypes: readonly EndpointType[];
}

export interface CreateActorInput {
  tenantId: TenantId;
  actorId: ActorId;
  displayName: string;
  positionIds: readonly PositionId[];
}

export interface CreatePositionInput {
  tenantId: TenantId;
  positionId: PositionId;
  name: string;
  moduleWhitelist: readonly ModuleId[];
}

export interface AuthorizeInput {
  tenantId: TenantId;
  actorId: ActorId;
  roleId: RoleId;
  moduleId: ModuleId;
  endpointType: EndpointType;
}

export interface RoleViewInput {
  tenantId: TenantId;
  roleId: RoleId;
  /** 可选：按端型过滤 */
  endpointType?: EndpointType;
}

export class IamService {
  constructor(private readonly repo: IamRepository) {}

  /** 创建租户（幂等：同 id 覆盖） */
  createTenant(input: { tenantId: TenantId; name: string; enabledModules: readonly ModuleId[] }): Tenant {
    const tenantId = assertNonEmptyString(input.tenantId, 'tenantId');
    const name = assertNonEmptyString(input.name, 'name');
    const enabledModules = assertStringArray(input.enabledModules, 'enabledModules');
    const tenant: Tenant = { id: tenantId, name, enabledModules: [...enabledModules] };
    this.repo.saveTenant(tenant);
    return tenant;
  }

  /** 创建岗位（重复提交幂等：同 id 同内容返回既有；不同内容报错） */
  createPosition(input: CreatePositionInput): Position {
    const tenantId = assertNonEmptyString(input.tenantId, 'tenantId');
    const positionId = assertNonEmptyString(input.positionId, 'positionId');
    const name = assertNonEmptyString(input.name, 'name');
    const moduleWhitelist = assertStringArray(input.moduleWhitelist, 'moduleWhitelist');

    this.requireTenant(tenantId);

    const existing = this.repo.getPosition(tenantId, positionId);
    if (existing) {
      if (
        existing.name === name &&
        sameStringSet(existing.moduleWhitelist, moduleWhitelist)
      ) {
        return existing;
      }
      throw new IamError('IAM_DUPLICATE_POSITION', `岗位 ${positionId} 已存在且内容不同`, {
        tenantId,
        positionId,
      });
    }

    const position: Position = {
      id: positionId,
      tenantId,
      name,
      moduleWhitelist: [...moduleWhitelist],
    };
    this.repo.savePosition(position);
    return position;
  }

  /** 创建角色（重复提交幂等） */
  createRole(input: CreateRoleInput): Role {
    const tenantId = assertNonEmptyString(input.tenantId, 'tenantId');
    const roleId = assertNonEmptyString(input.roleId, 'roleId');
    const name = assertNonEmptyString(input.name, 'name');
    const moduleWhitelist = assertStringArray(input.moduleWhitelist, 'moduleWhitelist');
    const endpointTypes = assertEndpointTypeArray(input.endpointTypes, 'endpointTypes');

    this.requireTenant(tenantId);

    const existing = this.repo.getRole(tenantId, roleId);
    if (existing) {
      if (
        existing.name === name &&
        sameStringSet(existing.moduleWhitelist, moduleWhitelist) &&
        sameStringSet(existing.endpointTypes, endpointTypes)
      ) {
        return existing;
      }
      throw new IamError('IAM_DUPLICATE_ROLE', `角色 ${roleId} 已存在且内容不同`, {
        tenantId,
        roleId,
      });
    }

    const role: Role = {
      id: roleId,
      tenantId,
      name,
      moduleWhitelist: [...moduleWhitelist],
      endpointTypes: [...endpointTypes],
    };
    this.repo.saveRole(role);
    return role;
  }

  /** 创建 actor（重复提交幂等） */
  createActor(input: CreateActorInput): Actor {
    const tenantId = assertNonEmptyString(input.tenantId, 'tenantId');
    const actorId = assertNonEmptyString(input.actorId, 'actorId');
    const displayName = assertNonEmptyString(input.displayName, 'displayName');
    const positionIds = assertStringArray(input.positionIds, 'positionIds');

    this.requireTenant(tenantId);

    const existing = this.repo.getActor(tenantId, actorId);
    if (existing) {
      if (
        existing.displayName === displayName &&
        sameStringSet(existing.positionIds, positionIds)
      ) {
        return existing;
      }
      throw new IamError('IAM_DUPLICATE_ACTOR', `actor ${actorId} 已存在且内容不同`, {
        tenantId,
        actorId,
      });
    }

    const actor: Actor = {
      id: actorId,
      tenantId,
      displayName,
      positionIds: [...positionIds],
    };
    this.repo.saveActor(actor);
    return actor;
  }

  /**
   * 角色可视图：仅返回已授权 module。
   * 授权 = 角色白名单 ∩ 租户启用 module。
   * 未授权 module 绝不出现在结果中。
   */
  getRoleView(input: RoleViewInput): RoleView {
    const tenantId = assertNonEmptyString(input.tenantId, 'tenantId');
    const roleId = assertNonEmptyString(input.roleId, 'roleId');
    const endpointType =
      input.endpointType === undefined
        ? undefined
        : assertEndpointType(input.endpointType, 'endpointType');

    const tenant = this.requireTenant(tenantId);
    const role = this.repo.getRole(tenantId, roleId);
    if (!role) {
      throw new IamError('IAM_ROLE_NOT_FOUND', `角色 ${roleId} 不存在`, { tenantId, roleId });
    }

    if (endpointType !== undefined && role.endpointTypes.length > 0) {
      if (!role.endpointTypes.includes(endpointType)) {
        return {
          roleId: role.id,
          roleName: role.name,
          tenantId: role.tenantId,
          endpointTypes: [...role.endpointTypes],
          modules: [],
        };
      }
    }

    const enabled = new Set(tenant.enabledModules);
    const modules = uniqueStrings(role.moduleWhitelist).filter((m) => enabled.has(m));

    return {
      roleId: role.id,
      roleName: role.name,
      tenantId: role.tenantId,
      endpointTypes: [...role.endpointTypes],
      modules,
    };
  }

  /**
   * 授权判定：actor 通过角色访问某 module + 端型。
   * 判定链：租户一致 → actor 存在 → 角色存在 → 端型允许 → module 在租户启用 → module 在角色白名单。
   */
  authorize(input: AuthorizeInput): AuthorizationResult {
    const tenantId = assertNonEmptyString(input.tenantId, 'tenantId');
    const actorId = assertNonEmptyString(input.actorId, 'actorId');
    const roleId = assertNonEmptyString(input.roleId, 'roleId');
    const moduleId = assertNonEmptyString(input.moduleId, 'moduleId');
    const endpointType = assertEndpointType(input.endpointType, 'endpointType');

    const tenant = this.repo.getTenant(tenantId);
    if (!tenant) {
      return { allowed: false, reason: 'tenant_mismatch', grantedModules: [] };
    }

    const actor = this.repo.getActor(tenantId, actorId);
    if (!actor) {
      return { allowed: false, reason: 'actor_not_found', grantedModules: [] };
    }

    const role = this.repo.getRole(tenantId, roleId);
    if (!role) {
      return { allowed: false, reason: 'role_not_found', grantedModules: [] };
    }

    const enabled = new Set(tenant.enabledModules);
    const grantedModules = uniqueStrings(role.moduleWhitelist).filter((m) => enabled.has(m));

    if (role.endpointTypes.length > 0 && !role.endpointTypes.includes(endpointType)) {
      return { allowed: false, reason: 'endpoint_not_allowed', grantedModules };
    }

    if (!enabled.has(moduleId)) {
      return { allowed: false, reason: 'module_not_enabled', grantedModules };
    }

    if (!role.moduleWhitelist.includes(moduleId)) {
      return { allowed: false, reason: 'module_not_granted', grantedModules };
    }

    return { allowed: true, reason: 'ok', grantedModules };
  }

  /** 列出某租户下所有角色的可视图（未授权 module 不出现） */
  listRoleViews(tenantId: TenantId): readonly RoleView[] {
    const tid = assertNonEmptyString(tenantId, 'tenantId');
    this.requireTenant(tid);
    return this.repo.listRoles(tid).map((role) => this.getRoleView({ tenantId: tid, roleId: role.id }));
  }

  private requireTenant(tenantId: TenantId): Tenant {
    const tenant = this.repo.getTenant(tenantId);
    if (!tenant) {
      throw new IamError('IAM_TENANT_NOT_FOUND', `租户 ${tenantId} 不存在`, { tenantId });
    }
    return tenant;
  }
}

/* ------------------------------------------------------------------ */
/* 工具函数                                                            */
/* ------------------------------------------------------------------ */

function uniqueStrings(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    if (!seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

function sameStringSet(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  for (const v of b) {
    if (!setA.has(v)) return false;
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* 工厂：基于 T-D2-api-client 的仓储（可选使用）                       */
/* ------------------------------------------------------------------ */

export function createIamService(repo: IamRepository = new InMemoryIamRepository()): IamService {
  return new IamService(repo);
}

/** 通过 T-D2-api-client 拉取角色可视图（服务端已做白名单过滤） */
export async function fetchRoleView(
  client: IamApiClient,
  tenantId: TenantId,
  roleId: RoleId,
): Promise<RoleView> {
  const tid = assertNonEmptyString(tenantId, 'tenantId');
  const rid = assertNonEmptyString(roleId, 'roleId');
  const path = `/tnet/iam/tenants/${encodeURIComponent(tid)}/roles/${encodeURIComponent(rid)}/view`;
  const raw = await client.get<RoleView>(path);
  if (!raw || typeof raw !== 'object') {
    throw new IamError('IAM_INVALID_INPUT', '服务端返回的角色可视图非法', { path });
  }
  return raw;
}
