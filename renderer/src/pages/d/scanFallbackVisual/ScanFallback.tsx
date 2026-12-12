// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './scanFallback.css';

// 2026-12-10（Q68）：原来「查得到」靠本地魔数比对 SC-2026-026，结果块写死「6063 型材 · 计划 100 支」，
// 等于自己造一张生产单。现在真的调 page/orderTrace?orderNo=…：查到就显示库里那张单，查不到就说没找到。
export default function ScanFallback({onBack}){
 const [number,setNumber]=useWorkspaceState('scan-fallback-number',''),[result,setResult]=useWorkspaceState('scan-fallback-result','idle'),[selected,setSelected]=useWorkspaceState('scan-fallback-selected',false);
 const [found,setFound]=useState(null),[busy,setBusy]=useState(false);
 const search=async event=>{
  event.preventDefault();const value=number.trim();setSelected(false);setFound(null);
  if(!value){setResult('empty');return;}
  setBusy(true);
  try{
   const r=await fetch(`/api/tnet/page/orderTrace?orderNo=${encodeURIComponent(value)}`,{headers:{Accept:'application/json'}});
   if(!r.ok){setResult('missing');return;}
   const d=await r.json();
   setFound(d);setResult('found');
  }catch{setResult('missing');}
  finally{setBusy(false);}
 };
 return <main className="scan-fallback-demo"><header className="sf-head"><div><p>现场工作 / 查找生产单</p><h1>手工输入单号</h1><span>扫码暂不可用时，可输入单号查找。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#endpoint-overview')}>返回多端总览</button></header>
 <p className="sf-note">输入生产单号后按库里真实数据查（page/orderTrace）；查不到就如实说没有，不预置对照单号。</p><div className="sf-grid"><section className="sf-panel"><h2>查找生产单</h2><p>核对单号后输入，可包含字母、数字和短横线。</p><form onSubmit={search}><label className="sf-field">生产单号<input value={number} onChange={event=>{setNumber(event.target.value);setResult('idle');setSelected(false);}} placeholder="输入生产单号" autoComplete="off" /></label><div className="sf-form-actions"><button className="sf-primary" type="submit">查找单号</button>{number&&<button type="button" onClick={()=>{setNumber('');setResult('idle');setSelected(false);}}>重新查找</button>}</div></form>{result==='empty'&&<div className="sf-feedback warning" role="alert"><strong>请先输入单号</strong><p>输入生产单号后再查找。</p></div>}{result==='missing'&&<div className="sf-feedback warning" role="status"><strong>没有找到匹配的单号</strong><p>请检查单号是否正确（本页只按库里已有生产单查）。</p><button type="button" onClick={()=>{setNumber('');setResult('idle');}}>清除输入</button></div>}</section>
 <section className="sf-panel" aria-live="polite"><h2>查找结果</h2>{result==='found'&&found?<><div className="sf-result"><p className="sf-kicker">生产单 · 库里真实记录</p><h3>{found?.order?.orderNo||found?.orderNo||number}</h3><p>{found?.order?.customerName||'客户未关联'} · {found?.lines?.count!=null?`明细 ${found.lines.count} 条 · 数量 ${found.lines.qty??'—'}`:'明细数未返回'}</p><span>{selected?'已选择':'待查看'}</span><button className="sf-select" type="button" aria-pressed={selected} onClick={()=>setSelected(value=>!value)}>{selected?'收起生产单资料':'选择并查看资料'}</button>{selected&&<dl><div><dt>下单日期</dt><dd>{found?.order?.orderedOn||'未记录'}</dd></div><div><dt>交期</dt><dd>{found?.order?.dueOn||'未记录'}</dd></div><div><dt>订单状态</dt><dd>{found?.order?.status||'未记录'}</dd></div><div><dt>客户</dt><dd>{found?.head?.customerName||'未关联客户'}</dd></div></dl>}</div><small>进入工作区后请重新选择生产单；此结果用于核对。</small><a href="#shop-floor">查看现场任务 <span aria-hidden="true">→</span></a></>:<div className="sf-empty"><strong>{result==='missing'?'未找到生产单':result==='empty'?'请先填写单号':'尚无查找结果'}</strong><p>{result==='missing'?'请核对单号后重新查找。':result==='empty'?'输入单号后即可查找。':'输入单号并点击查找后，在这里查看生产单。'}</p></div>}</section></div></main>;
}
