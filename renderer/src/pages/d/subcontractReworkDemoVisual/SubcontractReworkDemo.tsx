// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './subcontractReworkDemo.css';

const stages=[
 {id:'quality',name:'质量核对',status:'待核对',role:'质量岗位',detail:'回收样品发现表面处理不均，需核对本批问题和数量。',next:'质量岗位核对检验记录并提出处理意见。'},
 {id:'rework',name:'返工安排',status:'待安排',role:'委外协调',detail:'第一批中的 10 支待与明远加工确认返工方式和时间。',next:'委外协调人员与加工方核对返工安排并记录交回时间。'},
 {id:'return',name:'返工后复验',status:'等待返工',role:'质量岗位',detail:'返工完成后需重新查看本批结果，当前尚无复验结论。',next:'加工方交回后，质量岗位查看复验资料。'},
];
export default function SubcontractReworkDemo({onBack}){
 const [selected,setSelected]=useState('quality');const [date,setDate]=useState('');const [note,setNote]=useState('');const [preview,setPreview]=useState(false);const current=stages.find(item=>item.id===selected);
 return <main className="subcontract-rework-demo"><header className="sw-head"><div><p>采购与委外 / 回收返工</p><h1>委外回收返工跟进</h1><span>查看质量核对、返工安排和返工后复验。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#subcontract-journey')}>返回委外跟进</button></header>
 <section className="sw-summary"><div><span>委外加工单</span><strong>WW-2026-019</strong><small>明远加工 · 协议 XY-2026-018</small></div><div><span>回收批次</span><strong>第一批 · 60 支</strong><small>6063 型材</small></div><div><span>待核分量</span><strong>10 支</strong><small>返工安排待确认</small></div></section><p className="sw-note">以下为本页业务资料；质量待核不等于判废，查看不会提交返工、改变库存或作出质量判定。</p>
 <div className="sw-grid"><section className="sw-panel"><h2>选择跟进环节</h2><p>分别查看当前情况和责任岗位。</p><div className="sw-options" role="group" aria-label="选择返工跟进环节">{stages.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.role}</small></span><em>{item.status}</em></button>)}</div></section>
 <section className="sw-panel" aria-live="polite"><div className="sw-title"><div><p className="sw-kicker">加工单 WW-2026-019 · 10 支待核</p><h2>{current.name}</h2></div><span className="sw-status">{current.status}</span></div><p>{current.detail}</p><dl className="sw-facts"><div><dt>责任岗位</dt><dd>{current.role}</dd></div><div><dt>当前状态</dt><dd>{current.status}</dd></div><div><dt>本批待核数量</dt><dd>10 支 / 60 支</dd></div></dl>{selected==='rework'&&<details className="sw-draft"><summary>填写返工安排草稿</summary><div><label>预计返工完成日期<input type="date" value={date} onChange={e=>{setDate(e.target.value);setPreview(false);}}/></label><label>安排说明<textarea rows="3" value={note} onChange={e=>{setNote(e.target.value);setPreview(false);}} placeholder="例如：与加工方核对表面处理方式"/></label><button type="button" disabled={!date&&!note.trim()} onClick={()=>setPreview(true)}>预览返工安排</button>{preview&&<p role="status">预计完成：{date||'待填写'}；安排说明：{note.trim()||'未填写'}。用于预览，尚未确认返工。</p>}</div></details>}<div className="sw-next"><strong>下一步</strong><p>{current.next}</p></div><small>进入委外或质量工作区后请重新选择单据和批次。</small><a href="#subcontract-journey">查看委外跟进 <span aria-hidden="true">→</span></a></section></div></main>;
}
