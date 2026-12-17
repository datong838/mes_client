import React from 'react';
import { useRuleGovernance, type ConfigGovernanceSummary } from './useRuleGovernance';

// N56 · ADM-02 规则参数编制 —— 真口径只读核对区。
// 集中只读展示 ruleDrafts + ruleComparison + config-governance-summary 真数；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

const ROWS: Array<{ key: keyof ConfigGovernanceSummary; label: string }> = [
  { key: 'ruleDefinitions', label: '规则定义' },
  { key: 'ruleRevisions', label: '规则版本' },
  { key: 'ruleBindings', label: '规则绑定' },
  { key: 'labelRevisions', label: '标签模板版本' },
  { key: 'accessPolicies', label: '访问策略' },
  { key: 'creditPolicies', label: '信用策略' },
  { key: 'cuttingPolicies', label: '切割策略' },
  { key: 'commissionPolicies', label: '提成策略' },
  { key: 'engineeringParams', label: '工程参数' },
  { key: 'importTemplates', label: '导入模板' },
];

export default function RuleGovernanceReview() {
  const { loading, error, draftsTotal, comparisonTotal, summary, comparisonNote, note } =
    useRuleGovernance();

  return (
    <section
      className="adm-reality-review"
      data-testid="rule-governance-review"
      aria-label="规则参数编制真口径核对"
    >
      <div className="ui-panel-head">
        <h3>规则参数编制真口径（只读核对）</h3>
      </div>
      {loading ? (
        <p className="adm-reality-note">正在读取规则参数编制真口径…</p>
      ) : error ? (
        <p className="adm-reality-empty">读取失败：{error}</p>
      ) : !summary ? (
        <p className="adm-reality-empty">规则参数编制真口径暂不可用。</p>
      ) : (
        <>
          <div className="adm-reality-grid">
            <div className="adm-reality-cell">
              <small>规则草稿</small>
              <strong>{fmt(draftsTotal)}</strong>
            </div>
            <div className="adm-reality-cell">
              <small>规则对比</small>
              <strong>{fmt(comparisonTotal)}</strong>
            </div>
            {ROWS.map((r) => (
              <div className="adm-reality-cell" key={r.key}>
                <small>{r.label}</small>
                <strong>{fmt(summary[r.key])}</strong>
              </div>
            ))}
          </div>
          {comparisonNote ? <p className="adm-reality-note">{comparisonNote}</p> : null}
          {note ? <p className="adm-reality-note">{note}</p> : null}
          <p className="adm-reality-foot">
            来源：GET /api/tnet/page/ruleDrafts · /api/tnet/page/ruleComparison ·
            /api/tnet/page/config-governance-summary · 只读核对，不写任何业务状态。
          </p>
        </>
      )}
    </section>
  );
}
