// @ts-nocheck — 视觉稿移植（八十五节）
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import {AiReviewPanel} from '../../../components/chainNav/AiReviewLink';
import WorkbenchActionBar from '../../../components/visualShared/WorkbenchActionBar';
import {cases as dispatchExamples} from '../dispatchCommitmentsVisual/dispatchFixtures';
import OnDemandOriginal from './OnDemandOriginal';
import ExecutionLifecycle from './ExecutionLifecycle';
import ExecutionStepper from '../../../components/visualShared/ExecutionStepper';
import {initialExecutionLifecycle,executionLifecycleReducer} from './executionLifecycleModel';
import {projectExecutionLifecycle} from './executionLifecycleState';
import React,{useState} from 'react';
import {useWorkspaceReducer,useWorkspaceSnapshot,useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {readLogin} from '../../../lib/loginSession.js';
import {readReleasedProduction} from './productionReleasedHandoffModel';
import {initialSameOrderStart,sameOrderStartReducer,readSameOrderStart,sameOrderStartFrame} from './sameOrderStartModel';
import './productionSources.css';
import './sameOrderStart.css';
import '../../../components/visualShared/sectionTabs.css';
const at=x=>x?new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(x)):'时点未核齐';
const scenes=[['normal','当前现场依据完整'],['missing','完整现场来源未齐'],['qualification','实际员工资格失效'],['shift','实际员工不在当班'],['mold','实体模具未到位'],['placement','材料现场到位未知'],['quality','材料生产用途受限'],['customer','客户开工用途受限'],['period','业务期间关闭'],['occupied','资源有其他活跃占用'],['unobserved','当前现场认知未知'],['incompleteHolds','完整占用集合未齐'],['stale','现场观察已过期'],['changed','读取后现场版本变化']];
export default function SameOrderStart({productionSource,order,releaseLedger}){
 // 两页签：开工（安排+准备+首次登记）与本段作业（阶段/占用/结束）分开，避免 5 屏连读。
 const [tab,setTab]=useWorkspaceState('shop01.stage.tab.v1','start');
 const inputState=useWorkspaceSnapshot('pln02-inputs:'+order),simulationState=useWorkspaceSnapshot('pln02-simulation:'+order),reviewState=useWorkspaceSnapshot('pln02-review:'+order),handoff=useWorkspaceSnapshot('pln03-released-handoffs:'+order),issueState=useWorkspaceSnapshot('pln03-material-issues:'+order);
 const released=readReleasedProduction({productionSource,releaseLedger,inputState,simulationState,reviewState}),context={released,handoff,issueState};
 const [s,dispatch]=useWorkspaceReducer('pln04-execution:'+order,sameOrderStartReducer,initialSameOrderStart),read=readSameOrderStart(context,s),fresh=s.read?.frame===sameOrderStartFrame(context,s),source=read.source,receipt=read.status==='started'?read.receipts.at(-1):null,send=a=>dispatch({...a,context});
 const [lifecycle,lifecycleDispatch]=useWorkspaceReducer('pln05-execution-lifecycle:'+order,executionLifecycleReducer,initialExecutionLifecycle);
 const lcCurrent=receipt?projectExecutionLifecycle(receipt,lifecycle).current:null,lcEnded=!!lcCurrent?.execution?.endedAt,lcActive=lcCurrent?.holds?.filter(h=>h.active).length||0;
 const steps=[
  {no:1,label:'核对现场并登记开工',hint:receipt?'开工已登记，计划只读':'核任务、资源、资格与用途',state:receipt?'done':'current',anchor:'production-start',tab:'start'},
  {no:2,label:'记录阶段与暂停恢复',hint:!receipt?'登记开工后开始':lcEnded?'本段阶段已结束':'暂停、恢复在这里登记',state:!receipt?'todo':lcEnded?'done':'current',anchor:'production-lifecycle',tab:'work'},
  {no:3,label:'登记实际结束',hint:!receipt?'先登记开工':lcEnded?'已登记实际结束':'结束不自动清占用',state:!receipt?'todo':lcEnded?'done':'todo',anchor:'production-lifecycle',tab:'work'},
  {no:4,label:'逐项清空占用',hint:!receipt?'先登记开工':!lcEnded?'先登记实际结束':lcActive?'还剩 '+lcActive+' 项待清':'本单占用已清',state:!receipt?'todo':!lcEnded?'todo':lcActive?'current':'done',anchor:'production-lifecycle',tab:'work'}];
 // 第 2—4 步的锚点在本段作业页签里：必须先切页签再滚，否则取不到节点、点了没反应。
 const scrollTo=(id,behavior='smooth')=>{const el=document.getElementById(id);if(el)el.scrollIntoView({behavior,block:'start'});};
 // 跨页签先切页签再定位：切换后页面高度会变，等布局稳定再定位，并补一次校正，避免落到半路。
 const jumpAfterRender=id=>{scrollTo(id,'auto');setTimeout(()=>scrollTo(id,'auto'),200);};
 const goStep=step=>{if(step.tab&&step.tab!==tab){setTab(step.tab);requestAnimationFrame(()=>requestAnimationFrame(()=>jumpAfterRender(step.anchor)));}else scrollTo(step.anchor);};
 const goTab=(next,anchor)=>{setTab(next);requestAnimationFrame(()=>requestAnimationFrame(()=>jumpAfterRender(anchor)));};
 // 2026-12-11 Q75：派工读案例已改为空集（真库 schedule_assignment 0 行）→ 本页不再有合成任务；
// plan0 给兜底对象，避免白屏；核对扫描会明确提示「没有已发布派工任务」。
 const plan=dispatchExamples.normal.assignments.rows||[];
 const EMPTY_ASSIGN={id:'—',order:'—',operation:'—',product:'—',workshop:'—',uom:'kg',planned_qty:'—',starts_at:'',ends_at:'',predecessors:[],requiredMaterial:null,equipment_id:null};
 const plan0=plan[0]||EMPTY_ASSIGN,hm=x=>at(x||'').slice(-5),live=source?.assignment,me=readLogin()?.person||'按登录账号';
 const [scanValue,setScanValue]=useState(plan0?.order||''),[scanStatus,setScanStatus]=useState(null),[endpoint,setEndpoint]=useState('workshop');
 const checkScan=()=>{const value=scanValue.trim();if(!plan[0]){setScanStatus({ok:false,text:'现有数据没有已发布派工任务（schedule_assignment 无记录），先完成排程发布与资源预约后再核对。'});return;}if(!value){setScanStatus({ok:false,text:'请扫描或输入生产单号；空值不能当作已核对。'});return;}const ok=value===plan0.order||value===plan0.product||value.includes(plan0.order);setScanStatus({ok,text:ok?`已核对 ${plan0.order} · ${plan0.operation} · 本单首道，任务来源与派工资源片一致。`:'扫描对象与本单不符；请核对派工单或重新扫描，不能用别的单号开工。'});};
 // 2026-12-11 Q75：原来这里写死三台设备/模具名称；真库没有派工预约 → 按实际派工资源显示。
 const gear=plan.map(()=>'按实际派工资源（现有数据没有预约）');
 const liveQty=live?.quantity?.value!=null?`${live.quantity.value} ${plan0.uom}`:`${plan0.planned_qty} ${plan0.uom}`;
 const liveSpan=live?`${hm(live.start)} — ${hm(live.end)}`:`${hm(plan0.starts_at)} — ${hm(plan0.ends_at)}`;
 const checked=!!source||!!receipt,heldCount=source?.resources?.length??receipt?.holds?.length;
 const prep=[
  {k:'设备',ok:checked,v:source?`${heldCount||0} 项现场占用已核`:`一号挤压机 · ${receipt?`${heldCount||0} 项实际占用`: '待核当前占用'}`},
  {k:'模具',ok:source?source.mold?.state==='ready':!!receipt,v:source?(source.mold?.state==='ready'?'已到位受领':'未到位'):(receipt?'受领与装模已核':'6063实体模具 · 待核受领与装模')},
  {k:'人员',ok:checked,v:source?`${source.employee?.displayName||''} · 挤压资格已核`:(receipt?'资格与班次已核':'挤压资格待核')},
  {k:'材料',ok:checked,v:source?`在手 ${source.custodyQuantity} 千克`:(receipt?`开工时在手 ${receipt.sourceBefore?.custodyQuantity??'—'} 千克`:'6063铝棒 320 千克 · 待核现场到位')},
  {k:'客户用途',ok:checked,v:source?(source.customerEligibility?.customerState==='eligible'?'生产开工可用':'受限'):(receipt?'开工时已核可用':'生产开工 · 待核')},
  {k:'业务期间',ok:checked,v:source?(source.period?.state==='open'?'当期开启':'当期关闭'):(receipt?'开工时当期开启':'2026-11 · 待核')}];
 const route=[
  {name:'排程释放',role:'计划岗',done:'原生产单、资源片与预约齐备，并有独立审核的释放回执。'},
  {name:'领料与接单',role:'仓储岗 · 现场班组',done:'实际领料回执、指定受领人、班组独立接收本单待办。'},
  {name:'开工核对',role:'现场记录岗',done:'班次资格、模具受领、材料到位与用途、完整占用与开工证据全部核齐。'},
  {name:'登记实际开工',role:'有权现场记录岗',done:'生成原执行、准备阶段与完整实际占用；未知只查原编号。'},
  {name:'阶段与结束',role:'现场记录岗',done:'阶段变更、作业结束、逐项占用清空各自留原证据；结束不自动清占用。'}];
 return <main className="sources-workspace same-order-start"><header className="sources-heading"><div><p className="sources-eyebrow">本会话原安排 · 现场执行</p><h1>{receipt?'本单现场执行':'本单现场开工'}</h1><div className="ui-panel"><div className="ui-panel-head"><h2>现场能改什么、不能改什么</h2><span>—</span></div><div className="start-scope"><div><p className="start-scope-head">本页能改</p><ul><li>实际开工时刻与登记说明</li><li>作业阶段（准备 / 生产 / 停留）</li><li>作业结束与逐项占用清空</li></ul></div><div><p className="start-scope-head is-no">本页不能改</p><ul><li>计划数量、计划时段与资源预约</li><li>仓储实际领料量</li><li>产量、物料耗用与工资（由报工另办）</li></ul></div></div><DesignTool title="现场业务时点"><p>业务资料业务时点为11月2日，不代表真实未来作业或真实服务已发生。</p></DesignTool></div></div><DesignTool title="本单现场来源范围"><p>业务资料实际安排、领料与现场条件，不连接正式MES或设备。</p></DesignTool></header>
  <nav className="stage-tabs" role="tablist" aria-label="现场执行两段">{[
    {id:'start',name:'开工与登记',sub:'现场安排、六项准备、首次开工',meta:`${prep.filter(x=>x.ok).length}/6 项已核对`},
    {id:'work',name:'本段作业',sub:'阶段、资源占用、实际结束',meta:'第 2—4 步'},
    {id:'route',name:'路线与后续',sub:'五步分工、六步接力（只说明）',meta:'不产生办理'}, 
  ].map(t=><button key={t.id} type="button" role="tab" aria-selected={tab===t.id} className="stage-tab"
    onClick={()=>{setTab(t.id);document.querySelector('.stage-tabs')?.scrollIntoView({block:'start',behavior:'smooth'});}}>
    <strong>{t.name}</strong><span>{t.sub}</span><em>{t.meta}</em>
  </button>)}</nav>
  <AiReviewPanel ws="shop01" group="production" role="现场记录岗" note="AI 只提示差异，不代登记开工、阶段、结束或清占用；采纳与否由现场责任岗决定。"/>
  {tab==='start'&&<><WorkbenchActionBar title={receipt?'处理本单剩余占用':'核现场条件并登记开工'} description={receipt?'本段已结束，但挤压机、模具和员工仍为本单占用；逐项核真实清空证据，结束不等于可给新作业。':'先核任务、派工资源片、工艺依据、人员资格、模具与材料现场条件，再登记实际开工。'} primary={{label:receipt?'去处理剩余占用':'去核对并登记开工',onClick:()=>receipt?goTab('work','production-lifecycle'):goStep({anchor:'production-start',tab:'start'})}} upstream={{label:'派工接收',href:'#dispatch-commitments'}} downstream={{label:'报工与纠正',href:'#reporting'}} note="本页只登记现场事实；计划、领料、报工、质量和工资分别由对应责任岗办理。"/><ExecutionStepper steps={steps} onStepClick={goStep} note="第 1—4 步都在本页办理；产出、耗料、质量与工资在报工、检验和结算工作区另办，不在本页顺手带过。"/><section id="production-start" className="surface start-review" aria-label="现场生产安排">
 <div className="sources-section-heading"><div><h2>现场生产安排 · 第 1 步</h2><p>本单三道工序、资源与人员准备一次看全；计划数量、时段与资源来自排程释放，现场只核实际条件并登记发生。</p></div><span className="sources-state">{receipt?'已登记开工 · 计划只读':source?'现场已核对 · 计划只读':'待核对现场 · 计划只读'}</span></div>
 <dl className="start-facts">
  <div><dt>生产单</dt><dd>{plan0.order} · {plan0.product}</dd></div>
  <div><dt>计划数量</dt><dd>{liveQty}</dd></div>
  <div><dt>计划时段</dt><dd>{liveSpan}</dd></div>
  <div><dt>记录人</dt><dd>{me} · 现场记录岗</dd></div>
  <div><dt>实际作业人</dt><dd>{source?.employee?.displayName||'作业人未取得'}</dd></div>
  <div><dt>开工状态</dt><dd>{receipt?`已登记 · ${at(receipt.business?.payload?.startedAt||s.startedAt)}`:'未登记'}</dd></div>
 </dl>
 <div className="start-basis" aria-label="本页任务来源与执行依据"><span><small>任务来源</small><strong>本单派工 · 班组已接单</strong></span><span><small>扫码对象</small><strong>{plan0.order} / {plan0.operation}</strong></span><span><small>工艺依据</small><strong>{plan0.product} · 规格第7版</strong></span></div>
 <div className="start-scan" aria-label="扫码核对本单任务">
  <div className="start-scan-head"><strong>开工扫码</strong><div className="start-scan-end" role="group" aria-label="使用端"><button type="button" aria-pressed={endpoint==='workshop'} onClick={()=>setEndpoint('workshop')}>车间终端</button><button type="button" aria-pressed={endpoint==='office'} onClick={()=>setEndpoint('office')}>办公室端</button></div></div>
  {endpoint==='workshop'?<>
  <div className="start-scan-view" aria-hidden="true">
   <span className="start-scan-frame"><i/><i/><i/><i/></span>
   <span className="start-scan-bars"/>
   <span className="start-scan-code">{plan0.order}</span>
   <small>扫码取景示意 · {plan0.operation}</small>
  </div>
  <div className="start-scan-body">
   <label>扫码或手动输入生产单号<input value={scanValue} onChange={e=>{setScanValue(e.target.value);setScanStatus(null);}} placeholder="扫描或输入生产单号" aria-label="扫码核对本单任务"/></label>
   <div className="start-scan-actions"><button type="button" className="button" onClick={()=>{setScanValue(plan0.order);setScanStatus(null);}}>示意扫码读取</button><button type="button" className="button primary" onClick={checkScan}>核对扫描任务</button></div>
   <p className="start-scan-tip">车间现场端才有扫码：工业平板、PDA 或扫码枪读到实物条码后，仍由现场记录岗核对任务来源与派工资源片。示意交互，未接真实设备。</p>
   {scanStatus&&<p className={scanStatus.ok?'start-scan-ok':'start-scan-error'} role="status">{scanStatus.text}</p>}
  </div></>:
  <p className="start-scan-office">办公室端不提供扫码开工。这里只查看本单计划与现场进度；开工核对与登记由车间现场记录岗在车间终端完成，办公室不代扫、不代登记。</p>}
 </div>
 <div className="start-review-scroll"><table className="start-plan-table">
  <thead><tr><th>工序</th><th>车间</th><th>计划数量</th><th>计划时段</th><th>设备 / 工装</th><th>材料</th><th>状态</th></tr></thead>
  <tbody>{plan.map((p,i)=>{const cur=i===0,done=cur&&!!receipt,ready=cur&&!!source;return <tr key={p.id} className={cur?'is-current':''}>
   <td><strong>{cur&&live?live.name:p.operation}</strong>{cur&&<small>本单首道</small>}</td>
   <td>{p.workshop}</td>
   <td>{cur&&live?.quantity?.value!=null?`${live.quantity.value} ${p.uom}`:`${p.planned_qty} ${p.uom}`}</td>
   <td>{cur&&live?`${hm(live.start)} — ${hm(live.end)}`:`${hm(p.starts_at)} — ${hm(p.ends_at)}`}</td>
   <td>{gear[i]||'—'}</td>
   <td>{p.requiredMaterial?`6063铝棒 ${p.requiredMaterial} 千克`:'—'}</td>
   <td><span className={'start-tag '+(cur?(done?'is-done':ready?'is-ready':'is-todo'):'is-idle')}>{cur?(done?'已登记开工':ready?'已核对':'待核对'):'未开始'}</span></td>
  </tr>})}</tbody></table></div>
 <div className="start-prep"><p className="start-prep-head">开工前准备 · 6 项<span>{prep.filter(x=>x.ok).length}/6 已核对</span></p>
  <ul className="start-prep-list">{prep.map(x=><li key={x.k} className={x.ok?'is-ok':''}><span className="start-prep-k">{x.k}</span><span className="start-prep-v">{x.v}</span><span className="start-prep-s">{x.ok?'已核对':'待核对'}</span></li>)}</ul>
 </div>
 <p className="start-scope-note">工序与资源预约来自本单排程释放；现场状态以核对时的实际观察为准，未核项不计为可开工。</p>
 <a href="#dispatch-commitments">查看派工接收 →</a>
</section>
  </>}
  {tab==='route'&&<>
<div className="surface start-route"><div className="sources-section-heading"><div><h2>办理路线</h2><p>五步分工：前一步的完成标志，就是后一步的起点。</p></div><span className="sources-state">5 步</span></div>
<ol className="start-route-list">{route.map((r,i)=><li key={r.name}><span className="start-route-no">{i+1}</span><div><strong>{r.name}</strong><small>{r.role}</small><p>{r.done}</p></div></li>)}</ol></div>
<section className="surface start-chain" aria-label="本单六步后续接力"><div className="sources-section-heading"><div><h2>本单后续接力</h2><p>现场执行是第 1 步；后续各环节使用各自原件，完成不自动代替下一岗。</p></div><span className="sources-state">6 步</span></div><ol className="start-chain-list"><li className="is-current"><span>01</span><div><strong>现场执行</strong><small>本页 · 开工、阶段、结束、清占用</small></div></li><li><a href="#reporting"><span>02</span><div><strong>报工与纠正</strong><small>产量、耗料、劳动分别报</small></div></a></li><li><a href="#inspection"><span>03</span><div><strong>采样与检验</strong><small>实样、原值与复测选择</small></div></a></li><li><a href="#quality"><span>04</span><div><strong>处置与放行</strong><small>不合格按用途独立批准</small></div></a></li><li><a href="#inventory"><span>05</span><div><strong>领退与移位</strong><small>批次、库位与预约分别核</small></div></a></li><li><a href="#actual-observation"><span>06</span><div><strong>现场观察与交接</strong><small>异常、占用与班组交接</small></div></a></li></ol><p className="start-chain-note">各环节由对应责任岗办理；本页登记现场事实，不会自动完成报工、检验、质量放行、库存或交接。</p></section>
</>}
  {tab==='start'&&<><section id="production-first-start" className="surface"><div className="sources-section-heading"><h2>{receipt?'首次开工原件':source?'挤压准备开工':'核对本单现场安排'}</h2><span className="sources-state">{s.pending?'原开工结果待核':receipt?'首次开工已登记':s.receipts.length?'原开工已登记 · 当前读取待核':'待核现场实际条件'}</span></div>{receipt?<p>原开工记录岗：{receipt.recordedBy?.displayName||'姓名未提供'} · 原实际作业员工：{receipt.sourceBefore?.employee?.displayName||'姓名未提供'}。原开工时材料保管人：受领员工；当前在手与后续耗用另核。</p>:source?<p>记录岗：{source.actor?.displayName||'姓名待核'} · 实际作业员工：{source.employee?.displayName||'姓名待核'}。本单原受领的材料保管人：受领员工；开工不转移或耗用材料。</p>:<p>实际作业员工、记录岗与材料保管责任尚待核对；岗位视图不代人员身份或本单受领。</p>}<DesignTool title="开工当前条件与权限"><div className="ui-panel"><div className="ui-panel-head"><h2>{receipt?'核首次开工时条件（原件）':'核对本次现场条件与权限'}</h2><span>条件与权限</span></div><label>现场当前条件<select value={s.scenario} disabled={!!s.pending} onChange={e=>send({type:'CURRENT',scenario:e.target.value})}>{scenes.map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label><label>现场记录业务时点<input type="datetime-local" value={s.clock.slice(0,16)} disabled={!!s.pending} onChange={e=>send({type:'CURRENT',clock:e.target.value+':00+08:00'})}/></label>{[['canRead','读取本单现场与原开工回执'],['canStart','登记本单实际开工']].map(([k,n])=><label className="sources-confirm" key={k}><input type="checkbox" checked={s[k]} onChange={e=>send({type:'CURRENT',[k]:e.target.checked})}/>{n}</label>)}</div></DesignTool>
 {!s.canRead?<p className="sources-alert" role="status">当前无权读取现场与原执行，保留原编号与占用事实；恢复后核原回执，不重新开工。</p>:s.pending?<div className="sources-alert" role="status"><h3>本次开工结果尚未确定</h3><p>原编号 {s.pending.key}；请按此编号查询结果，核定前不要再次登记开工。</p><div className="sources-actions"><button className="button primary" onClick={()=>send({type:'QUERY',completed:true})}>查询原开工结果</button><DesignTool title="现场原结果查询分支"><button className="button" onClick={()=>send({type:'QUERY',completed:false})}>查原开工：仍未确定</button><button className="button primary" onClick={()=>send({type:'QUERY',completed:true})}>查原开工：取得确定回执</button></DesignTool></div></div> :receipt?<><p>原开始 {at(receipt.execution.startedAt)}，原实际作业员工见原件；原开工没有新增领料、报工或工资。后续阶段、结束与实际占用统一在下方办理。</p><OnDemandOriginal label="核本单首次开工原回执（保持原时点）" value={receipt} downloadName={'首次开工原件-'+receipt.id}><dl className="qsum"><div><dt>原开工回执</dt><dd>{receipt.id}</dd></div><div><dt>生产单 / 派工</dt><dd>{receipt.productionOrderId} / {receipt.assignmentId}</dd></div><div><dt>实际开始</dt><dd>{at(receipt.execution?.startedAt||receipt.business?.payload?.startedAt)}</dd></div><div><dt>实际作业员工</dt><dd>{receipt.sourceBefore?.employee?.displayName||'姓名未提供'}</dd></div><div><dt>记录人</dt><dd>{receipt.recordedBy?.displayName||'记录人未提供'}</dd></div><div><dt>实际占用</dt><dd>{(receipt.holds||[]).length} 项 · {(receipt.holds||[]).map(h=>receipt.sourceBefore?.resources?.find(r=>r.id===h.resourceId)?.name||h.resourceId).join('、')}</dd></div><div><dt>原编号</dt><dd>{receipt.key}</dd></div></dl></OnDemandOriginal></>:<>
 {read.status!=='ready'?<div className="sources-alert" role="status"><h3>开工前仍需处理</h3>{read.issues?.map(x=><p key={x}>{x}</p>)}<details className="start-task-detail"><summary><span><small>生产单与现场安排</small><strong>查看待核资料</strong></span><span>展开 ›</span></summary><div><p>当前无法确认本单完整现场安排，请按以下资料分别核对。</p><ul>{read.issues?.length?read.issues.map(x=><li key={x}>{x}</li>):<li>生产单、工序安排及现场条件待核。</li>}</ul><a href="#production-sources">查看生产来源</a><span> · </span><a href="#production-plan-intake">查看生产单排程</a></div></details><a className="button" href="#dispatch-commitments">回本单派工接收核原件</a></div>:<><dl className="facts sources-facts"><div><dt>本单安排</dt><dd>{source.assignment.name} · {source.assignment.quantity.value}支</dd></div><div><dt>原计划时段</dt><dd>{at(source.assignment.start)}—{at(source.assignment.end)}</dd></div><div><dt>当前实际员工</dt><dd>{source.employee.displayName} · 当班且挤压资格有效</dd></div><div><dt>实体模具</dt><dd>在机到位 · 原受领与观察已核</dd></div><div><dt>本工序实际材料</dt><dd>{source.custodyQuantity}千克 · 准确32根到位且用途有效</dd></div><div><dt>当前仓内库存</dt><dd>{source.warehouseQuantity}千克 · 开工不再扣库</dd></div></dl><div className="start-holds">{source.resources.map(r=><article key={r.id}><h3>{r.name}</h3><p>当前现场已确认空闲，完整活跃占用为0；本单原预约和资源片已核。</p><small>现场观察 {at(r.actualState.observedAt)}</small></article>)}</div><p>这是11月2日新读取的现场原件，不沿用10月26日冻结时的资格、材料到位或空闲认知。</p></>}
 <label>本次登记原因<textarea maxLength={2000} disabled={read.status!=='ready'} value={s.reason} onChange={e=>send({type:'CURRENT',reason:e.target.value})}/></label><div className="sources-actions"><button className="button" disabled={read.status!=='ready'} onClick={()=>send({type:'READ'})}>核本单完整现场原件</button></div><label className="sources-confirm"><input type="checkbox" checked={s.ack} disabled={!fresh||read.status!=='ready'||!s.canStart} onChange={e=>send({type:'ACK',value:e.target.checked})}/>确认按原现场证据登记准备开工；不发机器指令、不领料、不报工</label><div className="sources-actions"><button className="button primary" disabled={!fresh||!s.ack||!s.canStart||read.status!=='ready'} onClick={()=>send({type:'START'})}>登记本单实际准备开工</button><DesignTool title="现场原结果未知注入"><button className="button" disabled={!fresh||!s.ack||!s.canStart||read.status!=='ready'} onClick={()=>send({type:'START',unknown:true})}>开工后结果未知</button></DesignTool></div>{source&&<OnDemandOriginal label="核原派工资源片、当前现场与实际材料来源" value={source}/>}
 </>}{s.error&&<p className="sources-alert" role="alert">{s.error}</p>}</section></>}
 {tab==='work'&&<ExecutionStepper steps={steps} onStepClick={goStep} note="第 1 步在「开工与登记」页签，第 2—4 步在本页；点任一步可直达该区块。"/>}
 {tab==='work'&&(!receipt||!s.canRead||s.pending)&&<section className="surface work-blocked" aria-label="本段作业前置未齐"><div className="sources-section-heading"><div><h2>本段作业与占用交接 · 第 2—4 步</h2><p>阶段、暂停恢复、实际结束与逐项清空都登记在本单原执行上；前置未齐时这里没有可办理的原件。</p></div><span className="sources-state">{!receipt?'尚未登记开工':s.pending?'原开工结果待核':'当前读取受限'}</span></div>
  <div className="sources-alert" role="status"><h3>{!receipt?'先完成第 1 步：登记本单实际开工':s.pending?'先核原开工结果，再办第 2—4 步':'先恢复读取权限，再办第 2—4 步'}</h3><p>{!receipt?'本单还没有实际开工回执，阶段与占用没有归属的原执行编号；请回第 1 步核对现场并登记开工。':s.pending?'上一笔开工结果尚未确定，按原编号查询，不重复开工。':'当前无权读取本单阶段与占用原件，补齐权限后再登记。'}</p><div className="sources-actions"><button type="button" className="button primary" onClick={()=>goTab('start',!receipt?'production-start':'production-first-start')}>{!receipt?'去第 1 步核对并登记开工':'去核对原开工结果'}</button></div></div></section>}
 {tab==='work'&&receipt&&s.canRead&&!s.pending&&<ExecutionLifecycle start={receipt} state={lifecycle} dispatch={lifecycleDispatch}/>}</main>;
}
