// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useRef} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './purchaseDeliveryDemo.css';

const batches = [
  {id:'arrived',label:'第一批',quantity:'300 千克',date:'11 月 25 日',status:'已到货',feedback:'供应商反馈第一批已送达，随货资料已交接。',next:'到收货工作区核对收货单、数量和来料检验情况。',action:'查看收货工作区',href:'#warehouse'},
  {id:'pending',label:'第二批',quantity:'200 千克',date:'11 月 28 日',status:'待到货',feedback:'供应商预计按计划发出，具体到货时间待再次核对。',next:'与供应商核对发运时间，并跟进到货安排。',action:'查看采购单工作区',href:'#purchase-order'},
];

export default function PurchaseDeliveryDemo() {
  const followupRef=useRef(null), noteRef=useRef(null);
  const [selected,setSelected] = useWorkspaceState('purchase-delivery-selected','arrived');
  const [view,setView] = useWorkspaceState('purchase-delivery-view','supplier');
  const [notes,setNotes] = useWorkspaceState('purchase-delivery-notes',{}),[preview,setPreview] = useWorkspaceState('purchase-delivery-preview','');
  const current = batches.find(item=>item.id===selected);
  return <main className="pdd-page">
    <header className="pdd-header"><div><p>采购与供应 / 分批到货</p><h1>查看采购到货与催交</h1><span>按批次查看到货数量、供应商承诺、收货核对和仓储交接。</span></div><a href="#purchase-journey">返回采购跟进</a></header>
    <div className="pdd-notice">以下为本页业务资料，与采购跟进页的 1,000 千克采购单分别核对；本页不发送消息，也不登记到货。</div>
    <section className="pdd-order"><div><span>采购单</span><strong>CG-2026-018</strong><small>华源材料 · 分两批交付</small></div><div><span>采购物料</span><strong>6063 铝棒</strong><small>计划分两批到货</small></div><div><span>采购数量</span><strong>500 千克</strong><small>300 千克已到 / 200 千克待到</small></div></section>
    <div className="pdd-layout"><section className="pdd-card"><h2>到货批次</h2><p>选择批次查看交付进展。</p><div className="pdd-options" aria-label="到货批次">{batches.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label} · {item.quantity}</span><small>{item.date}　/　{item.status}</small><small>跟进记录：{notes[item.id]?.trim()?'已填写':'未填写'}</small>{notes[item.id]?.trim()&&<small>草稿：{notes[item.id].trim()}（未发送）</small>}</button>)}</div></section>
      <section className="pdd-card pdd-detail" aria-live="polite"><div className="pdd-detail-head"><div><p className="pdd-kicker">采购单 CG-2026-018 / {current.label}</p><h2>{current.label}到货</h2></div><span className={'pdd-status pdd-status--'+current.id}>{current.status}</span></div><dl className="pdd-facts"><div><dt>批次数量</dt><dd>{current.quantity}</dd></div><div><dt>计划到货</dt><dd>{current.date}</dd></div><div><dt>供应商</dt><dd>华源材料</dd></div><div><dt>跟进岗位</dt><dd>采购员 · 王柯</dd></div></dl><nav className="pdd-view-tabs" aria-label="到货交接视角">{[['supplier','供应商承诺'],['arrival','到货核对'],['warehouse','仓储交接']].map(([id,label])=><button key={id} type="button" aria-pressed={view===id} onClick={()=>setView(id)}>{label}</button>)}</nav><div className="pdd-feedback" aria-live="polite"><strong>{view==='supplier'?'供应商反馈':view==='arrival'?'到货待核':'仓储交接待办'}</strong><p>{view==='supplier'?current.feedback:view==='arrival'?(current.id==='arrived'?'已到货批次需核对收货单、数量和来料状态。':'第二批尚未到货，实际到货时间及数量待核。'):(current.id==='arrived'?'仓储核对第一批 300 千克及随货资料，另行选择收货单。':'仓储待供应商发运后核对第二批 200 千克的到货安排。')}</p><small>跟进记录只保存在本页，不发送给供应商，也不登记收货。</small><a className="pdd-related" href={view==='supplier'?'#purchase-order':view==='arrival'?'#mobile-receiving':'#warehouse-receiving-demo'}>{view==='supplier'?'查看采购单工作区':view==='arrival'?'查看移动收货':'查看仓储收货'} →</a><small>相关页面需重新选择单据，本批次不会自动带入。</small></div><details className="pdd-followup" key={current.id} ref={followupRef}><summary>填写本批跟进记录</summary><label>跟进内容<textarea ref={noteRef} rows="3" value={notes[current.id]||''} onChange={event=>{const value=event.target.value;setNotes(previous=>({...previous,[current.id]:value}));setPreview('');}} placeholder="例如：核对预计发运时间" /></label><button type="button" onClick={()=>setPreview(current.id)}>预览跟进记录</button>{preview===current.id&&<div role="status"><strong>{current.label} · {current.quantity}</strong><small>CG-2026-018 · 华源材料 · 6063 铝棒 · 计划到货 {current.date}</small><p>{notes[current.id]?.trim()||'尚未填写跟进内容'}</p><small>跟进记录只保存在本页，不发送给供应商，也不登记到货。</small></div>}</details><div className="pdd-next"><h3>下一步</h3><p>{current.next}</p><button type="button" onClick={()=>{followupRef.current.open=true;noteRef.current.focus()}}>填写本批跟进</button><a href={current.href}>{current.action} →</a><small>进入工作区后请重新选择单据；页面不会自动带入。</small></div></section></div>
  </main>;
}
