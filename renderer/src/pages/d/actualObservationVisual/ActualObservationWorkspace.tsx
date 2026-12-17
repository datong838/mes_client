// @ts-nocheck — 视觉稿移植（八十八节）
import React, { useState } from 'react';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import { useWorkspaceState } from '../customerDemand/WorkspaceSession';
import { initialObservation, recordObservation, clearHold, identities } from './observationModel';
import './observation.css';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import ActualObservationReview from './ActualObservationReview';
// N19 · SHOP-03 现场观察与交接：四节点定位条（现场观察 → 登记确认 → 占用解除 → 交接）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const AO_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '现场观察', hint: '本页：老库产出观察 643 组，新库现场观察记录 0 条', state: 'current' },
  { no: 2, label: '登记确认', hint: '据现场证据登记观察，迟到记录归档保留', state: 'todo' },
  { no: 3, label: '占用解除', hint: '已实际清空时对原占用办理解除，不以预计结束代替', state: 'todo' },
  { no: 4, label: '交接', hint: '当前事实交现场执行岗，另核资格、材料与班次', state: 'todo' },
];
export const AO_STEPPER_GOAL = '现场观察 → 登记确认 → 占用解除 → 交接';
export const AO_STEPPER_HINT = '本页真口径：老库产出观察 643 组（legacy.full.produceFinishDetails）是真的；新库现场观察记录 0 条，本页只做只读核对。';
import {useObservationSummary,describeObservation} from '../shared/useTodaySummaries';
function AoRealSummary(){const real=useObservationSummary();return <div className="ui-hint" role="status"><strong>{describeObservation(real)}</strong><br/><span>现场观察记录在现有数据为 0 条，本页不展示此类条目。</span></div>;}
import {AiReviewPanel} from '../../../components/chainNav/AiReviewLink';
import WorkbenchActionBar from '../../../components/visualShared/WorkbenchActionBar';
import ExecutionStepper from '../../../components/visualShared/ExecutionStepper';
function ObservationAiHint(){
 return <AiReviewPanel ws="observation" group="production" role="班组长" note="来源变化或读取权限变化时需重新核对；采纳前不写入现场记录。"/>;
}
const names={occupied:'现场有占用',unknown:'整体尚未确认',idle:'观察确认空闲'};
export default function ActualObservationWorkspace(){
  const [state,setState]=useWorkspaceState('shop03-observation-v1',initialObservation);
  const [step,setStep]=useState('observe'); const [note,setNote]=useState(''); const [detailView,setDetailView]=useState('hold');
  const [mode,setMode]=useState('occupied');const [when,setWhen]=useState('2026-10-26T10:15:00+08:00');
  const [evidence,setEvidence]=useState(false);const [authorized,setAuthorized]=useState(true);
  const [expected,setExpected]=useState(state.stateVersion);
  const obsFresh=expected===state.stateVersion,obsHold=state.holds[0].state==='active',obsRecorded=state.receipts.length>0||!obsHold,obsIdle=state.state==='idle'&&!obsHold;
  const obsSteps=[
    {no:1,label:'核对当前现场版本',hint:obsFresh?'已按最新版本核对':'现场已更新，先重新读取',state:obsFresh?'done':'current',anchor:'observation-form'},
    {no:2,label:'登记观察或解除占用',hint:obsRecorded?'现场事实已登记':'观察与解除分别办理',state:obsRecorded?'done':obsFresh?'current':'todo',anchor:'observation-form'},
    {no:3,label:'重新完整观察并交现场',hint:obsIdle?'已确认空闲，可交现场执行':'最后一笔解除后整体认知仍未知',state:obsIdle?'done':obsRecorded?'current':'todo',anchor:'observation-form'}];
  const submit=()=>{
    const common={authorized,expectedVersion:expected,evidence:evidence?'EVID-2026-01':null,policy:'POLICY-2026-01',reason:'指定班组交接业务数据',now:'2026-10-26T10:30:00+08:00'};
    const outcome=step==='clear'?clearHold(state,{...common,key:'CLEAR-2026-ONE',holdId:'HOLD-2026-01',holdVersion:'2',clearedAt:when,policyAllowsClear:true}):recordObservation(state,{...common,key:`OBS-2026-${state.observations.length+1}`,observedAt:when,observedState:mode});
    if(outcome.error){setNote(outcome.error);return;}setState(outcome.state);setNote(outcome.replay?'已读取原结果，没有重复解除。':step==='clear'?'原占用已解除；整体状态尚未确认，请重新读取后做完整现场观察。':outcome.result.adoptedToCurrent?'观察已采纳为当前认知。能否开工仍交现场执行重新核对。':'历史观察已归档；没有覆盖较新的当前状态。');setEvidence(false);
  };
  return <><NodeStepper steps={AO_NODE_STEPS} goal={AO_STEPPER_GOAL} currentHint={AO_STEPPER_HINT} /><ActualObservationReview /><main className="actual-observation"><AoRealSummary/>
<header><p>设备现场 · 班组交接</p><DesignTool title="现场观察业务来源"><p>SHOP-03 · 现场观察记录。核实时点固定为2026-10-26 10:30 +08:00，不自动采用电脑时钟，不连接正式MES。当前权限条件仅用于设计核查，不授真实身份或权限。</p></DesignTool><h1>现场观察与班次交接</h1><p>本次案例 · 设备、占用与交班记录</p><p className="ui-hint">观察、解除占用、能否开工分别办理。此处登记事实，不发送设备指令。</p></header><WorkbenchActionBar title={state.holds[0].state!=='active'?'原占用已解除，重新完整观察现场':state.receipts.length?'观察已登记，核剩余占用与交接':'登记本次现场观察或解除原占用'} description={state.holds[0].state!=='active'?'解除只清掉这一笔占用；整体是否空闲要重新观察确认，确认后才交给现场执行核开工条件。':state.receipts.length?'已登记的观察只代表当时认知；还有未清占用时逐笔解除，最后重新观察。':'先重新读取当前现场版本，再选择观察状态或解除指定占用；观察不等于可开工，最后一项解除后整体认知仍为未知。'} primary={{label:state.holds[0].state!=='active'?'去重新观察现场':'去登记现场事实',onClick:()=>document.getElementById('observation-form')?.scrollIntoView({behavior:'smooth',block:'start'})}} upstream={{label:'库存领退与隔离位',href:'#inventory'}} downstream={{label:'现场执行与开工',href:'#production'}} note="本页只记录现场事实与交接，不远程启停设备、不代退料或开工。"/><ExecutionStepper steps={obsSteps} title="现场观察与交班" goal="把真实现场记清，观察不等于可开工" note="观察不等于可开工；本页登记完仍由现场执行岗按派工重新核开工条件。"/><ObservationAiHint/>
    <details className="observation-route"><summary title="办理前了解责任、条件和完成证据">查看现场观察与占用交接全程</summary><ol><li>班组长读取资源、当前观察和全部未清占用。</li><li>据现场证据登记观察；迟到记录归档保留。</li><li>已实际清空时，针对原占用办理解除，不能用预计结束时间代替。</li><li>最后一笔解除后，重新完整观察现场。</li><li>将当前事实交现场执行岗，另核资格、材料、班次与开工条件。</li></ol></details>
    <div className="observation-workbench"><section aria-label="当前现场"><h2><span>设备 {state.resource}</span><span className="observation-state">{names[state.state]}</span></h2><dl><dt>当前认知对应时刻</dt><dd>{state.observedAt}</dd><dt>现场版本 / 约束水位</dt><dd>{state.stateVersion} / {state.epoch}</dd><dt>原实际占用</dt><dd>{state.holds[0].id} · {state.holds[0].state==='active'?'尚未解除':'已有解除事实'} · {state.holds[0].attribution}</dd><dt>预约 / 技术资格</dt><dd>{state.bookingState==='active'?'预约仍有效':'预约状态待核'} / {state.qualification==='eligible'?'原技术资格有效':'技术资格待核'}</dd></dl><div className="observation-detail-switch" role="group" aria-label="查看设备现场详情"><button type="button" aria-pressed={detailView==='hold'} onClick={()=>setDetailView('hold')}>占用记录</button><button type="button" aria-pressed={detailView==='booking'} onClick={()=>setDetailView('booking')}>预约与资格</button></div><div className="observation-detail-view" role="status">{detailView==='hold'?<><strong>设备 {state.resource} · 原占用 {state.holds[0].id}</strong><span>{state.holds[0].state==='active'?'尚未解除':'已有解除事实'} · {state.holds[0].attribution}</span></>:<><strong>预约与技术资格</strong><span>{state.bookingState==='active'?'预约仍有效':'预约状态待核'} · {state.qualification==='eligible'?'原技术资格有效':'技术资格待核'}</span></>}</div>{expected!==state.stateVersion&&<p className="observation-stale" role="status">本次读取依据仍为第{expected}版，现场已更新为第{state.stateVersion}版。请重新读取，再核对本次登记证据。</p>}<button onClick={()=>{setExpected(state.stateVersion);setEvidence(false);setNote('已重新读取当前版本；仍需准备本次操作证据。');}}>重新读取当前现场</button></section>
    <section id="observation-form"><h2>{step==='clear'?'登记原占用的清空事实':'登记现场实际观察'}</h2><details><summary>查看登记说明</summary><p>下方是本次待登记内容；修改表单不会改写上方现场状态或下方已保存记录。</p></details><div className="observation-tabs"><button aria-pressed={step==='observe'} title="登记真实观察，历史事实单独归档" onClick={()=>{setStep('observe');setEvidence(false);}}>登记现场观察</button><button aria-pressed={step==='clear'} title="只解除指定原占用，不代替整体空闲确认" onClick={()=>{setStep('clear');setEvidence(false);}}>解除原实际占用</button></div>
      <p>本次记录权限：{authorized?'允许登记':'仅可查阅'}</p><DesignTool title="现场记录权限条件"><label>当前责任视图<select value={authorized?'write':'read'} onChange={e=>{setAuthorized(e.target.value==='write');setEvidence(false);}}><option value="write">有权现场记录岗（核对）</option><option value="read">仅查阅（核对）</option></select></label></DesignTool>
      {step==='observe'&&<label>实际观察状态<select value={mode} onChange={e=>{setMode(e.target.value);setEvidence(false);}}><option value="occupied">有占用</option><option value="unknown">未知，尚未核全</option><option value="idle">已完整确认空闲</option></select></label>}
      <label>{step==='clear'?'实际清空时刻':'实际观察时刻'}（含时区）<input value={when} onChange={e=>{setWhen(e.target.value);setEvidence(false);}}/></label><p>本次核实时刻：2026-10-26 10:30 +08:00。登记时刻不得晚于该时刻。</p>
      <label className="evidence-check"><input type="checkbox" checked={evidence} disabled={!authorized} onChange={e=>setEvidence(e.target.checked)}/>核对已有现场证据，并用于本次登记</label><details><summary>本次现场证据与适用条件</summary><p>指定 EVID-2026-01 / POLICY-2026-01：此案例准用有权岗位证据，无额外批准；不代表所有企业均可免批。</p></details>
      <button disabled={!authorized||!evidence||(step==='clear'&&state.holds[0].state!=='active')} onClick={submit}>{step==='clear'?(state.holds[0].state==='active'?'登记占用解除':'该原占用已登记解除'):'登记本次现场观察'}</button>{step==='clear'&&state.holds[0].state!=='active'&&<p className="observation-note">该笔原占用已有解除记录，请查看下方原结果，不再次登记解除。</p>}{note&&<p role="status" className="observation-note">{note}</p>}
    </section>
    </div><section><details open className="observation-route"><summary>交班事项明细</summary><p>以下汇总本页已记录的现场认知，不包含尚未登记的表单内容。</p><dl><dt>交接设备</dt><dd>{state.resource}</dd><dt>现场认知</dt><dd>{names[state.state]} · 观察时刻 {state.observedAt}</dd><dt>原占用</dt><dd>{state.holds[0].id} · {state.holds[0].state==='active'?'尚未解除':'已有解除事实'} · {state.holds[0].attribution}</dd><dt>预约与资格</dt><dd>{state.bookingState==='active'?'预约仍有效':'预约状态待核'} · {state.qualification==='eligible'?'原技术资格有效':'技术资格待核'}</dd><dt>接着做的工作</dt><dd>现场执行岗重新核对原派工、设备、资格及开工条件。</dd></dl><p>查看仅用于交班预览，不发送交接，也不登记开工。</p></details></section><section><h2>现场记录与下一责任</h2><p>原库存 {state.inventory} kg；没有退料、冲产量或生成新资格。</p><p>观察归档 {state.observations.length} 条，解除事实 {state.resolutions.length} 条。</p><details><summary>查看原占用解除记录</summary>{state.resolutions.length?<ol>{state.resolutions.map(r=><li key={r.resolutionId}>{r.resolutionId} · {r.clearedAt} · 原占用版{r.holdVersion} · 当时现场版{r.actualStateVersion}</li>)}</ol>:<p>尚未登记原占用解除。</p>}</details><ol>{state.observations.map(o=><li key={o.observationId}>{o.observedAt} · {names[o.observedState]} · {o.adoptedToCurrent?'当时采纳为现场认知':'仅作历史留档'}</li>)}</ol><p className="observation-note">现场执行入口不自动带入本页设备、观察或解除记录；请按原派工核对设备与记录版本，再核开工条件。</p><a href="#production" title="查看原生产单现场入口；不自动带入本页设备、观察或解除记录，也不登记开工。">查看现场执行入口与开工条件</a></section>
    <DesignTool title="现场观察依据与未覆盖范围"><details><summary>本页来源与尚未覆盖范围</summary><p>MEM-0518 / 516准确SHOP-03两入口。120正文现场观察、清空与同源观察边界，515现场分责，444业务内容及509结果字段。</p><p>{identities.observe.join(' / ')}；{identities.clear.join(' / ')}</p><p>当前仅指定独占资源和单条既有占用代表案例；共享量、未归属占用、争议批准、完整线上权限与原请求号查询尚未实现。这里不是完整接口报文，不连接真实MES。</p></details></DesignTool>
  </main></>;
}
