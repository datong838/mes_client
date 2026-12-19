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
      aria-label="工资与提成当前记录"
    >
      <div className="ui-panel-head">
        <h3>工资与提成当前记录（只读查看）</h3>
      </div>
      {loading ? (
        <p className="pay-reality-note">正在读取当前记录…</p>
      ) : error ? (
        <p className="pay-reality-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : !summary ? (
        <p className="pay-reality-empty">当前记录暂时读不到，请稍后再试。</p>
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
          <p className="pay-reality-foot">以上数据取自本页现有业务记录，仅供核对，不会修改任何数据。</p>
        </>
      )}
    </section>
  );
}
