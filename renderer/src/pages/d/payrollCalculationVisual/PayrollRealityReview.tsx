import React from 'react';
import { usePayrollReality, type PayrollRealitySummary } from './usePayrollReality';

// N50 · HR-02 工资与提成草算 —— 真口径只读核对区。
// 集中只读展示 payroll-summary（6 项）+ payroll-checks + payroll/variance 的真数；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

const ROWS: Array<{ key: keyof PayrollRealitySummary; label: string }> = [
  { key: 'runs', label: '工资批次' },
  { key: 'lines', label: '工资行' },
  { key: 'adjustments', label: '工资调整' },
  { key: 'statements', label: '工资单' },
  { key: 'employees', label: '员工' },
  { key: 'laborDays', label: '日工时' },
];

export default function PayrollRealityReview() {
  const { loading, error, summary, note, checksTotal, varianceTotal, varianceNote } = usePayrollReality();

  return (
    <section
      className="pay-reality-review"
      data-testid="payroll-reality-review"
      aria-label="工资与提成真口径核对"
    >
      <div className="ui-panel-head">
        <h3>工资与提成真口径（只读核对）</h3>
      </div>
      {loading ? (
        <p className="pay-reality-note">正在读取工资与提成真口径…</p>
      ) : error ? (
        <p className="pay-reality-empty">读取失败：{error}</p>
      ) : !summary ? (
        <p className="pay-reality-empty">工资与提成真口径暂不可用。</p>
      ) : (
        <>
          <div className="pay-reality-grid">
            {ROWS.map((r) => (
              <div className="pay-reality-cell" key={r.key}>
                <small>{r.label}</small>
                <strong>{fmt(summary[r.key])}</strong>
              </div>
            ))}
            <div className="pay-reality-cell">
              <small>工资检查</small>
              <strong>{fmt(checksTotal)}</strong>
            </div>
            <div className="pay-reality-cell">
              <small>工资偏差</small>
              <strong>{fmt(varianceTotal)}</strong>
            </div>
          </div>
          {note ? <p className="pay-reality-note">{note}</p> : null}
          {varianceNote ? <p className="pay-reality-note">{varianceNote}</p> : null}
          <p className="pay-reality-foot">
            来源：GET /api/tnet/page/payroll-summary · /api/tnet/payroll-checks · /api/tnet/payroll/variance · 只读核对，不写任何业务状态。
          </p>
        </>
      )}
    </section>
  );
}
