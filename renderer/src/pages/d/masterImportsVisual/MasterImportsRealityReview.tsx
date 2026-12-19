import React from 'react';
import { useMasterImportsReality, type MasterImportsSummary } from './useMasterImportsReality';

// N58 · ADM-02 主资料与受控导入 —— 真口径只读核对区。
// 集中只读展示 masterImports + master-imports-board 真数；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

const ROWS: Array<{ key: Exclude<keyof MasterImportsSummary, 'legalEntityName'>; label: string }> = [
  { key: 'legalEntities', label: '法人' },
  { key: 'sites', label: '场地' },
  { key: 'partners', label: '往来单位' },
  { key: 'employees', label: '员工' },
  { key: 'labelTemplates', label: '标签模板' },
  { key: 'importTemplates', label: '受控导入模板' },
  { key: 'manifestRevisions', label: '清单版' },
  { key: 'manifestItems', label: '清单项' },
  { key: 'openingBatches', label: '期初批次' },
  { key: 'importDrafts', label: '导入草稿' },
  { key: 'retirements', label: '退役申请' },
];

export default function MasterImportsRealityReview() {
  const { loading, error, summary, evidence, stagedSources, boardLegalEntities, boardSites } =
    useMasterImportsReality();

  return (
    <section
      className="mi-reality-review"
      data-testid="master-imports-reality-review"
      aria-label="主资料与受控导入当前记录"
    >
      <div className="ui-panel-head">
        <h3>主资料与受控导入当前记录（只读查看）</h3>
      </div>
      {loading ? (
        <p className="mi-reality-note">正在读取当前记录…</p>
      ) : error ? (
        <p className="mi-reality-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : !summary ? (
        <p className="mi-reality-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : (
        <>
          <div className="mi-reality-grid">
            <div className="mi-reality-cell">
              <small>法人记录</small>
              <strong>{fmt(boardLegalEntities)}</strong>
            </div>
            <div className="mi-reality-cell">
              <small>场地记录</small>
              <strong>{fmt(boardSites)}</strong>
            </div>
            <div className="mi-reality-cell">
              <small>暂存来源</small>
              <strong>{fmt(stagedSources)}</strong>
            </div>
            {ROWS.map((r) => (
              <div className="mi-reality-cell" key={r.key}>
                <small>{r.label}</small>
                <strong>{fmt(summary[r.key])}</strong>
              </div>
            ))}
          </div>
          {evidence ? <p className="mi-reality-note">{evidence}</p> : null}
          <p className="mi-reality-foot">以上数据取自本页现有业务记录，仅供核对，不会修改任何数据。</p>
        </>
      )}
    </section>
  );
}
