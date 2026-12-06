// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import './reviewPurchaseSubcontract.css';

const steps = [
  { id:'request', title:'采购申请', role:'需求岗位 / 采购员', status:'查看采购需求', description:'查看申请物料、数量及采购需求。', href:'#purchase-request-demo', action:'查看采购申请' },
  { id:'quote', title:'供应商报价', role:'采购员', status:'查看报价比较', description:'查看供应商报价与交期的对照比较。', href:'#purchase-quote-compare-demo', action:'查看供应商报价' },
  { id:'agreement', title:'委外加工协议', role:'采购员 / 委外跟单', status:'查看协议资料', description:'查看委外加工协议及相关资料。', href:'#subcontract-agreement-demo', action:'查看委外协议' },
  { id:'purchase', title:'采购安排与到货', role:'采购员', status:'查看采购安排', description:'核对采购安排与供应商到货进度。', href:'#purchase-journey', action:'查看采购跟进' },
  { id:'direct', title:'供应商直交加工方', role:'采购员 / 委外跟单', status:'查看交接信息', description:'查看供应商与加工方之间的材料交接及待核事项。', href:'#subcontract-direct-demo', action:'查看直交对照' },
  { id:'return', title:'委外加工与分次回收', role:'委外跟单 / 仓管员', status:'查看回收进度', description:'查看发出、首批回收和后续待回数量。', href:'#subcontract-return-demo', action:'查看回收对照' },
  { id:'cost', title:'加工费用交接', role:'委外跟单 / 财务', status:'查看费用资料', description:'核对加工费用资料和后续财务跟进事项。', href:'#subcontract-cost-handoff-demo', action:'查看费用交接' },
];
export default function ReviewPurchaseSubcontract({onBack}) {
  const [selected,setSelected]=useState(steps[0].id);
  const current=steps.find(item=>item.id===selected);
  return <main className="review-purchase-subcontract"><header className="rps-head"><div><p>业务路线 / 采购与委外</p><h1>采购到委外跟进</h1><span>从采购安排到加工回收，逐步查看相关工作页面。</span></div><button type="button" onClick={()=>onBack?onBack():window.location.hash='#review-walkthrough'}>返回浏览路线</button></header>
    <p className="rps-notice">各页面使用独立的业务对照，不自动带入单据；进入工作区后请重新选择资料。</p>
    <div className="rps-layout"><section className="rps-list" aria-label="采购与委外环节"><h2>跟进环节</h2>{steps.map((item,index)=><button className="rps-step" type="button" key={item.id} aria-pressed={item.id===selected} onClick={()=>setSelected(item.id)}><span className="rps-number">{index+1}</span><span><strong>{item.title}</strong><small>{item.role}</small></span><span className="rps-arrow" aria-hidden="true">›</span></button>)}</section>
    <section className="rps-detail"><div className="rps-detail-head"><span>当前查看</span><span className="rps-status">{current.status}</span></div><h2>{current.title}</h2><p>{current.description}</p><dl><div><dt>跟进岗位</dt><dd>{current.role}</dd></div><div><dt>进入后</dt><dd>在对应页面重新选择单据或对照资料</dd></div></dl><a className="rps-primary" href={current.href}>{current.action} <span aria-hidden="true">→</span></a><p className="rps-foot">页面资料相互独立，切换不会登记收货、交接或费用。</p></section></div>
  </main>;
}
