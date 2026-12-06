// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import './reviewToolingWalkthrough.css';

const steps=[
 {id:'trial',name:'试模与资格',role:'模具管理员 / 质量岗位',status:'资格待核',detail:'查看试模过程、质量确认和适用资格。',next:'质量岗位核对试模资料，资格另行确认。',href:'#mold-trial-demo',action:'查看试模与资格'},
 {id:'handoff',name:'库房交接',role:'模具管理员 / 班组长',status:'交接待核',detail:'分别查看库房发出、车间接收及交接位置。',next:'交接双方核对模具编号、外观和记录。',href:'#mold-custody-demo',action:'查看模具交接'},
 {id:'life',name:'使用与维护',role:'班组长 / 模具管理员',status:'维护待核',detail:'查看模具使用情况、维护提醒和适用资格。',next:'核对使用记录与维护安排。',href:'#mold-life-demo',action:'查看使用与维护'},
 {id:'repair',name:'返修与复验',role:'模具管理员 / 质量岗位',status:'资格待确认',detail:'查看返修、复验和资格确认的分别记录。',next:'复验及资格需独立核对，维修完成不代表恢复资格。',href:'#mold-repair-demo',action:'查看返修与复验'},
];
export default function ReviewToolingWalkthrough(){const [selected,setSelected]=useState('trial');const current=steps.find(step=>step.id===selected);return <main className="toolrev-page"><header className="toolrev-head"><div><p>业务路线 / 模具</p><h1>模具从试模到维护</h1><span>按环节查看责任岗位、待办和相关页面。</span></div><a href="#review-walkthrough">返回浏览路线</a></header><p className="toolrev-note">各页面使用独立业务对照，进入后请重新选择模具和记录；切换不会办理交接、维护或复验。</p><div className="toolrev-grid"><section className="toolrev-card"><h2>查看环节</h2><div className="toolrev-options" role="group" aria-label="选择模具环节">{steps.map((step,index)=><button key={step.id} type="button" aria-pressed={selected===step.id} onClick={()=>setSelected(step.id)}><span>{index+1}</span><div><strong>{step.name}</strong><small>{step.role}</small></div></button>)}</div></section><section className="toolrev-card" aria-live="polite"><div className="toolrev-title"><h2>{current.name}</h2><span>{current.status}</span></div><p>{current.detail}</p><dl><div><dt>责任岗位</dt><dd>{current.role}</dd></div><div><dt>待办</dt><dd>{current.next}</dd></div></dl><a className="toolrev-action" href={current.href}>{current.action} →</a><small>相关页面资料独立，不自动带入本页状态。</small></section></div></main>}
