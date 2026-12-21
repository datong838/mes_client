// @ts-nocheck — 视觉稿移植（九十节）
import ContextHint from '../../../components/visualShared/ContextHint';
import {InPageStepBar} from '../../../components/visualShared/InPageStepBar';
import {AiPageBlock} from '../../../components/chainNav/AiPageBlock';
import { DesignTool } from '../../../components/visualShared/DesignReviewTools';
import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, useId } from "react";
// phosphor-icons 内联替换（视觉稿移植）
const ArrowRight=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>;
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;
const X=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>;
const ListChecks=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 4h1.5M2 8h1.5M2 12h1.5M5.5 4H14M5.5 8H14M5.5 12H14"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;
const ShieldCheck=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 1.5l5.5 2v4c0 3.5-2.5 6-5.5 7-3-1-5.5-3.5-5.5-7v-4zM5.5 8l2 2 3.5-3.5"/></svg>;
const Wrench=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 2.5a3.5 3.5 0 0 0-3.3 4.6L2.5 12.3a1.4 1.4 0 0 0 2 2l5.2-5.2A3.5 3.5 0 0 0 13.5 5L11.5 7l-2-2 1.5-2.5z"/></svg>;
const Clock=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 4.5V8l2.5 1.5"/></svg>;
const Check=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 5"/></svg>;;
import { useWorkspaceReducer, useWorkspaceState } from '../customerDemand/WorkspaceSession';
import { roles, actions, tasks, route, initialMaintenanceState, maintenanceReducer, current, status, issue, signature } from "./maintenanceModel";
import { Queue, Notices } from '../maintenanceJourneyVisual/equipmentSurface';
import "./equipmentMaintenance.css";
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import MaintenancePlanReview from './MaintenancePlanReview';
// N24 · EQ-02 报障、维修与备件：四节点定位条（报障 → 维修派工 → 备件 → 完成）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const MT_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '报障', hint: '本页：设备 101 台在册；维修工单 0 条', state: 'current' },
  { no: 2, label: '维修派工', hint: '维修事件/控制/完成/派工；新库全 0', state: 'todo' },
  { no: 3, label: '备件', hint: '备件主数据与领用；新库备件 0', state: 'todo' },
  { no: 4, label: '完成', hint: '维修完成与停机记录；新库全 0', state: 'todo' },
];
export const MT_STEPPER_GOAL = '报障 → 维修派工 → 备件 → 完成';
export const MT_STEPPER_HINT = '本页真口径：设备 101 台在册是真的、保养计划 100 条（有保养周期 18 台）；维修工单 1 行全是占位（ordersReal 0），备件 0，本页只做只读核对。';
// P33：4 节点子链路（报障→维修派工→备件→完成）全无 route、与页内六步换名重复，整条不画；
export const MT_BOUNDARY = '本页只登记报障与维修事实，完工仍待独立验收；保养计划、维修工单与备件按现有数据如实显示，不预置本地维修案例。';

// 2026-12-11 Q90：原来这里按 8 条合成工单写死停机 4.5 h / 在手 40 kg / 已领 100 kg /
// 维修员姓名 / 仓储姓名。真库没有维修工单，队列为空，不再有写死的数量与责任人。
const maintTodoRows = tasks.map((t) => { const m = maintTodoMeta[t.id] || ["数量待核","读数待核","责任岗待核","待核","info"]; return { id: t.id, no: t.code, name: t.title, note: t.note, amount: m[0], amountNote: m[1], owner: m[2], status: m[3], tone: m[4] }; });

