// useAccountAccessSummary.ts —— 账号与权限页的「真实口径」（2026-12-10 Q32）
//
// 页面 0 次请求：角色模板、派任、有限委托、紧急访问、撤销清理全来自 accessModel.js +
// dataDictionary.json（DRILL- 编号）。库里真实情况见 page/account-access-summary：
//   账号 466（active 465 / disabled 1）、角色绑定 5、权限点 162、员工 4,030 是真的；
//   角色修订/规则/派任/范围/选择器/委托/紧急授权/账号归属复核 全部 0 行。
import { useEffect, useState } from 'react';

export interface AccountAccessSummary {
  loading: boolean;
  error: string;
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

const EMPTY: AccountAccessSummary = {
  loading: true, error: '', accounts: 0, activeAccounts: 0, disabledAccounts: 0,
  roleBindings: 0, permissions: 0, employees: 0, roleRevisions: 0, roleRules: 0,
  roleAssignments: 0, scopeRevisions: 0, scopeSelectors: 0, delegations: 0,
  emergencyGrants: 0, ownershipReviews: 0,
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

/** 口径一句话：数字全从端点取。 */
export function describeAccountAccess(s: AccountAccessSummary): string {
  if (s.loading) return '正在核对账号与权限记录…';
  if (s.error) return `账号与权限记录读取失败：${s.error}`;
  const actions = s.roleRevisions + s.roleRules + s.roleAssignments + s.scopeRevisions
    + s.scopeSelectors + s.delegations + s.emergencyGrants + s.ownershipReviews;
  return `现有数据：账号 ${fmt(s.accounts)} 个（正常 ${fmt(s.activeAccounts)} / 停用 ${fmt(s.disabledAccounts)}）、`
    + `角色绑定 ${fmt(s.roleBindings)}、权限点 ${fmt(s.permissions)}、员工 ${fmt(s.employees)}；`
    + `而角色修订 ${fmt(s.roleRevisions)}、角色规则 ${fmt(s.roleRules)}、派任 ${fmt(s.roleAssignments)}、`
    + `范围修订 ${fmt(s.scopeRevisions)}、范围选择器 ${fmt(s.scopeSelectors)}、委托 ${fmt(s.delegations)}、`
    + `紧急授权 ${fmt(s.emergencyGrants)}、账号归属复核 ${fmt(s.ownershipReviews)} —— `
    + `合计 ${fmt(actions)} 条权限治理记录（治理类均为 0，说明尚未建立，不是已办理）。`;
}

export function useAccountAccessSummary(): AccountAccessSummary {
  const [s, setS] = useState<AccountAccessSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/account-access-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          accounts: n(x.accounts), activeAccounts: n(x.activeAccounts),
          disabledAccounts: n(x.disabledAccounts), roleBindings: n(x.roleBindings),
          permissions: n(x.permissions), employees: n(x.employees),
          roleRevisions: n(x.roleRevisions), roleRules: n(x.roleRules),
          roleAssignments: n(x.roleAssignments), scopeRevisions: n(x.scopeRevisions),
          scopeSelectors: n(x.scopeSelectors), delegations: n(x.delegations),
          emergencyGrants: n(x.emergencyGrants), ownershipReviews: n(x.ownershipReviews),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
