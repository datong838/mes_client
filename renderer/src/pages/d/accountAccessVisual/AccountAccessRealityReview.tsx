import React from 'react';
import { useAccountAccessReality, type AccountAccessSummary } from './useAccountAccessReality';

// N55 · ADM-01 账号与权限 —— 真口径只读核对区。
// 集中只读展示 accounts + account-access-summary 真数；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

const ROWS: Array<{ key: keyof AccountAccessSummary; label: string }> = [
  { key: 'accounts', label: '账号' },
  { key: 'activeAccounts', label: '启用账号' },
  { key: 'disabledAccounts', label: '禁用账号' },
  { key: 'roleBindings', label: '角色绑定' },
  { key: 'permissions', label: '权限' },
  { key: 'employees', label: '员工' },
  { key: 'roleRevisions', label: '角色版' },
  { key: 'roleRules', label: '角色规则' },
  { key: 'roleAssignments', label: '派任' },
  { key: 'scopeRevisions', label: '范围版' },
  { key: 'scopeSelectors', label: '范围选择器' },
  { key: 'delegations', label: '委托' },
  { key: 'emergencyGrants', label: '紧急授权' },
  { key: 'ownershipReviews', label: '所有权复核' },
];

export default function AccountAccessRealityReview() {
  const { loading, error, accountsTotal, summary, note } = useAccountAccessReality();

  return (
    <section
      className="ac-reality-review"
      data-testid="account-access-reality-review"
      aria-label="账号与权限当前记录"
    >
      <div className="ui-panel-head">
        <h3>账号与权限当前记录（只读查看）</h3>
      </div>
      {loading ? (
        <p className="ac-reality-note">正在读取当前记录…</p>
      ) : error ? (
        <p className="ac-reality-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : !summary ? (
        <p className="ac-reality-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : (
        <>
          <div className="ac-reality-grid">
            <div className="ac-reality-cell">
              <small>账号列表</small>
              <strong>{fmt(accountsTotal)}</strong>
            </div>
            {ROWS.map((r) => (
              <div className="ac-reality-cell" key={r.key}>
                <small>{r.label}</small>
                <strong>{fmt(summary[r.key])}</strong>
              </div>
            ))}
          </div>
          {note ? <p className="ac-reality-note">{note}</p> : null}
          <p className="ac-reality-foot">以上数据取自本页现有业务记录，仅供核对，不会修改任何数据。</p>
        </>
      )}
    </section>
  );
}
