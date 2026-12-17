// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';
import './orderSettlement.css';

// 原先编造的两批金额与假订单已按用户要求删除：
// 真库没有分批交付与分批结算记录，本页只保留结构，不展示任何金额。
const batches = [];

export default function OrderSettlement() {
  const [selected,setSelected] = useWorkspaceState('order-settlement-batch','first');
  const navigate=useWorkspaceNavigationState();
  const current = batches.find(item=>item.id===selected);
  if(!batches.length){
    return <main className="osd-page">
      <header className="osd-header"><div><p>销售订单 / 分批结算</p><h1>查看订单交付与结算</h1><span>现有数据没有分批交付与分批结算记录，本页不展示任何具体订单与金额。</span></div><a href="#order-journey">返回订单跟进</a></header>
      <div className="osd-notice" role="status">本系统还没有接入分批结算数据：没有任何批次金额或收款状态可展示，这里不预置示例数字。</div>
      <p className="osd-empty" role="status">当前没有可结算的交付批次：新库没有分批交付与结算表，现有数据只有发货通知、实发与发货单，没有按批次结算。</p>
      <a href="#order-journey">返回订单跟进 →</a>
    </main>;
  }
  return <main className="osd-page">
    <header className="osd-header"><div><p>销售订单 / 分批结算</p><h1>查看订单交付与结算</h1><span>现有数据没有分批交付与分批结算记录，本页不展示任何具体订单与金额。</span></div><a href="#order-journey">返回订单跟进</a></header>
    <div className="osd-notice" role="status">本系统还没有接入分批结算数据：没有任何批次金额或收款状态可展示，这里不预置示例数字。</div>
    <section className="osd-order"><div><span>销售订单</span><strong>未选择</strong><small>请先到订单页选定真实订单</small></div><div><span>订单数量</span><strong>—</strong><small>按选定订单读取</small></div><div><span>交付进展</span><strong>—</strong><small>无分批交付记录</small></div></section>
    <div className="osd-layout"><section className="osd-card"><h2>选择交付批次</h2><p>分别查看两批交付的数量、金额与结算进展。</p><div className="osd-options" aria-label="交付批次">{batches.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);if(window.matchMedia("(max-width: 700px)").matches)requestAnimationFrame(()=>document.getElementById("settlement-batch-detail")?.scrollIntoView({behavior:"smooth",block:"start"}));}}><span>{item.label} · {item.quantity}</span><small>{item.delivery}　/　{item.settlement} · {item.id==='first'?'本批金额':'计划金额'} {item.amount}</small></button>)}</div></section>
      <section id="settlement-batch-detail" className="osd-card osd-detail" aria-live="polite"><div className="osd-detail-head"><div><p className="osd-kicker">{current.label}</p><h2>{current.label} · {current.quantity}</h2></div><span className={'osd-status osd-status--'+current.id}>{current.delivery}</span></div><div className="osd-delivery"><strong>交付进度</strong><p>{current.detail}</p></div><div className="osd-subhead"><h3>结算进度</h3><span>{current.settlement}</span></div><dl className="osd-amounts"><div><dt>{current.id==='first'?'本批金额':'计划金额'}</dt><dd>{current.amount}</dd></div><div><dt>已收金额</dt><dd>{current.received}</dd></div><div><dt>待收金额</dt><dd>{current.remaining}</dd></div></dl><p className="osd-hint">{current.id==='first'?'首批已收金额取自案例到账记录，剩余金额继续跟进。':'第二批尚未发货，计划金额用于交付安排。应收及到账由财务核对后确认。'}</p><div className="osd-check"><h3>{current.label}核对入口</h3><p>{current.id==='first'?'本批已发货：财务结算先核对发货单与结算来源，再核对发票资料。':'本批尚未发货：可先查看结算来源与发票核对的办理方式。'}</p><div><a href="#settlement-source-demo">查看结算来源 →</a><a href="#invoice-match-demo">查看发票核对 →</a></div><small>结算来源与发票核对按各自单据办理，本批金额以财务核对为准。</small></div><div className="osd-next"><h3>下一步</h3><p>{current.next}</p><a href={current.href} onClick={()=>{if(current.id==='second')navigate('order-journey-batch','delay');}}>{current.action} →</a>{current.id==='first'&&<a className="osd-secondary-link" href="#shipping">查看发货工作区 →</a>}<small>本页汇总分批结算视图；各专业工作区按对应单据继续办理。</small></div></section></div>
  </main>;
}
