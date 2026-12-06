// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './expenseReviewDemo.css';

const examples = [
  {id:'employee',label:'员工报销',number:'BX-2026-018',dept:'销售部 · 客户拜访',title:'客户拜访交通费',amount:'¥680.00',purpose:'拜访客户华辰制造的市内交通费，11-10 发生。',basis:'行程说明 1 份、出租车票据 4 张，合计 ¥680.00',review:'待财务复核',reviewDetail:'部门负责人已核对用途，待财务复核金额与票据。',payment:'未付款',paymentDetail:'尚无付款记录；复核通过后由出纳另行付款。'},
  {id:'mold',label:'模具维护费用',number:'FY-2026-031',dept:'生产部 · 模具维护',title:'模具清洁与检查费用',amount:'¥1,200.00',purpose:'模具 MJ-2026-031 的清洁与检查费用，供应商结算。',basis:'维护记录 1 份、供应商费用单 1 张，合计 ¥1,200.00',review:'待财务复核',reviewDetail:'部门负责人已核对维护记录，待财务复核费用与发票。',payment:'未付款',paymentDetail:'复核完成不等于已付款，付款需另行安排。'},
];

export default function ExpenseReviewDemo() {
  const [selected,setSelected] = useState('employee');
  const [view,setView] = useState('document');
  const current = examples.find(item=>item.id===selected);
  return <main className="erd-page">
    <header className="erd-header"><div><p>财务工作 / 费用与报销</p><h1>费用与报销核对</h1><span>选择费用单，核对用途、金额、凭证及审核付款状态。</span></div><a href="#settlement-journey">返回结算跟进</a></header>
    <div className="erd-notice">以下为本页业务资料，不开票、不审核、不付款；核对完成不等于已付款。</div>
    <div className="erd-layout"><section className="erd-card"><h2>选择费用单</h2><p>员工报销与内部维护费用分别核对。</p><div className="erd-options" aria-label="费用单">{examples.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.number} · {item.amount}</small></button>)}</div></section>
      <section className="erd-card erd-detail" aria-live="polite"><div className="erd-detail-head"><div><p className="erd-kicker">{current.label} / {current.number}</p><h2>{current.title}</h2></div><span>费用单</span></div><div className="erd-amount"><span>费用金额</span><strong>{current.amount}</strong><small>人民币 · 含税金额</small></div><nav className="erd-view-tabs" aria-label="费用查看视角">{[['document','费用单据'],['evidence','凭证依据'],['status','审核与付款']].map(([id,label])=><button key={id} type="button" aria-pressed={view===id} onClick={()=>setView(id)}>{label}</button>)}</nav><div aria-live="polite">{view==='document'?<dl className="erd-facts"><div><dt>单据编号</dt><dd>{current.number}</dd></div><div><dt>费用归属部门</dt><dd>{current.dept}</dd></div><div><dt>费用用途</dt><dd>{current.purpose}</dd></div></dl>:view==='evidence'?<div className="erd-view-detail"><strong>凭证依据</strong><p>{current.basis}</p><small>仅展示凭证名称与张数，本页不打开、不上传原件。</small></div>:<div className="erd-progress"><section><span>审核状态</span><strong>{current.review}</strong><p>{current.reviewDetail}</p></section><section><span>付款状态</span><strong>{current.payment}</strong><p>{current.paymentDetail}</p></section></div>}</div><div className="erd-note"><strong>归属部门与付款分别核对</strong><p>费用归属部门用于成本归属，归属填写不等于已分摊入账；审核完成也不等于已经付款，付款由出纳另行办理。</p></div><a className="erd-link" href={selected==='employee'?'#mobile-expense-draft-demo':'#mold-life-demo'}>{selected==='employee'?'查看移动报销草稿':'查看模具维护费用'} →</a><a className="erd-link" href="#payments">查看收付款工作区 →</a><small className="erd-hint">进入工作区后请重新选择单据，页面不会自动带入。</small></section></div>
  </main>;
}
