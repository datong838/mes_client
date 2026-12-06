// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useEffect,useState} from 'react';
import './customerSelectorReview.css';
import {useWorkspaceSnapshot,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';

const customers=[{id:'KH-2026-001',name:'华辰制造',contact:'林女士',status:'合作中'},{id:'KH-2026-002',name:'明远门窗',contact:'周先生',status:'合作中'},{id:'KH-2026-003',name:'远航科技',contact:'陈女士',status:'资料待核'}];
export default function CustomerSelectorReview({onBack}){
 const pendingRequest=useWorkspaceSnapshot('quote-customer-selection');
 const [request]=useState(pendingRequest);
 const rows=useWorkspaceSnapshot('quote-review-rows');
 const setNavigationState=useWorkspaceNavigationState();
 useEffect(()=>{if(request)setNavigationState('quote-customer-selection',null);},[request,setNavigationState]);
 const quoteRow=request&&rows?.find(row=>row.id===request.rowId);
 function returnToQuote(customer) {
  if(customer&&quoteRow)setNavigationState('quote-review-rows',rows.map(row=>row.id===quoteRow.id?{...row,customer:customer.name}:row));
  setNavigationState('quote-customer-selection',null);
  window.location.hash='#quotation';
 }
 const [query,setQuery]=useState(''),[selected,setSelected]=useState(''),[confirmed,setConfirmed]=useState('');const visible=customers.filter(item=>(item.id+item.name).toLowerCase().includes(query.trim().toLowerCase())),current=customers.find(item=>item.id===selected),result=customers.find(item=>item.id===confirmed);
 return <main className="customer-selector-review"><header className="cu-head"><div><p>报价编制 / 选择客户</p><h1>选择报价客户</h1><span>按客户名称或编号查找并查看资料。</span></div><button type="button" onClick={()=>quoteRow?returnToQuote():onBack?onBack():(window.location.hash='#design-overview')}>{quoteRow?'取消并返回报价单':'返回组件总览'}</button></header>
 <p className="cu-note">本次案例 · 请核对客户及联系人后确认。</p><div className="cu-grid"><section className="cu-panel"><h2>客户列表</h2><p aria-live="polite">显示 {visible.length} 位客户</p><label className="cu-field">搜索客户<input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="输入客户名称或编号"/></label><div className="cu-options" role="group" aria-label="选择客户">{visible.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.id} · 联系人 {item.contact}</small></span><em>{item.status}{confirmed===item.id?' · 已确认':''}</em></button>)}</div>{!visible.length&&<div className="cu-empty" role="status"><strong>没有找到相关客户</strong><p>请检查名称或编号。</p><button type="button" onClick={()=>setQuery('')}>清除搜索</button></div>}</section>
 <section className="cu-panel" aria-live="polite"><h2>所选客户预览</h2>{current?<><p>请核对客户和联系人后确认选择。</p><dl className="cu-facts"><div><dt>客户编号</dt><dd>{current.id}</dd></div><div><dt>客户名称</dt><dd>{current.name}</dd></div><div><dt>联系人</dt><dd>{current.contact}</dd></div><div><dt>合作状态</dt><dd>{current.status}</dd></div></dl><button className="cu-confirm" type="button" onClick={()=>quoteRow?returnToQuote(current):setConfirmed(current.id)}>{quoteRow?'带回报价行：':'确认选择 '}{current.name}</button><div className="cu-next"><strong>下一步</strong><p>销售岗位核对客户资料及报价需求，再按实际流程办理。</p></div></>:<div className="cu-empty"><strong>尚未选择客户</strong><p>从列表中选择一位客户，查看联系人和合作状态。</p></div>}<div className="cu-result"><strong>本页选择结果</strong>{result?<><p>{result.name} · {result.id} · 联系人 {result.contact}</p><button type="button" onClick={()=>{setConfirmed('');setSelected('');}}>清除选择</button></>:<p>尚未确认客户</p>}<small>结果仅保留在本页，不会写入报价单。</small></div></section></div></main>;
}
