// @ts-nocheck — 视觉稿移植（九十六节）
import React from 'react';
import {usePurchaseTaskReal} from './usePurchaseTaskReal';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './purchaseTaskRoute.css';

// Navigation-only view: each existing workspace owns its own local example.
const steps = [
 {id:'need', label:'核对采购申请', tag:'准备', title:'核对采购申请与需求行', detail:'查看申请物料、数量和需求时间，明确本次需要采购的内容。', checks:['采购申请单与需求行','物料、申请数量和单位','需求时间及待核资料'], next:'整理申请需求后，核对供应商报价。', action:'进入需求与报价', href:'#procurement'},
 {id:'quote', label:'核对供应商报价', tag:'询报价', title:'比较供应商报价资料', detail:'查看供应商对物料的报价、交期和适用条件，确认仍需核对的信息。', checks:['供应商及对应物料','报价单价、币种和单位','交期与报价适用条件'], next:'核对报价资料后，进入采购单查看供应商和逐行内容。', action:'进入需求与报价', href:'#procurement'},
 {id:'order', label:'编制采购单', tag:'办理', title:'在采购单中核对逐行内容', detail:'根据采购单页面中的资料核对供应商、数量、价格和交期，再按该页面的条件继续。', checks:['供应商与采购行','数量、价格和币种','交期与当前办理条件'], action:'进入采购单', href:'#purchase-order'},
 {id:'follow', label:'查看收货与后续', tag:'下一步', title:'到货后由仓储核对收货记录', detail:'采购单签发与实际到货分别办理；进入收货工作区查看该页面中的收货资料。', checks:['收货单与到货数量','批次、单位与交接记录','质量及后续责任'], action:'进入收货工作区', href:'#warehouse'},
];
export default function PurchaseTaskRoute({onOpen, onBack}) {
 const real = usePurchaseTaskReal();
 const [selected,setSelected]=useWorkspaceState('purchase-task-route.selection.v1','need');
 const current=steps.find(s=>s.id===selected);
 const index=steps.findIndex(s=>s.id===selected);
 const nextText=current.next || (current.id==='order' ? '核对采购单交期后，继续查看到货和收货安排。' : '实际到货后，在收货工作区核对单据、数量和批次。');
 return <section className="ptr" aria-labelledby="ptr-title">
  <p className="ptr-note" role="note">{real.loading?'正在读取现有数据采购任务…':real.error?`现有数据采购任务读取失败：${real.error}`:`现有数据采购任务：${real.taskCount < 0 ? '系统未给总数，本页按页加载' : `${real.taskCount} 条`}${real.topTaskNo?`，最近一条 ${real.topTaskNo} · ${real.topStatus}（${real.topRemark}）`:''}；本页其余为办理路径说明。`}</p>
  <header className="ptr-header"><div><p className="ptr-kicker">采购工作台 / 采购需求与采购单</p><h1 id="ptr-title">从采购需求到收货</h1><p>选择要办理的环节，进入对应工作区核对资料。</p></div><button type="button" className="ptr-back" onClick={()=>onBack ? onBack() : (window.location.hash='#workbench')}>返回我的工作</button></header>
  <div className="ptr-note"><strong>办理前请核对资料</strong><span>进入各工作区后分别选择并核对相应单据；页面切换不会自动带入单据。</span></div>
  <div className="ptr-layout"><nav className="ptr-steps" aria-label="采购办理环节"><h2>办理环节</h2>{steps.map((step,i)=><button key={step.id} type="button" className="ptr-step" aria-pressed={selected===step.id} onClick={()=>setSelected(step.id)}><span className="ptr-num">0{i+1}</span><span><small>{step.tag}</small><strong>{step.label}</strong></span><span aria-hidden="true">›</span></button>)}</nav>
   <section className="ptr-detail" aria-live="polite"><p className="ptr-kicker">{current.tag} / {current.label}</p><h2>{current.title}</h2><p>{current.detail}</p>{current.id==='need'&&<section className="purchase-route-case" aria-label="采购需求对照"><small>本次案例</small><h3>采购需求</h3><dl><div><dt>物料</dt><dd>6063 铝棒</dd></div><div><dt>申请数量</dt><dd>1,000 千克</dd></div><div><dt>需核对</dt><dd>需求时间与供应商报价</dd></div></dl><p>进入需求与报价工作区后，请重新选择申请。</p></section>}<h3>进入后重点核对</h3><ul>{current.checks.map(check=><li key={check}>{check}</li>)}</ul><div className="ptr-next"><strong>下一步</strong><p>{nextText}</p></div><a className="ptr-primary" href={current.href} onClick={()=>onOpen?.(current.href.slice(1))}>{current.action}<span aria-hidden="true"> →</span></a><nav className="ptr-adjacent" aria-label="切换采购环节">{index>0 && <button type="button" onClick={()=>setSelected(steps[index-1].id)}>← {steps[index-1].label}</button>}{index<steps.length-1 && <button type="button" onClick={()=>setSelected(steps[index+1].id)}>{steps[index+1].label} →</button>}</nav><p className="ptr-caption">进入后以工作区显示的单据和当前条件为准。</p></section>
  </div>
 </section>;
}
