// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import SendToStats from '../../../components/visualShared/SendToStats';

// 产品流转平衡：在制这一段账必须平。
//   期末在制 = 期初在制 + 投入棒 − 产出型材 − 废料
//   成品率   = 产出型材 ÷ 投入棒
// 期末算出来与账面不等的行，说明投料/产出/废料有一处记错，或者实物盘点没做。
const ROWS = [
  {id: 'P1', mat: '6063', open: 67.9, input: 101.9, output: 87.6, scrap: 6.6, close: 75.6},
  {id: 'P2', mat: '6061', open: 44.9, input: 65.7, output: 56.4, scrap: 4.4, close: 49.8},
  {id: 'P3', mat: '6005', open: 30.7, input: 49.3, output: 42.2, scrap: 3.3, close: 34.5},
  {id: 'P4', mat: '6060', open: 17.0, input: 23.0, output: 19.1, scrap: 1.9, close: 19.0},
  {id: 'P5', mat: '7005', open: 9.9, input: 13.1, output: 11.0, scrap: 1.1, close: 10.9},
];

const n = v => Number(v.toFixed(2));

export default function ProductFlowBalance() {
  const [onlyBad, setOnlyBad] = useWorkspaceState('pf.onlybad.v1', false);
  const [selected, setSelected] = useWorkspaceState('pf.sel.v1', 'P1');

  const rows = useMemo(() => ROWS.map(r => {
    const calc = n(r.open + r.input - r.output - r.scrap);
    return {...r, calc, diff: n(r.close - calc), yield: n(r.output / r.input)};
  }), []);
  const bad = rows.filter(r => Math.abs(r.diff) > 0.01);
  const filtered = onlyBad ? bad : rows;
  const current = filtered.find(r => r.id === selected) || filtered[0] || rows[0];

  const tot = {
    input: n(rows.reduce((s, r) => s + r.input, 0)),
    output: n(rows.reduce((s, r) => s + r.output, 0)),
    scrap: n(rows.reduce((s, r) => s + r.scrap, 0)),
  };
  // 保留 4 位再显示：先 toFixed(2) 会把 85.49% 显示成 85.0%，与成本页对不上
  const avgYield = Number((tot.output / tot.input).toFixed(4));

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">PR-05 · 在制与产出</p>
        <h1>产品流转平衡表</h1>
        <p className="rp-sub">在制这一段账要能对上：<b>期末 = 期初 + 投入棒 − 产出型材 − 废料</b>，成品率 = 产出 ÷ 投入。算出来与账面不等的行，就是投料、产出或废料有一处没记对。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="流转概况">
        <div><span>投入棒</span><strong>{tot.input} 吨</strong><small>本期领用</small></div>
        <div><span>产出型材</span><strong>{tot.output} 吨</strong><small>本期报工</small></div>
        <div><span>加权成品率</span><strong>{(avgYield * 100).toFixed(1)}%</strong><small>产出 ÷ 投入</small></div>
        <div><span>不平行</span><strong className={bad.length ? 'is-neg' : 'is-pos'}>{bad.length}</strong><small>{bad.length ? `${bad.map(r => r.mat).join('、')} 需核` : '全部平衡'}</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <button type="button" className="rp-chip" aria-pressed={onlyBad} onClick={() => setOnlyBad(!onlyBad)}>只看不平衡<strong>{bad.length}</strong></button>
      <SendToStats page="产品流转平衡" source="库存" label={onlyBad ? "只看不平衡" : "全部批号"} />
      <span className="rp-muted">单位吨；废料含工艺废与取样，不含返工（返工还在在制里）。</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '13%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /></colgroup>
            <thead><tr><th>材质</th><th>期初在制</th><th>投入棒</th><th>产出型材</th><th>废料</th><th>期末在制</th><th>成品率</th><th>校验</th></tr></thead>
            <tbody>{filtered.map(r => <tr key={r.id} className={`${r.id === current.id ? 'is-selected' : ''}${Math.abs(r.diff) > 0.01 ? ' is-bad' : ''}`}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.mat}</button></td>
              <td className="is-num">{r.open}</td>
              <td className="is-num">{r.input}</td>
              <td className="is-num">{r.output}</td>
              <td className="is-num">{r.scrap}</td>
              <td className="is-num">{r.close}</td>
              <td className="is-num">{(r.yield * 100).toFixed(1)}%</td>
              <td>{Math.abs(r.diff) > 0.01
                ? <span className="rp-tag is-bad">差 {r.diff > 0 ? '+' : ''}{r.diff}</span>
                : <span className="rp-tag is-ok">平</span>}</td>
            </tr>)}</tbody>
          </table>
          {!filtered.length && <p className="empty-state">本期全部平衡。</p>}
        </div>
        <p className="rp-muted">合计：投入 {tot.input} − 产出 {tot.output} − 废料 {tot.scrap} = 留在在制 {n(tot.input - tot.output - tot.scrap)} 吨（含期初变化）。</p>
      </section>

      <aside className="rp-detail" aria-label="行说明">
        <header className="rp-detail-head"><small>2026-11 · 在制段</small><strong>{current.mat}</strong></header>
        <dl className="rp-facts">
          <div><dt>期初在制</dt><dd>{current.open} 吨</dd></div>
          <div><dt>投入棒</dt><dd>{current.input} 吨</dd></div>
          <div><dt>产出型材</dt><dd>{current.output} 吨</dd></div>
          <div><dt>废料</dt><dd>{current.scrap} 吨</dd></div>
          <div><dt>账面期末</dt><dd>{current.close} 吨</dd></div>
          <div><dt>算得期末</dt><dd>{current.calc} 吨</dd></div>
          <div><dt>差异</dt><dd>{current.diff === 0 ? '0（平）' : `${current.diff} 吨`}</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>怎么算的</strong><small>两个式子</small></p>
          <p className="rp-formula">
            期末 = {current.open} + {current.input} − {current.output} − {current.scrap} = <b>{current.calc} 吨</b><br />
            成品率 = {current.output} ÷ {current.input} = <b>{(current.yield * 100).toFixed(1)}%</b>
          </p>
        </div>

        {Math.abs(current.diff) > 0.01
          ? <p className="rp-warn"><Warning size={15} />账面期末 {current.close}、算得 {current.calc}，差 {current.diff} 吨：先查本期有没有漏报工或漏记废料，再决定是补单还是盘点。</p>
          : <p className="rp-muted">这一行平；成品率 {Math.round(current.yield * 1000) / 10}% 与工艺标准（约 85–86%）同向，无异常。</p>}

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
      </aside>
    </div>
  </div>;
}
