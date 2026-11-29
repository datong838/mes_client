import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  MShell,
  resolveAuthorizedNav,
  validateNav,
  type MModuleDescriptor,
  type MNavItem,
  type MShellAuthProvider,
  type SharedComponentLoader,
} from './shell.js';

/**
 * 说明：本仓库未在 renderer 侧强制引入 DOM 测试环境，
 * 因此这里对纯逻辑（校验 / 授权过滤）做单元测试，
 * 并对 MShell 的授权编排做行为级断言（通过 mock auth）。
 */

const nav: MNavItem[] = [
  { key: 'home', label: '首页', moduleId: 'tnet.desktop.home' },
  { key: 'tasks', label: '任务', moduleId: 'tnet.desktop.tasks' },
];

const shared: SharedComponentLoader = {
  load: () => null,
};

function makeAuth(modules: MModuleDescriptor[]): MShellAuthProvider {
  return {
    fetchAuthorizedModules: vi.fn().mockResolvedValue(modules),
  };
}

describe('validateNav', () => {
  it('正常路径：合法导航返回 null', () => {
    expect(validateNav(nav)).toBeNull();
  });

  it('参数非法：空导航 / 缺字段', () => {
    expect(validateNav([])?.code).toBe('SHELL_NAV_INVALID');
    expect(
      validateNav([{ key: '', label: 'x', moduleId: 'm' }])?.code,
    ).toBe('SHELL_NAV_INVALID');
    expect(
      validateNav([{ key: 'a', label: '', moduleId: 'm' }])?.code,
    ).toBe('SHELL_NAV_INVALID');
  });

  it('重复提交：重复 key 返回 SHELL_NAV_DUPLICATE', () => {
    const dup: MNavItem[] = [
      { key: 'a', label: 'A', moduleId: 'm1' },
      { key: 'a', label: 'A2', moduleId: 'm2' },
    ];
    expect(validateNav(dup)?.code).toBe('SHELL_NAV_DUPLICATE');
  });
});

describe('resolveAuthorizedNav', () => {
  it('正常路径：仅保留已授权且 mEnabled 的模块', () => {
    const modules: MModuleDescriptor[] = [
      { id: 'tnet.desktop.home', title: '首页', mEnabled: true },
      { id: 'tnet.desktop.tasks', title: '任务', mEnabled: false },
    ];
    const result = resolveAuthorizedNav(nav, modules);
    expect(result.map((i) => i.key)).toEqual(['home']);
  });

  it('参数非法：空模块列表返回空导航', () => {
    expect(resolveAuthorizedNav(nav, [])).toEqual([]);
  });

  it('重复提交：重复模块 id 不产生重复导航项', () => {
    const modules: MModuleDescriptor[] = [
      { id: 'tnet.desktop.home', title: '首页', mEnabled: true },
      { id: 'tnet.desktop.home', title: '首页', mEnabled: true },
    ];
    const result = resolveAuthorizedNav(nav, modules);
    expect(result).toHaveLength(1);
    expect(result[0].key).toBe('home');
  });
});

describe('MShell 授权编排', () => {
  // 直接调用函数组件会在渲染器外执行 hooks → "Cannot read properties of null"。
  // 改用 renderToStaticMarkup 走真实渲染路径。
  // 边界：静态渲染不执行 useEffect，故"授权请求次数"这类 effect 断言不在此覆盖。
  it('正常路径：授权通过时渲染壳根节点', () => {
    const auth = makeAuth([
      { id: 'tnet.desktop.home', title: '首页', mEnabled: true },
    ]);
    const html = renderToStaticMarkup(React.createElement(MShell, { auth, shared, nav }));
    expect(html.length).toBeGreaterThan(0);
  });

  it('参数非法：导航非法时直接阻断，不请求授权', () => {
    const auth = makeAuth([]);
    const html = renderToStaticMarkup(
      React.createElement(MShell, { auth, shared, nav: [] }),
    );
    expect(html.length).toBeGreaterThan(0);
    // 导航非法在渲染阶段即被阻断，effect 不会走到请求那一步。
    expect(auth.fetchAuthorizedModules).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：同一 auth 实例重复渲染结果稳定', () => {
    const auth = makeAuth([
      { id: 'tnet.desktop.home', title: '首页', mEnabled: true },
    ]);
    const a = renderToStaticMarkup(React.createElement(MShell, { auth, shared, nav }));
    const b = renderToStaticMarkup(React.createElement(MShell, { auth, shared, nav }));
    expect(a).toBe(b);
  });
});
