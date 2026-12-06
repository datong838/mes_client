// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../orderJourneyVisual/orderJourney.css';
const steps=[
 {id:'difference',number:'01',name:'发现差异',owner:'现场班组',state:'待核对',title:'查看报工数量差异',detail:'对照现场记录与报工数量，确认需要核对的内容。',facts:[['生产单','SC-2026-026'],['差异','现场记录 58 支 / 报工记录 60 支']],href:'#reporting',action:'查看报工工作区'},
 {id:'original',number:'02',name:'原报工记录',owner:'生产主管',state:'待查看',title:'查看原报工记录',detail:'选择生产单和工序，查看原报工的数量与记录时间。',facts:[['报工记录','BG-2026-018'],['原报工数量','60 支']],href:'#reporting',action:'进入报工工作区'},
 {id:'quality',number:'03',name:'质量核对',owner:'质量人员',state:'待查看',title:'查看质量资料',detail:'查看相关质量问题与核对资料，确认是否需要后续处理。',facts:[['相关资料','质量记录待选择'],['核对状态','待查看']],href:'#quality-case',action:'进入质量工作区'},
 {id:'followup',number:'04',name:'后续处理',owner:'负责人员',state:'待核对',title:'查看更正与恢复事项',detail:'在更正工作区查看原记录和后续处理事项。',facts:[['处理事项','生产记录差异'],['当前状态','待核对']],href:'#correction-recovery',action:'进入更正工作区'},
];
export default function CorrectionJourney({onOpen,onBack}){
 const [selected,setSelected]=useWorkspaceState('correction-journey-selected','difference');
 const current=steps.find(step=>step.id===selected)||steps[0];
 return <main className="oj"><header className="oj-header"><div><p>生产工作台 / 记录更正跟进</p><h1>生产记录差异跟进</h1><span>查看一笔核对生产记录的差异、原报工和后续核对。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#workbench')}>返回我的工作</button></header>
 <section className="oj-order" aria-label="差异概况"><div><span>生产单</span><strong>SC-2026-026</strong><small>6063 型材 · 业务核对</small></div><div><span>现场记录</span><strong>58 支</strong><small>对照数量</small></div><div><span>原报工</span><strong>60 支</strong><small>对照记录 BG-2026-018</small></div><div><span>当前处理</span><strong>待核对</strong><small>查看原记录与后续事项</small></div></section>
 <section className="oj-journey"><header><div><h2>差异跟进环节</h2><p>选择环节查看工作内容。</p></div><span>发现差异 → 原报工 → 质量核对 → 后续处理</span></header><nav aria-label="差异跟进环节">{steps.map(step=><button type="button" key={step.id} aria-pressed={current.id===step.id} onClick={()=>setSelected(step.id)}><b>{step.number}</b><span><strong>{step.name}</strong><small>{step.owner}</small></span><em>{step.state}</em></button>)}</nav></section>
 <section className="oj-detail" aria-live="polite"><div><p className="oj-kicker">{current.name} · {current.owner}</p><h2>{current.title}</h2><p>{current.detail}</p><dl>{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><small>此处为业务核对，各工作区对照尚未关联；进入后请重新选择相应记录。</small></div><a href={current.href} onClick={()=>onOpen?.(current.href.slice(1))}>{current.action} <span aria-hidden="true">→</span></a></section><aside className="oj-next"><div><strong>报工数量更正对比</strong><p>查看原报工与拟更正数量的核对。</p></div><a href="#report-correction-preview">查看更正对比 →</a></aside></main>;
}
