// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import './purchaseDelayHandoff.css';

const steps = [
  { id:'sales', title:'销售跟进交期', role:'销售跟单', status:'待核对客户交期', description:'客户订单所需材料到货时间待确认；先核对交付影响，再与采购沟通最新预计到货。', next:'采购确认新到货时间后，销售再核对客户交付安排。', href:'#order-journey', action:'查看订单跟进' },
  { id:'purchase', title:'采购核对到货', role:'采购员', status:'待确认供应商回复', description:'联系供应商核对延迟原因和预计到货时间，将确认情况交给销售及仓储。', next:'取得供应商回复后，同步销售及仓储。', href:'#purchase-journey', action:'查看采购跟进' },
  { id:'revision', title:'采购单修订', role:'采购员', status:'修订待确认 · 原单有效', description:'供应商改期后，按新到货日期起草采购单修订（v2）；修订未确认前原单继续执行，不作废、不删除。', next:'修订确认后同步销售与仓储；原单一并保留，按修订版跟进到货。', href:'#purchase-order', action:'查看采购单工作区' },
  { id:'warehouse', title:'仓储准备接收', role:'仓管员', status:'等待到货通知', description:'根据采购确认的时间准备收货；实际到货后再进入收货工作区核对单据与数量。', next:'确认到货后，在收货工作区重新选择收货单。', href:'#warehouse-journey', action:'查看仓储跟进' },
];
const handoffs = {
  sales: {from:'客户要求交期待核对', items:['确认客户期望交付日期','查看材料到货变化是否影响交付'], to:'向采购了解供应商预计到货时间'},
  purchase: {from:'销售提出交付影响待核', items:['核对供应商延期原因和预计到货日期','向仓储说明待接收批次和数量'], to:'将供应商回复分别交销售和仓储核对'},
  revision: {from:'供应商回复改期 · 原单仍有效', items:['按新到货日期起草采购单修订版本','核对改期后的数量、价格适用日期与到货安排'], to:'修订确认后同步销售、仓储；原单记录保留，不作废'},
  warehouse: {from:'采购提供预计到货信息', items:['核对铝棒待到数量与收货准备','实际到货后核对单据和数量'], to:'到货后进入收货工作区核对'},
};
export default function PurchaseDelayHandoff({onBack}) {
  const [selected,setSelected]=useState(steps[0].id);
  const current=steps.find(item=>item.id===selected);
  const index=steps.findIndex(item=>item.id===selected);
  const handoff=handoffs[selected];
  return <main className="purchase-delay-handoff"><header className="pdh-head"><div><p>协同工作 / 到货跟进</p><h1>采购到货延迟交接</h1><span>销售、采购与仓储分别查看待办和后续安排。</span></div><button type="button" onClick={()=>onBack?onBack():window.location.hash='#collaboration'}>返回跨岗协同</button></header>
    <p className="pdh-notice">本页为到货跟进资料，非线上单据；进入相关工作区后，请重新选择单据并核对资料。</p>
    <div className="pdh-layout"><section className="pdh-list" aria-label="选择责任岗位"><h2>责任岗位</h2>{steps.map((item,index)=><button className="pdh-step" type="button" key={item.id} aria-pressed={item.id===selected} onClick={()=>setSelected(item.id)}><span className="pdh-number">{index+1}</span><span><strong>{item.title}</strong><small>{item.role}</small></span><span className="pdh-arrow" aria-hidden="true">›</span></button>)}</section>
    <section className="pdh-detail"><div className="pdh-detail-head"><span>岗位待办</span><span className="pdh-status">{current.status}</span></div><h2>{current.title}</h2><p>{current.description}</p><div className="pdh-material"><strong>铝棒到货跟进</strong><span>采购单 CG-2026-026 · 供应商 华源材料</span><span>采购总量 500 千克 · 已到 300 千克 · 待到 200 千克</span><div className="pdh-arrival-track" role="img" aria-label="采购 500 千克，已到 300 千克，待到 200 千克"><i /></div><small>预计到货日期待采购核对；各工作区资料需分别选择。</small></div><dl><div><dt>责任岗位</dt><dd>{current.role}</dd></div><div><dt>收到的信息</dt><dd>{handoff.from}</dd></div><div><dt>下一步</dt><dd>{current.next}</dd></div><div><dt>交接内容</dt><dd>{handoff.to}</dd></div></dl><details className="pdh-checks"><summary>查看{current.role}待办</summary><ul>{handoff.items.map(item=><li key={item}>{item}</li>)}</ul></details><a className="pdh-primary" href={current.href}>{current.action} <span aria-hidden="true">→</span></a><nav className="pdh-neighbours" aria-label="切换交接环节">{index>0 && <button type="button" onClick={()=>setSelected(steps[index-1].id)}>← 上一环节：{steps[index-1].role}</button>}{index<steps.length-1 && <button type="button" onClick={()=>setSelected(steps[index+1].id)}>下一环节：{steps[index+1].role} →</button>}</nav><p className="pdh-foot">切换环节不会发送消息或登记收货。</p></section></div>
  </main>;
}
