import React from 'react';
import { useManagementOverviewReality } from './useManagementOverviewReality';

// N62 · MGT-01 经营指标与风险解释 —— 真口径只读核对区。
// 集中只读展示 management-overview-reality 的 9 项指标真值；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。

const LABEL: Record<string, string> = {
  outstanding: '客户未发量',
  production: '完工产量',
  quality: '质量待处置',
  inventory: '库存',
  overdue: '客户往来余额',
  cost: '成本',
  energy: '能源',
  downtime: '停机',
  risk: '风险吨',
};

const STATE_TEXT: Record<string, string> = {
  known: '已取得',
  zero: '源表为空',
  unknown: '待核',
};

export default function ManagementOverviewRealityReview() {
  const { loading, error, facts } = useManagementOverviewReality();
  const entries = facts ? Object.entries(facts) : [];

  return (
    <section
      className="mo-reality-review"
      data-testid="management-overview-reality-review"
      aria-label="经营指标与风险解释真口径核对"
    >
      <div className="ui-panel-head">
        <h3>经营指标与风险解释真口径（只读核对）</h3>
      </div>
      {loading ? (
        <p className="mo-reality-note">正在读取经营指标真口径…</p>
      ) : error ? (
        <p className="mo-reality-empty">读取失败：{error}</p>
      ) : !facts || !entries.length ? (
        <p className="mo-reality-empty">经营指标真口径暂不可用。</p>
      ) : (
        <>
          <div className="mo-reality-grid">
            {entries.map(([key, fact]) => (
              <div className="mo-reality-cell" key={key}>
                <small>{LABEL[key] || key}</small>
                <strong>
                  {fact.value} {fact.unit}
                </strong>
                <em>{STATE_TEXT[fact.state] || fact.state}</em>
              </div>
            ))}
          </div>
          {entries.some(([, f]) => f.note) ? (
            <ul className="mo-reality-notes">
              {entries
                .filter(([, f]) => f.note)
                .map(([key, f]) => (
                  <li key={key}>
                    <strong>{LABEL[key] || key}：</strong>
                    {f.note}
                  </li>
                ))}
            </ul>
          ) : null}
          <p className="mo-reality-foot">
            来源：GET /api/tnet/page/management-overview-reality · 只读核对，不写任何业务状态。
          </p>
        </>
      )}
    </section>
  );
}
