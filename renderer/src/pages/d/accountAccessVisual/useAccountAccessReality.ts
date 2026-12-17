import { useEffect, useState } from 'react';

// N55 · ADM-01 账号与权限 —— 真口径只读 hook（接 accounts + account-access-summary）。
// 只读，不写任何业务状态；账号 466、角色绑定 5、权限 162、员工 4,030 是真的；
// 治理动作（角色版/规则/派任/范围/委托/紧急授权）全 0。

export interface AccountAccessSummary {
  accounts: number;
  activeAccounts: number;
  disabledAccounts: number;
  roleBindings: number;
  permissions: number;
  employees: number;
  roleRevisions: number;
  roleRules: number;
  roleAssignments: number;
  scopeRevisions: number;
  scopeSelectors: number;
  delegations: number;
  emergencyGrants: number;
  ownershipReviews: number;
}

export interface AccountAccessRealityState {
  loading: boolean;
  error: string | null;
  accountsTotal: number | null;
  summary: AccountAccessSummary | null;
  note: string | null;
}

export function useAccountAccessReality(): AccountAccessRealityState {
  const [state, setState] = useState<AccountAccessRealityState>({
    loading: true,
    error: null,
    accountsTotal: null,
    summary: null,
    note: null,
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof fetch !== 'function') {
          if (alive) {
            setState({
              loading: false,
              error: '当前环境不支持请求',
              accountsTotal: null,
              summary: null,
              note: null,
            });
          }
          return;
        }
        const [accRes, sumRes] = await Promise.all([
          fetch('/api/tnet/accounts'),
          fetch('/api/tnet/page/account-access-summary'),
        ]);
        if (!sumRes.ok) throw new Error(`account-access-summary HTTP ${sumRes.status}`);
        const accData = accRes.ok ? ((await accRes.json()) as { total?: number }) : null;
        const sumData = (await sumRes.json()) as { summary?: AccountAccessSummary; note?: string };
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          accountsTotal: typeof accData?.total === 'number' ? accData.total : null,
          summary: sumData.summary ?? null,
          note: sumData.note ?? null,
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            accountsTotal: null,
            summary: null,
            note: null,
          });
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
