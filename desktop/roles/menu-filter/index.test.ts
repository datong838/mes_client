import { describe, expect, it } from 'vitest';
import {
  MenuFilterError,
  MenuFilterService,
  filterMenuByRoles,
  isMenuFilterError,
  validateMenuTree,
  validateUserContext,
  type MenuNode,
} from './index.js';

const menu: MenuNode[] = [
  {
    id: 'dashboard',
    label: '工作台',
  },
  {
    id: 'iam',
    label: '权限管理',
    roles: ['admin'],
    children: [
      { id: 'iam.users', label: '用户管理', roles: ['admin'] },
      { id: 'iam.roles', label: '角色管理', roles: ['admin', 'auditor'] },
    ],
  },
  {
    id: 'tnet',
    label: '网络',
    roles: ['admin', 'operator'],
    children: [
      { id: 'tnet.nodes', label: '节点', roles: ['operator'] },
      { id: 'tnet.audit', label: '审计', roles: ['auditor'] },
    ],
  },
];

describe('filterMenuByRoles', () => {
  it('正常路径：按角色过滤菜单树', () => {
    const result = filterMenuByRoles(menu, ['operator']);
    expect(result.map((n) => n.id)).toEqual(['dashboard', 'tnet']);
    const tnet = result.find((n) => n.id === 'tnet');
    expect(tnet?.children?.map((n) => n.id)).toEqual(['tnet.nodes']);
  });

  it('正常路径：admin 可见全部节点', () => {
    const result = filterMenuByRoles(menu, ['admin']);
    expect(result.map((n) => n.id)).toEqual(['dashboard', 'iam', 'tnet']);
    const iam = result.find((n) => n.id === 'iam');
    expect(iam?.children?.map((n) => n.id)).toEqual(['iam.users', 'iam.roles']);
  });

  it('参数非法：角色列表含非字符串抛 INVALID_ROLES', () => {
    expect(() => filterMenuByRoles(menu, ['admin', 123 as unknown as string])).toThrow(
      MenuFilterError,
    );
    try {
      filterMenuByRoles(menu, [null as unknown as string]);
    } catch (err) {
      expect(isMenuFilterError(err)).toBe(true);
      if (isMenuFilterError(err)) {
        expect(err.code).toBe('INVALID_ROLES');
      }
    }
  });

  it('幂等：重复过滤结果一致且不修改入参', () => {
    const snapshot = JSON.stringify(menu);
    const first = filterMenuByRoles(menu, ['auditor']);
    const second = filterMenuByRoles(menu, ['auditor']);
    expect(second).toEqual(first);
    expect(JSON.stringify(menu)).toBe(snapshot);
  });
});

describe('validateMenuTree', () => {
  it('正常路径：合法菜单树通过校验', () => {
    const result = validateMenuTree(menu);
    expect(result).toHaveLength(3);
    expect(result[1]?.children).toHaveLength(2);
  });

  it('参数非法：非数组抛 INVALID_MENU_TREE', () => {
    expect(() => validateMenuTree({})).toThrow(MenuFilterError);
    try {
      validateMenuTree('bad');
    } catch (err) {
      expect(isMenuFilterError(err)).toBe(true);
      if (isMenuFilterError(err)) {
        expect(err.code).toBe('INVALID_MENU_TREE');
      }
    }
  });

  it('参数非法：节点缺 id 抛错', () => {
    expect(() => validateMenuTree([{ label: 'x' }])).toThrow(MenuFilterError);
  });

  it('幂等：重复校验结果一致', () => {
    expect(validateMenuTree(menu)).toEqual(validateMenuTree(menu));
  });
});

describe('validateUserContext', () => {
  it('正常路径：合法上下文通过校验', () => {
    const ctx = validateUserContext({ userId: 'u1', roles: ['admin'] });
    expect(ctx).toEqual({ userId: 'u1', roles: ['admin'] });
  });

  it('参数非法：缺 userId 抛 INVALID_USER_CONTEXT', () => {
    try {
      validateUserContext({ roles: ['admin'] });
    } catch (err) {
      expect(isMenuFilterError(err)).toBe(true);
      if (isMenuFilterError(err)) {
        expect(err.code).toBe('INVALID_USER_CONTEXT');
      }
    }
  });

  it('幂等：重复校验结果一致', () => {
    const raw = { userId: 'u1', roles: ['admin', 'operator'] };
    expect(validateUserContext(raw)).toEqual(validateUserContext(raw));
  });
});

describe('MenuFilterService', () => {
  it('正常路径：校验并过滤', () => {
    const service = new MenuFilterService();
    const result = service.filter(menu, { userId: 'u1', roles: ['auditor'] });
    expect(result.map((n) => n.id)).toEqual(['dashboard', 'iam', 'tnet']);
    const iam = result.find((n) => n.id === 'iam');
    expect(iam?.children?.map((n) => n.id)).toEqual(['iam.roles']);
  });

  it('参数非法：上下文非法抛错', () => {
    const service = new MenuFilterService();
    expect(() => service.filter(menu, { userId: '', roles: [] })).toThrow(MenuFilterError);
  });

  it('幂等：重复调用结果一致', () => {
    const service = new MenuFilterService();
    const ctx = { userId: 'u1', roles: ['operator'] };
    expect(service.filter(menu, ctx)).toEqual(service.filter(menu, ctx));
  });
});
