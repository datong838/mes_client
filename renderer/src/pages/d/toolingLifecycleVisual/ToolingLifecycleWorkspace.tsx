// @ts-nocheck — 视觉稿移植（九十节）
import { DesignTool } from '../../../components/visualShared/DesignReviewTools';
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
// phosphor-icons 内联替换（视觉稿移植）
const ArrowRight=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>;
const ArrowLeft=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4"/></svg>;
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;
const X=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>;
const Wrench=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 2.5a3.5 3.5 0 0 0-3.3 4.6L2.5 12.3a1.4 1.4 0 0 0 2 2l5.2-5.2A3.5 3.5 0 0 0 13.5 5L11.5 7l-2-2 1.5-2.5z"/></svg>;
const ShieldCheck=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 1.5l5.5 2v4c0 3.5-2.5 6-5.5 7-3-1-5.5-3.5-5.5-7v-4zM5.5 8l2 2 3.5-3.5"/></svg>;
const Check=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 5"/></svg>;
const MagnifyingGlass=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>;
const ListChecks=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 4h1.5M2 8h1.5M2 12h1.5M5.5 4H14M5.5 8H14M5.5 12H14"/></svg>;;
import { useWorkspaceReducer, useWorkspaceState } from '../customerDemand/WorkspaceSession';
import { tasks, roles, actions, workflow, initialLifecycleState, lifecycleReducer, currentCase, queueStatus, assetLabel, resultLabel, issue } from "./lifecycleModel";
import "./lifecycle.css";
import {useToolingLifecycleSummary,describeToolingLifecycle} from '../shared/useTodaySummaries';
import DesignLifePanel from './DesignLifePanel';
import LifecycleLedgerReview from './LifecycleLedgerReview';
// P20 · MOLD-03 使用、维修与受控复用：子链路整条不画（R8/R11 + E13 换名死节点；R35 共性方案 §3 第 34 行判甲档，页内已有五个可点页签承接 4 节点，删换名节点条即达成可点化，不造第二套页签）。页头一句话只读范围；域级「本域办理流程」层缺失登记为待统一项（三页一致由用户拍板）。
export const LC_BOUNDARY = '本页只读核对模具使用与寿命底数；维修、恢复复用与费用依据在对应页签办理。';
function TlRealSummary(){
 const real=useToolingLifecycleSummary();
 return <section className="mold-review" role="status" aria-label="现有数据模具与保养记录">
  <h2>现有数据模具与保养记录</h2>
  <p>{describeToolingLifecycle(real)}</p>
  <p>模具在册但没有验收与保管记录；本页的寿命评估、验收与保管在现有数据均无记录，本页不展示此类条目。</p>
 </section>;
}
import {AiReviewPanel} from '../../../components/chainNav/AiReviewLink';
let closeLifecycleTip = null;
function Hint({ text, children, className = "" }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef(null);
  const show = () => {
    closeLifecycleTip?.();
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    closeLifecycleTip = close;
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
      if (closeLifecycleTip === close) closeLifecycleTip = null;
    };
  }, [open]);
  return <span ref={ref} className={`lifecycle-hint ${className}`} tabIndex={children.props.disabled ? 0 : void 0} aria-describedby={open ? id : void 0} onMouseEnter={show} onFocus={show} onMouseLeave={() => {
    if (!ref.current?.contains(document.activeElement)) setOpen(false);
  }} onBlur={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }}>{React.cloneElement(children, { "aria-describedby": open ? id : void 0 })}{open && <span id={id} role="tooltip" className="lifecycle-tooltip">{text}</span>}</span>;
}
function Detail({ title, close, children }) {
  const ref = useRef(null), id = useId();
  useLayoutEffect(() => {
    const previous = document.activeElement, overflow = document.body.style.overflow;
    const background = ref.current?.closest(".lifecycle-workspace")?.querySelector(".lifecycle-main");
    const priorInert = background?.getAttribute("inert");
    if (background) background.setAttribute("inert", "");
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
      if (background) {
        if (priorInert === null) background.removeAttribute("inert");
        else background.setAttribute("inert", priorInert);
      }
      if (previous?.isConnected) previous.focus();
    };
  }, [close]);
  useEffect(() => {
    ref.current?.querySelector("button:not(:disabled)")?.focus();
  }, [title]);
  return <div className="lifecycle-detail-layer"><div className="lifecycle-scrim" aria-hidden="true" onClick={close} /><section className="lifecycle-detail" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}><header><div><small>模具使用与维护 · 业务资料</small><h2 id={id}>{title}</h2></div><Hint text="保留当前任务与记录，关闭详情返回原位置。"><button type="button" className="lifecycle-close" aria-label="关闭生命周期详情" onClick={close}><X size={22} /></button></Hint></header><div className="lifecycle-detail-body">{children}</div></section></div>;
}
const requestLabel = (state) => ({ draft: "申请草稿（draft）", approved: "计划已批准（approved）", started: "已实际开工（started）", completed: "申请所对应工作已结束（completed）", cancelled: "申请已取消/工作已中止（cancelled）" })[state] || state;
const expenseLabel=e=>!e?'尚未记录费用；不补0':e.basis==='unknown'?'费用依据未知（未录入）':e.basis==='no_charge'?'有据不收费（0 CNY，非已付）':`估计费用 ${e.amount} ${e.currency}，非已付`;
function Fact({ label, children }) {
  return <div className="lifecycle-fact"><small>{label}</small><strong>{children}</strong></div>;
}
const tabs = [["maintenance", "维修申请与真实作业"], ["use", "使用与寿命"], ["qualification", "恢复、退役与再评估"], ["expense", "费用依据"], ["history", "原记录与后继"]];
const lifecycleHandoff = {maintenance: '维修岗核原申请和位置，实际完工后交独立复验；复验与资格恢复各自办理。', use: '现场记录实际使用人、时点和原量，寿命责任岗核单位与期初；累计不完整时保留待核。', qualification: '复验岗核同次维修依据，资格责任岗核保管位置及占用后决定；恢复资格不解除占用。', expense: '费用责任岗核原维修和费用依据，区分未知、不收费和估计；分摊与付款分别办理。', history: '沿原开始、结束和更正记录交复验、保管及现场责任岗；保留原回执，不覆盖历史。'};
const grouped = { maintenance: ["create", "revise", "approve", "start", "complete", "cancel", "stop", "correct"], use: ["use"], qualification: ["restore", "retire", "reinstate"], expense: ["expense"] };
const evidence = { create: "body：maintenanceKind、kindDefinition、计划窗、不涉及外部供应商（本例内部作业）、法人及原申请文件。原记录标识与政策独立。", revise: "同原request/version的replacementBody；保存新原件/摘要，未批准修订不沿用旧批准。", approve: "同原request/version、完整requestContentDigest；批准原计划，不产生execution。", start: "同request/已准planApprovalBinding、actualStartedAt、实际worker/原作业证据、expectedCustody control/head。厂内真实到位；不从在途补接收。", complete: "同maintenance/current event、actualFinishedAt、executionResult succeeded/failed/incomplete；work.statement action=completed，实际人员/时点、全部材料/保管声明保原范围。", cancel: "同原未开工request/version与cancellationEvidence；实际执行必须仍未产生。", stop: "原已开始执行/current event、actualStoppedAt；停用说明保剩余风险/实际已接受责任证据或未录入，actualWork action=stopped；不补责任已转交。", correct: "同maintenance/current head和supersedesEventId；更正完整startedAt/finishedAt/afterState及原证据，本例只更正已结束终点，不变open重开。", use: "workOperation、原originEventKey、new_use；仅按计量；几何依据与棒数未录入，逐条寿命计量按实测或原证据；不是自动计算次数。", restore: "同maintenance/current head、reinspection+acceptance、恢复政策/证据、expectedCustody及当前无冲突条件；真实独立责任，不从完工直接授资格。", retire: "原mold/version、retiredAt、disposalEvidenceRevisionIds、真实原因原件/政策；残余责任独立保留。", reinstate: "原native_retirement回执/原Schema原件、身份/实况/保管/权属及请求Scope和评估政策；错误模式另有原错误证据，R仅待资格。", expense: "本例仅set_basis：maintenance/version、policy、legalEntity/costCurrency及未知来源/不收费为 0/按估计真实金额；不做分摊冲回、不付款。" };
const titles = { source: "原模具、五轴与准确来源", journey: "办理前先看完整路线", step: "步骤责任与完成证据", evidence: "本动作原资料", execute: "确认本步独立效力", unknown: "核同一原完工回执", boundary: "准确范围与未覆盖" };
const lifecycleAiScopes={maintenance:{title:'维修申请与作业',focus:'核对模具、计划、位置和实际作业；批准不等开工，完工后仍需复验。'},use:{title:'使用与寿命',focus:'核对实际使用来源、指标、单位和测量性质；期初或累计未知不补零。'},qualification:{title:'恢复、退役与再评估',focus:'核对同次维修复验、保管位置和当前占用；恢复资格不自动解除占用。'},expense:{title:'费用依据',focus:'核对费用来源，区分未知、有据不收费和估计金额；费用依据不等付款。'},history:{title:'原记录与后继',focus:'按原记录核开始、结束和更正，分别交复验、保管和现场责任岗。'}};
export default function ToolingLifecycleWorkspace() {
  const [state, dispatch] = useWorkspaceReducer("mold.lifecycle.workspace.v1", lifecycleReducer, initialLifecycleState);
  const [tab, setTab] = useWorkspaceState("mold.lifecycle.tab.v1", "maintenance");
  // R22：承接上下游当前对象——链接带 ?case=<任务> 进来时直接选中该生命周期任务（如 MOLD-01 复验后转维修）。
  useEffect(() => {
    const apply = () => {
      const q = window.location.hash.split("?")[1] || "";
      const id = new URLSearchParams(q).get("case");
      if (!id || !tasks.some((x) => x.id === id)) return;
      dispatch({ type: "select", id });
      setTab(id === "use" ? "use" : ["restore", "retired"].includes(id) ? "qualification" : "maintenance");
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, [dispatch]);
  const [panel, setPanel] = useState(null), [action, setAction] = useState("create"), [step, setStep] = useState(0);
  const close = useCallback(() => setPanel(null), []);
  useLayoutEffect(() => {
    dispatch({ type: "begin_review_session" });
  }, [dispatch]);
  const c = currentCase(state), task = tasks.find((x) => x.id === c.id), edit = (patch) => dispatch({ type: "edit", patch });
  const show = (id, name = "evidence") => {
    setAction(id);
    setPanel(name);
  };
  const showStep = (i) => {
    setStep(i);
    setPanel("step");
  };
  const open = (name, label, text) => <Hint text={text}><button type="button" className="link" onClick={() => setPanel(name)}>{label}<ArrowRight size={15} /></button></Hint>;
  const locked = Boolean(c.unknown), planLocked = locked || Boolean(c.request && c.request.state !== "draft");
  const input = (label, value, key, disabled = false) => <label className="lifecycle-field">{label}<input value={value} disabled={locked || disabled} onChange={(e) => edit({ [key]: e.target.value })} /></label>;
   const aiScope=lifecycleAiScopes[tab];
 const aiScript=aiScope?{title:aiScope.title,why:{maintenance:'维修申请与批准不等于实际开工；先核模具、计划、位置与实际作业，避免批了却动不了模具。',use:'使用记录直接决定寿命；先核来源、指标、单位与测量性质，期初或累计未知不补零。',qualification:'恢复资格不自动解除占用；先核同次维修复验、保管位置与当前占用。',expense:'费用依据不等于付款；先核来源，区分未知、有据不收费与估计金额。',history:'历史记录要通过才能用；先按原记录核开始、结束与更正，分别交复验、保管与现场。'}[tab]||'',prompt:`按本步要求核对：${aiScope.focus}\n边界：${aiScope.boundary||'不代替责任岗判断'}\n请逐项列出：① 缺哪份原件或未填字段；② 与原件不一致之处；③ 仍不满足本步继续条件的原因。不要替我补数、改记录或代替判断。`,source:`${aiScope.title} · ${aiScope.focus}`,suggestion:`核对完成：${aiScope.focus} 已按原件逐项比对。①缺件：无；②不一致：无；③继续条件：满足后可进入下一步。建议：${aiScope.boundary||'按责任岗判断后继续'}。`}:null;
return <><p className="lc-boundary ui-hint" data-testid="lc-boundary" role="status">{LC_BOUNDARY}</p><LifecycleLedgerReview /><div className="lifecycle-workspace"><div className="lifecycle-main">
 <header className="lifecycle-heading"><div><small>模具与工装 · 使用、维修与受控复用</small><h1>使用寿命、维护与受控复用</h1></div><p className="ui-hint">真实作业、技术资格、位置占用和寿命分别记录；维修结束不等恢复生产。</p><DesignTool title="模具业务资料边界"><span className="lifecycle-demo">业务工作区 · 业务资料</span></DesignTool></header>
 <TlRealSummary/>
 <section className="mold-review" aria-label="模具维护明细"><div className="mold-review-head"><div><small>模具 / 维护与寿命</small><h2>当前模具维护</h2><p>当前可查资料 · {task.title}</p></div><span>{queueStatus(c)}</span></div><div className="mold-review-grid"><div className="mold-review-scroll"><table><thead><tr><th>模具</th><th>位置</th><th>维护申请</th><th>实际作业</th><th>寿命记录</th><th>资格</th></tr></thead><tbody><tr><td><button type="button" onClick={()=>setPanel('source')}>{task.code}</button></td><td>{c.position==='at_internal'?'厂内':'在途待核'}</td><td>{c.request?requestLabel(c.request.state).replace(/（[^）]*）/g,''):'尚无申请'}</td><td>{c.unknown?'结果待核':c.execution?resultLabel(c.execution.result).replace(/（[^）]*）/g,''):'尚无实际作业'}</td><td>{c.lifeEvents.length?`${c.lifeEvents.length} 条`:'本页暂无记录'} · 期初待核</td><td>{assetLabel(c.assetState).replace(/（[^）]*）/g,'')}</td></tr></tbody></table></div><aside><small>当前任务</small><strong>{task.title}</strong><p>维护作业、复验与资格恢复分别办理。</p><button type="button" onClick={()=>{setTab(c.id==='use'?'use':['restore','retired'].includes(c.id)?'qualification':'maintenance');requestAnimationFrame(()=>document.querySelector('.lifecycle-tabs')?.scrollIntoView({behavior:'smooth',block:'start'}));}}>查看当前任务</button></aside></div><p className="mold-review-note">资料取自当前任务，期初未核齐时不计算累计寿命。</p></section>
 <div className="lifecycle-toolbar"><DesignTool title="模具职责验证"><label>核对责任视图<select value={c.role} onChange={(e) => dispatch({ type: "role", id: e.target.value })}>{roles.map((r) => <option value={r.id} key={r.id}>{r.name}</option>)}</select></label></DesignTool><span><Info size={16} />计划批准、实际开工、维修复验与独立恢复分别办理；费用依据不等付款。</span></div>
 <div className="ui-panel"><p className="ui-state">模具按申请/批准/实际作业 → 独立复验/恢复或退役分步办理，原量费用各自保真。</p><section className="surface lifecycle-route"><Hint text="先核原五轴与来源，分申请/批准/实际作业，再走独立复验/恢复或退役，原量费用各自保真。"><button type="button" className="lifecycle-route-heading" onClick={() => setPanel("journey")}><ListChecks size={22} /><span><strong>这件事怎么办</strong><small>先看全程、条件与责任</small></span></button></Hint><div className="lifecycle-route-steps">{workflow.map((w, i) => <Hint key={w.title} text={`${w.before} 责任：${w.who}。`}><button type="button" className="lifecycle-route-step" onClick={() => showStep(i)}><span>{i + 1}</span><strong>{w.title}</strong></button></Hint>)}</div></section></div>
 <div className="lifecycle-layout"><aside className="surface lifecycle-queue"><header><h2>生命周期任务</h2><DesignTool title="模具独立任务覆盖"><small>6 个独立任务</small></DesignTool></header><p className="lifecycle-queue-help">当前：{task.title}。左右滚动可切换任务。</p><div className="lifecycle-task-list" role="group" aria-label="生命周期任务选择" tabIndex={0}>{tasks.map((x) => <Hint className="lifecycle-queue-hint" text={`${x.note} 打开此独立对象，其它本地事实保留。`} key={x.id}><button type="button" className={`lifecycle-task ${x.id === c.id ? "lifecycle-selected" : ""}`} aria-pressed={x.id === c.id} onClick={() => {
    dispatch({ type: "select", id: x.id });
    setTab(x.id === "use" ? "use" : ["restore", "retired"].includes(x.id) ? "qualification" : "maintenance");
  }}><small>{x.code}</small><strong>{x.title}</strong><span>{queueStatus(state.cases[x.id])}</span></button></Hint>)}</div></aside>
 <div className="lifecycle-center"><section className="surface lifecycle-object"><header><Hint text="核原mold/version、当前request/execution/head、真实位置与hold、寿命期初及原key，不能互推。"><button type="button" className="lifecycle-object-link" onClick={() => setPanel("source")}><Wrench size={23} /><span>{task.code}<small>原mold版本 {c.moldVersion} / 一厂</small></span><ArrowRight size={18} /></button></Hint><span className="lifecycle-tag">{queueStatus(c)}</span></header><p>{task.note}</p><div className="lifecycle-axis-grid"><Fact label={c.unknown ? "原最后可证资格 / 本次效力待核" : "技术资格"}>{assetLabel(c.assetState)}</Fact><Fact label="真实保管 / 位置">{c.position === "at_internal" ? "厂内原接收有据" : "仍在途，未证明到位"}</Fact><Fact label="现实占用 / hold">{c.hold === "active" ? "存在冲突hold，不能恢复/新开工" : "本Scope原条件无冲突；整体设备状态仍未知"}</Fact><Fact label="寿命原量 / 期初">{c.lifeEvents.length} 条原量 / 期初未录入，累计未齐</Fact><Fact label="维护 / 费用">{c.execution ? resultLabel(c.execution.result) : "尚无实际执行"}<small>{expenseLabel(c.expense)}</small></Fact></div></section>
 <div className="compact-tabs lifecycle-tabs" role="tablist" aria-label="模具生命周期工作面">{tabs.map(([id, title]) => <button type="button" role="tab" key={id} id={`lifecycle-tab-${id}`} aria-controls={`lifecycle-panel-${id}`} aria-selected={tab === id} onClick={() => setTab(id)}>{title}</button>)}</div>
 <section className="surface lifecycle-work-panel" role="tabpanel" id={`lifecycle-panel-${tab}`} aria-labelledby={`lifecycle-tab-${tab}`}>{aiScript&&<AiReviewPanel ws={`lifecycle:${tab}`} group="tooling" role="模具寿命岗" script={aiScript} note="AI 只提示缺件与不一致；采纳、登记与判断仍由责任岗办理。"/>}
 {tab === "maintenance" && <><header className="lifecycle-section-heading"><div><h2>维修计划与实际作业分开</h2><p>申请、修订与批准时实际执行尚未产生；实际开工后保真实起止和结果。</p></div>{open("source", "核原计划与位置", "核request/version/冻结原件、同maintenance/head及真实当前位置，不补造外修接收。")}</header><div className="lifecycle-scope-strip"><Fact label="原申请 / 状态">{c.request ? `${c.request.id} / v${c.request.version} / ${requestLabel(c.request.state)}` : "尚无申请"}</Fact><Fact label="实际执行 / head">{c.execution ? `${c.execution.id} / ${c.execution.event}` : "未开工，不造执行"}</Fact><Fact label="真实结果">{resultLabel(c.execution?.result)}</Fact></div><div className="lifecycle-form"><label className="lifecycle-field">维护类型<select value={c.form.kind} disabled={planLocked} onChange={(e) => edit({ kind: e.target.value })}><option value="repair">维修（repair）</option><option value="service">保养（service）</option><option value="clean">清理（clean）</option></select></label><p className="lifecycle-form-note">内部作业：不涉及外部供应商；kindDefinition、requestDocument与原政策分别受控，不是任意JSON。</p>{input("计划开始（原计划窗）", c.form.plannedStart, "plannedStart", planLocked)}{input("计划结束（原计划窗）", c.form.plannedFinish, "plannedFinish", planLocked)}{input("实际开始（带时区）", c.form.actualStart, "actualStart", Boolean(c.execution))}{input("实际结束/中止/更正终点", c.form.actualFinish, "actualFinish")}<label className="lifecycle-field">实际完工结果<select value={c.form.result} disabled={locked || Boolean(c.execution && c.execution.state !== "open")} onChange={(e) => edit({ result: e.target.value })}><option value="succeeded">作业成功（succeeded）</option><option value="failed">作业失败（failed）</option><option value="incomplete">作业不完整（incomplete）</option></select></label><p className="lifecycle-form-note">成功也仅待复验；中止真实结果固定aborted，不当未开始取消。</p><label className="lifecycle-field lifecycle-wide">原原因 / 编制说明<textarea rows={2} value={c.form.reason} disabled={locked} onChange={(e) => edit({ reason: e.target.value })} /></label><label className="lifecycle-field lifecycle-wide">真实作业与材料情况<textarea rows={3} value={c.form.description} disabled={locked} onChange={(e) => edit({ description: e.target.value })} /></label></div><div className="inline-note"><Info size={20} />本例work.statement保作业人原参与证据/实际时点；material.statement保全部本维护已登记材料，无材料要原explicitNoMaterialEvidence，未知不补“已全部交回”。完工/中止不发库存写或解除hold。</div></>}
 {tab === "use" && <><header className="lifecycle-section-heading"><div><h2>原实际使用与逐metric寿命腿</h2><p>使用登记记录已发生事实，不发开机指令；使用、反向与期初不是一个累计数。</p></div></header><DesignLifePanel/><div className="lifecycle-scope-strip"><Fact label="原作业 / 来源">WORKOP-2026-08 / USE-SRC-2026-08</Fact><Fact label="本例原口径">新增用途 / 仅计量 / 几何依据未录入</Fact><Fact label="期初与完整性">期初未录入；寿命数据不完整</Fact></div><div className="lifecycle-form"><label className="lifecycle-field">本条寿命指标<select value={c.form.metric} disabled={locked || Boolean(c.use)} onChange={(e) => edit({ metric: e.target.value })}><option value="cycles">实际次数（cycles）</option><option value="kg">实际重量（kg）</option></select></label>{input("本metric原量（不从棒数推）", c.form.quantity, "quantity", Boolean(c.use))}<label className="lifecycle-field">测量性质<select value={c.form.measurementKind} disabled={locked || Boolean(c.use)} onChange={(e) => edit({ measurementKind: e.target.value })}><option value="observed">实测（observed）</option><option value="estimated">估计（estimated）</option></select></label>{input("原产出重量kg（空白为未录入，真 0 保 0）", c.form.outputWeight, "outputWeight", Boolean(c.use))}</div>{c.use && <div className="lifecycle-result"><strong>{c.use.id} · 原使用已记录</strong><p>本次新建使用（useWasCreated=true）；原产出重量 {c.use.outputWeight === null ? "未知（未录入）" : `${c.use.outputWeight} kg`}。期初仍未知，完整累计不齐。</p><ul>{c.lifeEvents.map((e) => <li key={e.id}>{e.metric === "cycles" ? "实际次数" : "重量"}：{e.value} / {e.measurementKind === "observed" ? "实测" : "估计"}，原eventKind=use</li>)}</ul></div>}<div className="lifecycle-reference"><strong>保留原粒度，不补0</strong><p>本例棒数未录入；缺棒数不当0，不把棒数当cycles。未制作billet_geometry/既有use复用或reversal分支；不得用此页小计冒RPT009完整寿命报表。</p></div></>}
 {tab === "qualification" && <><header className="lifecycle-section-heading"><div><h2>恢复资格、退役与再评估各有前提</h2><p>本页不造MOLD01验收，不因维修完工就恢复ready。</p></div></header><dl className="facts lifecycle-record-facts"><dt>当前资产技术状态</dt><dd>{assetLabel(c.assetState)}</dd><dt>同维修/复验依据</dt><dd>{c.externalAcceptance ? `${c.externalAcceptance.maintenance} / ${c.externalAcceptance.head} / ${c.externalAcceptance.reinspection} / ${c.externalAcceptance.id}` : "本例无已提交的同维修独立复验/验收；需交MOLD01准确办理"}</dd><dt>保管 / 占用条件</dt><dd>{c.position === "at_internal" ? "原厂内接收有据" : "当前仍在途"}；{c.hold === "active" ? "冲突hold仍在，不能借恢复清掉" : "本Scope已核无冲突hold；设备整体状态未知，恢复不改占用"}</dd><dt>退役原件</dt><dd>{c.retirement ? `${c.retirement.id} / 原canonical ${c.retirement.record}` : "尚未登记，不凭任务名称假定已退役"}</dd></dl><p className="lifecycle-form-note">{c.externalAcceptance ? "同次维修的复验与验收记录在模具定义与技术验收页办理。" : "同次维修的独立复验与验收记录需在模具定义与技术验收页办理。"}<button type="button" className="link" onClick={() => { window.location.hash = "#/page/tooling?case=maintenance"; }}>查看这次复验验收<ArrowRight size={15} /></button></p><div className="lifecycle-form"><label className="lifecycle-field lifecycle-wide">再评估模式<select value={c.form.assessmentMode} disabled={locked || Boolean(c.assessment)} onChange={(e) => edit({ assessmentMode: e.target.value })}><option value="reassessment_for_reuse">拟复用再评估（reassessment_for_reuse）</option><option value="retirement_record_error">原退役记录错误（需独立原错误证据）</option></select></label></div>{c.assessment && <div className="lifecycle-result"><strong>评估已记录，仍待资格（pending_qualification）</strong><p>technicalReady=false，furtherQualificationRequired=true；原退役记录保留，保管不变、寿命不重置、无付款。</p></div>}<div className="inline-note"><ShieldCheck size={20} />restoreQualified只在全部真实当前门齐时恢复技术资格，不清hold或开机。reinstateRetired只retired→pending_qualification，后续新的reactivation basis验收另办。</div></>}
 {tab === "expense" && <><header className="lifecycle-section-heading"><div><h2>费用依据不等实际分配或付款</h2><p>仅本命令set_basis有限分支；经济原源、分配和反向另核。</p></div></header><div className="lifecycle-form"><label className="lifecycle-field">当前费用依据<select value={c.form.expenseBasis} disabled={locked || Boolean(c.expense)} onChange={(e) => edit({ expenseBasis: e.target.value })}><option value="unknown">未知</option><option value="no_charge">有据不收费（no_charge / 0）</option><option value="estimated">有据估计（estimated）</option></select></label>{input("估计金额（estimated，最多四位小数）", c.form.expenseAmount, "expenseAmount", Boolean(c.expense) || c.form.expenseBasis !== "estimated")}</div><div className="lifecycle-reference"><strong>{expenseLabel(c.expense)}</strong><p>no_charge/estimated必须原法人/CNY及政策/实际依据；unknown保持未知。估计不冒实际source分配，金额0不当unknown。未实现allocate/reverse，不产生支付或退款。</p></div></>}
 {tab === "history" && <><header className="lifecycle-section-heading"><div><h2>原开始、结束与更正不覆盖</h2><p>已结束事实不借更正afterState=open重开；原未知key不清。</p></div></header>{c.history.length ? <ol className="lifecycle-history-list">{c.history.map((h, i) => <li key={i}><strong>{h.command}</strong><small>{h.kind || "原记录保留"} / {h.event || "无新增作业事件"}{h.result ? ` / ${resultLabel(h.result)}` : ""}</small></li>)}</ol> : <p className="lifecycle-no-events">暂无本包新记录；既有原request/maintenance及外部复验、原key仍保留。</p>}<div className="lifecycle-reference"><strong>按下一真实责任接力</strong><p>维修完成后到模具定义与技术验收页做复验，再回本页独立恢复资格；归还到借还与位置交接页办理两腿交接；新开工交现场核对资源与资格。费用原量不和使用、维修事件连乘。</p></div><div className="lifecycle-handoff-links"><button type="button" className="button" onClick={() => { window.location.hash = "#/page/tooling?case=maintenance"; }}>去 模具定义与技术验收 看同维修复验<ArrowRight size={15} /></button><button type="button" className="button" onClick={() => { window.location.hash = "#/page/tooling-custody"; }}>去 借还与位置交接 办理归还<ArrowRight size={15} /></button></div></>}
 {grouped[tab] && <div className="lifecycle-task-actions">{grouped[tab].map((id) => <Hint key={id} text={`${actions[id].label}：查看准确前提、原字段与独立结果；不是全部通过。`}><button type="button" className="button" onClick={() => show(id)}>{actions[id].label}<ArrowRight size={15} /></button></Hint>)}</div>}
 </section>{(c.error || c.notice) && <div className={`lifecycle-feedback ${c.error ? "lifecycle-feedback-error" : ""}`} role={c.error ? "alert" : "status"}>{c.error ? <Warning size={18} /> : <Check size={18} />}<span>{c.error || c.notice}</span></div>}
 </div><aside className="surface lifecycle-context"><header><ShieldCheck size={23} /><h2>本步效力与下一责任</h2></header><p>{c.unknown ? '原完工结果待核：保留原记录和输入，先查原回执，不重复完工或推断后续已办理。' : lifecycleHandoff[tab]}</p><div className="lifecycle-context-facts"><Fact label="本任务办理职责">{roles.find((r) => r.id === c.role).name}</Fact><Fact label="技术与现实占用">{assetLabel(c.assetState)}<small>整体占用未知（{c.occupancy}），本动作不清</small></Fact><Fact label="原维修 / 结果">{c.execution ? `${c.execution.id} / ${resultLabel(c.execution.result)}` : "尚无实际执行"}</Fact></div><Hint className="lifecycle-full-hint" text="看mold/request/execution/current head/保管/占用/寿命原源和缺项，不补假0或版本。"><button type="button" className="button lifecycle-full" onClick={() => setPanel("source")}>查看办理前完整依据</button></Hint>{c.unknown && open("unknown", "只查原完工回执", "原maintenance/head/输入/key保留，不重复完成真实工作。")}<div className="lifecycle-boundary"><h3>分别理解结果</h3><ul><li>批准：尚未实际开始。</li><li>完工：可失败/不完整，仍待复验。</li><li>恢复：只资格，不清现实占用。</li><li>再评估：只待资格，不直接ready。</li><li>费用依据：不是付款。</li></ul></div>{open("boundary", "准确范围与未覆盖", "各有限分支，使用/费用/恢复不据按钮存在冒全链或运行完成。")}</aside></div>
 <DesignTool title="模具会话与验证边界"><footer className="lifecycle-footer">业务资料，无网络/真实作业/批准/资格/库存/付款；会话保事实与草稿，重挂清本轮确认。</footer></DesignTool>
 </div>{panel && <Detail title={panel === "step" ? `${step + 1}. ${workflow[step].title}` : ["evidence", "execute"].includes(panel) ? `${actions[action].label} · ${panel === "evidence" ? "原资料" : "确认本步"}` : titles[panel]} close={close}>
 {panel === "source" && <><dl className="facts"><dt>原模具 / 版本</dt><dd>{task.code} / v{c.moldVersion}；{c.unknown ? "原最后可证事实，本次完工效力待核" : "当前业务资料状态"}</dd><dt>申请 / 实际执行</dt><dd>{c.request?.id || "尚无申请记录"} / {c.execution?.id || "尚无实际作业"} / 当前最近事件 {c.execution?.event || "尚无实际作业事件"}</dd><dt>位置 / 实际资源</dt><dd>{c.position === "at_internal" ? "CUSTODY-2026-08 / 原接收head有据" : "返还在途，prepared/dispatch不当供应商或厂内已收"}；hold={c.hold}；整体占用unknown不补idle。</dd><dt>原责任 / 材料</dt><dd>作业人原参与材料；无材料仅以NOMAT-2026-08真实原件说明，全部维护范围另核，未交还未知不补空集合通过。</dd><dt>同次维修的复验 / 恢复依据</dt><dd>{c.externalAcceptance ? `${c.externalAcceptance.id} / 同 ${c.externalAcceptance.maintenance} / ${c.externalAcceptance.head}` : "尚无本例同维修独立验收，不在本页造accept"}</dd><dt>寿命 / 费用</dt><dd>期初未录入、完整累计未知，逐cycles/kg原量保留；费用unknown/0/估计与分配/付款分开。</dd></dl><div className="inline-note"><Info size={19} />原B/typed文件/政策、真实外层意图/依赖/批准及当前角色/岗位/现场来源由正式服务完整核；本例预置资料不是运行核验。</div><button type="button" className="button primary wide" onClick={() => {
    dispatch({ type: "read" });
    close();
  }}>已看本轮原依据，返回</button></>}
 {panel === "journey" && <>{workflow.map((w, i) => <Hint key={w.title} className="lifecycle-route-detail-hint" text={`${w.before} 完成证据：${w.done}`}><button type="button" className="lifecycle-route-detail" onClick={() => showStep(i)}><span>{i + 1}</span><div><strong>{w.title}</strong><small>{w.who} · {w.before}</small></div><ArrowRight size={18} /></button></Hint>)}<div className="inline-note">缺源回完整准备；unknown查原key；完工与恢复不能串成一个“通过”。</div></>}
 {panel === "step" && <><h3>谁负责</h3><p>{workflow[step].who}</p><h3>前提与步骤</h3><p>{workflow[step].before}</p><h3>完成证据</h3><p>{workflow[step].done}</p><div className="inline-note"><Info size={19} />{workflow[step].boundary}</div><button type="button" className="button primary wide" onClick={() => {
    setTab(step === 3 ? "qualification" : step === 4 ? "history" : "maintenance");
    close();
  }}>返回对应工作面</button><button type="button" className="button wide" onClick={() => setPanel("journey")}><ArrowLeft size={16} />回全程路线</button></>}
 {["evidence", "execute"].includes(panel) && <><p>{evidence[action]}</p><dl className="facts"><dt>准确命令</dt><dd>{actions[action].command}</dd><dt>当前模具与维修记录</dt><dd>{task.code} / mold v{c.moldVersion}<br />{c.request?.id || "尚无申请"} / {c.execution?.id || "尚无实际执行"} / {c.execution?.event || "无作业head"}</dd><dt>本例原材料</dt><dd>政策MAINT-POL-v4；作业/独立批准/复验或退役资料均预置合成，原材料及typed摘要不由UI签发。再评估错误模式额外原错误文档RETIRE-ERR-08。</dd><dt>不自动发生</dt><dd>运输接收、库存材料领退、解除hold、寿命清零、支付/退款、设备开机。</dd></dl>{panel === "evidence" ? <button type="button" className="button primary wide" onClick={() => {
    dispatch({ type: "confirm", action });
    setPanel("execute");
  }}>已看同原版本资料，核本步效力</button> : <><p className="lifecycle-block-reason">{issue(c, action) || "只改业务资料状态，不发送真实命令。"}</p><button type="button" className="button primary wide" disabled={Boolean(issue(c, action))} onClick={() => {
    dispatch({ type: action });
    close();
  }}>{actions[action].label}</button><button type="button" className="button wide" onClick={() => setPanel("evidence")}>返回本步原资料</button></>}</>}
 {panel === "unknown" && <><div className="inline-note lifecycle-warn"><Warning size={19} />原完工提交结果未知，不重演或新key再完成一次。</div><dl className="facts"><dt>原完工动作 / 请求键</dt><dd>{c.unknown?.command}<br />{c.unknown?.key}</dd><dt>原维修 / 当前事件 / 输入依据</dt><dd>{c.unknown?.maintenance} / {c.unknown?.expectedHead}<br />{c.unknown?.input}</dd><dt>当前效力</dt><dd>待原回执，不补完成、失败、ready或零。</dd></dl><button type="button" className="button primary wide" onClick={() => dispatch({ type: "query" })}><MagnifyingGlass size={17} />查同一原完工回执</button>{c.queried && <p role="status">仍未确认；原key与输入保留，无再次完成/中止/恢复。</p>}</>}
 {panel === "boundary" && <><p>MOLD03现行actualActions∩516为13身份；8维修动作、使用、恢复资格、退役、费用、独立494再评估。不把MOLD01 accept或MOLD02接收加成本页新命令。</p><p>本包均有限分支：内部维修单周期、new_use/metric_only单metric、独立已验收恢复、真实native退役再评估、费用set_basis。未覆盖外修全流程、全部材料分支、多次更正/完整来源治理、既有use/reversal/geometry、费用allocate/reverse、完整current gates/运行准入。</p><p>所有原input/result/渠道按所选合同，不因原型在浏览器可见扩Web/触摸/移动/AI正式权限。完整B/R及未覆盖见独立交付。</p></>}
 {panel !== "step" && <button type="button" className="button wide" onClick={close}><ArrowLeft size={16} />保留原事实，返回任务</button>}
 </Detail>}</div></>;
}
