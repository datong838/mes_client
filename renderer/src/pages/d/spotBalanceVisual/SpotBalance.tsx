// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import SendToStats from '../../../components/visualShared/SendToStats';

// 现货平衡（当日）：铝棒一天的供需账。
//   可用 = 库存 + 在途到货 + 在外（委外可回） − 未产订单需棒
//   缺口 = 可用 − 安全库存    负值就是明天要补的量
// 这一页是采购与计划每天盯的那张表，四舍五入到 0.1 吨即可，不追分。
const ROWS = [
  {id: 'B1', mat: '6063', stock: 86.4, intransit: 40.0, outside: 6.0, need: 13.4, safety: 30},
  {id: 'B2', mat: '6061', stock: 42.2, intransit: 20.0, outside: 0, need: 3.7, safety: 15},
  {id: 'B3', mat: '6005', stock: 31.0, intransit: 0, outside: 10.0, need: 3.3, safety: 10},
  {id: 'B4', mat: '6060', stock: 12.6, intransit: 0, outside: 0, need: 0, safety: 6},
  {id: 'B5', mat: '7005', stock: 8.4, intransit: 0, outside: 0, need: 0, safety: 4},
  {id: 'B6', mat: '废铝（回炉）', stock: 22.0, intransit: 0, outside: 0, need: 0, safety: 8, note: '回炉料可替代部分原铝，但要按合金分堆'},
];

