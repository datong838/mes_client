import React from 'react';
import { useReportingReality } from './useReportingReality';

// N54 · DOC-03 报表模板与受控输出 —— 真口径只读核对区。
// 集中只读展示 report-templates + controlled-outputs + reporting-summary 真数；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

const ROWS: Array<{ key: 'definitions' | 'datasets' | 'snapshots' | 'controlStates' | 'executions' | 'payrollStatements'; label: string }> = [
  { key: 'definitions', label: '报表定义' },
  { key: 'datasets', label: '数据集' },
  { key: 'snapshots', label: '数据快照' },
  { key: 'controlStates', label: '受控状态' },
  { key: 'executions', label: '执行绑定' },
  { key: 'payrollStatements', label: '工资单' },
];

export default function ReportingRealityReview() {
  const { loading, error, templatesTotal, outputsTotal, summary, note } = useReportingReality();

  return (
    <section
      className="rep-reality-review"
      data-testid="reporting-reality-review"
      aria-label="报表模板与受控输出真口径核对"
    >
      <div className="ui-panel-head">
        <h3>报表模板与受控输出真口径（只读核对）</h3>
      </div>
      {loading ? (
        <p className="rep-reality-note">正在读取报表模板与受控输出真口径…</p>
      ) : error ? (
        <p className="rep-reality-empty">读取失败：{error}</p>
      ) : !summary ? (
        <p className="rep-reality-empty">报表模板与受控输出真口径暂不可用。</p>
      ) : (
        <>
          <div className="rep-reality-grid">
            <div className="rep-reality-cell">
              <small>报表模板</small>
              <strong>{fmt(templatesTotal)}</strong>
            </div>
            <div className="rep-reality-cell">
              <small>受控输出</small>
              <strong>{fmt(outputsTotal)}</strong>
            </div>
            {ROWS.map((r) => (
              <div className="rep-reality-cell" key={r.key}>
                <small>{r.label}</small>
                <strong>{fmt(summary[r.key])}</strong>
              </div>
            ))}
          </div>
          {note ? <p className="rep-reality-note">{note}</p> : null}
          <p className="rep-reality-foot">
            来源：GET /api/tnet/report-templates · /api/tnet/controlled-outputs · /api/tnet/page/reporting-summary ·
            只读核对，不写任何业务状态。
          </p>
        </>
      )}
    </section>
  );
}
