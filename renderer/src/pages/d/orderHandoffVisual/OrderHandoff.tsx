// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';
import './orderHandoff.css';
import {useOrderBookSummary,describeOrderBook,ORDER_EMPTY_TEXT} from '../orderJourneyVisual/useOrderBookSummary';

// 静态示例交接事项（编造的批次与吨数）已按用户要求删除：
// 真库没有分批交付登记，就没有「这一批该谁跟」这件事。
const handoffs=[];

export default function OrderHandoff({onBack}){
 const real=useOrderBookSummary();
 const [selected,setSelected]=useWorkspaceState('order-handoff-role','');
 const navigate=useWorkspaceNavigationState();
 const current=handoffs.find(item=>item.id===selected)||null;
 return <main className="order-handoff"><header className="oh-head"><div><p>销售工作台 / 订单交接</p><h1>分批交付与岗位交接</h1><span>现有数据没有分批交付登记，本页不展示任何具体订单与批次。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#order-journey')}>返回订单跟进</button></header>
 <section className="oh-order" aria-label="订单概况"><div><span>销售订单</span><strong>{real&&!real.error?real.orders.toLocaleString('zh-CN'):'—'}</strong><small>张（全部 draft 快照）</small></div><div><span>订单明细</span><strong>{real&&!real.error?real.lines.toLocaleString('zh-CN'):'—'}</strong><small>行（全部 open）</small></div><div><span>发货通知</span><strong>{real&&!real.error?real.notices.toLocaleString('zh-CN'):'—'}</strong><small>条（现有数据口径，未按批次登记）</small></div></section>
 <p className="oh-note" role="status">{describeOrderBook(real)}</p>
 {!handoffs.length?<p className="oh-empty" role="status">{ORDER_EMPTY_TEXT}</p>:<div className="oh-grid"><section className="oh-panel"><h2>选择交接岗位</h2><p>按批次选择岗位，查看该岗位当前事项、责任与下一步交接。</p><div className="oh-choices" role="group" aria-label="选择交接岗位">{handoffs.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);if(window.matchMedia("(max-width: 700px)").matches)requestAnimationFrame(()=>document.getElementById("handoff-detail")?.scrollIntoView({behavior:"smooth",block:"start"}));}}><span><strong>{item.role}</strong><small>{item.batch} · {item.title}</small></span><em>{item.status}</em></button>)}</div></section>
 {current&&<section id="handoff-detail" className="oh-panel" aria-live="polite"><div className="oh-detail-head"><div><p className="oh-kicker">{current.role} · {current.batch}</p><h2>{current.title}</h2></div><span className="oh-status">{current.status}</span></div><p>{current.detail}</p><div className="oh-next"><strong>下一步交接</strong><p>{current.next}</p></div><div className="oh-route"><a href={current.href} onClick={()=>{
  if(current.id==='logistics')navigate('transport-handoff-selected','transit');
  navigate('role-task-handoff',{
  ...current,roleName:current.role,document:current.batch,
  sourceLabel:'分批交付接力',returnHref:'#order-handoff-demo',returnLabel:'返回分批交付接力',
 });}}>{current.action} →</a><small>本页汇总岗位交接视图；专业工作区按对应单据继续办理。</small></div><small>查看交接说明不改变订单、发货或运输状态。</small><a href="#order-journey">查看订单跟进 <span aria-hidden="true">→</span></a></section>}</div>}
 </main>;
}
