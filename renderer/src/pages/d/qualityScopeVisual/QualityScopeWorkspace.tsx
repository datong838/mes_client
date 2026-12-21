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
import { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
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
export const QS_STEPPER_HINT = '本页实际数据：可用供应商 187 家、物料 6,496 个是真的；免检依据 0、件质量 0、观察 0、尝试 0，现有记录中的质量状态在完工明细 307,199 行（正常 277,620 / 返工 3,509 / 报废 26,070）。';
// P37（R35：共性方案 §3 第 9 行 /page/quality-scope 判甲档→改可点 4 段步骤条）：
// 4 节点中「免检依据」「观察与尝试」无页内页签承接，页内只有「免检范围/件质量记录」2 个页签 →
// 保留 4 节点步骤条但改为可点：第 1/3 节点切「免检范围」页签，第 2/4 节点切到资料说明段，序号明示；
export const QS_BOUNDARY = '本页只查免检范围与件质量资料，没有记录就如实显示空；免检依据与观察尝试在本页只作资料说明，办理到检验工作区。';
// R35 甲档：4 段可点步骤条（序号+名称+括注，aria-label=本页办理步骤；可任意点，不强制顺序）。
// 1/3 段切「免检范围 / 件质量记录」页签；2/4 段无页面承接，切到本页资料说明（文本来自对应节点 hint，原样业务化后为准）。
export const QS_STEP_TABS = [
  { no: 1, id: 'scope', label: '免检范围', note: '免检版本与使用' },
  { no: 2, id: 'basis', label: '免检依据', note: '检查项依据版本与使用' },
  { no: 3, id: 'item', label: '件质量', note: '件质量记录' },
  { no: 4, id: 'observe', label: '观察与尝试', note: '检验观察与测量尝试' },
] as const;
export type QsStepId = (typeof QS_STEP_TABS)[number]['id'];
const QS_STEP_TEXT: Record<QsStepId, string> = {
  scope: '',
  basis: '检查项依据版本与使用当前均为 0 条，本页暂无免检依据资料；需要办理免检范围时，到检验工作区按批次或单据办理。',
  item: '',
  observe: '检验观察 0 条、测量尝试 0 条；现有记录中的质量状态在完工明细 307,199 行（正常 277,620 / 返工 3,509 / 报废 26,070），本页只读核对。',
};
const fmtN=v=>Number(v||0).toLocaleString('zh-CN');
const EMPTY_SUMMARY={exemptionRevisions:0,exemptionUses:0,observations:0,attempts:0,dispositions:0,suppliers:0,items:0,finishTotal:0,qaNormal:0,qaRework:0,qaScrap:0};
export default function QualityScopeWorkspace(){
 const [kind,setWorkKind]=useWorkspaceState('quality-scope-kind','免检范围'),[query,setQuery]=useWorkspaceState('quality-scope-query',''),[selected,setSelected]=useWorkspaceState('quality-scope-selected','');
 const [stepId,setStepId]=useState<QsStepId>('scope');
 const setKind=(name:string)=>{setWorkKind(name);setStepId(name==='免检范围'?'scope':'item');};
 const pickStep=(id:QsStepId)=>{setStepId(id);if(id==='scope')setWorkKind('免检范围');if(id==='item')setWorkKind('件质量记录');};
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
 // R20：第 2/4 段（免检依据 / 观察与尝试）本页只作资料说明，不再把上一段的免检范围列表留在下面
 const noteOnly=stepId==='basis'||stepId==='observe';
 const emptyText=kind==='免检范围'
  ?`免检范围还没有一条记录：免检版本 ${fmtN(summary.exemptionRevisions)} 条、使用 ${fmtN(summary.exemptionUses)} 条（当前均无记录）。可用供应商 ${fmtN(summary.suppliers)} 家、物料 ${fmtN(summary.items)} 个，先填草稿再由质量岗核准。`
  :`件质量记录还没有一条记录：检验观察 ${fmtN(summary.observations)} 条、测量尝试 ${fmtN(summary.attempts)} 条（当前均无记录）。现有记录中的质量状态在完工明细 ${fmtN(summary.finishTotal)} 行：正常 ${fmtN(summary.qaNormal)} / 返工 ${fmtN(summary.qaRework)} / 报废 ${fmtN(summary.qaScrap)}。`;
 return <main className="collab-page quality-scope"><p className="qs-boundary" data-testid="qs-boundary">{QS_BOUNDARY}</p><QualityScopeReview /><header className="collab-heading"><div><p>质量与处置 · 免检与件质量</p><h1>免检与件质量</h1><span>查看适用范围、生产单和单件质量资料。当前可查资料。</span></div><a href="#quality" className="collab-back">返回质量处置</a></header>
 <div className="compact-tabs qs-step-tabs" role="tablist" aria-label="本页办理步骤">{QS_STEP_TABS.map(t=>(<button type="button" key={t.id} role="tab" aria-selected={stepId===t.id} className={stepId===t.id?'is-active':''} onClick={()=>pickStep(t.id)}><strong>{t.no}. {t.label}</strong><small>{t.note}</small></button>))}</div>
 {stepId==='basis'||stepId==='observe'?<div className="qs-step-note" data-testid="qs-step-note" role="status"><strong>{QS_STEP_TABS.find(t=>t.id===stepId)?.label}</strong><p>{QS_STEP_TEXT[stepId]}</p></div>:null}
 {!noteOnly&&<>{kind==='免检范围'&&<details className="quality-scope-create"><summary>填写免检范围</summary><ScopeDraft/></details>}
 <div className="quality-scope-tabs" role="group" aria-label="查看质量资料">{['免检范围','件质量记录'].map(name=><button type="button" key={name} aria-pressed={kind===name} onClick={()=>{setKind(name);setQuery('')}}>{name}</button>)}</div><div className="collab-columns"><section className="collab-list"><header><div><h2>{kind}</h2><p>选择一条记录查看详细资料</p></div><label>查找资料<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="搜索编号、客户、产品或供应商"/></label></header><div className="collab-items quality-scope-items">{visible.map(item=><button className="collab-item" type="button" key={item.id} aria-pressed={active?.id===item.id} onClick={()=>setSelected(item.id)}><span className="collab-item-top"><strong>{item.name}</strong><em>{item.state}</em></span><span>{item.customer} · {item.product}</span><small>{item.scope}</small></button>)}{!visible.length&&<div className="collab-empty" role="status"><p>{loading?'读取中…':error?`读取失败：${error}`:emptyText}</p>{query.trim()&&<button type="button" className="quality-scope-clear" onClick={()=>setQuery('')}>清除搜索</button>}</div>}</div></section>
 <aside className="collab-detail" aria-live="polite">{active?<><p className="collab-kicker">{active.kind} · {active.id}</p><h2>{active.name}</h2><span className="collab-badge">{active.state}</span><dl><div><dt>客户</dt><dd>{active.customer}</dd></div><div><dt>产品</dt><dd>{active.product}</dd></div><div><dt>相关范围</dt><dd>{active.scope}</dd></div><div><dt>时间</dt><dd>{active.time}</dd></div></dl><section><h3>查看说明</h3><p>{active.detail}</p></section></>:<><p className="collab-kicker">{kind} · 无记录</p><h2>{loading?'读取中…':'当前没有可查看的资料'}</h2><dl><div><dt>现有记录</dt><dd>{kind==='免检范围'?`免检版本 ${fmtN(summary.exemptionRevisions)} 条 / 使用 ${fmtN(summary.exemptionUses)} 条`:`检验观察 ${fmtN(summary.observations)} 条 / 测量尝试 ${fmtN(summary.attempts)} 条`}</dd></div><div><dt>可核对资料</dt><dd>{kind==='免检范围'?`供应商 ${fmtN(summary.suppliers)} 家 · 物料 ${fmtN(summary.items)} 个`:`完工明细 ${fmtN(summary.finishTotal)} 行（正常 ${fmtN(summary.qaNormal)} / 返工 ${fmtN(summary.qaRework)} / 报废 ${fmtN(summary.qaScrap)}）`}</dd></div></dl><section><h3>查看说明</h3><p>不拿样例编号代替记录；需要真实单件检验时，先在检验工作区落记录，再回到本页查看。</p></section></>}
 <small>进入检验工作区后，请重新选择对应批次或单据。</small><a className="collab-primary" href="#inspection">进入检验工作区 <span aria-hidden="true">→</span></a></aside></div></>}<DesignTool title="免检页技术核查说明"><p>域编号 QLT-03（免检与件质量）只在设计核查区出现；本页与隔离品处置同属主链第 3 段，段名共用靠页头边界句化解，不改业务链模型；AI 入口当前缺失属域名册项，不单页补空壳。</p></DesignTool></main>}
