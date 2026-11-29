import { describe, expect, it } from 'vitest';

import {
  ModuleGateError,
  checkRouteAccess,
  createModuleGateRepo,
  filterMenuTree,
  guardRoute,
  isShellVisible,
  loadModuleGate,
  resolveGrantedModules,
  type Actor,
  type ApiClient,
  type MenuNode,
  type MenuResponse,
  type WhoamiResponse,
} from './module-gate.js';

function createApiClient(routes: Record<string, unknown>): ApiClient {
  return {
    async get<T>(path: string): Promise<T> {
      if (!(path in routes)) {
        throw new Error(`unexpected path: ${path}`);
      }
      return routes[path] as T;
    },
  };
}

const actor: Actor = {
  id: 'u-1',
  roles: ['admin'],
  modules: ['m-roles', 'm-users'],
};

const whoami: WhoamiResponse = { actor };

const menu: MenuResponse = {
  menu: [
    { id: 'home', title: '首页' },
    {
      id: 'roles',
      title: '角色管理',
      module: 'm-roles',
      children: [{ id: 'roles-list', title: '角色列表', module: 'm-roles' }],
    },
    { id: 'billing', title: '计费', module: 'm-billing' },
  ],
  modules: ['m-roles', 'm-users'],
};

describe('module-gate', () => {
  it('已授权 module 放行：菜单过滤、端壳可见、路由通过', async () => {
    const api = createApiClient({ '/auth/whoami': whoami, '/authz/menu': menu });
    const output = await loadModuleGate({ api });

    expect(output.state.actor.id).toBe('u-1');
    expect(output.state.modules.has('m-roles')).toBe(true);
    expect(output.visibleMenu.map((node) => node.id)).toEqual(['home', 'roles']);
    expect(isShellVisible('m-roles', output.state.modules)).toBe(true);

    const allowed = await checkRouteAccess({ api }, { path: '/roles', module: 'm-roles' });
    expect(allowed).toEqual({ allowed: true, path: '/roles' });
  });

  it('未授权 module 拦截：菜单隐藏、端壳不可见、路由重定向', async () => {
    const api = createApiClient({ '/auth/whoami': whoami, '/authz/menu': menu });
    const output = await loadModuleGate({ api });

    expect(output.visibleMenu.some((node) => node.id === 'billing')).toBe(false);
    expect(isShellVisible('m-billing', output.state.modules)).toBe(false);

    const denied = await checkRouteAccess({ api }, { path: '/billing', module: 'm-billing' });
    expect(denied).toEqual({ allowed: false, path: '/billing', redirectTo: '/403' });

    const custom = guardRoute({ path: '/billing', module: 'm-billing' }, output.state.modules, '/login');
    expect(custom).toEqual({ allowed: false, path: '/billing', redirectTo: '/login' });
  });

  it('参数非法：缺少 api 或 route.path 抛 INVALID_INPUT', async () => {
    await expect(loadModuleGate({ api: undefined as unknown as ApiClient })).rejects.toMatchObject({
      code: 'INVALID_INPUT',
    });
    await expect(
      checkRouteAccess({ api: createApiClient({}) }, { path: '' }),
    ).rejects.toBeInstanceOf(ModuleGateError);
    expect(() => guardRoute({ path: '' }, new Set<string>())).toThrow(ModuleGateError);
  });

  it('重复提交幂等：多次加载结果一致', async () => {
    const api = createApiClient({ '/auth/whoami': whoami, '/authz/menu': menu });
    const first = await loadModuleGate({ api });
    const second = await loadModuleGate({ api });

    expect(second.visibleMenu).toEqual(first.visibleMenu);
    expect([...second.state.modules].sort()).toEqual([...first.state.modules].sort());

    const repo = createModuleGateRepo(api);
    const a = await repo.fetchMenu();
    const b = await repo.fetchMenu();
    expect(b).toEqual(a);
  });

  it('resolveGrantedModules 与 filterMenuTree 合并白名单并保留公共项', () => {
    const granted = resolveGrantedModules(actor, menu);
    expect(granted.has('m-roles')).toBe(true);
    expect(granted.has('m-billing')).toBe(false);

    const nodes: readonly MenuNode[] = [
      { id: 'pub', title: '公共' },
      { id: 'secret', title: '机密', module: 'm-secret' },
    ];
    expect(filterMenuTree(nodes, granted).map((node) => node.id)).toEqual(['pub']);
  });
});
