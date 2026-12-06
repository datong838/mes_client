// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './taskPreparationDemo.css';

const items=[
 {id:'documents',name:'生产资料',status:'待核对',detail:'对照生产单的图纸和工艺资料已列出，适用版本需核对。',owner:'产品工程师',next:'工程岗位确认本次适用资料后交班组查看。',checks:['核对 6063 型材图纸与规格版本。','核对挤压工序的工艺资料是否适用。'],href:'#engineering-bundle',action:'查看工艺与用料'},
 {id:'equipment',name:'设备准备',status:'待现场确认',detail:'对照计划使用挤压机 EX-01，实际设备状态需现场确认。',owner:'设备岗位 / 班组长',next:'设备岗位与班组核对设备和模具准备情况。',checks:['现场核对挤压机 EX-01 的实际状态。','核对本次模具与设备准备情况。'],href:'#equipment',action:'查看设备工作区'},
 {id:'people',name:'人员安排',status:'待确认',detail:'班组人员安排已列入对照，实际到岗情况尚待确认。',owner:'班组长',next:'班组长核对当班人员及任务安排。',checks:['核对当班人员是否到岗。','核对班组任务分工与交接。'],href:'#shop-floor',action:'查看现场任务'},
];
export default function TaskPreparationDemo({onBack}){
 const [selected,setSelected]=useState('documents');const current=items.find(item=>item.id===selected);
 const [notes,setNotes]=useState({});const [shown,setShown]=useState({});
 return <main className="task-preparation-demo"><header className="tp-head"><div><p>生产工作台 / 办理前准备</p><h1>生产任务准备情况</h1><span>查看资料、设备和人员的准备状态。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#workbench')}>返回我的工作</button></header>
 <section className="tp-summary"><div><span>生产单</span><strong>SC-2026-026</strong><small>业务对照</small></div><div><span>产品与数量</span><strong>6063 型材 · 100 支</strong><small>挤压工序</small></div><div><span>准备状态</span><strong>待核对</strong><small>三项分别查看</small></div></section><p className="tp-note">以下为独立业务核对；查看和切换不会修改真实任务或开始生产。</p>
 <div className="tp-grid"><section className="tp-panel"><h2>准备项目</h2><p>选择项目查看责任岗位和下一步。</p><div className="tp-options" role="group" aria-label="选择准备项目">{items.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.owner}</small></span><em>{item.status}</em></button>)}</div></section>
 <section className="tp-panel" aria-live="polite"><div className="tp-title"><div><p className="tp-kicker">生产单 SC-2026-026</p><h2>{current.name}</h2></div><span className="tp-status">{current.status}</span></div><p>{current.detail}</p><dl className="tp-facts"><div><dt>责任岗位</dt><dd>{current.owner}</dd></div><div><dt>当前状态</dt><dd>{current.status}</dd></div></dl><details className="tp-check" key={current.id}><summary>展开{current.name}核对内容</summary><ul>{current.checks.map(check=><li key={check}>{check}</li>)}</ul></details><section className="tp-feedback"><h3>待核反馈</h3><label>{current.name}核对说明<textarea rows="3" value={notes[current.id]||''} onChange={event=>{const value=event.target.value;setNotes(previous=>({...previous,[current.id]:value}));setShown(previous=>({...previous,[current.id]:false}));}} placeholder="填写需跟进的事项"/></label><button type="button" onClick={()=>setShown(previous=>({...previous,[current.id]:true}))}>查看反馈草稿</button>{shown[current.id]&&<div className="tp-feedback-preview" role="status"><strong>反馈草稿 · 未提交</strong><p>{notes[current.id]?.trim()||'尚未填写核对说明'}</p></div>}<small>反馈仅保留在本页，不改变准备状态或发送任务。</small></section><div className="tp-next"><strong>下一步</strong><p>{current.next}</p></div><small>进入工作区后请重新选择生产单和资料；各页面对照独立。</small><a href={current.href}>{current.action} <span aria-hidden="true">→</span></a></section></div></main>;
}
