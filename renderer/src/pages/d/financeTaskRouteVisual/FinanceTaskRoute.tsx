// @ts-nocheck — 视觉稿移植（九十六节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../purchaseTaskRouteVisual/purchaseTaskRoute.css';
import './financeTaskRouteExtra.css';
import './reviewShell.css';

const queue=[
 {id:'SK-2026-0412',name:'华辰制造货款到账',kind:'收款单',amount:'¥ 120,000.00',owner:'结算会计 · 周宁',status:'待核销',tone:'wait',
  facts:[['到账日期','2026-11-12'],['收款账户','基本户 · 尾号 1234'],['对应应收','YS-2026-0187 · 未核销 ¥ 100,000.00'],['客户备注','两笔订单合并付款']],
  exception:'只按订单核销 100,000.00 元，余 20,000.00 元转预收；合并付款不整笔冲销单张应收。',
  next:'按订单拆分核销金额，余款转预收后通知销售确认。',links:[['#payment-allocation-demo','部分核销预览'],['#finance','进入核销工作区']]},
 {id:'FK-2026-0231',name:'南山铝业原料款',kind:'付款单',amount:'¥ 86,400.00',owner:'出纳 · 林明',status:'待复核',tone:'wait',
  facts:[['付款日期','2026-11-14'],['收款方','南山铝业 · 尾号 5678'],['合同依据','CG-2026-0088'],['复核人','资金主管 · 陈启']],
  exception:'付款单未经复核不得提交银行；复核退回时保留原单，不另开新单。',
  next:'复核收款账户与合同金额一致后提交，回单另行回填。',links:[['#payments','进入收付款工作区'],['#bank-account-demo','核对收款账户']]},
 {id:'BILL-2026-010',name:'银行承兑汇票持有',kind:'承兑票据',amount:'¥ 80,000.00',owner:'出纳 · 林明',status:'持有中',tone:'done',
  facts:[['出票日','2026-08-28'],['到期日','2027-02-28'],['承兑行','城东支行'],['保管','票据柜 · 已登记']],
  exception:'贴现、背书与到期收款是三种不同事项，贴现办理成功不等于款项到账。',
  next:'到期前 10 个工作日准备提示付款资料并核对收款账户。',links:[['#bill-tracking-demo','票据跟进']]},
 {id:'XJ-2026-0187',name:'备用金交接',kind:'现金交接',amount:'¥ 5,000.00',owner:'出纳 · 林明 / 周宁',status:'双方待确认',tone:'wait',
  facts:[['交接日期','2026-11-13'],['交出人','林明'],['接收人','周宁'],['清点方式','双方分别清点']],
  exception:'清点差额未核清前不得单方确认；确认后原交接单不修改。',
  next:'接收人独立清点并填写差额说明。',links:[['#cash-handoff-demo','桌面交接'],['#mobile-cash-handoff-demo','移动交接']]},
 {id:'YS-2026-0187',name:'华辰制造结算应收',kind:'应收单',amount:'¥ 160,000.00',owner:'结算会计 · 周宁',status:'部分到账',tone:'wait',
  facts:[['结算期间','2026 年 11 月'],['已收','¥ 60,000.00'],['待收','¥ 100,000.00'],['账龄','31 天']],
  exception:'部分到账按笔登记，不提前结转整张应收。',
  next:'核对剩余 100,000.00 元的到账安排与账龄。',links:[['#receivable-preview','应收跟进']]},
 {id:'WSK-2026-0031',name:'外币收款核销',kind:'外币收款',amount:'USD 10,000.00',owner:'结算会计 · 周宁',status:'双币差额待核',tone:'stop',
  facts:[['原币','USD 10,000.00'],['应收本位币','CNY 72,000.00'],['收款本位币','CNY 72,200.00'],['差额','CNY 200.00']],
  exception:'反核销用于撤回原核销记录，与退款无关；差额单独走汇兑损益，不并入应收。',
  next:'确认差额处理口径后再核销，反核销需保留原记录。',links:[['#foreign-currency-match-demo','双币对照']]},
 {id:'ZJ-2026-11',name:'2026 年 11 月资金计划',kind:'资金计划',amount:'收款 ¥ 300,000.00 / 付款 ¥ 240,000.00',owner:'资金主管 · 陈启',status:'审阅中',tone:'wait',
  facts:[['计划期间','2026 年 11 月'],['版本','第 2 版'],['计划差额','¥ 60,000.00'],['实际','待核对']],
  exception:'计划金额不代表实际收付，实际到账与付款需逐笔核对。',
  next:'核对客户回款日期与供应商付款安排。',links:[['#cash-forecast-review-demo','资金预测审阅'],['#fund-plan-preview','资金计划']]},
 {id:'PAY-2026-010',name:'南山铝业原料款',kind:'付款单 · 待核销',amount:'¥ 10,000.00 USD',owner:'结算会计 · 周宁',status:'已用 7,000.00',tone:'wait',
  facts:[['原付款日','2026-10-23'],['原金额','10,000.0000 USD'],['已用分量','7,000.0000 USD'],['可核余额','3,000.0000 USD']],
  exception:'原付款记录保持原金额与原估值；已用分量不能通过更正或另记一笔流入清零，登记信息修订不新增资金。',
  next:'按剩余可核范围选择债务核销；反核销须从原核销记录进入，反核销不是退款。',links:[['#finance','进入核销工作区'],['#payment-allocation-demo','部分核销预览']]},
];
const exceptions=[
 {id:'partial',tone:'warn',title:'部分核销余额',body:'SK-2026-0412 收款 ¥ 120,000.00 元按订单拆分为 YS-2026-0187 核销 100,000.00 元、YS-2026-0188 核销 20,000.00 元。收款与应收两边余额分别计算，不相互抵扣；未分配部分保留为预收，不提前结转单张应收。'},
 {id:'fx',tone:'stop',title:'双币差额单独处理',body:'WSK-2026-0031 收款 USD 10,000.00 按结算汇率折 CNY 72,200.00，应收按记账汇率折 CNY 72,000.00，差额 CNY 200.00 单独走汇兑损益，不并入应收余额，也不冲减收款金额。'},
 {id:'reverse',tone:'stop',title:'反核销不是退款',body:'反核销只撤回原核销记录并保留原记录链，不产生资金流出；如需退款，须另开付款单并单独审批，与票据兑付、到期收款分别办理。'},
 {id:'sealed',tone:'warn',title:'已支付历史与后继分开',body:'PAY-2026-010 的已用分量 7,000.00 USD 属于已发生的支付事实；后续更正或重开均另记新记录，不覆盖、不删除原支付历史。'},
];
const stages=[
 {id:'settlement',label:'结算与价税',detail:'核对结算单、价税口径与币种。',href:'#sales-settlement',action:'进入结算工作区'},
 {id:'invoice',label:'发票',detail:'核对发票抬头、金额与税率。',href:'#invoicing',action:'进入发票工作区'},
 {id:'payment',label:'收付款',detail:'登记收付款与承兑票据。',href:'#payments',action:'进入收付款工作区'},
 {id:'match',label:'核销',detail:'匹配款项与应收应付余额。',href:'#finance',action:'进入核销工作区'},
];

