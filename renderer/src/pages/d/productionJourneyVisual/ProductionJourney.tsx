// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {useProductionProgress} from '../../../components/visualShared/productionProgress';
import '../orderJourneyVisual/orderJourney.css';
import './productionAssist.css';

export default function ProductionJourney({onOpen,onBack}) {
 // 流程条不再写死「已准备/已安排/作业中/待核对」：按本会话实际走到的节点算，
 // 与页面下方 AI 核对同源，避免「上面说作业中、下面说已完工」。
 const progress=useProductionProgress();
 const steps=progress.steps;
 // 默认落在当前卡点那一步：打开就是「现在要办的那一环」，而不是永远第一步
 const [selected,setSelected]=useWorkspaceState('production-journey-selected',()=>{
   const hit=progress.stuck?steps.find(step=>step.name===progress.stuck.name):null;
   return hit?hit.id:'report';
 });
 const [question,setQuestion]=React.useState(''),[answer,setAnswer]=React.useState('');
 const current=steps.find(step=>step.id===selected)||steps[0];
 return <main className="oj"><header className="oj-header"><div><p>生产工作台 / 生产任务跟进</p><h1>生产任务跟进</h1><span>查看生产单 {progress.order} 从需求、计划到现场和报工的进度 · {progress.note}</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#workbench')}>返回我的工作</button></header>
 <p className="oj-demo-note">办理边界，不提交报工或执行真实交班；单据与进度不代表线上记录。</p>
 <section className="oj-order" aria-label="跟进概况"><div><span>跟进事项</span><strong>{progress.order}</strong><small>6063 型材 · 挤压工序</small></div><div><span>计划准备</span><strong>{steps[1].state}</strong><small>计划数量 100 支</small></div><div><span>现场执行</span><strong>{steps[2].state}</strong><small>挤压工序 · 一车间甲班</small></div><div><span>报工记录</span><strong>{steps[3].state}</strong><small>已报 60 支 · 张师傅作业</small></div></section>
 {false && (<details className="production-assist"><summary><span><strong>@MES助理</strong><small>询问生产单进度与待核事项</small></span></summary><div className="production-assist-body"><p>当前生产单 SC-2026-026 · {current.name} / {current.state}</p><button type="button" onClick={()=>setQuestion('@MES助理 当前生产进度需要关注什么？')}>询问当前生产进度</button><form onSubmit={event=>{event.preventDefault();if(question.trim())setAnswer(question.trim());}}><label>向 @MES助理 提问<textarea rows="3" value={question} onChange={event=>setQuestion(event.target.value)} placeholder="输入问题或选择上方问题" /></label><button type="submit" disabled={!question.trim()}>发送问题</button></form>{answer&&<div className="production-assist-answer" role="status"><p><strong>我：</strong>{answer}</p><strong>@MES助理</strong>{answer==='@MES助理 当前生产进度需要关注什么？'?<><h3>分析</h3><p>生产单计划 100 支，现场显示作业中，报工记录 60 支待核对。</p><h3>结论</h3><p>当前应核对报工记录及剩余任务安排。</p><h3>下一步</h3><p>请现场班组核对报工数量，计划员查看后续安排。</p><details><summary>查看依据与范围</summary><dl><div><dt>范围</dt><dd>生产单 SC-2026-026</dd></div><div><dt>来源</dt><dd>当前页面生产进度资料</dd></div><div><dt>版本与截止</dt><dd>待核对</dd></div><div><dt>未确定</dt><dd>工作区单据与本页资料需分别选择和核对</dd></div></dl></details></>:<><h3>结果</h3><p>当前资料不足以回答此问题，请补充信息或选择上方问题。</p></>}</div>}</div></details>)}<section className="oj-journey"><header><div><h2>生产工作环节</h2><p>选择环节查看工作内容。</p></div><span>需求 → 排程 → 现场 → 报工</span></header><nav aria-label="生产工作环节">{steps.map(step=><button type="button" key={step.id} aria-pressed={current.id===step.id} onClick={()=>{setSelected(step.id);if(window.matchMedia("(max-width: 700px)").matches)requestAnimationFrame(()=>document.getElementById("productionJourney-detail")?.scrollIntoView({behavior:"smooth",block:"start"}));}}><b>{step.number}</b><span><strong>{step.name}</strong><small>{step.owner}</small></span><em>{step.state}</em></button>)}</nav></section>
 <section id="productionJourney-detail" className="oj-detail" aria-live="polite"><div><p className="oj-kicker">{current.name} · {current.owner}</p><h2>{current.title}</h2><p>{current.detail}</p><dl><div><dt>生产单</dt><dd>{progress.order} · 6063 型材 · 100 支</dd></div>{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><small>进入对应工作区后请重新选择生产单或任务；本页只作进度跟进，不代替工作区记录。</small></div><a href={current.href} onClick={()=>onOpen?.(current.href.slice(1))}>{current.action} <span aria-hidden="true">→</span></a></section><aside className="oj-next"><div><strong>生产协作</strong><p>与计划员、班组长或 MES 助理一起跟进生产。</p></div><button type="button" onClick={()=>window.dispatchEvent(new CustomEvent("mes-chat-open",{detail:"production"}))}>打开生产协作群</button></aside><aside className="oj-next"><div><strong>现场报工与班组交接</strong><p>查看当前生产单的报工草稿、更正和交班事项。</p></div><div className="oj-next-links production-related"><details><summary>开工与用料</summary><div><a href="#task-preparation-demo">查看开工前准备 →</a><a href="#shop-material-pick-draft-demo">查看现场领料核对 →</a><a href="#shop-material-use-demo">查看材料来源 →</a></div></details><details><summary>任务与报工</summary><div><a href="#shift-task-progress-demo">查看班组任务进度 →</a><a href="#work-report-demo">查看报工草稿 →</a><a href="#labor-entry-demo">查看劳动记录 →</a><a href="#report-amend-demo">查看报工更正 →</a></div></details><details><summary>交班与异常</summary><div><a href="#shift-handoff-demo">查看班组交接 →</a><a href="#shop-observation-demo">查看现场异常 →</a></div></details></div></aside></main>;
}
