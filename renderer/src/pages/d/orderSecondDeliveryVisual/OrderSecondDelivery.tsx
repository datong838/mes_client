// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../orderJourneyVisual/orderJourney.css';
import './orderSecondDelivery.css';

const checks = [
  {id:'date',title:'客户交期',owner:'销售跟单',state:'待客户确认',detail:'原定 11 月 28 日，拟改为 12 月 5 日。',href:'#order-delivery-change-draft-demo'},
  {id:'inventory',title:'库存与拣配',owner:'仓储发货',state:'待核对',detail:'核对第二批 8 吨的可用库存与拣配安排。',href:'#shipping-pick-demo'},
  {id:'quality',title:'检验与放行资料',owner:'质量负责人',state:'待核对',detail:'按实际出库批次核对检验记录及放行状态。',href:'#quality-journey'},
];

export default function OrderSecondDelivery(){
  const [checked,setChecked]=useWorkspaceState('second-delivery-reviewed',{});
  const count=checks.filter(item=>checked[item.id]).length;
  return <main className="qj-page">
    <header className="qj-page-head">
      <div><p>销售订单 / 发货准备</p><h1>第二批交付准备</h1><span className="qj-badge" data-tone="warning">待安排发货</span></div>
      <a className="qj-btn" href="#order-journey">返回订单跟进</a>
    </header>
    <dl className="qj-fieldgrid qj-docmeta">
      <div><dt>订单与批次</dt><dd>XS-2026-018-B2</dd></div>
      <div><dt>客户</dt><dd>华辰制造</dd></div>
      <div><dt>计划发货</dt><dd>铝型材 A-01 · 8 吨</dd></div>
      <div><dt>发货状态</dt><dd>待安排</dd></div>
    </dl>
    <section className="qj-panel" aria-label="第二批发货准备事项">
      <div className="qj-titlebar"><h2>发货前核对</h2><span role="status">已查看 {count} / {checks.length} 项</span></div>
      <p>勾选表示本次已查看资料。各项办理状态由责任岗位确认。</p>
      <ul className="osd-readiness">{checks.map(item=><li key={item.id}>
        <div><strong>{item.title}</strong><p>{item.owner} · {item.state}</p><p>{item.detail}</p></div>
        <div><label><input type="checkbox" checked={Boolean(checked[item.id])} onChange={event=>{
          const value=event.target.checked;
          setChecked(previous=>({...previous,[item.id]:value}));
        }}/> 已查看{item.title}</label><a className="qj-btn" href={item.href}>查看{item.title}案例</a></div>
      </li>)}</ul>
      <a className="qj-btn" href="#order-handoff-demo">返回分批交接</a>
    </section>
  </main>;
}
