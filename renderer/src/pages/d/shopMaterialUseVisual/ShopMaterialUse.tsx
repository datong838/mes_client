// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './shopMaterialUse.css';
import {useShopMaterialUse} from './useShopMaterialUse';

/**
 * 现场用料来源查看
 *
 * 真实来源：/api/tnet/page/shopMaterialUse —— 老库按**物料**汇总的领料用量（3,347 个物料）：
 *   materialCode / usedKg / ticketCount / lastUsedAt
 *
 * 三块里只有「直接领料」有源：
 *   · 现场保管（保管交接）→ 老库没有这张表
 *   · 现场余料（余料记录）→ 老库没有这张表
 * 两块都如实写「来源缺失」，不编单号。
 * 另：这是**全局按物料**的汇总，不是「本单 SC-2026-026 的领料」，页面里写清楚。
 */
const MISSING = '来源缺失';

export default function ShopMaterialUse({onBack}){
 const {rows, total, loading, error} = useShopMaterialUse();
 const [selected,setSelected]=useState('direct');
 const top = rows[0] || null;
 const sources=[
  {id:'direct',name:'直接领料',
   source: loading?'读取中…':error?`读取失败：${error}`:`领料汇总 · 现有数据 ${total.toLocaleString('zh-CN')} 个物料`,
   quantity: top? `${top.usedKg.toLocaleString('zh-CN')} 千克（物料 ${top.materialCode}）` : '—',
   status: top?'已汇总':'无记录',
   detail: top
     ? `现有数据领料按物料累计：用量最大的物料 ${top.materialCode} 累计 ${top.usedKg.toLocaleString('zh-CN')} 千克、领料 ${top.ticketCount} 次、最近 ${String(top.lastUsedAt).slice(0,10)}。`
     : '现有数据没有可展示的领料汇总。',
   next:'仓储与班组按领料单核对批次和实际使用量。'},
  {id:'custody',name:'现场保管',
   source: `${MISSING}（现有数据没有保管交接表）`,
   quantity: '—', status: `${MISSING}`,
   detail:'设计里这一块对应「保管交接单」，现有数据没有这张表，也没有保管人/保管数量记录。',
   next:'要能核对，得先有现场保管交接台账。'},
  {id:'remainder',name:'现场余料',
   source: `${MISSING}（现有数据没有余料记录表）`,
   quantity: '—', status: `${MISSING}`,
   detail:'设计里这一块对应「余料记录」，现有数据没有这张表，余料数量与去向无记录。',
   next:'要能核对，得先有余料登记台账。'},
 ];
 const checks={
  direct:['核对领料单、材料批次及领用数量。','现有数据汇总按物料累计，不按生产单拆分；本单实际用量需现场记录。'],
  custody:['现有数据没有保管交接表，无法核对保管人与现场实物。'],
  remainder:['现有数据没有余料记录表，无法核对数量与去向。'],
 };
 const current=sources.find(item=>item.id===selected)||sources[0];
 return <main className="shop-material-use-demo"><header className="sm-head"><div><p>生产现场 / 耗料来源</p><h1>现场用料来源查看</h1><span>分别查看领料、保管和现场余料。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#production-journey')}>返回生产单跟进</button></header>
 <p className="sm-note">{loading?'正在读取现有数据领料汇总…':error?`读取失败：${error}`:`现有数据有 ${total.toLocaleString('zh-CN')} 个物料带领料用量汇总；现场保管与现场余料两块现有数据没有表，如实标「来源缺失」。`}领料、保管、余料是三种不同来源，数量不能相加当作同一笔耗料；查看不会扣减库存。</p>
 <div className="sm-grid"><section className="sm-panel"><h2>选择来源</h2><p>选择一项查看数量、状态和下一步。</p><div className="sm-options" role="group" aria-label="选择现场用料来源">{sources.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.source}</small></span><em>{item.status}</em></button>)}</div></section>
 <section className="sm-panel" aria-live="polite"><div className="sm-title"><div><p className="sm-kicker">现有数据领料汇总 · 按物料累计（不按生产单拆分）</p><h2>{current.name}</h2></div><span className="sm-status">{current.status}</span></div><p>{current.detail}</p><dl className="sm-facts"><div><dt>来源记录</dt><dd>{current.source}</dd></div><div><dt>记录数量</dt><dd>{current.quantity}</dd></div><div><dt>当前状态</dt><dd>{current.status}</dd></div>{selected==='direct'&&top&&<div><dt>最近使用</dt><dd>{String(top.lastUsedAt).slice(0,10)}</dd></div>}</dl><details className="sm-check" key={current.id}><summary>查看{current.name}核对明细</summary><ul>{checks[current.id].map(check=><li key={check}>{check}</li>)}</ul></details><div className="sm-next"><strong>下一步</strong><p>{current.next}</p></div><div className="sm-links"><a href="#warehouse">查看仓储工作区 →</a><a href="#reporting">查看现场报工 →</a></div><small>进入各页面后请重新选择生产单和来源记录。</small><a href="#production-journey">查看生产单跟进 <span aria-hidden="true">→</span></a></section></div></main>;
}
