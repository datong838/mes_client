import { describe, expect, it } from 'vitest';
import {
  DEFAULT_NAV_ITEMS,
  W_MODULE_ID,
  WShellError,
  WShellErrorCode,
  isWModuleAuthorized,
  normalizeNavItems,
  resolveRoute,
  resolveSharedComponent,
  validateShellProps,
  type SharedComponent,
  type WShellApiClient,
  type WShellBridge,
  type WShellSession,
} from './shell.js';

const grantedSession: WShellSession = {
  userId: 'u-1',
  displayName: 'Tester',
  grants: [{ moduleId: W_MODULE_ID, granted: true }],
};

const deniedSession: WShellSession = {
  userId: 'u-2',
  displayName: 'NoAccess',
  grants: [{ moduleId: W_MODULE_ID, granted: false }],
};

const bridge: WShellBridge = {
  platform: 'win32',
  getSession: async () => grantedSession,
  onSessionChanged: () => () => undefined,
};

const api: WShellApiClient = {
  get: async <T,>() => ({}) as T,
};

const shared: Record<string, SharedComponent> = {
  'w:overview': () => null,
};

function expectWShellError(fn: () => unknown, code: WShellErrorCode): void {
  try {
    fn();
  } catch (err) {
    expect(err).toBeInstanceOf(WShellError);
    expect((err as WShellError).code).toBe(code);
    return;
  }
  throw new Error(`期望抛出 ${code}，但未抛出`);
}

describe('W1.shell 正常路径', () => {
  it('授权会话可通过门禁，导航与路由解析正常', () => {
    expect(isWModuleAuthorized(grantedSession)).toBe(true);
    const nav = normalizeNavItems(undefined);
    expect(nav.length).toBe(DEFAULT_NAV_ITEMS.length);
    expect(resolveRoute(undefined, nav)).toBe(nav[0].id);
    expect(resolveRoute('tasks', nav)).toBe('tasks');
    expect(resolveSharedComponent(shared, 'w:overview')).toBe(shared['w:overview']);
  });

  it('入参齐备时校验通过', () => {
    expect(() => validateShellProps({ bridge, api, shared })).not.toThrow();
  });

  it('导航项按 order 排序并去重', () => {
    const nav = normalizeNavItems([
      { id: 'b', label: 'B', moduleId: W_MODULE_ID, order: 2 },
      { id: 'a', label: 'A', moduleId: W_MODULE_ID, order: 1 },
      { id: 'a', label: 'A2', moduleId: W_MODULE_ID, order: 3 },
    ]);
    expect(nav.map((n) => n.id)).toEqual(['a', 'b']);
  });
});

describe('W1.shell 参数非法', () => {
  it('缺少 bridge 时抛 SESSION_LOAD_FAILED', () => {
    expectWShellError(
      () => validateShellProps({ api, shared } as never),
      WShellErrorCode.SESSION_LOAD_FAILED,
    );
  });

  it('缺少共享组件注册表时抛 SHARED_COMPONENT_MISSING', () => {
    expectWShellError(
      () => validateShellProps({ bridge, api } as never),
      WShellErrorCode.SHARED_COMPONENT_MISSING,
    );
  });

  it('未知路由抛 INVALID_ROUTE', () => {
    expectWShellError(
      () => resolveRoute('not-exist', normalizeNavItems(undefined)),
      WShellErrorCode.INVALID_ROUTE,
    );
  });

  it('共享组件缺失抛 SHARED_COMPONENT_MISSING', () => {
    expectWShellError(
      () => resolveSharedComponent(shared, 'w:missing'),
      WShellErrorCode.SHARED_COMPONENT_MISSING,
    );
  });
});

describe('W1.shell 未授权与幂等', () => {
  it('未授权 W 模块时整端不可进', () => {
    expect(isWModuleAuthorized(deniedSession)).toBe(false);
    expect(isWModuleAuthorized(null)).toBe(false);
    expect(isWModuleAuthorized({ userId: '', displayName: '', grants: [] })).toBe(false);
  });

  it('重复校验与重复解析结果一致（幂等）', () => {
    const first = normalizeNavItems(undefined);
    const second = normalizeNavItems(undefined);
    expect(second).toEqual(first);
    expect(resolveRoute('overview', first)).toBe(resolveRoute('overview', second));
    expect(isWModuleAuthorized(grantedSession)).toBe(isWModuleAuthorized(grantedSession));
  });

  it('重复调用 validateShellProps 不产生副作用', () => {
    const props = { bridge, api, shared };
    expect(() => validateShellProps(props)).not.toThrow();
    expect(() => validateShellProps(props)).not.toThrow();
    expect(Object.keys(props).sort()).toEqual(['api', 'bridge', 'shared']);
  });
});