export default function FinanceTaskRoute({onOpen,onBack}){
 const [selectedId,setSelectedId]=useWorkspaceState('finance-route-item','SK-2026-0412');
 const current=queue.find(item=>item.id===selectedId)||queue[0];
 return <section className="rv" aria-label="财务工作台">
  <header className="rv-top"><div><p className="rv-kicker">财务工作台 / 结算 · 收付款 · 核销</p><h1>资金收付与核销跟进</h1><p>先看本期待办单据，再进入结算、收付款或核销工作区办理；进入工作区后需重新选择单据。</p></div><button type="button" className="rv-back" onClick={()=>onBack?onBack():(window.location.hash='#workbench')}>返回我的工作</button></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>本期待办</span><strong>8 笔</strong><small>收款 2 · 付款 2 · 票据 1 · 交接 1 · 复核 2</small></div>
   <div className="rv-stat"><span>待核销金额</span><strong>¥ 280,000.00</strong><small>应收 160,000.00 · 外币折算 72,000.00 · 余款 48,000.00</small></div>
   <div className="rv-stat"><span>当前期间</span><strong>2026 年 11 月</strong><small>账期 11-01 至 11-30 · 未关账</small></div>
   <div className="rv-stat"><span>当前责任岗</span><strong>出纳 · 林明</strong><small>结算会计 周宁 · 复核 陈启</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>本期待办单据</h2>
    <p>按到账与到期顺序排列，选择一笔查看金额、期间、责任岗与例外处理。</p>
    <div className="rv-todo">
     {queue.map(item=><button type="button" key={item.id} className="rv-todo-item" aria-pressed={current.id===item.id} onClick={()=>setSelectedId(item.id)}>
      <span className="rv-todo-line"><strong>{item.id}</strong><em className={'rv-tag '+(item.tone||'')}>{item.status}</em></span>
      <span className="rv-todo-line"><span>{item.kind} · {item.name}</span><em>{item.amount}</em></span>
      <span className="rv-todo-meta"><span>期间 2026 年 11 月</span><span>责任岗 {item.owner}</span></span>
     </button>)}
    </div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>{current.id} · {current.name}</h2>
    <p>{current.kind}，责任岗 {current.owner}，当前状态 {current.status}，所属期间 2026 年 11 月。</p>
    <dl className="rv-facts">{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}<div><dt>当前期间</dt><dd>2026 年 11 月</dd></div><div><dt>责任岗</dt><dd>{current.owner}</dd></div><div><dt>当前状态</dt><dd>{current.status}</dd></div></dl>
    <div className="rv-exception">
     <article className="warn"><strong>例外处理</strong>{current.exception}</article>
     <article><strong>下一步</strong>{current.next}</article>
    </div>
    <div className="rv-links">{current.links.map(([href,label])=><a key={href} href={href} onClick={()=>onOpen?.(href.slice(1))}>{label} →</a>)}</div>
    <p className="rv-note" style={{marginTop:10}}>本页只做查阅与跳转，不登记收付款、不核销、不提交付款单。</p>
   </section>
  </div>

  <section className="rv-card">
   <h2>本期的例外和结果怎么算</h2>
   <p>四类口径在办理前先看清，避免把余额、差额与后继处理混为一件事。</p>
   <div className="rv-exception">{exceptions.map(item=><article key={item.id} className={item.tone}><strong>{item.title}</strong>{item.body}</article>)}</div>
  </section>

  <section className="rv-card">
   <h2>办理环节</h2>
   <p>四个环节按顺序办理；上一环节未核清时不进入下一环节。</p>
   <div className="rv-steps">
    {stages.map((stage,index)=><a key={stage.id} className="rv-item" href={stage.href} onClick={()=>onOpen?.(stage.href.slice(1))}>
     <span className="rv-item-head"><strong>{'0'+(index+1)} · {stage.label}</strong><span aria-hidden="true">›</span></span>
     <span>{stage.detail}</span>
     <small>{stage.action} →</small>
    </a>)}
   </div>
  </section>
 </section>;
}