const repairActionEffects = {"create": "保存一份完整报障草稿，尚不登记正式报障。", "revise": "保存报障草稿的新版本，原稿仍留存。", "register": "从已核对的冻结草稿登记维修报障，后续派工另办。", "report": "登记这次故障报告与设备现场观察，后续派工另办。", "assign": "发出维修邀约，仍需维修人员本人答复。", "accept": "登记本人接受这次维修邀约，实际开工另行记录。", "decline": "登记本人拒绝这次维修邀约，不代另一人接单。", "start": "记录维修实际开工时间与本人责任，设备资格及实际占用仍须分别核对。", "reject": "记录退回本次完工的理由，保留原完工提交。", "close": "记录本次维修工单结案，不自动恢复设备资格或清除实际占用。", "cancel": "取消尚未开工的维修工单，原故障记录和历史保留。", "stop": "记录实际停止和剩余风险，不自动清除设备占用。"};
const repairIssueText=value=>({"本轮先查看原对象、完整来源与当前各轴。":"请返回任务，打开「维修工单与故障依据」核对资料并确认，再回来提交。", "原完工效力未知，保原输入/key，只查原回执。":"原完工提交是否成功尚未确认。请保留原提交内容与编号查询回执，不能重复提交。"}[value] || value);
// 2026-12-11 Q90：本页原来 0 次 fetch，8 条维修工单全部来自 maintenanceModel 的合成。
// 真库：maintenance_order 仅 1 行历史迁移占位，维修事件/控制/完工/承责/备件/停机全 0；
// 但 equipment 有真设备 —— 这里如实显示设备台数与真编号，不做本地案例。
function MaintRealNote(){
  const [real,setReal]=useState(null);
  useEffect(()=>{let a=true;fetch('/api/tnet/page/equipment-maintenance-reality',{headers:{Accept:'application/json'}})
    .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
    .then(d=>{if(a)setReal(d);}).catch(()=>{if(a)setReal({error:true});});
    return()=>{a=false;};},[]);
  if(!real)return null;
  const x=real.summary||{};
  const fmt=v=>Number(v||0).toLocaleString('zh-CN');
  const eq=(real.equipments||[]).map(e=>e.code).join('、');
  return <section className="surface" role="status" aria-label="现有数据设备维修口径"><h2>现有数据设备维修口径</h2>
    {real.error?<p>设备维修口径读取失败；本页不展示任何本地维修案例。</p>:<>
      <p>{`现有数据设备 ${fmt(x.equipments)} 台（真实设备编号：${eq||'未取得'}）；现有数据没有真实维修工单（另有历史迁移记录 ${fmt(x.orders)} 条，不是维修工单），本页不预置本地维修案例。`}</p>
      <p>{`维修事件 ${fmt(x.events)}、控制 ${fmt(x.controls)}、完工 ${fmt(x.completions)}、承责 ${fmt(x.assignments)}、备件使用 ${fmt(x.partUses)}、停机 ${fmt(x.downtimes)}、模具维修 ${fmt(x.moldOrders)}、备件主数据 ${fmt(x.parts)}。`}</p>
      <p>没有原工单就没有可办理的报障、本人承责与完工；本页只核对流程口径，不生成维修事实。</p></>}
  </section>;
}
function Hint({text,children,className=""}){return <ContextHint className={`maint-hint ${className}`} text={text} tabIndex={children.props.disabled?0:undefined}>{children}</ContextHint>;}
function Detail({ title, close, children }) {
  const ref = useRef(null), id = useId();
  useEffect(() => {
    const previous = document.activeElement, overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
      if (e.key !== "Tab") return;
      const items = [...ref.current.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex="0"]')];
      if (!items.length) return;
      if (e.shiftKey && document.activeElement === items[0]) {
        e.preventDefault();
        items.at(-1).focus();
      } else if (!e.shiftKey && document.activeElement === items.at(-1)) {
        e.preventDefault();
        items[0].focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", key);
      if (previous?.isConnected) previous.focus();
    };
  }, [close]);
  useEffect(() => {
    ref.current?.querySelector("button:not(:disabled)")?.focus();
  }, [title]);
  return <div className="maint-detail-layer"><div className="maint-scrim" aria-hidden="true" onClick={close} /><section className="maint-detail" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}><header><div><small>维修真实作业 · 业务资料</small><h2 id={id}>{title}</h2></div><Hint text="保留当前任务与记录，关闭详情返回原位置。"><button type="button" className="maint-close" aria-label="关闭维修详情" onClick={close}><X size={22} /></button></Hint></header><div className="maint-detail-body">{children}</div></section></div>;
}
function Fact({ label, children }) {
  return <div className="maint-fact"><small>{label}</small><strong>{children}</strong></div>;
}
const labels = { reported: "已报障", assigned: "已邀约/责任待核", in_progress: "维修进行中", awaiting_acceptance: "待独立验收", accepted: "已有独立验收", closed: "已结案", cancelled: "未开工已取消", stopped: "实际已停止", unknown: "未知", restricted: "受限", repaired: "实际修复", failed: "实际失败", incomplete: "部分完成", pass: "试机通过", fail: "试机失败", not_performed: "未实施试机", installed: "实际安装", consumed_loss: "实际损耗", removed_to_custody: "真实拆出交新保管人", correction_reverse: "误记反向", fact_only: "仅事实说明更正", wrong_material_reverse_and_optional_replace: "误记材料反向并可选重记", offered: "待本人回复", declined: "本人已拒绝" };
const explain = { create: "按设备、站点、候选优先级、现象、故障细类（可未填）、发生来源与安全原观察及原件登记；不生成正式工单。", revise: "按原草稿与预期版本替换完整正文并保存新修订，同一真实报障不换来源键。", register: "按当前草稿完整依据、内容摘要、依赖冻结与完整校验报告一次转换，产生首份报障记录并受限；不再重复登记。", report: "按同设备与稳定发生来源直接首次上报，上报时刻即登记时刻，观察为日级或未知时不补停机午夜时刻。", assign: "按内部责任人员、实际自然人与资格原件、工作键、方法、场地与政策派工；本例为已准维修程序，只邀约不代本人接受。", accept: "仅限电脑端交互且需真实认证账号映射到本人；本人接受原件与实际接受时刻不代表运行授权。", decline: "仅限电脑端交互本人拒绝，保留原拒绝理由原件；旧责任指派保留，不冒本人已承责。", start: "按控制、资格、已本人接受的责任指派；实际开工保留原班组、安全、实际时刻与措施，非计划时间。", part: "引用真实已登记备件使用记录，物理选择保留原出库编号与创建时刻、持有人、单位、量、件与质量许可；本页合成文档输入随原事实编制，不发第二次领料。", complete: "实际完工时刻与执行实际时刻同值；已完工、已修复、未修复、未完成、全部材料声明、试机与未实施原件同未知分开，不自动恢复。", reject: "针对原完成记录的真实退回依据；实际工作未重启，后继实际开工与新完成独立记录。", close: "按实际结案原因、原件与已处理义务引用办理；本例仅已有独立验收任务，不以计划处置冒已完成。", cancel: "只表达控制与原因原件；可信来源完整核对全部事件、材料与现场未开工，不由空开始时刻或用户勾选证明。", stop: "实际停止时刻与实际工作停止时刻一致；剩余风险、材料原件保留未解决与未定责任，不伪装已经转交。", correct: "引用真实已登记完整更正；只改事实不改物理元组，误记另保原用量、摘要、实际未用与下游处置、反向及可选替换原件。" };
const stages = { reported_restricted: "报障已记，资格受限", responsibility_offered: "邀约已发出，未代本人接受", responsibility_accepted: "本人承责已记", responsibility_declined: "本人拒绝已记，旧责任保留", work_recorded: "实际开工事实已记", material_fact_recorded: "材料实际事实已记", completion_submitted_restricted: "完工已记，仍受限待验收", completion_rejected: "原完工已退回，未物理重开", order_closed_only: "仅工单已结案", unstarted_cancelled: "真实未开工已取消", work_stopped_restricted: "实际停止已记，仍受限", correction_recorded: "原事件纠正已追加" };
function MaintenanceHistoryInput({record: h}) {
  const f = h.inputSnapshot;
  const fields = {
    "maintenance.createDraft": [["故障现象", f.description], ["故障细类", f.failureCode || "尚未填写"], ["报障优先级", f.priority]],
    "maintenance.reviseDraft": [["故障现象", f.description], ["故障细类", f.failureCode || "尚未填写"], ["报障优先级", f.priority]],
    "maintenance.registerDraft": [["采用的冻结草稿修订", h.sourceDraftRevisionId]],
    "maintenance.report": [["故障现象", f.description], ["故障细类", f.failureCode], ["报障优先级", f.priority], ["报障登记时刻", f.reportedAt]],
    "maintenance.assign": [["计划开始", f.planFrom], ["计划结束", f.planUntil]],
    "maintenance.acceptAssignment": [["本人实际接受时刻", f.acceptedAt]],
    "maintenance.declineAssignment": [["拒绝邀约依据", f.reason]],
    "maintenance.startWork": [["实际开工时刻", f.startAt], ["实际维修措施", f.measures]],
    "maintenance.recordPartUse": [["备件事实种类", labels[f.partKind]], ["实际数量（kg）", f.partQuantity], ["实际材料发生时刻", f.actualAt], ...(f.originalUse ? [["原安装记录", f.originalUse]] : [])],
    "maintenance.submitCompletion": [["实际完工时刻", f.finishedAt], ["维修结果", labels[f.result]], ["实际维修措施", f.measures], ["试机结果", labels[f.trial] || f.trial], ["材料待核事项", f.materialUnknowns || "本次未声明新增未知事项；仍须核对全部材料来源"]],
    "maintenance.rejectCompletion": [["退回依据", f.reason]],
    "maintenance.closeOrder": [["结案依据", f.reason]],
    "maintenance.cancelUnstarted": [["取消依据", f.reason]],
    "maintenance.stopWork": [["实际停止时刻", f.stoppedAt], ["剩余风险", f.risk], ["风险处置", {unresolved:"尚未解决", contained:"已有控制依据", transferred_with_actual_acceptance:"有据受领转交"}[f.riskDisposition] || f.riskDisposition]],
    "maintenance.correctRecord": [["更正路径", labels[f.correctionKind]], ["更正说明", f.correctedFact]],
  }[h.command] || [];
  const observation = h.observedTime;
  return <><dl className="maint-source">{fields.map(([label,value])=><React.Fragment key={label}><dt>{label}</dt><dd>{value ?? "尚未提供"}</dd></React.Fragment>)}{observation && <><dt>报障时的现场观察</dt><dd>{observation.precision === "instant" ? observation.observedAt : observation.precision === "local_date" ? `${observation.localDate}（当地日期）` : `起点未知：${observation.reason}`}；{({isolated:"已隔离",stopped:"已停止",running:"仍在运行",unknown:"现场状态未知"})[f.physicalState] || f.physicalState}</dd></>}</dl><p>这里只展示本动作对应的资料。其它步骤尚未办理时，表单预填值不代表已用料、已完工或已通过试机。</p></>;
}
export default function EquipmentMaintenanceWorkspace() {
  const [state, dispatch] = useWorkspaceReducer("equipment.maintenance.workspace.v1", maintenanceReducer, initialMaintenanceState), [tab, setTab] = useWorkspaceState("equipment.maintenance.tab.v1", "report");
  // R21：页顶 4 段步骤条改为受控——1 报障 / 2 维修派工 / 3 备件 / 4 完成 分别落到对应工作面，当前页签反向决定高亮段。
  const MT_STEP_TAB = ["report", "responsibility", "work", "completion"];
  const MT_TAB_STEP = { report: 0, responsibility: 1, work: 2, completion: 3 };
  const [mtStep, setMtStep] = useState(0);
  useEffect(() => { const k = MT_TAB_STEP[tab]; if (k != null) setMtStep(k); }, [tab]);
  const pickMtStep = (i) => {
    setMtStep(i);
    setTab(MT_STEP_TAB[i]);
    requestAnimationFrame(() => document.querySelector(".maint-tabs")?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };
  const [panel, setPanel] = useState(null), [action, setAction] = useState("report"), [step, setStep] = useState(0);
  const [taskSearch, setTaskSearch] = useWorkspaceState('equipment-maintenance-search','');
  const close = useCallback(() => setPanel(null), []);
  useLayoutEffect(() => {
    dispatch({ type: "begin_review_session" });
  }, [dispatch]);
  const c = current(state), task = tasks.find((t) => t.id === c.id) || { id: "", code: "未取得", title: "现有数据没有维修工单", note: "" }, f = c.form, locked = Boolean(c.unknown), edit = (patch) => dispatch({ type: "edit", patch });
  const completionStatus = c.unknown ? "本次完工回执待核" : c.order?.state === "closed" ? "工单已结案" : c.order?.state === "accepted" ? "已有独立验收，待结案" : c.order?.state === "awaiting_acceptance" ? "完工已记，待独立验收" : "当前办理状态按原工单核对";
  const field = (label, key, type = "text") => <label className="maint-field">{label}<input type={type} value={f[key]} disabled={locked} onChange={(e) => edit({ [key]: e.target.value })} /></label>;
  const text = (label, key) => <label className="maint-field maint-wide">{label}<textarea value={f[key]} disabled={locked} onChange={(e) => edit({ [key]: e.target.value })} /></label>;
  const select = (label, key, options) => <label className="maint-field">{label}<select value={f[key]} disabled={locked} onChange={(e) => edit({ [key]: e.target.value })}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;
  const open = (p, label, hint) => <Hint text={hint}><button type="button" className="link" onClick={() => setPanel(p)}>{label}<ArrowRight size={15} /></button></Hint>;
  const act = (a) => <Hint key={a} text={repairActionEffects[a] || "核对本次维修事实、材料和办理条件后提交；不会自动恢复设备。"}><button type="button" className="button secondary" onClick={() => {
    setAction(a);
    setPanel("action");
  }}>{actions[a].label}</button></Hint>;
  const timeNote = <p className="inline-note">经营日取当前办理日；时刻须含时区。计划窗口不复制为实际。现场日级/未知观察保原精度，不能据报障时刻补停机区间。</p>;
  return <><InPageStepBar steps={MT_NODE_STEPS} label="本页办理环节" active={mtStep} onSelect={pickMtStep}/><p className="maint-boundary" data-testid="maint-boundary">{MT_BOUNDARY}</p><MaintenancePlanReview /><div className="maint-workspace"><div className="maint-main" inert={Boolean(panel)}>
 <header className="maint-heading"><div><small>设备与资源 · 报障、维修与备件</small><h1>维修工单与备件</h1><p className="ui-hint">报障、本人承责、实际维修、材料和完工各自记实；复验与恢复另有责任。</p></div><span className="maint-demo">只读核对</span></header>
 <MaintRealNote/>
 <section className="pw-summary maint-summary" aria-label="当前维修概况"><div><span>当前工单</span><strong>{tasks.length ? task.code : "未取得"}</strong><small>{tasks.length ? task.title : "现有数据没有维修工单"}</small></div><div className="is-info"><span>停机与领料</span><strong>{tasks.length ? "按原工单核对" : "未取得"}</strong><small>{tasks.length ? "领料行数按原备件记录" : "无工单即无停机与领料"}</small></div><div><span>责任岗</span><strong>{roles.find((r) => r.id === c.role)?.name || "责任待核"}</strong><small>本人承责与设备资格分别核</small></div><div className="is-warn"><span>当前状态</span><strong>{tasks.length ? status(c).replace("原完工未知 · 查原key", "完工结果待确认") : "未取得"}</strong><small>完修不等于复机</small></div></section>
 <Queue title="当前待办维修单" note="选择一条维修单查看其故障、备件与当前办理情况。" rows={maintTodoRows} count={maintTodoRows.length?undefined:"现有数据 无记录维修工单"} value={c.id} onChange={(id) => dispatch({ type: "select", id })} columns={["工单号", "设备与故障", "停机 / 备件", "责任岗", "状态"]} footer="同一维修单的维修记录与复验记录分别留存；本工作区只办维修侧事实，不办理复验或复机。"  fold/>
 <section className="maint-focus" aria-label="当前维修工单"><div className="maint-focus-head"><div><small>当前维修工单 · {tasks.length ? task.code : "未取得"}</small><h2>{tasks.length ? task.title : "现有数据没有维修工单"}</h2></div><span>{tasks.length ? status(c).replace("原完工未知 · 查原key", "完工结果待确认") : "未取得"}</span></div><label className="maint-focus-select">切换维修工单<select value={c.id} onChange={e=>dispatch({type:"select",id:e.target.value})}>{tasks.map(item=><option key={item.id} value={item.id}>{item.code} · {item.title}</option>)}</select></label><div className="maint-focus-grid"><div><small>工单状态</small><strong>{c.order ? `${labels[c.order.state] || c.order.state} · 版本 ${c.order.version}` : "尚未登记工单"}</strong></div><div><small>设备资格</small><strong>{labels[c.qualification]}</strong></div><div><small>当前责任</small><strong>{c.currentAssignment || "尚无"}</strong></div><div><small>完工与复验</small><strong>{completionStatus}</strong></div></div><div className="maint-focus-problem"><strong>当前填写的故障描述</strong><p>{f.description?.trim()||'尚未填写故障描述'}</p><small>报障时间：{f.reportedAt||'尚未填写'} · 内容待核对</small></div><p>以下为参考工单资料；工单、维修和复验分别核对。</p><div className="maint-focus-actions"><button type="button" onClick={()=>setPanel('source')}>查看故障资料</button><button type="button" onClick={()=>{setTab('work');requestAnimationFrame(()=>document.querySelector('.maint-tabs')?.scrollIntoView({behavior:'smooth',block:'start'}));}}>查看维修作业</button></div></section>
 <div className="maint-toolbar"><span>当前办理人：{roles.find(r => r.id === c.role)?.name || "身份待核"}</span><span>当前身份、本人责任与设备资格分别核对。</span></div><DesignTool title="设备维修合成责任"><div className="maint-toolbar"><label>当前责任视图<select value={c.role} onChange={(e) => dispatch({ type: "role", id: e.target.value })}>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label><span><Info size={17} />切换视图不授权限或替本人签认。</span></div></DesignTool>
 <section className="ui-panel"><header className="ui-panel-head"><h2>办理全程与岗位职责</h2></header><section className="surface maint-route"><Hint text="办事前先看全部路线、每步前提及后继责任；任何单步成功都不代表设备可开机。"><button className="maint-route-heading" onClick={() => setPanel("journey")}><ListChecks size={22} /><span><strong>这件事从头到尾怎么走</strong><small>五个阶段 · 条件、证据与交接</small></span></button></Hint><div className="maint-route-steps">{route.map((r, i) => <Hint key={r.title} text={`${r.before} 责任：${r.who}`}><button onClick={() => {
    setStep(i);
    setPanel("step");
  }}><span>{i + 1}</span>{r.title}</button></Hint>)}</div></section></section>
 <div className="maint-layout"><aside className="surface maint-queue"><h2>维修工单</h2><p>选择维修单查看故障与当前办理情况。</p><label className="maint-search">查找维修单<input type="search" value={taskSearch} onChange={e=>setTaskSearch(e.target.value)} placeholder="搜索设备、故障或维修单号" /></label><p className="maint-search-status" role="status">显示 {tasks.filter(t=>`${t.code} ${t.title} ${status(state.cases[t.id])}`.toLowerCase().includes(taskSearch.trim().toLowerCase())).length} / {tasks.length} 项 · 当前查看 {task.code}{taskSearch&&!`${task.code} ${task.title} ${status(c)}`.toLowerCase().includes(taskSearch.trim().toLowerCase())?'。当前工单不在搜索结果中，详情仍保留。':''}</p>{taskSearch&&<button type="button" className="maint-search-clear" onClick={()=>setTaskSearch('')}>查看全部维修单</button>}{tasks.filter(t=>`${t.code} ${t.title} ${status(state.cases[t.id])}`.toLowerCase().includes(taskSearch.trim().toLowerCase())).length===0&&<p className="maint-search-empty">没有找到匹配的维修单；当前维修资料仍保留。</p>}{tasks.filter(t=>`${t.code} ${t.title} ${status(state.cases[t.id])}`.toLowerCase().includes(taskSearch.trim().toLowerCase())).map((t) => <Hint key={t.id} text={t.note}><button className={c.id === t.id ? "maint-task selected" : "maint-task"} aria-pressed={c.id === t.id} onClick={() => dispatch({ type: "select", id: t.id })}><small>{t.code}</small><strong>{t.title}</strong><span>{status(state.cases[t.id]).replace("原完工未知 · 查原key", "完工结果待确认 · 查询回执")}</span></button></Hint>)}</aside>
 <div className="maint-content"><section className="surface maint-object"><div className="maint-title"><div><small>{tasks.length ? task.code : "未取得"}</small><h2>{tasks.length ? task.title : "现有数据没有维修工单"}</h2></div>{open("source", "维修工单与故障依据", "核对维修工单、设备现况、故障证据、维修人员及备件来源；查看资料不代表批准维修或复机。")}</div><div className="maint-facts"><Fact label="当前工单">{c.order ? `${labels[c.order.state]} · v${c.order.version}` : "尚未登记工单"}</Fact><Fact label="技术资格">{labels[c.qualification]}</Fact><Fact label="设备实际占用与限制记录">未知 / {c.hold}</Fact><Fact label="本人当前责任">{c.currentAssignment || "尚无"}</Fact></div><details className="maint-history"><summary>查看故障与维修状态</summary><dl className="maint-source"><dt>维修事项</dt><dd>{task.title}</dd><dt>任务说明</dt><dd>{task.note}</dd><dt>当前工单</dt><dd>{c.order ? `${labels[c.order.state] || c.order.state} · 版本 ${c.order.version}` : "尚未登记工单"}</dd><dt>完工状态</dt><dd>{completionStatus}</dd><dt>设备资格</dt><dd>{labels[c.qualification]}</dd><dt>设备占用与限制</dt><dd>占用未知 / {c.hold}</dd></dl><p>业务核对资料；查看状态不执行维修或恢复设备。</p></details><details className="maint-history"><summary>查看本工单备件记录</summary>{!c.sourceComplete?<p>材料来源未读齐，备件记录待核，不能按无备件处理。</p>:c.uses.length?<dl className="maint-source">{c.uses.map((use,i)=><React.Fragment key={use.id}><dt>第 {i+1} 条原记录 · {labels[use.kind]||use.kind}</dt><dd>{use.quantity} kg · {use.actualAt||'发生时间待核'}</dd></React.Fragment>)}</dl>:<p>当前案例尚无已登记备件记录；表单预填数量不代表实际使用。</p>}{c.id==='correction'&&<p>本案例原安装记录存在误记，实际是否使用及纠正状态需核原纠正记录。</p>}<p>查看不领用或登记备件；费用和设备恢复另行核对。</p></details><p className="inline-note">{c.sourceComplete ? "本任务有完整业务来源与受准维修程序；实际服务仍核权限、版本、批准和原件。" : "材料源缺页：未读全不等没有材料，保补齐责任。"}</p></section>
 {c.unknown && <section className="surface maint-unknown"><h2>原完工提交尚未确认</h2><p>原提交编号：{c.unknown.key}</p><p>原提交内容：{c.unknown.input} · 维修承接记录：{c.unknown.assignment} · 实际完工时刻：{c.unknown.finishedAt} · 原申报结果：{labels[c.unknown.result] || c.unknown.result}</p>{open("unknown", "查原回执", "按原提交编号核对回执。未查到或仍不确定时，保留原提交，不重复报完工。")}</section>}
 <nav className="maint-tabs" aria-label="维修任务步骤">{[["report", "报障与草稿"], ["responsibility", "邀约与本人承责"], ["work", "实际作业与材料"], ["completion", "完工与停止"], ["correction", "纠正与结案"], ["history", "原结果与历史"]].map(([id, t]) => <Hint key={id} text={{ report: "同一故障可先存草稿再登记，或直接报障；两条路径不能重复登记。", responsibility: "维修邀约须由本人答复；新邀约尚未被接受时，原维修责任仍保留。", work: "真实措施、人时与安装/损耗/拆出独立。", completion: "实际修复、证据齐备、独立验收和恢复分别办理。", correction: "追加历史，不覆盖原事实；结案不授资格。", history: "查看原维修办理记录；设备当前资格、占用和费用仍分别核对。" }[id]}><button className={tab === id ? "active" : ""} onClick={() => setTab(id)}>{t}</button></Hint>)}</nav>
 <section className="surface maint-editor">
 {tab === "report" && <><h2>把故障和观察说清楚</h2>{c.role === "reporter" && c.sourceComplete && !locked && !c.order && <details><summary>AI 辅助核对 · 本次报障</summary><p>以下按当前填写整理并生成核对建议；采纳与登记由责任岗决定，不代批准或执行。</p><dl className="maint-source"><dt>当前填写的现象</dt><dd>{f.description || "尚未填写"}</dd>{c.draft && <><dt>已保存草稿 v{c.draft.version} 的现象</dt><dd>{c.draft.content?.description || "保存时未填写"}</dd></>}<dt>观察时间精度</dt><dd>{f.precision === "instant" ? `确定时刻：${f.observedAt || "尚未填写"}` : f.precision === "local_date" ? `当地日期：${f.localDate || "尚未填写"}` : "真实起点未知，原因请核当前填写"}</dd><dt>填写的现场状态</dt><dd>{{isolated:"现场已隔离",stopped:"观察到停止",running:"观察到运行",unknown:"现场状态未知"}[f.physicalState] || "尚未核对"}</dd></dl><p>以上是当前填写，不代表已登记；设备占用与资格须另核。报障不等维修完成，试机、独立复验与恢复分别办理。</p></details>}<div className="maint-form">{text("故障现象", "description")}{field("故障细类（草稿可空；直接报障必需）", "failureCode")}{field("报障优先级", "priority")}{field("报障登记时刻（含时区）", "reportedAt")}{select("现场状态记录的时间精度", "precision", [["instant", "确定时刻"], ["local_date", "只有当地日期"], ["unknown", "真实起点未知"]])}{f.precision === "instant" ? field("现场状态观察时间", "observedAt") : f.precision === "local_date" ? field("当地日期（Asia/Shanghai）", "localDate", "date") : text("未知起点的真实原因", "unknownTime")}{select("报障时的设备现场状态", "physicalState", [["isolated", "现场已隔离"], ["stopped", "观察到停止"], ["running", "观察到运行"], ["unknown", "现场状态未知"]])}</div>{timeNote}<div className="maint-actions">{act("create")}{act("revise")}{act("register")}{act("report")}</div>{c.draft && <p className="maint-result">草稿 {c.draft.id} · v{c.draft.version} · 原冻结T {c.draft.revision}。草稿不等正式维修单。</p>}</>}
 {tab === "responsibility" && <><h2>先邀约，再由本人答复</h2><div className="maint-facts"><Fact label="拟责任">未指定到人（现有数据没有维修责任指派原件）</Fact><Fact label="工作范围">未取得</Fact><Fact label="原政策与方法">未取得</Fact><Fact label="当前邀约">{c.offer ? `${c.offer.id} · ${c.offer.state === "accepted" ? "本人已接受" : labels[c.offer.state] || c.offer.state}` : "尚无新邀约"}</Fact></div><div className="maint-form">{field("计划开始", "planFrom")}{field("计划结束", "planUntil")}{field("本人实际接受时刻", "acceptedAt")}<p>本人签认渠道：{f.channel === "interactive_desktop" ? "专业桌面" : f.channel === "web" ? "Web" : f.channel === "touch" ? "触摸端" : f.channel === "mobile" ? "移动端" : f.channel}；渠道条件与本人资格分别核对。</p><DesignTool title="维修签认渠道条件">{select("本人签认渠道约束核对", "channel", [["interactive_desktop", "专业桌面（准确原渠道）"], ["web", "Web（本签认不准入）"], ["touch", "触摸（本签认不准入）"], ["mobile", "移动（本签认不准入）"]])}</DesignTool></div><p className="inline-note">本人接受/拒绝仅interactive_desktop，原自接受/拒绝文档与认证自然人由服务核。岗位视图只供核对，不授权代签；新邀约期间旧责任 {c.currentAssignment || "未录入"} 保留。</p><div className="maint-actions">{act("assign")}{act("accept")}{act("decline")}{act("cancel")}</div></>}
 {tab === "work" && <><h2>记录实际修了什么、用了什么</h2><div className="maint-form">{field("实际开工时刻（不是计划）", "startAt")}{text("实际维修措施", "measures")}{field("实际材料发生时刻", "actualAt")}{select("材料事实种类", "partKind", [["installed", "安装到设备"], ["consumed_loss", "真实消耗损耗"], ["removed_to_custody", "从原安装真实拆出"]])}{field("本次实际用料数量（kg，原量已知）", "partQuantity")}{f.partKind === "removed_to_custody" && <label className="maint-field">必须选择原安装事实<select value={f.originalUse} onChange={(e) => edit({ originalUse: e.target.value })} disabled={locked}><option value="">请选择原安装</option>{c.uses.filter((u) => u.kind === "installed" && !u.reversedBy).map((u) => <option key={u.id} value={u.id}>{u.id} · {u.quantity}kg</option>)}</select></label>}</div><details className="maint-work-preview"><summary>预览本次维修填写</summary><dl><div><dt>维修任务</dt><dd>{task.code} · {task.title}</dd></div><div><dt>实际开工时刻</dt><dd>{f.startAt||'未填写'}</dd></div><div><dt>维修措施</dt><dd>{f.measures?.trim()||'未填写'}</dd></div><div><dt>材料发生时刻</dt><dd>{f.actualAt||'未填写'}</dd></div><div><dt>材料记录类型</dt><dd>{{installed:'安装到设备',consumed_loss:'真实消耗损耗',removed_to_custody:'从原安装拆出'}[f.partKind]||'未选择'}</dd></div><div><dt>本次用料数量</dt><dd>{f.partQuantity!==''&&f.partQuantity!=null?`${f.partQuantity} kg`:'未填写'}</dd></div></dl><p>当前填写供核对，查看不会记录维修、领用备件或恢复设备。</p></details><p className="inline-note">原领料单、创单时刻、原保管事件与原质量许可须分别核；原量未知时不反推件数，也不补写 0 件预算。</p><div className="maint-budget"><Fact label="原保管人尚在手">{c.holder} kg</Fact><Fact label="实际在役">{c.inService} kg</Fact><Fact label="拆出后交新保管人">{c.newHolder} kg</Fact><Fact label="真实损耗">{c.loss} kg</Fact></div><p>真拆出须有实际受领人与保管点原件，归已使用/待再检；不加回原 holder，不生成退仓、不继承原许可。误记反向在「纠正」办理。</p><div className="maint-actions">{act("start")}{act("part")}</div><div className="maint-records">{c.uses.map((u) => <article key={u.id}><strong>{labels[u.kind]} · {u.quantity}kg</strong><small>{u.id}{u.originalUseId ? ` ← ${u.originalUseId}` : ""}</small>{u.reversedBy && <span>原记录保留，已被 {u.reversedBy} 反向</span>}</article>)}</div></>}
 {tab === "completion" && <><h2>实际完工、未完成与停止分别记录</h2><div className="maint-form">{select("真实维修结果", "result", [["repaired", "repaired · 实际修复"], ["failed", "failed · 实际失败"], ["incomplete", "incomplete · 部分完成"]])}{field("实际完工时刻", "finishedAt")}{text("实际完成措施", "measures")}{select("真实试机结果（不等独立验收）", "trial", [["pass", "实际试机通过"], ["fail", "实际试机失败"], ["incomplete", "试机不完整"], ["not_performed", "未实施，保原依据"]])}{f.trial !== "not_performed" && field("实际试机时刻（允许不完整时空）", "trialAt")}{text("全部材料声明：仍未登记的未知事项", "materialUnknowns")}</div><p className="inline-note">材料scope固定all_registered_for_this_order，服务查询全部writer/安装/损耗/拆出/反向与在手；非空首屏证明。未实施试机时实际试机时刻未录入，产品检验未录入，原未实施依据保留，不能自选not_required绕策略。</p><div className="maint-result"><strong>完工后的复验接力</strong><p>{c.unknown ? "原完工回执待核，先查询原提交，不重复完工。" : !c.sourceComplete ? "本单来源尚未齐全，请先核原件；不能推断已交复验。" : c.completion ? `${completionStatus}；独立复验、资格恢复与现场占用分别核对。` : "尚无本次完工记录；完工后由独立复验岗核同一原件。"}</p><p>复验页面使用独立案例，此入口不传递本工单。</p>{open("handoff", "查看本单及后继责任", "查看本单原记录和后继职责；不办理复验或恢复。")}</div><div className="maint-actions">{act("complete")}{act("reject")}</div>{c.completion && <p className="maint-result">原完工 {c.completion.id} · {labels[c.completion.result]} · {c.completion.at}；{completionStatus}。技术资格与实际占用另核。</p>}<hr /><h3>确已停止作业：保风险与材料</h3><div className="maint-form">{field("实际停止时刻", "stoppedAt")}{text("剩余风险描述", "risk")}{select("真实风险处置", "riskDisposition", [["unresolved", "尚未解决 · 责任未录入"], ["contained", "有原件证明已控制 · 责任可未录入"], ["transferred_with_actual_acceptance", "已受领转交（本包缺真实接收原件，阻断）"]])}</div><div className="maint-actions">{act("stop")}{act("cancel")}</div></>}
 {tab === "correction" && <><h2>原事件保留，追加纠正</h2><div className="maint-form">{select("更正路径", "correctionKind", [["fact_only", "仅事实说明，不改物理元组"], ["wrong_material_reverse_and_optional_replace", "误记材料：实际未用→反向→可选重记"]])}{text("完整更正事实 / 原件说明", "correctedFact")}{f.correctionKind !== "fact_only" && <><label className="maint-check"><input type="checkbox" checked={f.replacement} disabled={locked} onChange={(e) => edit({ replacement: e.target.checked })} />反向后还有受准新replacement原件</label>{f.replacement && field("新replacement实际安装量（kg）", "replacementQuantity")}</>}</div><p className="inline-note">误记核对仅“误记安装”任务有原use/digest、真实未使用、全部下游处置、反向原件。实际安装/真实拆出不借此回滚。fact_only不改原source/kind/量/件/受领。</p><div className="maint-actions">{act("correct")}</div>{c.corrections.map((x) => <article className="maint-result" key={x.id}>{x.id} ← {x.originalEvent}<p>{labels[x.kind]}：{x.fact}</p></article>)}<hr /><h3>办理后：只关闭实际工单</h3><p>“已有独立验收”任务预置同basis验收与已完成义务处置原件。其它任务须交EQ03，不在此页自造验收/恢复批准。</p><div className="maint-actions">{act("close")}{open("handoff", "看复验与后继责任", "同basis两类验收、Scope窗口恢复、明确停机结束另由EQ03；不自动idle/清hold。")}</div></>}
 {tab === "history" && <><h2>维修办理结果与历史</h2><p>当前技术资格：{labels[c.qualification]}；设备实际占用仍未知，原限制记录保留；费用：{c.cost}。</p>{c.history.length ? c.history.map((h) => <article className="maint-history" key={h.event}><small>维修记录：{h.event}</small><strong>{stages[h.stage || h.outcome?.stage] || "本步草稿/转换记录"}</strong><p>{h.physicalWorkRestarted === false ? "退回未物理重开。 " : ""}{h.result ? `真实结果：${labels[h.result]}。 ` : ""}{h.sourceDraftRevisionId ? `原冻结T：${h.sourceDraftRevisionId}。 ` : ""}本次只登记对应维修结果，不发送设备指令或再次领用库存。</p><details><summary title="查看当时保存的办理内容，当前表单修改不会覆盖这份合成记录。">查看当时提交的维修资料</summary><p>技术动作：{h.command}；结果依据：{h.outcome ? "integration465 outcome / secondEffect=false" : "equipment484 原阶段结果"}。</p><MaintenanceHistoryInput record={h} /></details></article>) : <p>本轮尚无新增事实；任务已有来源不冒本轮新执行。</p>}{c.rejected.map((x) => <article className="maint-history" key={x.id}>原退回完工 {x.id} / {labels[x.result]} 保留；新完成须previousCompletionId承接。</article>)}{c.remaining && <p className="maint-result">原停止风险：{c.remaining.risk} · {c.remaining.disposition} · 责任人未录入；原材料未知：{c.remaining.materialUnknowns || "本声明无新增unknown，不等全服务材料已齐"}</p>}{open("boundary", "本包覆盖和未覆盖", "15准确身份有有限合成交互；完整Schema/并发/批准/全部物量件分支、EQ03与六端验收仍未实现。")}</>}
 </section><Notices title="例外与结果" note="以下情形各自独立判定，不能用前一步的结果替代。" items={[{ title: "完修 ≠ 复机", text: "工单提交完工后，设备资格与实际占用仍另行核对；完修记录不能作为排产或开机依据。", tone: "warn" }, { title: "备件未到不记完修", text: "材料来源缺页时工单保持维修中，不记完成、不改保养计划日期。", tone: "danger" }, { title: "复验不合格回退", text: "首轮复验不合格时退回维修并保留首轮记录，新完成须承接原完工编号，不覆盖。", tone: "danger" }, { title: "误记材料按原事实纠正", text: "误记安装保留原记录，反向后可选重记；实际安装与真实拆出不借此回滚。", tone: "info" }, { title: "维修费与能源读数各自独立", text: "费用源未读取时不显示 0 元；本页不产生能耗读数，也不代能源计量岗确认用量。", tone: "info" }]} /></div></div>{c.error && <p className="maint-feedback error" role="alert"><Warning size={18} />{c.error}</p>}{c.notice && <p className="maint-feedback" role="status"><Check size={18} />{c.notice === "原回执仍unknown，保原key与输入，不再次提交完工。" ? "完工回执仍未确认，请保留原提交编号继续查询，不重复提交。" : c.notice}</p>}
 </div>
 {panel && <Detail title={panel === "action" ? actions[action].label : panel === "execute" ? `确认：${actions[action].label}` : panel === "source" ? "维修工单与完整故障依据" : panel === "journey" ? "办理前的完整路线" : panel === "step" ? route[step].title : panel === "unknown" ? "查询这次完工提交的原回执" : panel === "handoff" ? "后继复验与恢复责任" : "准确覆盖与未覆盖"} close={close}>
 {panel === "source" && <><h3>工单、设备现况与故障依据</h3><dl className="maint-source"><dt>设备与所在工厂</dt><dd>未取得：现有数据没有本单设备版本、工厂版本或资源版本原件。</dd><dt>维修工单及当前版本</dt><dd>{c.order ? `${c.order.id} / v${c.order.version} / ${c.order.state}` : "尚未登记工单"}</dd><dt>故障报告的唯一来源标识</dt><dd>未取得：现有数据没有本单故障报告来源标识；草稿修订不换 key。</dd><dt>人员 / 政策 / 方法</dt><dd>人员、资格与范围原件均未取得；主管发 offer 不替本人签认。</dd><dt>现场观察、试机及结案资料</dt><dd>本任务现场观察/本人/维修/试机/风险/结案每份各自documentId、documentRevisionId、observedLifecycleVersion、sha256、byteSize；服务核原字节/生命周期/ACL，不把附件形状当passed。</dd><dt>参与人员、维修范围和备件记录</dt><dd>crew/scope/材料selection/partUse/correction保各自受准Schema与真实原件；integration465两动作不是equipment487泛结果。</dd><dt>维修资料是否齐全</dt><dd>{c.sourceComplete ? "本任务完整合成受准来源可核对正常；不代运行验证。" : "材料页缺失；完整性不足，不可填0或声称全部无材料。"}</dd><dt>设备占用与维修费用</dt><dd>实际占用unknown / {c.hold}仍有效；费用源未读取，不显示0元。</dd></dl><button className="button" onClick={() => {
    dispatch({ type: "read" });
    close();
  }}>已核对工单与故障依据，返回办理</button></>}
 {panel === "journey" && <>{route.map((r, i) => <article className="maint-route-detail" key={r.title}><h3>{i + 1}. {r.title}</h3><p>责任：{r.who}</p><p>办理前：{r.before}</p><p>完成后：{r.after}</p><p className="inline-note">{r.boundary}</p></article>)}</>}
 {panel === "step" && <><p>责任：{route[step].who}</p><h3>办理前</h3><p>{route[step].before}</p><h3>本步结果</h3><p>{route[step].after}</p><p className="inline-note">{route[step].boundary}</p><button className="button secondary" onClick={() => setPanel("journey")}>返回完整路线</button></>}
 {panel === "action" && <><small>{actions[action].code}</small><h3>提交前需核对的维修资料</h3><p>{repairActionEffects[action] || "核对本次填写的维修事实、材料和办理条件。"}</p><details><summary>查看对应维修动作的技术依据</summary><p>{explain[action]}</p></details><p>当前工单版本 {c.order?.version || "尚未登记"}；维修承接记录 {c.currentAssignment || "未提供承接记录"}；设备技术资格 {labels[c.qualification]}。当前办理岗位（业务核对）{roles.find((r) => r.id === c.role)?.name}。</p><p className="inline-note">本次只登记所选的维修办理内容，后续责任仍须逐步办理。当前使用业务核对资料，正式业务仍需核准权限、版本、证据和批准。</p><button className="button" onClick={() => {
    dispatch({ type: "confirm", action });
    setPanel("execute");
  }}>已核对维修资料，查看提交确认</button></>}
 {panel === "execute" && <><h3>{task.title}</h3><p>维修事项：{task.code}</p><details><summary>查看维修办理依据与技术说明</summary><p>{explain[action]}</p></details><div className="maint-confirm"><strong>本次拟登记的内容</strong><p>{action === "complete" ? (c.unknown ? `原提交申报为${labels[c.unknown.result] || c.unknown.result}，实际完工时刻为${c.unknown.finishedAt}；回执待确认，本次不能另行登记。` : `${labels[f.result]}；${labels[f.trial] || f.trial}；材料未确认事项保留原声明。`) : action === "part" ? `${labels[f.partKind]} ${f.partQuantity}kg；原安装 ${f.originalUse || "未录入"}。` : action === "correct" ? `${labels[f.correctionKind]}；${f.correctedFact}` : repairActionEffects[action]}</p></div><p className="inline-note">本次不会发送设备指令、再次领用库存或重复发生费用；设备占用尚未核实时，仍保留原占用记录。</p>{issue(c, action) && <p role="status" className="maint-block">{repairIssueText(issue(c, action))}</p>}<div className="maint-actions"><button className="button secondary" onClick={() => setPanel("action")}>返回维修资料核对</button><Hint text={repairIssueText(issue(c, action)) || "仅核对本次维修办理，保留原结果与历史；不连接正式MES。"}><button className="button" disabled={Boolean(issue(c, action))} onClick={() => {
    dispatch({ type: action });
    close();
  }}>{actions[action].label}（核对）</button></Hint></div></>}
 {panel === "unknown" && <><p>原提交编号：{c.unknown?.key}</p><p>原提交内容：{c.unknown?.input} · 维修承接记录：{c.unknown?.assignment} · 实际完工时刻：{c.unknown?.finishedAt} · 原申报结果：{labels[c.unknown?.result] || c.unknown?.result}</p><button className="button" onClick={() => dispatch({ type: "query" })}>查询原回执</button>{c.queried && <p role="status">这次完工的回执仍未确认。保留原提交内容与编号，继续查询，不重复提交或补记成功。</p>}</>}
 {panel === "handoff" && <><h3>本次维修原件与下一责任</h3><dl className="maint-source"><dt>原维修工单</dt><dd>{c.order?`${c.order.id} · 第${c.order.version}版`:"尚无维修工单"}</dd><dt>原完工记录</dt><dd>{c.unknown?`待查原提交 ${c.unknown.key}`:c.completion?`${c.completion.id} · ${labels[c.completion.result]} · ${c.completion.at}`:"尚无本次完工记录"}</dd><dt>当前办理状态</dt><dd>{completionStatus}</dd><dt>设备技术资格</dt><dd>{labels[c.qualification]}；实际占用另核</dd></dl><p>{c.unknown?"先按原提交编号查询回执，再核复验依据。":!c.sourceComplete?"当前依据未齐，先核本单原件。":c.order?.state==="awaiting_acceptance"&&c.completion?"独立复验岗须按同一完工记录核安全与功能检查，再由有权岗位核有限恢复的范围和有效期。":c.order?.state==="accepted"||c.order?.state==="closed"?"独立验收记录按原工单核对。资格恢复、停机结束和实际占用分别核证。":"有本次完工记录和可读的同一依据后，独立复验岗再接续。"} </p><p>复验工作区目前使用独立案例。本面板供核对原件，尚无本工单的同一原件交接。</p><button className="button secondary" onClick={close}>返回当前维修记录</button></>}
 {panel === "boundary" && <><p>本包15准确身份，13个equipment484 B/R，材料与纠正两动作准确integration465。正常/草稿/拒绝邀约/部分完工/停止/退回重开/材料安装损耗拆出与误记/已验收结案/缺源/UNKNOWN有有限合成路径。</p><p>未实现完整Schema校验、运行锁/ACL、全部外修人员/多件/真0件和unknown原量、全部下游反向处置、真实批准、EQ03复验恢复和六端验收。所有核对资料不等真实posted。</p></>}
 </Detail>}
 <AiPageBlock ws="maintenanceOrderReview" group="equipment" role="维修责任岗" summary="先让 AI 核维修工单与备件"/>
 </div></>;
}
