import React from 'react';
import { usePriceRiskPlanReality } from './usePriceRiskPlanReality';

// N64 · MGT-03 价格敞口套保与资金计划 —— 真口径只读核对区。
// 集中只读展示 price-master-summary + priceRiskPlan + priceRiskPlan/plan 真数；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

export default function PriceRiskPlanRealityReview() {
  const { loading, error, master, masterNote, riskTotal, riskItems, planTotal, planItems, planNote } =
    usePriceRiskPlanReality();

  return (
    <section
      className="pr-reality-review"
      data-testid="price-risk-plan-reality-review"
      aria-label="价格敞口套保与资金计划当前记录"
    >
      <div className="ui-panel-head">
        <h3>价格敞口套保与资金计划当前记录（只读查看）</h3>
      </div>
      {loading ? (
        <p className="pr-reality-note">正在读取当前记录…</p>
      ) : error ? (
        <p className="pr-reality-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : !master ? (
        <p className="pr-reality-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : (
        <>
          <div className="pr-reality-grid">
            <div className="pr-reality-cell">
              <small>产品价</small>
              <strong>{fmt(master.productPrice)}</strong>
            </div>
            <div className="pr-reality-cell">
              <small>审核通过价</small>
              <strong>{fmt(master.approvedPrice)}</strong>
            </div>
            <div className="pr-reality-cell">
              <small>销售价</small>
              <strong>{fmt(master.salePrice)}</strong>
            </div>
            <div className="pr-reality-cell">
              <small>价格风险计划</small>
              <strong>{fmt(riskTotal)}</strong>
            </div>
            <div className="pr-reality-cell">
              <small>资金计划</small>
              <strong>{fmt(planTotal)}</strong>
            </div>
          </div>
          {riskItems.length ? (
            <ul className="pr-reality-rows">
              {riskItems.slice(0, 4).map((it) => (
                <li key={it.id}>
                  <strong>
                    {it.id} · {it.commodity || '—'}
                  </strong>
                  <span>
                    均价 {fmt(it.avgPrice)} / 市价 {fmt(it.marketPrice)} / 敞口 {fmt(it.exposure)}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          {planItems.length ? (
            <ul className="pr-reality-rows">
              {planItems.map((it) => (
                <li key={it.id}>
                  <strong>
                    {it.id} · {it.commodity || '—'} · {it.horizonDays ?? '—'} 天
                  </strong>
                  <span>
                    {fmt(it.plannedAmount)} 元 · {it.plannedDate || '—'} · {it.status || '—'}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          {masterNote ? <p className="pr-reality-note">{masterNote}</p> : null}
          {planNote ? <p className="pr-reality-note">{planNote}</p> : null}
          <p className="pr-reality-foot">以上数据取自本页现有业务记录，仅供核对，不会修改任何数据。</p>
        </>
      )}
    </section>
  );
}
