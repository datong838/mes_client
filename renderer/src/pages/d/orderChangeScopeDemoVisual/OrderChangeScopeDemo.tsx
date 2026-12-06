// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './orderChangeScopeDemo.css';

const options = [
  {id:'original',label:'原安排',date:'2026 年 11 月 28 日',status:'原交期 · 已排产',detail:'第二批 8 吨按原计划于 11 月 28 日交付，当前仍待安排发货。'},
  {id:'draft',label:'拟调整',date:'2026 年 12 月 5 日',status:'变更草稿 · 未提交',detail:'拟将第二批 8 吨交期调整至 12 月 5 日，需先与相关岗位和客户核对。'},
];

export default function OrderChangeScopeDemo() {
  const [selected,setSelected] = useState('draft');
  const [draftDate,setDraftDate] = useState('2026-12-05');
  const [draftReason,setDraftReason] = useState('');
  const current = options.find(item=>item.id===selected);
  return <main className="ocs-page">
    <header className="ocs-header"><div><p>销售订单 / 交期变更</p><h1>查看第二批交期变更</h1><span>对照 XS-2026-018 第二批 8 吨交期 11 月 28 日与拟调整 12 月 5 日，核对涉及岗位与客户确认待办。</span></div><a href="#sales-review-overview">返回销售协同</a></header>
    <div className="ocs-notice">以下为本页业务资料，不提交真实业务。</div>
    <section className="ocs-summary"><div><span>销售订单</span><strong>XS-2026-018</strong><small>订单总量 20 吨 · 铝型材 A-01</small></div><div><span>第一批</span><strong>12 吨已发</strong><small>已发历史保持原样</small></div><div><span>第二批</span><strong>8 吨待安排</strong><small>交期变更草稿待核对</small></div></section>
    <div className="ocs-layout"><section className="ocs-card"><h2>选择查看内容</h2><p>分别查看原安排和拟调整交期。</p><div className="ocs-options" aria-label="交期安排">{options.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.id==='draft'?(draftDate || '待填写'):item.date}</small></button>)}</div><div className="ocs-history"><strong>第一批已发历史</strong><p>12 吨已发；本次仅查看第二批交期。</p></div></section>
      <section className="ocs-card ocs-detail" aria-live="polite"><div className="ocs-detail-head"><div><p className="ocs-kicker">订单 XS-2026-018 / 第二批</p><h2>{current.label}</h2></div><span>{current.status}</span></div>{selected==='draft'&&<div className="ocs-draft-fields"><label>拟调整日期 <input type="date" value={draftDate} onChange={event=>setDraftDate(event.target.value)}/></label><label>调整原因<textarea rows="3" value={draftReason} onChange={event=>setDraftReason(event.target.value)} placeholder="填写需要与客户核对的原因"/></label></div>}<div className="ocs-date"><span>第二批交期</span><strong>{selected==='draft'?(draftDate || '待填写'):current.date}</strong><small>数量 8 吨 · 待安排发货</small></div><p className="ocs-description">{selected==='draft'?'拟调整第二批交期，需先与相关岗位和客户核对。':current.detail}</p><div className="ocs-history"><strong>交期对照</strong><p>原安排：2026 年 11 月 28 日</p><p>拟调整：{draftDate || '待填写'} · 草稿未提交</p><p>调整原因：{draftReason.trim() || '待填写'}</p></div><h3>涉及岗位与待办</h3><ul><li><strong>销售跟单：</strong>与客户核对调整原因和交期。</li><li><strong>计划与现场：</strong>核对生产与排程影响。 <a href="#planning">查看计划工作区</a></li><li><strong>仓储发货：</strong>核对发货准备和运输安排。 <a href="#shipping">查看发货工作区</a></li></ul><div className="ocs-confirm"><strong>客户确认待办</strong><p>拟调整交期尚待客户查看与确认；草稿不代表变更已生效。</p></div><a className="ocs-link" href="#order-lifecycle">查看订单变更工作区 →</a><small className="ocs-hint">相关工作区需重新选择订单及单据，不自动带入。</small></section></div>
  </main>;
}
