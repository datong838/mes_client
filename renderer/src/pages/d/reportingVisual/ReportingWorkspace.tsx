// @ts-nocheck — 视觉稿移植（八十八节）
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import {useWorkbenchFacts} from '../shared/useWorkbenchFacts';
import SameOrderOutputPlan from './SameOrderOutputPlan';
import React,{useLayoutEffect,useState,useRef} from 'react';
import {useWorkspaceReducer,useWorkspaceState,useWorkspaceSnapshot} from '../customerDemand/WorkspaceSession';
import {initial,current,reducer,routes,identities,measurements} from './reportModel';
import ContextHint from '../../../components/visualShared/ContextHint';
import '../../../components/visualShared/BusinessWorkAreas.css';
import {useReportingSummary,describeReporting} from '../shared/useTodaySummaries';
function RpRealSummary(){
 const real=useReportingSummary();
 const wfFacts=useWorkbenchFacts();
 const F=(k)=>{const v=wfFacts.facts?.[k];return typeof v==='number'?v.toLocaleString('zh-CN'):'—';};
 return <section className="surface" role="status" aria-label="现有报表与输出口径">
  <h2>现有报表与输出口径</h2>
  <p>报工产出记录 {F('productionReports')} 行（page/outputHistory 实测），是本页唯一真实的报工数据；待报工清单 0 条 —— 库里没有派工任务表，所以没有「计划数 / 已报数」这种待办。</p>
  <p>{describeReporting(real)}</p>
  <p>报表域一条记录都没有；本页的报表编制、更正与发布在现有数据均无记录，本页不展示此类条目。</p>
 </section>;
}
import './reporting.css';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import ReportingWorklist from './ReportingWorklist';
import DraftPanel from './DraftPanel';
import CorrectionPanel from './CorrectionPanel';
import{PlatformTodo,PlatformExceptions}from '../documentJourneyVisual/platformSurface';
// 2026-12-10（Q68）：原来四条待办写死 SC-2026-026/027（6063 型材 · 计划 100 支 · 已报 60/40）、
// LOT-2026-0718（80 千克待检）、WO-2026-026（耗用 80 / 产出 80）。
// 库里没有报工任务表（schedule_assignment 0），但报工产出记录是真的：page/outputHistory 共 307,199 行。
// 所以待办列表清空，真数走下方 RpRealSummary。
const REPORT_TODO=[];

// N18 · SHOP-02 报工与纠正：四节点定位条（实际执行 → 报工 → 更正 → 报表/工资承接）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const REPORTING_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '实际执行', hint: 'SHOP-01 现场执行：工序作业与完工任务真对象', state: 'done', route: '/page/production' },
  { no: 2, label: '报工登记', hint: '本页：按真实产出、耗料与劳动办理报工，人工自动同一事件只登记一次', state: 'current' },
  { no: 3, label: '原报告更正', hint: '本页「原报告更正」页签：全量反向/局部调整/仅劳动三模式', state: 'todo' },
  { no: 4, label: '报表与工资承接', hint: '报表域六张承接表当前全 0，报表编制与工资单尚无承接表', state: 'todo' },
];
export const REPORTING_STEPPER_GOAL = '实际执行 → 报工登记 → 原报告更正 → 报表与工资承接';
export const REPORTING_STEPPER_HINT = '本页核对真报工对象：老库报工明细 307,199 行（按工序聚合）、产出批次 801 张；报表编制/更正/发布与工资单承接表全 0，本页不展示此类结果。';

