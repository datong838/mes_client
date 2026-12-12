// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10 Q68：原来写死工单 MO-2026-073、批次 FG-2026-031、成品仓 B-02、
// 预约 60 支 / 已领 40 / 余 20 / 退回 5 支、可用库存 100 支、仓管员李敏。
// 实测 inventory_reservation 0 / inventory_dimension_reservation 0 / hold_transfer 0 / inventory_balance 1 行 0 量
// → 一次预约都没登记过；可核对的真资料是 6,413 批 / 93 个库位 / 39,035 张工单。
import React, {useEffect, useState} from 'react';
import './inventoryReservation.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');
const EMPTY = {reservations:0,dimensionReservations:0,holdTransfers:0,balances:0,lots:0,locations:0,productionOrders:0};
const stages=[
 {id:'reserve',name:'库存预约',quantity:'0 条',status:'无预约记录',detail:'预约只是计划占用，不表示已锁定库存或已领出。库里 inventory_reservation 与维度预约表都是 0 行，一次预约都没登记过。',next:'先在仓储工作区按工单登记实际预约，再回本页核对。'},
 {id:'issue',name:'实际领料',quantity:'0 条',status:'无领料记录',detail:'领料必须在真实预约和受领人明确后办理；当前没有预约，也就没有可领的数量。',next:'现场人员核对实物与领料单后再确认；本页不产生领料。'},
 {id:'return',name:'退料跟进',quantity:'0 条',status:'无退料记录',detail:'退回待检不等于已恢复可用；退料也不会自动恢复预约。当前无退料记录。',next:'仓储与质量核对退料批次及状态，合格后另办入库。'},
];
export default function InventoryReservation({onBack}){
 const [summary,setSummary]=useState(EMPTY),[loadErr,setLoadErr]=useState('');
 const [selected,setSelected]=useState('reserve');const [quantity,setQuantity]=useState('');
 useEffect(()=>{let alive=true;fetch('/api/tnet/page/inventory-reservation-reality',{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then(d=>{if(!alive)return;setSummary({...EMPTY,...(d?.summary||{})});})
   .catch(e=>{if(alive)setLoadErr(String(e?.message||e));});
  return()=>{alive=false;};},[]);
 const hasReservation=summary.reservations>0||summary.dimensionReservations>0;
 const valid=hasReservation&&quantity!==''&&Number.isInteger(Number(quantity))&&Number(quantity)>=0;
 const current=stages.find(item=>item.id===selected);
 return <main className="inventory-reservation-demo"><header className="ir-head"><div><p>仓储工作台 / 预约与领退</p><h1>库存预约与领退</h1><span>预约、实际领料和退料分别核对；当前库内没有任何预约记录。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#warehouse-journey')}>返回仓储跟进</button></header>
 <section className="ir-summary"><div><span>预约记录</span><strong>{loadErr?'读取失败':`${fmtN(summary.reservations)} 条`}</strong><small>{loadErr?loadErr:`维度预约 ${fmtN(summary.dimensionReservations)} 条 · hold 转移 ${fmtN(summary.holdTransfers)} 条`}</small></div><div><span>可核对批次</span><strong>{fmtN(summary.lots)} 批</strong><small>库位 {fmtN(summary.locations)} 个 · 工单 {fmtN(summary.productionOrders)} 张</small></div><div><span>库存余额</span><strong>{fmtN(summary.balances)} 行</strong><small>余额表仅占位行，数量为 0</small></div></section><p className="ir-note">预约、领料、退料分别核对，查看不提交领退、不改变库存。</p>
 <div className="ir-grid"><section className="ir-panel"><h2>选择查看内容</h2><p>分别核对各事项的数量和状态。</p><div className="ir-options" role="group" aria-label="选择库存事项">{stages.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.status}</small></span><em>{item.quantity}</em></button>)}</div><div className="ir-warning"><strong>预约 ≠ 锁库存</strong><p>预约只是计划占用，可用库存不会被预约扣减；实际领料落账后才减少可用。当前没有任何预约，可用量也不按 0 计算。</p><button className="ui-assist-hint" type="button" onClick={()=>{window.dispatchEvent(new CustomEvent('mes-chat-open',{detail:{theme:'reserve-not-lock'}}));}}>？助手提示</button></div><details className="ir-draft"><summary>试填后续领料数量</summary><p>{hasReservation?'按当前预约剩余试算。':'没有预约记录，试填不产生任何试算结果。'}</p><label>拟领数量（支）<input type="number" min="0" step="1" value={quantity} disabled={!hasReservation} onChange={e=>setQuantity(e.target.value)} /></label>{valid?<div className="ir-draft-preview" aria-live="polite"><strong>试算结果 · 未领料</strong><p>拟领 {Number(quantity)} 支 · 仅为试算，不办理领料、不改变库存。</p></div>:<p role="status">{hasReservation?'请输入有效整数；未填写不视为零。':'无预约可试算：先登记预约，再核对领料。'}</p>}</details></section>
 <section className="ir-panel" aria-live="polite"><div className="ir-title"><div><p className="ir-kicker">仓储 / 预约与领退</p><h2>{current.name}</h2></div><span className="ir-status">{current.status}</span></div><p>{current.detail}</p><dl className="ir-facts"><div><dt>记录数</dt><dd>{current.quantity}</dd></div><div><dt>当前状态</dt><dd>{current.status}</dd></div><div><dt>可用库存</dt><dd>未承接（余额表 1 行 0 量）</dd></div><div><dt>实际办理</dt><dd>需在仓储工作区另行核对</dd></div></dl><div className="ir-next"><strong>下一步</strong><p>{current.next}</p></div><small>进入仓储工作区后请重新选择批次和记录。</small><a href="#warehouse-journey">查看仓储跟进 <span aria-hidden="true">→</span></a><a className="ir-stock-link" href="#inventory">进入库存工作区 <span aria-hidden="true">→</span></a></section></div></main>;
}
