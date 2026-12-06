// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';
import './orderSettlementDemo.css';

const batches = [
  {id:'first',label:'第一批',quantity:'12 吨',delivery:'已发货',settlement:'结算资料待核对',amount:'¥ 354,000',received:'¥ 100,000',remaining:'¥ 254,000',detail:'第一批 12 吨（¥ 354,000）已发货，财务结算请核对发货单与签收资料。',next:'财务结算核对本批 ¥ 354,000 的应收与已收 ¥ 100,000，差额 ¥ 254,000 继续跟进。',action:'查看结算跟进',href:'#settlement-journey'},
  {id:'second',label:'第二批',quantity:'8 吨',delivery:'待安排发货',settlement:'尚未办理结算',amount:'¥ 148,000',received:'待财务核对',remaining:'待确认应收',detail:'第二批 8 吨（¥ 148,000）待安排发货，请先与客户核对交期与仓储发货准备。',next:'销售跟单与仓储安排第二批 8 吨发货后，财务结算再核对 ¥ 148,000 结算资料。',action:'查看订单跟进',href:'#order-journey'},
];

export default function OrderSettlementDemo() {
  const [selected,setSelected] = useWorkspaceState('order-settlement-batch','first');
  const navigate=useWorkspaceNavigationState();
  const current = batches.find(item=>item.id===selected);
  return <main className="osd-page">
    <header className="osd-header"><div><p>销售订单 / 分批结算</p><h1>查看订单交付与结算</h1><span>按订单 XS-2026-018 选择交付批次，查看发货、结算金额与下一步。</span></div><a href="#order-journey">返回订单跟进</a></header>
    <div className="osd-notice">订单 XS-2026-018 两批金额与收款状态为业务数据，不代表线上记录。</div>
    <section className="osd-order"><div><span>销售订单</span><strong>XS-2026-018</strong><small>华辰制造 · 铝型材 A-01</small></div><div><span>订单数量</span><strong>20 吨</strong><small>分两批交付</small></div><div><span>交付进展</span><strong>12 吨已发</strong><small>8 吨待安排</small></div></section>
    <div className="osd-layout"><section className="osd-card"><h2>选择交付批次</h2><p>分别查看两批交付的数量、金额与结算进展。</p><div className="osd-options" aria-label="交付批次">{batches.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);if(window.matchMedia("(max-width: 700px)").matches)requestAnimationFrame(()=>document.getElementById("settlement-batch-detail")?.scrollIntoView({behavior:"smooth",block:"start"}));}}><span>{item.label} · {item.quantity}</span><small>{item.delivery}　/　{item.settlement} · {item.id==='first'?'本批金额':'计划金额'} {item.amount}</small></button>)}</div></section>
      <section id="settlement-batch-detail" className="osd-card osd-detail" aria-live="polite"><div className="osd-detail-head"><div><p className="osd-kicker">订单 XS-2026-018 / {current.label}</p><h2>{current.label} · {current.quantity}</h2></div><span className={'osd-status osd-status--'+current.id}>{current.delivery}</span></div><div className="osd-delivery"><strong>交付进度</strong><p>{current.detail}</p></div><div className="osd-subhead"><h3>结算进度</h3><span>{current.settlement}</span></div><dl className="osd-amounts"><div><dt>{current.id==='first'?'本批金额':'计划金额'}</dt><dd>{current.amount}</dd></div><div><dt>已收金额</dt><dd>{current.received}</dd></div><div><dt>待收金额</dt><dd>{current.remaining}</dd></div></dl><p className="osd-hint">{current.id==='first'?'首批已收金额取自案例到账记录，剩余金额继续跟进。':'第二批尚未发货，计划金额用于交付安排。应收及到账由财务核对后确认。'}</p><div className="osd-check"><h3>{current.label}核对入口</h3><p>{current.id==='first'?'第一批 12 吨已发货，财务结算先核对发货单与结算来源，再核对发票资料。':'第二批 8 吨发货尚待安排；可先查看结算来源与发票核对的办理方式。'}</p><div><a href="#settlement-source-demo">查看结算来源 →</a><a href="#invoice-match-demo">查看发票核对 →</a></div><small>结算来源与发票核对按各自单据办理，本批金额以财务核对为准。</small></div><div className="osd-next"><h3>下一步</h3><p>{current.next}</p><a href={current.href} onClick={()=>{if(current.id==='second')navigate('order-journey-batch','delay');}}>{current.action} →</a>{current.id==='first'&&<a className="osd-secondary-link" href="#shipping">查看发货工作区 →</a>}<small>本页汇总分批结算视图；各专业工作区按对应单据继续办理。</small></div></section></div>
  </main>;
}
