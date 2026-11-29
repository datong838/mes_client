/**
 * T-F11-mobile-shared
 * 移动端共享工作区：复用原型 src/shared 的共享能力，并提供跨岗位公共工作区。
 *
 * 设计要点：
 * - 纯 TypeScript、无副作用、可在渲染层（renderer）与端壳（shell）之间共享。
 * - 通过注册表（Registry）聚合“共享模块”，支持按岗位（role）过滤出公共工作区视图。
 * - 所有输入均做显式校验，错误以带错误码的 MobileSharedError 抛出。
 */

/** 错误码枚举（稳定契约，供上层 handler 映射 HTTP/UI 错误） */
export const MobileSharedErrorCode = {
  INVALID_ARGUMENT: 'MOBILE_SHARED_INVALID_ARGUMENT',
  DUPLICATE_MODULE: 'MOBILE_SHARED_DUPLICATE_MODULE',
  MODULE_NOT_FOUND: 'MOBILE_SHARED_MODULE_NOT_FOUND',
  INVALID_ROLE: 'MOBILE_SHARED_INVALID_ROLE',
} as const;

export type MobileSharedErrorCode =
  (typeof MobileSharedErrorCode)[keyof typeof MobileSharedErrorCode];

/** 统一错误类型，携带错误码与可选上下文 */
export class MobileSharedError extends Error {
  public readonly code: MobileSharedErrorCode;
  public readonly details?: Readonly<Record<string, unknown>>;

  constructor(
    code: MobileSharedErrorCode,
    message: string,
    details?: Readonly<Record<string, unknown>>,
  ) {
    super(message);
    this.name = 'MobileSharedError';
    this.code = code;
    if (details !== undefined) {
      this.details = details;
    }
    Object.setPrototypeOf(this, MobileSharedError.prototype);
  }
}

/** 岗位标识：跨岗公共工作区按岗位可见性过滤 */
export type MobileRole = 'operator' | 'inspector' | 'dispatcher' | 'admin';

const VALID_ROLES: readonly MobileRole[] = [
  'operator',
  'inspector',
  'dispatcher',
  'admin',
];

/** 共享模块来源：原型 src/shared 复用 或 跨岗公共工作区 */
export type SharedModuleSource = 'prototype-shared' | 'cross-role-workspace';

/** 共享模块定义 */
export interface SharedModuleDefinition {
  /** 唯一标识，如 'shared/date-utils' */
  readonly id: string;
  /** 展示名称 */
  readonly title: string;
  /** 来源 */
  readonly source: SharedModuleSource;
  /** 可见岗位；空数组表示所有岗位可见 */
  readonly roles: readonly MobileRole[];
  /** 版本号，语义化字符串 */
  readonly version: string;
  /** 是否默认在工作区中展开 */
  readonly defaultExpanded: boolean;
}

/** 工作区条目（对外输出，冻结字段） */
export interface WorkspaceEntry {
  readonly id: string;
  readonly title: string;
  readonly source: SharedModuleSource;
  readonly version: string;
  readonly defaultExpanded: boolean;
}

/** 工作区快照 */
export interface WorkspaceSnapshot {
  readonly role: MobileRole;
  readonly entries: readonly WorkspaceEntry[];
  readonly total: number;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isMobileRole(value: unknown): value is MobileRole {
  return typeof value === 'string' && (VALID_ROLES as readonly string[]).includes(value);
}

function assertValidDefinition(def: unknown): asserts def is SharedModuleDefinition {
  if (typeof def !== 'object' || def === null) {
    throw new MobileSharedError(
      MobileSharedErrorCode.INVALID_ARGUMENT,
      'module definition must be an object',
    );
  }
  const d = def as Record<string, unknown>;
  if (!isNonEmptyString(d['id'])) {
    throw new MobileSharedError(
      MobileSharedErrorCode.INVALID_ARGUMENT,
      'module definition id must be a non-empty string',
      { field: 'id' },
    );
  }
  if (!isNonEmptyString(d['title'])) {
    throw new MobileSharedError(
      MobileSharedErrorCode.INVALID_ARGUMENT,
      'module definition title must be a non-empty string',
      { field: 'title' },
    );
  }
  if (d['source'] !== 'prototype-shared' && d['source'] !== 'cross-role-workspace') {
    throw new MobileSharedError(
      MobileSharedErrorCode.INVALID_ARGUMENT,
      'module definition source must be prototype-shared or cross-role-workspace',
      { field: 'source' },
    );
  }
  if (!Array.isArray(d['roles'])) {
    throw new MobileSharedError(
      MobileSharedErrorCode.INVALID_ARGUMENT,
      'module definition roles must be an array',
      { field: 'roles' },
    );
  }
  for (const role of d['roles'] as unknown[]) {
    if (!isMobileRole(role)) {
      throw new MobileSharedError(
        MobileSharedErrorCode.INVALID_ROLE,
        `unknown role in module definition: ${String(role)}`,
        { field: 'roles' },
      );
    }
  }
  if (!isNonEmptyString(d['version'])) {
    throw new MobileSharedError(
      MobileSharedErrorCode.INVALID_ARGUMENT,
      'module definition version must be a non-empty string',
      { field: 'version' },
    );
  }
  if (typeof d['defaultExpanded'] !== 'boolean') {
    throw new MobileSharedError(
      MobileSharedErrorCode.INVALID_ARGUMENT,
      'module definition defaultExpanded must be a boolean',
      { field: 'defaultExpanded' },
    );
  }
}

function toEntry(def: SharedModuleDefinition): WorkspaceEntry {
  return {
    id: def.id,
    title: def.title,
    source: def.source,
    version: def.version,
    defaultExpanded: def.defaultExpanded,
  };
}

/**
 * 移动端共享工作区注册表。
 * 幂等：重复注册相同 id 且内容完全一致时视为幂等成功；内容不一致则报 DUPLICATE_MODULE。
 */
export class MobileSharedWorkspace {
  private readonly modules = new Map<string, SharedModuleDefinition>();

