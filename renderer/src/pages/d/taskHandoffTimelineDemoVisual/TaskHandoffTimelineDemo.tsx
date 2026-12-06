// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './taskHandoffTimelineDemo.css';

const stages = [
  {id:'sales',label:'销售跟单',status:'交期待核',title:'核对客户交付安排',detail:'销售跟单查看第二批 8 吨的交期与客户沟通情况。',next:'核对交期后，将发货准备信息交仓储查看。',href:'#order-journey',action:'查看订单跟进'},
  {id:'warehouse',label:'仓储发货',status:'发货待安排',title:'核对第二批发货准备',detail:'仓储查看第二批 8 吨的库存、包装和发货准备。',next:'核对可发数量及包装后，与物流沟通运输安排。',href:'#shipping',action:'查看发货工作区'},
  {id:'logistics',label:'物流调度',status:'运输待核',title:'核对运输安排',detail:'物流查看车辆、承运时间与交接资料。',next:'按实际安排核对运输和签收信息。',href:'#transport-delivery',action:'查看运输交付'},
];

const handoffChecks={sales:{from:'客户交期与订单安排',to:'仓储发货',items:['核对第二批 8 吨与客户期望交期','确认交期后交仓储核对备货']},warehouse:{from:'销售跟单的交期安排',to:'物流调度',items:['核对第二批 8 吨的库存与包装','向物流提供可发数量和装车准备情况']},logistics:{from:'仓储发货准备',to:'仓储与销售跟单',items:['核对车辆、承运时间及交接资料','运输与签收情况另行核对并反馈']}};

export default function TaskHandoffTimelineDemo() {
  const [selected,setSelected] = useState('sales');
  const current = stages.find(item=>item.id===selected);
  const index = stages.findIndex(item=>item.id===selected);
  return <main className="tht-page">
    <header className="tht-header"><div><p>我的工作 / 跨岗交接</p><h1>查看订单交接进展</h1><span>选择环节，查看交接内容、当前待核和下一步。</span></div><a href="#order-journey">返回订单跟进</a></header>
    <div className="tht-notice">本次案例 · 查看各岗位的交接事项，进入工作区后请重新选择单据。</div>
    <section className="tht-summary"><div><span>销售订单</span><strong>XS-2026-018</strong><small>客户交付</small></div><div><span>第一批</span><strong>12 吨已发</strong><small>已发历史保留</small></div><div><span>第二批</span><strong>8 吨待安排</strong><small>交期与发货待核</small></div></section>
    <div className="tht-layout"><section className="tht-card"><h2>交接环节</h2><p>按岗位查看交接事项。</p><div className="tht-options" aria-label="订单交接环节">{stages.map((item,index)=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);if(window.matchMedia("(max-width: 700px)").matches)requestAnimationFrame(()=>document.getElementById("handoff-timeline-detail")?.scrollIntoView({behavior:"smooth",block:"start"}));}}><span>{String(index+1).padStart(2,'0')}　{item.label}</span><small>{item.status}</small></button>)}</div></section>
      <section id="handoff-timeline-detail" className="tht-card tht-detail" aria-live="polite"><div className="tht-detail-head"><div><p className="tht-kicker">订单 XS-2026-018 / {current.label}</p><h2>{current.title}</h2></div><span>{current.status}</span></div><div className="tht-block"><strong>交接内容</strong><p>{current.detail}</p></div><details className="tht-checklist" key={current.id}><summary>查看本岗位交接清单</summary><dl><div><dt>订单与批次</dt><dd>XS-2026-018 · 第二批 8 吨</dd></div><div><dt>当前责任岗位</dt><dd>{current.label}</dd></div><div><dt>接收信息</dt><dd>{handoffChecks[current.id].from}</dd></div><div><dt>下一协作岗位</dt><dd>{handoffChecks[current.id].to}</dd></div></dl><ul>{handoffChecks[current.id].items.map(item=><li key={item}>{item}</li>)}</ul></details><div className="tht-next"><h3>下一步</h3><p>{current.next}</p><a href={current.href}>{current.action} →</a><small>进入工作区后请重新选择订单或单据，页面不会自动带入。</small></div><div className="tht-switch"><span>继续查看其他岗位</span><div>{index>0&&<button type="button" onClick={()=>setSelected(stages[index-1].id)}>上一环节 · {stages[index-1].label}</button>}{index<stages.length-1&&<button type="button" onClick={()=>setSelected(stages[index+1].id)}>下一环节 · {stages[index+1].label}</button>}</div></div><div className="tht-note"><strong>状态需分别核对</strong><p>各岗位处理状态需分别确认。</p></div></section></div>
  </main>;
}
