import React from 'react';
import { useQualityPolicyReality, type QualityPolicySummary } from './useQualityPolicyReality';

// N57 · ADM-02 质量完整材料编制 —— 只读核对只读核对区。
// 集中只读展示 quality-policy-materials-reality + qualityPolicyMaterials 真数；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

const ROWS: Array<{ key: keyof QualityPolicySummary; label: string }> = [
  { key: 'obligationDefinitions', label: '义务定义' },
  { key: 'capabilityProfiles', label: '能力画像' },
  { key: 'profileAdoptions', label: '画像采纳' },
  { key: 'publisherKeys', label: '发布者键' },
  { key: 'schemaRevisions', label: 'Schema 版' },
  { key: 'planItems', label: '计划项' },
  { key: 'exemptionBases', label: '豁免依据' },
  { key: 'evidencePolicies', label: '证据策略' },
  { key: 'planRevisions', label: '计划版' },
  { key: 'characteristics', label: '质量特性' },
  { key: 'legalEntities', label: '法人' },
  { key: 'sites', label: '厂区' },
  { key: 'operationTypes', label: '工序类型' },
  { key: 'departments', label: '部门' },
];

export default function QualityPolicyRealityReview() {
  const {
    loading,
    error,
    summary,
    authoringAvailable,
    authoringBlockedReason,
    materialsTotal,
    note,
  } = useQualityPolicyReality();

  return (
    <section
      className="qpm-reality-review"
      data-testid="quality-policy-reality-review"
      aria-label="质量完整材料编制当前记录"
    >
      <div className="ui-panel-head">
        <h3>质量完整材料编制当前记录（只读查看）</h3>
      </div>
      {loading ? (
        <p className="qpm-reality-note">正在读取当前记录…</p>
      ) : error ? (
        <p className="qpm-reality-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : !summary ? (
        <p className="qpm-reality-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : (
        <>
          <div className="qpm-reality-grid">
            <div className="qpm-reality-cell">
              <small>质量政策材料</small>
              <strong>{fmt(materialsTotal)}</strong>
            </div>
            {ROWS.map((r) => (
              <div className="qpm-reality-cell" key={r.key}>
                <small>{r.label}</small>
                <strong>{fmt(summary[r.key])}</strong>
              </div>
            ))}
          </div>
          {authoringAvailable === false ? (
            <p className="qpm-reality-empty">
              材料编制当前被阻断（{authoringBlockedReason || '前置来源全 0'}）；页面按当前记录只读显示。
            </p>
          ) : null}
          {note ? <p className="qpm-reality-note">{note}</p> : null}
          <p className="qpm-reality-foot">以上数据取自本页现有业务记录，仅供核对，不会修改任何数据。</p>
        </>
      )}
    </section>
  );
}
