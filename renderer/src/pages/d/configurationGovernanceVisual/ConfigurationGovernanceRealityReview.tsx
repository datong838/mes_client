import React from 'react';
import {
  useConfigurationGovernanceReality,
  type ConfigurationGovernanceSummary,
} from './useConfigurationGovernanceReality';

// N60 · ADM-03 校验审批与能力治理 —— 真口径只读核对区。
// 集中只读展示 configurationGovernance + config-governance-summary 真数；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

const ROWS: Array<{ key: keyof ConfigurationGovernanceSummary; label: string }> = [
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

export default function ConfigurationGovernanceRealityReview() {
  const { loading, error, summary, derivedViolations, derivedChecks, note } =
    useConfigurationGovernanceReality();

  return (
    <section
      className="cg-reality-review"
      data-testid="configuration-governance-reality-review"
      aria-label="校验审批与能力治理真口径核对"
    >
      <div className="ui-panel-head">
        <h3>校验审批与能力治理真口径（只读核对）</h3>
      </div>
      {loading ? (
        <p className="cg-reality-note">正在读取校验审批与能力治理真口径…</p>
      ) : error ? (
        <p className="cg-reality-empty">读取失败：{error}</p>
      ) : !summary ? (
        <p className="cg-reality-empty">校验审批与能力治理真口径暂不可用。</p>
      ) : (
        <>
          <div className="cg-reality-grid">
            <div className="cg-reality-cell">
              <small>派生违规</small>
              <strong>{fmt(derivedViolations)}</strong>
            </div>
            {ROWS.map((r) => (
              <div className="cg-reality-cell" key={r.key}>
                <small>{r.label}</small>
                <strong>{fmt(summary[r.key])}</strong>
              </div>
            ))}
          </div>
          {derivedChecks.length ? (
            <ul className="cg-reality-checks">
              {derivedChecks.map((c) => (
                <li key={c.id}>
                  <strong>{c.name}</strong>
                  <span>{fmt(c.violations)} 处</span>
                  {c.rule ? <em>{c.rule}</em> : null}
                </li>
              ))}
            </ul>
          ) : null}
          {note ? <p className="cg-reality-note">{note}</p> : null}
          <p className="cg-reality-foot">
            来源：GET /api/tnet/page/configurationGovernance · /api/tnet/page/config-governance-summary ·
            只读核对，不写任何业务状态。
          </p>
        </>
      )}
    </section>
  );
}