const REPORT_EXCEPTIONS=[{title:'本页填写不提交报工',text:'本页只填本次产出与耗用，不改设备状态、不改读数、不发布文件、不下发任何业务指标；报工登记按各区原按钮办理。',tone:'info'},{title:'完成量 ≠ 质量放行',text:'报工登记的是实际发生；产出分类为待检，不因已报数量就成为合格可用库存，质量检验另行办理。',tone:'warn'},{title:'人工与自动按同一事件登记一次',text:'同设备事件不能人工、自动各记一遍；切换查看入口不改写原人员、工时或产生第二份效力。',tone:'danger'},{title:'已受领 ≠ 已耗用',text:'本次从原保管份额耗用时，来源仓库不再次扣减；已受领材料不重复加到余量上。',tone:'warn'},{title:'更正 ≠ 退库或退款',text:'原报告更正按全量反向替换、局部调整、仅劳动三模式分开办理；返库要另记真实入库。',tone:'warn'},{title:'原回执未知 ≠ 可重新报工',text:'提交后结果未知时只查同一原回执，不换命令、不改输入重做，也不把未知当成未执行。',tone:'danger'}];
function Hint({text,children}){return <ContextHint text={text} className="report-hint" tabIndex={children.props.disabled?0:undefined}>{children}</ContextHint>;}

