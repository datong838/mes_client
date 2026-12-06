// @ts-nocheck — 视觉稿移植（九十一节）
import React, {useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './salesPurchaseCompare.css';

// 铝价采销对比：买进价 vs 卖出价，看价差是否合理。
// 只做分析不改单：异常行只标出来，处置是业务岗的事（重谈价、查成本、看是不是抢单）。
// 阈值来自政策 P-03（毛利率下限 10%），不写死在页面里——政策改了这里跟着变。
const POLICY = {code: 'P-03', minMargin: 0.10, from: '2026-07-01'};
const ROWS = [
  {id: 'C1', customer: '华辰建材', product: '6063 型材 6m', buy: 21850, sell: 26400, ton: 34.2, orders: 6, note: '含氧化加工费'},
  {id: 'C2', customer: '金鹏门窗', product: '6063 型材 6m', buy: 21900, sell: 25600, ton: 28.6, orders: 5, note: ''},
  {id: 'C3', customer: '明远幕墙', product: '6061 型材 6m', buy: 22100, sell: 25200, ton: 18.4, orders: 4, note: '小批量，单支成本偏高'},
  {id: 'C4', customer: '恒达铝业', product: '6063 型材 6m', buy: 21850, sell: 24100, ton: 22.8, orders: 3, note: '季度框架价，年初锁价'},
  {id: 'C5', customer: '德信工程', product: '7005 型材 6m', buy: 23400, sell: 26800, ton: 9.2, orders: 2, note: ''},
];

const yuan = v => `¥${Math.round(v).toLocaleString('zh-CN')}`;

export default function SalesPurchaseCompare() {
  const [period, setPeriod] = useWorkspaceState('spc.period.v1', '2026-11');
  const [onlyBad, setOnlyBad] = useWorkspaceState('spc.onlybad.v1', false);
  const [selected, setSelected] = useState('C4');
  const [msg, setMsg] = useState('');

  const rows = useMemo(() => ROWS.map(r => {
    const spread = r.sell - r.buy;
    const margin = spread / r.sell;
    return {...r, spread, margin, amount: spread * r.ton, bad: margin < POLICY.minMargin};
  }), []);
  const list = onlyBad ? rows.filter(r => r.bad) : rows;
  const current = rows.find(r => r.id === selected) || rows[0];
  const totalTon = rows.reduce((s, r) => s + r.ton, 0);
  const weighted = rows.reduce((s, r) => s + r.spread * r.ton, 0) / totalTon;
  const badCount = rows.filter(r => r.bad).length;

  return <section className="spc" aria-label="铝价采销对比">
    <header className="spc-head">
      <div>
        <h2>铝价采销对比</h2>
        <p>同一期间同一产品，买进价和卖出价差多少。<b>低于毛利率下限的标出来</b>——不是要立刻改价，而是先分清是锁价锁亏了、成本算高了、还是抢单贴钱。</p>
      </div>
      <div className="spc-controls">
        <label>期间
          <select value={period} onChange={e => setPeriod(e.target.value)}>
            <option>2026-11</option><option>2026-10</option><option>2026-09</option>
          </select>
        </label>
        <button type="button" className="spc-chip" aria-pressed={onlyBad} onClick={() => setOnlyBad(!onlyBad)}>只看异常（{badCount}）</button>
        <button type="button" className="spc-link" onClick={() => setMsg('已导出采销对比（5 行，含采购均价来源与订单号）；导出不改单据、不改价。')}>导出</button>
      </div>
    </header>

    {msg && <p className="spc-msg" role="status">{msg}</p>}

    <div className="spc-grid">
      <div className="spc-scroll">
        <table className="spc-table">
          <colgroup><col style={{width: '20%'}} /><col style={{width: '19%'}} /><col style={{width: '14%'}} /><col style={{width: '14%'}} /><col style={{width: '10%'}} /><col style={{width: '13%'}} /><col style={{width: '10%'}} /></colgroup>
          <thead><tr><th>客户 / 产品</th><th>采购均价</th><th>销售均价</th><th>价差</th><th>毛利率</th><th>量（吨）</th><th>结论</th></tr></thead>
          <tbody>{list.map(r => <tr key={r.id} className={`${r.id === current.id ? 'is-selected' : ''}${r.bad ? ' is-bad' : ''}`}>
            <td><button type="button" className="spc-key" onClick={() => setSelected(r.id)}>{r.customer}</button><small>{r.product}</small><a className="spc-go" href="#sales-orders">查 {r.orders} 张订单</a></td>
            <td className="is-num">{yuan(r.buy)}</td>
            <td className="is-num">{yuan(r.sell)}</td>
            <td className="is-num">{yuan(r.spread)}</td>
            <td className={`is-num ${r.bad ? 'is-neg' : 'is-pos'}`}>{(r.margin * 100).toFixed(1)}%</td>
            <td className="is-num">{r.ton}</td>
            <td>{r.bad ? <span className="spc-tag is-bad">低于下限</span> : <span className="spc-tag is-ok">正常</span>}</td>
          </tr>)}</tbody>
        </table>
        {!list.length && <p className="spc-empty">这个期间没有低于下限的行。<button type="button" className="spc-link" onClick={() => setOnlyBad(false)}>看全部</button></p>}
      </div>

      <aside className="spc-side">
        <header>
          <small>{period} · {current.orders} 张订单</small>
          <strong>{current.customer}</strong>
        </header>
        <dl className="spc-facts">
          <div><dt>产品</dt><dd>{current.product}</dd></div>
          <div><dt>采购均价</dt><dd>{yuan(current.buy)} / 吨</dd></div>
          <div><dt>销售均价</dt><dd>{yuan(current.sell)} / 吨</dd></div>
          <div><dt>价差</dt><dd>{yuan(current.spread)} / 吨</dd></div>
          <div><dt>毛利率</dt><dd>{(current.margin * 100).toFixed(1)}%（下限 {POLICY.minMargin * 100}%）</dd></div>
          <div><dt>毛利额（估）</dt><dd>{yuan(current.amount)}</dd></div>
        </dl>

        {current.bad && <p className="spc-warn"><Warning size={13} /><span>毛利率 {(current.margin * 100).toFixed(1)}% 低于政策 {POLICY.code} 的下限 {POLICY.minMargin * 100}%{current.note ? `；备注：${current.note}` : ''}。异常只标不改单，处置走商务重谈或成本复核。</span></p>}

        <div className="spc-block">
          <p className="spc-block-head"><strong>口径</strong><small>与成本页同版</small></p>
          <p className="spc-formula">
            采购均价 = 该产品耗用铝棒加权价（含运费，不含税）<br />
            销售均价 = 期间订单未税金额 ÷ 重量<br />
            毛利率 = 价差 ÷ 销售均价（<b>不是</b>加成率）
          </p>
        </div>

        <div className="spc-block">
          <p className="spc-block-head"><strong>能下钻到</strong><small>可追到单</small></p>
          <ul className="spc-facts" style={{border: 0, padding: 0}}>
            <div><dt>销售订单</dt><dd>{current.orders} 张 · 见订单页</dd></div>
            <div><dt>采购价来源</dt><dd><a className="spc-link" href="#aluminium-price">铝锭价格 {period}</a></dd></div>
            <div><dt>成本版本</dt><dd>标准成本 V3</dd></div>
            <div><dt>期货影响</dt><dd><a className="spc-link" href="#futures-book">套保已实现</a>不进单笔毛利</dd></div>
          </ul>
        </div>

        <p className="spc-foot">只读分析：不改订单价、不改成本、不自动调价。阈值改在政策 {POLICY.code}（{POLICY.from} 起），页面只回显。</p>
      </aside>
    </div>
  </section>;
}
