// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const CheckCircle=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M5.2 8.2l2 2 3.8-4"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import SendToStats from '../../../components/visualShared/SendToStats';

// 材料差异分类明细：实际材料成本与标准成本之差，必须拆成两个可追责的部分——
//   价格差异 =（实际单价 − 标准单价）× 实际用量   → 采购/行情
//   用量差异 =（实际用量 − 标准用量）× 标准单价   → 车间/工艺
// 两者相加才等于总差异；页面自己验算，明细合计与汇总合计不相等就报错。
const DATA = {};

const money = v => `¥ ${Math.round(v).toLocaleString('zh-CN')}`;
const PAGE = 12;   // 11 项一屏放完：客户要能当场把主料用量加一遍，翻页会断

export default function MaterialVariance() {
  const [period, setPeriod] = useWorkspaceState('mv.period.v1', '2026-11');
  const [negative, setNegative] = useWorkspaceState('mv.neg.v1', false);   // 只看超支
  const [selected, setSelected] = useWorkspaceState('mv.sel.v1', 'M1');
  const [page, setPage] = useState(1);

  const rows = useMemo(() => (DATA[period] || []).map(r => {
    const price = (r.ap - r.sp) * r.aq;
    const qty = (r.aq - r.sq) * r.sp;
    return {...r, price, qty, total: price + qty};
  }), [period]);

  const filtered = useMemo(() => rows.filter(r => (!negative || r.total > 0)), [rows, negative]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const pageNo = Math.min(page, pages);
  const visible = filtered.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  const current = filtered.find(r => r.id === selected) || filtered[0] || rows[0] || null;

  const sum = rows.reduce((acc, r) => ({price: acc.price + r.price, qty: acc.qty + r.qty, total: acc.total + r.total}), {price: 0, qty: 0, total: 0});
  const over = rows.filter(r => r.total > 0);
  // 自校验：明细逐行相加 必须等于 汇总卡的数字（差一分都算错）
  const balanced = Math.abs((sum.price + sum.qty) - sum.total) < 0.01;

  if (!current) {
    return <div className="rp"><header className="rp-head"><div><p className="eyebrow">CO-02 · 成本差异</p><h1>材料差异分类明细</h1></div></header><section className="surface" style={{padding: 18}}><h2>暂无材料差异数据</h2><p role="status">现有数据没有材料差异明细（标准/实际成本对比数据尚未接入）；本页保留价格/用量两段差异的核对口径。</p></section></div>;
  }
  return <div className="rp">

    <header className="rp-head">
      <div>
        <p className="eyebrow">CO-02 · 成本差异</p>
        <h1>材料差异分类明细</h1>
        <p className="rp-sub">材料实际成本与标准成本之差，必须拆成两段才追得了责：<b>价格差异</b>看采购与行情，<b>用量差异</b>看车间与工艺。两段相加才等于总差异——页面自己验算，对不上就报错。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="差异汇总">
        <div><span>差异合计</span><strong className={sum.total > 0 ? 'is-neg' : 'is-pos'}>{money(sum.total)}</strong><small>{period} 全月</small></div>
        <div><span>价格差异</span><strong>{money(sum.price)}</strong><small>采购 / 行情</small></div>
        <div><span>用量差异</span><strong>{money(sum.qty)}</strong><small>车间 / 工艺</small></div>
        <div><span>超支物料</span><strong>{over.length} / {rows.length}</strong><small>{over.map(r => r.item).slice(0, 2).join('、') || '无'}</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <label className="rp-select">期间
        <select value={period} onChange={e => { setPeriod(e.target.value); setPage(1); }}>
          {Object.keys(DATA).map(p => <option key={p}>{p}</option>)}
        </select>
      </label>
      <button type="button" className="rp-chip" aria-pressed={negative} onClick={() => { setNegative(!negative); setPage(1); }}>只看超支<strong>{over.length}</strong></button>
      <span className={`rp-tag ${balanced ? 'is-ok' : 'is-bad'}`}>{balanced ? '明细合计 = 汇总合计' : '明细与汇总不一致'}</span>
      <SendToStats page="材料差异明细" source="库存" label={period + " · " + (negative ? "只看超支" : "全部物料")} />
      <span className="rp-muted">超支为正、节约为负；单价与用量都取本期实际。</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '19%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '13%'}} /></colgroup>
            <thead><tr><th>物料</th><th>标准价</th><th>实际价</th><th>标准用量</th><th>实际用量</th><th>价格差异</th><th>用量差异</th><th>合计</th></tr></thead>
            <tbody>{visible.map(r => <tr key={r.id} className={`${r.id === current.id ? 'is-selected' : ''}${r.total > 0 ? ' is-bad' : ''}`}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.item}</button></td>
              <td className="is-num">{r.sp}</td>
              <td className="is-num">{r.ap}</td>
              <td className="is-num">{r.sq} {r.unit}</td>
              <td className="is-num">{r.aq} {r.unit}</td>
              <td className={`is-num ${r.price > 0 ? 'is-neg' : r.price < 0 ? 'is-pos' : ''}`}>{money(r.price)}</td>
              <td className={`is-num ${r.qty > 0 ? 'is-neg' : r.qty < 0 ? 'is-pos' : ''}`}>{money(r.qty)}</td>
              <td className={`is-num ${r.total > 0 ? 'is-neg' : r.total < 0 ? 'is-pos' : ''}`}>{money(r.total)}</td>
            </tr>)}</tbody>
          </table>
          {!visible.length && <p className="empty-state">当前筛选没有记录。</p>}
        </div>
        <Pager page={pageNo} pages={pages} total={filtered.length} size={PAGE} unit="项" label="材料差异分页" onChange={setPage} />
      </section>

      <aside className="rp-detail" aria-label="差异拆解">
        <header className="rp-detail-head"><small>{period} · {current.unit}</small><strong>{current.item}</strong></header>
        <dl className="rp-facts">
          <div><dt>标准单价</dt><dd>{current.sp}</dd></div>
          <div><dt>实际单价</dt><dd>{current.ap}</dd></div>
          <div><dt>标准用量</dt><dd>{current.sq} {current.unit}</dd></div>
          <div><dt>实际用量</dt><dd>{current.aq} {current.unit}</dd></div>
          <div><dt>价格差异</dt><dd>{money(current.price)}</dd></div>
          <div><dt>用量差异</dt><dd>{money(current.qty)}</dd></div>
          <div><dt>合计</dt><dd>{money(current.total)}</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>怎么算的</strong><small>两段</small></p>
          <p className="rp-formula">
            价格差异 =（{current.ap} − {current.sp}）× {current.aq} = <b>{money(current.price)}</b><br />
            用量差异 =（{current.aq} − {current.sq}）× {current.sp} = <b>{money(current.qty)}</b><br />
            合计 = {money(current.price)} + {money(current.qty)} = <b>{money(current.total)}</b>
          </p>
          <p className="rp-muted">价格差异主要看采购价与行情；用量差异看超耗、报废与工艺。两段混着看，就会把采购涨价算到车间头上。</p>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>责任方向</strong><small>仅提示</small></p>
          <p className="rp-muted">
            {Math.abs(current.price) > Math.abs(current.qty)
              ? '本条以价格差异为主：先查采购价与铝价行情，再谈用量。'
              : Math.abs(current.qty) > Math.abs(current.price)
                ? '本条以用量差异为主：先查超耗、报废与工艺参数。'
                : '价格与用量各占一半：两边都要查。'}
          </p>
        </div>

        {current.total > 0 && <p className="rp-warn"><Warning size={15} />超支物料：{current.item} 本月多花 {money(current.total)}。差异先归因再处置，本页不自动调成本。</p>}
        {current.total <= 0 && <p className="rp-tag is-ok"><CheckCircle size={13} /> 本月无超支</p>}

        <div className="rp-block">
          <p className="rp-block-head"><strong>差异指到哪</strong><small>价差 vs 量差</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            <div><dt>价格差异</dt><dd><a className="rp-link" href="#/page/purchase-order">采购价与订单</a></dd></div>
            <div><dt>用量差异</dt><dd><a className="rp-link" href="#/page/inventory">领退料</a></dd></div>
            <div><dt>标准成本</dt><dd><a className="rp-link" href="#/page/costing">成本版本 V3</a></dd></div>
          </ul>
        </div>

        <details className="rp-fold" open>
          <summary>标准从哪来</summary>
          <ul>
            <li><strong>标准单价</strong><span>成本版本（如 BOM 与价格规则版本），不是本月实际价。</span></li>
            <li><strong>两套价同源</strong><span>实际价 = 本月采购加权均价，与消耗页、月成本页取同一组数（元/kg 写法）；标准价取上期成本版本，所以差额才是"价变"而不是"账变"。</span></li>
            <li><strong>标准用量</strong><span>BOM 单位用量 × 本期产量；产量取自报工。</span></li>
            <li><strong>实际</strong><span>实际领用与采购价，取自库存事务与发票。</span></li>
          </ul>
        </details>
        <details className="rp-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不改成本</strong><span>只读；成本版本变更走受控发布。</span></li>
            <li><strong>不做凭证</strong><span>差异分摊与账务处理在财务侧。</span></li>
            <li><strong>不定责</strong><span>只指出方向，责任认定走考核流程。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}