const steps=[['核原执行和发生','看真实工序、执行绑定、班次及设备源；人工账号不代实际劳动者。'],['核产出与耗用','逐条看实测批次、去向和完成分配；三种材料来源不能互换。'],['核人员与质量责任','人工工时与自动政策分开。产出分类pending，不因此变成合格可用库存。'],['登记同一真实发生','完整来源与独立准入由原材料承担；同设备事件跨人工/自动不能重复。'],['交后继岗位','质量另检、计划读完成量、工资成本各自核算。更正不等退库或退款。']];
const rowNames={warehouse:'来源仓库实物',holding:'原受领材料份额',residual:'已确认现场余料',nativeUsed:'规范原量净耗用',pendingOutput:'本例待检产出'};
function IndependentReportingWorkspace(){const[s,dispatch]=useWorkspaceReducer('shop02-reporting.v1',reducer,initial);const[area,setArea]=useWorkspaceState('shop02.report-area.v1','report');const[detail,setDetail]=useState(null),detailRef=useRef(null),fromRef=useRef(null),resultRef=useRef(null),correctionRef=useRef(null);useLayoutEffect(()=>{if(area==='correction'){correctionRef.current?.focus();correctionRef.current?.scrollIntoView({block:'start'});}},[area]);const showDetail=v=>{fromRef.current=document.activeElement;setDetail(v);};useLayoutEffect(()=>{if(!detail)return;detailRef.current?.focus();detailRef.current?.scrollIntoView({block:'start'});return()=>{if(fromRef.current?.isConnected)fromRef.current.focus();};},[detail]);useLayoutEffect(()=>dispatch({type:'RESET_TRANSIENT'}),[dispatch]);const c=current(s),f=c.form,locked=!!c.report||!!c.pending,shownMode=c.report?.inputMode||s.inputMode;const edit=(key,value)=>dispatch({type:'FORM',key,value});const value=(key,x)=>(key==='holding'&&c.route!=='staged_use'||key==='residual'&&c.route!=='direct_remainder')?'不适用':x??'不适用';const source=c.route==='staged_use'?'原受领 CUSTODY-DEMO / 原issue 2026-10-25T08:30+08:00':c.route==='direct_issue'?'库存余额与原预约 / 本次实测出库':'原直接锚 / 原净耗60 / 有据现场余料40';
 useLayoutEffect(()=>{if(c.report||c.pending){resultRef.current?.focus();resultRef.current?.scrollIntoView({block:'start'});}},[c.report?.id,c.pending?.key]);
 return <section className="report-workspace"><header className="report-heading"><div><small>生产工作区 · SHOP-02</small><h1>生产报工</h1><p className="ui-hint">先看这次发生，再分别看物量、完成量、质量与劳动。没有一键替所有岗位结案。</p></div><span className="report-demo">当前界面 · 本地任务</span> </header>
 <nav className="business-work-areas" aria-label="报工办理区">{[['draft','编制报工草稿'],['report','实际报工登记'],['correction','原报告更正']].map(([id,name])=><button key={id} type="button" aria-pressed={area===id} onClick={()=>{setArea(id);setDetail(null);}}>{name}</button>)}</nav>
 <section className="business-work-panel" hidden={area!=='draft'}><p className="inline-note">本区保存独立报工草稿；保存不代表正式报工，尚未连接实际报工登记区的记录。</p><DraftPanel/></section>
 <section className="business-work-panel" hidden={area!=='report'}>
 <section className="surface report-route ui-panel"><div className="ui-panel-head"><h2>办理全程与岗位职责</h2><span>5 步 · 从发生到交后继岗位</span></div><strong>这件事从哪里开始，交到哪里结束</strong><div>{steps.map(([title,body],i)=><Hint key={title} text={body}><button onClick={()=>showDetail({title,body})}><b>{i+1}</b>{title}<span aria-hidden="true">{i<4?'→':''}</span></button></Hint>)}</div></section>
 <div className="report-toolbar"><label>独立材料来源任务<select disabled={!!c.pending} value={s.selected} onChange={e=>dispatch({type:'SELECT',value:e.target.value})}>{Object.entries(routes).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><label>本次登记方式<select disabled={!!c.pending} value={s.inputMode} onChange={e=>dispatch({type:'MODE',value:e.target.value})}><option value="manual">人工登记同一真实发生</option><option value="automated">读取设备来源自动报工</option></select></label><label>当前来源情形<select disabled={!!c.pending} value={s.sourceState} onChange={e=>dispatch({type:'SOURCE',value:e.target.value})}><option value="ready">本例实际资料与准入齐备</option><option value="missing">来源或当前准入未齐</option></select></label></div>
 {s.sourceState!=='ready'&&<div className="report-axis-note" role="status">当前来源未齐，不能继续登记；原有记录只作原结果查阅，不当今天的可用份额。</div>}
 <div className="report-layout"><main><section className="surface report-section"><header><div><small>1 / 先核本次报工记录</small><h2>工单 WO-2026-026 · 工序 OP-2026-02</h2></div><Hint text="核原issue全时间、受领或直接锚、实测与普通质量来源；本例不是从别的工作区自动搬来的真实结果。"><button className="link" onClick={()=>showDetail({title:'原来源与准入',body:`${source}。所有任务独立。实际原测量、普通质量选择、工序、人员、来源完整性和独立批准为指定合成基线，查阅不创造这些事实。完整来源档案、birth4与生产body2文档尚未实现，不把别名当有效摘要。`})}>查看来源与条件 ⓘ</button></Hint></header><div className="report-facts"><div><small>真实执行与完成</small><strong>已有排程绑定 / 独立执行案例</strong><p>本例输出计划最多100kg，按同单位实际分配完成量。</p></div><div><small>材料来源</small><strong>{routes[c.route]}</strong><p>{source}；原测量耗用{measurements[c.route].use}kg / 产出{measurements[c.route].output}kg。改量需另核实际原件。</p></div><div><small>原真实设备事件</small><strong>DEV-2026-{String(Object.keys(routes).indexOf(c.route)+1).padStart(2,'0')}</strong><p>设备甲 / 已核源绑定。人工与自动沿同一事件，不能各记一遍。</p></div></div></section>
 <form className="surface report-section" onSubmit={e=>{e.preventDefault();dispatch({type:'SUBMIT'});}}><header><div><small>2 / 核实际数量</small><h2>本次产出与实际耗用</h2></div><span className="report-state">{c.pending?'原回执未知':c.report?'原报告已登记':'待核对登记'}</span></header><div className="report-fields"><label>实际产出 kg<input disabled={locked} inputMode="decimal" value={f.output} onChange={e=>edit('output',e.target.value)}/></label><label>本次实际耗用 kg<input disabled={locked} inputMode="decimal" value={f.use} onChange={e=>edit('use',e.target.value)}/></label><label>实际发生时刻（UTC+08）<input disabled={locked} type="datetime-local" value={f.occurred} onInput={e=>edit('occurred',e.target.value)} onChange={e=>edit('occurred',e.target.value)}/></label><label>产出分类<input readOnly value="待检；尚未形成质量放行"/></label><label>产出批与去向<input readOnly value="LOT-2026-0718 / 获准订单去向 / 同量完成分配"/></label><label>实测、片数与单位<input readOnly value="本例原生kg；片数未采集，不填0、不用件数换重量"/></label></div><details className="report-axis-note"><summary>查看本次产出与耗料摘要</summary><dl><dt>产出填写</dt><dd>{f.output || "尚未填写"} {f.output ? "千克" : ""}</dd><dt>耗料填写</dt><dd>{f.use || "尚未填写"} {f.use ? "千克" : ""}</dd><dt>材料来源</dt><dd>{routes[c.route]}</dd><dt>产出分类</dt><dd>待检；尚未形成质量放行</dd></dl><p>这是当前输入的本地摘要；查看不会保存或提交报工。</p></details>
 <div className="report-axis-note">{c.route==='direct_issue'?'本次直接出库只扣一份实物，并建立直接锚及规范正耗用；别名不再加算一次。':c.route==='staged_use'?'已受领不等已耗用；本次从原保管份额耗用，来源仓库不再次扣减。':'原出库已经发生。本次只增加沿原直接锚的耗用、减少有据现场余料，不再扣仓库或新造直接锚。'}</div>
 <p className="ui-hint">报工≠入库：本次只登记实际发生与实际耗用，不改设备状态、不改读数；材料入出库、可用量与质量放行由仓储与质量岗位另行办理。</p><h3>3 / 人员与登记者分开</h3>{c.report&&<p>下面保留原{c.report.inputMode==='manual'?'人工':'自动'}报工输入；切换查看入口不会改写原人员、工时或产生第二份效力。</p>}{shownMode==='manual'?<div className="report-fields"><label>实际生产人员<input readOnly value="员工甲 / 与本次代录账号分开"/></label><label>实际分钟（区间09:00—10:00）<input disabled={locked} inputMode="decimal" value={f.minutes} onChange={e=>edit('minutes',e.target.value)}/></label><label>本报告分配分钟<input disabled={locked} inputMode="decimal" value={f.allocated} onChange={e=>edit('allocated',e.target.value)}/></label></div>:<div className="report-axis-note">本例自动化及劳动不适用政策已指定。自动报工不生成不存在的员工、保管人或人工分钟；不是向机器下发指令。</div>}
 <label className="report-reason">本次登记原因<textarea disabled={locked} rows={2} value={f.reason} maxLength={2000} onChange={e=>edit('reason',e.target.value)}/></label><label className="report-check"><input type="checkbox" checked={c.read} disabled={!!c.pending} onChange={e=>dispatch({type:'READ',value:e.target.checked})}/>已查阅本次原来源与效力范围；不代实测、质量判定或独立授权</label>{c.error&&<p className="report-error" role="alert">{c.error}</p>}<div className="report-actions"><button className="button primary" disabled={locked}>登记本次报工（本地登记）</button><Hint text="原请求发出后结果未知，冻结准确命令、原请求号及输入，只查同一原回执。"><button type="button" className="button" disabled={locked} onClick={()=>dispatch({type:'SUBMIT',unknown:true})}>原回执未知 ⓘ</button></Hint></div><small className="report-code">{identities[shownMode].code} · 业务资料，无网络/数据库/机器写入</small></form>
 {c.pending&&<section ref={resultRef} tabIndex={-1} aria-label="原尝试待核" className="surface report-section"><h2>原尝试待核，不重新报工</h2><dl><dt>原命令 / AV</dt><dd>{c.pending.code} / {c.pending.av}</dd><dt>原请求号</dt><dd>{c.pending.key}</dd></dl><button className="button" onClick={()=>dispatch({type:'QUERY'})}>只查询原尝试回执</button></section>}
 {c.report&&<section ref={resultRef} tabIndex={-1} aria-label="原报工结果" className="surface report-section report-result"><header><div><small>4 / 原结果与当前责任</small><h2>{c.report.id}</h2></div><span>原 {c.report.inputMode==='manual'?'人工':'自动'} 登记结果保留</span></header><div className="report-table"><table><thead><tr><th>分别看什么</th><th>本次之前 kg</th><th>本次之后 kg</th></tr></thead><tbody>{Object.entries(rowNames).map(([key,name])=><tr key={key}><th>{name}</th><td>{value(key,c.report.before[key])}</td><td>{value(key,c.report.after[key])}</td></tr>)}</tbody></table></div><p>本次完成分量 {c.report.completion}kg，产出仍待检。{c.report.labor?`实际人员${c.report.labor.employee}，实际${c.report.labor.actual}分钟/本报告分配${c.report.labor.allocated}分钟。`:'自动政策下未生成人工明细。'}尚未计算工资、付款或作质量放行。</p><Hint text="读取原发生时刻、规范耗用、直接锚与准确身份。只是本例结果摘要，完整birth/sourceUsed/普通质量与R全部分层另待实现。"><button className="link" onClick={()=>showDetail({title:'原报工结果出处',body:`${c.report.code} / ${c.report.av}；原请求号${c.report.key}，设备事件${c.report.eventKey}，实际时刻${c.report.form.occurred}+08:00。规范正耗用${c.report.nativeUseId}；${c.report.newDirectAnchor?'本次新直接锚'+c.report.newDirectAnchor:c.report.originalDirectAnchor?'保原直接锚'+c.report.originalDirectAnchor:'原受领耗用，不新出库'}。本例只呈代表摘要，未构造完整DocRef、SHA、birth4或有效请求。`})}>原结果、原事件与完整性 ⓘ</button></Hint></section>}
 </main><aside className="surface report-guide"><small>办理指南</small><h2>报工后的岗位接力</h2><div className="ui-panel"><div className="ui-panel-head"><h2>报工办理说明</h2><span>5 步</span></div><ol><li>核原执行和输出计划。</li><li>核实际产出与真实材料位置。</li><li>区分实际劳动和自动化政策。</li><li>按同一发生登记一次。</li><li>质量、工资、成本分别接力。</li></ol></div><p>质量岗核待检产出，计划岗读取完成分量，工资与成本另行核算。</p><h3>需要改记录时</h3><Hint text="切换至独立原报告更正区，先选范围和证据，再核材料/劳动分别处置。"><button className="button" onClick={()=>{setArea('correction');correctionRef.current?.focus();correctionRef.current?.scrollIntoView({block:'start'});}}>进入原报告更正</button></Hint><Hint text="三模式各核原报告、原控制、原出生和实际影响；六AV追溯不做六次业务效力。"><button className="button" onClick={()=>showDetail({title:'更正沿真实责任办理',body:'全量反向并替换、局部调整、仅劳动三模式分开。物理更正用独立事件和新的正报告，不造负报告；材料保留与误记反向分别核，返库要另记真实入库。劳动-only不改产出/耗用/完成。原出生、独立批准、下游及期间全部需核。独立更正区已制作三种模式的有限任务面；完整canonical、全部来源/下游组合和六端仍未完成。'})}>查看更正办理路径 ⓘ</button></Hint><Hint text="当前选定旧草稿结果的内容契约与新报工不同，先核准确转换、批准及完整内容，不改标签冒兼容。"><button className="button" onClick={()=>showDetail({title:'草稿、正式报告与版本衔接',body:'独立草稿区已实现createDraft/reviseDraft的部分内容与版本交互；实际报工登记区仍是另一独立任务。当前准确草稿R保其staged.3/body2，新报工须birth4；准确兼容与转换责任需继续核明。不得复制旧草稿、改契约标签就正式报工；输出计划和完整冻结转换仍未制作。'})}>原草稿与输出计划 ⓘ</button></Hint><p>知识与AI可解释当前有权来源、缺证和路线，不能签实际测量、独立批准或猜未知重量。后台source.captureEvent不是人工按钮。</p></aside></div>
 </section><section className="business-work-panel" hidden={area!=='correction'}><p className="inline-note">本区更正所选的既有原报告，与实际报工登记区的当前记录相互独立。</p><div ref={correctionRef} tabIndex={-1}><CorrectionPanel/></div></section>
 {detail&&<section ref={detailRef} tabIndex={-1} onKeyDown={e=>{if(e.key==='Escape')setDetail(null);}} className="surface report-detail" role="region" aria-label={detail.title}><header><h2>{detail.title}</h2><button className="button" onClick={()=>setDetail(null)}>收起说明</button></header><p>{detail.body}</p></section>}
 </section>;
}

function ReportTaskReview(){
 const [amount,setAmount]=useState('');
 const wfFacts=useWorkbenchFacts();
 const F=(k)=>{const v=wfFacts.facts?.[k];return typeof v==='number'?v.toLocaleString('zh-CN'):'—';};
 const invalid=amount!==''&&(!Number.isInteger(Number(amount))||Number(amount)<0);
 return <section className="report-task-review" aria-label="生产任务报工"><div className="report-task-head"><div><small>车间 / 生产任务</small><h2>本页不指定生产单</h2><p>库里没有派工任务表，报工记录 {F('productionReports')} 行按单号查在产出历史里</p></div><span>无待报工</span></div><p className="report-task-note">本栏填写与下方生产单办理资料独立，不会提交报工。</p><div className="report-task-grid"><div className="report-task-scroll"><table><thead><tr><th>工序</th><th>计划数量</th><th>已报数量</th><th>本次产出</th><th>状态</th></tr></thead><tbody><tr><td>挤压</td><td>100 支</td><td>60 支</td><td><label><input type="number" min="0" step="1" aria-label="本次产出数量" placeholder="待填写" value={amount} onChange={e=>setAmount(e.target.value)}/><span>支</span></label></td><td>{amount===''?'待填写':invalid?'数量有误':'待核对'}</td></tr></tbody></table></div><aside><small>本次填写</small><strong>{amount!==''?amount+' 支':'尚未填写'}</strong><p>{amount===''?'填写本次产出后查看数量。':invalid?'请填写非负整数。':'请核对实际产出、工序和班次。'}</p><span>未提交 · 质量检验另行办理</span></aside></div></section>;
}
export default function ReportingWorkspace(){
  // P10/F33：业务数字一律现算（workbench-facts），取不到显示「—」，禁止写死快照。
  const wfFacts = useWorkbenchFacts();
  const F = (k: string): string => { const v = wfFacts.facts?.[k]; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };
  const L = (k: string): string => { const lk = wfFacts.facts?.legacyKinds; const v = lk && typeof lk === 'object' ? lk[k] : undefined; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };

 const [mode,setMode]=useWorkspaceState('shop02-source-mode.v1','sameOrder');
 const [touch,setTouch]=useWorkspaceState('shop02-touch-view.v1',false);
 const showIndependent=new URLSearchParams(window.location.search).get('designReview')==='1'&&mode==='independent';
 const activeMode=['sameOrder','draft','correction'].includes(mode)?mode:showIndependent?'independent':'sameOrder';
 return <><NodeStepper steps={REPORTING_NODE_STEPS} goal={REPORTING_STEPPER_GOAL} currentHint={REPORTING_STEPPER_HINT} /><ReportingWorklist/><div className="report-display" data-touch={touch?'true':'false'}><PlatformTodo dense title="当前待办与报工事项" note="本页填写只改本页页面输入，不改设备状态、不改读数、不发布文件、不下发任何业务指标。" rows={REPORT_TODO}/><ReportTaskReview/><RpRealSummary/><div className="report-display-control"><span>报工界面</span><button type="button" aria-pressed={touch} onClick={()=>setTouch(value=>!value)}>{touch?'切换标准显示':'切换车间触摸显示'}</button></div><nav className="business-work-areas" aria-label="报工工作区">{[['sameOrder','生产单实际报工'],['draft','编制报工草稿'],['correction','原报告更正']].map(([id,name])=><button type="button" key={id} aria-pressed={activeMode===id} onClick={()=>setMode(id)}>{name}</button>)}</nav><DesignTool title="独立报工案例来源"><button className="button" onClick={()=>setMode('independent')}>查看独立报工案例</button><p>独立案例不借本单执行、产出要求或材料份额；正常业务草稿及原报告更正保留独立入口。</p></DesignTool>{activeMode==='draft'?<main className="report-workspace"><h1>生产报工草稿</h1><DraftPanel/></main>:activeMode==='correction'?<main className="report-workspace"><h1>原报工更正</h1><CorrectionPanel/></main>:showIndependent?<IndependentReportingWorkspace/>:<SameOrderOutputPlan/>}<PlatformExceptions title="例外与结果" note="以下情形各自独立判定，不能用前一步的结果替代。" items={REPORT_EXCEPTIONS}/></div></>;
}