export default function SpotBalance() {
  const [onlyGap, setOnlyGap] = useWorkspaceState('sb.onlygap.v1', false);
  const [selected, setSelected] = useWorkspaceState('sb.sel.v1', 'B1');

  const rows = useMemo(() => ROWS.map(r => {
    const available = Number((r.stock + r.intransit + r.outside - r.need).toFixed(1));
    const gap = Number((available - r.safety).toFixed(1));
    return {...r, available, gap};
  }), []);
  const filtered = onlyGap ? rows.filter(r => r.gap < 0) : rows;
  const current = filtered.find(r => r.id === selected) || filtered[0] || rows[0];

  const total = {
    stock: Number(rows.reduce((s, r) => s + r.stock, 0).toFixed(1)),
    intransit: Number(rows.reduce((s, r) => s + r.intransit, 0).toFixed(1)),
    need: Number(rows.reduce((s, r) => s + r.need, 0).toFixed(1)),
    gap: Number(rows.reduce((s, r) => s + r.gap, 0).toFixed(1)),
  };
  const gaps = rows.filter(r => r.gap < 0);

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">PL-06 · 每日供需</p>
        <h1>现货平衡（当日）</h1>
        <p className="rp-sub">铝棒一天的供需账：<b>可用 = 库存 + 在途 + 在外（委外可回） − 未产订单需棒</b>，再减安全库存才是缺口。缺口为负，就是明天要补的量。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="当日平衡">
        <div><span>库存合计</span><strong>{total.stock} 吨</strong><small>含废铝回炉 {rows.at(-1).stock} 吨</small></div>
        <div><span>在途到货</span><strong>{total.intransit} 吨</strong><small>{rows.filter(r => r.intransit > 0).length} 个材质有在途</small></div>
        <div><span>未产需棒</span><strong>{total.need} 吨</strong><small>来自未产订单余量</small></div>
        <div><span>净余量</span><strong className={total.gap < 0 ? 'is-neg' : 'is-pos'}>{total.gap > 0 ? '+' : ''}{total.gap} 吨</strong><small>{gaps.length ? `缺口材质：${gaps.map(r => r.mat).join('、')}` : '无缺口材质，均高于安全库存'}</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <button type="button" className="rp-chip" aria-pressed={onlyGap} onClick={() => setOnlyGap(!onlyGap)}>只看缺口<strong>{gaps.length}</strong></button>
      <SendToStats page="现货平衡" source="库存" label={onlyGap ? "只看缺口" : "全部材质"} />
      <span className="rp-muted">口径：0.1 吨；在途按采购确认的到货日计，未确认的不算；在外只算可回的量。</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '17%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '13%'}} /><col style={{width: '12%'}} /><col style={{width: '10%'}} /><col style={{width: '12%'}} /></colgroup>
            <thead><tr><th>材质</th><th>库存</th><th>在途</th><th>在外</th><th>未产需棒</th><th>可用</th><th>安全</th><th>缺口</th></tr></thead>
            <tbody>
              {filtered.map(r => <tr key={r.id} className={`${r.id === current.id ? 'is-selected' : ''}${r.gap < 0 ? ' is-bad' : ''}`}>
                <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.mat}</button></td>
                <td className="is-num">{r.stock}</td>
                <td className="is-num">{r.intransit}</td>
                <td className="is-num">{r.outside}</td>
                <td className="is-num">{r.need}</td>
                <td className="is-num">{r.available}</td>
                <td className="is-num">{r.safety}</td>
                <td className={`is-num ${r.gap < 0 ? 'is-neg' : 'is-pos'}`}>{r.gap > 0 ? '+' : ''}{r.gap}</td>
              </tr>)}
              <tr>
                <td><strong>合计</strong></td><td className="is-num">{total.stock}</td><td className="is-num">{total.intransit}</td>
                <td className="is-num">{rows.reduce((s, r) => s + r.outside, 0)}</td><td className="is-num">{total.need}</td>
                <td className="is-num">{Number(rows.reduce((s, r) => s + r.available, 0).toFixed(1))}</td>
                <td className="is-num">{rows.reduce((s, r) => s + r.safety, 0)}</td>
                <td className={`is-num ${total.gap < 0 ? 'is-neg' : 'is-pos'}`}>{total.gap > 0 ? '+' : ''}{total.gap}</td>
              </tr>
            </tbody>
          </table>
          {!filtered.length && <p className="empty-state">今天没有缺口材质。</p>}
        </div>
        <p className="rp-muted">合计行是各行相加，可直接核对：库存 {total.stock} + 在途 {total.intransit} + 在外 {rows.reduce((s, r) => s + r.outside, 0)} − 需棒 {total.need} = 可用 {Number(rows.reduce((s, r) => s + r.available, 0).toFixed(1))}。</p>
      </section>

      <aside className="rp-detail" aria-label="材质平衡">
        <header className="rp-detail-head"><small>2026-11-20 · 当日</small><strong>{current.mat}</strong></header>
        <dl className="rp-facts">
          <div><dt>库存</dt><dd>{current.stock} 吨</dd></div>
          <div><dt>在途到货</dt><dd>{current.intransit} 吨</dd></div>
          <div><dt>在外（可回）</dt><dd>{current.outside} 吨</dd></div>
          <div><dt>未产需棒</dt><dd>{current.need} 吨</dd></div>
          <div><dt>可用</dt><dd>{current.available} 吨</dd></div>
          <div><dt>安全库存</dt><dd>{current.safety} 吨</dd></div>
          <div><dt>缺口</dt><dd>{current.gap > 0 ? `+${current.gap}` : current.gap} 吨</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>怎么算的</strong><small>两步</small></p>
          <p className="rp-formula">
            可用 = {current.stock} + {current.intransit} + {current.outside} − {current.need} = <b>{current.available} 吨</b><br />
            缺口 = {current.available} − {current.safety} = <b>{current.gap} 吨</b>
          </p>
        </div>

        {current.gap < 0
          ? <p className="rp-warn"><Warning size={15} />{current.mat} 缺口 {-current.gap} 吨：先看到货能否提前，再补采购；不要用别的材质顶（合金不同，客户不认）。</p>
          : <p className="rp-muted">高于安全库存 {current.gap} 吨，今日不用补；若在途到货延期，缺口会重新出现。</p>}

        {current.note && <p className="rp-formula">{current.note}</p>}

        <details className="rp-fold" open>
          <summary>四个数分别从哪来</summary>
          <ul>
            <li><strong>库存</strong><span>库存余额投影，按材质汇总（含在制仓的棒料）。<a className="rp-link" href="#inventory">去看库存</a></span></li>
            <li><strong>在途</strong><span>采购订单已确认、未到货的量。<a className="rp-link" href="#procurement">去看采购单</a></span></li>
            <li><strong>在外</strong><span>委外发出、按合同可回的量；不能回的不算。<a className="rp-link" href="#subcontracting">去看委外</a></span></li>
            <li><strong>未产需棒</strong><span>来自未产订单余量，已按成品率折成棒量。<a className="rp-link" href="#unstarted-demand">去看未产余量</a></span></li>
          </ul>
        </details>
        <details className="rp-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不下采购单</strong><span>只给缺口，采购申请另办。</span></li>
            <li><strong>不改库存</strong><span>只读；到货要收货入库才变。</span></li>
            <li><strong>不跨材质替代</strong><span>合金不同不能互顶，页面不提供这种算法。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
