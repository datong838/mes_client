// @ts-nocheck — 视觉稿移植
import SpecDraftSession from '../productSpecification/SpecDraftSession';
import React,{useEffect,useId,useRef,useState} from 'react';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import ContextHint from '../../../components/visualShared/ContextHint';
import RouteDraftSession from '../engineeringBundle/RouteDraftSession';
import {initialRouteSessionFromProfile} from '../engineeringBundle/routeSessionModel';
import {captureProfilePublicationReader} from './profileModel';
import {profileNextResponsibility} from './profileNextResponsibility';
import {useWorkspaceReducer,useWorkspaceState} from '../customerDemand/WorkspaceSession.js';
import {tasks,actors,canRead,definitions,policies,initialProfileState,profileReducer,current,taskOf,policyOf,bodyIssues,policyIssues,validate,preview,frame} from './profileModel';
import './parameterProfiles.css';
import OriginalFacts from '../../../components/visualShared/OriginalFacts';
import {useParameterSource,EMPTY_PARAMETER_SOURCE,type ParameterSourceState} from './useParameterSource';
const PHASE={create:'新建清单草稿',revise:'修订清单草稿',publish:'发布固定清单'};
const STATE={draft:'可编辑草稿',approved:'独立审核已齐',submitted:'送审中，尚未全部通过',converted:'已转换为正式清单'};
const WHEN=s=>s?.replace('T',' ').replace('+08:00','（东八区）');
// P11：主区展示时把案例里的「主体（未接入）」口径换成业务话，不改模型字段与业务逻辑。
const bizText=s=>String(s??'').replaceAll('主体（未接入）','本主体');
function Hint({text,children}){return <ContextHint text={text}>{children}</ContextHint>;}
function Dialog({title,close,children}){
 const id=useId(),ref=useRef(null),closeRef=useRef(close);closeRef.current=close;
 useEffect(()=>{const previous=document.activeElement,box=ref.current;box?.focus();return()=>{if(previous?.isConnected)previous.focus();};},[title]);
 const key=e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();closeRef.current();}if(e.key==='Tab'){const controls=[...ref.current.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]')].filter(x=>x.offsetParent!==null);if(!controls.length){e.preventDefault();return;}const first=controls[0],last=controls.at(-1);if(e.shiftKey&&(document.activeElement===first||document.activeElement===ref.current)){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===ref.current)){e.preventDefault();first.focus();}}};
 return <div className="ppr-backdrop"><section className="ppr-dialog" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref} tabIndex={-1} onKeyDown={key}><header><h2 id={id}>{title}</h2><button className="button" onClick={close} aria-label="关闭对话框，返回工序参数清单">返回</button></header>{children}</section></div>;
}
const ROUTE=[['选准用途与原版','明确工序、清单码、初版或确切基版及当前必填政策。'],['编制完整成员','逐个选择固定定义修订、必填/可选与显示顺序；不在这里填写实际工序数值。'],['保存草稿新修订','每次修订保存完整正文和全部新源行，原稿不覆盖。'],['专用校验与独立审查','专用检查器通过才可送审；降低默认必填须完整限定审核。普通本稿由工艺与工程两岗分别审查；降低默认必填仍需限定批准。'],['核当前来源后发布','仅消费本稿原报告、依赖与准确批准；并发新基版必须重核。'],['后续工程另行采用','正式清单成员不可编辑；既有路线保原引用，新用途另核资格。']];
// ── P11 · ENG-02 工序参数清单：页头只读边界 / 只读分区说明 / 参数集来源 / 本岗任务重排 / 口径与来源抽屉（2026-12-19）──
export const PARAMETER_PROFILE_BOUNDARY = '本页只办工序参数清单：参数定义、清单修订与参数值如实显示现有记录（当前 0 行），空态不补默认值；清单不自动更新旧路线，发布后的清单在作业现场按工序填实际值。';
export const PARAMETER_PROFILE_STAGES = ['参数集','工艺清单','现场填值'] as const;
/** P11：一行只读分区说明（由原「办理三步」步骤条降级），只说明分区与本页范围，不办理、不改状态。 */
export function ParameterStageStrip({active=1}:{active?:number}){
  const idx=Math.min(Math.max(0,Number(active)||0),PARAMETER_PROFILE_STAGES.length-1);
  return <p className="ppr-stage-strip" data-readonly="true">
    <span className="ppr-stage-title">分区说明</span>
    <span className="ppr-stage-list">参数集 · 工艺清单 · 现场填值（本页编制参数清单，实际填值在作业现场）</span>
    <span className="ppr-stage-note" aria-hidden="true" data-active={PARAMETER_PROFILE_STAGES[idx]} />
  </p>;
}
// P11 · 本岗任务重排：3 步主线（常显）→ 异常命中才显 → 其它办理场景折叠；21 项任务一项不少。
export const PARAMETER_MAIN_TASKS = ['create','revise','publish'] as const;
export const PARAMETER_ANOMALY_TASKS = ['emptyDenied','duplicate','wrongScope','staleDraft','submitted','partial','revoked','expired','unknown','baseChanged','definitionChanged','missing','wrongBinding'] as const;
export const PARAMETER_OTHER_TASKS = ['first','limited','empty','inheritMismatch','forbidden'] as const;
/** 异常是否命中：只看该任务案例当前状态，未命中不显示；不改 reducer 与状态字段。 */
export function parameterAnomalyHit(id:string,x:any):boolean{
  if(!x)return false;
  const issues=bodyIssues(x);
  switch(id){
    case 'emptyDenied': return !x.form.body.members.length && (x.report?.outcome==='failed' || !x.sources.allowEmpty);
    case 'duplicate': return issues.some(m=>m.includes('各自唯一'));
    case 'wrongScope': return issues.some(m=>m.includes('不是工序步骤作用范围'));
    case 'staleDraft': return !!x.draft && x.form.expectedVersion!==x.draft.version;
    case 'submitted': return x.draft?.state==='submitted' && !(x.partialSteps?.length);
    case 'partial': return !!x.partialSteps?.some(step=>step.decision==='pending');
    case 'revoked': return x.currentAuthority?.publisher===false;
    case 'expired': return !!(x.approval?.expiresAt && x.now && Date.parse(x.now)>Date.parse(x.approval.expiresAt));
    case 'unknown': return !!x.unknown;
    case 'baseChanged': { const series=[...(x.sources.formalSeries||[])].sort((a,b)=>a.revisionNo-b.revisionNo); const base=series.find(p=>p.id===x.form.body.baseProfileRevisionId); return !!(base && series.at(-1)?.revisionNo>base.revisionNo); }
    case 'definitionChanged': return (x.sources.definitionHeads||[]).some(h=>{const d=definitions.find(dd=>dd.id===h.id); return !d || d.head!==h.version;});
    case 'missing': return x.sources.complete===false || x.sources.baseBirthComplete===false;
    case 'wrongBinding': return !!(x.approval && x.draft && x.approval.draftRevisionId!==x.draft.revisionId);
    default: return false;
  }
}
/** 参数集（定义库）第一入口：真实来源读数 + 参数定义 0 行空态。 */
export function ParameterSourceBoard({source=EMPTY_PARAMETER_SOURCE}:{source?:ParameterSourceState}){
  const p=source.params;
  const ops=source.operationTypes.slice(0,8).map(o=>o.name).filter(Boolean);
  return <section className="ppr-lib" aria-label="参数集来源记录" data-testid="parameter-source-board">
    <header className="ppr-lib-head">
      <div><small>第一步 · 参数集（定义库）</small><h2>参数定义与来源记录</h2></div>
      <span className="ppr-lib-state">{source.state==='ready'?'来源已读':source.state==='error'?'来源读取失败':'正在读取来源记录…'}</span>
    </header>
    <dl className="ppr-lib-counts">
      <div><dt>参数定义</dt><dd data-k="definitionCount">{p.definitions} 行</dd></div>
      <div><dt>清单修订</dt><dd data-k="revisionCount">{p.profileRevisions} 行</dd></div>
      <div><dt>参数值</dt><dd data-k="valueCount">{p.values} 行</dd></div>
      <div><dt>工序类型</dt><dd data-k="typeCount">{source.operationTypes.length} 条</dd></div>
      <div><dt>路线样本</dt><dd data-k="routeSampleCount">{source.routes.length} 条</dd></div>
      <div><dt>当前路线</dt><dd data-k="routeCode">{source.route?`${source.route.code} · ${source.route.steps.length} 道工序`:'—'}</dd></div>
    </dl>
    {source.state==='error'&&<p className="ppr-lib-alert" role="alert">来源读取失败：{source.error||'未知错误'}；以下不展示定义行。</p>}
    {p.definitions===0
      ? <p className="ppr-lib-empty" data-testid="parameter-source-empty">{source.state==='loading'?'正在读取来源记录…':`参数定义 ${p.definitions} 行：参数定义与修订当前暂无记录。去哪建：由工艺岗在参数集新建定义并由业务确认后灌入（定义录入尚未开放）；下方成员编辑所用的定义来自本页清单草稿，仅用于核对清单结构。`}</p>
      : <div className="ppr-table-scroll ppr-lib-scroll" role="region" aria-label="参数定义清单" tabIndex={0}>
          <table className="ppr-lib-table"><thead><tr><th>参数编码</th><th>参数名</th><th>类型</th><th>单位</th><th>适用</th><th>默认必填</th><th>修订</th><th>状态</th></tr></thead>
            <tbody><tr><td colSpan={8} className="ppr-lib-empty">{`参数定义 ${p.definitions} 行（目前只提供数量统计，明细查询尚未开放，不在此拼行）。`}</td></tr></tbody>
          </table>
        </div>}
    {ops.length>0&&<p className="ppr-lib-ops">工序类型记录（前 {ops.length} 条）：{ops.join('、')}</p>}
    <details className="ppr-lib-note"><summary>来源说明</summary><p>工序类型与路线来自现有路线记录；标准工时暂无数据来源，页面不预置默认值；参数定义与参数清单当前无记录。</p></details>
  </section>;
}
/** 右侧「口径与来源」抽屉：真实端点/真表读数、6 步完整路线、本页边界与时限。 */
export function ParameterProfilesDrawer({onClose}:{onClose:()=>void}){
  return <aside className="ppr-drawer" data-testid="parameter-profiles-drawer" role="dialog" aria-label="口径与来源">
    <header><strong>口径与来源</strong><button type="button" className="button secondary" onClick={onClose}>关闭</button></header>
    <section>
      <h3>数据来源</h3>
      <ul className="ppr-drawer-list">
        <li>路线来源（工序类型 91 条 / 路线样本 50 条 / 当前路线 XD-01-0436#0104A 24 道工序 / 参数定义 0 / 清单修订 0 / 参数值 0）</li>
        <li>参数定义、清单修订与参数值当前均无记录；路线与工序类型取自现有路线记录，标准工时暂无数据来源。</li>
        <li>前序记录：工序类型 92 条、路线修订 1,460 条、路线步骤 16,493 条；产品规格修订 329,493 条。</li>
        <li>本页不直接写入参数清单：成员编辑与审查为本地办理流程，正式保存与发布待后续开放。</li>
      </ul>
      <details className="ppr-drawer-dev"><summary>数据出处（技术核对）</summary>
        <ul className="ppr-drawer-list">
          <li><code>GET /api/tnet/page/engineering-route-source</code>：operationTypes 91、routes 50、当前路线 XD-01-0436#0104A 24 道工序、<code>params</code> definitions 0 / profileRevisions 0 / values 0</li>
          <li>真表读数：engineering_parameter_definition 0、engineering_parameter_definition_revision 0、route_parameter_profile_revision/member/member_origin 0、engineering_parameter_value 0、route_step_parameter_value 0</li>
          <li>前序真表：operation_type 92、route_revision 1,460、route_step 16,493；product_spec_revision 329,493</li>
          <li>本页无参数清单读写端点：成员编辑与审查流程仍在本机 reducer 中办理，未落库</li>
        </ul>
      </details>
    </section>
    <section>
      <h3>办这件事的完整路线（6 步）</h3>
      <ol className="ppr-drawer-route">{ROUTE.map(([name,text],i)=><li key={name}><strong>{i+1} · {name}</strong><p>{text}</p></li>)}</ol>
    </section>
    <section>
      <h3>本页能办什么与边界</h3>
      <ul className="ppr-drawer-list">
        <li>编制可复用的固定参数集合，先审清成员与必填规则，再形成正式版本。</li>
        <li>办理全程按选原版 → 编制 → 校验 → 独立审核 → 发布 → 后续采用，各环节分别负责。</li>
        <li>专用检查器通过才可送审；普通本稿由工艺与工程两岗分别审查；降低默认必填（是→选填）仍需限定批准。</li>
        <li>必填/可选由逐项显式选择，不静默继承定义默认；发布后固定版本，旧引用保留。</li>
        <li>成员定义采用固定原修订，不自动跟最新版本；实际生产测量值不在本页填写。</li>
      </ul>
    </section>
    <section>
      <h3>时限与数据边界</h3>
      <p>时限 / SLA 无真源，不设默认值；身份切换与本地草稿不代表真实授权或正式清单。</p>
    </section>
  </aside>;
}
export default function ParameterProfilesWorkspace(){
 const [state,dispatch]=useWorkspaceReducer('eng02-parameter-profile-v1',profileReducer,initialProfileState);
 useEffect(()=>{dispatch({type:'mount'});},[dispatch]);
 const paramSource=useParameterSource();
 const [routeSeed,setRouteSeed]=useWorkspaceState('eng02.profile-route-source.v1',null),[routeOpen,setRouteOpen]=useState(false),[routeError,setRouteError]=useState('');
 const [engineeringSeed,setEngineeringSeed]=useWorkspaceState('eng02.profile-engineering-source.v1',null),[engineeringOpen,setEngineeringOpen]=useState(false);
 const createEngineering=()=>{const reader=captureProfilePublicationReader(state);if(!reader){setRouteError('当前不能读取本稿发布原件，请先核来源。');return;}const profileRevisionId=current(state).formal?.result?.profileRevisionId;if(!engineeringSeed||engineeringSeed.profileRevisionId!==profileRevisionId)setEngineeringSeed({reader,profileRevisionId,key:'engineering.profile-spec.'+current(state).caseInstance});setRouteError('');setEngineeringOpen(true);};
 if(engineeringOpen&&engineeringSeed)return <div className="eb-workspace eb-compact"><button className="button" onClick={()=>setEngineeringOpen(false)}>返回本参数清单</button><SpecDraftSession profileReader={engineeringSeed.reader} sessionPrefix={engineeringSeed.key}/></div>;
 const createRoute=()=>{const publication=current(state).formal?.result;if(routeSeed&&routeSeed.profileRevisionId===publication?.profileRevisionId){setRouteOpen(true);return;}const seed=initialRouteSessionFromProfile(captureProfilePublicationReader(state));if(seed.error){setRouteError(seed.error);return;}setRouteSeed(seed);setRouteError('');setRouteOpen(true);};
 if(routeOpen&&routeSeed)return <div className="eb-workspace eb-compact"><button className="button" onClick={()=>setRouteOpen(false)}>返回本参数清单</button><RouteDraftSession initial={routeSeed} sessionKey={'engineering.profile-bound-route.'+routeSeed.owner}/></div>;
 return <ParameterProfilesView state={state} dispatch={dispatch} onCreateRoute={createRoute} onCreateEngineering={createEngineering} routeError={routeError} source={paramSource}/>;
}
export function ParameterProfilesView({state,dispatch,onCreateRoute=null,onCreateEngineering=null,routeError='',source=EMPTY_PARAMETER_SOURCE}:{state:any;dispatch:any;onCreateRoute?:any;onCreateEngineering?:any;routeError?:string;source?:ParameterSourceState}){
 const [reviewComment,setReviewComment]=useState('');
 const [drawerOpen,setDrawerOpen]=useState(false);
 const c=current(state),t=taskOf(state),issue=c.draft?.state==='submitted'?'本稿已冻结；请指定审核人查阅来源并办理自己的审核步骤。':validate(c),policy=policyOf(c),warnings=policyIssues(c),last=c.history.at(-1),title=state.panel?.kind==='confirm'?'核对本次清单办理':state.panel?.kind==='source'?'当前来源与原审核依据':state.panel?.kind==='history'?'原办理记录':'办理结果与下一步';
 const latestBase=c.sources.formalSeries.slice().sort((a,b)=>a.revisionNo-b.revisionNo).at(-1),originalBase=c.originalSources.formalSeries.slice().sort((a,b)=>a.revisionNo-b.revisionNo).at(-1);
 const editable=c.phase!=='publish'&&!c.unknown,send=(type,extra={})=>dispatch({type,...extra}),close=()=>send('close');
 useEffect(()=>setReviewComment(''),[c.role,c.caseInstance]);
 if(!canRead(c))return <div className="ppr-workspace ppr-compact"><p className="ui-state ppr-boundary" data-testid="ppr-boundary">{PARAMETER_PROFILE_BOUNDARY}</p><ParameterStageStrip active={1}/><h1>工序参数清单</h1><section className="surface ppr-next"><h2>当前读取许可已撤回</h2><p>原来源、正文、数量、批准、未知定位和历史结果均不可读。保留全部原数据，界面不能自行恢复授权。</p><p>当前为本地许可观察；真实读取由原有授权来源处理。已保存或已投递的原办理不因此重发。</p><a className="button" href="#engineering-bundle">返回工程路线工作区</a></section></div>;
 return <div className="ppr-workspace ppr-compact"><p className="ui-state ppr-boundary" data-testid="ppr-boundary">{PARAMETER_PROFILE_BOUNDARY}</p><ParameterStageStrip active={1}/><header className="ppr-heading"><div><p className="ppr-kicker">产品工程 · 路线与物料清单子模块</p><h1>工序参数清单</h1><p>本次案例 · 工序参数及草稿状态</p></div><p className="ui-hint">编制可复用的固定参数集合，先审清成员与必填规则，再形成正式版本。</p><div className="ppr-head-actions"><span className="ppr-tag">{c.draft?STATE[c.draft.state]:'新建清单'}</span><button type="button" className="button secondary" onClick={()=>setDrawerOpen(true)}>口径与来源</button></div></header><ParameterSourceBoard source={source}/><section className="ppr-review" aria-label="当前参数清单"><div className="ppr-review-head"><div><small>本次案例</small><h2>当前工序参数</h2><p>清单 {bizText(c.form.body.profileCode)} · {c.draft?STATE[c.draft.state]:'尚未保存'}</p></div><button type="button" className="button primary" onClick={()=>document.querySelector('.ppr-editor')?.scrollIntoView({behavior:'smooth',block:'start'})}>查看与编辑明细</button></div><div className="ppr-review-scroll"><table><thead><tr><th>参数</th><th>类型 / 单位</th><th>本清单要求</th><th>查看</th></tr></thead><tbody>{c.form.body.members.map((m,i)=>{const d=definitions.find(x=>x.id===m.definitionId);return <tr key={i}><td>{d?.name||'参数待核'}</td><td>{d?`${d.type} / ${d.unit}`:'待核'}</td><td>{m.required?'必填':'可选'}</td><td><button type="button" onClick={()=>{const target=document.querySelector(`[aria-label="第${i+1}项固定定义"]`);target?.scrollIntoView({behavior:'smooth',block:'center'});if(target&&!target.disabled)target.focus({preventScroll:true});}}>查看明细</button></td></tr>})}</tbody></table></div>{!c.form.body.members.length&&<p>当前尚未加入参数。</p>}<p>此处展示参数要求，实际生产测量值需在作业时另行填写。</p></section>
  <div className="ppr-layout"><aside className="surface ppr-queue"><h2>本岗任务</h2><p className="ppr-demo-note">演示进度：以下为办理场景演示，不代表真实业务当前状态。</p><p>每项使用独立指定原件，不借用其它工作区状态。</p>{(()=>{const byId=id=>tasks.find(t=>t.id===id);const labelOf=task=>{const x=state.cases[task.id];return x.unknown?'原结果未知':x.formal?'已正式发布':x.history.length?'已保存新稿':STATE[x.draft?.state]||'待编制';};const btn=(task,extra='')=>{const x=state.cases[task.id];const label=labelOf(task);return <Hint key={task.id} text={`${task.title}：${task.note} 点击进入具体表单、当前条件与原记录。`}><button className={`ppr-task${state.selected===task.id?' ppr-active':''}${extra?' '+extra:''}`} onClick={()=>send('select',{id:task.id})} aria-pressed={state.selected===task.id}><strong>{task.title}</strong><small>{PHASE[task.action]} · {label}</small></button></Hint>;};const activeMain=PARAMETER_MAIN_TASKS.indexOf(state.selected);const hits=PARAMETER_ANOMALY_TASKS.filter(id=>parameterAnomalyHit(id,state.cases[id])).map(byId).filter(Boolean);return <><div className="ppr-task-list ppr-task-main" aria-label="主线办理">{PARAMETER_MAIN_TASKS.map((id,i)=>{const task=byId(id);const pending=activeMain>=0&&i>activeMain;const x=state.cases[id];const label=labelOf(task);return <Hint key={id} text={`${task.title}：${task.note} 点击进入具体表单、当前条件与原记录。`}><button className={`ppr-task ppr-main-step${state.selected===id?' ppr-active':''}${pending?' is-pending':''}`} onClick={()=>send('select',{id})} aria-pressed={state.selected===id}><strong><span className="ppr-step-no">{i+1}</span>{task.title}</strong><small>{pending?'待前一步':`${PHASE[task.action]} · ${label}`}</small></button></Hint>;})}</div>{hits.length>0&&<div className="ppr-task-anomaly" aria-label="命中异常"><h3>命中异常 <span>{hits.length}</span></h3><div className="ppr-task-list">{hits.map(task=>btn(task,'ppr-anomaly-task'))}</div></div>}<details className="ppr-task-other"><summary>其它办理场景（{PARAMETER_OTHER_TASKS.length} 项）</summary><div className="ppr-task-list">{PARAMETER_OTHER_TASKS.map(id=>byId(id)).filter(Boolean).map(task=>btn(task))}</div></details></>;})()}</aside>
 <main className="ppr-main"><section className="surface ppr-current"><header className="ppr-section-heading"><div><p className="ppr-kicker">本主体 / 一厂</p><h2>{bizText(c.form.body.profileCode)}</h2><p>{actors[c.role].name}</p></div><div className="ppr-role-pick"><label>本次身份<select value={c.role} onChange={e=>send('role',{role:e.target.value})}>{Object.entries(actors).map(([key,a])=><option key={key} value={key}>{a.name}</option>)}</select></label></div></header><DesignTool title="岗位与权限说明"><p className="inline-note">身份切换仅核对已有职责，不能由下拉框获得真实授权；当前权限撤销仍会阻断。本清单不授客户、生产、质量或设备操作许可。</p></DesignTool><dl className="ppr-facts"><div><dt>当前办理</dt><dd>{PHASE[c.phase]}</dd></div><div><dt>当前草稿</dt><dd>{c.draft?`${STATE[c.draft.state]||c.draft.state} · 第${c.draft.version}版`:'尚未保存'}</dd></div><div><dt>参数用途</dt><dd>工序步骤；定义固定类型和单位</dd></div><div><dt>原报告与批准</dt><dd>{c.approval?'本稿独立原件可核，不代表当前可直接发布':c.partialSteps?'尚有独立审核待完成':'没有本稿可消费发布绑定'}</dd></div></dl>
 <details className="ppr-permit-fold"><summary>权限观察（核对写职责 / 读取许可撤回）</summary><div className="ppr-actions"><Hint text="仅核对从当前可信观察得到写职责已撤回；不产生授权，仍可按当前读许可核原结果。"><button className="button" disabled={!c.currentAuthority[c.phase==='publish'?'publisher':'author']} onClick={()=>send('observeWrite',{value:false})}>本次写职责撤回（保读取）</button></Hint><Hint text="当前读取许可撤回，原数据不清除，也不从界面恢复授权。"><button className="button" onClick={()=>send('observeRead',{value:false})}>当前读取许可撤回</button></Hint></div></details>
 <Hint text="查看当前工序、定义、政策、完整基版集合和既存审核证据。查阅只表示本轮阅读，不生成校验报告、批准或正式清单。"><button className="button" onClick={()=>send('viewSource')}>{c.sourceRead?'重新查看本轮原件':'查看来源与原审核依据'}</button></Hint>
 {c.unknown&&<div className="ppr-warning"><h3>原办理结果未知</h3><p>{c.unknown.note} 保留原请求号和原意图，由原办理岗位核原回执。</p><details><summary>查看原尝试定位</summary><OriginalFacts value={c.unknown}/><pre>{JSON.stringify(c.unknown,null,2)}</pre></details><Hint text={c.unknown.kind==='sealed_local_attempt'?'只读取模块独立冻结的当次原结果，不按今天表单、权限或源再执行。仍须今天读许可。':'旧未知没有可信原结果包，只保原定位待原服务，不假查到成功或重发。'}><button className="button" onClick={()=>send('queryOriginal')}>{c.unknown.kind==='sealed_local_attempt'?'读取这次冻结原结果':'保留原未知定位（无原包）'}</button></Hint></div>}
 </section>
 {c.draft&&c.phase==='revise'&&c.form.expectedVersion!==c.draft.version&&<section className="surface ppr-concurrency"><h2>原稿已变化，先核对差异</h2><p>本次输入依据第{c.form.expectedVersion}版，当前草稿已到第{c.draft.version}版。输入保留，不自动覆盖新稿。</p><ul>{c.form.body.members.map(m=>{const next=c.draft.body.members.find(x=>x.clientLineKey===m.clientLineKey);return next&&next.required!==m.required?<li key={m.clientLineKey}>{definitions.find(d=>d.id===m.definitionId)?.name}：本次输入为{m.required?'必填':'可选'}，当前稿为{next.required?'必填':'可选'}。请工程编制岗核原修改，再以准确版本重新编制。</li>:null;})}</ul></section>}
 {latestBase?.id!==originalBase?.id&&<section className="surface ppr-concurrency"><h2>同码正式版本出现变化</h2><p>原依据为第{originalBase?.revisionNo||'无'}版，当前已出现第{latestBase?.revisionNo}版。本稿仍固定原基版，不能自动换基版、加序号或继续借原批准。</p></section>}
 <section className="surface ppr-editor"><header><h2>{editable?'工序参数明细':'已审参数明细'}</h2><p>{editable?'此处确定应填写哪些参数，不填写实际生产时的温度或速度。':'发布从原已审正文取值，不再上传另一套成员或修改必填标志。'}</p></header>
 <div className="ppr-form-grid"><label>工序类型<select disabled={!editable} value={c.form.body.operationTypeId} onChange={e=>send('header',{key:'operationTypeId',value:e.target.value})}><option value={c.sources.operationType.id}>挤压</option></select></label><label>清单码<input disabled={!editable} maxLength={128} value={bizText(c.form.body.profileCode)} onChange={e=>send('header',{key:'profileCode',value:e.target.value})}/></label><label>基底正式版本<select disabled={!editable} value={c.form.body.baseProfileRevisionId||''} onChange={e=>send('header',{key:'baseProfileRevisionId',value:e.target.value||null})}><option value="">初版：基版明确为空</option>{c.sources.formalSeries.map(p=><option key={p.id} value={p.id}>原正式第{p.revisionNo}版</option>)}</select></label><label>必填政策固定修订<select disabled={!editable} value={c.form.body.requiredPolicyRevisionId} onChange={e=>send('header',{key:'requiredPolicyRevisionId',value:e.target.value})}>{Object.values(policies).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>业务日期<input type="date" disabled={!!c.unknown} value={c.form.businessDate} onChange={e=>send('form',{key:'businessDate',value:e.target.value})}/></label><label>本次原因<textarea disabled={!!c.unknown} maxLength={4000} rows={2} value={c.form.reason} onChange={e=>send('form',{key:'reason',value:e.target.value})}/></label></div>
 <p className="inline-note">{policy?.name||'当前政策未知'}。默认必填是定义原值；“可选”是明确的否值，不是空值。政策修订更换后，仍需对应指定来源，不能靠换标签获准。</p>
 <div className="ppr-table-scroll" role="region" aria-label="清单全部成员" tabIndex={0}><table><thead><tr><th>参数名称</th><th>类型 / 单位</th><th>定义默认必填</th><th>本清单必填</th><th>显示顺序</th><th>草稿行标识</th>{editable&&<th>调整</th>}</tr></thead><tbody>{c.form.body.members.map((m,i)=>{const d=definitions.find(x=>x.id===m.definitionId);return <tr key={i}><td><select aria-label={`第${i+1}项固定定义`} disabled={!editable} value={m.definitionId} onChange={e=>send('member',{index:i,key:'definitionId',value:e.target.value})}>{definitions.map(def=><option key={def.id} value={def.id}>{def.name}{def.scope!=='route_step'?'（非工序定义）':''}</option>)}</select><small>采用固定原修订；不自动跟最新版本</small></td><td>{d?.type} / {d?.unit}</td><td>{d?.defaultRequired?'是，默认必填':'否，默认可选'}</td><td><select disabled={!editable} aria-label={`第${i+1}项是否必填`} value={String(m.required)} onChange={e=>send('member',{index:i,key:'required',value:e.target.value==='true'})}><option value="true">是，必填</option><option value="false">否，可选</option></select></td><td><input disabled={!editable} aria-label={`第${i+1}项显示顺序`} inputMode="numeric" value={m.sortNo} onChange={e=>send('member',{index:i,key:'sortNo',value:e.target.value})}/></td><td>{editable?<input aria-label={`第${i+1}项稳定行键`} maxLength={256} value={m.clientLineKey} onChange={e=>send('member',{index:i,key:'clientLineKey',value:e.target.value})}/>:m.clientLineKey}</td>{editable&&<td><Hint text="仅从本次编辑正文移除该成员，原保存修订和原正式成员不改变。"><button className="button" onClick={()=>send('remove',{index:i})}>移除此项</button></Hint></td>}</tr>;})}</tbody></table></div>
 {!c.form.body.members.length&&<p className="ppr-warning">当前结构为空清单。是否可通过专用校验由受信检查器及所选政策决定；空数组不是全行业豁免。</p>}
 {editable&&<div className="ppr-actions"><label>增加成员<select value={c.selectedDefinition} onChange={e=>send('chooseDefinition',{id:e.target.value})}>{definitions.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><Hint text="增加一个来自本包固定定义目录的成员，默认必填按原定义带入；仍需核稳定键、唯一性和本清单政策。"><button className="button" onClick={()=>send('add')}>加入清单</button></Hint></div>}
 {bodyIssues(c).length>0&&<div className="ppr-warning"><strong>当前正文仍需调整</strong><ul>{bodyIssues(c).map(x=><li key={x}>{x}</li>)}</ul></div>}
 {warnings.length>0&&<div className="ppr-warning"><strong>专用校验与后续发布条件</strong><ul>{warnings.map(x=><li key={x}>{x}</li>)}</ul>{c.phase!=='publish'&&<p>结构合法的待改草稿可保留原值，保存不表示校验通过或已获批准。</p>}</div>}
 <DesignTool title="参数清单源行与正文"><details><summary>查看固定定义、原正文与成员源行角色</summary><p>公开成员含稳定行键；数据库源行将行键单列，行正文只保定义、固定修订、必填布尔和显示顺序，不塞整份提交请求。</p><pre>{JSON.stringify({body:c.form.body,currentSourceLines:c.draft?.sourceLines||[],policy:policy,definitions:c.form.body.members.map(m=>definitions.find(d=>d.id===m.definitionId))},null,2)}</pre></details></DesignTool>
 </section>
 <section className="surface ppr-next"><h2>本稿审查进度</h2>{c.partialSteps?.length?<ol>{c.partialSteps.map(step=><li key={step.id}><strong>{step.reviewer}</strong> · {step.decision==='approved'?'已通过':step.decision==='returned'?'已退回':'待审核'}{step.comment&&<p>{step.comment}</p>}</li>)}</ol>:<p>保存完整参数清单后，由工艺审核与工程独立复核分别办理。</p>}{c.draft?.state==='draft'&&c.role==='author'&&<button className="button primary" onClick={()=>send('submitReview')}>送审本稿</button>}{c.draft?.state==='submitted'&&c.partialSteps?.some(step=>step.role===c.role&&step.decision==='pending')&&<><label>本次审核意见<textarea value={reviewComment} onChange={e=>setReviewComment(e.target.value)}/></label><div className="ppr-actions"><button className="button primary" onClick={()=>send('reviewStep',{decision:'approve',comment:reviewComment})}>审核通过本稿</button><button className="button" onClick={()=>send('reviewStep',{decision:'return',comment:reviewComment})}>退回修改</button></div></>}</section>
 <section className="surface ppr-next"><h2>当前条件与下一步</h2>{issue?<p className="ppr-warning">{issue}</p>:<p>本次有界输入与当前条件已满足；请先查阅来源，再核对本次办理。运行服务仍须独立重判。</p>}{c.notice&&<p role="status" className="ppr-notice">{c.notice}</p>}{c.error&&<p role="alert" className="ppr-warning">{c.error}</p>}<div className="ppr-actions"><Hint text={c.phase==='publish'?'核对原固定稿、报告、限定批准和当前依赖；确认只办理本清单发布，不升级路线或产生生产许可。':'核对本次完整正文和源行，保存只产生草稿修订，不产生正式清单或批准。'}><button className="button primary" disabled={!!issue} onClick={()=>send('open')}>{c.phase==='publish'?'核对并发布本清单':c.phase==='revise'?'核对并保存修订':'核对并保存新草稿'}</button></Hint>{c.draft?.state==='draft'&&<><Hint text="以本稿已保存的原修订为基础继续编制，保留此前源行和历史；不会解冻送审或批准稿。"><button className="button" onClick={()=>send('editSaved')}>继续修订本稿</button></Hint><Hint text="查看本稿是否有可发布依据；新稿没有独立审核绑定时明确阻断，不自动生成批准。"><button className="button" onClick={()=>send('publishSaved')}>查看本稿发布条件</button></Hint></>}{c.formal&&<button className="button" onClick={()=>send('history',{index:c.history.length-1})}>查看原发布结果</button>}</div><p>{profileNextResponsibility(c)}</p><Hint text="进入现有工程路线与物料清单工作区，使用独立案例；不传递本页批准或假定其它页面已经采用此清单。"><a className="button" href="#engineering-bundle">返回工程路线工作区</a></Hint></section>
 {c.formal&&onCreateRoute&&<section className="surface ppr-next"><h2>下一步：编制采用本清单的工程</h2><p>先保存产品规格，再编制同一规格下的路线和用料；已有工程保留原引用。</p>{onCreateEngineering&&<button className="button primary" onClick={onCreateEngineering}>按本清单编制同规格工程</button>}<details><summary>仅需独立路线时</summary><button className="button" onClick={onCreateRoute}>按本清单编制独立路线</button></details>{routeError&&<p role="alert">{routeError}</p>}</section>}
 <section className="surface ppr-history"><h2>本任务的原办理记录</h2>{!c.history.length?<p>尚无本任务已完成的业务办理；既存审核依据可在来源面板查看。</p>:c.history.map((h,i)=><Hint key={h.response.receipt.receiptId} text="查看这次原输入、原结果和逐成员映射；阅读历史不重复执行或释放永久出生声明。"><button className="ppr-history-row" onClick={()=>send('history',{index:i})}><strong>{PHASE[h.phase]} · {h.response.result.memberCount}项成员</strong><span>{WHEN(h.response.receipt.completedAt)} · {h.phase==='publish'?'正式固定版已形成':'草稿原值已保存'}</span></button></Hint>)}{c.draftHistory.length>0&&<details><summary>查看此前草稿原修订（完整保留）</summary><OriginalFacts value={c.draftHistory}/><pre>{JSON.stringify(c.draftHistory,null,2)}</pre></details>}</section>
 </main></div>
 {drawerOpen?<ParameterProfilesDrawer onClose={()=>setDrawerOpen(false)}/>:null}
 {state.panel&&<Dialog title={title} close={close}>
 {state.panel.kind==='source'&&<ProfileSources c={c}/>}
 {state.panel.kind==='source'&&<div className="ppr-actions"><Hint text="仅记本轮阅读，返回后还须核当前条件；不会生成批准、校验报告或变更任何来源。"><button className="button primary" onClick={()=>send('read')}>已查阅，返回本次办理</button></Hint></div>}
 {state.panel.kind==='confirm'&&<><h3>{PHASE[c.phase]}：{bizText(c.form.body.profileCode)}</h3><p>{preview(c).formalEffect}</p><dl className="ppr-facts"><div><dt>成员数</dt><dd>{c.form.body.members.length}项，含{c.form.body.members.filter(m=>!m.required).length}项明确可选</dd></div><div><dt>业务日期</dt><dd>{c.form.businessDate}</dd></div><div><dt>本次原因</dt><dd>{c.form.reason}</dd></div><div><dt>独立批准</dt><dd>{c.phase==='publish'?'只消费本稿既存完整审核绑定':'不产生本稿批准'}</dd></div></dl>{warnings.map(x=><p key={x} className="ppr-warning">{x}</p>)}<p>草稿版和批准绑定是两个受控对象；正式清单序号只是固定出生顺序，不是可编辑版本号。</p><label className="ppr-check"><input type="checkbox" checked={c.ack} onChange={e=>send('ack',{value:e.target.checked})}/>我已核对本次对象、成员原值及实际效力；此勾选不是批准。</label><div className="ppr-actions"><button className="button" onClick={close}>返回核对</button><button className="button primary" disabled={!c.ack} onClick={()=>send('submit')}>{c.phase==='publish'?'按原批准发布固定清单':'保存这份草稿正文'}</button><DesignTool title="参数清单未知结果检查"><Hint text="使用同一准确请求办理一次，只按原请求号查结果；原请求号原请求与原结果独立封存，查询不重执行。"><button className="button" disabled={!c.ack} onClick={()=>send('submitUnknown')}>办理一次，原回执未知</button></Hint></DesignTool></div><details><summary>查看本次内容核对标识</summary><pre>{frame(c)}</pre></details></>}
 {(state.panel.kind==='result'||state.panel.kind==='history')&&<ProfileResult entry={state.panel.kind==='history'?c.history[state.panel.index]:last}/>}
 </Dialog>}
 </div>;
}
export function ProfileSources({c}){
 if(!canRead(c))return <p>当前没有原来源读取许可。</p>;
 const a=c.approval,steps=a?.steps||c.partialSteps||[];
 return <><p>以下为本任务原件。查阅不会修补缺源、改变同码集合或取得审核权。</p><dl className="ppr-facts"><div><dt>当前工序</dt><dd>{c.sources.operationType.name} · 原头第{c.sources.operationType.version}版</dd></div><div><dt>同码正式集合</dt><dd>{c.sources.complete?`${c.sources.formalSeries.length}个已读原版`:'集合未完整读取'}</dd></div><div><dt>原基版出生证明</dt><dd>{c.sources.baseBirthComplete?'本案例原件可核':'缺完整出生来源'}</dd></div><div><dt>当前执行权限</dt><dd>{c.currentAuthority[c.role]&&c.role===(c.phase==='publish'?'publisher':'author')?'本案例当前对应办理用途允许':'本身份仅可读或已撤销，不能办本次动作'}</dd></div></dl>
 <h3>原校验与独立审核</h3><p>{c.report?.outcome==='passed'?'指定合成原报告摘要：十二项检查通过，无问题；仍须核本次依赖与批准，不代可信采集验收。':c.report?.outcome==='failed'?'原校验未通过，不存在可发布计划。':'当前新稿尚无可消费通过报告，请保存完整正文并送审。'}</p><p>{a?`原批准窗口：${WHEN(a.startsAt)} 至 ${WHEN(a.expiresAt)}，到期不包含终点。当前原执行时点：${WHEN(c.now)}。`:'没有本稿已完成的可消费发布绑定。'}</p>
 {steps.length>0&&<div className="ppr-table-scroll" tabIndex={0} role="region" aria-label="原独立审核步骤"><table><thead><tr><th>独立责任</th><th>原决定</th><th>原完成时点</th></tr></thead><tbody>{steps.map(st=><tr key={st.id}><td>{st.reviewer}</td><td>{st.decision==='approved'?'该步骤已通过':'待该步骤审核；尚未全审通过'}</td><td>{st.decision==='approved'?WHEN(st.reviewedAt):'未完成，不以空值冒已通过'}</td></tr>)}</tbody></table></div>}
 <p className="inline-note">必填政策自身的发布批准不等本清单批准。降低默认必填只可使用准确降低项及范围的限定批准；客户和法规强制条件仍另核。</p>
 <details><summary>查看本稿原件、两类来源比较与精确绑定</summary><p>这是有界原型展示，不是41表947列可信采集或真实签名。当前执行者授权独立重核；原合法送审/批准阶段推进不当作正文变化。</p><pre>{JSON.stringify({currentSource:c.sources,originalSource:c.originalSources,draft:c.draft,dependency:c.dependency,report:c.report,approval:a,partialSteps:c.partialSteps||[],currentExecutionAt:c.now},null,2)}</pre></details></>;
}
export function ProfileResult({entry}){
 if(!entry)return <p>没有这次原办理记录。</p>;const r=entry.response.result;
 return <><p className="ppr-notice">{entry.phase==='publish'?'已形成正式固定清单及完整成员来源；原批准绑定已消费，草稿已转换。':'已保存完整草稿新修订和全部成员源行；尚未产生正式清单或本稿发布批准。'}</p><dl className="ppr-facts"><div><dt>{entry.phase==='publish'?'正式修订序号':'草稿当前版本'}</dt><dd>{entry.phase==='publish'?r.revisionNo:r.draftVersion}</dd></div><div><dt>成员及可选原值</dt><dd>{r.memberCount}项；必填与可选原值完整保留</dd></div><div><dt>实际受控推进</dt><dd>{entry.phase==='publish'?`草稿至第${r.sourceDraftVersion}版；批准绑定至第${r.approvalBindingVersion}版`:`仅草稿至第${r.draftVersion}版`}</dd></div><div><dt>后继责任</dt><dd>{entry.phase==='publish'?'新用途由路线岗另核；旧引用未升级':'工程校验与独立审核另办；新稿不得借旧批准'}</dd></div></dl>
 {entry.phase==='publish'&&<div className="ppr-table-scroll" role="region" aria-label="正式成员与源行映射" tabIndex={0}><table><thead><tr><th>原草稿稳定键</th><th>固定参数</th><th>必填</th><th>顺序</th><th>出生来源</th></tr></thead><tbody>{r.memberMappings.map(m=>{const member=entry.extra.content.members.find(x=>x.id===m.memberId);return <tr key={m.memberId}><td>{m.clientLineKey}</td><td>{definitions.find(d=>d.id===member.definition_id)?.name}</td><td>{member.required?'是，必填':'否，可选（原值保留）'}</td><td>{member.sort_no}</td><td>原源行 → 本成员 → 独立来源映射，逐项对应</td></tr>;})}</tbody></table></div>}
 <p className="inline-note">原稿内容核对值与包含真实正式身份的出生内容核对值是两类用途；不能互相替代。固定清单、成员和来源映射没有凭空的“可编辑第1版”。</p><details><summary>查看原请求、原返回、正式内容与来源映射</summary><OriginalFacts value={Object.fromEntries(Object.entries(entry).filter(([key])=>key!=='executionToken'))}/><pre>{JSON.stringify(Object.fromEntries(Object.entries(entry).filter(([key])=>key!=='executionToken')),null,2)}</pre></details></>;
}
