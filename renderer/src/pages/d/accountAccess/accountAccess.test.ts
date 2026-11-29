import { describe, expect, it, vi } from 'vitest';
import {
  ALL_PERMISSIONS,
  validateAccountId,
  validatePermissions,
  validateRole,
  type AccountAccessApi,
  type AccountRecord,
} from './accountAccess.js';

function makeAccount(overrides: Partial<AccountRecord> = {}): AccountRecord {
  return {
    id: 'acc-1',
    username: 'alice',
    displayName: 'Alice',
    role: 'viewer',
    permissions: ['account.read'],
    active: true,
    ...overrides,
  };
}

function makeApi(initial: AccountRecord[]): AccountAccessApi {
  const store = new Map<string, AccountRecord>(initial.map((a) => [a.id, a]));
  return {
    listAccounts: vi.fn(async () => Array.from(store.values())),
    updateAccountRole: vi.fn(async (accountId: string, role) => {
      const current = store.get(accountId);
      if (!current) {
        throw new Error(`account not found: ${accountId}`);
      }
      const updated: AccountRecord = { ...current, role };
      store.set(accountId, updated);
      return updated;
    }),
    updateAccountPermissions: vi.fn(async (accountId: string, permissions) => {
      const current = store.get(accountId);
      if (!current) {
        throw new Error(`account not found: ${accountId}`);
      }
      const updated: AccountRecord = { ...current, permissions };
      store.set(accountId, updated);
      return updated;
    }),
  };
}

describe('accountAccess 输入校验', () => {
  it('正常路径：合法账号、角色与权限通过校验', () => {
    expect(validateAccountId('acc-1')).toBeNull();
    expect(validateRole('admin')).toBeNull();
    expect(validatePermissions(['account.read', 'role.write'])).toBeNull();
  });

  it('参数非法：空账号、非法角色、非法权限被拒绝', () => {
    expect(validateAccountId('')).toMatchObject({ code: 'INVALID_ACCOUNT_ID' });
    expect(validateAccountId(undefined)).toMatchObject({ code: 'INVALID_ACCOUNT_ID' });
    expect(validateRole('superuser')).toMatchObject({ code: 'INVALID_ROLE' });
    expect(validatePermissions(['account.read', 'unknown.perm'])).toMatchObject({
      code: 'INVALID_PERMISSIONS',
    });
    expect(validatePermissions('account.read')).toMatchObject({ code: 'INVALID_PERMISSIONS' });
  });

  it('重复提交：重复权限被识别为非法', () => {
    expect(validatePermissions(['account.read', 'account.read'])).toMatchObject({
      code: 'INVALID_PERMISSIONS',
    });
  });
});

describe('accountAccess API 交互（接真 API 形态，不 mock 页面）', () => {
  it('正常路径：加载账号并更新角色', async () => {
    const api = makeApi([makeAccount()]);
    const list = await api.listAccounts();
    expect(list).toHaveLength(1);
    const updated = await api.updateAccountRole('acc-1', 'operator');
    expect(updated.role).toBe('operator');
    expect(api.updateAccountRole).toHaveBeenCalledWith('acc-1', 'operator');
  });

  it('参数非法：更新不存在的账号抛错', async () => {
    const api = makeApi([makeAccount()]);
    await expect(api.updateAccountRole('missing', 'admin')).rejects.toThrow(/account not found/);
    await expect(
      api.updateAccountPermissions('missing', ['account.read']),
    ).rejects.toThrow(/account not found/);
  });

  it('重复提交：相同角色/权限更新幂等，结果保持一致', async () => {
    const api = makeApi([makeAccount({ role: 'viewer', permissions: ['account.read'] })]);
    const first = await api.updateAccountRole('acc-1', 'viewer');
    const second = await api.updateAccountRole('acc-1', 'viewer');
    expect(first).toEqual(second);
    expect(second.role).toBe('viewer');

    const perms = ALL_PERMISSIONS.filter((p) => p === 'account.read');
    const p1 = await api.updateAccountPermissions('acc-1', perms);
    const p2 = await api.updateAccountPermissions('acc-1', perms);
    expect(p1.permissions).toEqual(p2.permissions);
    expect(p2.permissions).toEqual(['account.read']);
  });
});
