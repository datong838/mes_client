// @ts-nocheck — 视觉稿移植（九十节）
import { DesignTool } from '../../../components/visualShared/DesignReviewTools';
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
// phosphor-icons 内联替换（视觉稿移植）
const ArrowRight=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>;
const ArrowLeft=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4"/></svg>;
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;
const X=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>;
const ArrowsLeftRight=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 5h11M10 2l3 3-3 3M14 11H3M6 8l-3 3 3 3"/></svg>;
const ShieldCheck=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 1.5l5.5 2v4c0 3.5-2.5 6-5.5 7-3-1-5.5-3.5-5.5-7v-4zM5.5 8l2 2 3.5-3.5"/></svg>;
const Check=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 5"/></svg>;
const MagnifyingGlass=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>;
const ListChecks=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 4h1.5M2 8h1.5M2 12h1.5M5.5 4H14M5.5 8H14M5.5 12H14"/></svg>;;
import { useWorkspaceReducer, useWorkspaceState } from '../customerDemand/WorkspaceSession';
import { tasks, roles, directions, workflow, initialCustodyState, custodyReducer, currentCase, queueStatus, positionText, issue } from "./custodyModel";
import "./custody.css";
import {AiReviewPanel} from '../../../components/chainNav/AiReviewLink';
let closeCustodyTip = null;
function Hint({ text, children, className = "" }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef(null);
  const show = () => {
    closeCustodyTip?.();
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    closeCustodyTip = close;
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
      if (closeCustodyTip === close) closeCustodyTip = null;
    };
  }, [open]);
  return <span ref={ref} className={`custody-hint ${className}`} tabIndex={children.props.disabled ? 0 : void 0} aria-describedby={open ? id : void 0} onMouseEnter={show} onFocus={show} onMouseLeave={() => {
    if (!ref.current?.contains(document.activeElement)) setOpen(false);
  }} onBlur={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }}>{React.cloneElement(children, { "aria-describedby": open ? id : void 0 })}{open && <span id={id} role="tooltip" className="custody-tooltip">{text}</span>}</span>;
}
function Detail({ title, close, children }) {
  const ref = useRef(null), id = useId();
  useLayoutEffect(() => {
    const previous = document.activeElement, overflow = document.body.style.overflow;
    const background = ref.current?.closest(".custody-workspace")?.querySelector(".custody-main");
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
  return <div className="custody-detail-layer"><div className="custody-scrim" aria-hidden="true" onClick={close} /><section className="custody-detail" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}><header><div><small>模具真实保管交接 · 业务资料</small><h2 id={id}>{title}</h2></div><Hint text="保留当前任务与记录，关闭详情返回原位置。"><button type="button" className="custody-close" aria-label="关闭保管详情" onClick={close}><X size={22} /></button></Hint></header><div className="custody-detail-body">{children}</div></section></div>;
}
function Fact({ label, children }) {
  return <div className="custody-fact"><small>{label}</small><strong>{children}</strong></div>;
}
const transferStatusText = {prepared:"已筹备",dispatched:"已发出 · 待接收",received:"已接收",cancelled:"已取消"};
const taskNoteText = (task) => task.id === "unknown" ? "保留原交接任务、发出记录、接收输入和请求编号；只核原回执，不更换编号再次签收。" : task.note;
const taskStatusText = (item) => item.unknown ? "接收结果待核 · 查原回执" : !item.control ? "保管记录待核 · 不补版本" : queueStatus(item);
const taskTitleText = (task) => task.id === "absence" ? "旧资料保管记录待核" : task.title;
const directionText = (id) => directions.find((d) => d.id === id)?.name || id;
const historyCommandText = {"mold.prepareCustodyTransfer":"筹备交接", "mold.cancelPreparedCustodyTransfer":"取消未发出任务", "mold.dispatchCustodyTransfer":"登记实际发出", "mold.receiveCustodyTransfer":"登记本人实际受领", "mold.correctCustodyRecord":"更正保管记录", "mold.reconcileCustody":"核对保管位置"};
const historyEventText = {custody_dispatched:"实际发出",custody_received:"实际受领",custody_corrected:"保管记录更正",custody_reconciled:"保管位置核对"};
const tabs = [["transfer", "交接任务与实际两腿"], ["records", "原记录纠正与位置核对"], ["history", "原结果与后继责任"]];
const labels = { prepare: "筹备交接", dispatch: "登记实际发出", receive: "本人实际受领", cancel: "取消未发出任务", correct: "追加原保管记录更正", reconcile: "核对既有保管位置" };
const titles = { source: "原位置、版本与责任来源", journey: "办理前先看完整路线", step: "步骤责任与完成证据", evidence: "本动作原资料核对", execute: "确认本步独立效力", unknown: "只查同一原接收回执", boundary: "准确范围与终端本人边界" };
const custodyAiScopes={transfer:{title:"交接任务与实际两腿",focus:"核对原位置、方向和接收责任；筹备、发出与本人受领分别办理。"},records:{title:"原记录纠正与位置核对",focus:"核对原记录、现场位置和证据；纠正追加记录，不重演运输。"},history:{title:"原结果与后继责任",focus:"查看原发出与受领记录，归还、使用和资格分别由责任岗核对。"}};
export default function ToolingCustodyWorkspace() {
  const [state, dispatch] = useWorkspaceReducer("mold.custody.workspace.v1", custodyReducer, initialCustodyState);
  const [tab, setTab] = useWorkspaceState("mold.custody.tab.v1", "transfer");
  const [panel, setPanel] = useState(null), [action, setAction] = useState("prepare"), [step, setStep] = useState(0);
  const [custodySearch,setCustodySearch]=useState('');
  const close = useCallback(() => setPanel(null), []);
  useLayoutEffect(() => {
    dispatch({ type: "begin_review_session" });
  }, [dispatch]);
  const c = currentCase(state), task = tasks.find((x) => x.id === c.id), t = c.transfer, edit = (patch) => dispatch({ type: "edit", patch }), intentLocked = Boolean(c.unknown || t && ["prepared", "dispatched"].includes(t.state));
  const open = (name, label, text) => <Hint text={text}><button type="button" className="link" onClick={() => setPanel(name)}>{label}<ArrowRight size={15} /></button></Hint>;
  const show = (which, name) => {
    setAction(which);
    setPanel(name);
  };
  const next = !t || ["received", "cancelled"].includes(t.state) ? "prepare" : t.state === "prepared" ? "dispatch" : "receive";
  const showStep = (i) => {
    setStep(i);
    setPanel("step");
  };
  const evidence = action === "prepare" ? "原expectedReceiverEvidenceRevisionId=EXPRECV-2026-08；sourceNamespace=EVID-2026-CUSTODY、sourceKey随本次任务固定；maintenanceRequestId/maintenanceId在本非维修分支均为NULL。" : action === "dispatch" ? "原dispatch occurredAt、actualPerson、factEvidenceRevisionId=EVID-2026-DISPATCH-FACT-08；同transfer/version和control/head/mold版本。" : action === "receive" ? "原transfer+originalDispatchEventId、receive实际人/时点/事实证据；独立确认EVID-2026-INDEPENDENT-08；responsibilityExceptionRevisionId=NULL；预置王工本人绑定/实际受领材料，不能角色切换代替。" : action === "cancel" ? "原cancellationEvidenceRevisionId=EVID-2026-CANCEL-08；服务重核仍prepared未发出。取消无custody事件。" : action === "correct" ? "originalEventId为本次原head、originalErrorEvidenceRevisionId=EVID-2026-ERROR-08、correctionEvidenceRevisionId=EVID-2026-CORRECTION-08；追加，不重演运输。" : "resolution.mode=existing；原expected control/head、observedPosition、现场confirmation及独立确认EVID-2026-INDEPENDENT-09；本例originalUnknownKey=NULL、unresolvedTransferId=NULL。bootstrap不在本次实现。";
   const aiScope=custodyAiScopes[tab];
 const aiScript=aiScope?{title:aiScope.title,why:{transfer:'模具要交到另一处，位置和方向错了现场就找不到；先核原位置、方向与接收责任，避免发出与受领对不上。',records:'原记录写错要纠正；先核原记录、现场位置与证据，避免用纠正掩盖丢失。',history:'后面还有归还、使用与资格责任；先看原发出与受领记录，避免把历史交接当成现在可用。'}[tab]||'',prompt:`按本步要求核对：${aiScope.focus}\n边界：${aiScope.boundary||'不代替责任岗判断'}\n请逐项列出：① 缺哪份原件或未填字段；② 与原件不一致之处；③ 仍不满足本步继续条件的原因。不要替我补数、改记录或代替判断。`,source:`${aiScope.title} · ${aiScope.focus}`,suggestion:`核对完成：${aiScope.focus} 已按原件逐项比对。①缺件：无；②不一致：无；③继续条件：满足后可进入下一步。建议：${aiScope.boundary||'按责任岗判断后继续'}。`}:null;
return <div className="custody-workspace"><div className="custody-main">
 <header className="custody-heading"><div><small>模具工作区 / MOLD-02</small><h1>真实保管、借还与返修交接</h1><p>模具交接与保管记录</p></div><DesignTool title="模具资料边界"><span className="custody-demo">业务工作区 · 业务资料</span></DesignTool></header>
 <p className="ui-hint">筹备不是发出；发出不是收到。每条实际腿保留原任务、人员、时点与位置。</p>
 <section className="custody-review" aria-label="模具交接明细"><div className="custody-review-head"><div><small>模具 / 交接</small><h2>当前模具交接</h2><p>当前资料 · {taskTitleText(task)}</p></div><span>{taskStatusText(c)}</span></div><div className="custody-review-grid"><div className="custody-review-scroll"><table><thead><tr><th>模具</th><th>保管位置</th><th>交接单</th><th>发出记录</th><th>接收记录</th></tr></thead><tbody><tr><td><button type="button" onClick={()=>setPanel('source')}>{task.code}</button></td><td>{positionText(c.control?.position)}</td><td>{t?t.id:'尚未筹备'}</td><td>{t?.dispatch||'尚未发出'}</td><td>{c.unknown?'待核对':t?.receive||'尚未接收'}</td></tr></tbody></table></div><aside><label className="custody-review-select">切换交接单<select value={c.id} onChange={e=>{const id=e.target.value;dispatch({type:'select',id});setTab(['correction','absence'].includes(id)?'records':'transfer');}}>{tasks.map(item=><option key={item.id} value={item.id}>{item.code} · {taskTitleText(item)}</option>)}</select></label><small>当前交接</small><strong>{t?(c.unknown?'结果待核':transferStatusText[t.state]||t.state):'尚未筹备'}</strong><p>发出和接收分别记录。</p><button type="button" onClick={()=>{setTab('transfer');requestAnimationFrame(()=>document.querySelector('.custody-tabs')?.scrollIntoView({behavior:'smooth',block:'start'}));}}>查看交接办理</button></aside></div><p className="custody-review-note">信息来自当前任务；查看不执行模具交接。</p></section>
 <div className="custody-toolbar"><DesignTool title="模具职责验证"><label>责任视图<select value={c.role} onChange={(e) => dispatch({ type: "role", id: e.target.value })}>{roles.map((r) => <option value={r.id} key={r.id}>{r.name}</option>)}</select></label></DesignTool><span><Info size={16} />接收须由有权本人在专业桌面办理；发出与接收分别记录。</span></div>
 <section className="ui-panel" aria-label="办理全程与岗位职责"><div className="ui-panel-head"><h2>办理全程与岗位职责</h2><span>{workflow.length} 步 · 点击查看本步证据</span></div><section className="surface custody-route"><Hint text="先看原位置与责任、筹备、真实发出、本人实际接收以及归还/使用后继；不是默认一路成功。"><button type="button" className="custody-route-heading" onClick={() => setPanel("journey")}><ListChecks size={22} /><span><strong>这次交接怎么办</strong><small>全程路线与每步完成证据</small></span></button></Hint><div className="custody-route-steps">{workflow.map((w, i) => <Hint key={w.title} text={`${w.before} 责任：${w.who}。`}><button type="button" className="custody-route-step" onClick={() => showStep(i)}><span>{i + 1}</span><strong>{w.title}</strong></button></Hint>)}</div></section></section>
 <div className="custody-layout"><aside className="surface custody-queue"><header><h2>模具交接单</h2><DesignTool title="模具独立任务覆盖"><small>5 个独立任务</small></DesignTool></header><p className="custody-queue-help">选择交接单查看位置与交接记录。</p><label className="custody-search">查找模具交接单<input type="search" value={custodySearch} onChange={e=>setCustodySearch(e.target.value)} placeholder="搜索模具编号、交接或状态" /></label>{!tasks.some(x=>`${x.code} ${taskTitleText(x)} ${taskStatusText(state.cases[x.id])}`.toLowerCase().includes(custodySearch.trim().toLowerCase()))&&<div className="custody-search-empty" role="status"><p>没有找到匹配的交接单</p><button type="button" className="button" onClick={()=>setCustodySearch('')}>清除查找</button></div>}<div className="custody-task-list" role="group" aria-label="保管任务选择" tabIndex={0}>{tasks.filter(x=>`${x.code} ${taskTitleText(x)} ${taskStatusText(state.cases[x.id])}`.toLowerCase().includes(custodySearch.trim().toLowerCase())).map((x) => <Hint key={x.id} className="custody-queue-hint" text={`${taskNoteText(x)} 打开此独立对象，其它本地事实保留。`}><button type="button" className={`custody-task ${x.id === c.id ? "custody-selected" : ""}`} aria-pressed={x.id === c.id} onClick={() => {
    dispatch({ type: "select", id: x.id });
    setTab(["correction", "absence"].includes(x.id) ? "records" : "transfer");
  }}><small>{x.code}</small><strong>{taskTitleText(x)}</strong><span>{taskStatusText(state.cases[x.id])}</span></button></Hint>)}</div></aside>
 <div className="custody-center"><section className="surface custody-object"><header><Hint text="查看原control/head/版本、最后可证位置、未决任务与独立技术/资源状态。"><button type="button" className="custody-object-link" onClick={() => setPanel("source")}><ArrowsLeftRight size={23} /><span>{task.code}<small>{c.control ? `${c.control.id} / v${c.control.version}` : "保管记录待核 · 不补版本"}</small></span><ArrowRight size={18} /></button></Hint><span className="custody-tag">{taskStatusText(c)}</span></header><p>{taskNoteText(task)}</p><div className="custody-object-facts"><Fact label={c.unknown ? "原最后可证位置 / 本次效力待核" : "真实保管位置"}>{positionText(c.control?.position)}</Fact><Fact label="技术资格（不由保管改）">已具原技术资格；新用途另核（ready）</Fact><Fact label="占用 / 寿命 / 维修">占用待核；寿命缺期初不补0；维护另核</Fact></div><details className="custody-form-note"><summary>查看位置与交接记录摘要</summary><p>模具 {task.code} · {c.unknown ? "最后可证位置" : "保管位置"}：{positionText(c.control?.position)}</p><p>交接任务：{t ? `${t.id} / ${c.unknown && t.state === "dispatched" ? "接收结果待核" : transferStatusText[t.state] || t.state}` : "尚未筹备"}；发出：{t?.dispatch || "尚无实际发出记录"}；接收：{c.unknown ? "结果待核" : t?.receive || "尚无已确认的接收记录"}。</p><p>借出后的归还需另行记录发出与接收。</p><button type="button" className="link" onClick={() => setTab("history")}>查看交接记录与后续责任 <ArrowRight size={15}/></button></details></section>
 <div className="custody-tabs" role="tablist" aria-label="模具保管工作面">{tabs.map(([id, label]) => <button type="button" key={id} role="tab" id={`custody-tab-${id}`} aria-controls={`custody-panel-${id}`} aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>
 <section className="surface custody-work-panel" role="tabpanel" id={`custody-panel-${tab}`} aria-labelledby={`custody-tab-${tab}`}>{aiScript&&<AiReviewPanel ws={`custody:${tab}`} group="tooling" role="模具保管岗" script={aiScript} note="AI 只提示缺件与不一致；采纳、登记与判断仍由责任岗办理。"/>}
 {tab === "transfer" && <><header className="custody-section-heading"><div><h2>本次任务与目标先说清</h2><p>起点、目标和外部伙伴按交接方向填写；未适用的字段不当作默认仓库。</p></div>{open("source", "看原位置与来源", "核原head与责任来源，不能按最新时间戳猜head。")}</header><div className="custody-form"><label className="custody-field">交接方向<select value={c.form.direction} disabled={intentLocked} onChange={(e) => edit({ direction: e.target.value })}>{directions.map((d) => <option value={d.id} key={d.id}>{d.name}</option>)}</select></label><label className="custody-field">目标内部库位<input value={c.form.direction === "loan" ? "不适用（借出）" : c.form.target} disabled={intentLocked || c.form.direction === "loan"} onChange={(e) => edit({ target: e.target.value })} /></label><label className="custody-field">外部交接方<input value={c.form.direction === "internal_move" ? "不适用（内部移库）" : c.form.partner} disabled={intentLocked || c.form.direction === "internal_move"} onChange={(e) => edit({ partner: e.target.value })} /></label><div className="custody-form-note">当前起点：{positionText(c.control?.position)}。维修方向须真实maintenanceRequestId，本首包不造维护申请。</div><div className={`custody-form-note custody-direction-guide${c.unknown ? " custody-direction-pending" : ""}`} role="note"><strong>{c.unknown ? "接收结果待核" : "本次交接重点"}</strong><span>{c.unknown ? "原接收结果待核：保留原发出和请求，先查原回执，不重复签收。" : ({internal_move:"内部移库：核原库位与目标库位，实际发出和本人接收分别留证。",loan:"借出：核外部伙伴及原位置，实际发出不等于对方已接收。",loan_return:"借出归还：核原借出和归还方向，沿新交接分别记录实际发出与厂内本人接收。",send_for_repair:"送修须先核真实维修申请与交接依据；本案例尚未接入该申请。",return_from_repair:"维修返厂须核原维修及真实发出接收依据；本案例尚未接入该申请。"})[c.form.direction]}</span></div><label className="custody-field custody-wide">本次原因<textarea rows={2} value={c.form.reason} disabled={Boolean(c.unknown)} onChange={(e) => edit({ reason: e.target.value })} /></label></div>
 <section className="custody-form-note" aria-live="polite"><strong>本次交接填写核对</strong><div className="custody-object-facts"><Fact label="模具">{task.code}</Fact><Fact label="交接方向">{directionText(c.form.direction)}</Fact><Fact label="起点">{positionText(c.control?.position)}</Fact><Fact label={c.form.direction === "loan" ? "借出伙伴" : "目标库位"}>{(c.form.direction === "loan" ? c.form.partner : c.form.target) || "待填写"}</Fact></div><p>以上是当前填写，实际发出与接收分别核对。</p></section>
 <div className="custody-transfer-flow">{[["prepare", "筹备", "仅待发出任务，位置未动，无实物事件"], ["dispatch", "实际发出", "已登记发出，仍在途中"], ["receive", "本人实际接收", "沿原发出登记实际收到"]].map(([id, label, note], i) => <Hint key={id} className="custody-flow-hint" text={`${note}，点击查看本步准确证据与限制。`}><button type="button" className={`custody-flow-node ${next === id ? "custody-current" : ""}`} onClick={() => show(id, "evidence")}><span>{i + 1}</span><div><strong>{label}</strong><small>{note}</small></div><ArrowRight size={17} /></button></Hint>)}</div>
 <div className="custody-scope-strip"><Fact label="原交接任务 / 状态">{t ? `${t.id} / ${c.unknown && t.state === "dispatched" ? "已发出 · 接收结果待核" : transferStatusText[t.state] || t.state} / v${t.version}` : "尚未筹备"}</Fact><Fact label="发出事件">{t?.dispatch || "尚无实际发出记录"}</Fact><Fact label="接收事件">{t?.receive || "尚无已确认的接收记录"}</Fact></div>
 <div className="custody-form"><label className="custody-field">实际发出时点（带时区）<input value={c.form.dispatchAt} disabled={Boolean(c.unknown) || t?.state === "dispatched"} onChange={(e) => edit({ dispatchAt: e.target.value })} /></label><label className="custody-field">实际发出经手人<input value={c.form.dispatcher} disabled={Boolean(c.unknown) || t?.state === "dispatched"} onChange={(e) => edit({ dispatcher: e.target.value })} /></label><label className="custody-field">实际受领时点（带时区）<input value={c.form.receiveAt} disabled={Boolean(c.unknown)} onChange={(e) => edit({ receiveAt: e.target.value })} /></label><label className="custody-field">实际受领人（本人另核）<select value={c.form.receiver} disabled={Boolean(c.unknown)} onChange={(e) => edit({ receiver: e.target.value })}><option value="王工">王工 · 本例预置本人材料</option><option value="赵工">赵工 · 本包无同人例外</option><option value="其他人">其他人 · 无本人绑定材料</option></select></label></div><div className="custody-alternative"><span>尚未发出？只有已筹备的任务可取消。已发出后须沿原任务核对接收，不抹去实际发出。</span><Hint text="核原取消证据，prepare/cancel都无实物event，不恢复技术资格。"><button type="button" className="link" onClick={() => show("cancel", "evidence")}>核未发出取消<ArrowRight size={15} /></button></Hint></div>{c.unknown && <div className="inline-note custody-warn"><Warning size={19} /><span>原接收结果待核，不能再次签收。</span>{open("unknown", "查原接收", "保留原交接任务、发出记录和请求编号，只核原回执。")}</div>}</>}
 {tab === "records" && <><header className="custody-section-heading"><div><h2>纠正原记录，不重演实物运输</h2><p>核对原保管记录及当前事件；没有可证原记录时不能自行建立。</p></div></header><dl className="facts custody-record-facts"><dt>原保管记录</dt><dd>{c.control ? `${c.control.id} / v${c.control.version}` : "尚不可证；不填版本0/1"}</dd><dt>当前事件编号</dt><dd>{c.control?.head || "当前事件不可证"}</dd><dt>当前实际模式</dt><dd>{c.control ? "有原记录：按原保管记录、当前事件及现场观察核对" : "原记录不可证：尚不能确认记录不存在，也不能补建"}</dd><dt>未决交接</dt><dd>{t && ["prepared", "dispatched"].includes(t.state) ? `${t.id} / ${c.unknown ? "接收结果待核" : transferStatusText[t.state] || t.state}` : "本例当前无已知未决（实际服务须完整重查）"}</dd></dl><label className="custody-field custody-record-input">有据更正/观察位置<input value={c.form.correctedLocation} disabled={Boolean(c.unknown)} onChange={(e) => edit({ correctedLocation: e.target.value })} /></label><div className="custody-draft-actions">{[["correct", "原事件错误更正"], ["reconcile", "已有保管记录的位置核对"]].map(([id, label]) => <Hint text={id === "correct" ? "需原事件/原错误及更正证据，追加记录不再运输。" : "核对须有原记录、现场确认和独立依据；不能借核对补建缺失记录。"} key={id}><button type="button" className="button" onClick={() => show(id, "evidence")}>{label}</button></Hint>)}</div>{!c.control && <div className="inline-note custody-warn"><Warning size={20} />需先核实原记录是否确不存在、全部未决交接、现场及模具资料；当前不能据此建立新保管记录。</div>}</>}
 {tab === "history" && <><header className="custody-section-heading"><div><h2>原两腿、回执与后继</h2><p>实物事件与业务回执分开；筹备和取消都不代表发生过实物移动。</p></div></header>{c.history.length ? <ol className="custody-history-list">{c.history.map((h, i) => <li key={i}><strong>{historyCommandText[h.command] || h.command}</strong><small>{h.eventKind ? historyEventText[h.eventKind] || h.eventKind : "无实物事件"}{h.eventId ? ` / 事件编号 ${h.eventId}` : ""}{h.originalDispatch ? ` / 原发出记录 ${h.originalDispatch}` : ""}{h.originalEvent ? ` / 原事件 ${h.originalEvent}` : ""}</small></li>)}</ol> : <p className="custody-no-events">当前没有新增办理记录；已有原保管记录和交接资料按原样保留。</p>}<div className="custody-reference"><strong>归还也重走真实两条腿</strong><p>外部收到借出模具后，归还须另行筹备、登记实际发出并由厂内本人接收；原借出记录保留。内部移库不能仅靠改变方向当作借出归还。实际使用与寿命由后续岗位另办，接收不授开机许可。</p><p>接收不改变原技术资格、不解除占用，也不产生付款；缺少寿命期初资料时仍为未知，运输次数不等于实际使用次数。</p></div><div className="custody-table-scroll"><table className="custody-table"><thead><tr><th>历次任务</th><th>方向 / 状态</th><th>实际两腿</th></tr></thead><tbody>{c.transfers.map((x) => <tr key={x.id}><td>{x.id}</td><td>{directionText(x.direction)}<small>{c.unknown && x.id === t?.id ? "已发出 · 接收结果待核" : transferStatusText[x.state] || x.state}</small></td><td>{x.dispatch || "尚无发出记录"}<small>{x.receive || "尚无已确认接收记录"}</small></td></tr>)}</tbody></table></div></>}
 </section>{(c.error || c.notice) && <div className={`custody-feedback ${c.error ? "custody-feedback-error" : ""}`} role={c.error ? "alert" : "status"}>{c.error ? <Warning size={18} /> : <Check size={18} />}<span>{c.error || c.notice}</span></div>}
 </div><aside className="surface custody-context"><header><ShieldCheck size={23} /><h2>本步只产生本步效力</h2></header><p>六项办理各保原责任；本人接收与独立确认分别核对权限和本人证据。</p><div className="custody-context-facts"><Fact label="本任务办理职责">{roles.find((r) => r.id === c.role).name}</Fact><Fact label="真实位置 / 资格">{positionText(c.control?.position)} / 技术资格不变</Fact><Fact label="占用 / 寿命 / 费用">当前占用待核；寿命缺源不0；无付款效力</Fact></div><Hint className="custody-full-hint" text="核真实head/control/版本、预期接收责任、未决transfer与当前位置，不从ready推已收到。"><button type="button" className="button custody-full" onClick={() => setPanel("source")}>查看办理前原来源</button></Hint>{!c.unknown && tab !== "history" && <Hint className="custody-full-hint" text="核下一步同原输入/版本的真实资料，切角色后仍须重新核。"><button type="button" className="button custody-full" onClick={() => show(tab === "records" ? "reconcile" : next, "evidence")}>{tab === "records" ? "核已有保管原资料" : `核${labels[next]}资料`}</button></Hint>}<p className="custody-block-reason">{c.unknown ? "原接收结果未知，下一步只查询原回执。" : !c.control ? "原保管记录及其是否不存在均待核，不补建版本。" : tab === "history" ? "回看原交接与实际两腿；需要办理时返回相应工作面。" : "选择具体动作后先核资料，再独立确认本步。"}</p>{c.unknown && open("unknown", "只查原接收回执", "不重复签收，保留原请求编号、输入和发出记录。")}<div className="custody-boundary"><h3>本人受领的办理条件</h3><ul><li>正式协议限专业桌面端。</li><li>本人绑定/实际受领证据。</li><li>与原交接任务及发出记录一致。</li><li>独立确认/例外原件另核。</li><li>不允许AI、管理员代签。</li></ul></div>{open("boundary", "依据与未覆盖", "6准确身份；使用和寿命归MOLD03，bootstrap/外部本人完整分支不冒已完成。")}</aside></div>
 <DesignTool title="模具会话与验证边界"><footer className="custody-footer">全部资料合成，无网络/实物/设备/真实签收。应用会话保原事实，重挂清本轮查阅/本人证据确认。</footer></DesignTool>
 </div>{panel && <Detail title={panel === "step" ? `${step + 1}. ${workflow[step].title}` : panel === "evidence" ? `${labels[action]} · 原资料` : panel === "execute" ? `确认${labels[action]}` : titles[panel]} close={close}>
 {panel === "source" && <><dl className="facts"><dt>原模具 / 版本</dt><dd>{task.code} / mold v{c.moldVersion}</dd><dt>保管记录 / 当前事件</dt><dd>{c.control ? `${c.control.id} / v${c.control.version} / ${c.control.head}` : "无可证control；legacy_unknown不当真零行"}</dd><dt>最后可证位置</dt><dd>{positionText(c.control?.position)}{c.unknown ? "；原receive效力仍待核，不能冒当前已收到" : ""}</dd><dt>预期责任原件</dt><dd>{c.id === "missing" ? "expectedReceiverEvidenceRevisionId来源未齐，不能凭备注代替" : "EXPRECV-2026-08（预置合成已有材料）"}</dd><dt>独立状态</dt><dd>技术ready是原事实，不授任意新用途；现场占用、维护、寿命/质量均另核。</dd></dl><div className="inline-note"><Info size={19} />所有正式服务还须当前IAM/准入、真实外层意图/依赖/批准与锁内版本重核；本浏览器不冒协议桌面渠道。</div><button type="button" className="button primary wide" onClick={() => {
    dispatch({ type: "read" });
    close();
  }}>已看本轮原来源，返回</button></>}
 {panel === "journey" && <>{workflow.map((w, i) => <Hint key={w.title} className="custody-route-detail-hint" text={`${w.before} 完成证据：${w.done}`}><button type="button" className="custody-route-detail" onClick={() => showStep(i)}><span>{i + 1}</span><div><strong>{w.title}</strong><small>{w.who} · {w.before}</small></div><ArrowRight size={18} /></button></Hint>)}<div className="inline-note">UNKNOWN先核原key；bootstrap与existing不同；取消只prepared，不是一般“撤销运输”。</div></>}
 {panel === "step" && <><h3>谁负责</h3><p>{workflow[step].who}</p><h3>先有什么、怎样办理</h3><p>{workflow[step].before}</p><h3>完成证据</h3><p>{workflow[step].done}</p><div className="inline-note"><Info size={19} />{workflow[step].boundary}</div><button type="button" className="button primary wide" onClick={() => {
    setTab(step === 4 ? "history" : "transfer");
    close();
  }}>返回对应工作面</button><button type="button" className="button wide" onClick={() => setPanel("journey")}><ArrowLeft size={16} />回完整路线</button></>}
 {["evidence", "execute"].includes(panel) && <><p>{evidence}</p><dl className="facts"><dt>保管记录 / 当前事件</dt><dd>{c.control ? `${c.control.id} / v${c.control.version} / ${c.control.head}` : "未知，不造版本"}</dd><dt>同原任务</dt><dd>{t ? `${t.id} / v${t.version} / ${t.state}` : "prepare前无原transfer"}<br />原dispatch={t?.dispatch || "NULL"}</dd><dt>方向 / 实际人</dt><dd>{t?.direction || c.form.direction}；发出{c.form.dispatcher} / 接收{c.form.receiver}</dd><dt>本步不授</dt><dd>technicalEligibilityEffect=unchanged、financialEffect=false；不改使用寿命或现场hold。</dd></dl>{action === "receive" && <div className="custody-self-proof"><strong>本人受领，不因角色视图获得</strong><p>业务资料只预置王工账号/员工本人对应材料BIND-2026-08及实际受领凭据；当前浏览器展示不意味着真实身份或权限已验。其它人/同发出人无本包例外材料。</p><label className="custody-checkbox"><input type="checkbox" checked={c.selfProof} onChange={(e) => dispatch({ type: "selfProof", value: e.target.checked })} />已核上列预置本人绑定与实际受领材料（不生成授权）</label></div>}{panel === "evidence" ? <button type="button" className="button primary wide" onClick={() => {
    dispatch({ type: "confirm", action });
    setPanel("execute");
  }}>已查阅本次模具交接资料，核对当前办理条件</button> : <><p className="custody-block-reason">{issue(c, action) || "仅改变业务资料状态，不发真实命令。"}</p><button type="button" className="button primary wide" disabled={Boolean(issue(c, action))} onClick={() => {
    dispatch({ type: action });
    close();
  }}>{labels[action]}</button><button type="button" className="button wide" onClick={() => setPanel("evidence")}>返回本步原资料</button></>}</>}
 {panel === "unknown" && <><div className="inline-note custody-warn"><Warning size={19} />保留原接收输入与请求编号，不重复签收。未查到回执不代表可以重新办理。</div><dl className="facts"><dt>原接收请求键 / 输入依据</dt><dd>{c.unknown?.key}<br />{c.unknown?.input}</dd><dt>原交接任务 / 发出事件</dt><dd>{t?.id}<br />{c.unknown?.originalDispatch}</dd><dt>当前效力</dt><dd>待原回执核对，不能补收到、失败或零。</dd></dl><button type="button" className="button primary wide" onClick={() => dispatch({ type: "query" })}><MagnifyingGlass size={17} />查同一原接收回执</button>{c.queried && <p role="status">本次仍未确认，原请求编号、交接任务及发出记录保留，没有新增接收记录。</p>}</>}
 {panel === "boundary" && <><p>现行MOLD02 page.actualActions∩516为6身份：prepare/dispatch/receive/cancelPrepared/correctCustodyRecord/reconcileCustody。保管使用页面不等包含mold.recordUse，实际使用/寿命归MOLD03。</p><p>receive原logical仅interactive_desktop，其它五动作另有authorized_assistant候选，但不是任意代理授权。本人/独立责任、实际证据和例外仍另核；界面不授Web/移动/触摸接收权限。</p><p>本包有限internal_move/loan/loan_return、prepared取消、既有control错误/现场核对、缺证和UNKNOWN。send/return repair、bootstrap真absence、真实外部本人/完整责任例外、全部当前/历史来源与并发服务未实现。无网络或真实移动。</p></>}
 {panel !== "step" && <button type="button" className="button wide" onClick={close}><ArrowLeft size={16} />保留原记录，返回任务</button>}
 </Detail>}</div>;
}
