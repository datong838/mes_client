// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10 Q68：本页原来写死两张生产单 SC-2026-026/027、材料费用单 FY-2026-018、费用总金额 10,000 元、
// 原归属 70%/30%、成本会计「罗敏」。实测成本侧全空：cost_calculation 0 / cost_calculation_context 0 /
// cost_source_allocation 0 / cost_publication_event 0 / material_use_cost_reallocation 0
// → 材料费用单与原归属都不存在，金额一律显示「未计算」，比例预览只做数学留存。
// 可归属对象是真的：production_order 39,035 张，其中 9,870 张挂真物料（其余挂 LEGACY_DEFAULT_item 锚点）。
import React, {useEffect, useState} from 'react';
import './costAllocation.css';

const fmtN = (n) => Number(n || 0).toLocaleString('zh-CN');

export default function CostAllocation({onBack}){
 const [data,setData]=useState({loading:true,error:'',summary:null,orders:[]});
 const [selected,setSelected]=useState('');
 const [ratio,setRatio]=useState('60');
 const [preview,setPreview]=useState(false);
 const [reason,setReason]=useState('');
 useEffect(()=>{
  let alive=true;
  fetch('/api/tnet/page/cost-allocation-reality',{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then((d)=>{if(!alive)return;setData({loading:false,error:'',summary:d?.summary||null,orders:Array.isArray(d?.orders)?d.orders:[]});setSelected(d?.orders?.[0]?.orderNo||'');})
   .catch((e)=>{if(alive)setData({loading:false,error:String(e?.message||e),summary:null,orders:[]});});
  return ()=>{alive=false;};
 },[]);
 const orders=data.orders,current=orders.find(item=>item.orderNo===selected)||orders[0],other=orders.find(item=>item.orderNo!==(current&&current.orderNo));
 const value=Number(ratio),valid=ratio.trim()!==''&&Number.isFinite(value)&&value>=0&&value<=100;
 const select=id=>{if(id!==selected&&valid)setRatio(String(Math.round((100-value)*1000000)/1000000));setSelected(id);setPreview(false);};
 const s=data.summary;
 return <main className="cost-allocation-demo"><header className="ca-head"><div><p>成本工作台 / 费用归属</p><h1>材料费用归属草稿</h1><span>成本未计算过：本页只核对可归属生产单与拟分配比例，不产出费用金额。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#cost-comparison')}>返回成本对比</button></header>
 <section className="ca-summary"><div><span>材料费用单</span><strong>{s?`${fmtN(s.costCalculations)} 张`:'—'}</strong><small>{s?`成本计算 ${fmtN(s.costCalculations)} 次 / 分摊来源 ${fmtN(s.sourceAllocations)} 行`:'读取中…'}</small></div><div><span>可归属生产单</span><strong>{s?`${fmtN(s.ordersWithItem)} 张`:'—'}</strong><small>{s?`库内生产单共 ${fmtN(s.productionOrders)} 张（挂真物料部分）`:'—'}</small></div><div><span>当前状态</span><strong>{s&&s.costCalculations===0?'未计算':'见成本计算'}</strong><small>无成本单即无原归属可调整</small></div></section><p className="ca-note">本次填写只生成本页预览：不改变实物、不修改原归属、不发布成本，也不产生费用。</p>
 <div className="ca-grid"><section className="ca-panel"><h2>选择生产单</h2><p>选择一张生产单，填写其拟分配比例；切换时显示另一单的对应比例。生产单号与物料取自库内真实记录。</p><div className="ca-options" role="group" aria-label="选择生产单">{orders.map(item=><button type="button" key={item.orderNo} aria-pressed={current&&selected===item.orderNo} onClick={()=>select(item.orderNo)}><span><strong>{item.orderNo}</strong><small>{item.itemName||item.itemCode}</small><small>计划量 {fmtN(item.plannedQty)} · 状态 {item.status}</small></span><em>原归属 未计算</em></button>)}</div>{!orders.length&&!data.loading&&<p className="ca-empty" role="status">没有挂真实物料的生产单；原归属与费用都无从计算，不拿样例单号代替。</p>}
 {current&&<><label className="ca-field">{current.orderNo} 拟分配比例（%）<input type="number" min="0" max="100" value={ratio} onChange={event=>{setRatio(event.target.value);setPreview(false);}}/></label><label className="ca-field">调整说明<textarea rows="3" value={reason} onChange={event=>setReason(event.target.value)} placeholder="例如：按实际领用情况调整" /></label><button type="button" className="ca-primary" onClick={()=>setPreview(true)}>预览分配比例</button></>}
 {preview&&!valid&&<p className="ca-warning" role="alert">请输入 0 至 100 的比例。</p>}{data.error&&<p className="ca-warning" role="alert">读取失败：{data.error}</p>}</section>
 <section className="ca-panel" aria-live="polite"><h2>归属对照</h2><p>原归属未计算；下方调整只用于预览比例。</p><div className="ca-original"><strong>原归属</strong>{orders.slice(0,2).map(item=><div key={item.orderNo}><span>{item.orderNo} · {item.itemName||item.itemCode}</span><b>未计算（无成本单）</b></div>)}{!orders.length&&<div><span>—</span><b>未计算</b></div>}</div>{preview&&valid&&current?<div className="ca-preview"><strong>拟调整比例</strong><div><span>{current.orderNo}</span><b>{value}% · 金额未计算</b></div>{other&&<div><span>{other.orderNo}</span><b>{100-value}% · 金额未计算</b></div>}<p>{current.orderNo} 拟占 {value}%；因无成本单，无法折算金额，也无原归属差额可算。</p><p>调整说明：{reason.trim()||'未填写'}</p><p>费用总金额未计算（cost_calculation 0 张）；金额不在页面上按比例臆造，正式成本须由成本计算生成后再归属。</p></div>:<div className="ca-empty"><strong>尚无调整预览</strong><p>选择生产单并填写比例后点击预览。</p></div>}<small>本次预览不修改实物耗用、不重耗材料、不改变库存与质量责任。</small><a href="#cost-comparison">查看成本对比 <span aria-hidden="true">→</span></a></section></div></main>;
}
