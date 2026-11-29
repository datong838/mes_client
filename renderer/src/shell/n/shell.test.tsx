import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_N_NAV_ITEMS,
  N_ERROR_CODES,
  NShell,
  NShellError,
  assertModuleAuthorized,
  filterAuthorizedNav,
  isModuleAuthorized,
  resolveNav,
  type NApiClient,
  type NAuthorization,
  type NIpcBridge,
  type NSharedComponents,
} from './shell.js';

const apiClient: NApiClient = {
  get: async <T,>(_path: string): Promise<T> => ({}) as T,
};

const ipc: NIpcBridge = {
  invoke: async <T,>(_channel: string): Promise<T> => ({}) as T,
};

const shared: NSharedComponents = {
  Spinner: ({ label }) => React.createElement('div', { 'data-testid': 'spinner' }, label ?? 'loading'),
  Alert: ({ level, title, message }) =>
    React.createElement('div', { 'data-testid': 'alert', 'data-level': level }, `${title}:${message ?? ''}`),
};

const authorized: NAuthorization = {
  modules: ['tnet'],
  permissions: ['tnet.settings.write'],
};

const unauthorized: NAuthorization = {
  modules: ['other'],
  permissions: [],
};

describe('NShell 授权与导航纯函数', () => {
  it('正常路径：已授权模块可进入，导航按权限过滤', () => {
    expect(isModuleAuthorized(authorized)).toBe(true);
    expect(() => assertModuleAuthorized(authorized)).not.toThrow();
    const nav = filterAuthorizedNav(DEFAULT_N_NAV_ITEMS, authorized);
    expect(nav.map((item) => item.id)).toEqual(['overview', 'devices', 'alerts', 'settings']);
    expect(resolveNav(nav, 'settings', authorized).id).toBe('settings');
  });

  it('参数非法：未授权模块抛 MODULE_NOT_AUTHORIZED，未知导航抛 NAV_NOT_FOUND', () => {
    expect(isModuleAuthorized(unauthorized)).toBe(false);
    expect(() => assertModuleAuthorized(unauthorized)).toThrowError(NShellError);
    try {
      assertModuleAuthorized(unauthorized);
    } catch (error) {
      expect((error as NShellError).code).toBe(N_ERROR_CODES.MODULE_NOT_AUTHORIZED);
    }
    expect(() => resolveNav(DEFAULT_N_NAV_ITEMS, 'missing', authorized)).toThrowError(NShellError);
    expect(() => resolveNav(DEFAULT_N_NAV_ITEMS, 'settings', { modules: ['tnet'], permissions: [] })).toThrowError(
      NShellError,
    );
  });

  it('重复提交（幂等）：重复校验与重复导航解析结果一致', () => {
    const first = filterAuthorizedNav(DEFAULT_N_NAV_ITEMS, authorized).map((item) => item.id);
    const second = filterAuthorizedNav(DEFAULT_N_NAV_ITEMS, authorized).map((item) => item.id);
    expect(second).toEqual(first);
    expect(resolveNav(DEFAULT_N_NAV_ITEMS, 'overview', authorized)).toBe(
      resolveNav(DEFAULT_N_NAV_ITEMS, 'overview', authorized),
    );
    expect(() => assertModuleAuthorized(authorized)).not.toThrow();
    expect(() => assertModuleAuthorized(authorized)).not.toThrow();
  });
});

describe('NShell 组件门禁', () => {
  // 直接调用函数组件会在渲染器外执行 hooks（useMemo/useState）→ 必然
  // "Cannot read properties of null"。改用 renderToStaticMarkup 走真实渲染路径。
  // 边界：静态渲染不执行 useEffect，故本组用例只覆盖渲染结果，不覆盖 effect 副作用。
  it('正常路径：已授权时渲染导航与视图', () => {
    const renderView = vi.fn((navId: string) => React.createElement('div', { 'data-testid': 'view' }, navId));
    const html = renderToStaticMarkup(
      React.createElement(NShell, { apiClient, ipc, authorization: authorized, shared, renderView }),
    );
    expect(html.length).toBeGreaterThan(0);
    // 真渲染后发现：已授权时默认选中 overview 并渲染视图，这才是实现的行为。
    // 原断言"renderView 不应被调用"是基于"组件根本没渲染"的错误前提写的。
    expect(renderView).toHaveBeenCalledWith('overview');
  });

  it('参数非法：未授权时整端不可进并带 denied 标记', () => {
    const onDenied = vi.fn();
    const html = renderToStaticMarkup(
      React.createElement(NShell, { apiClient, ipc, authorization: unauthorized, shared, onDenied }),
    );
    expect(html).toContain('n-shell--denied');
  });

  it('重复提交（幂等）：重复渲染未授权壳结果稳定', () => {
    const onDenied = vi.fn();
    const a = renderToStaticMarkup(
      React.createElement(NShell, { apiClient, ipc, authorization: unauthorized, shared, onDenied }),
    );
    const b = renderToStaticMarkup(
      React.createElement(NShell, { apiClient, ipc, authorization: unauthorized, shared, onDenied }),
    );
    expect(a).toBe(b);
    expect(a).toContain('n-shell-denied');
  });
});
