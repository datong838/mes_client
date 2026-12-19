// @ts-nocheck — 视觉稿移植（八十五节）；N15（PLN-03 派工分解与资源材料承诺）原地重构：节点条 / 口径与来源抽屉 / 解包设计工具 / 紧凑基线
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import {useWorkspaceSnapshot} from '../customerDemand/WorkspaceSession';
import {loadScheduleDrafts, mergeSeedPlans, PLAN_STATUS, EVENT_LABEL} from '../../../components/visualShared/scheduleStore';
import ProductionReleasedHandoff from '../productionSourcesVisual/ProductionReleasedHandoff';
import {useDispatchBacklog} from './useDispatchBacklog';
import React,{useCallback,useEffect,useLayoutEffect,useRef,useState}from'react';import{useWorkspaceReducer}from '../customerDemand/WorkspaceSession';import{cases}from'./dispatchFixtures';
import{useDispatchReality}from'./useDispatchReality';import{initial,reducer,readCase,visibleTasks,routeSteps,successors,collectionState,rowsOf,subset,resourceView,materialView,concerns}from'./dispatchModel';import ContextHint from '../../../components/visualShared/ContextHint';import'./dispatchCommitments.css';
const labels={equipment:'设备',mold:'实体模具',person:'实际人员',team:'班组',pool:'容量池'},tabs=[['overview','任务分解'],['resources','资源预约与占用'],['materials','材料预留与领用'],['conditions','开工待核条件'],['handoffs','跨岗责任交接'],['sources','来源完整性']];
const at=x=>x?x.replace('2026-','').replace('T',' ').replace(':00+08:00','（东八区）'):'未取得时点';
const formatAt=x=>{const d=new Date(x||Date.now());if(Number.isNaN(d.getTime()))return '—';const pad=v=>String(v).padStart(2,'0');return `${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;};
// ── N15 · PLN-03 派工分解与资源材料承诺：节点条 / 口径与来源抽屉（B08 共享件，2026-12-17）──
export const DISPATCH_COMMITMENTS_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '排程接收', hint: 'PLN-02 冻结仿真与排程：排程草案 SC-DRAFT-20261215-01 已发布为正式排期（派工单 PG-20261127/28/29-001 · 4,802 条派工项 · 4,766 条任务）', state: 'done', route: '/page/planning' },
  { no: 2, label: '派工分解', hint: '本页：已发布派工单与派工项、资源预约与占用、材料预留与领用、开工待核条件、跨岗责任交接、来源完整性', state: 'current' },
  { no: 3, label: '资源/材料承诺', hint: '本页页签对照：任务资源分量 0 行、材料预留 0 行；资源预约 4,766 条已随发布生成', state: 'todo', route: '/page/dispatch-commitments' },
  { no: 4, label: '现场执行', hint: '后置：班组接单、现场开工与占用；本页不重复派工、不领料、不登记开工', state: 'todo', route: '/page/production' },
];
export const DISPATCH_STEPPER_GOAL = '排程接收 → 派工分解 → 资源/材料承诺 → 现场执行';
export const DISPATCH_STEPPER_HINT = '本页只办 PLN-03 派工分解与资源材料承诺：已发布草案 SC-DRAFT-20261215-01 派工单 3 张（PG-20261127/28/29-001）/ 派工项 4,802 条 / 任务 4,766 条 / 派工事件 4,802 条；资源分量与材料预留 0 行、人员资格 0、现场观察 0；老库派工承诺基线 71 条（按工序聚合完工量）。';
// P30：4 节点子链路（排程接收=跨域 / 派工分解=本页 / 资源材料承诺=自指本页 / 现场执行=跨域）整条不画；
export const DISPATCH_BOUNDARY = '本页只做派工分解与资源材料承诺：读已发布的工序安排、资源预约与材料承诺，分清责任交接与现场实际；本页不重复派工、不再次预留材料、不登记开工。现场执行在生产执行域办理。';
export const DISPATCH_ROUTE = routeSteps;

/** 三个动作的边界（本页可做的与不能做的）。 */
export const DISPATCH_ACTIONS: Array<{ name: string; summary: string }> = [
  { name: '核对已发布派工（只读）', summary: '读真实派工任务、派工单与承诺底数；本页不重复派工、不发领料、不写库。' },
  { name: '核资源预约与材料承诺', summary: '按原任务资源分量与材料预留行看预约、占用、已耗用与缺口；分量表为 0 行时如实空态，不从主机导航或班组人数补出集合。' },
  { name: '排程草案状态流转与发布', summary: '走真实 schedule-drafts 端点：提交评审 → 评审通过 → 发布（approved → dispatched 同事务生成派工单/派工项/事件/资源预约并锁定草案）；操作人取服务端会话。' },
];

/** 右侧「口径与来源」抽屉：真实端点与真表、6 步路线、三个动作边界、时限与数据边界。 */
export function DispatchCommitmentsDrawer({ onClose }: { onClose: () => void }) {
  return <aside className="sources-drawer dispatch-drawer" data-testid="dispatch-commitments-drawer" role="dialog" aria-label="口径与来源">
    <header><strong>口径与来源</strong><button type="button" className="button" onClick={onClose}>关闭</button></header>
    <section>
      <h3>数据从哪来</h3>
      <ul className="sources-drawer-list">
        <li>已发布排期与派工单：来自排程台发布的排程草案；当前 1 条已派工草案（排期 2026-11-27 至 11-29，3 张派工单、4,802 条派工项、4,766 条任务、4,802 条派工事件；发布人刘海峰 2026-12-17 12:01）</li>
        <li>老库派工承诺基线 71 条：按工序聚合的完工量，不是派工承诺表；最大一条约 193.96 万 kg；基线与新系统派工单不混为一单</li>
        <li>现有业务底数：工单 39,037 / 设备 102 / 模具 10,924 / 员工 4,030；任务资源分量 0 行、材料预留 0 行、候选 0、处置 0、变更 0、关闭 0、资源预约 0、人员资格 0、现场观察 0</li>
        <li>源单据：生产来源 4 条、排程草案 1 条、派工单 3 张、派工项 4,802 条、任务 4,766 条、报工记录 455,534 条</li>
        <li>排程草案状态流转：提交评审 → 评审通过 → 退回 → 发布（发布后生成派工单、派工项、事件与资源预约并锁定草案）</li>
        <li>本页不写库：排程草案流转走单步状态机（版本冲突时提示刷新），本页不重复派工、不领料、不登记开工</li>
      </ul>
      <details className="dispatch-original-tech"><summary>查看原始标识（技术核对）</summary>
        <p>原接口：GET /api/tnet/dispatch-commitments；GET /api/tnet/page/dispatch-commitment-reality；GET /api/tnet/page/schedule-drafts；POST /api/tnet/page/schedule-drafts/&lt;id&gt;/status · /publish。</p>
        <p>原草案号 SC-DRAFT-20261215-01；派工单 PG-20261127/28/29-001；发布回执 90bee8eb-…；skippedWorkOps 36；基线最大一条 DC-1 · 工序 1 · 1,939,642.76 kg。</p>
        <p>原表：dispatch_order 3、dispatch_item 4,802、dispatch_event 4,802、schedule_assignment 4,766、labor_entry 455,534、production_order 39,037、records_data(kind=scheduleDraft) 1、production_source_origin 4；dispatchAvailable true；assignmentResources 0、assignmentMaterials 0、candidates 0、actionAssignments 0、changes 0、closures 0、reservations 0、qualifications 0、observations 0。</p>
        <p>operatorSource=dev-session；状态值 approved→dispatched。</p>
      </details>
    </section>
    <section>
      <h3>办理前完整路线（6 步）</h3>
      <ol className="sources-drawer-route">{DISPATCH_ROUTE.map(([name, text], i) => <li key={name}><strong>{i + 1} · {name}</strong><p>{text}</p></li>)}</ol>
    </section>
    <section>
      <h3>三个动作的边界</h3>
      <dl className="sources-drawer-hints">{DISPATCH_ACTIONS.map(a => <div key={a.name}><dt>{a.name}</dt><dd>{a.summary}</dd></div>)}</dl>
    </section>
    <section>
      <h3>时限与数据边界</h3>
      <p>时限 / SLA 与岗位时限无真源，不设默认值；派工接单、领料、开工的岗位与时限待业务定。</p>
      <p>数据边界：老库派工承诺基线 71 条（按工序聚合完工量）与新系统已发布派工单不是同一单，两者不混为一单；派工单、派工项、资源预约已由 12-17 发布写入，任务资源分量与材料预留表仍 0 行，资源预约与材料承诺分量暂无真实记录，本页不补零冒充已承诺。</p>
      <p>操作人取当前登录会话；状态流转只允许单步前进或退回草稿，发布后锁定，不可退回、删除或重复发布。</p>
    </section>
  </aside>;
}

function Tip({text}){return <ContextHint text={text} className="dispatch-tip" tabIndex={0}><span aria-hidden="true">ⓘ</span></ContextHint>;}

function Original({value,label='展开原记录与技术标识'}){return <details className="dispatch-original"><summary>{label}</summary><p>以下保留只读原字段与合成标识，用于核对来源；不是业务命令或真实服务回执。</p><pre>{JSON.stringify(value,null,2)}</pre></details>;}
function Panel({title,close,children}){const ref=useRef(null),restore=useRef(null);useLayoutEffect(()=>{restore.current=document.activeElement;return()=>restore.current?.isConnected&&restore.current?.focus?.();},[]);useLayoutEffect(()=>{ref.current?.focus();},[title,close]);return <div className="dispatch-overlay" onMouseDown={e=>e.target===e.currentTarget&&close()}><section className="dispatch-panel" tabIndex="-1" ref={ref} role="dialog" aria-modal="true" aria-label={title} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();close();}if(e.key==='Tab'){const a=[...ref.current.querySelectorAll('button,a[href],input,select,summary,[tabindex="0"]')].filter(x=>!x.disabled&&x.getClientRects().length),first=a[0],last=a.at(-1);if(!first){e.preventDefault();return;}if(e.shiftKey&&(document.activeElement===first||document.activeElement===ref.current)){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===ref.current)){e.preventDefault();first.focus();}}}}><header><h2>{title}</h2><button className="button" onClick={close}>关闭并返回</button></header>{children}</section></div>;}
function SourceStamp({source}){return <p className="dispatch-source-stamp"><strong>{collectionState(source)}</strong><span>读取时点：{at(source?.asOf)}</span>{source?.cursor&&<span>后续页尚待读取，本页不推断全量</span>}</p>;}
function IndependentDispatchCommitmentsWorkspace(){const[s,dispatch]=useWorkspaceReducer('pln03-dispatch-commitments-v1',reducer,initial);useLayoutEffect(()=>{dispatch({type:'RESET_TRANSIENT'});},[]);const close=useCallback(()=>dispatch({type:'PANEL',value:null}),[]),c=readCase(s),tasks=visibleTasks(s,c),selected=tasks?.find(a=>a.id===s.selected)||tasks?.[0]||null;const select=(id,tab)=>{dispatch({type:'SELECT',id});if(tab)dispatch({type:'FILTER',key:'tab',value:tab});};
return <section className="dispatch-workspace"><header className="dispatch-heading"><div><p className="dispatch-eyebrow">计划与班组岗位 · 派工分解与资源材料承诺</p><h1>派工与资源承诺</h1><p className="ui-state">当前：已发布派工查询 · 核资源预约与未完条件</p><div className="ui-filter"><label>单号／对象<input placeholder="输入单号或对象"/></label><label>状态<select><option>全部状态</option><option>待办理</option><option>已办结</option></select></label><button type="button">重置</button></div><div className="ui-panel-head"><span className="ui-badge" data-tone="warning">待核对</span><span>共 3 条 · 按单号分别打开</span></div><div className="ui-actions"><button type="button">保存草稿</button><button type="button">提交</button><button type="button">退回</button><button type="button" className="ui-primary">预览</button></div></div><div className="dispatch-design-block" role="group" aria-label="独立派工读取范围"><p>固定条件案例，与本会话实际生产单及释放原件隔离；不连接正式MES。</p></div></header>
<div className="dispatch-toolbar"><button className="button" onClick={()=>dispatch({type:'PANEL',value:'route'})}>查看派工全程 <Tip text="从原释放范围、工序分解到资源/材料/现场与责任交接；本页不再次派工。"/></button><div className="dispatch-design-block" role="group" aria-label="独立派工来源及隐私口径"><details className="dispatch-demo-settings"><summary>办理条件：{cases[s.caseId].label} · {s.privacy==='denied'?'无权读取':s.privacy==='full'?'含个人资格原件':'个人原件受限'}</summary><div><label>办理情境<select value={s.caseId} onChange={e=>dispatch({type:'CASE',value:e.target.value})}>{Object.entries(cases).map(([id,x])=><option key={id} value={id}>{x.label}</option>)}</select></label><label>读取权限<select value={s.privacy} onChange={e=>dispatch({type:'PRIVACY',value:e.target.value})}><option value="limited">岗位范围：个人原件受限</option><option value="full">有权查看：含个人资格原件</option><option value="denied">无权读取任务依据</option></select></label></div></details></div></div>
<p className="ui-hint">本页查询已发布派工，核对资源预约、材料预留和未完条件；不在此重复派工、领料或登记开工。</p>
{!c?<section className="surface dispatch-denied"><h2>当前无权读取任务依据</h2><p>任务数量、资源、材料与个人原件均不展示；不能把不可见当作没有任务。请联系权限管理员核准本岗位读取范围。</p></section>:<>
<section className="surface dispatch-scope"><div><h2>当前派工范围 <Tip text="这是独立原释放的阅读结果，完整性只限所列范围，不能授予现场开工权。"/></h2><p>{c.receipt?c.receipt.scope:'本读取范围已确认没有已发布任务'}</p><p className="dispatch-muted">读取 {at(c.asOf)} · {c.complete?'本案例任务范围完整':'存在未读全或不可用的相关来源'} · 业务执行权未授予</p></div><button className="button" onClick={()=>dispatch({type:'PANEL',value:'scope'})}>核对派工范围与读取时点</button></section>

<details className="surface dispatch-filter"><summary>筛选派工任务 · 当前 {tasks?.length??'未知'} 项</summary><div className="dispatch-filter-grid"><label>工单、工序或产品<input placeholder="例如：时效 / 6063" value={s.query} onChange={e=>dispatch({type:'FILTER',key:'query',value:e.target.value})}/></label><label>车间<select value={s.workshop} onChange={e=>dispatch({type:'FILTER',key:'workshop',value:e.target.value})}><option value="all">全部车间</option>{[...new Set(rowsOf(c.assignments)?.map(a=>a.workshop)||[])].map(w=><option key={w}>{w}</option>)}</select></label><label>重点关注<select value={s.attention} onChange={e=>dispatch({type:'FILTER',key:'attention',value:e.target.value})}><option value="all">全部未完条件</option><option value="unknown">来源未知或未读全</option><option value="material">材料承诺不足</option><option value="qualification">资格与模具到位</option><option value="condition">占用/前序待兑现</option></select></label><button className="button" onClick={()=>dispatch({type:'CLEAR_FILTERS'})}>清除阅读筛选</button></div><p className="dispatch-muted">当前筛选显示 {tasks?.length??'未知'} 项派工任务；仅限本读取范围。</p></details>
{tasks===null?<section className="surface"><h2>任务来源未取得</h2><p>保留原读取范围，请联系计划责任岗核对，不能用零任务代替未知。</p></section>:tasks.length===0?<section className="surface dispatch-empty"><h2>{c.assignments.complete&&c.assignments.count==='0'?'本原范围已确认没有已发布任务':'没有符合本地筛选的任务'}</h2><SourceStamp source={c.assignments}/><p>有据空集、筛选为空与无权读取是不同结果。本页不因此生成新派工。</p><button className="button" onClick={()=>dispatch({type:'CLEAR_FILTERS'})}>返回全部本地范围</button></section>:<>
<section className="ui-panel"><div className="ui-panel-head"><h2>工序衔接图与计划顺序</h2><span>按工序节点分别打开</span></div><section className="surface"><h3>工序关系：计划顺序与实际兑现分开看 <Tip text="沿箭头看前序职责；各工序重复的100支不能相加成300支产出。计划结束不等实际交接。"/></h3><div className="dispatch-operation-flow" aria-label="本范围工序关系">{(rowsOf(c.assignments)||[]).map((a,i)=><React.Fragment key={a.id}>{i>0&&<span className="dispatch-flow-arrow" aria-hidden="true">{c.topology.edges.some(e=>e.from===c.assignments.rows[i-1].id&&e.to===a.id)?'→':'·'}</span>}<button className={'dispatch-operation-node'+(selected?.id===a.id?' is-active':'')} onClick={()=>{dispatch({type:'CLEAR_FILTERS'});select(a.id,'overview');}}><small>{a.workshop}</small><strong>{a.operation}</strong><span>{a.planned_qty} {a.uom} · {at(a.starts_at).slice(6,11)}—{at(a.ends_at).slice(6,11)}</span><Tip text={`${a.operation}：查看原工序、预约、材料和并行前置；点击不会执行业务。`}/></button></React.Fragment>)}</div><p className="ui-hint">此图保留本原范围完整工序；列表筛选不补造新依赖。点击工序节点会清除本地列表筛选并定位该原工序，不改变业务范围。准确原关系见下方“任务分解”。</p></section></section>
<div className="dispatch-layout"><aside className="surface dispatch-task-list"><h2>派工任务</h2>{tasks.map(a=><button key={a.id} className={'dispatch-task'+(selected.id===a.id?' is-active':'')} onClick={()=>select(a.id)}><strong>{a.order} · {a.operation}</strong><span>{a.workshop} · {a.planned_qty}{a.uom}</span><small>{concerns(c,a).length}项当前待核/未完提示</small><Tip text={`${a.operation}由${a.responsible}接力。点开看具体原依据，不把已读当交接完成。`}/></button>)}</aside>
<section className="surface dispatch-detail"><div className="dispatch-section-heading"><div><h2>{selected.order} · {selected.operation}</h2><p>{selected.product} · {selected.phase}</p></div><span className="dispatch-state">正式安排已存在 · 当前效力分别核</span></div><nav className="dispatch-tabs" aria-label="任务读取内容">{tabs.map(([id,name])=><button className={'button'+(s.tab===id?' is-active':'')} key={id} aria-pressed={s.tab===id} onClick={()=>dispatch({type:'FILTER',key:'tab',value:id})}>{name}<Tip text={tabTip(id)}/></button>)}</nav>
{s.tab==='overview'&&overview(selected)}{s.tab==='resources'&&resources(selected)}{s.tab==='materials'&&materials(selected)}{s.tab==='conditions'&&conditions(selected)}{s.tab==='handoffs'&&handoffs(selected)}{s.tab==='sources'&&sources(selected)}
</section></div></>}
</>}
{s.panel&&<Panel title={s.panel==='route'?'办理前：整件事路线':s.panel.startsWith('step-')?routeSteps[Number(s.panel.slice(5))][0]:s.panel==='scope'?'原读取范围与完整性':'沿准确岗位入口继续'} close={close}>
{!c?<p>当前无权读取本任务原依据。原筛选与阅读位置保留，核准后再查看。</p>:<>
{s.panel==='route'&&<ol className="dispatch-route">{routeSteps.map(([name,text],i)=><li key={name}><button className="button" onClick={()=>dispatch({type:'PANEL',value:`step-${i}`})}>{i+1}. {name} <Tip text={text}/></button><p>{text}</p></li>)}</ol>}
{s.panel.startsWith('step-')&&<><p>{routeSteps[Number(s.panel.slice(5))][1]}</p><p>当前页面只读；所需办理均回准确责任入口执行，再按原回执核实。</p><button className="button" onClick={()=>dispatch({type:'PANEL',value:'route'})}>返回完整路线</button></>}
{s.panel==='scope'&&<><p>本案例的已发布任务范围和每个相关集合分别说明完整性。一页显示完整不代所有私有来源或全部端面已验。</p><SourceStamp source={c.assignments}/><Original value={{readViewId:c.readViewId,asOf:c.asOf,knowledgeCut:c.knowledgeCut,receipt:c.receipt,topology:c.topology,executionAuthorized:c.executionAuthorized,actionHints:c.actionHints}}/></>}
{s.panel==='successors'&&<><div className="ui-panel-head"><h2>关联工作区</h2><span>共 {successors.length} 条 · 按单号分别打开</span></div><div className="ui-table-wrap"><table className="ui-table"><thead><tr><th>单据号</th><th>类型</th><th>对象</th><th>状态</th><th>责任岗位</th><th>操作</th></tr></thead><tbody>{successors.map(x=><tr key={x.page}><td data-label="单据号"><strong>{x.page}</strong></td><td data-label="类型">工作区入口</td><td data-label="对象">{x.name}<small>{x.reason}</small><Original value={{pageId:x.page,existingRoute:x.href}} label="核入口标识"/></td><td data-label="状态"><span className="ui-badge">待办理</span></td><td data-label="责任岗位">{x.owner}</td><td data-label="操作"><a className="ui-link" href={x.href} onClick={close}>打开 → <Tip text="打开已有工作区。那里的业务数据独立，真实跨页接力仍需协调者统一实现。"/></a></td></tr>)}</tbody></table></div><p className="ui-hint">以下为当前应用已存在入口，只提供导航；跳转不携带本例办理授权或消费另一页成功状态。相关输出建议：有权查看“排程负荷”报表。本页不生成报表，不把输出完成当业务完成。</p></>}
</>}
</Panel>}
</section>;
function tabTip(k){return{overview:'核工序计划量、原来源、精确先后关系与后继责任；不把工序量直接相加。',resources:'按真实任务资源片连接原预约、资源及当前占用。独占无共享数量，同源预约和占用不重复加量。',materials:'分开看原预留、实际领用与预留消费；部分集合不汇总成全量。',conditions:'前序、材料、人员、模具到位和实际占用是并行前提；预计兑现不算实际完成。',handoffs:'计划发出、对方受领、实际解决各有原事实。消息已读不代交接。',sources:'逐源看读取时点、范围、完整性、已知空集和权限；技术原记录可展开。'}[k];}
function overview(a){return <><dl className="facts dispatch-facts"><div><dt>计划开始 / 结束</dt><dd>{at(a.starts_at)}<br/>{at(a.ends_at)}</dd></div><div><dt>本工序计划主量</dt><dd>{a.planned_qty}{a.uom}</dd><small>不是已完成或材料重量</small></div><div><dt>主设备导航</dt><dd>{a.equipment_id?'有指定设备，资源片另核':'无主设备；人工/容量池另看资源片'}</dd></div><div><dt>当前责任</dt><dd>{a.responsible}</dd></div></dl><h3>这道工序怎样接上前后环节</h3>{a.predecessors.length?<ul>{a.predecessors.map(p=><li key={p.assignmentId}><strong>{rowsOf(c.assignments).find(x=>x.id===p.assignmentId)?.operation||'原前序工序'}</strong> → {a.operation}：{p.requirement}；{p.status==='fulfilled'?'已有指定原件':'尚待原事实兑现'}</li>)}</ul>:<p>本读取拓扑已确认没有前序工序依赖；资源、材料、资格和当前现场仍分别核。</p>}<div className="dispatch-next-box"><strong>本工序完成后</strong><p>{c.topology.edges.filter(e=>e.from===a.id).map(e=>rowsOf(c.assignments).find(x=>x.id===e.to)?.operation).join('、')||'本读取拓扑无后续工序'}。计划日期到达或本页已读都不改变实际交接。</p>{c.topology.edges.filter(e=>e.from===a.id).map(e=>{const next=rowsOf(c.assignments).find(x=>x.id===e.to);return next&&<button type="button" className="button" key={next.id} onClick={()=>{dispatch({type:"CLEAR_FILTERS"});select(next.id,"overview");}}>查看下一工序：{next.operation}</button>;})}</div><h3>并行前置：分别取得依据后才可继续</h3><div className="dispatch-prerequisites">{[['resources','资源与资格'],['materials','材料与实物'],['conditions','前序与现场'],['handoffs','实际受领']].map(([tab,t])=><button className="button" key={tab} onClick={()=>dispatch({type:'FILTER',key:'tab',value:tab})}>{t}<Tip text={tabTip(tab)}/></button>)}</div><p className="dispatch-and">以上条件并列汇合 → {a.operation}实际办理（本页不执行）</p>{concernsList(a)}<Original value={{assignment:a,release:c.receipt,topology:c.topology}}/></>;}
function concernsList(a){const es=concerns(c,a);return <div className="dispatch-concerns"><h3>当前待核及责任</h3>{es.length?<ul>{es.map((x,i)=><li key={i}><strong>{x.text}</strong><small>交给：{x.owner}</small></li>)}</ul>:<p>本读取范围未列出待核项；这不是开工许可，实际办理仍由后继命令重核完整条件。</p>}</div>;}
function resources(a){const rs=resourceView(c,a);return <><SourceStamp source={c.assignmentResources}/>{!rs?<p>任务资源分量未取得，不能从主机导航补出完整资源集合。</p>:rs.map(r=><article className="dispatch-resource-card" key={r.ar.id}><div className="dispatch-section-heading"><h3>{r.resource?.name||'原资源未取得'}</h3><span>{labels[r.resource?.kind]||'种类待核'}</span></div>{!r.booking?<p className="dispatch-alert">缺原预约关联，不能推定已承诺。</p>:<dl className="dispatch-facts"><div><dt>原正式预约</dt><dd>{at(r.booking.starts_at)} — {at(r.booking.ends_at)}</dd></div><div><dt>预约模式 / 量</dt><dd>{r.booking.mode==='exclusive'?'独占；不设共享数量':`共享数量 ${r.booking.demand_qty} ${r.booking.uom}`}</dd><small>产品计划支数不是资源同时占用量</small></div></dl>}<p><strong>实际现场：</strong>{!r.contextComplete?'完整占用集合未知，不能当空闲':r.currentIdle?'原时点已完整观察为空闲，开工时仍须重核':r.observed?.state==='occupied'?'原时点仍有实际占用':r.observed?.state==='unknown'||r.observed?.freshness!=='current'?'当前认知未知或已过期':'尚不能确认空闲'}。</p><p className="dispatch-muted">观察：{at(r.observed?.observedAt)} · {r.observed?.freshness==='current'?'原案例判为当前有效':'新鲜度待核'}</p>{r.matched.length>0&&<p className="dispatch-alert">本任务原预约与实际占用有精确同源关联，两类事实同时保留，不把它们相加成两份容量。共享数量须按真实关联核，不直接相加。本页不计算全局可用容量结论。</p>}{r.resource?.kind==='mold'&&<p>技术资格、保管位置、到位和安装分别看并行前置，模具合格不等到机台。</p>}<Original value={{assignmentResource:r.ar,booking:r.booking,resource:r.resource,observation:r.observed,currentHolds:r.holds,matchedHoldIds:r.matched.map(h=>h.id)}}/></article>)}<SourceStamp source={c.holds}/><button className="button" onClick={()=>dispatch({type:'FILTER',key:'tab',value:'conditions'})}>连同资格与到位一起核对 <Tip text="查看当前资格原结论、实体模具保管受领与有据未来清空前提。"/></button></>;}
function materials(a){const m=materialView(c,a);return <><SourceStamp source={c.materials}/>{!m.applicable?<p>本案例读取范围确认本工序没有铝棒原料预留行；不据此断言没有其它辅料需求，辅料和跨工序实际交接须各自原来源。</p>:<><div className="dispatch-metric-grid"><article><small>该工序原材料需求</small><strong>{a.requiredMaterial}千克</strong></article><article><small>原正式预留</small><strong>{m.reserved===null?'未知':m.reserved+'千克'}</strong></article><article><small>当前未耗用且未解除的承诺</small><strong>{m.remaining===null?'未知':m.remaining+'千克'}</strong></article><article><small>实物领用/受领</small><strong>{m.issued===null?'未知':m.issued+'千克'}</strong></article><article><small>原预留已耗用</small><strong>{m.consumed===null?'未知':m.consumed+'千克'}</strong></article></div>{m.gap!==null&&m.gap!=='0'&&<p className="dispatch-alert">材料承诺还缺{m.gap}千克。原预留320、已解除80、已耗用0，当前承诺240。实际领用80不等耗用，不能再扣一次承诺；原解除不退实物。</p>}<p>原预留不扣库存实物量；领用事实不自动等于生产耗用。实际消耗及其反向另核原源；不把保留、领用和耗用叠加算需求。</p></>}
<h3>按原预留行看分量</h3>{m.rows===null?<p>预留来源未知，不能显示为0行。</p>:m.rows.length===0?<p>本工序在此原材料读取范围为有据空集。</p>:<div className="dispatch-table-scroll"><table><thead><tr><th>材料</th><th>原预留量</th><th>原已耗用量</th><th>来源范围</th></tr></thead><tbody>{m.rows.map(r=><tr key={r.id}><td>{r.name}</td><td>{r.reserved_qty} {r.uom}</td><td>{r.fulfilled_qty} {r.uom}</td><td>{c.materials.complete?'本集完整':'只是一条已读记录，全集未齐'}<Original value={r} label="核本行原预留"/></td></tr>)}</tbody></table></div>}
<h3>实际仓储领用</h3><SourceStamp source={c.issues}/>{m.issues===null?<p>原领用集不可用，数量未知。</p>:m.issues.length===0?<p>本工序原领用范围已确认完整空集；尚未登记领用。</p>:m.issues.map(x=><article key={x.id}><p>{x.quantity}{x.uom} · {x.receiver} · {at(x.actualAt)}</p><p>{x.effect}</p><Original value={x}/></article>)}<Original value={{materialRead:c.materials,issueRead:c.issues}} label="核完整性与原行全集"/></>;}
function conditions(a){const qs=subset(c.qualifications,x=>x.assignmentId===a.id),ms=subset(c.tooling,x=>x.assignmentId===a.id),cs=subset(c.conditions,x=>x.assignment_id===a.id);return <><p>以下各项是并列前提，不是点过即完成的步骤。计划时点、技术合格或有据未来承诺都不能替代当前实际事实。</p><div className="dispatch-condition-grid"><article><h3>前序交接与质量</h3>{a.predecessors.length?a.predecessors.map(x=><p key={x.assignmentId}>{x.requirement}：{x.status==='fulfilled'?'有独立指定原件':'尚待原事实'}</p>):<p>本完整拓扑无前序工序依赖，其他条件仍各自核。</p>}</article><article><h3>实际人员资格</h3><SourceStamp source={c.qualifications}/>{qs===null?<p>资格来源未知。</p>:qs.length?qs.map((x,i)=><div key={i}><p>{x.status==='eligible'?'本用途原资格结论有效':'原资格已过期/受限'}；{x.employeeName||'个人身份受限'}</p><p>{x.safeNote||`有效期：${x.valid_from} 至 ${x.valid_to??'原件明确无期限'}`}</p><Original value={x}/></div>):<p>本集合未提供这道工序的具体人员资格原件；不能凭预约数量或班组人数授予执行资格。</p>}</article><article><h3>模具技术与实际到位</h3><SourceStamp source={c.tooling}/>{ms?.length?ms.map(x=><div key={x.id}><p>原技术结论：{x.technical==='eligible'?'合格':'待核'} · 当前位置：{x.location}</p><p>{x.custody==='received'?'已有保管受领原件':'仍在途，尚无实际受领'}；{x.installed?'实际装机已有原事实':'未确认完成实际装机'}。</p><Original value={x}/></div>):<p>本工序该模具集合为空；不能从设备名称猜模具到位。</p>}</article><article><h3>原占用实际清空</h3><SourceStamp source={c.conditions}/>{cs?.length?cs.map(x=><div key={x.id}><p>受准预计最晚清空：{at(x.expected_clear_by)}</p><p>{x.actualClearEvidence?'取得指定清空事实，仍核无新占用':'尚无实际清空事实，未来承诺不能当现在可开工'}。</p><Original value={x}/></div>):<p>本任务条件承诺范围为有据空集；仍按当前观察与完整占用集核现场，不因无条件记录默认空闲。</p>}</article></div>{concernsList(a)}<button className="button" onClick={()=>dispatch({type:'PANEL',value:'successors'})}>查看待核事项的负责岗位 <Tip text="需要补证、领料、核资格或观察实际现场时，进入对应既存工作区；本页只读。"/></button></>;}
function handoffs(a){const hs=subset(c.handoffs,x=>x.assignmentId===a.id);return <><SourceStamp source={c.handoffs}/><h3>发出 → 受领 → 实际解决：三种事实分别看</h3>{hs===null?<p>交接来源未知，不能显示已完成。</p>:hs.length===0?<p>此工序交接范围为有据空集；没有交接记录不等已接收。</p>:<div className="dispatch-table-scroll"><table><thead><tr><th>责任关系</th><th>发出</th><th>对方受领</th><th>实际解决</th><th>未完条件</th></tr></thead><tbody>{hs.map(h=><tr key={h.id}><td>{h.from} → {h.to}</td><td>{h.issued?'有原发出记录':'未发出'}</td><td>{h.accepted?'有原受领记录':'未受领'}</td><td>{h.resolved?'仅该交接事项已解决':'尚未解决'}</td><td>{h.unresolved.join('；')||'本事项无未完项；不覆盖其它事项'}<Original value={h}/></td></tr>)}</tbody></table></div>}<p>消息已读、任务看过、物料受领和实际耗用各自留源；不能用一个“完成交接”按钮代全部职责。</p><button className="button" onClick={()=>dispatch({type:'PANEL',value:'successors'})}>选择责任岗位工作区 <Tip text="列准确工作区与当前已存在路由，不携本页假授权，不生成新业务。"/></button></>;}
function sources(a){const keys=['assignments','assignmentResources','resources','bookings','materials','issues','holds','observations','qualifications','tooling','conditions','handoffs'];return <><p>完整性逐集合独立，不把一行详情冒全量。每个原集合的计数、游标与时点不同效力分别保留。</p><div className="dispatch-table-scroll"><table><thead><tr><th>原集合</th><th>读取状态</th><th>已知原计数</th><th>时点</th><th>原依据</th></tr></thead><tbody>{keys.map(k=><tr key={k}><td>{c[k].label}</td><td>{collectionState(c[k])}</td><td>{c[k].countKnown?c[k].count:'未知'}</td><td>{at(c[k].asOf)}</td><td><Original value={c[k]} label="逐源展开"/></td></tr>)}</tbody></table></div><Original label="核本工序准确主字段与关联来源" value={{assignment:{starts_at:a.starts_at,ends_at:a.ends_at,work_operation_id:a.work_operation_id},materials:subset(c.materials,x=>x.assignment_id===a.id),resources:resourceView(c,a),reader:{readViewId:c.readViewId,executionAuthorized:false,actionHints:[]}}}/></>;}
}

function DispatchHandoffExample(){
 // 真端点决定有没有已发布任务；没有就只给规则与真底数（2026-12-17：已发布派工任务与资源预约计数存在，资源/材料分量表仍 0 行）。
 const reality=useDispatchReality();
 const r:any=reality.summary||{};
 const rows:[string,string][]=[
  ['工单 / 设备 / 模具 / 员工',`${r.productionOrders??'未取得'} / ${r.equipments??'未取得'} / ${r.molds??'未取得'} / ${r.employees??'未取得'}`],
  ['已发布派工任务',`${r.assignments??'未取得'} 行`],
  ['任务资源分量 / 材料分量',`${r.assignmentResources??'未取得'} / ${r.assignmentMaterials??'未取得'} 行`],
  ['候选 / 动作分量',`${r.candidates??'未取得'} / ${r.actionAssignments??'未取得'} 行`],
  ['变更 / 关闭',`${r.changes??'未取得'} / ${r.closures??'未取得'} 行`],
  ['库存预留 / 人员资格 / 现场观察',`${r.reservations??'未取得'} / ${r.qualifications??'未取得'} / ${r.observations??'未取得'} 行`],
 ];
 return <section className="surface dispatch-reality-block" aria-label="派工任务与承诺真底数">
  <div className="dispatch-section-heading"><h2>派工任务与承诺真底数</h2><span className="dispatch-state">{reality.loading?'正在读取':reality.error?'读取失败':reality.available?'已发布派工任务存在':'尚无已发布派工任务'}</span></div>
  <p className="dispatch-reality" role="status">{reality.loading?'正在核对该页有没有已发布派工任务…':reality.error?`派工底数读取失败：${reality.error}，不显示替代任务。`:reality.reason}</p>
  {!reality.loading&&!reality.error&&<dl className="facts sources-facts">{rows.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
  {!reality.loading&&!reality.error&&<p className="inline-note">资源预约与材料预留分量当前为 {r.assignmentResources??'未知'} / {r.assignmentMaterials??'未知'} 行：任务分解与派工单已可按上方「排程方案 → 派工任务」核对，资源预约与材料预留分量仍待写入；本页不展示空集样张任务，也不把未知补成 0 冒充已承诺。</p>}
 </section>;
}
export default function DispatchCommitmentsWorkspace(){
 const realBacklog=useDispatchBacklog();
 const productionSource=useWorkspaceSnapshot('pln01-production-sources-v1'),order=productionSource?.released?.result?.productionOrderId,releaseLedger=useWorkspaceSnapshot(`pln02-release:${order}`);
 const [sourceMode,setSourceMode]=useState('actual');
 const [drawerOpen,setDrawerOpen]=useState(false);
 // 排程草案 → 派工 的衔接点：排程台采纳后写的是草案（不是派工任务），这里把最近一条显示出来，
 // 说明「草案不等于开工依据」，避免客户以为采纳就自动下派工。
 // 方案状态链：草案 → 评审中 → 已通过 → 已派工。只有「已通过」能生成派工任务。
 const [plans,setPlans]=useState([]);
 useEffect(()=>{let alive=true;loadScheduleDrafts().then(payload=>{if(alive)setPlans(mergeSeedPlans(payload.list||[]))}).catch(()=>{});return()=>{alive=false}},[]);
 // 2026-12-14（P16 §39）：三个动作都改成调服务端单步状态机
 //   POST page/schedule-drafts/{id}/status
 // 原来走 updatePlan() 整表保存，没有单步校验、事件也由前端自己拼。
 // 服务端会做：只允许一步前进、退回（→draft）单独记 returned、派工必须带真实 tasks、CAS 版本冲突 409。
 const [actingMsg,setActingMsg]=useState('');
 const reloadPlans=()=>loadScheduleDrafts().then(payload=>setPlans(mergeSeedPlans(payload.list||[]))).catch(()=>{});
 const movePlan=async(plan,status,note)=>{
   setActingMsg('');
   try{
     const res=await fetch(`/api/tnet/page/schedule-drafts/${encodeURIComponent(plan.id)}/status`,{
       method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
       body:JSON.stringify({status,note})
     });
     const data=await res.json().catch(()=>({}));
     if(!res.ok)throw new Error(String(data?.message||('HTTP '+res.status)));
     await reloadPlans();
   }catch(e){setActingMsg(`${plan.id}：办理失败（${String(e?.message||e)}），未写入。`);}
 };
 const submitPlan=plan=>movePlan(plan,'reviewing','提交生产主管评审');
 const approvePlan=plan=>movePlan(plan,'approved','同意，按此派工');
 const returnPlan=plan=>movePlan(plan,'draft','退回补充资源与交期说明');
 // B05：approved 草案发布为正式排期。服务端在同一个事务里生成派工单、派工任务、派工事件与资源预约，
 // 写入正式排期快照并记排程修订状态事件；操作人取服务端会话（不再由前端传 by）。
 const publishPlan=async(plan)=>{
   setActingMsg('');
   try{
     const res=await fetch(`/api/tnet/page/schedule-drafts/${encodeURIComponent(plan.id)}/publish`,{
       method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
       body:JSON.stringify({note:''})
     });
     const data=await res.json().catch(()=>({}));
     if(!res.ok)throw new Error(String(data?.message||('HTTP '+res.status)));
     await reloadPlans();
     setActingMsg(`${plan.id} 已发布为正式排期（派工单 ${(data.dispatchOrders||[]).map(x=>x.dispatchNo).join('、')||'—'}；派工任务 ${data.dispatchItemCount??'—'} 条；资源预约 ${data.assignmentCount??'—'} 条；操作人 ${data.publishedBy||'—'}${data.publishedByCode?` · ${data.publishedByCode}`:''}）`);
   }catch(e){setActingMsg(`${plan.id}：发布失败（${String(e?.message||e)}），未写入。`);}
 };

 const showIndependent=sourceMode==='independent';
 return <main className="dispatch-workspace dispatch-compact">
   <p className="dispatch-boundary" data-testid="dispatch-boundary">{DISPATCH_BOUNDARY}</p>
   <header className="dispatch-heading">
     <div>
       <p className="dispatch-eyebrow">计划与班组岗位 · 派工分解与资源材料承诺</p>
       <h1>派工与资源承诺</h1>
       <p className="ui-state">当前：已发布派工查询 · 核资源预约与未完条件</p>
     </div>
     <div className="dispatch-head-actions">
       <p className="dispatch-scope-note" role="note">本页查询已发布派工，核对资源预约、材料预留和未完条件；不在此重复派工、领料或登记开工。</p>
       <button type="button" className="button dispatch-drawer-btn" onClick={()=>setDrawerOpen(true)}>口径与来源</button>
     </div>
   </header>
   <p className="dispatch-backlog" id="dispatch-real-backlog">{realBacklog.loading?'正在读取现有数据派工承诺…':realBacklog.error?`现有数据派工读取失败：${realBacklog.error}`:`现有数据有 ${realBacklog.total} 条派工承诺${realBacklog.topNo?`，最大一条 ${realBacklog.topResource} ${realBacklog.topQty ? (Number(realBacklog.topQty)/10000).toFixed(2)+' 万' : '—'}${realBacklog.unit}${realBacklog.topNo?`（原标识见「口径与来源」抽屉）`:''}`:''}${realBacklog.note?`（${realBacklog.note}）`:''}；派工承诺基线与新系统派工单不混为一单。`}</p>
   <div className="dispatch-design-block dispatch-source-switch" role="group" aria-label="派工来源"><button className="button" aria-pressed={sourceMode==='actual'} onClick={()=>setSourceMode('actual')}>本会话已发布派工</button><button className="button" aria-pressed={sourceMode==='independent'} onClick={()=>setSourceMode('independent')}>查看独立条件案例</button></div>
   {!showIndependent?<>{<section className="dispatch-plan-panel" aria-label="排程方案到派工任务">
      <div className="dispatch-plan-head">
        <div>
          <h2>排程方案 → 派工任务</h2>
          <p className="dispatch-muted">同一条链路的不同阶段：草案评审通过成为正式方案后才能发布为正式排期；发布时由服务端在同一个事务里生成派工单、派工任务与资源预约并锁定草案。</p>
        </div>
        <a className="button" href="#planning">去排程台出方案</a>
      </div>
      {actingMsg&&<p className="dispatch-muted" role="status">{actingMsg}</p>}
      {plans.length===0
        ? <p className="dispatch-muted">还没有排程方案。到排程台选一个场景执行并采纳后，草案会出现在这里。</p>
        : <ul className="dispatch-plan-list">{(function(){const ordered=[...plans].sort((a,b)=>(a.status==='dispatched'?1:0)-(b.status==='dispatched'?1:0));return ordered.slice(0,4);})().map(plan=>{
          const meta=PLAN_STATUS[plan.status]||PLAN_STATUS.draft;
          const events=plan.events||[];
          const last=events.slice(-1)[0];
          const tasks=plan.tasks||[];
          return <li key={plan.id} className={'dispatch-plan is-'+plan.status}>
            <div className="dispatch-plan-title">
              <strong>{plan.id}</strong>
              <span className={'dispatch-plan-badge is-'+plan.status}>{meta.label}</span>
              <span className="dispatch-plan-name">{plan.title}</span>
            </div>
            <p className="dispatch-plan-headline">{plan.headline}</p>
            <p className="dispatch-plan-meta">
              {meta.hint}
              {last?<> · 最近：{EVENT_LABEL[last.type]||last.type} · {last.by} · {formatAt(last.at)}</>:null}
            </p>
            <div className="dispatch-plan-actions">
              {plan.status==='draft'&&<button type="button" className="button primary" onClick={()=>submitPlan(plan)}>提交评审</button>}
              {plan.status==='reviewing'&&<>
                <button type="button" className="button primary" onClick={()=>approvePlan(plan)}>评审通过</button>
                <button type="button" className="button" onClick={()=>returnPlan(plan)}>退回草案</button>
              </>}
              {plan.status==='approved'&&<>
                <button type="button" className="button primary" onClick={()=>publishPlan(plan)} title="发布为正式排期：发布后同时生成派工单、派工任务、派工事件与资源预约，并写正式排期快照、锁定草案；操作人按当前登录人记录；发布后不可退回、删除或重复发布">发布为正式排期（生成派工与资源预约）</button>
                <button type="button" className="button" onClick={()=>returnPlan(plan)}>退回补充</button>
              </>}
              {plan.status==='dispatched'&&<span className="dispatch-plan-done">已生成 {plan.published?.dispatchItemCount??tasks.length} 条派工任务{(plan.published?.dispatchOrders||[]).length>0?` · 派工单 ${plan.published.dispatchOrders.map(o=>o.dispatchNo).join('、')}`:''}{plan.published?.assignmentCount!=null?` · 资源预约 ${plan.published.assignmentCount} 条`:''} · 等班组长接单</span>}
            </div>
            {tasks.length>0&&<div className="dispatch-plan-tasks">
              <table>
                <thead><tr><th>派工任务</th><th>工序</th><th>产线</th><th>班次</th><th>范围</th><th>状态</th></tr></thead>
                <tbody>{tasks.map(task=><tr key={task.id}>
                  <td>{task.id}</td><td>{task.op}</td><td>{task.line}</td><td>{task.shift}</td><td>{task.scope}</td><td>待接单</td>
                </tr>)}</tbody>
              </table>
            </div>}
            {(plan.published?.dispatchOrders||[]).length>0&&<div className="dispatch-plan-tasks">
              <table>
                <thead><tr><th>派工单</th><th>排程日期</th><th>派工任务</th><th>资源预约</th><th>未匹配工序跳过</th></tr></thead>
                <tbody>{plan.published.dispatchOrders.map(o=><tr key={o.dispatchNo}>
                  <td>{o.dispatchNo}</td><td>{o.date}</td><td>{o.itemCount} 条</td><td>{o.assignmentCount} 条</td><td>{o.skippedWorkOperation ?? 0} 条</td>
                </tr>)}</tbody>
              </table>
            </div>}
            {events.length>0&&<details className="dispatch-plan-events">
              <summary>事件记录 {events.length} 条</summary>
              <ol>{events.map((event,index)=><li key={index}>
                <span>{formatAt(event.at)}</span>
                <strong>{EVENT_LABEL[event.type]||event.type}</strong>
                <em>{event.by}</em>
                {event.note?<small>{event.note}</small>:null}
              </li>)}</ol>
            </details>}
          </li>;
        })}</ul>}
      {plans.filter(plan=>plan.status==='dispatched').length>0&&<p className="dispatch-plan-more">已派工的方案 {plans.filter(plan=>plan.status==='dispatched').length} 条已锁定，不再重复发布派工任务</p>}
    </section>}<ProductionReleasedHandoff productionSource={productionSource} releaseLedger={releaseLedger} order={order}/><DispatchHandoffExample/></>:<IndependentDispatchCommitmentsWorkspace/>}
   {drawerOpen ? <DispatchCommitmentsDrawer onClose={() => setDrawerOpen(false)} /> : null}
 </main>;
}