  /** 注册共享模块，返回是否为新注册（false 表示幂等命中） */
  register(definition: SharedModuleDefinition): boolean {
    assertValidDefinition(definition);
    const existing = this.modules.get(definition.id);
    if (existing !== undefined) {
      if (isSameDefinition(existing, definition)) {
        return false;
      }
      throw new MobileSharedError(
        MobileSharedErrorCode.DUPLICATE_MODULE,
        `module already registered with different content: ${definition.id}`,
        { id: definition.id },
      );
    }
    this.modules.set(definition.id, freezeDefinition(definition));
    return true;
  }

  /** 批量注册，返回新注册数量 */
  registerAll(definitions: readonly SharedModuleDefinition[]): number {
    if (!Array.isArray(definitions)) {
      throw new MobileSharedError(
        MobileSharedErrorCode.INVALID_ARGUMENT,
        'definitions must be an array',
      );
    }
    let added = 0;
    for (const def of definitions) {
      if (this.register(def)) {
        added += 1;
      }
    }
    return added;
  }

  /** 按 id 获取模块定义 */
  get(id: string): SharedModuleDefinition {
    if (!isNonEmptyString(id)) {
      throw new MobileSharedError(
        MobileSharedErrorCode.INVALID_ARGUMENT,
        'id must be a non-empty string',
        { field: 'id' },
      );
    }
    const found = this.modules.get(id);
    if (found === undefined) {
      throw new MobileSharedError(
        MobileSharedErrorCode.MODULE_NOT_FOUND,
        `module not found: ${id}`,
        { id },
      );
    }
    return found;
  }

  /** 已注册模块数量 */
  get size(): number {
    return this.modules.size;
  }

  /**
   * 生成指定岗位的工作区快照。
   * 规则：roles 为空的模块对所有岗位可见；否则仅当包含该岗位时可见。
   * 排序：先 prototype-shared 后 cross-role-workspace，再按 id 字典序，保证稳定输出。
   */
  snapshot(role: MobileRole): WorkspaceSnapshot {
    if (!isMobileRole(role)) {
      throw new MobileSharedError(
        MobileSharedErrorCode.INVALID_ROLE,
        `invalid role: ${String(role)}`,
        { field: 'role' },
      );
    }
    const visible: SharedModuleDefinition[] = [];
    for (const def of this.modules.values()) {
      if (def.roles.length === 0 || def.roles.includes(role)) {
        visible.push(def);
      }
    }
    visible.sort((a, b) => {
      const rank = sourceRank(a.source) - sourceRank(b.source);
      if (rank !== 0) {
        return rank;
      }
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
    const entries = visible.map(toEntry);
    return { role, entries, total: entries.length };
  }
}

function sourceRank(source: SharedModuleSource): number {
  return source === 'prototype-shared' ? 0 : 1;
}

function isSameDefinition(
  a: SharedModuleDefinition,
  b: SharedModuleDefinition,
): boolean {
  if (
    a.id !== b.id ||
    a.title !== b.title ||
    a.source !== b.source ||
    a.version !== b.version ||
    a.defaultExpanded !== b.defaultExpanded ||
    a.roles.length !== b.roles.length
  ) {
    return false;
  }
  for (let i = 0; i < a.roles.length; i += 1) {
    if (a.roles[i] !== b.roles[i]) {
      return false;
    }
  }
  return true;
}

function freezeDefinition(def: SharedModuleDefinition): SharedModuleDefinition {
  return Object.freeze({
    id: def.id,
    title: def.title,
    source: def.source,
    roles: Object.freeze([...def.roles]),
    version: def.version,
    defaultExpanded: def.defaultExpanded,
  });
}

/** 默认内置模块：复用原型 src/shared 的公共能力 */
export const DEFAULT_SHARED_MODULES: readonly SharedModuleDefinition[] = Object.freeze([
  Object.freeze({
    id: 'shared/date-utils',
    title: '日期工具',
    source: 'prototype-shared' as const,
    roles: Object.freeze([]) as readonly MobileRole[],
    version: '1.0.0',
    defaultExpanded: false,
  }),
  Object.freeze({
    id: 'shared/format',
    title: '格式化工具',
    source: 'prototype-shared' as const,
    roles: Object.freeze([]) as readonly MobileRole[],
    version: '1.0.0',
    defaultExpanded: false,
  }),
  Object.freeze({
    id: 'workspace/task-board',
    title: '跨岗任务看板',
    source: 'cross-role-workspace' as const,
    roles: Object.freeze([]) as readonly MobileRole[],
    version: '1.0.0',
    defaultExpanded: true,
  }),
  Object.freeze({
    id: 'workspace/dispatch-console',
    title: '调度控制台',
    source: 'cross-role-workspace' as const,
    roles: Object.freeze(['dispatcher', 'admin']) as readonly MobileRole[],
    version: '1.0.0',
    defaultExpanded: false,
  }),
]);

/** 创建带默认模块的工作区实例 */
export function createMobileSharedWorkspace(
  extra: readonly SharedModuleDefinition[] = [],
): MobileSharedWorkspace {
  const workspace = new MobileSharedWorkspace();
  workspace.registerAll(DEFAULT_SHARED_MODULES);
  workspace.registerAll(extra);
  return workspace;
}

/** 便捷函数：直接生成某岗位的工作区快照 */
export function buildWorkspaceSnapshot(
  role: MobileRole,
  extra: readonly SharedModuleDefinition[] = [],
): WorkspaceSnapshot {
  return createMobileSharedWorkspace(extra).snapshot(role);
}
