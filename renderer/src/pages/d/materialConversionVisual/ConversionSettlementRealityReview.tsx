import React from 'react';
import { useConversionSettlementReality } from './useConversionSettlementReality';

// N69 · X-01 / BUY-04 废铝换棒与委外差异结算交接 —— 真口径只读核对区。
// 展示 page/aluminiumExchange 换棒单 0 与铝棒出库累计、老库出库/入库/领料三张单据真数；
// 只读核对，不办理、不写任何业务状态。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

export default function ConversionSettlementRealityReview() {
  const {
    loading,
    error,
    exchangeTotal,
    rodOutboundKg,
    scrapMaterialCount,
    outboundTotal,
    inboundTotal,
    requisitionTotal,
    note,
  } = useConversionSettlementReality();

  return (
    <section
      className="conv-settle-review"
      data-testid="conversion-settlement-reality-review"
      aria-label="废铝换棒与委外差异结算当前记录"
    >
      <div className="ui-panel-head">
        <h3>废铝换棒与委外差异结算当前记录（只读查看）</h3>
      </div>
      {loading ? (
        <p className="conv-settle-note">正在读取换棒单与材料流水底数…</p>
      ) : error ? (
        <p className="conv-settle-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : (
        <>
          <div className="conv-settle-grid">
            <div className="conv-settle-cell">
              <small>换棒单</small>
              <strong>{fmt(exchangeTotal)}</strong>
            </div>
            <div className="conv-settle-cell">
              <small>铝废料物料</small>
              <strong>{fmt(scrapMaterialCount)}</strong>
            </div>
            <div className="conv-settle-cell">
              <small>铝棒出库累计(kg)</small>
              <strong>{fmt(rodOutboundKg)}</strong>
            </div>
            <div className="conv-settle-cell">
              <small>材料出库</small>
              <strong>{fmt(outboundTotal)}</strong>
            </div>
            <div className="conv-settle-cell">
              <small>材料入库</small>
              <strong>{fmt(inboundTotal)}</strong>
            </div>
            <div className="conv-settle-cell">
              <small>领料单</small>
              <strong>{fmt(requisitionTotal)}</strong>
            </div>
          </div>
          <p className="conv-settle-note">
            换棒单 0 条：铝废料物料（pubclxx 类别 40）0 条，换棒单从新建起算；上面铝棒出库累计与材料出库/入库/领料三张单据是真实业务量，委外差异结算仍无承接表。
          </p>
          {note ? <p className="conv-settle-note">{note}</p> : null}
          <p className="conv-settle-foot">以上数据取自本页现有业务记录，仅供核对，不会修改任何数据。</p>
        </>
      )}
    </section>
  );
}
