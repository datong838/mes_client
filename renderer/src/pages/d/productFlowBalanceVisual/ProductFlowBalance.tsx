// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useEffect, useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import SendToStats from '../../../components/visualShared/SendToStats';

// 产品流转平衡：在制这一段账必须平。
//   期末在制 = 期初在制 + 投入棒 − 产出型材 − 废料
//   成品率   = 产出型材 ÷ 投入棒
// 数据来源：GET /api/tnet/page/product-flow-balance
//   byAlloy[] ← 材质（合金牌号取自订单明细 clcz）+ 期末在制（wlGyStore 结存，kg→吨）
//   summary   ← 全库期初/入库/出库/期末（三项自洽，实测差额 0）
//   **投入棒 / 产出型材 / 废料 / 成品率 老库无源**：
//     投入棒：领用出库按材料码记录，材料档 pubclxx 没有合金牌号字段 → 无法按材质归集；
//     废料：wasteAlRkDetails / wasteOutDetails 在老库里只有表结构（各 1 行 schema）没有数据；
//     产出型材：报工按工序重复计量，单一材质级「产出一数」不存在。
//   所以这四列 + 校验一律 null → 页面显示 —，不补零、不估算。
const API = '/api/tnet/page/product-flow-balance';
const t = kg => (kg === null || kg === undefined ? null : Number((Number(kg) / 1000).toFixed(2)));

