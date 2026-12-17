import React from 'react';
import { useExpensesReality, type ExpensesRealitySummary } from './useExpensesReality';

// N48 · FIN-05 费用域真口径只读核对区：把 /api/tnet/page/expenses-summary 的 6 张真表 + 老库 schema 探针
// 集中只读展示；不办理、不写任何业务状态（B08 纪律）。原办理区不受影响。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

const ROWS: Array<{ key: keyof ExpensesRealitySummary; label: string }> = [
  { key: 'expenseDocuments', label: '费用单' },
  { key: 'lifecycleControls', label: '生命周期控制' },
  { key: 'lifecycleEvents', label: '生命周期事件' },
  { key: 'freightApplications', label: '运费费用申请' },
  { key: 'commissionAllocations', label: '佣金费用分摊' },
  { key: 'moldMaintenanceAllocations', label: '模具维修费用分摊' },
];

export default function ExpensesRealityReview() {
  const { loading, error, summary, note } = useExpensesReality();

  return (
    <section
      className="exw-reality-review"
      data-testid="expenses-reality-review"
      aria-label="费用域真口径核对"
    >
      <div className="ui-panel-head">
        <h3>费用域真口径（只读核对）</h3>
      </div>

      {loading ? (
        <p className="exw-reality-note">正在读取费用域真口径…</p>
      ) : error ? (
        <p className="exw-reality-empty">读取失败：{error}</p>
      ) : !summary ? (
        <p className="exw-reality-empty">费用域真口径暂不可用。</p>
      ) : (
        <>
          <div className="exw-reality-grid">
            {ROWS.map((r) => (
              <div className="exw-reality-cell" key={r.key}>
                <small>{r.label}</small>
                <strong>{fmt(summary[r.key])}</strong>
              </div>
            ))}
            <div className="exw-reality-cell">
              <small>老库费用目录</small>
              <strong>{fmt(summary.legacyFeeCatalog)}</strong>
            </div>
            <div className="exw-reality-cell">
              <small>老库费用明细</small>
              <strong>{fmt(summary.legacyFeeDetails)}</strong>
            </div>
            <div className="exw-reality-cell">
              <small>员工</small>
              <strong>{fmt(summary.employees)}</strong>
            </div>
          </div>
          {note ? <p className="exw-reality-note">{note}</p> : null}
          <p className="exw-reality-foot">
            来源：GET /api/tnet/page/expenses-summary · 只读核对，不写任何业务状态。
          </p>
        </>
      )}
    </section>
  );
}
