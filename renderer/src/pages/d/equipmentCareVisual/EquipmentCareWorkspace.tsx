// @ts-nocheck — 视觉稿移植（九十节）
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
// phosphor-icons 内联替换（视觉稿移植）
const ArrowRight=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>;
const ArrowLeft=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4"/></svg>;
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;
const X=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>;
const Factory=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 13.5V6l4 2.5V6l4 2.5V4l4 3v6.5H2z"/></svg>;
const ShieldCheck=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 1.5l5.5 2v4c0 3.5-2.5 6-5.5 7-3-1-5.5-3.5-5.5-7v-4zM5.5 8l2 2 3.5-3.5"/></svg>;
const Check=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 5"/></svg>;
const MagnifyingGlass=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>;
const ListChecks=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 4h1.5M2 8h1.5M2 12h1.5M5.5 4H14M5.5 8H14M5.5 12H14"/></svg>;;
import { useWorkspaceReducer, useWorkspaceState } from '../customerDemand/WorkspaceSession';
import { tasks, roles, actions, workflow, initialEquipmentCareState, equipmentCareReducer, currentCase, queueStatus, issue } from "./equipmentCareModel";
import { Queue, Notices } from '../maintenanceJourneyVisual/equipmentSurface';
import "./equipmentCare.css";
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import DeviceLedgerReview from './DeviceLedgerReview';
// N23 · EQ-01 设备定义、能力与投用：四节点定位条（设备定义 → 能力与容量 → 投用 → 维修保养）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const EQ_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '设备定义', hint: '本页：设备台账 102 台、设备主数据 102 台（capacity_per_hour 全空）', state: 'current' },
  { no: 2, label: '能力与容量', hint: '资源化、容量版本、日历与容量池；新库全 0', state: 'todo' },
  { no: 3, label: '投用', hint: '投用与验收记录；新库投用 0、验收 0', state: 'todo' },
  { no: 4, label: '维修保养', hint: '停机与保养执行；新库停机 0、保养 0', state: 'todo' },
];
export const EQ_STEPPER_GOAL = '设备定义 → 能力与容量 → 投用 → 维修保养';
export const EQ_STEPPER_HINT = '本页真口径：设备台账 102 台（状态全 active）是真的；设备能力/容量/投用/资格记录全 0，capacity_per_hour 全空，本页只做只读核对。';

