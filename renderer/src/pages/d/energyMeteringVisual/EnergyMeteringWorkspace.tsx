// @ts-nocheck — 视觉稿移植（九十节）
import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, useId } from "react";
// phosphor-icons 内联替换（视觉稿移植）
const ArrowRight=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>;
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;
const X=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>;
const ListChecks=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 4h1.5M2 8h1.5M2 12h1.5M5.5 4H14M5.5 8H14M5.5 12H14"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;
const Check=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 5"/></svg>;
const Gauge=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2a6 6 0 0 0-6 6c0 2 1 3.5 2 4.5h8c1-1 2-2.5 2-4.5a6 6 0 0 0-6-6zM8 8l2.5-2.5M5 11.5h.01M11 11.5h.01"/></svg>;
const Lightning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 1.5L3.5 9H7l-1 5.5L11.5 7H8l1-5.5z"/></svg>;;
import { useWorkspaceReducer, useWorkspaceState } from '../customerDemand/WorkspaceSession';
import { actions, roles, tasks, route, initialMeteringState, meteringReducer, current, preview, queueStatus, issue, decimal, text } from "./meteringModel";
import { Queue, Notices } from '../maintenanceJourneyVisual/equipmentSurface';
import "./energyMetering.css";
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import EnergySummaryReview from './EnergySummaryReview';
// N26 · ENE-01 表计与读数：四节点定位条（表计台账 → 绑定 → 读数 → 用量确认）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const ENE_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '表计台账', hint: '本页：energy_meter 1 条 LEGACY 占位（非真实表计）、绑定 0、在用表 0', state: 'current' },
  { no: 2, label: '绑定', hint: '表计绑定与换表；新库绑定 0 条', state: 'todo' },
  { no: 3, label: '读数', hint: '能源读数与用量草稿；新库读数 0、用量草稿 0', state: 'todo' },
  { no: 4, label: '用量确认', hint: '用量确认与分摊；新库分摊 0 条', state: 'todo' },
];
export const ENE_STEPPER_GOAL = '表计台账 → 绑定 → 读数 → 用量确认';
export const ENE_STEPPER_HINT = '本页真口径：能源计量台账未建立（energy_meter 1 条 LEGACY 占位、绑定 0、在用表 0、读数 0、用量 0、分摊 0），本页只做只读核对。';

