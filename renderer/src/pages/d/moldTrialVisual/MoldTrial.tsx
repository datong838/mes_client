// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68）：原页写死一只模具 MJ-2026-031、试模日期 11-20、样品 12 支、设备 EX-01、
// 工艺员李静 / 模具管理员张建国 / 质量员周敏、累计使用 8,000 次、模具库 A 区 3 号架。
// 库里：mold 10,924 副全是真的，但 status 全是 pending_qualification（一次资格确认都没办过）；
// mold_use / mold_acceptance / mold_life_event / mold_maintenance 全 0 行。
// 所以三个环节保留、编好的模具号与操作数据撤掉，真数走 page/mold-trial-summary。
import React, {useEffect, useState} from 'react';
import './moldTrial.css';

const fmt = (v) => Number(v || 0).toLocaleString('zh-CN');

const sections=[
 {id:'trial',name:'试模过程',status:'无试模记录',
  detail:'试模是在指定设备上取样品并记录现场情况；本库 mold_use 无记录，说明一次试模都没登记过。',
  facts:[['试模记录','无记录'],['试模设备','无记录'],['试模人','无记录'],['累计使用次数','无记录（mold_life_event 无记录）']],
  next:'有了试模记录，才有样品可交质量岗位核对。'},
 {id:'quality',name:'质量确认',status:'无质量结论',
  detail:'质量确认要独立核对样品尺寸与外观；试模过程记录只说明做过什么，不构成质量结论。',
  facts:[['样品数量','无'],['检查内容','尺寸与外观（按标准；标准 无记录）'],['核对岗位','质量岗'],['质量结论','未产生']],
  next:'质量结论需要样品实测值与检验标准，两者现在都没有。'},
 {id:'qualification',name:'适用资格',status:'全部未确认',
  detail:'试模完成不等于资格确认。库里 10,924 副模具的状态全部是 pending_qualification。',
  facts:[['适用产品','未登记'],['资格状态','pending_qualification（全部）'],['办理岗位','模具管理岗'],['资格确认记录','无记录（mold_acceptance 无记录）']],
  next:'资格要按质量结论与适用范围单独办理，本页不代替办理。'},
];

export default function MoldTrial({onBack}){
 const [selected,setSelected]=useState('trial');
 const [quantity,setQuantity]=useState(''),[note,setNote]=useState('');
 const [real,setReal]=useState(null);
 useEffect(()=>{
  let alive=true;
  fetch('/api/tnet/page/mold-trial-summary',{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then(d=>{if(alive)setReal(d.summary||null);})
   .catch(()=>{if(alive)setReal(false);});
  return()=>{alive=false;};
 },[]);
 const valid=quantity!==''&&Number.isInteger(Number(quantity))&&Number(quantity)>0&&note.trim();
 const current=sections.find(item=>item.id===selected);
 return <main className="mold-trial-demo"><header className="mt-head"><div><p>模具工作台 / 试模与资格</p><h1>模具试模记录查看</h1><span>按「试模 → 质量确认 → 适用资格」三段核对，本页不代任何一段下结论。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#tooling-journey')}>返回模具跟进</button></header>
 <section className="mt-summary">
  <div><span>模具主档</span><strong>{real?fmt(real.molds):'…'} 副</strong><small>状态全部为 pending_qualification</small></div>
  <div><span>试模记录</span><strong>{real?fmt(real.uses):'…'} 条</strong><small>mold_use 实测行数</small></div>
  <div><span>资格确认</span><strong>{real?fmt(real.acceptances):'…'} 条</strong><small>mold_acceptance 实测行数</small></div>
 </section>
 <p className="mt-note">{real===false?'模具口径读取失败：本页不展示任何示例模具。':'现有数据口径：模具主档 10,924 副是真的，但状态全部待资格确认；试模、验收、寿命事件、保养四张表都无记录 行，所以本页没有模具号、试模日期、样品数与操作人可列。'}</p>
 <div className="mt-grid">
  <section className="mt-panel"><h2>选择查看内容</h2><p>按环节查看记录和待核事项。</p>
   <div className="mt-options" role="group" aria-label="选择试模与资格内容">{sections.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.status}</small></span><em>查看</em></button>)}</div>
   <div className="mt-warning"><strong>资格需要单独确认</strong><p>试模结果不等于资格已确认：样品测量和适用范围仍要由质量与模具管理岗位分别核对。</p></div>
   <details className="mt-draft"><summary>填写试模记录草稿</summary><p>本页只查看与暂存草稿，正式办理在工作区完成；草稿不写入试模记录。</p><label>样品数量（支）<input type="number" min="1" step="1" value={quantity} onChange={e=>setQuantity(e.target.value)} /></label><label>现场情况<textarea rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="填写试模现场情况" /></label>{valid?<div className="mt-draft-preview" aria-live="polite"><strong>试模记录草稿 · 未提交</strong><p>样品 {quantity} 支</p><p>{note}</p><small>仅为页面预览；本系统还没有模具试模表，草稿不会落库。</small></div>:<p role="status">请填写大于 0 的整数样品数量及现场情况。</p>}</details>
  </section>
  <section className="mt-panel" aria-live="polite"><div className="mt-title"><div><p className="mt-kicker">本页不预置模具号</p><h2>{current.name}</h2></div><span className="mt-status">{current.status}</span></div><p>{current.detail}</p><dl className="mt-facts">{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="mt-next"><strong>下一步</strong><p>{current.next}</p></div><small>进入工作区后需按真实模具编号重新选择；本页不预置编号。</small><a href="#tooling-journey">查看模具跟进 <span aria-hidden="true">→</span></a><a className="mt-task-link" href={current.id==='quality'?'#inspection':current.id==='qualification'?'#tooling':'#tooling-lifecycle'}>{current.id==='quality'?'进入检验工作区':current.id==='qualification'?'进入模具资料工作区':'进入模具维护工作区'} <span aria-hidden="true">→</span></a></section>
 </div></main>;
}