export default function ProductFlowBalance() {
  const [onlyBad, setOnlyBad] = useWorkspaceState('pf.onlybad.v1', false);
  const [selected, setSelected] = useWorkspaceState('pf.sel.v1', '');
  const [data, setData] = useState({byAlloy: [], summary: null, note: ''});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    fetch(API)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => { if (alive) setData({byAlloy: d.byAlloy || [], summary: d.summary || null, note: d.note || ''}); })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const rows = useMemo(() => (data.byAlloy || []).map(a => ({
    id: a.alloy,
    mat: a.alloy,
    open: a.openingT,
    input: a.inputT,
    output: a.outputT,
    scrap: a.scrapT,
    close: a.closingT,
    calc: null,
    diff: a.diffT,
    yield: a.yieldRate,
    skuRows: a.skuRows,
  })), [data]);

  const bad = rows.filter(r => r.diff !== null && Math.abs(r.diff) > 0.01);
  const filtered = onlyBad ? bad : rows;
  const current = filtered.find(r => r.id === selected) || filtered[0] || rows[0] || null;

  // 全库口径（真实、自洽）：期初由 期末−入+出 反推
  const s = data.summary || {};
  const totalClose = rows.reduce((x, r) => x + (r.close || 0), 0);
  const balanced = s.totalOpening !== undefined && s.totalOpening !== null
    ? Math.abs(s.totalOpening + s.totalInflow - s.totalOutflow - s.totalClosing) < 0.01
    : null;

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">PR-05 · 在制与产出</p>
        <h1>产品流转平衡表</h1>
        <p className="rp-sub">在制这一段账要能对上：<b>期末 = 期初 + 投入棒 − 产出型材 − 废料</b>，成品率 = 产出 ÷ 投入。算出来与账面不等的行，就是投料、产出或废料有一处没记对。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="流转概况">
        <div><span>投入棒</span><strong>—</strong><small>领料无合金牌号</small></div>
        <div><span>产出型材</span><strong>—</strong><small>报工按工序重复计量</small></div>
        <div><span>加权成品率</span><strong>—</strong><small>缺投入侧</small></div>
        <div><span>全库校验</span><strong className={balanced === false ? 'is-neg' : 'is-pos'}>{balanced === null ? '—' : balanced ? '平' : '不平'}</strong><small>{balanced === null ? '—' : `期初+入−出 = 期末（${s.skuCount ?? 0} 个型材号）`}</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <button type="button" className="rp-chip" aria-pressed={onlyBad} disabled
        title="现有数据缺投入棒/废料，期末与算式无法比对，校验列不可算"
        onClick={() => setOnlyBad(!onlyBad)}>只看不平衡<strong>—</strong></button>
      <SendToStats page="产品流转平衡" source="库存" label={onlyBad ? "只看不平衡" : "全部材质"} />
      <span className="rp-muted">单位吨；期末在制取 wlGyStore 结存（含负数，负数=欠料）。</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '13%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /></colgroup>
            <thead><tr><th>材质</th><th>期初在制</th><th>投入棒</th><th>产出型材</th><th>废料</th><th>期末在制</th><th>成品率</th><th>校验</th></tr></thead>
            <tbody>{filtered.map(r => <tr key={r.id} className={`${current && r.id === current.id ? 'is-selected' : ''}${r.diff !== null && Math.abs(r.diff) > 0.01 ? ' is-bad' : ''}`}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.mat}</button></td>
              <td className="is-num">{r.open === null ? '—' : r.open}</td>
              <td className="is-num">{r.input === null ? '—' : r.input}</td>
              <td className="is-num">{r.output === null ? '—' : r.output}</td>
              <td className="is-num">{r.scrap === null ? '—' : r.scrap}</td>
              <td className="is-num">{r.close === null ? '—' : r.close}</td>
              <td className="is-num">{r.yield === null ? '—' : `${(r.yield * 100).toFixed(1)}%`}</td>
              <td>{r.diff === null
                ? <span className="rp-tag">—</span>
                : Math.abs(r.diff) > 0.01
                  ? <span className="rp-tag is-bad">差 {r.diff > 0 ? '+' : ''}{r.diff}</span>
                  : <span className="rp-tag is-ok">平</span>}</td>
            </tr>)}</tbody>
          </table>
          {!loading && !filtered.length && <p className="empty-state">{err ? `取数失败：${err}` : onlyBad ? '没有可校验的行（缺投入与废料，校验列全部不可算）。' : '没有在制结存记录。'}</p>}
        </div>
        <p className="rp-muted">
          全库口径（吨，{s.monthCount ?? 0} 个月）：期初 {t(s.totalOpening) ?? '—'} + 入库 {t(s.totalInflow) ?? '—'} − 出库 {t(s.totalOutflow) ?? '—'} = 期末 {t(s.totalClosing) ?? '—'}
          {balanced === null ? '' : `（${balanced ? '自洽' : '不平'}）`}；按材质合计期末 {Number(totalClose.toFixed(2))} 吨。
        </p>
      </section>

      <aside className="rp-detail" aria-label="行说明">
        {current ? <>
          <header className="rp-detail-head"><small>{data.summary ? '当期在制段' : '在制段'} · {current.skuRows} 个型材号</small><strong>{current.mat}</strong></header>
          <dl className="rp-facts">
            <div><dt>期初在制</dt><dd>{current.open === null ? '—' : `${current.open} 吨`}</dd></div>
            <div><dt>投入棒</dt><dd>{current.input === null ? '—' : `${current.input} 吨`}</dd></div>
            <div><dt>产出型材</dt><dd>{current.output === null ? '—' : `${current.output} 吨`}</dd></div>
            <div><dt>废料</dt><dd>{current.scrap === null ? '—' : `${current.scrap} 吨`}</dd></div>
            <div><dt>期末在制</dt><dd>{current.close === null ? '—' : `${current.close} 吨`}</dd></div>
            <div><dt>算得期末</dt><dd>—</dd></div>
            <div><dt>差异</dt><dd>{current.diff === null ? '—' : `${current.diff} 吨`}</dd></div>
          </dl>

          <div className="rp-block">
            <p className="rp-block-head"><strong>怎么算的</strong><small>两个式子</small></p>
            <p className="rp-formula">
              期末 = 期初 + 投入 − 产出 − 废料：<b>投入棒与废料现有数据没有材质级数据，算不出来</b>。<br />
              成品率 = 产出 ÷ 投入：<b>缺投入侧，同样算不出来</b>。
            </p>
          </div>

          <p className="rp-warn"><Warning size={15} />这一列不是"忘了接"，是现有系统的账本身缺：领料出库记材料码（铝排/铝板，材料档没有合金牌号），废料表只有空壳。要补齐得先让领料与报废带上材质与批号，属于新 MES 的录入范围。</p>

          <div className="rp-block">
            <p className="rp-block-head"><strong>差额去哪儿核</strong><small>按原因点</small></p>
            <ul className="rp-facts" style={{border: 0, padding: 0}}>
              <div><dt>在制未报工</dt><dd><a className="rp-link" href="#production">现场执行与报工</a></dd></div>
              <div><dt>待检未入库</dt><dd><a className="rp-link" href="#inspection">检验任务</a></dd></div>
              <div><dt>报废未登记</dt><dd><a className="rp-link" href="#quality-case">不合格处置</a></dd></div>
              <div><dt>实际库存</dt><dd><a className="rp-link" href="#inventory">库存余额</a></dd></div>
            </ul>
          </div>

          <details className="rp-fold" open>
            <summary>为什么这三个数必须自洽</summary>
            <ul>
              <li><strong>投入</strong><span>领用出库的棒，按材质；含期初在制里已领未用的部分不重复算。</span></li>
              <li><strong>产出</strong><span>报工的实际产出，不是计划量。</span></li>
              <li><strong>废料</strong><span>工艺废 + 取样；返工不剔出在制，只在工序间移动。</span></li>
            </ul>
          </details>
          <details className="rp-fold">
            <summary>这页不能干什么</summary>
            <ul>
              <li><strong>不改在制</strong><span>只读；在制由领料与报工产生。</span></li>
              <li><strong>不做成本</strong><span>金额口径在成本页，这里只看数量。</span></li>
              <li><strong>不替代盘点</strong><span>差异要盘实物才能定，不能拿算式当结论。</span></li>
            </ul>
          </details>
        </> : <p className="empty-state">{loading ? '加载中…' : '没有材质数据。'}</p>}
      </aside>
    </div>
  </div>;
}
