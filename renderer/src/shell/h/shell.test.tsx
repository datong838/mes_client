import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  HShellError,
  H_NAV_ITEMS,
  assertAuthorizedModule,
  isHModuleId,
  type HAuthState,
  type HModuleId,
  type HShellApiClient,
} from './shell.js';

const authorizedAuth: HAuthState = {
  authorized: true,
  modules: ['h.dashboard', 'h.tasks', 'h.scan', 'h.profile'],
};

const deniedAuth: HAuthState = {
  authorized: false,
  modules: [],
  reason: '账号未授权 H 模块',
};

function makeClient(auth: HAuthState): HShellApiClient {
  return {
    fetchHAuth: vi.fn(async () => auth),
  };
}

describe('T-H1-shell 契约', () => {
  it('正常路径：导航项齐全且授权模块校验通过', () => {
    expect(H_NAV_ITEMS.length).toBeGreaterThan(0);
    for (const item of H_NAV_ITEMS) {
      expect(isHModuleId(item.id)).toBe(true);
      expect(() => assertAuthorizedModule(authorizedAuth, item.id)).not.toThrow();
    }
  });

  it('参数非法：非法模块 id 被拒绝', () => {
    expect(isHModuleId('h.unknown')).toBe(false);
    expect(isHModuleId(42)).toBe(false);
    expect(() =>
      assertAuthorizedModule(authorizedAuth, 'h.unknown' as HModuleId),
    ).toThrowError(HShellError);
  });

  it('重复提交（幂等）：多次拉取授权结果一致且未授权整端阻断', async () => {
    const client = makeClient(deniedAuth);
    const first = await client.fetchHAuth();
    const second = await client.fetchHAuth();
    expect(first).toEqual(second);
    expect(first.authorized).toBe(false);
    expect(() => assertAuthorizedModule(first, 'h.dashboard')).toThrowError(
      /未授权/,
    );
    expect(client.fetchHAuth).toHaveBeenCalledTimes(2);
  });
});
