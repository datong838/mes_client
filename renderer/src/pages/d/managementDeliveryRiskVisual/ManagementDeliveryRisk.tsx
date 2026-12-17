// @ts-nocheck — 视觉稿移植（九十五节）
/**
 * 订单交付风险跟进（ManagementDeliveryRisk）
 *
 * 2026-12-13 P10/F33：本页原来是纯视觉稿静态预算——计划 100 吨 / 已交付 70 吨 / 待交付 30 吨、
 * 「资料截止 11 月 12 日 08:00」、责任人陈工/林安/周敏，全部是编的数与人。
 * 现在改为读 `page/orderSecondDelivery/list` 的真实汇总（老库 khddnr 按订单聚合：
 * 计划量 dhsl / 已发 sjfhsl / 待交差值，2026-12-13 实测 5,369 单），
 * 取不到显示「—」，不回落任何编造数字；责任人只写岗位，不编人名。
 */
import React, { useEffect, useRef, useState } from 'react';
import '../improvementJourneyVisual/improvementSurface.css';
import './managementDeliveryRisk.css';

const fmtT = (v) => (typeof v === 'number' && Number.isFinite(v) ? `${(v / 1000).toLocaleString('zh-CN', {maximumFractionDigits: 1})} 吨` : '—');
const fmtN = (v) => (typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—');

export default function ManagementDeliveryRisk(){
 const draftRef=useRef(null),ownerRef=useRef(null);
 const [selected,setSelected]=useState('overview');
 const [owner,setOwner]=useState(''),[measure,setMeasure]=useState(''),[due,setDue]=useState('');
 const [active,setActive]=useState('');
 // 真实汇总（未交订单 = 有发货但未发满的订单）
 const [sum,setSum]=useState(null);
 const [err,setErr]=useState('');
 const [sample,setSample]=useState([]);
 useEffect(()=>{
   let alive=true;
   fetch('/api/tnet/page/orderSecondDelivery/list?pageSize=5&sort=pending',{headers:{Accept:'application/json'}})
     .then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
     .then(d=>{if(!alive)return;setSum(d.summary||null);setSample(Array.isArray(d.rows)?d.rows:[]);})
     .catch(e=>{if(alive)setErr(String(e.message||e));});
   return()=>{alive=false;};
 },[]);

 const qtyPending = sum?.pendingQty;
 const qtyOrdered = sum?.orderedQty;
 const qtyShipped = sum?.shippedQty;
 const ordersN = sum?.pendingOrders;

 const views=[
  {id:'overview',label:'交付概况',status:'现有数据汇总',title:'查看交付进度',description:'未交订单按订单聚合：计划量、已发量、待交量三者同单位（现有客户订单行 汇总）。',facts:[['统计范围','现有订单行 · 按订单聚合'],['未交订单',`${fmtN(ordersN)} 单`],['计划交付',fmtT(qtyOrdered)],['对照已交付',fmtT(qtyShipped)],['待交付',fmtT(qtyPending)]],next:'销售与生产岗位核对剩余订单的交付安排。'},
  {id:'risk',label:'风险说明',status:'待跟进',title:'查看待交付风险',description:'待交付量是「计划 − 已发」的差，不代表生产已排上；生产与运输安排需另核。',facts:[['待交付',fmtT(qtyPending)],['未交订单',`${fmtN(ordersN)} 单`],['生产计划','待核对'],['运输安排','未提供']],next:'补充生产和运输安排后，再查看对客户交期的影响。'},
  {id:'action',label:'跟进措施',status:'待验证',title:'查看跟进措施',description:'措施草稿只在本页预览，不派发、不确认效果。',facts:[['措施','核对排产与配车'],['责任岗位','生产计划 / 物流'],['执行状态','待确认'],['验证状态','尚未验证']],next:'相关岗位核对措施进度，再由负责人查看效果。'},
 ];
 // 待办：取真实未交订单样本（按待交量降序由端点排序），不编编号与人名
 const riskTodos=sample.slice(0,3).map((r,i)=>({
   id:`pending-${r.orderNo||i}`,no:r.orderNo||'（单号未取得）',name:'型材订单待交付',
   note:`客户 ${r.customerName||'（未取得）'} · 待交 ${fmtT(r.pendingQty)}`,
   amount:`待交 ${fmtT(r.pendingQty)}`,amountNote:`计划 ${fmtT((r.pendingQty||0)+(r.firstDeliveredQty||0))}`,
   owner:'生产计划 / 物流',status:'待跟进',tone:'warn',
 }));
 const curActive = active || (riskTodos[0]?.id ?? '');
 const item=views.find(view=>view.id===selected);
 const row=riskTodos.find(entry=>entry.id===curActive)||riskTodos[0]||{no:'（未取得）',name:'暂无未交订单',amount:'—',amountNote:'—',owner:'—',status:'—'};

 return <main className="mdr-page"><header className="mdr-header"><div><p>经营管理 / 交付风险</p><h1>订单交付风险跟进</h1><span>查看对照交付进度、风险与跟进措施。</span></div><a href="#improvement-journey">返回经营跟进</a></header>
 <div className="mdr-notice">{err?`未交订单读取失败（${err}），本页不展示任何编造的吨数与责任人。`:'本次查看只读真实汇总；不生成正式经营结果、不下发指标，也不确认措施效果。'}</div>
 <section className="ms-summary"><div><span>当前对象</span><strong>{row.no}</strong><small>{row.name}</small></div><div><span>数量 / 读数</span><strong>{row.amount}</strong><small>{row.amountNote}</small></div><div><span>责任岗</span><strong>{row.owner}</strong><small>措施：核对排产与配车</small></div><div><span>状态</span><strong>{row.status}</strong><small>样本 {riskTodos.length} 条</small></div></section>
 <section className="ms-card ms-queue"><header className="ms-card-head"><div><h2>我的交付风险待办</h2><p>交付量、交期与措施各自独立核对，不互相替代。</p></div><span className="ms-count">{riskTodos.length} 条</span></header><div className="ms-table"><div className="ms-tr ms-th"><span>对象编号</span><span>名称与说明</span><span>数量 / 读数</span><span>责任岗</span><span>状态</span></div>{riskTodos.map(entry=><button type="button" key={entry.id} className={`ms-tr${curActive===entry.id?' is-active':''}`} aria-pressed={curActive===entry.id} onClick={()=>setActive(entry.id)}><span className="ms-no">{entry.no}</span><span className="ms-name"><strong>{entry.name}</strong><small>{entry.note}</small></span><span className="ms-amount">{entry.amount}<small>{entry.amountNote}</small></span><span className="ms-owner">{entry.owner}</span><span className={`ms-state is-${entry.tone}`}>{entry.status}</span></button>)}{!riskTodos.length&&<p className="ms-empty" role="status">未交订单读取中或为空。</p>}</div></section>
 <section className="mdr-quantity" aria-label="型材订单交付汇总"><div><span>计划交付</span><strong>{fmtT(qtyOrdered)}</strong></div><div><span>对照已交付</span><strong>{fmtT(qtyShipped)}</strong></div><div><span>待交付</span><strong>{fmtT(qtyPending)}</strong></div><p>未交订单 {fmtN(ordersN)} 单 · 按订单聚合（khddnr 计划量/已发量）· 实时计算</p></section><div className="mdr-layout"><section className="mdr-card"><h2>选择查看内容</h2><p>分别查看交付、风险与措施。</p><div className="mdr-list">{views.map(view=><button type="button" key={view.id} aria-pressed={selected===view.id} onClick={()=>setSelected(view.id)}><strong>{view.label}</strong><span>{view.status}</span></button>)}</div></section>
 <section className="mdr-card mdr-detail" aria-live="polite"><div className="mdr-title"><div><p>经营跟进 / {item.label}</p><h2>{item.title}</h2></div><span>{item.status}</span></div><p>{item.description}</p><h3>对照资料</h3><dl>{item.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{selected==='risk'&&<details><summary>查看待交付数量依据</summary><p>未交订单 {fmtN(ordersN)} 单：计划 {fmtT(qtyOrdered)}、已发 {fmtT(qtyShipped)}、待交 {fmtT(qtyPending)}；生产及运输安排仍待核对。</p><small>按现有订单行实时汇总，不代表客户已确认的交期。</small></details>}<div className="mdr-next"><strong>下一步</strong><p>{item.next}</p>{selected==='overview'&&<button type="button" onClick={()=>setSelected('risk')}>查看待交付风险</button>}{selected==='risk'&&<><button type="button" onClick={()=>setSelected('action')}>查看跟进措施</button><button type="button" onClick={()=>{setSelected('action');requestAnimationFrame(()=>{if(draftRef.current)draftRef.current.open=true;ownerRef.current?.focus();});}}>填写措施草稿</button></>}{selected==='risk'&&<><a href="#planning">查看生产计划 →</a><a href="#transport-delivery">查看运输安排 →</a></>}{selected==='action'&&<a href="#improvement-verify-demo">查看措施验证 →</a>}<a href="#management-metrics-demo">查看经营指标 →</a></div>{selected==='action'&&<details className="mdr-draft" ref={draftRef}><summary>填写跟进措施草稿</summary><p>独立草稿，不改变上方指标或措施状态。</p><label>责任人或岗位<input ref={ownerRef} value={owner} onChange={e=>setOwner(e.target.value)} placeholder="填写责任人或岗位" /></label><label>跟进措施<textarea rows="3" value={measure} onChange={e=>setMeasure(e.target.value)} placeholder="填写拟跟进措施" /></label><label>计划完成日期<input type="date" value={due} onChange={e=>setDue(e.target.value)} /></label>{owner.trim()&&measure.trim()?<div className="mdr-draft-preview" aria-live="polite"><strong>措施草稿 · 未提交</strong><p>责任人或岗位：{owner}</p><p>{measure}</p><p>计划完成日期：{due||'待填写'}</p><small>仅页面预览，不派发事项或确认效果。</small></div>:<p role="status">请填写责任人或岗位及跟进措施。</p>}</details>}<small>相关页面为独立对照，进入后请重新选择资料，不自动关联。</small></section></div>
 <section className="ms-card ms-notices-card"><header className="ms-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ms-notices"><li className="ms-notice is-danger"><strong>汇总不越权</strong><p>汇总只含现有订单行的未交订单口径；客户明细与跨厂区数据不在此列，也不随汇总带出。</p></li><li className="ms-notice is-warn"><strong>措施完成 ≠ 独立验证</strong><p>已登记安排的措施，效果尚未由独立岗位核实，不作为交期承诺依据。</p></li><li className="ms-notice is-info"><strong>交付量与交期分开</strong><p>待交付量是数量口径，客户交期是销售确认口径；两者不互相推定。</p></li><li className="ms-notice is-warn"><strong>填写 ≠ 下发</strong><p>本页填写的责任人与跟进措施只形成草稿；不派发事项、不改指标，也不确认效果。</p></li></ul></section></main>;
}
