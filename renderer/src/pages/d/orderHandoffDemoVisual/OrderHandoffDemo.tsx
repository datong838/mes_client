// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';
import './orderHandoffDemo.css';

const handoffs=[
 {id:'sales',role:'销售跟单',title:'核对客户交付安排',status:'待跟进',batch:'第二批 · 8 吨',detail:'与客户核对订单 XS-2026-018 第二批 8 吨的交期和接收要求，确认后交仓储发货排期。',next:'确认后交仓储发货核对安排。',href:'#order-second-delivery',action:'查看第二批准备'},
 {id:'warehouse',role:'仓储发货',title:'安排第二批发货',status:'待安排',batch:'第二批 · 8 吨',detail:'核对订单 XS-2026-018 第二批 8 吨的待发数量、库存与发货单，确认发货条件。',next:'核对发货资料后交物流安排运输。',href:'#shipping-pick-demo',action:'查看发货拣配'},
 {id:'logistics',role:'物流调度',title:'跟进第一批运输',status:'运输跟进',batch:'第一批 · 12 吨',detail:'跟进订单 XS-2026-018 第一批 12 吨的运单与签收情况，取得签收资料后交销售跟单。',next:'取得签收资料后交销售跟单查看。',href:'#transport-handoff-demo',action:'查看运输交接'},
];
export default function OrderHandoffDemo({onBack}){
 const [selected,setSelected]=useWorkspaceState('order-handoff-role','sales');
 const navigate=useWorkspaceNavigationState();const current=handoffs.find(item=>item.id===selected);
 return <main className="order-handoff"><header className="oh-head"><div><p>销售工作台 / 订单交接</p><h1>分批交付与岗位交接</h1><span>按订单 XS-2026-018 查看各岗位当前需要跟进的交付事项。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#order-journey')}>返回订单跟进</button></header>
 <section className="oh-order" aria-label="订单概况"><div><span>销售订单</span><strong>XS-2026-018</strong><small>华辰制造 · 铝型材 A-01</small></div><div><span>第一批</span><strong>12 吨 · 已发出</strong><small>物流跟进运输及签收</small></div><div><span>第二批</span><strong>8 吨 · 待安排</strong><small>销售与仓储核对发货安排</small></div></section>
 <p className="oh-note">以下为本页业务资料：订单 XS-2026-018 两批交付与岗位交接情况为业务数据，不代表线上记录。各岗位工作区按各自单据办理。</p>
 <div className="oh-grid"><section className="oh-panel"><h2>选择交接岗位</h2><p>按订单 XS-2026-018 选择岗位，查看该岗位当前事项、责任与下一步交接。</p><div className="oh-choices" role="group" aria-label="选择交接岗位">{handoffs.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);if(window.matchMedia("(max-width: 700px)").matches)requestAnimationFrame(()=>document.getElementById("handoff-detail")?.scrollIntoView({behavior:"smooth",block:"start"}));}}><span><strong>{item.role}</strong><small>{item.batch} · {item.title}</small></span><em>{item.status}</em></button>)}</div></section>
 <section id="handoff-detail" className="oh-panel" aria-live="polite"><div className="oh-detail-head"><div><p className="oh-kicker">{current.role} · {current.batch}</p><h2>{current.title}</h2></div><span className="oh-status">{current.status}</span></div><p>{current.detail}</p><div className="oh-next"><strong>下一步交接</strong><p>{current.next}</p></div><div className="oh-route"><a href={current.href} onClick={()=>{
  if(current.id==='logistics')navigate('transport-handoff-selected','transit');
  navigate('role-task-handoff',{
  ...current,roleName:current.role,document:`XS-2026-018 · ${current.batch}`,
  sourceLabel:'分批交付接力',returnHref:'#order-handoff-demo',returnLabel:'返回分批交付接力',
 });}}>{current.action} →</a><small>本页汇总岗位交接视图；专业工作区按对应单据继续办理。</small></div><small>查看交接说明不改变订单、发货或运输状态。</small><a href="#order-journey">查看订单跟进 <span aria-hidden="true">→</span></a></section></div></main>;
}
