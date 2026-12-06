// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import './freightHandoffDemo.css';

const records = [
  { id:'delivered', name:'已签收运输', ref:'YS-2026-031', amount:'¥ 1,200', status:'资料待财务核对', detail:'承运方已完成交付并取得客户签收，费用资料待财务核对。', facts:[['路线','佛山 → 广州'],['承运方','安达物流'],['签收资料','客户签收单已提供'],['运费依据','运输费用单待核对'],['核对岗位','物流 赵琳 → 财务 周敏']], next:'物流人员核对运输及签收资料，再交财务查看。' },
  { id:'transit', name:'在途运输', ref:'YS-2026-032', amount:'¥ 860', status:'待完成交付', detail:'该运输单仍在途中，费用为参考金额，等待交付资料。', facts:[['路线','佛山 → 中山'],['承运方','安达物流'],['签收资料','尚未提供'],['运费依据','参考报价 · 待核对'],['核对岗位','物流 赵琳 → 财务 周敏']], next:'等待客户签收资料，再核对运输费用依据。' },
];
export default function FreightHandoffDemo() {
  const [selected,setSelected]=useState('delivered');
  const item=records.find(record=>record.id===selected);
  return <main className="fhd-page"><header className="fhd-header"><div><p>仓储与物流 / 费用交接</p><h1>运输费用资料交接</h1><span>按运输单查看签收资料与费用核对进展。</span></div><a href="#warehouse-journey">返回仓储跟进</a></header>
    <div className="fhd-notice">以下为本页业务资料；参考金额不表示已结算或付款，查看不产生业务记录。</div>
    <section className="fhd-summary"><div><span>运输记录</span><strong>2 单</strong><small>YS-2026-031、YS-2026-032</small></div><div><span>资料待核对</span><strong>1 单</strong><small>已签收 · 待财务</small></div><div><span>等待交付</span><strong>1 单</strong><small>在途运输</small></div></section>
    <div className="fhd-layout"><section className="fhd-card"><h2>选择运输单</h2><p>查看不同交付阶段的费用资料。</p><div className="fhd-options">{records.map(record=><button type="button" key={record.id} aria-pressed={selected===record.id} onClick={()=>setSelected(record.id)}><span><strong>{record.name}</strong><small>{record.ref}</small></span><em>{record.status}</em></button>)}</div></section>
    <section className="fhd-card fhd-detail" aria-live="polite"><div className="fhd-title"><div><p>{item.ref} / 费用交接</p><h2>{item.name}</h2></div><span>{item.status}</span></div><p>{item.detail}</p><div className="fhd-amount"><span>运输费用参考</span><strong>{item.amount}</strong><small>具体金额以财务核对为准</small></div><h3>交接资料</h3><dl>{item.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="fhd-next"><strong>下一步</strong><p>{item.next}</p><a href="#finance">查看财务工作区 →</a><small>进入后请重新选择单据。</small></div></section></div></main>;
}
