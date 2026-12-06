// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import './reviewFinanceWalkthrough.css';

const steps = [
 {id:'settlement',title:'结算来源',role:'结算会计',status:'查看来源资料',description:'按批次查看结算数量、金额和来源状态。',href:'#settlement-source-demo',action:'查看结算来源'},
 {id:'invoice',title:'发票核对',role:'开票会计',status:'查看票据差异',description:'核对发票与结算单的金额和待核差异。',href:'#invoice-match-demo',action:'查看发票核对'},
 {id:'receipt',title:'收款核销',role:'出纳 / 结算会计',status:'查看到账与分配',description:'查看到账资料和收付款分配对照，分别核对。',href:'#payment-allocation-demo',action:'查看收付款分配'},
 {id:'expense',title:'费用报销',role:'报销员工 / 财务',status:'查看费用草稿',description:'查看费用用途、金额和报销草稿。',href:'#mobile-expense-draft-demo',action:'查看移动报销'},
];
export default function ReviewFinanceWalkthrough({onBack}) {
  const [selected,setSelected]=useState(steps[0].id);
  const current=steps.find(item=>item.id===selected);
  return <main className="review-finance-walkthrough"><header className="finrev-head"><div><p>业务路线 / 财务</p><h1>结算到费用报销</h1><span>从结算、发票、收款到费用报销，查看代表页面。</span></div><button type="button" onClick={()=>onBack?onBack():window.location.hash='#review-walkthrough'}>返回浏览路线</button></header>
    <p className="finrev-notice">各页面使用独立的业务对照，不自动带入单据；进入工作区后请重新选择资料。</p>
    <div className="finrev-layout"><section className="finrev-list" aria-label="财务评审环节"><h2>跟进环节</h2>{steps.map((item,index)=><button className="finrev-step" type="button" key={item.id} aria-pressed={item.id===selected} onClick={()=>setSelected(item.id)}><span className="finrev-number">{index+1}</span><span><strong>{item.title}</strong><small>{item.role}</small></span><span className="finrev-arrow" aria-hidden="true">›</span></button>)}</section>
    <section className="finrev-detail"><div className="finrev-detail-head"><span>当前查看</span><span className="finrev-status">{current.status}</span></div><h2>{current.title}</h2><p>{current.description}</p><dl><div><dt>跟进岗位</dt><dd>{current.role}</dd></div><div><dt>进入后</dt><dd>在对应页面重新选择单据或对照资料</dd></div></dl><a className="finrev-primary" href={current.href}>{current.action} <span aria-hidden="true">→</span></a><p className="finrev-foot">各环节为独立对照，不代表单据或收付款已自动接上。</p></section></div>
  </main>;
}
