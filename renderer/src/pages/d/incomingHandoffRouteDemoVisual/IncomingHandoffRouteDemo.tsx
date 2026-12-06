// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './incomingHandoffRouteDemo.css';

const steps = [
 {id:'purchase',title:'采购到货跟进',role:'采购员',document:'采购单 CG-2026-018 · 铝棒 8,000 千克',status:'到货待核',description:'查看供应商发运及预计到货情况，核对采购资料。',next:'与供应商确认到货安排并通知仓储准备。',href:'#purchase-delivery-demo',action:'查看采购到货'},
 {id:'warehouse',title:'仓储收货',role:'仓管员',document:'收货单 SH-2026-016 · 铝棒 1,000 千克',status:'单据与数量待核',description:'核对到货单、物料标识和数量，查看待检隔离情况。',next:'核对收货资料后交质量岗位查看检验准备。',href:'#warehouse-receiving-demo',action:'查看仓储收货'},
 {id:'quality',title:'质量检验',role:'质量检验员',document:'检验批次 JY-2026-036 · 6063 铝棒',status:'检验资料待核',description:'查看适用标准、样品和测量情况；到货不代表检验合格。',next:'质量岗位核对样品与测量记录，再按实际流程处理。',href:'#inspection-samples-demo',action:'查看样品测量'},
];
export default function IncomingHandoffRouteDemo({onBack}) {
  const [selected,setSelected]=useWorkspaceState('incoming-handoff-stage',steps[0].id),[notes,setNotes]=useWorkspaceState('incoming-handoff-notes',{});
  const current=steps.find(item=>item.id===selected)||steps[0],index=steps.findIndex(item=>item.id===current.id);
  return <main className="incoming-handoff-route-demo"><header className="inroute-head"><div><p>协同工作 / 来料交接</p><h1>来料跨岗交接</h1><span>采购、仓储与质量分别查看来料待办，按环节看清当前办理岗位和下一步交接。</span></div><button type="button" onClick={()=>onBack?onBack():window.location.hash='#collaboration'}>返回跨岗协同</button></header>
    <p className="inroute-notice">本页展示业务资料，各环节单据互不关联；进入工作区后请重新选择资料。</p>
    <div className="inroute-layout"><section className="inroute-list" aria-label="选择责任岗位"><h2>责任岗位</h2>{steps.map((item,index)=><button className="inroute-step" type="button" key={item.id} aria-pressed={item.id===selected} onClick={()=>setSelected(item.id)}><span className="inroute-number">{index+1}</span><span><strong>{item.title}</strong><small>{item.role}</small></span><span className="inroute-arrow" aria-hidden="true">›</span></button>)}</section>
    <section className="inroute-detail"><div className="inroute-detail-head"><span>岗位待办</span><span className="inroute-status">{current.status}</span></div><h2>{current.title}</h2><p>{current.description}</p><dl><div><dt>对应单据</dt><dd>{current.document}</dd></div><div><dt>当前办理岗位</dt><dd>{current.role}</dd></div><div><dt>下一步交给谁</dt><dd>{current.next}</dd></div><div><dt>办完回到</dt><dd>返回来料跨岗交接，切换下一责任岗环节</dd></div></dl><section className="inroute-record"><label>待核说明<textarea rows="3" value={notes[current.id]||''} onChange={event=>{const value=event.target.value;setNotes(previous=>({...previous,[current.id]:value}));}} placeholder="填写本岗位需要核对的事项" /></label><p role="status">{notes[current.id]?.trim()||'尚未填写待核说明。'}</p><small>仅保留当前工作会话，不发送或改变交接状态。</small></section><div className="inroute-switch">{index>0&&<button type="button" onClick={()=>setSelected(steps[index-1].id)}>上一步 · {steps[index-1].role}</button>}{index<steps.length-1&&<button type="button" onClick={()=>setSelected(steps[index+1].id)}>下一步交给 · {steps[index+1].role}</button>}</div><a className="inroute-primary" href={current.href}>{current.action} <span aria-hidden="true">→</span></a><p className="inroute-foot">各环节分别办理，切换责任岗位查看对应待办。</p></section></div>
  </main>;
}
