// @ts-nocheck — 视觉稿移植（八十九节）
// 2026-12-10 Q68：原来 4 条编造记录（免检范围 QF-001「华源材料 · 6063 铝棒 · JY-01」、QF-002「包装材料 A」，
// 件质量记录 QP-001「SC-2026-101 · A01-001 · 外径 40.02 mm」、QP-002「SC-2026-103 · C03-008」）已删除。
// 实测：quality_exemption_basis_revision/_use 0 行、quality_observation 0 行、quality_measurement_attempt 0 行
// → 两类资料都还没有一条真实记录；真实质量状态在完工明细行数见页内现算（qaState 正常/返工/报废）。
import React,{useEffect,useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../collaborationHome/collaboration.css';
import './qualityScope.css';
import ScopeDraft from './ScopeDraft';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import QualityScopeReview from './QualityScopeReview';
// N36 · QLT-03 免检与件质量：四节点定位条（免检范围 → 免检依据 → 件质量 → 观察与尝试）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const QS_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '免检范围', hint: '本页：免检版本 0 条、使用 0 条；可用供应商 187 家、物料 6,496 个', state: 'current' },
  { no: 2, label: '免检依据', hint: '检查项依据版本与使用；新库全 0', state: 'todo' },
  { no: 3, label: '件质量', hint: '件质量记录目前 0 条（免检与件质量两类资料均无记录）', state: 'todo' },
  { no: 4, label: '观察与尝试', hint: '检验观察 0、测量尝试 0；真实质量状态在完工明细 307,199 行', state: 'todo' },
];
export const QS_STEPPER_GOAL = '免检范围 → 免检依据 → 件质量 → 观察与尝试';
export const QS_STEPPER_HINT = '本页真口径：可用供应商 187 家、物料 6,496 个是真的；免检依据 0、件质量 0、观察 0、尝试 0，库内真实质量状态在完工明细 307,199 行（正常 277,620 / 返工 3,509 / 报废 26,070）。';
const fmtN=v=>Number(v||0).toLocaleString('zh-CN');
const EMPTY_SUMMARY={exemptionRevisions:0,exemptionUses:0,observations:0,attempts:0,dispositions:0,suppliers:0,items:0,finishTotal:0,qaNormal:0,qaRework:0,qaScrap:0};
export default function QualityScopeWorkspace(){
 const [kind,setKind]=useWorkspaceState('quality-scope-kind','免检范围'),[query,setQuery]=useWorkspaceState('quality-scope-query',''),[selected,setSelected]=useWorkspaceState('quality-scope-selected','');
 const [summary,setSummary]=useState(EMPTY_SUMMARY),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{let alive=true;fetch('/api/tnet/page/quality-scope-reality',{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then(d=>{if(!alive)return;setSummary({...EMPTY_SUMMARY,...(d?.summary||{})});setLoading(false);})
   .catch(e=>{if(alive){setError(String(e?.message||e));setLoading(false);}});
  return()=>{alive=false;};},[]);
 // 两类资料在库里都是 0 条：不造记录，空态里给出真实底数与缺口。
 const records=[];
 const visible=records;
 const active=visible.find(item=>item.id===selected)||visible[0];
 const emptyText=kind==='免检范围'
  ?`免检范围还没有一条真实记录：免检基础版本 ${fmtN(summary.exemptionRevisions)} 条、使用 ${fmtN(summary.exemptionUses)} 条（quality_exemption_basis_revision / _use 全 0）。可用供应商 ${fmtN(summary.suppliers)} 家、物料 ${fmtN(summary.items)} 个是真的，先填草稿再由质量岗核准。`
  :`件质量记录还没有一条真实记录：检验观察 ${fmtN(summary.observations)} 条、测量尝试 ${fmtN(summary.attempts)} 条（quality_observation / quality_measurement_attempt 全 0）。库内真实质量状态在完工明细 ${fmtN(summary.finishTotal)} 行：正常 ${fmtN(summary.qaNormal)} / 返工 ${fmtN(summary.qaRework)} / 报废 ${fmtN(summary.qaScrap)}。`;
 return <main className="collab-page quality-scope"><NodeStepper steps={QS_NODE_STEPS} goal={QS_STEPPER_GOAL} currentHint={QS_STEPPER_HINT} /><QualityScopeReview /><header className="collab-heading"><div><p>质量工作台 / 范围与质量记录</p><h1>免检与件质量</h1><span>查看适用范围、生产单和单件质量资料。当前可查资料。</span></div><a href="#quality" className="collab-back">返回质量处置</a></header>
 {kind==='免检范围'&&<details className="quality-scope-create"><summary>填写免检范围</summary><ScopeDraft/></details>}
 <div className="quality-scope-tabs" role="group" aria-label="查看质量资料">{['免检范围','件质量记录'].map(name=><button type="button" key={name} aria-pressed={kind===name} onClick={()=>{setKind(name);setQuery('')}}>{name}</button>)}</div><div className="collab-columns"><section className="collab-list"><header><div><h2>{kind}</h2><p>选择一条记录查看详细资料</p></div><label>查找资料<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="搜索编号、客户、产品或供应商"/></label></header><div className="collab-items quality-scope-items">{visible.map(item=><button className="collab-item" type="button" key={item.id} aria-pressed={active?.id===item.id} onClick={()=>setSelected(item.id)}><span className="collab-item-top"><strong>{item.name}</strong><em>{item.state}</em></span><span>{item.customer} · {item.product}</span><small>{item.scope}</small></button>)}{!visible.length&&<div className="collab-empty" role="status"><p>{loading?'读取中…':error?`读取失败：${error}`:emptyText}</p>{query.trim()&&<button type="button" className="quality-scope-clear" onClick={()=>setQuery('')}>清除搜索</button>}</div>}</div></section>
 <aside className="collab-detail" aria-live="polite">{active?<><p className="collab-kicker">{active.kind} · {active.id}</p><h2>{active.name}</h2><span className="collab-badge">{active.state}</span><dl><div><dt>客户</dt><dd>{active.customer}</dd></div><div><dt>产品</dt><dd>{active.product}</dd></div><div><dt>相关范围</dt><dd>{active.scope}</dd></div><div><dt>时间</dt><dd>{active.time}</dd></div></dl><section><h3>查看说明</h3><p>{active.detail}</p></section></>:<><p className="collab-kicker">{kind} · 无记录</p><h2>{loading?'读取中…':'当前没有可查看的资料'}</h2><dl><div><dt>真实底数</dt><dd>{kind==='免检范围'?`免检基础 ${fmtN(summary.exemptionRevisions)} 条 / 使用 ${fmtN(summary.exemptionUses)} 条`:`检验观察 ${fmtN(summary.observations)} 条 / 测量尝试 ${fmtN(summary.attempts)} 条`}</dd></div><div><dt>可核对的真实资料</dt><dd>{kind==='免检范围'?`供应商 ${fmtN(summary.suppliers)} 家 · 物料 ${fmtN(summary.items)} 个`:`完工明细 ${fmtN(summary.finishTotal)} 行（正常 ${fmtN(summary.qaNormal)} / 返工 ${fmtN(summary.qaRework)} / 报废 ${fmtN(summary.qaScrap)}）`}</dd></div></dl><section><h3>查看说明</h3><p>不拿样例编号代替真实记录；需要真实单件检验时，先在检验工作区落记录，再回到本页查看。</p></section></>}
 <small>进入检验工作区后，请重新选择对应批次或单据。</small><a className="collab-primary" href="#inspection">进入检验工作区 <span aria-hidden="true">→</span></a></aside></div></main>}
