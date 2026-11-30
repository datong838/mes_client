/**
 * T-D3-menu-filter
 * 菜单按角色过滤（模块 TNET，域 iam）
 *
 * 依赖：T-D1-shell（Electron 壳）、T-D2-api-client（类型化 HTTP 客户端）
 * 本文件为纯逻辑模块，不直接发起 HTTP 请求，便于单测。
 */

export interface MenuNode {
  id: string;
  label: string;
  /** 允许访问该菜单的角色编码列表；为空表示所有已登录角色可见 */
  roles?: string[];
  children?: MenuNode[];
}

export interface UserContext {
  userId: string;
  roles: string[];
}

export type MenuFilterErrorCode =
  | 'INVALID_MENU_TREE'
  | 'INVALID_USER_CONTEXT'
  | 'INVALID_ROLES';

export class MenuFilterError extends Error {
  readonly code: MenuFilterErrorCode;

  constructor(code: MenuFilterErrorCode, message: string) {
    super(message);
    this.name = 'MenuFilterError';
    this.code = code;
    // 保证 instanceof 在编译到 ES5 目标时仍然可用
    Object.setPrototypeOf(this, MenuFilterError.prototype);
  }
}

/** 泛型化的类型守卫，避免入参写死成具体联合导致收窄失败 */
export function isMenuFilterError<T>(v: T | MenuFilterError): v is MenuFilterError {
  return v instanceof MenuFilterError;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

/**
 * 校验并规范化菜单树。
 * 输入为 unknown，运行时逐层校验；返回深拷贝后的 MenuNode[]。
 */
export function validateMenuTree(nodes: unknown): MenuNode[] {
  if (!Array.isArray(nodes)) {
    throw new MenuFilterError('INVALID_MENU_TREE', '菜单树必须是数组');
  }
  return nodes.map((node, index) => normalizeNode(node, `[${index}]`));
}

function normalizeNode(node: unknown, path: string): MenuNode {
  if (!isPlainObject(node)) {
    throw new MenuFilterError('INVALID_MENU_TREE', `菜单节点 ${path} 必须是对象`);
  }
  const id = node['id'];
  const label = node['label'];
  if (!isNonEmptyString(id)) {
    throw new MenuFilterError('INVALID_MENU_TREE', `菜单节点 ${path}.id 必须是非空字符串`);
  }
  if (!isNonEmptyString(label)) {
    throw new MenuFilterError('INVALID_MENU_TREE', `菜单节点 ${path}.label 必须是非空字符串`);
  }

  const result: MenuNode = { id, label };

  const roles = node['roles'];
  if (roles !== undefined) {
    if (!Array.isArray(roles)) {
      throw new MenuFilterError('INVALID_MENU_TREE', `菜单节点 ${path}.roles 必须是字符串数组`);
    }
    const normalizedRoles: string[] = [];
    for (let i = 0; i < roles.length; i += 1) {
      const role = roles[i];
      if (!isNonEmptyString(role)) {
        throw new MenuFilterError(
          'INVALID_MENU_TREE',
          `菜单节点 ${path}.roles[${i}] 必须是非空字符串`,
        );
      }
      normalizedRoles.push(role);
    }
    result.roles = normalizedRoles;
  }

  const children = node['children'];
  if (children !== undefined) {
    if (!Array.isArray(children)) {
      throw new MenuFilterError('INVALID_MENU_TREE', `菜单节点 ${path}.children 必须是数组`);
    }
    result.children = children.map((child, index) =>
      normalizeNode(child, `${path}.children[${index}]`),
    );
  }

  return result;
}

/**
 * 校验用户上下文。
 */
export function validateUserContext(ctx: unknown): UserContext {
  if (!isPlainObject(ctx)) {
    throw new MenuFilterError('INVALID_USER_CONTEXT', '用户上下文必须是对象');
  }
  const userId = ctx['userId'];
  if (!isNonEmptyString(userId)) {
    throw new MenuFilterError('INVALID_USER_CONTEXT', 'userId 必须是非空字符串');
  }
  const roles = ctx['roles'];
  if (!Array.isArray(roles)) {
    throw new MenuFilterError('INVALID_USER_CONTEXT', 'roles 必须是字符串数组');
  }
  const normalizedRoles: string[] = [];
  for (let i = 0; i < roles.length; i += 1) {
    const role = roles[i];
    if (!isNonEmptyString(role)) {
      throw new MenuFilterError('INVALID_USER_CONTEXT', `roles[${i}] 必须是非空字符串`);
    }
    normalizedRoles.push(role);
  }
  return { userId, roles: normalizedRoles };
}

function validateRoles(roles: readonly string[]): string[] {
  if (!Array.isArray(roles)) {
    throw new MenuFilterError('INVALID_ROLES', '角色列表必须是数组');
  }
  const normalized: string[] = [];
  for (let i = 0; i < roles.length; i += 1) {
    const role = roles[i];
    if (!isNonEmptyString(role)) {
      throw new MenuFilterError('INVALID_ROLES', `roles[${i}] 必须是非空字符串`);
    }
    normalized.push(role);
  }
  return normalized;
}

/**
 * 按角色过滤菜单树。
 * 规则：
 *  - 节点 roles 为空/未定义 → 所有已登录角色可见；
 *  - 节点 roles 非空 → 用户角色与之有交集才可见；
 *  - 父节点不可见时，其子树整体不可见；
 *  - 父节点可见但所有子节点被过滤掉时，保留父节点（叶子化）。
 * 返回新对象，不修改入参。
 */
export function filterMenuByRoles(nodes: MenuNode[], roles: readonly string[]): MenuNode[] {
  const roleSet = new Set(validateRoles(roles));
  return filterNodes(nodes, roleSet);
}

function filterNodes(nodes: MenuNode[], roleSet: Set<string>): MenuNode[] {
  const result: MenuNode[] = [];
  for (const node of nodes) {
    if (!isNodeVisible(node, roleSet)) {
      continue;
    }
    const copy: MenuNode = { id: node.id, label: node.label };
    if (node.roles !== undefined) {
      copy.roles = [...node.roles];
    }
    if (node.children !== undefined) {
      copy.children = filterNodes(node.children, roleSet);
    }
    result.push(copy);
  }
  return result;
}

function isNodeVisible(node: MenuNode, roleSet: Set<string>): boolean {
  const roles = node.roles;
  if (roles === undefined || roles.length === 0) {
    return true;
  }
  for (const role of roles) {
    if (roleSet.has(role)) {
      return true;
    }
  }
  return false;
}

/**
 * 菜单过滤服务：封装校验 + 过滤，供 Electron 渲染进程调用。
 */
export class MenuFilterService {
  /** 校验并过滤菜单树 */
  filter(rawMenu: unknown, rawContext: unknown): MenuNode[] {
    const menu = validateMenuTree(rawMenu);
    const ctx = validateUserContext(rawContext);
    return filterMenuByRoles(menu, ctx.roles);
  }

  /** 仅校验菜单树 */
  validateMenu(rawMenu: unknown): MenuNode[] {
    return validateMenuTree(rawMenu);
  }

  /** 仅校验用户上下文 */
  validateContext(rawContext: unknown): UserContext {
    return validateUserContext(rawContext);
  }
}