const meterTodoMeta = { normal:["100 → 110","倍率 2 · 20 kWh","计量复核 赵工","待确认","info"], newChannel:["读数待核","回路 unknown","计量配置 周工","待登记","info"], configuration:["倍率 2","08:00 起至撤销","计量配置 周工","待发布","info"], epoch:["初值 0","物理表 BC-2026-B","计量配置 周工","待登记","info"], replacement:["110 / 5","两表分段","计量配置 周工","待登记","warn"], reset:["110 → 0","同表新纪元","计量配置 周工","待登记","info"], rollover:["990 → 10","回卷次数与模数按表具档案","计量配置 周工","待登记","warn"], zero:["0 → 0","真实 0 kWh","计量复核 赵工","待确认","info"], gap:["100 / 110 / 120","倍率 2 → 3","计量复核 赵工","待补观察","warn"], estimate:["估算 110","方法 R2 + 独立批准","计量复核 赵工","待确认","warn"], consumed:["原量 20 · 净占 15","修订影响待核","计量复核 赵工","待限制","danger"], capture:["承接已捕获事件","不重复 capture","原值采集 李师傅","待观察","info"], late:["读于 9 月","创建 10 月","原值采集 李师傅","期间已关","warn"], missing:["原值缺失","非空列不补 0","原值采集 李师傅","待补齐","danger"], unknown:["待查回执","用量键待核","计量复核 赵工","结果待核","warn"] };
const meterTodoRows = tasks.map((t) => { const m = meterTodoMeta[t.id] || ["读数待核","数量待核","责任岗待核","待核","info"]; return { id: t.id, no: t.code, name: t.title, note: t.note, amount: m[0], amountNote: m[1], owner: m[2], status: m[3], tone: m[4] }; });
function displayReadingTime(value){
 if(!value)return '待填写';
 const match=String(value).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})?$/);
 return match?`${match[1]}年${match[2]}月${match[3]}日 ${match[4]}${match[5]?':'+match[5]:''}${match[6]?' '+match[6]:''}`:value;
}
let closeMeteringTip = null;
function Hint({ text: text2, children, className = "" }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef(null);
  const show = () => {
    closeMeteringTip?.();
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    closeMeteringTip = close;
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
      if (closeMeteringTip === close) closeMeteringTip = null;
    };
  }, [open]);
  return <span ref={ref} className={`emeter-hint ${className}`} tabIndex={children.props.disabled ? 0 : void 0} aria-describedby={open ? id : void 0} onMouseEnter={show} onFocus={show} onMouseLeave={() => {
    if (!ref.current?.contains(document.activeElement)) setOpen(false);
  }} onBlur={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }}>{React.cloneElement(children, { "aria-describedby": open ? id : void 0 })}{open && <span id={id} role="tooltip" className="emeter-tooltip">{text2}</span>}</span>;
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
  return <div className="emeter-detail-layer"><div className="emeter-scrim" aria-hidden="true" onClick={close} /><section className="emeter-detail" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}><header><div><small>能源计量事实 · 业务资料</small><h2 id={id}>{title}</h2></div><Hint text="保留当前任务与记录，关闭详情返回原位置。"><button type="button" className="emeter-close" aria-label="关闭计量详情" onClick={close}><X size={22} /></button></Hint></header><div className="emeter-detail-body">{children}</div></section></div>;
}
function Fact({ label, children }) {
  return <div className="emeter-fact"><small>{label}</small><strong>{children}</strong></div>;
}
const labels = { unknown: "未知", unconfirmed: "原观察已收，未确认", confirmed: "已确认", withdrawn: "当前确认已撤回", restricted: "当前受限", active: "配置已生效", retired: "已退役", actual: "实测来源", estimated: "估算", measured: "实测确认", rollover: "同纪元回卷", reset: "同表清零换纪元", replacement: "实际换表" };
const explanation = { register: "真实site/code/UOM与actualBoundary原件，只channel unknown，不创建物理表/配置或确认量。", configure: "真实channel/CAS和完整configuration、捕获前真实业务T/内容/依赖/报告/批准；完整segment/目标与当时部门context，freeExpressionsAllowed=false。", restrictChannel: "当前channel和真实reason原件；保旧segment/观察/用量与后继义务，不把限制当退役。", retire: "真实channel和closure原件，完整后继义务实际已闭合的独立任务才可退役；不删除历史。", epoch: "已有真实meter/CAS、epochNo/真实startedAt/非负initialValue及证据，epoch不可变没有假committedVersion；0是真初值。", transition: "同channel真实两端确认revision及epoch/实际时刻/原件；reset同表新epoch、replacement不同表新epoch、rollover同epoch且原次数/模数齐。", observe: "完整原值/readAt/实际meterRevision/actual或estimated/namespace+key/原件；只unconfirmed。manual不造device，registered_event一条原event同事务只消费到该reading。", confirm: "真实readingControl、readingId+createdAt锚和同meter/epoch/readAt、值/确认方式/规则与原观察/方法证据；estimated另核真实方法/独立批准。", correctReading: "当前control/previousRevisionId和完整新确认正文，旧观察与确认版留存；全部后继使用/期间/重大纠正批准另核。", withdraw: "当前readingControl和真实withdrawal原件，当前confirmationRevisionId=NULL，非原累计值0，不删除过去观察。", usage: "同epoch/真实原件、existingInterval NULL或真实原根、完整窗口和全部segments；缺倍率边界待核，不按时长插值或新铸重叠quota。", correctUsage: "原interval/CAS及同根完整segments新修订；原已净占用/下游成本/期间影响齐，不改旧run冻结输入或恢复重复额度。", restrictUsage: "原interval/CAS与真实reason，R restricted且quantity=NULL；原已占用/历史不被抹掉，不退钱或释放额度。" };
export default function EnergyMeteringWorkspace() {
  const [state, dispatch] = useWorkspaceReducer("energy.metering.workspace.v1", meteringReducer, initialMeteringState), [tab, setTab] = useWorkspaceState("energy.metering.tab.v1", "reading");
  const [panel, setPanel] = useState(null), [action, setAction] = useState("observe"), [step, setStep] = useState(0);
  const [taskSearch, setTaskSearch] = useWorkspaceState("energy-metering-task-search", "");
  const close = useCallback(() => setPanel(null), []);
  useLayoutEffect(() => {
    dispatch({ type: "begin_review_session" });
  }, [dispatch]);
  const c = current(state), f = c?.form, p = preview(c), task = tasks.find((t) => t.id === c?.id), locked = Boolean(c?.unknown), edit = (patch) => dispatch({ type: "edit", patch });
  const field = (label, key, disabled = false) => <label className="emeter-field">{label}<input value={f?.[key] ?? ""} disabled={locked || disabled} onChange={(e) => edit({ [key]: e.target.value })} /></label>;
  const open = (name, label, hint) => <Hint text={hint}><button type="button" className="link" onClick={() => setPanel(name)}>{label}<ArrowRight size={15} /></button></Hint>;
  const act = (a) => <Hint text={explanation[a]}><button type="button" className="button secondary" onClick={() => {
    setAction(a);
    setPanel("action");
  }}>{actions[a].label}</button></Hint>;
  const stale = c?.usage && c.current?.revision !== c.usage.readingRevision;
  const usageSourcePending = !c?.sourceComplete || c?.sourceChanged;
  const available = c?.usage?.state === "confirmed" && !stale && !usageSourcePending && !locked && c.channel?.state === "active"
    ? text(decimal(c.usage.quantity) - decimal(c.netConsumed))
    : null;
  if (!c) {
    return <><NodeStepper steps={ENE_NODE_STEPS} goal={ENE_STEPPER_GOAL} currentHint={ENE_STEPPER_HINT} /><EnergySummaryReview /><div className="emeter-workspace"><div className="emeter-main"><header className="emeter-heading"><div><small>能源计量 / ENE-01</small><h1>表计读数与用量确认</h1><p>表计、读数与用量资料</p></div><span className="emeter-demo">计量任务</span></header><section className="surface emeter-queue"><h2>具体计量任务</h2><p role="status">现有数据没有计量任务：energy_meter 仅有迁移占位、energy_reading / energy_usage_interval 等 0 行（现有数据计数口径）。本页保留办理骨架，不预置演练案例与计量编号。</p><p>有真实读数与用量来源后，本页按原表计、观察与确认流程办理。</p></section></div></div></>;
  }
  return <><NodeStepper steps={ENE_NODE_STEPS} goal={ENE_STEPPER_GOAL} currentHint={ENE_STEPPER_HINT} /><EnergySummaryReview /><div className="emeter-workspace"><div className="emeter-main" inert={Boolean(panel)}><header className="emeter-heading"><div><small>能源计量 / ENE-01</small><h1>表计读数与用量确认</h1><p>表计、读数与用量资料</p></div><span className="emeter-demo">计量任务</span></header>
 <p className="ui-hint">表计绑定换表与读数：原观察、当前确认、标准用量及金额成本分轴。</p><section className="pw-summary emeter-summary" aria-label="当前计量概况"><div><span>当前计量点</span><strong>BC-2026-A</strong><small>计量任务 {task.code}</small></div><div className="is-info"><span>读数 / 用量</span><strong>{p.quantity === null ? "待核 · 非 0" : `${p.quantity} kWh`}</strong><small>原观察与独立确认分两层</small></div><div><span>责任岗</span><strong>{roles.find((r) => r.id === c.role)?.name || "责任待核"}</strong><small>采集与复核不同人</small></div><div className="is-warn"><span>当前状态</span><strong>{queueStatus(c)}</strong><small>本工作区不出分摊与金额</small></div></section><Queue title="当前待办计量任务" note="选择一条任务查看其读数、配置与用量依据。" rows={meterTodoRows} value={c.id} onChange={(id) => dispatch({ type: "select", id })} columns={["任务号", "计量事项", "读数 / 用量", "责任岗", "状态"]} footer="原观察、独立确认与标准用量分别留存；本工作区只办计量事实，不分摊能源费用、不确认金额。"  fold/><section className="emeter-review" aria-label="表计读数明细"><div className="emeter-review-head"><div><small>能源 / 计量任务 · {task.code}</small><h2>{task.title}</h2><p>当前资料 · 当前表计与读数</p></div><span>{queueStatus(c)}</span></div><div className="emeter-review-grid"><div className="emeter-review-scroll"><table><thead><tr><th>计量任务</th><th>读取时间</th><th>本次读数</th><th>已登记读数</th><th>状态</th></tr></thead><tbody><tr><td><button type="button" onClick={()=>setPanel('source')}>{task.code}</button></td><td>{displayReadingTime(f.readAt)}</td><td><label><input aria-label="本次表计读数" value={f.value} disabled={locked||Boolean(c.current)} onChange={e=>edit({value:e.target.value})} placeholder="待填写"/></label></td><td>{c.current?c.current.raw:'尚未登记'}</td><td>{c.current?'请核当前确认':'待读数登记'}</td></tr></tbody></table></div><aside><small>当前读数</small><strong>{f.value===''||f.value==null?'尚未填写':f.value}</strong><p>读取时间：{displayReadingTime(f.readAt)}</p><button type="button" onClick={()=>{setTab('reading');requestAnimationFrame(()=>document.querySelector('.emeter-tabs')?.scrollIntoView({behavior:'smooth',block:'start'}));}}>查看读数办理</button></aside></div><p className="emeter-review-note">当前填写与已登记读数分别显示；填写不会确认用量。</p></section><div className="emeter-toolbar"><label>责任视图<select value={c.role} onChange={(e) => dispatch({ type: "role", id: e.target.value })}>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label><span><Info size={17} />切换视图不授权限；没有真实仪器、付款退款或二次耗量。</span></div>
 <section className="ui-panel" aria-label="办理全程与岗位职责"><div className="ui-panel-head"><h2>办理全程与岗位职责</h2><span>{route.length} 步 · 点击查看本步前提</span></div><section className="surface emeter-route"><Hint text="先核物理表/边界→原观察/实际变换→独立确认→标准用量→ENE02分摊与费用；每步都有独立来源和效力。"><button className="emeter-route-heading" onClick={() => setPanel("journey")}><ListChecks size={23} /><span><strong>这件事从哪里开始，怎样交到下一岗</strong><small>完整路线 / 本步前提 / 当前缺项</small></span></button></Hint><div className="emeter-route-steps">{route.map((r, i) => <Hint key={r.title} text={`${r.before} ${r.boundary}`}><button onClick={() => {
    setStep(i);
    setPanel("step");
  }}><span>{i + 1}</span>{r.title}</button></Hint>)}</div></section></section>
 <div className="emeter-layout"><aside className="surface emeter-queue"><h2>具体计量任务</h2><label className="emeter-task-search">查找表计或读数任务<input type="search" value={taskSearch} onChange={e=>setTaskSearch(e.target.value)} placeholder="输入任务编号或读数内容"/></label><div className="emeter-task-search-status"><span role="status">显示 {tasks.filter(t=>`${t.code} ${t.title}`.toLowerCase().includes(taskSearch.trim().toLowerCase())).length} / {tasks.length} 项</span>{taskSearch&&<button type="button" onClick={()=>setTaskSearch("")}>清除筛选</button>}</div><p role="status">当前查看：{task.code} · {task.title}。{taskSearch&&!`${task.code} ${task.title}`.toLowerCase().includes(taskSearch.trim().toLowerCase())?"当前任务不在筛选结果中，仍可继续查看。":""}</p>{!tasks.some(t=>`${t.code} ${t.title}`.toLowerCase().includes(taskSearch.trim().toLowerCase()))&&<p role="status">没有找到符合条件的任务，可清除筛选查看全部。</p>}<p>每件事有自己的原件与历史，不依赖其它工作区状态。</p>{tasks.filter(t=>`${t.code} ${t.title}`.toLowerCase().includes(taskSearch.trim().toLowerCase())).map((t) => <Hint key={t.id} text={t.note}><button className={c.id === t.id ? "emeter-task selected" : "emeter-task"} onClick={() => dispatch({ type: "select", id: t.id })}><small>{t.code}</small><strong>{t.title}</strong><span>{queueStatus(state.cases[t.id])}</span></button></Hint>)}</aside><div className="emeter-content"><section className="surface emeter-object"><div className="emeter-title"><div><small>{task.code}</small><h2>{task.title}</h2></div>{open("source", "查看表计、读数与计量依据", "真实meter/revision、epoch、channel/segment/倍率/目标、读数锚createdAt、原批准/期间及采集来源；不把page_slice当完整源。")}</div><div className="emeter-facts"><Fact label="计量回路">{c.channel ? `${labels[c.channel.state]} · v${c.channel.version}` : "尚未登记"}<small>{c.channel?.id || "NULL"}</small></Fact><Fact label="表计计数区间">{c.epoch?.id || "尚无计数区间"}<small>{c.epoch?.meter || "已有物理表B，待登记实际初值"}</small></Fact><Fact label="当前读数确认">{c.current ? labels[c.current.state] : "尚无本条观察"}<small>{c.current?.revision || "尚无确认记录"}</small></Fact><Fact label="标准用量 / 金额">{c.usage?.quantity ?? "待核"} {c.usage?.quantity !== null && c.usage ? "kWh" : ""}<small>金额、估值及成本待核</small></Fact></div>{c?.id === "replacement" && <details className="emeter-transition"><summary>查看换表前后读数</summary><p><strong>旧表 BC-2026-A：</strong>换表前终值 110，原确认已完成。</p><p><strong>新表 BC-2026-B：</strong>换表后初值 5，原确认已完成。</p><p>两表累计读数不能直接相减；分别核对各自时段的用量。{c.transitions.length ? "本例已登记换表记录。" : "换表记录尚未登记。"}</p><button type="button" className="button" onClick={() => setTab("transition")}>查看换表依据与记录</button></details>}<p className="inline-note">累计读数、期间用量和部门分摊需分别核对；金额未取得时保留待核。</p>{!c.sourceComplete && <p className="emeter-block">累计读数尚未取得，请核对原始资料。</p>}{c.sourceChanged && <p className="emeter-block">当前来源变化需重准备；原值与历史保留。</p>}</section>
 {c.unknown && <section className="surface emeter-unknown"><h2>原用量提交未确认</h2><p>{c.unknown.key}</p>{open("unknown", "只查询原用量回执", "保原epoch/窗口/segments与冻结输入，不换key重确认。")}</section>}
 <nav className="emeter-tabs" aria-label="计量办理步骤">{[["reading", "原观察与独立确认"], ["configuration", "边界与完整配置"], ["transition", "计数初值与实际换表"], ["usage", "分段标准用量"], ["history", "原结果与后继"]].map(([id, t]) => <Hint key={id} text={{ reading: "原观察actual/estimated不可变，当前确认measured/estimated另层；撤回NULL不等0。", configuration: "逻辑channel不等物理meter；真实T/全部目标/倍率窗与旧binding分责。", transition: "回卷次数/模数有据、换表两端分段，不能直接减不同表的累计值。", usage: "同epoch稳定根、全部真实边界与冻结倍率，缺读不插值，真实0合法。", history: "原R与当前净效力、期间和费用责任分开；unknown只查原key。" }[id]}><button className={tab === id ? "active" : ""} onClick={() => setTab(id)}>{t}</button></Hint>)}</nav>
 <section className="surface emeter-editor">
 {tab === "reading" && <><h2>登记原示数，独立确认另一步</h2><div className="emeter-form">{field("实际抄表时间（含时区）", "readAt", Boolean(c.current))}{field("表计累计读数", "value", Boolean(c.current))}</div><details className="emeter-observation"><summary>核对本次读数填写</summary><div aria-live="polite"><dl className="emeter-source"><dt>计量任务</dt><dd>{task.code} · {task.title}</dd><dt>测量时刻</dt><dd>{f.readAt||'待填写'}</dd><dt>本次原累计示数</dt><dd>{f.value===''||f.value==null?'待填写':f.value}</dd><dt>已有原观察</dt><dd>{c.current?`${c.current.raw} · ${c.current.readAt}`:'尚未登记'}</dd></dl><p>当前填写与已有原观察分别列示；查看不会登记读数或确认用量。</p></div></details><p>请核对读数来源；同一条读数不应重复登记。</p><div className="emeter-observation"><Fact label="本任务原来源">{c.id === "capture" ? "设备已采集记录" : c.id === "estimate" ? "有依据的人工估算" : "人工抄录"}</Fact><Fact label="本条不可变原值">{c.current ? `${c.current.raw} / ${labels[c.current.rawKind]} / ${c.current.readAt}` : "尚未正式观察"}</Fact></div><div className="emeter-actions">{act("observe")}{open("capture", "手工和采集原事件的区别", "manual不造device；registered_event逐值核真实device/binding/event/capture/nativeDigest及今日admit_existing_capture，不重新capture或重复主效力。")}</div>
 <hr /><h3>读数确认与更正</h3><div className="emeter-form">{field("独立确认值", "confirmValue")}<label className="emeter-field">确认方式<select value={f.confirmKind} disabled={locked} onChange={(e) => edit({ confirmKind: e.target.value })}><option value="measured">实测确认</option><option value="estimated">按已批准方法估算</option></select></label>{field("追加更正的新确认值", "correctValue")}</div><p className="inline-note">估算读数需核对估算依据；更正会保留原读数。</p>{c.current && <div className="emeter-facts"><Fact label="读数记录 / 登记时间">{c.current.id}<small>{c.current.createdAt}</small></Fact><Fact label="当前确认数值">{c.current.value === null ? "无当前确认" : c.current.value}<small>{c.current.kind ? labels[c.current.kind] : "尚未确认/已撤回"}</small></Fact><Fact label="实际抄表时间">{c.current.readAt}</Fact><Fact label="当前确认版本">v{c.current.controlVersion}<small>{c.current.revision || "NULL"}</small></Fact></div>}<div className="emeter-actions">{act("confirm")}{act("correctReading")}{act("withdraw")}</div>{c.id === "late" && <p className="emeter-block">原readAt=9月，真实createdAt=10月；原发生期已关且缺有界重开。保原值，不能改period/readAt绕关。</p>}</>}
 {tab === "configuration" && <><h2>逻辑边界、真实物理段与受益目标</h2><div className="emeter-form">{field("真实计量边界code（≤64）", "code")}{field("完整配置validFrom", "configFrom")}{field("validUntil（空明确至撤销）", "configUntil")}{field("本原T冻结倍率", "multiplier")}</div><div className="emeter-config"><h3>独立配置任务已准备的真实T</h3><p>YW-2026-T-R5 / 原内容摘要 / 依赖 / 完整报告 / 准确批准。channel已有真实头，segment引用既有METER-A revision/epoch-A与UOM-kWh；倍率2、08:00起至撤销。普通网页输入变化需另真实T/批准，不沿旧T发布。</p><p>完整target：设备A为主受益人，departmentContext=生产一部；context不是第二份份额。全部目标/拓扑/边界原件冻结，旧energy_meter_binding只辅助历史，不双算比例。</p></div><div className="emeter-actions">{act("register")}{act("configure")}{act("restrictChannel")}{act("retire")}</div>{c.configuration && <p className="emeter-result">配置 {c.configuration.id} / segment {c.configuration.segment} / 倍率{c.configuration.multiplier} / {c.configuration.from}→至撤销。只本步active，无自动读数或用量。</p>}</>}
 {tab === "transition" && <><h2>计数初值与实际变换各自有据</h2><div className="emeter-form">{field("已有物理表B实际epoch初值", "initialValue")}{field("真实epoch.startedAt", "epochStarted")}</div><p>物理表B与meter revision由已有真实档案提供，本页不创建表计或赋旧读数授权。counter epoch不可变没有假CAS版本，登记初值不发清零命令。</p><div className="emeter-actions">{act("epoch")}</div><hr /><h3>{labels[c.id] || "选择独立换表/reset/回卷任务"}</h3><div className="emeter-form">{field("实际变换effectiveAt", "transitionAt")}{field("真实回卷次数（本原件确证1）", "wrapCount")}{field("真实回卷模数（本原件1000）", "modulus")}</div><div className="emeter-transition"><strong>原两端关系</strong><p>{c.id === "replacement" ? "旧METER-A / epoch-A终值110 → 新METER-B / epoch-B初值5；两侧独立原确认版均已完成。" : c.id === "reset" ? "同METER-A：旧epoch-A终110 → 新epoch-A-RESET初0；同物理表，不同真实计数纪元。" : c.id === "rollover" ? "同表同纪元：示数回落后原差为负；只有确证回卷次数 × 模数才换算增量，原示数保持。" : "真实两端确认原件只在独立replacement/reset/rollover任务提供，不因输入一个负差自造变换。"}</p><p>换表/reset的两端不能直接相减；分别按各自epoch/段形成标准用量。没有原次数/两端/独立批准就待核。</p></div><div className="emeter-actions">{act("transition")}</div>{c.transitions.map((t) => <p className="emeter-result" key={t.id}>{labels[t.kind]}已记：{t.fromMeter}/{t.fromEpoch} → {t.toMeter}/{t.toEpoch}<br />{t.fromReading} → {t.toReading}。旧原值/epoch不改。</p>)}</>}
 {tab === "usage" && <><h2>这段标准用量怎样得来</h2><div className="emeter-calculation"><small>当前计算预览 · 非正式R</small><strong>{p.quantity === null ? "待核 / incomplete，非0" : `${p.quantity} kWh`}</strong><p>{p.note}</p>{p.rawDifference !== void 0 && <p>原累计差 rawDifference={p.rawDifference}，保真实符号。</p>}{p.segments?.map((s) => <p key={s}>{s}</p>)}</div>{c.id === "gap" && <p className="emeter-block">100@08与120@12已真实确认；10点倍率2→3。先去原观察补110@10并独立确认，才是20+30=50；不按今日倍率3乘20=60，不按时长插值。</p>}
 <div className="emeter-facts"><Fact label="原稳定interval">{c.usage?.id || "尚未正式出生，existingInterval=NULL"}</Fact><Fact label="当前用量版 / 量">{c.usage ? `${c.usage.revision} / ${c.usage.quantity ?? "NULL（受限）"}` : "尚未正式确认"}</Fact><Fact label="已净占用（含未分摊子集）">{c.netConsumed} kWh</Fact><Fact label="本段余额参考">{usageSourcePending ? "当前来源待复核" : stale ? "读数依赖已变，须重核，非可执行额度" : available === null ? "NA/受限/未确认" : `${available} kWh，分摊岗仍须核预算`}</Fact></div>{c.usage?.quantity === "0" && <p className="inline-note">真实标准用量0已确认；后继formal source_use/run须正量，不把0当缺数或可分摊正量。</p>}{c.id === "consumed" && <p className="emeter-block">原量20/净占15。更正端点至103后新量6，低于已占：不能把剩余-9裁0继续。应先限制并核完整分摊/成本/期间影响；本包不伪释放15。</p>}
 <div className="emeter-actions">{act("usage")}{act("correctUsage")}{act("restrictUsage")}{open("handoff", "查看本段用量与分摊后继", "核对本段已确认用量、当前限制及分摊岗所需资料。")}</div></>}
 {tab === "history" && <><h2>原观察、旧确认和标准用量原结果</h2>{c.history.length ? c.history.map((h) => <article className="emeter-history" key={h.id}><small>{h.command} / {h.id}</small><strong>{labels[h.result.state] || "实际计数事实已记"}{h.result.quantity !== void 0 ? ` · 原quantity=${h.result.quantity === null ? "NULL" : h.result.quantity}` : ""}</strong><p>{h.result.confirmationRevisionId !== void 0 ? `原确认版 ${h.result.confirmationRevisionId || "NULL"}。` : ""}{h.result.value !== void 0 ? `原确认值 ${h.result.value} / ${labels[h.result.measurementKind]}。` : ""}{h.result.intervalId ? `稳定根 ${h.result.intervalId}。` : ""}{h.result.epochId ? `epoch ${h.result.epochId} / 初值 ${h.result.initialValue}。` : ""}</p>{h.calculation && <p>冻结本步计算：{h.calculation.segments?.join("；")}；原差{h.calculation.rawDifference}，原量{h.calculation.quantity}。</p>}<p className="inline-note">无仪器命令、无付款退款、无第二次耗量；R只是本步有限合成展示，原历史不授当前执行。</p></article>) : <p>尚无本轮新增事实；任务中已有来源不冒本轮新执行。</p>}{c.oldReadings.map((r) => <article className="emeter-history" key={r.revision}><strong>原确认 {r.revision} / {r.value}</strong><p>原观察仍{r.raw} / {labels[r.rawKind]}，readAt={r.readAt}，createdAt={r.createdAt}。</p></article>)}{c.oldUsage.map((u) => <p className="emeter-result" key={u.revision}>旧用量原版 {u.revision} / {u.quantity ?? "NULL"} 保留，不改原分摊冻结输入。</p>)}{c.consumption && <p className="emeter-result">原事件唯一消费：{c.consumption.event} → {c.consumption.targetReading}；不再次capture/新主效力。</p>}{open("boundary", "本包准确覆盖与未覆盖", "13身份有限代表，非全部协议/六端；完整多子段/全部估算/跨期恢复/真实锁与批准仍待工程。")}</>}
 <label className="emeter-field emeter-common-reason">本步实际依据与原因<input value={f.reason} disabled={locked} onChange={(e) => edit({ reason: e.target.value })} /></label></section><Notices title="例外与结果" note="以下情形各自独立判定，不能用前一步的结果替代。" items={[{ title: "换表不改旧读数", text: "换表时旧表 BC-2026-A 的终值 110 与新表 BC-2026-B 的初值 5 各自保留；两表累计值不能直接相减，用量按各自时段分别形成。", tone: "warn" }, { title: "回卷与清零各有原值", text: "示数回落须有确证的回卷次数与模数；同表清零是新纪元，不倒改旧读数。", tone: "info" }, { title: "缺读不插值", text: "DL-2026-1009 缺中间原值时回到原观察补 110 并独立确认，不按时长插值，也不按今日倍率乘总差。", tone: "danger" }, { title: "真实 0 ≠ 缺数", text: "已确认的 0 kWh 是真实事实，不等于未知；后继正式分摊须有正量。", tone: "info" }, { title: "本工作区不碰金额与分摊", text: "计量页只确认物理量；分摊比例、费用金额与付款分别由分摊岗与资金岗办理。", tone: "info" }]} /></div></div>{c.error && <p className="emeter-feedback error" role="alert"><Warning size={18} />{c.error}</p>}{c.notice && <p className="emeter-feedback" role="status"><Check size={18} />{c.notice}</p>}</div>
 {panel && <Detail title={panel === "action" ? actions[action].label : panel === "execute" ? "本步只产生哪一种效力" : panel === "source" ? "表计、读数与计量依据" : panel === "journey" ? "办理前完整计量路线" : panel === "step" ? route[step].title : panel === "unknown" ? "保原用量键查询" : panel === "capture" ? "原观察来源的两条路径" : panel === "handoff" ? "本段用量与分摊后继" : "准确范围与有限边界"} close={close}>
 {panel === "source" && <><dl className="emeter-source"><dt>实际计量点</dt><dd>BC-2026-A / METER-REV-A-R4 / UOM-kWh；新纪元任务用已有METER-B/R2。没有现场创建物理表计授权。</dd><dt>回路与段</dt><dd>{c.channel?.id || "未登记"} / v{c.channel?.version || "NULL"}；正常原段倍率2，gap任务08—10倍率2/10—12倍率3，rollover原段倍率1、模数1000。真实配置冻结非今日倍率。</dd><dt>目标/拓扑</dt><dd>设备A主受益，原部门context；完整受准配置/拓扑，不再额外按旧binding比例分一份。</dd><dt>原件/批准</dt><dd>ZP-2026-R8、OBS-BYTES-R3、确认方法R4；configuration任务真T-R5与准确批准；estimate任务方法R2/110及独立赵工批准；transition任务真实两端确认/变换现场原件。</dd><dt>真实文档引用</dt><dd>energy496 document.ref三字段revisionId/sha256/schemaRevisionId，核原字节/实际角色/当前用途；不套设备普通五字段、不以形状冒passed。</dd><dt>提交内容与时间</dt><dd>readingId+createdAt定位真实提交内容；readAt是测量时刻，经营/登记期另核，received_at不代readAt。时间采用公共calendarTime日历守卫。</dd><dt>采集/期间</dt><dd>{c.id === "capture" ? "真实SB-2026-012 / BINDING-R3 / EVENT-1012 / CAPTURE-R2及nativeDigest，过去真实签收+今天admit_existing_capture许可。" : c.id === "late" ? "测量9月，创建10月，原期已关缺有界重开；禁止改period绕过。" : "手工自然人/原件/固定site源政策，不造device/event。"}</dd><dt>完整性</dt><dd>{!c.sourceComplete ? "原累计缺数值，不能向非空列补0。" : c.sourceChanged ? "来源已变，须完整重准备。" : "本任务指定完整业务来源/必要批准可核对本阶段正常，不是运行授权。"}</dd></dl><button className="button" onClick={() => {
    dispatch({ type: "read" });
    close();
  }}>本轮已核原来源，返回办理</button></>}
 {panel === "journey" && route.map((r, i) => <article key={r.title} className="emeter-route-detail"><h3>{i + 1}. {r.title}</h3><p>责任：{r.who}</p><p>前提：{r.before}</p><p>本步结果：{r.after}</p><p className="inline-note">{r.boundary}</p></article>)}
 {panel === "step" && <><h3>{route[step].who}</h3><p>{route[step].before}</p><p>{route[step].after}</p><p className="inline-note">{route[step].boundary}</p><button className="button secondary" onClick={() => setPanel("journey")}>返回完整路线</button></>}
 {panel === "action" && <><small>{actions[action].code}</small><h3>本步同版资料</h3><p>{explanation[action]}</p><p>channel v{c.channel?.version || "NULL"}；reading control v{c.current?.controlVersion || "NULL"}；原interval v{c.usage?.version || "NULL"}，尚未生成的对象不预造version。</p><p className="inline-note">energy496 B外层tenant/actor/entry/wire和energy499渠道/批准由真实认证与受准服务核，不让用户自填信任字段；本页只是业务输入的有限合成展示。</p><button className="button" onClick={() => {
    dispatch({ type: "confirmAction", action });
    setPanel("execute");
  }}>核当前同版资料，继续看效力</button></>}
 {panel === "execute" && <><h3>{actions[action].label}</h3><div className="emeter-confirm"><strong>本步独立效力</strong><p>{explanation[action]}</p><p>{["usage", "correctUsage"].includes(action) ? `预览 ${p.state} / ${p.quantity ?? "NULL"}；${p.note}` : action === "observe" ? `原示数 ${f.value || "缺失"} / ${f.readAt}，只unconfirmed。` : action === "withdraw" ? "当前确认版将NULL，原观察与旧确认留存。" : "仅本动作的指定实际阶段结果，不自动代办后继。"}</p></div>{issue(c, action) && <p role="status" className="emeter-block">{issue(c, action)}</p>}<div className="emeter-actions"><button className="button secondary" onClick={() => setPanel("action")}>返回资料</button><Hint text={issue(c, action) || "仅当前记录本步有限结果；无真实业务/仪器/资金请求。"}><button className="button" disabled={Boolean(issue(c, action))} onClick={() => {
    dispatch({ type: action });
    close();
  }}>只记录这一步</button></Hint></div></>}
 {panel === "capture" && <><p>manual：真实自然人、原件、受准site源政策，不创造device/event或伪consumption。</p><p>registered_event：真实device/binding/event/capture/nativeSchema/digest与原示数/时刻逐值对应；过去签收真实性与今日admit_existing_capture用途权限分开。observe唯一受准adapter分支，不等任意触摸/手机可写。</p><p>成功同事务reading主体和一次source_event_consumption；重试沿原key/原源对账，不嵌套capture或转第二主效力。其它12动作没有capture许可。</p></>}
 {panel === "handoff" && <>
   <p className="inline-note">当前原型的计量和分摊使用各自的原件。此处仅核对本段计量资料，分摊接收状态未接入。</p>
   {locked ? <p className="emeter-block">原用量回执待查。请回工作区按原请求号查询。</p>
     : usageSourcePending ? <p className="emeter-block">当前来源待复核。请核对表计、读数与冻结配置后再交分摊岗。</p>
     : !c.usage ? <p className="emeter-block">尚无已确认标准用量。请由计量复核岗核原读数及计量区间。</p>
     : c.usage.state === "restricted" || c.channel?.state !== "active" ? <p className="emeter-block">本段用量或回路当前受限。分摊岗需先核既有占用及受影响原件。</p>
     : stale ? <p className="emeter-block">读数确认版已变。计量复核岗须核对同一用量区间的修订，既有分摊影响另核。</p>
     : c.usage.quantity === "0" ? <p className="emeter-block">本段已确认 0 kWh。正式分摊须有正量。</p>
     : <p>分摊岗须按本段原件核对边界、预算和批准。</p>}
   {c.usage && <dl className="emeter-source">
     <dt>计量区间</dt><dd>{c.usage.id} · v{c.usage.version}</dd>
     <dt>用量记录</dt><dd>{c.usage.revision} · {labels[c.usage.state]}</dd>
     <dt>用量引用的读数确认版</dt><dd>{c.usage.readingRevision || "待核"}</dd>
     <dt>记录所载用量</dt><dd>{c.usage.quantity === null ? "受限，量待核" : `${c.usage.quantity} kWh`}</dd>
     <dt>本页所载净占用</dt><dd>{c.netConsumed} kWh，含未分摊保留量</dd>
     <dt>本段余额参考</dt><dd>{available === null ? "待核" : `${available} kWh`}</dd>
   </dl>}
   <h3>分摊岗和成本岗接着核对</h3>
   <p>分摊岗按同一物理计量区间核稳定分量、四类数量预算及批准。费用、估值和成本各自引用原费用与实际期间，金额在此环节不适用。</p>
 </>}
 {panel === "unknown" && <><p>{c.unknown?.key} / {c.unknown?.input}</p><p>{c.unknown?.epoch} / {c.unknown?.window} / {c.unknown?.segments}</p><button className="button" onClick={() => dispatch({ type: "query" })}>查询原回执</button>{c.queried && <p role="status">仍unknown，保原key/输入；不重确认、不新interval、不补成功。</p>}</>}
 {panel === "boundary" && <><p>准确13身份：4回路、2计数、4读数、3用量，均有有限独立任务代表。旧registerMeterEvent/confirmReading只是历史线索，未新增按钮。</p><p>未实现全部Schema/企业算法/复杂多段/全估算批准/跨期重开/自动下游修订/真实设备或源锁。usage B允许incomplete等状态但原confirm/correct R只confirmed，本包待核预览不伪造incomplete成功结果。正式金额成本归ENE02/财务。</p></>}
 </Detail>}
 </div></>;
}
