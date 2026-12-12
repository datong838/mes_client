// @ts-nocheck — 视觉稿移植（八十五节）
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import React,{useState} from 'react';
import { useWorkspaceSnapshot, useWorkspaceState } from '../customerDemand/WorkspaceSession';
import {scheduleLines} from '../planningScheduling/scheduleScenarios';
import { readProductionPlanIntake } from './productionPlanIntake';
import ProductionPlanningPreparation from './ProductionPlanningPreparation';
import ScheduleBoard from '../planningScheduling/ScheduleBoard';
import {cases as dispatchExamples} from '../dispatchCommitmentsVisual/dispatchFixtures';
import './productionSources.css';
import './productionPlanIntake.css';
import OriginalFacts from '../../../components/visualShared/OriginalFacts';
const messages = {
  missing: ['本批还没有已发布的生产来源', '请从生产来源工作区核实已确认的发布结果；真库 39,035 张生产单全部是 draft，没有可接收的已发布来源。本页不会自行生成生产单。'],
  restricted: ['当前不能读取生产来源', '请联系权限责任岗恢复本次读取范围；原生产单和发布记录继续保留。'],
  pending: ['生产来源发布结果仍未知', '请返回生产来源，按原尝试查询确定回执；不能把未知结果排成待生产任务。'],
  unreleased: ['尚无已确认发布的生产单', '已保存来源草稿不代表已发布。先核本稿独立批准和原发布回执。'],
  incomplete: ['原发布结果与来源明细尚未核齐', '原回执、生产单或逐行来源未能准确对应。请交计划责任岗核清原件，不用其他工单补齐。'],
};
const unitName = unit => unit === 'DRILL-PLN01-UOM-PIECE' ? '支' : unit === 'DRILL-PLN01-UOM-KG' ? '千克' : '原单位记录';
export default function ProductionPlanIntakeWorkspace({planning=false}) {
  const productionSource=useWorkspaceSnapshot('pln01-production-sources-v1');
  const [selectedRowKey,setSelectedRowKey]=useState(null);
  const [selectedOperationId,setSelectedOperationId]=useState(null);
  const [selectedExampleId,setSelectedExampleId]=useState(null);
  // 页签只在 #planning（planning=true）启用；另一个入口 #production-plan-intake 保持原顺序平铺。
  const [tab,setTab]=useWorkspaceState('planning.tab.v1','board');
  const read = readProductionPlanIntake(productionSource);
  const showOrder=!planning||tab==='order';
  const showPrepare=!planning||tab==='prepare';
  // 摘要用排程台同一份数据算，避免页签上的数字和里面不一致。
  const boardLoad=scheduleLines.reduce((sum,line)=>sum+line.load,0);
  const boardBlocks=scheduleLines.reduce((sum,line)=>sum+(line.blocks?.length||0),0);
  return <main className={`sources-workspace intake-workspace${planning ? ' planning-mode' : ''}`}>
    <header className="sources-heading"><div><p className="sources-eyebrow">计划排程岗 · 生产单交接</p><h1>{planning?'生产单排程':'生产单排程接收'}</h1><p className="ui-hint">沿本批原发布回执核对生产单、来源分量和排程未齐条件。</p></div><DesignTool title="生产单排程接续来源"><p>沿本批生产来源发布回执读取；冻结、仿真、独立审核、释放共用原账本，不连接正式MES服务。</p><a className="button" href="?designReview=1&amp;planningReview=start#production-plan-intake" target="_blank" rel="noopener">从冻结前打开排程（新窗口）</a></DesignTool></header>
    {planning&&<nav className="planning-tabs" role="tablist" aria-label="排程三问">{[
      {id:'board',name:'排程台',sub:'今天多少活、哪条线满',meta:`${boardLoad}h · ${scheduleLines.length} 条线 · ${boardBlocks} 块`},
      {id:'order',name:'本单与工序',sub:'这张单是什么、工序到哪',meta:read.status==='confirmed'?`${read.rows.length} 行 · ${read.production?.operations?.length??0} 道`:'来源未齐'},
      {id:'prepare',name:'开工准备',sub:'六项备齐没有、能不能冻结',meta:'含冻结与最近结果'},
    ].map(t=><button key={t.id} type="button" role="tab" aria-selected={tab===t.id} className="planning-tab"
      onClick={()=>{setTab(t.id);document.querySelector('.planning-tabs')?.scrollIntoView({block:'start',behavior:'smooth'});}}>
      <strong>{t.name}</strong><span>{t.sub}</span><em>{t.meta}</em>
    </button>)}</nav>}
    {planning&&tab==='board'&&<ScheduleBoard/>}
    {read.status==='missing'&&<section className="surface intake-order" aria-label="排程任务明细"><h2>{planning?'排程任务明细':'生产工序案例'}</h2><p>本批没有可接收的已发布生产单（真库 39,035 张全为 draft、来源追溯 0 条），因此没有工序可列。</p><div className="sources-table-scroll"><table><thead><tr><th>工序</th><th>计划数量</th><th>计划时间</th><th>案例设备或资源</th></tr></thead><tbody>{dispatchExamples.normal.assignments.rows.map(task=><tr key={task.id}><td><button type="button" className="intake-operation-button" aria-pressed={(selectedExampleId||dispatchExamples.normal.assignments.rows[0]?.id)===task.id} onClick={()=>setSelectedExampleId(task.id)}>{task.operation}</button></td><td>{task.planned_qty} {task.uom}</td><td>{task.starts_at.replace('T',' ').slice(0,16)} — {task.ends_at.replace('T',' ').slice(11,16)}</td><td>{dispatchExamples.normal.assignmentResources.rows.filter(row=>row.assignment_id===task.id).map(row=>dispatchExamples.normal.resources.rows.find(resource=>resource.id===row.resource_id)?.name||'待核').join('、')||'待核'}</td></tr>)}</tbody></table></div>{(()=>{const task=dispatchExamples.normal.assignments.rows.find(row=>row.id===selectedExampleId)||dispatchExamples.normal.assignments.rows[0];if(!task)return null;const resources=dispatchExamples.normal.assignmentResources.rows.filter(row=>row.assignment_id===task.id).map(row=>dispatchExamples.normal.resources.rows.find(resource=>resource.id===row.resource_id)?.name||"待核");return <section className="intake-operation-detail" aria-live="polite"><div><small>所选工序</small><h3>{task.operation}</h3></div><dl><div><dt>计划数量</dt><dd>{task.planned_qty} {task.uom}</dd></div><div><dt>计划时间</dt><dd>{task.starts_at.replace("T"," ").slice(0,16)} — {task.ends_at.replace("T"," ").slice(0,16)}</dd></div><div><dt>计划资源</dt><dd>{resources.join("、")||"待核"}</dd></div></dl><p>资源实际状态仍需核对。</p></section>;})()}<p>状态：案例待核对。查看不会创建排程或资源预约；实际方案须在本单来源齐备后办理。</p></section>}
    {read.status !== 'confirmed' ? <section className="surface" role="status"><h2>{messages[read.status][0]}</h2><p>{messages[read.status][1]}</p><a className="button" href="#production-sources">返回生产来源</a></section> : <>
      {showOrder&&<>
      <section className="surface intake-order"><div className="sources-section-heading"><h2>已发布来源的生产单</h2><span className="sources-state">沿原生产来源回执接收</span></div><dl className="facts sources-facts"><div><dt>生产单号</dt><dd>{read.productionOrderId}</dd></div><div><dt>原发布回执</dt><dd>{read.receiptId}</dd></div><div><dt>原发布时刻</dt><dd>{read.releasedAt}</dd></div><div><dt>原来源行数</dt><dd>{read.rows.length} 行</dd></div></dl>
      <h3>本单原来源分量</h3><p className="intake-row-hint">选择来源行，查看本行数量与用途</p><div className="intake-source-list" aria-label="生产单来源行">{read.rows.map(row=><button type="button" key={row.key} aria-pressed={(selectedRowKey||read.rows[0]?.key)===row.key} onClick={()=>setSelectedRowKey(row.key)}><span><strong>{row.kind==='sales_order'?'客户订单':'备库'}</strong><small>来源行 {row.key}</small></span><b>{row.quantity.value} {unitName(row.quantity.uomId)}</b></button>)}</div>{(()=>{const row=read.rows.find(x=>x.key===selectedRowKey)||read.rows[0];return row&&<section className="intake-row-detail" aria-label="所选来源行详情"><h4>{row.kind==='sales_order'?'客户订单来源':'备库来源'}</h4><dl><div><dt>来源行编号</dt><dd>{row.key}</dd></div><div><dt>原数量</dt><dd>{row.quantity.value} {unitName(row.quantity.uomId)}</dd></div><div><dt>{row.kind==='sales_order'?'订单行':'备库目的'}</dt><dd>{row.kind==='sales_order'?row.orderLineId:row.stockReason}</dd></div><div><dt>订单分配</dt><dd>{row.kind==='sales_order'?row.orderAllocationId:'无订单分配'}</dd></div></dl></section>;})()}
      <p className="inline-note">本单各来源行保留原分量。独立计划支数和重量未随本次交接提供，不按来源数量补成重量，也不套用其他工单的排程。</p>
      <details className="sources-original"><summary>核对原来源与发布时工程引用</summary><dl className="facts sources-facts">{Object.entries({工厂:read.engineering.site,产品:read.engineering.item,规格:read.engineering.spec,路线:read.engineering.route,物料清单:read.engineering.bom}).map(([label,ref])=><div key={label}><dt>{label}</dt><dd>{ref?.id??'未取得'} · 原版本 {ref?.expectedVersion??'未知'}</dd></div>)}</dl><pre>{JSON.stringify({sourceDraftId:read.sourceDraftId,draftRevisionId:read.draftRevisionId,sourceSnapshotDigest:read.sourceSnapshotDigest,releaseKey:read.releaseKey,rows:read.rows},null,2)}</pre></details></section>
      {read.production.complete?<section className="surface intake-order intake-operations"><div className="sources-section-heading"><h2>本单已生成工序</h2><span className="sources-state">原发布时生成{read.production.operations.length}道</span></div><div className="sources-table-scroll"><table><thead><tr><th>顺序</th><th>生产工序</th><th>计划数量</th><th>前序工序</th></tr></thead><tbody>{read.production.operations.map((op,i)=><tr key={op.id}><td>第{i+1}道</td><td><button type="button" className="intake-operation-button" aria-pressed={(selectedOperationId||read.production.operations[0]?.id)===op.id} onClick={()=>setSelectedOperationId(op.id)}>{op.name}</button></td><td>{op.plannedQuantity.value} {unitName(op.plannedQuantity.uomId)}</td><td>{op.predecessorOperationIds.length?op.predecessorOperationIds.map(id=>read.production.operations.find(x=>x.id===id)?.name??'前序未核齐').join('、'):'无前序工序'}</td></tr>)}</tbody></table></div>{(()=>{const op=read.production.operations.find(x=>x.id===selectedOperationId)||read.production.operations[0];if(!op)return null;const index=read.production.operations.findIndex(x=>x.id===op.id);return <section className="intake-operation-detail" aria-label="所选生产工序详情"><div><small>生产工序 · 第{index+1}道</small><h3>{op.name}</h3></div><dl><div><dt>计划数量</dt><dd>{op.plannedQuantity.value} {unitName(op.plannedQuantity.uomId)}</dd></div><div><dt>前序工序</dt><dd>{op.predecessorOperationIds.length?op.predecessorOperationIds.map(id=>read.production.operations.find(x=>x.id===id)?.name??'前序未核齐').join('、'):'无前序工序'}</dd></div><div><dt>工序编号</dt><dd>{op.id}</dd></div></dl><p>查看工序不表示已经排程或开工。</p></section>;})()}<p className="inline-note">以上为这张生产单发布时生成的工序；订单与备库来源行另列，不代表工序数量。原发布回执不包含后续排程安排、资源预约或实际开工；本单排程办理结果见下方。</p><details className="sources-original"><summary>核对本单工序编号与原路线</summary><OriginalFacts value={read.production}/><pre>{JSON.stringify(read.production,null,2)}</pre></details></section>:<section className="surface" role="status"><h2>完整工序尚未核齐</h2><p>原发布未提供完整工序出生记录，或工序与本单原路线、数量、前后序未对应；保原发布，不在接收页补造工序。</p></section>}
      </>}
      {showPrepare&&<ProductionPlanningPreparation intake={read} productionSource={productionSource}/>}
    </>}
  </main>;
}