// 2026-12-11 Q91：原来这里按 6 条合成任务写死「设备台账 102 台」「限制 1 项」
// 与各岗位责任人姓名等写死数量与责任人。真库没有准备记录，队列为空。
const careTodoRows = tasks.map((t) => { const m = careTodoMeta[t.id] || ["数量待核","读数待核","责任岗待核","待核","info"]; return { id: t.id, no: t.code, name: t.title, note: t.note, amount: m[0], amountNote: m[1], owner: m[2], status: m[3], tone: m[4] }; });
// 2026-12-11 Q91：本页原来 0 次 fetch，6 条准备任务全部来自 equipmentCareModel 的合成。
// 真库：生产资源、容量版、日历版、容量池、现实 hold、实际状态、设备资格、投用与验收全 0；
// 但 equipment 有 101 台真设备 —— 这里如实显示台数与真编号，不做本地案例。
function CareRealNote(){
  const [real,setReal]=useState(null);
  useEffect(()=>{let a=true;fetch('/api/tnet/page/equipment-care-reality',{headers:{Accept:'application/json'}})
    .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
    .then(d=>{if(a)setReal(d);}).catch(()=>{if(a)setReal({error:true});});
    return()=>{a=false;};},[]);
  if(!real)return null;
  const x=real.summary||{};
  const fmt=v=>Number(v||0).toLocaleString('zh-CN');
  const eq=(real.equipments||[]).map(e=>e.code).join('、');
  return <section className="surface" role="status" aria-label="现有数据设备准备口径"><h2>现有数据设备准备口径</h2>
    {real.error?<p>设备准备口径读取失败；本页不展示任何本地准备案例。</p>:<>
      <p>{`现有设备台账 ${fmt(x.equipments)} 台（真实设备编号：${eq||'未取得'}），其中每小时产能字段有值 ${fmt(x.equipmentsWithCapacity)} 台。`}</p>
      <p>{`生产资源 ${fmt(x.resources)}、容量版 ${fmt(x.capacityRevisions)}、日历版 ${fmt(x.calendarRevisions)}、容量池 ${fmt(x.capacityPools)}、现实 hold ${fmt(x.liveHolds)}、实际状态 ${fmt(x.actualStates)}、设备资格 ${fmt(x.qualificationControls)}、投用 ${fmt(x.commissionings)}、验收 ${fmt(x.acceptances)}。`}</p>
      <p>没有资源化、容量、日历、资格与投用原记录，就没有可办理的准备任务；本页只核对流程口径，不生成设备事实。</p></>}
  </section>;
}
let closeCareTip = null;
function Hint({ text, children, className = "" }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef(null);
  const show = () => {
    closeCareTip?.();
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    closeCareTip = close;
    const key = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
      }
    };
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("keydown", key, true);
      if (closeCareTip === close) closeCareTip = null;
    };
  }, [open]);
  return <span ref={ref} className={`care-hint ${className}`} tabIndex={children.props.disabled ? 0 : void 0} aria-describedby={open ? id : void 0} onMouseEnter={show} onFocus={show} onMouseLeave={() => {
    if (!ref.current?.contains(document.activeElement)) setOpen(false);
  }} onBlur={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }}>{React.cloneElement(children, { "aria-describedby": open ? id : void 0 })}{open && <span id={id} role="tooltip" className="care-tooltip">{text}</span>}</span>;
}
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
  return <div className="care-detail-layer"><div className="care-scrim" aria-hidden="true" onClick={close} /><section className="care-detail" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}><header><div><small>设备能力与投用准备 · 业务资料</small><h2 id={id}>{title}</h2></div><Hint text="保留当前任务与记录，关闭详情返回原位置。"><button type="button" className="care-close" aria-label="关闭设备详情" onClick={close}><X size={22} /></button></Hint></header><div className="care-detail-body">{children}</div></section></div>;
}
function Fact({ label, children }) {
  return <div className="care-fact"><small>{label}</small><strong>{children}</strong></div>;
}
const tabs = [["definition", "设备身份与定义"], ["resource", "资源与独立容量池"], ["capacity", "有限窗容量"], ["calendar", "工作/维护日历"], ["technical", "投用与资格限制"], ["history", "原结果与后继"]];
const groups = { definition: ["create", "revise", "publish"], resource: ["resource", "pool"], capacity: ["capacity"], calendar: ["calendar"], technical: ["commission", "restrict"] };
const evidence = { create: "target=NULL、真实site/department；fields code/name/kind、capacityPerHour与capacityUomId成对NULL/原量、maxBilletLengthMm可NULL；原证据与policy。", revise: "同原draft/version、完整fields与来源摘要，保存新修订，不覆盖已发布内容。", publish: "同原draft/contentDigest/dependencySnapshot/effectiveAt/validationReport；publishedRevisionId必须等真实sourceDraftRevisionId，不新造equipment_revision。", resource: "kind=equipment，sourceRef指真实equipment/id+version，site/原政策/证据另核。resourceId不同于equipmentId，新actualState=unknown。", pool: "真实site/code/name/uomId/note、原政策/证据；池登记只产生poolId，不自动生产资源/成员能力。", capacity: "resourceRef、shared_quantity正量/原UOM、effectiveFrom/validUntil、policy/evidence；每小时产能与同时容量分开。exclusive原Schema闭合性待核，不静默修正。", calendar: "准确父capacityRevisionId/shared_quantity/timezone Asia/Shanghai、coversFrom/Until、working+holdAllowed=true一段、work/hold量同父UOM、原班次来源。manual/非working/独占分支疑点另交协调者。", commission: "真实设备+独立投用冻结输入（非设备定义 T），实际kind=new_install/actualAt/Scope/原crew/actualEvidence/sourceNamespace/key，historicalObservation=NULL。", restrict: "qualification.kind=uninitialized或current真实control/版；actualRestriction desiredState=restricted、原限制依据/typed Scope/实际安全观察；未初始化须服务锁设备父核absence，不补假版本。" };
const titles = { source: "原设备、资源与完整来源", journey: "办理前先看完整路线", step: "步骤责任与完成证据", evidence: "本动作同版资料", execute: "确认本步独立效力", unknown: "核原日历发布回执", schema: "原契约分支待核", boundary: "准确范围与未覆盖" };
function calendarDisplay(value){
 if(!value)return '时间待核';
 const match=String(value).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})$/);
 if(!match)return '时间待核';
 const [,year,month,day,hour,minute,second,zone]=match;
 return `${year}年${month}月${day}日 ${hour}:${minute}${second&&second!=='00'?':'+second:''} ${zone==='Z'?'UTC':'UTC'+zone}`;
}
export default function EquipmentCareWorkspace() {
  const [state, dispatch] = useWorkspaceReducer("equipment.care.workspace.v1", equipmentCareReducer, initialEquipmentCareState);
  const [tab, setTab] = useWorkspaceState("equipment.care.tab.v1", "definition");
  const [panel, setPanel] = useState(null), [action, setAction] = useState("create"), [step, setStep] = useState(0), [equipmentSearch, setEquipmentSearch] = useState("");
  const close = useCallback(() => setPanel(null), []);
  useLayoutEffect(() => {
    dispatch({ type: "begin_review_session" });
  }, [dispatch]);
  const c = currentCase(state), task = tasks.find((t) => t.id === c.id) || { id: "", code: "未取得", title: "现有数据没有设备准备任务", note: "" }, edit = (patch) => dispatch({ type: "edit", patch }), locked = Boolean(c.unknown);
  const open = (name, label, text) => <Hint text={text}><button type="button" className="link" onClick={() => setPanel(name)}>{label}<ArrowRight size={15} /></button></Hint>;
  const show = (id) => {
    setAction(id);
    setPanel("evidence");
  };
  const showStep = (i) => {
    setStep(i);
    setPanel("step");
  };
  const input = (label, key, disabled = false) => <label className="care-field">{label}<input value={c.form[key]} disabled={locked || disabled} onChange={(e) => edit({ [key]: e.target.value })} /></label>;
  return <><NodeStepper steps={EQ_NODE_STEPS} goal={EQ_STEPPER_GOAL} currentHint={EQ_STEPPER_HINT} /><DeviceLedgerReview /><div className="care-workspace"><div className="care-main" inert={Boolean(panel)}>
 <header className="care-heading"><div><small>设备工作区 / EQ-01</small><h1>设备能力与预防维护准备</h1><p className="ui-state">{tasks.length ? `当前：设备 ${task.code} · 能力与预防维护准备待办理` : "当前：现有数据没有设备准备记录 · 只读核对流程口径"}</p><div className="ui-panel-head"><span className="ui-badge" data-tone="warning">{tasks.length ? "待办理" : "未取得"}</span><span>{tasks.length ? `共 ${tasks.length} 条 · 按单号分别打开` : "现有数据 无记录准备任务"}</span></div></div><span className="care-demo">只读核对</span></header>
 <CareRealNote/><section className="pw-summary care-summary" aria-label="当前设备准备概况"><div><span>当前设备</span><strong>{c.equipment?.id || (tasks.length ? task.code : "未取得")}</strong><small>{c.form.name || (tasks.length ? "名称待填写" : "现有数据没有设备准备任务")}</small></div><div className="is-info"><span>产能 / 容量</span><strong>{c.form.rate ? c.form.rate + " kg/h" : "未取得"}</strong><small>{c.form.capacity ? "共享容量 " + c.form.capacity : "产能字段现有数据全空"}</small></div><div><span>责任岗</span><strong>{roles.find((r) => r.id === c.role)?.name || "责任待核"}</strong><small>定义、资源与投用分别办理</small></div><div className="is-warn"><span>当前状态</span><strong>{queueStatus(c)}</strong><small>投用不等于已复机</small></div></section><Queue title="当前待办设备准备任务" note="选择一条任务查看其定义、资源、容量日历与投用依据。" rows={careTodoRows} count={careTodoRows.length?undefined:"现有数据 无记录准备任务"} value={c.id} onChange={(id) => dispatch({ type: "select", id })} columns={["任务号", "设备事项", "产能 / 容量", "责任岗", "状态"]} footer="设备定义、生产资源、容量日历与投用各自成事实；投用记录不等于设备已可开工。"  fold/>
 <section className="care-review" aria-label="设备与日历明细"><div className="care-review-head"><div><small>设备 / 资源与计划</small><h2>设备与日历</h2><p>当前资料 · 当前设备任务</p></div><span>{queueStatus(c)}</span></div><div className="care-review-grid"><div className="care-review-scroll"><table><thead><tr><th>设备编号</th><th>设备名称</th><th>日历时段</th><th>日历状态</th><th>保养计划</th><th>实际占用</th></tr></thead><tbody><tr><td><button type="button" onClick={()=>setPanel('source')}>{c.equipment?.id||(tasks.length?task.code:'未取得')}</button></td><td>{c.form.name||(tasks.length?'待填写':'未取得')}</td><td>{c.calendar?`${calendarDisplay(c.calendar.from)} 至 ${calendarDisplay(c.calendar.until)}`:`${calendarDisplay(c.form.from)} 至 ${calendarDisplay(c.form.until)}（待核）`}</td><td>{c.unknown?'结果待核':c.calendar?'已有日历记录':'尚未登记'}</td><td>待核对</td><td>待核对</td></tr></tbody></table></div><aside><small>当前设备</small><strong>{c.form.name||'名称待填写'}</strong><p>日历安排与保养执行、实际占用分别核对。</p><div className="care-review-draft"><strong>当前填写的容量</strong><span>工作容量：{c.form.workCapacity||'待填写'}（原单位）</span><span>预留容量：{c.form.holdCapacity||'待填写'}（原单位）</span><small>仅为页面填写，不代表现场可用量。</small></div><button type="button" onClick={()=>{setTab('definition');requestAnimationFrame(()=>document.querySelector('.care-tabs')?.scrollIntoView({behavior:'smooth',block:'start'}));}}>查看设备资料</button><button type="button" onClick={()=>{setTab('calendar');requestAnimationFrame(()=>document.querySelector('.care-tabs')?.scrollIntoView({behavior:'smooth',block:'start'}));}}>查看工作日历</button></aside></div><p className="care-review-note">未取得保养计划时保留待核；当前填写不代表实际保养或设备空闲。</p></section>
 <div className="care-toolbar"><label>办理责任视图<select value={c.role} onChange={(e) => dispatch({ type: "role", id: e.target.value })}>{roles.map((r) => <option value={r.id} key={r.id}>{r.name}</option>)}</select></label><span><Info size={16} />视图不授权限；投用不发机器指令、二次领料或自动验收。</span></div>
 <section className="ui-panel"><div className="ui-panel-head"><h2>办理全程</h2><span>按环节分别打开</span></div><section className="surface care-route"><Hint text="先核设备/resource/资格/占用，再定义、资源化、容量/日历、投用与后继验收；每步有自己的效力。"><button type="button" className="care-route-heading" onClick={() => setPanel("journey")}><ListChecks size={22} /><span><strong>这件事怎么办</strong><small>完整路线、条件与下一责任</small></span></button></Hint><div className="care-route-steps">{workflow.map((w, i) => <Hint key={w.title} text={`${w.before} 责任：${w.who}。`}><button type="button" className="care-route-step" onClick={() => showStep(i)}><span>{i + 1}</span><strong>{w.title}</strong></button></Hint>)}</div></section></section>
 <div className="care-layout"><aside className="surface care-queue"><header><h2>设备准备任务</h2><small>{tasks.length ? tasks.length + " 项" : "现有数据 无记录"}</small></header><label className="care-search">查找设备<input type="search" value={equipmentSearch} placeholder="设备编号、名称或状态" onChange={(e) => setEquipmentSearch(e.target.value)} /></label>{!tasks.some((t) => [t.code,t.title,state.cases[t.id].form.name,queueStatus(state.cases[t.id])].some((v) => String(v || "").toLowerCase().includes(equipmentSearch.trim().toLowerCase()))) && <div className="care-search-empty" role="status"><p>没有匹配的设备任务，请调整查找条件。</p><button type="button" onClick={()=>setEquipmentSearch('')}>清除查找条件</button></div>}{tasks.filter((t) => [t.code,t.title,state.cases[t.id].form.name,queueStatus(state.cases[t.id])].some((v) => String(v || "").toLowerCase().includes(equipmentSearch.trim().toLowerCase()))).map((t) => <Hint className="care-queue-hint" key={t.id} text={`${t.note} 查看此设备，其余记录保留。`}><button type="button" className={`care-task ${t.id === c.id ? "care-selected" : ""}`} aria-pressed={t.id === c.id} onClick={() => {
    dispatch({ type: "select", id: t.id });
    setTab(t.id === "new" ? "definition" : t.id === "restriction" ? "technical" : "capacity");
  }}><small>{t.code}</small><strong>{t.title}</strong><span>{queueStatus(state.cases[t.id])}</span></button></Hint>)}</aside>
 <div className="care-center"><section className="surface care-object"><header><Hint text="设备身份与生产资源分别有ID/版本；查看原资格与实际运行认知，不能从定义反推ready或idle。"><button type="button" className="care-object-link" onClick={() => setPanel("source")}><Factory size={23} /><span>{c.equipment?.id || task.code}<small>{c.equipment ? `正式定义 ${c.equipment.publishedRevision}` : "编制中 · 还没转成正式记录"}</small></span><ArrowRight size={18} /></button></Hint><span className="care-tag">{queueStatus(c)}</span></header><p>{task.note}</p><div className="care-axis-grid"><Fact label="设备 / 资源身份">{c.equipment?.id || "尚无正式设备"}<small>{c.resource?.id || "尚无生产资源，不代填设备ID"}</small></Fact><Fact label="技术资格">{c.qualification ? c.qualification.state === "restricted" ? "相关Scope受限（restricted）" : "仍待资格（unknown）" : "尚无本次资格事实"}</Fact><Fact label="现实运行 / 占用">未知（{c.actualOccupancy}）<small>{c.activeHold}，本页不清</small></Fact><Fact label="维修 / 复验">另在EQ02/EQ03办理<small>投用不是维修或两类验收通过</small></Fact><Fact label="能源 / 费用">没有本页实测/费用来源<small>未知不补0，日历不冒实耗/已付</small></Fact></div></section>
 <div className="care-tabs" role="tablist" aria-label="设备准备工作面">{tabs.map(([id, title]) => <button type="button" role="tab" key={id} id={`care-tab-${id}`} aria-controls={`care-panel-${id}`} aria-selected={tab === id} onClick={() => setTab(id)}>{title}</button>)}</div>
 <section className="surface care-work-panel" role="tabpanel" id={`care-panel-${tab}`} aria-labelledby={`care-tab-${tab}`}>
 {tab === "definition" && <><header className="care-section-heading"><div><h2>设备基本资料</h2><p>填写设备名称、类别与产能。</p></div></header><div className="care-form">{input("设备码", "code", Boolean(c.equipment))}{input("设备名称", "name", Boolean(c.equipment))}<label className="care-field">设备类别<select value={c.form.kind} disabled={locked || Boolean(c.equipment)} onChange={(e) => edit({ kind: e.target.value })}><option value="furnace">炉</option><option value="press">挤压机</option><option value="cnc">加工中心</option><option value="line">产线</option><option value="other">其他</option></select></label><p className="care-form-note">所属工厂与部门：未取得（现有设备台账未填部门名）</p>{input("每小时产能（kg/h）", "rate", Boolean(c.equipment))}{input("最大棒长（mm）", "maxLength", Boolean(c.equipment))}</div><div className="care-reference"><strong>{c.draft ? `${c.draft.id} / v${c.draft.version} / ${c.draft.revision}` : "尚未保存设备草稿"}</strong><p>设备资料发布后仍需办理投用。未填写的参数保持空白。</p>{c.equipment && <p>正式定义 {c.equipment.publishedRevision}；原冻结输入 {c.equipment.sourceDraftRevision}，两者相同。</p>}</div></>}
 {tab === "resource" && <><header className="care-section-heading"><div><h2>设备档案与可计划资源分别管理</h2><p>登记resource不自动生成容量、日历或现实idle。</p></div></header><div className="care-scope-strip"><Fact label="本例原kind">equipment</Fact><Fact label="sourceRef">{c.equipment ? `${c.equipment.id} / v${c.equipment.version}` : "设备尚未正式发布"}</Fact><Fact label="生产资源">{c.resource ? `${c.resource.id} / actualState=unknown` : "尚未登记"}</Fact></div><div className="care-form">{input("独立资源池名称", "poolName", Boolean(c.pool))}<div className="care-form-note">池 UOM 取原料单位；池登记只产生 poolId，不自动把设备挂进池或生成同时容量。</div></div>{c.pool && <div className="care-recorded"><Check size={18} /><span>{c.pool.id} / {c.pool.name} / {c.pool.uom}</span></div>}<div className="inline-note"><Info size={20} />设备每小时产能与同时可占用量是不同维度；新resource实际状态unknown，不补stopped/idle或ready。</div></>}
 {tab === "capacity" && <><header className="care-section-heading"><div><h2>有限窗容量，不是实际占用</h2><p>本例为共享正量，按原量/原单位发布，不能取默认数量 1。</p></div>{open("schema", "独占分支待核", "独占能力保留；原required/not闭合性疑点列准确指针交协调者，不静默修Schema。")}</header><div className="care-form"><label className="care-field">容量模式<select value={c.form.mode} disabled={locked || Boolean(c.capacity)} onChange={(e) => edit({ mode: e.target.value })}><option value="shared_quantity">共享正量（shared_quantity）</option><option value="exclusive">独占（exclusive），原量应NULL，当前契约待核</option></select></label><label className="care-field">同时容量（原单位）<input value={c.form.mode === "exclusive" ? "NULL" : c.form.capacity} disabled={locked || Boolean(c.capacity) || c.form.mode === "exclusive"} onChange={(e) => edit({ capacity: e.target.value })} /></label>{input("有效起点（带时区）", "from", Boolean(c.capacity))}{input("有效终点（带时区）", "until", Boolean(c.capacity))}</div><div className="care-reference"><strong>{c.capacity ? `${c.capacity.id} / ${c.capacity.quantity} ${c.capacity.uom}` : "尚无本次正式容量版"}</strong><p>约束版/影响集合和已有booking/实际hold由服务按完整Scope重核；本页不拿当前屏幕数量冒impactCount=0。</p></div></>}
 {tab === "calendar" && <><header className="care-section-heading"><div><h2>设备工作日历</h2><p>查看设备的工作、维护和休息安排。</p></div>{open("schema", "原分支待核", "当前有限分支仅shared working+holdAllowed=true；其它能力保留待准确契约复核。")}</header><div className="care-scope-strip"><Fact label="准确父容量版">{c.capacity?.id || "尚无父容量"}</Fact><Fact label="时区 / 来源">Asia/Shanghai / 班次来源未取得</Fact><Fact label="日历覆盖窗">{c.form.from} → {c.form.until}</Fact></div><div className="care-form"><label className="care-field">区间性质<select value={c.form.intervalKind} disabled={locked || Boolean(c.calendar)} onChange={(e) => edit({ intervalKind: e.target.value })}><option value="working">工作</option><option value="maintenance">维护计划</option><option value="break">休息</option><option value="unavailable">不可用</option></select></label><p className="care-form-note">填写日历时间和计划工作量，维护安排不代表保养已经完成。</p>{input("计划工作量", "workCapacity", Boolean(c.calendar))}{input("可预留量", "holdCapacity", Boolean(c.calendar))}</div><div className="care-calendar-preview"><span>原窗口</span><strong>{c.form.intervalKind === "working" ? "工作计划段" : "当前选择为计划性质，未代表实际维护发生"}</strong><small>08:00 ───────────── 16:00 · +08:00<br />按当前班次安排展示</small></div>{c.calendar && <div className="care-recorded"><Check size={18} /><span>{c.calendar.id} / 父 {c.calendar.parentCapacity}；现实状态仍unknown。</span></div>}</>}
 {tab === "technical" && <><header className="care-section-heading"><div><h2>设备投用</h2><p>记录设备投用时间，验收与使用资格另行确认。</p></div></header><div className="care-form">{input("实际投用时刻（新安装原事实）", "actualAt", Boolean(c.commission))}<div className="care-form-note">kind=new_install；实际 crew、身份与参与证据均未取得；投用冻结输入独立于设备定义。</div></div><dl className="facts care-record-facts"><dt>当前资格选择</dt><dd>{c.qualification ? `current / ${c.qualification.id} / v${c.qualification.version}` : "uninitialized：仅原选择，不预填control版本；服务须锁设备父核absence"}</dd><dt>实际投用结果</dt><dd>{c.commission ? "已记录投用，仍待资格（commissioning_recorded_pending_qualification）" : "尚未记录"}</dd><dt>当前Scope限制</dt><dd>{c.restriction ? "已记录受限（restricted），原投用历史仍保留" : "尚无本次限制记录，不代表当前可开工"}</dd><dt>机器/库存影响</dt><dd>未发送开停机指令，也未再次领料；投用记录不代现场实际开工。</dd></dl><div className="inline-note"><ShieldCheck size={20} />投用记录qualification只能unknown/restricted；安全/功能验收和有限恢复在EQ03，当前占用、其它故障/产品质量、日历与新排程门仍另核。</div></>}
 {tab === "history" && <><header className="care-section-heading"><div><h2>原版本、计划与实际结果可追</h2><p>本地摘要不冒完整canonical响应；UNKNOWN保原输入/窗口/源。</p></div></header>{c.history.length ? <ol className="care-history-list">{c.history.map((h, i) => <li key={i}><strong>{h.command}</strong><small>{h.reference || "本动作结果独立记录"}</small></li>)}</ol> : <p className="care-no-events">暂无本包新记录；原定义/资源或原key仍保留。</p>}<div className="care-reference"><strong>下一责任与能力边界</strong><p>设备/资源基础准备后交计划；投用交EQ03独立安全/功能验收；故障与维修交EQ02。能源实测/分摊另属ENE，不把计划工作量当kWh或费用。</p><p>预防维护计划可来自真实maintenance_order日历来源，但本页没有新造通用“完成保养”API；提醒不等实际保养。原exclusive和非working能力没有删，只保留原契约待核。</p></div></>}
 {groups[tab] && <div className="care-task-actions">{groups[tab].map((id) => <Hint key={id} text={`${actions[id].label}：看准确输入、同版资料及独立效力，不是统一通过。`}><button type="button" className="button" onClick={() => show(id)}>{actions[id].label}<ArrowRight size={15} /></button></Hint>)}</div>}
 </section>{(c.error || c.notice) && <div className={`care-feedback ${c.error ? "care-feedback-error" : ""}`} role={c.error ? "alert" : "status"}>{c.error ? <Warning size={18} /> : <Check size={18} />}<span>{c.error || c.notice}</span></div>}
 </div><aside className="surface care-context"><header><ShieldCheck size={23} /><h2>本步效力不代其它状态</h2></header><p>按所选设备、当前版本、原始依据和授权范围逐步办理；设备定义/资源/资格与现实占用不混同。</p><div className="care-context-facts"><Fact label="当前责任">{roles.find((r) => r.id === c.role)?.name || "未指定"}</Fact><Fact label="设备 / 生产资源">{c.equipment?.id || "未正式设备"}<small>{c.resource?.id || "无生产资源"}</small></Fact><Fact label="当前本轮查阅">{c.sourceRead ? "已看原来源，不等批准" : "尚未核本轮原来源"}</Fact></div><Hint className="care-full-hint" text="查看设备/部门/资源源、原定义T、当前资格、原容量和日历影响；缺证不补0或默认版本。"><button type="button" className="button care-full" onClick={() => setPanel("source")}>查看办理前完整依据</button></Hint>{c.unknown && open("unknown", "只查原日历回执", "保原resource/capacity/window/input/key，不换键发布。")}<div className="care-boundary"><h3>本页不会自动</h3><ul><li>把发布定义当投用或ready。</li><li>把登记资源当实际idle。</li><li>因容量/日历清现实hold。</li><li>因投用发机器/二次领料。</li><li>把计划当维修、能耗或费用。</li></ul></div>{open("boundary", "准确范围与未覆盖", "EQ01九身份有限分支；验收、维修、能源后继不在本页造接口。")}</aside></div>
 <footer className="care-footer">业务资料，无网络/真实设备或数据库动作。会话保草稿/记录，重挂清本轮查阅；独占页面不授运行权限。</footer>
 <Notices title="例外与结果" note="以下情形各自独立判定，不能用前一步的结果替代。" items={[{ title: "发布定义 ≠ 已投用", text: "设备定义发布后，投用仍单独办理；发布记录不能当作设备已可开工。", tone: "warn" }, { title: "登记资源 ≠ 实际空闲", text: "生产资源登记后实际状态仍为 unknown；不因登记资源就写 idle 或 ready。", tone: "warn" }, { title: "计划容量 ≠ 现实占用", text: "容量与日历是计划约束；现实 hold 不因发表容量而清除，也不据此推定已占用多少。", tone: "info" }, { title: "完修复验不在本页", text: "投用后的独立安全与功能验收在 EQ03；本页不代验收、不代恢复资格。", tone: "info" }, { title: "能源与费用不补 0", text: "本页没有实测能耗或费用来源；未知不补 0，日历计划工作量不当 kWh 或已付金额。", tone: "info" }]} />
 </div>{panel && <Detail title={panel === "step" ? `${step + 1}. ${workflow[step].title}` : ["evidence", "execute"].includes(panel) ? `${actions[action].label} · ${panel === "evidence" ? "原资料" : "确认本步"}` : titles[panel]} close={close}>
 {panel === "source" && <><dl className="facts"><dt>原设备 / 正式定义</dt><dd>{c.equipment ? `${c.equipment.id} / v${c.equipment.version} / ${c.equipment.publishedRevision}` : "编制中，未转成正式设备，不补对象版本"}</dd><dt>真实资源 / 能力</dt><dd>{c.resource ? `${c.resource.id} / v${c.resource.version} / actualState=unknown` : "未登记，不用equipment.id冒resourceId"} / {c.capacity?.id || "暂无容量版"}</dd><dt>当前完整性</dt><dd>{c.id === "missing" ? "证据/完整影响来源未齐，保未正式" : c.id === "changed" ? "来源版本已变化，回完整准备，原事实保留" : c.unknown ? "原日历效力待核，不补发布成功" : "本例资料预置完整，非正式服务核验通过"}</dd><dt>技术与实际现场</dt><dd>资格只本Scope原依据；现实占用unknown，未决hold及其它故障/产品质量由当前真实源核。</dd><dt>人员 / 能源 / 费用</dt><dd>投用 crew 与参与原件未取得；本人/独立验收另核。无能耗实测或费用来源，不补0。</dd></dl><div className="inline-note"><Info size={19} />原logical端渠道、当前IAM、人员资格/现场绑定及外层意图/依赖/批准由服务核，界面不扩Web/触摸/移动或AI准入。</div><button type="button" className="button primary wide" onClick={() => {
    dispatch({ type: "read" });
    close();
  }}>已看本轮原来源，返回</button></>}
 {panel === "journey" && <>{workflow.map((w, i) => <Hint key={w.title} className="care-route-detail-hint" text={`${w.before} 完成证据：${w.done}`}><button type="button" className="care-route-detail" onClick={() => showStep(i)}><span>{i + 1}</span><div><strong>{w.title}</strong><small>{w.who} · {w.before}</small></div><ArrowRight size={18} /></button></Hint>)}<div className="inline-note">缺源/来源变化回准备；UNKNOWN查原key。表单可编辑与正式可办理分开。</div></>}
 {panel === "step" && <><h3>谁负责</h3><p>{workflow[step].who}</p><h3>前提与步骤</h3><p>{workflow[step].before}</p><h3>完成证据</h3><p>{workflow[step].done}</p><div className="inline-note"><Info size={19} />{workflow[step].boundary}</div><button type="button" className="button primary wide" onClick={() => {
    setTab(step === 1 ? "definition" : step === 2 ? "resource" : step >= 3 ? "technical" : "definition");
    close();
  }}>返回对应工作面</button><button type="button" className="button wide" onClick={() => setPanel("journey")}><ArrowLeft size={16} />回全程路线</button></>}
 {["evidence", "execute"].includes(panel) && <><p>{evidence[action]}</p><dl className="facts"><dt>准确命令</dt><dd>{actions[action].command}</dd><dt>设备或资源档案 / 当前版本</dt><dd>{c.equipment ? `${c.equipment.id} / v${c.equipment.version}` : "target=NULL新定义"}<br />{c.resource ? `${c.resource.id} / v${c.resource.version}` : "无真实生产资源"}</dd><dt>原资料选择</dt><dd>原始政策、证据与完整校验/依赖报告均未取得；批准与依赖由原职责核，不由 UI 勾选签发。</dd><dt>独立状态</dt><dd>真实占用unknown、现存hold未清；energy/费用无来源不补0；不发机器命令/二次领料。</dd></dl>{panel === "evidence" ? <button type="button" className="button primary wide" onClick={() => {
    dispatch({ type: "confirm", action });
    setPanel("execute");
  }}>已核同版原资料，查看本步效力</button> : <><p className="care-block-reason">{issue(c, action) || "仅修改业务资料状态，不发真实请求。"}</p><button type="button" className="button primary wide" disabled={Boolean(issue(c, action))} onClick={() => {
    dispatch({ type: action });
    close();
  }}>{actions[action].label}</button><button type="button" className="button wide" onClick={() => setPanel("evidence")}>返回本动作原资料</button></>}</>}
 {panel === "schema" && <><h3>能力保留，当前原契约闭合性待核</h3><p>准确equipment484 publishCapacity原payload同时required capacity，exclusive分支又not required capacity；正文要求exclusive显式NULL，两者需协调者实际复核。</p><p>publishCalendar非working/hold空值与部分oneOf required/not结构也存在疑点。本页只做shared_quantity+working+holdAllowed=true、shift来源的可表达代表；exclusive、维护/休息等输入可查看但阻断正式办理，未删能力、未改原Schema。</p><p>准确原JSON路径、pointer、required/not节点和selected身份在本包独立《原契约分支待核.json》，由协调者裁定是否方案差异及最小修正。</p></>}
 {panel === "unknown" && <><div className="inline-note care-warn"><Warning size={19} />原日历提交结果未知，不换key再次发布。</div><dl className="facts"><dt>原key / 输入</dt><dd>{c.unknown?.key}<br />{c.unknown?.input}</dd><dt>原资源 / 容量 / 窗</dt><dd>{c.unknown?.resource} / {c.unknown?.capacity}<br />{c.unknown?.window}</dd><dt>当前效力</dt><dd>待原回执核对，不补成功或impactCount=0。</dd></dl><button type="button" className="button primary wide" onClick={() => dispatch({ type: "query" })}><MagnifyingGlass size={17} />查同一原日历回执</button>{c.queried && <p role="status">仍未确认，保原key/resource/capacity/window，无第二次发布。</p>}</>}
 {panel === "boundary" && <><p>EQ01 actualActions∩当前516为9：设备主数据3、生产资源/池登记2、容量/日历2、投用/限制2。不是报障维修工单或独立验收恢复页。</p><p>本包仅新设备、equipment资源、独立池、shared/working日历、新安装投用与当前Scope限制；全部既有amend、其它kind源、exclusive/非working待核、完整影响/治理、其它投用basis/历史观察、EQ02维修/EQ03验收及ENE未实现。</p><p>投用仍待资格，不造fake0/版本/批准或同名泛接口。准确B/R/渠道及未覆盖见独立交付，端可见不授正式许可。</p></>}
 {panel !== "step" && <button type="button" className="button wide" onClick={close}><ArrowLeft size={16} />保留原记录，返回任务</button>}
 </Detail>}</div></>;
}
