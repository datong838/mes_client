import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type AccountRole = 'admin' | 'operator' | 'viewer';

export type PermissionKey =
  | 'account.read'
  | 'account.write'
  | 'role.read'
  | 'role.write'
  | 'permission.read'
  | 'permission.write';

export interface AccountRecord {
  id: string;
  username: string;
  displayName: string;
  role: AccountRole;
  permissions: PermissionKey[];
  active: boolean;
}

export interface AccountAccessApi {
  listAccounts(): Promise<AccountRecord[]>;
  updateAccountRole(accountId: string, role: AccountRole): Promise<AccountRecord>;
  updateAccountPermissions(accountId: string, permissions: PermissionKey[]): Promise<AccountRecord>;
}

export interface AccountAccessPageProps {
  api: AccountAccessApi;
}

export const ALL_PERMISSIONS: PermissionKey[] = [
  'account.read',
  'account.write',
  'role.read',
  'role.write',
  'permission.read',
  'permission.write',
];

export const ALL_ROLES: AccountRole[] = ['admin', 'operator', 'viewer'];

export type PageErrorCode =
  | 'INVALID_ACCOUNT_ID'
  | 'INVALID_ROLE'
  | 'INVALID_PERMISSIONS'
  | 'LOAD_FAILED'
  | 'SAVE_FAILED';

export interface PageError {
  code: PageErrorCode;
  message: string;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isAccountRole(value: unknown): value is AccountRole {
  return typeof value === 'string' && (ALL_ROLES as string[]).includes(value);
}

function isPermissionKey(value: unknown): value is PermissionKey {
  return typeof value === 'string' && (ALL_PERMISSIONS as string[]).includes(value);
}

export function validateAccountId(accountId: unknown): PageError | null {
  if (!isNonEmptyString(accountId)) {
    return { code: 'INVALID_ACCOUNT_ID', message: '账号 ID 不能为空' };
  }
  return null;
}

export function validateRole(role: unknown): PageError | null {
  if (!isAccountRole(role)) {
    return { code: 'INVALID_ROLE', message: `非法角色: ${String(role)}` };
  }
  return null;
}

export function validatePermissions(permissions: unknown): PageError | null {
  if (!Array.isArray(permissions)) {
    return { code: 'INVALID_PERMISSIONS', message: '权限列表必须是数组' };
  }
  const seen = new Set<string>();
  for (const item of permissions) {
    if (!isPermissionKey(item)) {
      return { code: 'INVALID_PERMISSIONS', message: `非法权限: ${String(item)}` };
    }
    if (seen.has(item)) {
      return { code: 'INVALID_PERMISSIONS', message: `重复权限: ${item}` };
    }
    seen.add(item);
  }
  return null;
}

function normalizePermissions(permissions: PermissionKey[]): PermissionKey[] {
  return ALL_PERMISSIONS.filter((p) => permissions.includes(p));
}

function samePermissions(a: PermissionKey[], b: PermissionKey[]): boolean {
  const na = normalizePermissions(a);
  const nb = normalizePermissions(b);
  return na.length === nb.length && na.every((p, i) => p === nb[i]);
}

export function AccountAccessPage({ api }: AccountAccessPageProps): JSX.Element {
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<PageError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.listAccounts();
      setAccounts(list);
    } catch (err) {
      setError({ code: 'LOAD_FAILED', message: `加载账号失败: ${(err as Error).message}` });
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRoleChange = useCallback(
    async (accountId: string, role: AccountRole): Promise<void> => {
      const idErr = validateAccountId(accountId);
      if (idErr) {
        setError(idErr);
        return;
      }
      const roleErr = validateRole(role);
      if (roleErr) {
        setError(roleErr);
        return;
      }
      const current = accounts.find((a) => a.id === accountId);
      if (current && current.role === role) {
        setNotice('角色未变化，已忽略重复提交');
        return;
      }
      setSavingId(accountId);
      setError(null);
      setNotice(null);
      try {
        const updated = await api.updateAccountRole(accountId, role);
        setAccounts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        setNotice(`已更新 ${updated.username} 的角色为 ${updated.role}`);
      } catch (err) {
        setError({ code: 'SAVE_FAILED', message: `更新角色失败: ${(err as Error).message}` });
      } finally {
        setSavingId(null);
      }
    },
    [accounts, api],
  );

  const handlePermissionToggle = useCallback(
    async (accountId: string, permission: PermissionKey): Promise<void> => {
      const idErr = validateAccountId(accountId);
      if (idErr) {
        setError(idErr);
        return;
      }
      const current = accounts.find((a) => a.id === accountId);
      if (!current) {
        setError({ code: 'INVALID_ACCOUNT_ID', message: `账号不存在: ${accountId}` });
        return;
      }
      const next = current.permissions.includes(permission)
        ? current.permissions.filter((p) => p !== permission)
        : [...current.permissions, permission];
      const permErr = validatePermissions(next);
      if (permErr) {
        setError(permErr);
        return;
      }
      if (samePermissions(current.permissions, next)) {
        setNotice('权限未变化，已忽略重复提交');
        return;
      }
      setSavingId(accountId);
      setError(null);
      setNotice(null);
      try {
        const updated = await api.updateAccountPermissions(accountId, normalizePermissions(next));
        setAccounts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        setNotice(`已更新 ${updated.username} 的权限`);
      } catch (err) {
        setError({ code: 'SAVE_FAILED', message: `更新权限失败: ${(err as Error).message}` });
      } finally {
        setSavingId(null);
      }
    },
    [accounts, api],
  );

  const summary = useMemo(() => {
    const total = accounts.length;
    const active = accounts.filter((a) => a.active).length;
    return { total, active };
  }, [accounts]);

  return (
    <section className="account-access-page" data-testid="account-access-page">
      <header className="account-access-header">
        <h1>账号、角色与权限</h1>
        <p data-testid="account-access-summary">
          共 {summary.total} 个账号，启用 {summary.active} 个
        </p>
        <button type="button" onClick={() => void load()} disabled={loading}>
          刷新
        </button>
      </header>

      {error ? (
        <div className="account-access-error" role="alert" data-testid="account-access-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {notice ? (
        <div className="account-access-notice" data-testid="account-access-notice">
          {notice}
        </div>
      ) : null}

      {loading ? (
        <div data-testid="account-access-loading">加载中…</div>
      ) : (
        <table className="account-access-table">
          <thead>
            <tr>
              <th>账号</th>
              <th>显示名</th>
              <th>角色</th>
              <th>权限</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => (
              <tr key={account.id} data-testid={`account-row-${account.id}`}>
                <td>{account.username}</td>
                <td>{account.displayName}</td>
                <td>
                  <select
                    aria-label={`角色-${account.username}`}
                    value={account.role}
                    disabled={savingId === account.id}
                    onChange={(e) => void handleRoleChange(account.id, e.target.value as AccountRole)}
                  >
                    {ALL_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  {ALL_PERMISSIONS.map((permission) => (
                    <label key={permission} className="account-access-permission">
                      <input
                        type="checkbox"
                        aria-label={`${account.username}-${permission}`}
                        checked={account.permissions.includes(permission)}
                        disabled={savingId === account.id}
                        onChange={() => void handlePermissionToggle(account.id, permission)}
                      />
                      {permission}
                    </label>
                  ))}
                </td>
                <td>{account.active ? '启用' : '停用'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default AccountAccessPage;
