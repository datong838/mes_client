// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './subcontractDifferenceDemo.css';

const batches=[
  {id:'b1',label:'第一批 · 11 月 8 日',sent:'1,000 千克',expected:'1,000 千克',actual:'950 千克',gap:'50 千克',status:'差异待核',detail:'第一批发出 1,000 千克、回收 950 千克；差额 50 千克原因尚待核对。'},
  {id:'b2',label:'第二批 · 11 月 21 日',sent:'400 千克',expected:'400 千克',actual:'368 千克',gap:'32 千克',status:'到货数量不符',detail:'第二批约定回收 400 千克、实收 368 千克，差 32 千克；到货数量不符先登记待核，不直接按实收数量结算。'},
];
export default function SubcontractDifferenceDemo() {
  const [view,setView] = useState('quantity');
  const [batch,setBatch] = useState('b1');
  const [note,setNote] = useState('');
  const [preview,setPreview] = useState('');
  const current = batches.find(item=>item.id===batch);
  return <main className="sdd-page">
    <header className="sdd-header"><div><p>采购与供应 / 委外回收</p><h1>委外回收数量差异</h1><span>分别核对发出、回收数量与责任待核事项。</span></div><a href="#subcontract-journey">返回委外跟进</a></header>
    <div className="sdd-notice">数量差异不等于损耗定论，查看不会提交结算，也不预先认定原因或责任。</div>
    <section className="sdd-summary"><div><span>委外加工单</span><strong>WW-2026-020</strong><small>明远加工 · 6063 铝材</small></div><div><span>本次发出数量</span><strong>{current.sent}</strong><small>{current.label}</small></div><div><span>本次回收数量</span><strong>{current.actual}</strong><small>约定回收 {current.expected}</small></div><div><span>数量差额</span><strong>{current.gap}</strong><small>原因与责任待核</small></div></section>
    <div className="sdd-options" role="group" aria-label="选择回收批次">{batches.map(item=><button key={item.id} type="button" aria-pressed={batch===item.id} onClick={()=>{setBatch(item.id);setPreview('');}}>{item.label}</button>)}</div>
    <div className="sdd-layout"><section className="sdd-card"><h2>选择查看视角</h2><p>数量差异和责任核对分别查看。</p><div className="sdd-options" aria-label="差异核对视角"><button type="button" aria-pressed={view==='quantity'} onClick={()=>setView('quantity')}><span>数量对照</span><small>发出、回收与差额</small></button><button type="button" aria-pressed={view==='responsibility'} onClick={()=>setView('responsibility')}><span>责任待核</span><small>查看核对事项与岗位</small></button></div></section>
      <section className="sdd-card sdd-detail" aria-live="polite"><div className="sdd-detail-head"><div><p className="sdd-kicker">委外单 WW-2026-020 / {view==='quantity'?'数量对照':'责任待核'}</p><h2>{view==='quantity'?'回收数量对照':'责任核对事项'}</h2></div><span>{current.status}</span></div>{view==='quantity' ? <><dl className="sdd-values"><div><dt>发出数量 · {current.label}</dt><dd>{current.sent}</dd></div><div><dt>约定回收</dt><dd>{current.expected}</dd></div><div><dt>实际回收</dt><dd>{current.actual}</dd></div><div><dt>数量差额</dt><dd>{current.gap}</dd></div></dl><div className="sdd-note"><strong>差额仅为数量对照</strong><p>{current.detail}差额不能直接认定为损耗或短交责任；结算前需由双方确认。</p></div></> : <><div className="sdd-description"><strong>原因与责任尚未确认</strong><p>请核对发出、回收记录和加工方反馈，再由相关岗位共同确认。</p></div><dl className="sdd-facts"><div><dt>加工协议 / 批次</dt><dd>XY-2026-020 · {current.label}</dd></div><div><dt>核对岗位</dt><dd>委外协调 / 仓储 / 加工方</dd></div><div><dt>当前状态</dt><dd>{current.status} · 责任待核</dd></div><div><dt>结算状态</dt><dd>未提交 · 不按实收先结算</dd></div></dl><details className="sdd-draft"><summary>填写待核说明</summary><label>需要核对的情况<textarea rows="3" value={note} onChange={event=>{setNote(event.target.value);setPreview('');}} placeholder="例如：请核对回收称重记录"/></label><button type="button" disabled={!note.trim()} onClick={()=>setPreview(note.trim())}>预览待核说明</button>{preview&&<p role="status">待核说明：{preview}。用于预览，未确认原因或责任。</p>}</details></>}<a className="sdd-link" href="#subcontracting">查看委外工作区 →</a><small className="sdd-hint">进入工作区后请重新选择单据，页面不会自动带入。</small></section></div>
  </main>;
}
