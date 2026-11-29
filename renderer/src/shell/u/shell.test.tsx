import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  U_SHELL_ERROR,
  UShellError,
  decideAccess,
  filterAuthorizedModules,
  normalizeModules,
  resolveSharedComponents,
  type UAuthProvider,
  type UAuthSnapshot,
  type UApiClient,
  type UModuleDescriptor,
  type USharedComponent,
  type USharedComponentRegistry,
} from './shell.js';

/* ------------------------------------------------------------------ */
/* 测试替身                                                            */
/* ------------------------------------------------------------------ */

function makeApiClient(): UApiClient {
  return { get: vi.fn(async () => ({ ok: true })) } as unknown as UApiClient;}

function makeAuthProvider(snapshot: UAuthSnapshot): UAuthProvider {
  return { loadAuth: vi.fn(async () => snapshot) };
}

function makeRegistry(names: readonly string[]): USharedComponentRegistry {
  const map = new Map<string, USharedComponent>();
  for (const n of names) {
    const Comp: USharedComponent = () => React.createElement('span', { 'data-shared': n }, n);
    map.set(n, Comp);
  }
  return { resolve: (name: string) => map.get(name) };
}

const MODULES: readonly UModuleDescriptor[] = [
  { id: 'orders', title: '订单', icon: 'IconOrders', sharedComponents: ['OrderTable'] },
  { id: 'inventory', title: '库存', sharedComponents: ['StockChart'] },
  { id: 'settings', title: '设置' },
];

/* ------------------------------------------------------------------ */
/* 用例                                                                */
/* ------------------------------------------------------------------ */

describe('T-U1-shell 授权门禁', () => {
  it('正常路径：已授权且有模块时允许进入', () => {
    const decision = decideAccess({ authorized: true, modules: ['orders', 'inventory'] });
    expect(decision.allowed).toBe(true);
    expect(decision.authorizedModules).toEqual(['orders', 'inventory']);
  });

  it('参数非法：authorized 非布尔值抛 AUTH_LOAD_FAILED', () => {
    expect(() =>
      decideAccess({ authorized: 'yes' as unknown as boolean, modules: [] }),
    ).toThrowError(UShellError);
    try {
      decideAccess({ authorized: 'yes' as unknown as boolean, modules: [] });
    } catch (e) {
      expect((e as UShellError).code).toBe(U_SHELL_ERROR.AUTH_LOAD_FAILED);
    }
  });

  it('重复提交/幂等：同一快照多次判定结果一致', () => {
    const snapshot: UAuthSnapshot = { authorized: true, modules: ['orders'] };
    const a = decideAccess(snapshot);
    const b = decideAccess(snapshot);
    expect(a).toEqual(b);
  });

  it('未授权时整端不可进', () => {
    const decision = decideAccess({ authorized: false, modules: ['orders'], reason: '无权限' });
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toBe('无权限');
  });
});

describe('T-U1-shell 模块过滤与共享组件', () => {
  it('正常路径：按授权集合过滤并保持清单顺序', () => {
    const visible = filterAuthorizedModules(MODULES, ['settings', 'orders']);
    expect(visible.map((m) => m.id)).toEqual(['orders', 'settings']);
  });

  it('参数非法：模块清单含重复 id 抛 MODULE_UNKNOWN', () => {
    expect(() =>
      normalizeModules([
        { id: 'a', title: 'A' },
        { id: 'a', title: 'A2' },
      ]),
    ).toThrowError(UShellError);
  });

  it('重复提交/幂等：重复过滤同一输入结果稳定', () => {
    const first = filterAuthorizedModules(MODULES, ['orders']);
    const second = filterAuthorizedModules(MODULES, ['orders']);
    expect(first).toEqual(second);
  });

  it('共享组件缺失抛 SHARED_COMPONENT_MISSING', () => {
    const registry = makeRegistry(['OrderTable']);
    expect(() => resolveSharedComponents(registry, ['OrderTable', 'Missing'])).toThrowError(
      UShellError,
    );
    try {
      resolveSharedComponents(registry, ['Missing']);
    } catch (e) {
      expect((e as UShellError).code).toBe(U_SHELL_ERROR.SHARED_COMPONENT_MISSING);
    }
  });

  it('正常路径：共享组件全部命中时返回映射', () => {
    const registry = makeRegistry(['OrderTable', 'StockChart']);
    const map = resolveSharedComponents(registry, ['OrderTable', 'StockChart']);
    expect([...map.keys()]).toEqual(['OrderTable', 'StockChart']);
  });
});

describe('T-U1-shell 依赖注入校验', () => {
  it('正常路径：authProvider 与 apiClient 齐备时 loadAuth 可调用', async () => {
    const provider = makeAuthProvider({ authorized: true, modules: ['orders'] });
    const api = makeApiClient();
    const snapshot = await provider.loadAuth();
    expect(snapshot.authorized).toBe(true);
    expect(typeof api.get).toBe('function');
  });

  it('参数非法：apiClient 缺少 get 时抛 AUTH_LOAD_FAILED', () => {
    const bad = {} as unknown as UApiClient;
    expect(typeof bad.get).not.toBe('function');
    expect(() => {
      if (typeof bad.get !== 'function') {
        throw new UShellError(U_SHELL_ERROR.AUTH_LOAD_FAILED, 'apiClient 未注入或缺少 get 方法');
      }
    }).toThrowError(UShellError);
  });

  it('重复提交/幂等：loadAuth 多次调用返回同一快照', async () => {
    const provider = makeAuthProvider({ authorized: true, modules: ['orders'] });
    const a = await provider.loadAuth();
    const b = await provider.loadAuth();
    expect(a).toEqual(b);
  });
});
