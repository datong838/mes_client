// 旧副本 · 无运行时引用；活链以 inventoryVisual / reportingVisual 为准，改前请核对，勿改错文件。
// @ts-nocheck — 视觉稿移植（八十五节）
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import SameOrderReport from './SameOrderReport';
import React,{useState} from 'react';
import {useWorkspaceSnapshot,useWorkspaceReducer,useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {readProductionPlanIntake} from '../productionSources/productionPlanIntake';
import {initialOutputPlan,outputPlanReducer,outputPlanConditions,readSameOrderOutputPlan,confirmedOutputPlan} from './outputPlanModel';
import './outputPlan.css';
import {AiReviewPanel} from '../../../components/visualShared/AiReviewLink.jsx';
import WorkbenchActionBar from '../../../components/visualShared/WorkbenchActionBar.jsx';
import ExecutionStepper from '../../../components/visualShared/ExecutionStepper.jsx';
import OriginalFacts from '../../../components/visualShared/OriginalFacts.jsx';
function ReportPrepAiHint(){
 return <AiReviewPanel ws="outputPlan" group="production" role="班组长" note="来源变化或读取权限变化时需重新核对；建议随原文更新，采纳前不写入业务记录。"/>;
}
export default function SameOrderOutputPlan(){
 const production=useWorkspaceSnapshot('pln01-production-sources-v1'),intake=readProductionPlanIntake(production),order=intake.productionOrderId||'unavailable';
 if(intake.status!=='confirmed'||!intake.production?.complete)return <section className="surface report-section">
<ReportPrepAiHint/><h1>本单报工准备</h1><p role="status">尚未取得已发布生产单及完整工序。请先核对生产来源与发布回执。</p><dl className="report-missing-order"><div><dt>生产单</dt><dd>尚未取得</dd></div><div><dt>生产工序</dt><dd>尚未取得</dd></div><div><dt>报工数量</dt><dd>待核实际记录</dd></div></dl><details className="report-axis-note"><summary>查看独立报工对照摘要</summary><p>业务对照：原报工产出第一行60千克、第二行40千克，原耗料100千克。</p><p>此对照与当前生产单未关联；展开查看不会保存或提交报工。</p></details><a className="button" href="#production-sources">查看生产来源与发布回执</a></section>;
 return <OutputPlanTask key={order} production={production} intake={intake} order={order}/>;
}
function OutputPlanTask({production,intake,order}){
 const start=useWorkspaceSnapshot('pln04-execution:'+order),life=useWorkspaceSnapshot('pln05-execution-lifecycle:'+order);
 const[area,setArea]=useWorkspaceState('pln07-report-area:'+order,'definition');
 const[s,dispatch]=useWorkspaceReducer('pln06-output-plan:'+order,outputPlanReducer,initialOutputPlan),send=a=>dispatch({...a,production,start,life}),view=readSameOrderOutputPlan(production,start,life,s),receipt=confirmedOutputPlan(s),locked=!!s.pending||s.receipts.length>0;
 const reportSteps=[
  {no:1,label:'核并发布产出要求',hint:receipt?'要求第 '+(receipt.plan?.revisionNo||'—')+' 版已发布':'核工程批准、主产槽与完成算法',state:receipt?'done':'current',anchor:'output-definition',area:'definition'},
  {no:2,label:'登记实际产出、材料与工时',hint:receipt?'按真实执行与实测登记':'先发布产出要求',state:receipt?'current':'todo',anchor:'output-report',area:'report'},
  {no:3,label:'班组复核与更正',hint:receipt?'报工后交班组复核':'报工登记后进入复核',state:'todo',anchor:'output-report',area:'report'}];
 // 第 2—3 步在「实际报工」办理区里：先切办理区再定位，否则目标被 hidden 包住、点了没反应。
 const goStep=step=>{
  const to=id=>document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'});
  if(step.area==='report'&&!receipt){to('output-definition');return;}
  if(step.area&&step.area!==area){setArea(step.area);setTimeout(()=>to(step.anchor),80);return;}
  to(step.anchor);
 };
 return <main className="report-workspace output-plan-workspace"><ReportPrepAiHint/><header className="report-heading"><div><small>生产单报工 · 产出要求</small><h1>{area==='report'?'本单挤压报工':'挤压产出要求'}</h1></div><a className="button" href="#workbench">返回岗位工作台</a><DesignTool title="本单产出要求设计来源"><p>沿本会话原生产来源、执行与独立工程批准；业务资料，不连接正式MES。</p></DesignTool></header>
<WorkbenchActionBar title={receipt?'登记本单实际报工':'先核并发布本单产出要求'} description={receipt?'已发布的产出要求只定义应产什么；本次按真实执行、实测产出、在手材料和两段劳动登记实际发生。':'先核工程批准、主产槽、单位和完成算法，再发布要求版；要求版不等于实际产量。'} primary={{label:receipt?'去登记实际报工':'去核产出要求',onClick:()=>{const to=receipt?'report':'definition';setArea(to);setTimeout(()=>document.getElementById(to==='report'?'output-report':'output-definition')?.scrollIntoView({behavior:'smooth',block:'start'}),80);}}} upstream={{label:'现场执行',href:'#production'}} downstream={{label:'采样与检验',href:'#inspection'}} note="报工、质量检验、余料退库和工资分别办理；本页登记不自动生成可用库存或质量放行。"/><ExecutionStepper steps={reportSteps} onStepClick={goStep} title="本单报工与纠正" goal="先定应产什么，再按真实执行登记产出、材料与工时" note="要求版只定义应产什么；实际产出、耗料与劳动在本页登记，质量判定与工资另办。"/>
 <nav className="business-work-areas" aria-label="本单报工办理"><button type="button" aria-pressed={area==='definition'} onClick={()=>setArea('definition')}>产出要求</button><button type="button" aria-pressed={area==='report'} disabled={!receipt} onClick={()=>setArea('report')}>实际报工</button></nav>
 <section id="output-definition" hidden={area!=='definition'}><div className="ui-panel"><div className="ui-panel-head"><h2>输出要求与报工全程</h2><span>办理前 · 要求版 ≠ 实际产量</span></div><p className="ui-hint">工程岗核同工序完整产出槽、单位、完成算法、当前影响及独立批准，再发布要求版。现场岗沿真实执行、实测产出和在手材料报工。发布要求只定义“应产什么”，没有实际产出、耗料或劳动；质量、计划完成和工资分别办理。</p></div>
 <section className="surface report-section"><header><h2>本单挤压工序</h2><span>{s.pending?'原发布待核':receipt?'输出要求初版已发布':'待核输出要求'}</span></header><dl className="output-plan-facts"><div><dt>生产单</dt><dd>{intake.productionOrderId}</dd></div><div><dt>生产工序</dt><dd>挤压 · 原计划100支</dd></div><div><dt>来源生产回执</dt><dd>{intake.receiptId}</dd></div><div><dt>本次发布内容</dt><dd>主产要求与完成依据，不是实际产量</dd></div></dl>
 <DesignTool title="产出要求来源及权限"> <div className="ui-panel"><div className="ui-panel-head"><h2>{receipt?'核原发布依据与当前读取权限':'核本次来源与发布权限'}</h2><span>条件与权限</span></div><div className="output-plan-conditions"><label>当前发布条件<select value={s.scenario} disabled={locked} onChange={e=>send({type:'CURRENT',scenario:e.target.value})}>{Object.entries(outputPlanConditions).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><label><input type="checkbox" checked={s.canRead} onChange={e=>send({type:'CURRENT',canRead:e.target.checked})}/>读取本单要求与工程批准</label><label><input type="checkbox" checked={s.canWrite} onChange={e=>send({type:'CURRENT',canWrite:e.target.checked})}/>发布职责内输出要求</label>{s.canRead&&<p>本地工程批准覆盖本单挤压、6063规格第7版、100支主产和同单位完成算法。不是生产来源或排程批准，也不由员工生产资格推得。</p>}</div></div></DesignTool>
 {!s.canRead?<p role="status">当前读取受限，原要求、批准和发布编号保持，恢复读取后核原件。</p>:s.pending?<section role="status"><h3>原输出要求发布结果尚未确定</h3><p className="output-plan-id">原编号 {s.pending.key}</p><div className="report-actions"><button className="button" onClick={()=>send({type:'QUERY',completed:true})}>查询原产出要求发布结果</button><DesignTool title="产出要求原结果查询分支"><button className="button" onClick={()=>send({type:'QUERY'})}>查原发布：仍未确定</button><button className="button" onClick={()=>send({type:'QUERY',completed:true})}>查原发布：取得确定回执</button></DesignTool></div></section>:receipt?<><h3>已发布的挤压产出要求</h3><dl className="output-plan-facts"><div><dt>要求版本</dt><dd>第{receipt.plan.revisionNo}版 · {receipt.result.slotCount}项</dd></div><div><dt>主产要求</dt><dd>6063型材 · 100支</dd></div><div><dt>完成口径</dt><dd>主产驱动，同单位原量；重量另按实测</dd></div><div><dt>实际产出与耗用</dt><dd>本次未登记</dd></div></dl><p>本次只追加要求版；既有执行、原占用、库存、在手材料和原历史不改。没有生成实际报告、完成分量或工资。</p><details><summary>核原输出要求、逐槽身份与原发布回执</summary><OriginalFacts value={receipt}/><pre className="report-correction-code">{JSON.stringify(receipt,null,2)}</pre></details><div className="report-actions"><button className="button primary" onClick={()=>setArea('report')}>按本要求登记实际报工</button></div></>:<><h3>本次完整输出要求</h3><div className="output-plan-grid"><label>主产物料<output>6063型材 · 规格第7版</output></label><label>主产要求数量（支）<input disabled={locked} value={s.quantity} inputMode="decimal" onChange={e=>send({type:'CURRENT',quantity:e.target.value})}/></label><label>产出角色<output>主产 · 驱动计划完成</output></label><label>完成算法<output>已准主产同单位原量，不将重量或工时加成支数</output></label></div><p>本次独立批准只覆盖这项主产要求；副产、废料或共同完成槽须另取完整工程批准，不默认塞成0。本次没有独立重量目标，不用320千克领料反推产出重量。</p>
 {view.issues.length>0&&<div className="inline-note" role="status"><strong>本次发布需先处理</strong><ul>{view.issues.map(x=><li key={x}>{x}</li>)}</ul></div>}
 {view.source&&<><p className="inline-note">本次工程发布岗：{view.source.actor.name}。发布前须核独立工程批准与本岗职责。</p><details><summary>核独立工程批准、算法与完整影响</summary><p>独立工程审核岗批准后由文控发布（本页不写具体人）。首次定义，不改已发生事实；本会话原执行{view.source.existingLocalExecutions.length}项、原报告{view.source.existingReports.length}项、既有要求版{view.source.priorOutputPlans.length}项。此为本地指定完整范围，不代全企业实时服务。</p><pre className="report-correction-code">{JSON.stringify(view.source,null,2)}</pre></details></>}
 <label className="report-reason">本次发布原因<textarea disabled={locked} maxLength={2000} value={s.reason} onChange={e=>send({type:'CURRENT',reason:e.target.value})}/></label><div className="report-actions"><button className="button" disabled={view.status!=='ready'||!s.canWrite} onClick={()=>send({type:'READ'})}>核本单完整要求与独立批准</button></div><label className="report-check"><input type="checkbox" disabled={!s.read||locked} checked={s.ack} onChange={e=>send({type:'ACK',value:e.target.checked})}/>确认仅发布本工序完整输出要求；不登记产量、耗料、完成量或工时</label><div className="report-actions"><button className="button primary" disabled={!s.read||!s.ack||!s.canWrite} onClick={()=>send({type:'COMMIT'})}>发布本单挤压输出要求</button><DesignTool title="产出要求结果未知注入"><button className="button" disabled={!s.read||!s.ack||!s.canWrite} onClick={()=>send({type:'COMMIT',unknown:true})}>核对输出要求发布后未知</button></DesignTool></div></>}
 {s.error&&<p role="alert" className="report-error">{s.error}</p>}
 </section></section><section id="output-report" hidden={area!=='report'}>{!s.canRead&&<p role="status" className="inline-note">当前无权读取本单产出要求及实际报工原件。原编号与结果保持，恢复读取后核对。</p>}{receipt&&<SameOrderReport production={production} outputState={s} order={order}/>}</section></main>;
}
