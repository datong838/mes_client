import React from 'react';
import { useImprovementCasesReality, type ImprovementSummary } from './useImprovementCasesReality';

// N63 · MGT-02 跨部门决策与改进闭环 —— 真口径只读核对区。
// 集中只读展示 improvement-summary + improvement-journey 真数；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

const ROWS: Array<{ key: keyof ImprovementSummary; label: string }> = [
  { key: 'events', label: '改进事件' },
  { key: 'tasks', label: '事项' },
  { key: 'planRevisions', label: '计划修订' },
  { key: 'measures', label: '措施' },
  { key: 'measureResults', label: '措施结果' },
  { key: 'assignments', label: '责任接收' },
  { key: 'verifications', label: '验证' },
  { key: 'metricComparisons', label: '指标对比' },
  { key: 'domainLinks', label: '领域结果关联' },
  { key: 'transportTrips', label: '车次台账' },
];

export default function ImprovementCasesRealityReview() {
  const { loading, error, summary, journeyTotal, note, journeyNote } = useImprovementCasesReality();

  return (
    <section
      className="ic-reality-review"
      data-testid="improvement-cases-reality-review"
      aria-label="跨部门决策与改进闭环真口径核对"
    >
      <div className="ui-panel-head">
        <h3>跨部门决策与改进闭环真口径（只读核对）</h3>
      </div>
      {loading ? (
        <p className="ic-reality-note">正在读取改进闭环真口径…</p>
      ) : error ? (
        <p className="ic-reality-empty">读取失败：{error}</p>
      ) : !summary ? (
        <p className="ic-reality-empty">改进闭环真口径暂不可用。</p>
      ) : (
        <>
          <div className="ic-reality-grid">
            <div className="ic-reality-cell">
              <small>跟进台账</small>
              <strong>{fmt(journeyTotal)}</strong>
            </div>
            {ROWS.map((r) => (
              <div className="ic-reality-cell" key={r.key}>
                <small>{r.label}</small>
                <strong>{fmt(summary[r.key])}</strong>
              </div>
            ))}
          </div>
          {note ? <p className="ic-reality-note">{note}</p> : null}
          {journeyNote ? <p className="ic-reality-note">{journeyNote}</p> : null}
          <p className="ic-reality-foot">
            来源：GET /api/tnet/page/improvement-summary · /api/tnet/page/improvement-journey ·
            只读核对，不写任何业务状态。
          </p>
        </>
      )}
    </section>
  );
}
