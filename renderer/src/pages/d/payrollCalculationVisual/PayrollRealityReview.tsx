import React from 'react';
import { usePayrollReality, type PayrollRealityState } from './usePayrollReality';

// N50 · HR-02 工资与提成草算 —— 真口径只读核对区。
// 集中只读展示 payroll-summary + payroll-checks + payroll/variance + payrollSettlement + payslips 的真数；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。
// 2026-12-21 第二十四轮：工资单/工资条改用结算台账与工资条实际行数，说明句按现有记录生成，
// 不再显示「工资单 0 份 / 工资尚未核算」的旧口径（与 HR-03 现有工资单 PR-2026-11-ALL 对齐）。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('en-US') : '—';

export const PAYROLL_STATUS_TEXT: Record<string, string> = {
  calculated: '草算',
  published: '已发布',
  settled: '已清偿',
};

export function payrollStatusText(status: string | null | undefined): string {
  if (!status) return '—';
  return PAYROLL_STATUS_TEXT[status] ?? status;
}

export function describePayrollReality(state: PayrollRealityState): string {
  const { summary, checksTotal, varianceTotal, settlementTotal, settlementLatest, payslipsTotal } = state;
  if (!summary) return '';
  const latest = settlementLatest
    ? `（${settlementLatest.period || '—'} · ${fmt(settlementLatest.employeeCount)} 人 · ${payrollStatusText(settlementLatest.status)}）`
    : '';
  return (
    `现有工资单 ${fmt(settlementTotal ?? 0)} 张${latest}、工资条 ${fmt(payslipsTotal ?? 0)} 行、` +
    `工资核对 ${fmt(checksTotal ?? 0)} 项（偏差 ${fmt(varianceTotal ?? 0)} 项）；` +
    `历史迁移工资批次 ${fmt(summary.runs)} 条、工资行 ${fmt(summary.lines)} 行；` +
    `在册员工 ${fmt(summary.employees)} 人、日工时 ${fmt(summary.laborDays)} 行。`
  );
}

export function PayrollRealityReviewView({ state }: { state: PayrollRealityState }) {
  const { loading, error, summary, checksTotal, varianceTotal, varianceNote, settlementTotal, payslipsTotal } = state;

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
            <div className="pay-reality-cell">
              <small>工资单</small>
              <strong>{fmt(settlementTotal ?? 0)}</strong>
            </div>
            <div className="pay-reality-cell">
              <small>工资条</small>
              <strong>{fmt(payslipsTotal ?? 0)}</strong>
            </div>
            <div className="pay-reality-cell">
              <small>工资检查</small>
              <strong>{fmt(checksTotal)}</strong>
            </div>
            <div className="pay-reality-cell">
              <small>工资偏差</small>
              <strong>{fmt(varianceTotal)}</strong>
            </div>
            <div className="pay-reality-cell">
              <small>员工</small>
              <strong>{fmt(summary.employees)}</strong>
            </div>
            <div className="pay-reality-cell">
              <small>日工时</small>
              <strong>{fmt(summary.laborDays)}</strong>
            </div>
            <div className="pay-reality-cell">
              <small>工资调整</small>
              <strong>{fmt(summary.adjustments)}</strong>
            </div>
            <div className="pay-reality-cell">
              <small>历史迁移批次</small>
              <strong>{fmt(summary.runs)}</strong>
            </div>
          </div>
          <p className="pay-reality-note">{describePayrollReality(state)}</p>
          {varianceNote ? <p className="pay-reality-note">{varianceNote}</p> : null}
          <p className="pay-reality-foot">以上数据取自本页现有业务记录，仅供核对，不会修改任何数据。</p>
        </>
      )}
    </section>
  );
}

export default function PayrollRealityReview() {
  const state = usePayrollReality();
  return <PayrollRealityReviewView state={state} />;
}
