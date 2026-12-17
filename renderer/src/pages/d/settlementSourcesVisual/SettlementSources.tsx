// @ts-nocheck — 视觉稿移植（九十五节）；2026-12-10 接真数据
/**
 * 多来源结算资料核对 —— 数据来自 /api/tnet/page/settlementSources（结算单 2026020001 的 16 条来源行）
 *
 * 真实结构：一个结算单 + N 条来源行（sourceType 全为 shipment，来自 7 张发货单）
 * 字段：来源单据号 / 数量(kg/支) / 单价 / 金额 / 是否已核对
 * 实测：reconciled 16 条全为 false（老库没有核对结果），页面显示「未核对」，不写「已核对」。
 * 原设计的三类来源（销售/采购/运输）在老库这批数据里只有 shipment 一类，故按真实来源行展示。
 */
import React, { useEffect, useMemo, useState } from 'react';
import './settlementSources.css';

const TYPE_CN = { shipment: '发货出库', purchase: '采购到货', transport: '运输费用' };
const dash = (v) => (v === null || v === undefined || v === '' ? '来源缺失' : String(v));
const money = (v) => `¥${Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function SettlementSources() {
  const [items, setItems] = useState([]);
  const [settlementId, setSettlementId] = useState('');
  const [sourceIds, setSourceIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch('/api/tnet/page/settlementSources?pageSize=200')
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => {
        if (!alive) return;
        setItems(d.items || []); setSettlementId(d.settlementId || ''); setSourceIds(d.sourceIds || []);
        const f = (d.items || [])[0];
        if (f && !(d.items || []).some((x) => x.id === selected)) setSelected(f.id);
      })
      .catch((e) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const cur = items.find((x) => x.id === selected) || items[0] || null;
  const totalAmount = useMemo(() => items.reduce((a, x) => a + (Number(x.amount) || 0), 0), [items]);
  const totalKg = useMemo(() => items.reduce((a, x) => a + (Number(x.qtyKg) || 0), 0), [items]);
  const reconciledCount = useMemo(() => items.filter((x) => x.reconciled).length, [items]);

  return <main className="ssd-page">
    <header className="ssd-header"><div><p>财务结算 / 来源核对</p><h1>多来源结算资料核对</h1><span>按来源行核对数量、单价与金额；各行为独立来源，不合并计算。</span></div><a href="#settlement-journey">返回结算跟进</a></header>
    <div className="ssd-notice">本页只读：不开票、不审核、不付款。来源行金额为现有数据原值；核对结果现有数据没有记录（16 行全为未核对）。</div>

    <section className="ssd-summary">
      <div><span>结算单</span><strong>{dash(settlementId)}</strong><small>来源单据 {sourceIds.length} 张</small></div>
      <div><span>来源行</span><strong>{items.length} 行</strong><small>合计 {totalKg.toLocaleString('zh-CN', { maximumFractionDigits: 2 })} kg</small></div>
      <div><span>金额合计</span><strong>{money(totalAmount)}</strong><small>各行独立，未合并口径</small></div>
      <div><span>核对状态</span><strong>{reconciledCount} / {items.length} 已核对</strong><small>应收应付 ≠ 已收已付</small></div>
    </section>

    {loading && <p>正在读取结算来源…</p>}
    {error && <p>读取失败：{error}</p>}

    <div className="ssd-layout">
      <section className="ssd-card">
        <h2>选择业务来源</h2>
        <p>按来源行查看单据、数量与金额；来源单据号相同的行可能对应同一张出库单的多个规格。</p>
        <div className="ssd-options" aria-label="结算业务来源">{items.map((item) => <button key={item.id} type="button" aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>
          <span>第 {item.lineNo} 行 · {TYPE_CN[item.sourceType] || dash(item.sourceType)}</span>
          <small>{dash(item.sourceBillNo)} · {money(item.amount)}</small>
        </button>)}</div>
      </section>

      {cur && <section className="ssd-card ssd-detail" aria-live="polite">
        <div className="ssd-detail-head"><div><p className="ssd-kicker">结算单 {dash(cur.settlementNo)} / 第 {cur.lineNo} 行</p><h2>{TYPE_CN[cur.sourceType] || dash(cur.sourceType)}</h2></div><span>{cur.reconciled ? '已核对' : '未核对'}</span></div>
        <div className="ssd-amount"><span>本行金额</span><strong>{money(cur.amount)}</strong><small>人民币 · 现有数据原值，未扣已收或已付</small></div>
        <dl className="ssd-facts">
          <div><dt>来源单据号</dt><dd>{dash(cur.sourceBillNo)}</dd></div>
          <div><dt>数量（kg）</dt><dd>{cur.qtyKg == null ? '来源缺失' : Number(cur.qtyKg).toLocaleString('zh-CN', { maximumFractionDigits: 2 })}</dd></div>
          <div><dt>数量（支）</dt><dd>{cur.qtyPcs == null ? '来源缺失' : Number(cur.qtyPcs).toLocaleString()}</dd></div>
          <div><dt>单价（元/kg）</dt><dd>{cur.unitPrice == null ? '来源缺失' : Number(cur.unitPrice).toFixed(5)}</dd></div>
          <div><dt>核对结果</dt><dd>{cur.reconciled ? '已核对' : '未核对（现有数据没有记录）'}</dd></div>
        </dl>
        <details className="ssd-check" key={cur.id}><summary>查看本行字段原文</summary>
          <dl>{Object.entries(cur).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v === null || v === '' ? '（空）' : String(v)}</dd></div>)}</dl>
        </details>
        <div className="ssd-note"><strong>收付款另行核对</strong><p>本页仅展示结算来源资料，不代表结算完成或资金已收付。</p></div>
        <div className="ssd-links"><a className="ssd-link" href="#order-settlement-demo">查看分批结算来源 →</a><a className="ssd-link" href="#finance">查看财务工作区 →</a></div>
        <small className="ssd-hint">进入后请重新选择单据，不自动带入。</small>
      </section>}
    </div>
  </main>;
}
