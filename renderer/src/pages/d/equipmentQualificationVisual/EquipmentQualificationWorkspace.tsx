// @ts-nocheck — 视觉稿移植（九十节）
import { DesignTool } from '../../../components/visualShared/DesignReviewTools';
import {InPageStepBar} from '../../../components/visualShared/InPageStepBar';
import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, useId } from "react";
// phosphor-icons 内联替换（视觉稿移植）
const ArrowRight=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>;
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;
const X=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>;
const ListChecks=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 4h1.5M2 8h1.5M2 12h1.5M5.5 4H14M5.5 8H14M5.5 12H14"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;
const ShieldCheck=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 1.5l5.5 2v4c0 3.5-2.5 6-5.5 7-3-1-5.5-3.5-5.5-7v-4zM5.5 8l2 2 3.5-3.5"/></svg>;
const Check=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 5"/></svg>;
const Clock=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 4.5V8l2.5 1.5"/></svg>;;
import { useWorkspaceReducer, useWorkspaceState } from '../customerDemand/WorkspaceSession';
import { useEnergyQualificationReality } from '../energyAllocationVisual/useEnergyQualificationReality';
import { actions, roles, tasks, route, kindLabel, initialQualificationState, qualificationReducer, current, latest, currentEffect, queueStatus, issue, deviceOf } from "./qualificationModel";
import { Queue, Notices } from '../maintenanceJourneyVisual/equipmentSurface';
import "./equipmentQualification.css";
import { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
// N25 · EQ-03 独立复验与有限恢复：四节点定位条（复验 → 验收 → 投用 → 资格恢复）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
// R21：原 4 段（复验/验收/投用/资格恢复）与页内 4 个工作面不是一套口径——「复验」「验收」都落同一工作面，
// 「投用」本页不办理（投用记录在设备定义与投用页）；改为与页内 4 个工作面一一对应的单排步骤条，并删掉页内重复的第二排页签。
export const EQ3_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '实际检查与双类验收', hint: '复验原值与安全/功能验收；验收 0、测试 0', state: 'current' },
  { no: 2, label: '有限范围与停机结束', hint: '资格有限恢复与停机结束；资格事件 0', state: 'todo' },
  { no: 3, label: '当前效力与限制', hint: '当前资格与限制分别核', state: 'todo' },
  { no: 4, label: '原结果与测试映射', hint: '原结果不可变，不覆盖历史', state: 'todo' },
];
export const EQ3_STEPPER_GOAL = '实际检查与双类验收 → 有限范围与停机结束 → 当前效力与限制 → 原结果与测试映射';
export const EQ3_STEPPER_HINT = '本页真口径：设备 102 台在册（在用 102 台）是真的；验收/验收测试/投用/维修完工/停机全 0（qualificationAvailable=false），本页只做只读核对。';
// P34：4 节点死子链路（复验→验收→投用→资格恢复，全无 route、复述主链与页内四段）整条不画；
export const EQ3_BOUNDARY = '本页只核对复验规则，不产生验收、恢复或停机记录；资格有限恢复不等于自动开机，当前受限时不能开工。';

const qualTodoMeta = { maintenance:["验收 2 类","安全+功能","独立验收人 赵工","待验收","info"], commissioning:["验收 2 类","新设备投用","独立验收人 赵工","待验收","info"], future:["验收 2 类","有效窗 2026-10-27","设备责任 周工","待生效","warn"], recheck:["复验","原恢复记录","独立验收人 赵工","待复验","warn"], unrelated:["复验","另一依据","独立验收人 赵工","待判定","info"], hold:["验收 2 类","现实保留项未清","设备责任 周工","受限","danger"], uninitialized:["资格头无记录","范围限制见资格单","设备责任 周工","已限制","warn"], missing:["来源缺项","独立身份待核","独立验收人 赵工","待补齐","danger"], unknown:["待查回执","恢复窗 3 h","设备责任 周工","结果待核","warn"] };
const qualTodoRows = tasks.map((t) => { const m = qualTodoMeta[t.id] || ["数量待核","读数待核","责任岗待核","待核","info"]; const dv = deviceOf(t.id); return { id: t.id, no: t.code, name: `${dv.equipmentId} v${dv.equipmentVersion} · ${t.title}`, note: t.note, amount: m[0], amountNote: m[1], owner: m[2], status: m[3], tone: m[4] }; });
function QualAiExample({ source, suggestion, followup }) {
  const [choice, setChoice] = useState(null);
  return <details className="qual-ai-sample">
    <summary>查看合成对照和人工处理</summary>
    <p>固定对照，与本次办理资料分开。</p>
    <dl>
      <div><dt>对照依据</dt><dd>{source}</dd></div>
      <div><dt>对照建议</dt><dd>{suggestion}</dd></div>
    </dl>
    <div className="qual-ai-choice">
      <div role="group" aria-label="对照处理方式">
        <button type="button" aria-pressed={choice === "reference"} onClick={() => setChoice("reference")}>仅作参考</button>
        <button type="button" aria-pressed={choice === "followup"} onClick={() => setChoice("followup")}>{followup}</button>
      </div>
      <p role="status">{choice === "followup" ? `对照选择：${followup}。` : choice === "reference" ? "对照选择：仅作参考。" : "对照尚未选择。"}</p>
      <small>选择只保留在当前对照，实际办理请使用本步骤的原入口。</small>
    </div>
  </details>;
}
let closeQualificationTip = null;
function Hint({ text, children, className = "" }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef(null);
  const show = () => {
    closeQualificationTip?.();
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    closeQualificationTip = close;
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
      if (closeQualificationTip === close) closeQualificationTip = null;
    };
  }, [open]);
  return <span ref={ref} className={`qual-hint ${className}`} tabIndex={children.props.disabled ? 0 : void 0} aria-describedby={open ? id : void 0} onMouseEnter={show} onFocus={show} onMouseLeave={() => {
    if (!ref.current?.contains(document.activeElement)) setOpen(false);
  }} onBlur={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }}>{React.cloneElement(children, { "aria-describedby": open ? id : void 0 })}{open && <span id={id} role="tooltip" className="qual-tooltip">{text}</span>}</span>;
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
  return <div className="qual-detail-layer"><div className="qual-scrim" aria-hidden="true" onClick={close} /><section className="qual-detail" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}><header><div><small>设备验收与有限恢复 · 业务资料</small><h2 id={id}>{title}</h2></div><Hint text="保留当前任务与记录，关闭详情返回原位置。"><button type="button" className="qual-close" aria-label="关闭资格详情" onClick={close}><X size={22} /></button></Hint></header><div className="qual-detail-body">{children}</div></section></div>;
}
function Fact({ label, children }) {
  return <div className="qual-fact"><small>{label}</small><strong>{children}</strong></div>;
}
const testNames = new Map([["INSULATION", "绝缘电阻"], ["LEAK_FOUND", "漏电检查"], ["CONTINUOUS_RUN", "连续运行"], ["TEMP_DRIFT", "温度偏差"], ["PRODUCT_TRIAL_NOTE", "产品试产说明"]]);
const verdicts = { pass: "通过", fail: "失败", inconclusive: "不确定" };
const stateLabels = { restricted: "受限", limited_ready: "有限资格", ready: "合格资格", unknown: "未知", accepted: "工单已有必要验收", awaiting_acceptance: "工单待独立验收" };
const descriptions = { accept: "登记真实验收与每项原值，不把未测项目伪造成通过。原依据、原档案、自然人独立性、核对时刻与普通原件必须齐全；完整测试映射保留输入索引、行号与编号。维修必要的两类验收都齐，才实际产生验收事件；投用记录的两个订单字段恒为不适用。", restore: "选择同一依据下的安全与功能通过、真实设备与资源强关联、受准范围与有效窗及强绑定批准；全部当前故障、保留、材料、质量与人员条件须齐。只关闭明确选择的停机原行，不自动结束全部停机。", restrict: "保留实际限制依据、分类范围与安全观察。未初始化仅作选择，锁定设备父级并核对不存在性后才产生控制；不冒未来版本或发停机命令。" };
function ResultValue({ test }) {
  const r = test.result || test;
  if (r.kind === "unknown" || test.unknown) return <>未知：{r.reason || test.reason}</>;
  if (r.kind === "boolean") return <>{r.value === false ? "未发现漏电" : "发现漏电"}</>;
  const shown = r.kind === "numeric" && typeof r.value === "number"
    ? String(Math.round(r.value * 1e4) / 1e4)
    : String(r.value);
  return <>{shown}{r.kind === "numeric" ? ` ${r.uom || test.uom || "原单位按profile核"}` : ""}</>;
}
function qualificationTime(value){
 if(!value)return '待填写';
 const match=String(value).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})$/);
 if(!match)return '时间待核';
 const [,year,month,day,hour,minute,second,zone]=match;
 return `${year}年${month}月${day}日 ${hour}:${minute}${second&&second!=='00'?':'+second:''} ${zone==='Z'?'UTC':'UTC'+zone}`;
}
export default function EquipmentQualificationWorkspace() {
  // 2026-12-11 Q76：真库没有验收/投用/维修完工/停机记录 → 本页只作口径对照，并先给真底数。
  const reality = useEnergyQualificationReality();
  const [state, dispatch] = useWorkspaceReducer("equipment.qualification.workspace.v1", qualificationReducer, initialQualificationState), [tab, setTab] = useWorkspaceState("equipment.qualification.tab.v1", "inspection");
  const [panel, setPanel] = useState(null), [action, setAction] = useState("accept"), [step, setStep] = useState(0);
  // R21：页顶 4 段步骤条成为本页唯一的页内导航（原第二排 qual-tabs 已删），点段切工作面并滚到编辑区；页签反向决定高亮段。
  const QUAL_STEP_TAB = ["inspection", "restore", "current", "history"];
  const [qualStep, setQualStep] = useState(0);
  useEffect(() => { const i = QUAL_STEP_TAB.indexOf(tab); if (i >= 0) setQualStep(i); }, [tab]);
  const pickQualStep = (i) => {
    setQualStep(i);
    setTab(QUAL_STEP_TAB[i]);
    requestAnimationFrame(() => document.querySelector(".qual-editor")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const close = useCallback(() => setPanel(null), []);
  useLayoutEffect(() => {
    dispatch({ type: "begin_review_session" });
  }, [dispatch]);
  const c = current(state), f = c.form, locked = Boolean(c.unknown), task = tasks.find((t) => t.id === c.id), edit = (patch) => dispatch({ type: "edit", patch });
  const field = (label, key) => <label className="qual-field">{label}<input value={f[key]} disabled={locked} onChange={(e) => edit({ [key]: e.target.value })} /></label>;
  const pick = (label, key, options) => <label className="qual-field">{label}<select value={f[key]} disabled={locked} onChange={(e) => edit({ [key]: e.target.value })}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;
  const open = (p, label, hint) => <Hint text={hint}><button type="button" className="link" onClick={() => setPanel(p)}>{label}<ArrowRight size={15} /></button></Hint>;
  const act = (a) => <Hint text={descriptions[a]}><button type="button" className="button secondary" onClick={() => {
    setAction(a);
    setPanel("action");
  }}>{actions[a].label}</button></Hint>;
  return <><InPageStepBar steps={EQ3_NODE_STEPS} label="本页办理环节" active={qualStep} onSelect={pickQualStep}/><p className="qual-boundary" data-testid="qual-boundary">{EQ3_BOUNDARY}</p><div className="qual-workspace"><div className="qual-main" inert={Boolean(panel)}><header className="qual-heading"><div><small>设备与资源 · 独立复验与有限恢复</small><h1>设备复验与资格恢复</h1></div><span className="qual-demo">参考复验任务</span></header>
  <p className="ui-hint">复验复机与资源影响 · 先核依据与实际检查，再决定哪一类范围在何时有效。</p>
  <p className="qual-reality" role="status">{reality.loading?'正在核对有没有验收与投用记录…':reality.error?`设备验收底数读取失败：${reality.error}，不显示替代情形。`:reality.qualificationReason}</p><section className="pw-summary qual-summary" aria-label="当前复验概况"><div><span>当前依据</span><strong>{!c.basis ? "仅资格限制" : c.basis.kind === "commissioning" ? "设备投用" : "维修完工"}</strong><small>{c.basis?.commissioningId || c.basis?.completionId || "无维修工单"}</small></div><div className="is-info"><span>检查与恢复</span><strong>验收 2 类 · 恢复 1 项</strong><small>范围：按实际恢复单（现有数据 0 条）· 停机：按实际记录</small></div><div><span>责任岗</span><strong>{roles.find((r) => r.id === c.role)?.name || "责任待核"}</strong><small>验收人与恢复责任分开</small></div><div className="is-warn"><span>当前资格</span><strong>{currentEffect(c)}</strong><small>资格不等开工许可</small></div></section><Queue title="当前待办验收与恢复" note="选择一条任务查看其依据、检查结果与当前资格效力。" rows={qualTodoRows} value={c.id} onChange={(id) => dispatch({ type: "select", id })} columns={["任务号", "设备与事项", "检查 / 恢复", "责任岗", "状态"]} footer="验收记录与恢复记录各自留存；本工作区不办理维修，也不改变设备实际占用。"  fold/><section className="qual-review" aria-label="设备复验明细"><div className="qual-review-head"><div><small>设备 / 复验任务 · {task.code}</small><h2>{task.title}</h2><p>本次设备 <strong>{c.equipmentId} v{c.equipmentVersion}</strong> → 资源 {c.resourceId} v{c.resourceVersion}；当前可查资料 · 检查与资格分别核对</p></div><span>{queueStatus(c)}</span></div><div className="qual-review-grid"><div className="qual-review-scroll"><table><thead><tr><th>检查项目</th><th>本次填写结果</th><th>检查类型</th><th>检查时间</th><th>状态</th></tr></thead><tbody>{f.tests.map((test,i)=><tr key={i}><td><button type="button" onClick={()=>setPanel('source')}>{testNames.get(test.testCode)||test.testCode}</button></td><td><ResultValue test={test}/></td><td>{kindLabel[f.kind]||'待核对'}</td><td>{qualificationTime(f.checkedAt)}</td><td>填写待核对</td></tr>)}</tbody></table></div><aside><small>复验依据</small><strong>{!c.basis?'尚未取得':c.basis.kind==='commissioning'?'设备投用':'维修完工'}</strong><p>本次结果为填写内容；复验登记与设备恢复分别办理。</p><div className="qual-review-count"><strong>{f.tests.length} 项检查</strong><span>检查记录待核对</span><small>对照填写，不代表已完成复验。</small></div><button type="button" onClick={()=>{setTab('inspection');requestAnimationFrame(()=>document.querySelector('.qual-editor')?.scrollIntoView({behavior:'smooth',block:'start'}));}}>查看复验办理</button></aside></div><p className="qual-review-note">工单及检查资料以当前任务为准，查看不执行设备恢复。</p></section><div className="qual-toolbar"><span>当前办理人：{roles.find(r => r.id === c.role)?.name || "身份待核"}</span><span>当前身份、本人责任与设备资格分别核对。</span></div><DesignTool title="设备复验合成责任"><div className="qual-toolbar"><label>当前责任视图<select value={c.role} onChange={(e) => dispatch({ type: "role", id: e.target.value })}>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label><span><Info size={16} />换账号不等换自然人，切视图不授运行权限。</span></div></DesignTool>
 <section className="ui-panel"><p className="ui-state">办理全程与岗位职责：先看完整路线与每步责任，再逐环节办理；复验、恢复与当前效力分别核对。</p><section className="surface qual-route"><Hint text="先读完整五阶段：依据和独立性→真实测试→双类/工单验收→有限恢复与逐停机观察→当前效力。"><button className="qual-route-heading" onClick={() => setPanel("journey")}><ListChecks size={23} /><span><strong>办理前，先知道整件事怎么走</strong><small>条件 / 责任 / 实际效力 / 后继</small></span></button></Hint><div className="qual-route-steps">{route.map((r, i) => <Hint key={r.title} text={`${r.before} ${r.boundary}`}><button onClick={() => {
    setStep(i);
    setPanel("step");
  }}><span>{i + 1}</span>{r.title}</button></Hint>)}</div></section></section>
 <div className="qual-layout"><aside className="surface qual-queue"><h2>验收与恢复任务</h2><p>各任务有独立完整业务来源，不依赖其它页面状态。</p>{tasks.map((t) => <Hint key={t.id} text={t.note}><button className={c.id === t.id ? "qual-task selected" : "qual-task"} onClick={() => dispatch({ type: "select", id: t.id })}><small>{t.code}</small><strong>{t.title}</strong><span>{queueStatus(state.cases[t.id])}</span></button></Hint>)}</aside><div className="qual-content">
 <section className="surface qual-object"><div className="qual-title"><div><small>{task.code}</small><h2>{task.title}</h2></div>{open("source", "核原依据与完整来源", "同一依据、设备与资源、独立自然人、当前资格与原恢复、全部门及准确批准；不凭一张通过证明。")}</div><div className="qual-current"><ShieldCheck size={20} /><div><small>当前资格效力</small><strong>{currentEffect(c)}</strong><small>设备是否已启动、能否开工，还须核对实际运行条件。</small></div></div><div className="qual-facts"><Fact label="本次依据">{!c.basis ? "仅资格限制，无验收依据" : c.basis.kind === "commissioning" ? "设备投用" : "维修完工"}<small>{c.basis?.commissioningId || c.basis?.completionId}</small></Fact><Fact label="工单 / 验收事件">{c.order ? `${stateLabels[c.order.state]} · v${c.order.version}` : "无维修工单"}</Fact><Fact label="资格记录状态与版本">{c.qualification ? `${stateLabels[c.qualification.state]} · v${c.qualification.version}` : "尚未建立资格记录"}</Fact><Fact label="设备实际占用与限制记录">未知 / {!c.sourceComplete || c.sourceChanged ? `限制来源待核${c.hold ? `；原记录 ${c.hold} 待核` : "，不能判断是否存在未清限制"}` : c.hold || "本次范围完整来源无未清限制"}</Fact></div>{!c.sourceComplete && <p className="qual-block">必要原件/自然人映射来源缺失，不能当现场测量未知。</p>}{c.sourceChanged && <p className="qual-block">依赖变化须重准备，旧结果保留，不能换报告号沿旧pass。</p>}</section>
 {c.unknown && <section className="surface qual-unknown"><h2>原恢复回执未确认</h2><p>{c.unknown.key} / {c.unknown.input}</p>{open("unknown", "只查询原回执", "保原两次验收编号、范围、窗口及输入/原键，不换新键重做恢复。")}</section>}
  <section className="surface qual-editor">
 {tab === "inspection" && <><h2>按原检查规范记录实际测试</h2>{c.role === "inspector" && c.basis && c.sourceComplete && !c.sourceChanged && !locked && <details className="qual-ai ai-block" key={c.id}><summary>AI 辅助核对 · 本次检查</summary><p className="ai-review-why"><strong>为什么要核</strong>设备刚完成维修或复机，这一步要按原检查规范留下实测结果；先核项目是否覆盖、数值是否在阈值内、未知项写了原因没有，避免登记完才发现漏项。</p><p className="ai-review-do"><strong>AI 核三件事</strong>① 原规范要求的检查项目是否都录了；② 数值是否在 profile 阈值内（安全：绝缘且未发现漏电；功能：连续运行与偏差）；③ 未知项是否写了原因、双类验收是否齐。</p><dl className="qual-source"><dt>本次依据编号</dt><dd>{c.basis.completionId || c.basis.commissioningId}</dd><dt>本次检查</dt><dd>{kindLabel[f.kind]} · {f.checkedAt || "检查时刻尚未填写"}</dd><dt>当前选择的判定</dt><dd>{verdicts[f.verdict]}（尚未登记）</dd>{f.tests.map((t, i) => <React.Fragment key={i}><dt>{testNames.get(t.testCode) || t.testCode}</dt><dd><ResultValue test={t} /></dd></React.Fragment>)}</dl><p>请核对现场原值与依据；安全和功能验收、工单验收及有限恢复分别办理。</p>
 </details>}<div className="qual-form"><label className="qual-field">本次验收种类<select value={f.kind} disabled={locked} onChange={(e) => dispatch({ type: "kind", kind: e.target.value })}>{Object.entries(kindLabel).map(([v, t]) => <option value={v} key={v}>{t}</option>)}</select></label>{field("实际检查时刻（含时区）", "checkedAt")}{pick("本次真实判定", "verdict", [["pass", "通过"], ["fail", "失败"], ["inconclusive", "不确定"]])}{f.kind === "product_trial" && field("关联产品检验记录（不解除质量锁）", "productInspection")}</div><p className="inline-note">本例已受准profile：安全为绝缘≥1MΩ且未发现漏电，功能为“连续运行正常”和偏差0—0.1℃；仅此核对原件的阈值，不写死企业通用规则。产品试产不替代双类验收。</p>
 <div className="qual-tests">{f.tests.map((t, i) => <article key={t.testCode}><div><small>第 {i + 1} 项</small><strong>{testNames.get(t.testCode) || t.testCode}</strong><small>项目编号：{t.testCode}</small><span>{t.kind === "numeric" ? "数值" : t.kind === "boolean" ? "是 / 否" : t.kind === "text" ? "文字" : t.kind} {t.uom ? `· ${t.uom}` : ""}</span></div><label className="qual-check"><input type="checkbox" checked={t.unknown} disabled={locked} onChange={(e) => dispatch({ type: "test", index: i, patch: { unknown: e.target.checked } })} />现场结果未知（保原因）</label>{t.unknown ? <label className="qual-field">未知原因<input value={t.reason} disabled={locked} onChange={(e) => dispatch({ type: "test", index: i, patch: { reason: e.target.value } })} /></label> : t.kind === "boolean" ? <label className="qual-field">是否发现漏电<select value={String(t.value)} disabled={locked} onChange={(e) => dispatch({ type: "test", index: i, patch: { value: e.target.value === "true" } })}><option value="false">未发现漏电</option><option value="true">发现漏电</option></select></label> : <label className="qual-field">{t.kind === "numeric" ? "实际数值（保留原精度）" : "实际记录"}<input value={t.value} disabled={locked} onChange={(e) => dispatch({ type: "test", index: i, patch: { value: e.target.value } })} /></label>}</article>)}</div>
 <div className="qual-acceptance-strip">{["safety", "function"].map((k) => <Fact label={kindLabel[k]} key={k}>{latest(c, k) ? `${verdicts[latest(c, k).verdict]} / ${latest(c, k).id}` : "本次依据尚未登记"}</Fact>)}</div><p>检验记录、维修工单必要验收和技术恢复三层分开。安全与功能验收不代产品检验；设备投用不产生维修工单验收事件。验收即使两类通过也不自动恢复。</p><div className="qual-actions">{act("accept")}{open("independence", "看独立性与原映射", "核全部维修自然人/完工提交人/验收人，多个账号同employee仍不独立；完整输入索引映射不截断。")}</div></>}
 {tab === "restore" && <><h2>恢复范围与有效期间</h2>{c.role === "authority" && c.basis && c.sourceComplete && !c.sourceChanged && !locked && !c.restorations.some((r) => !r.preexisting) && <details className="qual-ai ai-block" key={c.id}>
 <summary>AI 辅助核对 · 恢复资料</summary>
 <p className="ai-review-why"><strong>为什么要核</strong>恢复范围一登记就改变设备的可用范围；先核拟用的安全/功能验收、范围编号与有效期是否指向当前原件，避免拿旧验收扩大范围。</p><p className="ai-review-do"><strong>AI 核三件事</strong>① 两份验收是否都属于本次设备与本次维修；② 范围编号与批准范围是否一致；③ 有效期间与已知未清限制是否冲突。</p>
 <dl className="qual-source">
   <dt>本次依据编号</dt><dd>{c.basis.completionId || c.basis.commissioningId}</dd>
   <dt>拟用安全验收</dt><dd>{f.safetyId || "尚未选择"}</dd>
   <dt>拟用功能验收</dt><dd>{f.functionId || "尚未选择"}</dd>
   <dt>拟用恢复范围编号</dt><dd>{f.scope}</dd>
   <dt>拟用有效期间</dt><dd>{f.from || "尚未填写起点"}{f.mode === "finite" ? ` 至 ${f.until || "尚未填写终点"}` : " 起，至撤销"}</dd>
   <dt>本范围已知未清限制</dt><dd>{c.hold || "仍须核完整当前条件"}</dd>
 </dl>
 </details>}<div className="qual-form">{["safety", "function"].map((k) => <label className="qual-field" key={k}>选择同一依据的{kindLabel[k]}<select value={f[k + "Id"]} disabled={locked} onChange={(e) => edit({ [k + "Id"]: e.target.value })}><option value="">请选择原验收</option>{c.acceptances.filter((a) => a.kind === k).map((a) => <option key={a.id} value={a.id}>{a.id} / {verdicts[a.verdict]}</option>)}</select></label>)}{pick("已批准的恢复范围", "scope", [["恢复范围（未编号）", "按实际恢复单的范围与版本"]])}{pick("有效期方式", "mode", [["finite", "明确起止时间"], ["until_revoked", "自起点至撤销，仍受当前约束"]])}{field("生效起点（含时区）", "from")}{f.mode === "finite" && field("有效终点（含时区）", "until")}</div><p className="inline-note">设备 SB-2026-008 v4 强连真实生产资源 RL-2026-008 v9，不用设备ID代资源ID。普通文件不能冒充分类范围；准确绑定的内容、作用与当前生命周期由服务核对。</p><h3>明确选择本次实际结束的停机</h3>{c.downtimes.map((d, i) => <article className="qual-downtime" key={d.id}><div><strong>{d.id} / v{d.version}</strong><p>实际开始 {d.startedAt} · 结束 {d.endedAt || "未录入，仍未结束"}</p></div>{i === 0 ? <label className="qual-check"><input type="checkbox" checked={f.endPrimary} disabled={locked || Boolean(d.endedAt)} onChange={(e) => edit({ endPrimary: e.target.checked })} />有本原行/版本与实际结束证据，明确选定</label> : <span>另一范围的停机不在本次观察里，保留未结束</span>}</article>)}{f.endPrimary && field("选定停机的真实结束时刻（必须晚于开始）", "endedAt")}<p>空观察数组表示本次没有结束观察，不自动结束任何停机。恢复不自动空闲、不清现实保留项、不发机器启动、不解产品质量锁、不自动重排。</p><div className="qual-actions">{act("restore")}{open("gates", "完整当前门与缺项", "同一依据下两类通过、独立验收人、全部故障与保留项、材料、质量、人员、资源、范围、窗口与批准，任何未知或缺源不能以两绿灯替代。")}</div></>}
 {tab === "current" && <><h2>原结果与当前效力分别看</h2>{c.basis && c.sourceComplete && !c.sourceChanged && !locked && <details className="qual-ai ai-block"><summary>AI 辅助核对 · 当前效力</summary><p className="ai-review-why"><strong>为什么要核</strong>“曾经恢复过”不等于“现在可用”；先核读取截点、原恢复范围与有效期，以及现有故障与限制，避免把旧恢复当成当前资格。</p><p className="ai-review-do"><strong>AI 核三件事</strong>① 读取截点是否最新；② 原恢复是否已过期或被撤销；③ 现有故障/限制是否与结论冲突（设备资格不代现场占用与产品质量）。</p></details>}<p>当前读取截点：{f.asOf}；读取不产生办理事实。</p><DesignTool title="资格效力读取条件">{pick("合成fresh读取截点（仅观察，不产生业务事件）", "asOf", [["2026-10-26T16:00:00+08:00", "2026-10-26 16:00 · 当前截点"], ["2026-10-26T19:00:00+08:00", "2026-10-26 19:00 · 旧窗已过"], ["2026-10-27T09:00:00+08:00", "2026-10-27 09:00 · 次日截点"]])}</DesignTool><p className="qual-result">{currentEffect(c)}</p>{c.restorations.map((r) => <article className="qual-history" key={r.id}><strong>原恢复 {r.id}</strong><p>{r.scope} / {r.validity.mode} / {r.validity.validFrom}{r.validity.validUntil ? ` → ${r.validity.validUntil}` : ""}</p><p>原依据 {JSON.stringify(r.basis)}；不可变原件保留，不因新限制改写旧恢复。</p></article>)}<h3>实际有据的本范围限制</h3><label className="qual-field">实际限制观察<textarea value={f.observation} disabled={locked} onChange={(e) => edit({ observation: e.target.value })} /></label><p>{c.qualification ? `选择current真实control ${c.qualification.controlId} / v${c.qualification.version}` : "选择uninitialized真实设备；服务锁设备父核absence，提交前没有假control/版本1。"}</p><div className="qual-actions">{act("restrict")}<DesignTool title="资格来源变化条件">{open("changed", "读取到来源变化", "这是本地教学读取场景，不是MES业务命令；旧原值保留，后继动作须重准备。")}</DesignTool></div></>}
 {tab === "history" && <><h2>原验收、完整测试映射与恢复结果</h2>{c.basis && c.sourceComplete && !c.sourceChanged && !locked && <details className="qual-ai ai-block"><summary>AI 辅助核对 · 原结果</summary><p className="ai-review-why"><strong>为什么要核</strong>历史记录是通过过的证据，不是现在的结论；先核每条原验收的依据、时间与测试映射，避免用当前表单覆盖历史、或把历史通过直接当当前资格。</p><p className="ai-review-do"><strong>AI 核三件事</strong>① 每份记录的依据编号与时间是否对得上；② 测试映射是否完整（漏映射的项目要标出来）；③ 有没有把历史结论写进当前效力。</p></details>}{c.history.length ? c.history.map((h) => <article className="qual-history" key={h.event}><small>{h.command} / {h.event}</small><strong>{h.result.stage === "acceptance_recorded" ? `${kindLabel[h.result.acceptanceKind]} · ${verdicts[h.result.verdict]}` : h.result.stage === "qualification_restored_limited_scope" ? "本范围恢复已登记" : "本范围限制已登记"}</strong><p>工单验收事件：{h.result.orderAcceptanceEventId ?? "未发生/不适用"}；当前资格提交结果：{stateLabels[h.result.qualification?.state] || "沿原资格"}；相关旧恢复影响：{h.result.affectedCurrentRestorationIds?.join("、") || "本次无该影响"}</p>{h.result.testRows && <div className="qual-mappings">{h.result.testRows.map((t) => <div key={t.acceptanceTestId}><small>inputIndex {t.inputIndex} → lineNo {t.lineNo} → {t.acceptanceTestId}</small><strong>{t.testCode}：<ResultValue test={t} /></strong></div>)}</div>}{h.result.endedDowntimes && <p>本次明确结束停机：{h.result.endedDowntimes.length ? h.result.endedDowntimes.map((d) => `${d.downtimeId} / v${d.committedVersion} / ${d.actualEndedAt}`).join("；") : "空数组；未结束任何停机"}</p>}<p className="inline-note">原结果为有限合成展示；测试原值不被判定覆盖；无物理命令、无第二次领料。其它义务与当前fresh另核。</p></article>) : <p>尚无本轮新增事实。任务中原已完成验收/恢复是独立已有业务来源，不冒本轮新执行。</p>}{open("boundary", "准确范围与未覆盖", "本页三类情形有限代表，不新增单独验收写入，也不造控制设备、清保留项或产品放行动作。")}</>}
 <label className="qual-field qual-common-reason">本次真实依据与原因<input value={f.reason} disabled={locked} onChange={(e) => edit({ reason: e.target.value })} /></label></section><Notices title="例外与结果" note="以下情形各自独立判定，不能用前一步的结果替代。" items={[{ title: "完修 ≠ 复机", text: "维修完工只是维修侧事实；本工作区的验收与恢复分别办理，完修记录不构成复机依据。", tone: "warn" }, { title: "复验不合格回退", text: "本情形复验按不确定判定，旧恢复原件保持不变；不因一次失败无差别撤销当前范围的资格。", tone: "danger" }, { title: "两类通过 ≠ 全部条件齐", text: "安全与功能都通过只是前提；现实保留项、材料、质量、人员、批准与停机结束须分别核。", tone: "warn" }, { title: "有限恢复 ≠ 永久开工权", text: "恢复只在原恢复单范围内、只在给定时间窗内有效；窗过或依赖变化即失效。", tone: "info" }, { title: "资格 ≠ 实际占用", text: "设备实际占用仍为未知，本页不发送开机指令、不再次领料、不放行产品质量。", tone: "info" }]} /></div></div>{c.error && <p className="qual-feedback error" role="alert"><Warning size={18} />{c.error}</p>}{c.notice && <p className="qual-feedback" role="status"><Check size={18} />{c.notice}</p>}</div>
 {panel && <Detail title={panel === "action" ? actions[action].label : panel === "execute" ? "确认这一步的实际效力" : panel === "journey" ? "从原依据到当前有限资格" : panel === "step" ? route[step].title : panel === "source" ? "设备复验记录、验收依据与批准范围" : panel === "unknown" ? "只查询原恢复回执" : panel === "independence" ? "真实自然人与完整映射" : panel === "gates" ? "当前全部必要门" : panel === "changed" ? "原来源变化的读取教学" : "准确覆盖与未覆盖"} close={close}>
 {panel === "source" && <><dl className="qual-source"><dt>真实设备 / 资源</dt><dd>{c.equipmentId} v{c.equipmentVersion} → {c.resourceId} v{c.resourceVersion}，强关联而非同ID。</dd><dt>原依据</dt><dd>{JSON.stringify(c.basis)}，外层依据与验收、恢复内部依据相同。</dd><dt>人员与独立性</dt><dd>维修作业人员、实际班组及提交人原自然人已完整查询；验收人员为独立自然人，同人另账号仍为同一员工，不独立。外部人缺真实身份不以编号不同证明。</dd><dt>原profile与批准</dt><dd>已发布AQ-2026-004、GN-2026-003、产品试产真实检验；恢复准确绑定原内容、范围与时窗及当前生命周期完整，非本页自填通过。</dd><dt>普通与分类原件</dt><dd>普通文件修订、文件编号、观察到的版本、摘要与字节数五项；范围为真实受准结构与完整字节。引用形状不等语义通过。</dd><dt>当前完整门</dt><dd>{!c.sourceComplete ? "必要原件/自然人来源缺失" : c.sourceChanged ? "新依赖变化，旧来源失效" : c.hold ? "本范围真实未清的保留项" : "本任务当前完整故障/材料/质量/人员/批准源已齐"}；实际占用仍未知，资格不代开工许可。</dd><dt>资格与旧恢复</dt><dd>{c.qualification ? `${c.qualification.controlId} / v${c.qualification.version} / ${c.qualification.state}` : "尚无真实资格记录，只可按准确未初始化ialized分支有据限制"}</dd></dl><button className="button" onClick={() => {
    dispatch({ type: "read" });
    close();
  }}>本轮已查看来源，返回办理</button></>}
 {panel === "journey" && route.map((r, i) => <article className="qual-route-detail" key={r.title}><h3>{i + 1}. {r.title}</h3><p>责任：{r.who}</p><p>前提：{r.before}</p><p>本步结果：{r.after}</p><p className="inline-note">{r.boundary}</p></article>)}
 {panel === "step" && <><p>责任：{route[step].who}</p><h3>办理前</h3><p>{route[step].before}</p><h3>实际效力</h3><p>{route[step].after}</p><p className="inline-note">{route[step].boundary}</p><button className="button secondary" onClick={() => setPanel("journey")}>返回全程路线</button></>}
 {panel === "action" && <><small>{actions[action].code}</small><h3>本动作原资料</h3><p>{descriptions[action]}</p><p>依据 {JSON.stringify(c.basis)}；当前资格版 {c.qualification?.version || "未录入（不预造）"}；本轮输入与原对象、依赖一起核。</p><p className="inline-note">验收可如实记为失败或不确定；恢复必须全门齐。同一动作码在另一页的限制不能另拆幂等空间。核对视图不构成真实准入。</p><button className="button" onClick={() => {
    dispatch({ type: "confirm", action });
    setPanel("execute");
  }}>核同版资料，继续看效力</button></>}
 {panel === "execute" && <><h3>{actions[action].label}</h3><div className="qual-confirm"><strong>本步独立结果</strong><p>{action === "accept" ? `${kindLabel[f.kind]} / ${verdicts[f.verdict]}，完整${f.tests.length}项原值映射；只有实际必要条件齐才产生工单验收事件。` : action === "restore" ? `所选 ${f.safetyId || "缺安全依据"} + ${f.functionId || "缺功能依据"}；${f.scope} / ${f.mode} / ${f.from}${f.mode === "finite" ? ` → ${f.until}` : ""}；停机结束观察 ${f.endPrimary ? "只选主停机" : "空数组"}。` : "本范围受限，保留历史原恢复与实际占用，不发停机命令。"}</p></div><p className="inline-note">不自动改变现实占用、解除保留、放行产品或重排；不发送机器指令或再次领料。本例仅记录本步结果。</p>{issue(c, action) && <p className="qual-block" role="status">{issue(c, action)}</p>}<div className="qual-actions"><button className="button secondary" onClick={() => setPanel("action")}>返回原资料</button><Hint text={issue(c, action) || "仅记录本步业务资料结果与原输入，后继效力分开。"}><button className="button" disabled={Boolean(issue(c, action))} onClick={() => {
    dispatch({ type: action });
    close();
  }}>只记录这一步</button></Hint></div></>}
 {panel === "independence" && <><p>同一员工的不同账号不独立；全部内部、外部实际维修自然人及完工提交人都需核。身份来源不完整时，不能据编号不同判通过。</p><p>本次 1—1000 项实际测试完整映射输入索引、行号、测试编号与验收测试编号，原数值、精确文本、是/否与未知互斥；否按原值保留。下载失败重读原映射，不再验收一次。</p></>}
 {panel === "gates" && <><p>同一依据下两类通过、真实独立性、资源强关联、受准范围与窗口、全部未决故障与保留项、材料/产品质量/人员/期间与准确绑定须完整核。原七项预检仅作预检，不授最终写入准入。</p><p>{c.hold ? "本任务阻断：" + c.hold : "本任务无同范围的现实保留项（完整合成源），仍不代表实际空闲。"}</p></>}
 {panel === "changed" && <><p>只按原读取核对依赖版本与批准生命变化，保原验收和恢复不变，撤本轮确认，不能沿旧pass继续。这不是新MES正式动作。</p><button className="button secondary" onClick={() => {
    dispatch({ type: "observe_changed" });
    close();
  }}>读到新变化，回当前任务</button></>}
 {panel === "unknown" && <><p>原key {c.unknown?.key} / 输入 {c.unknown?.input}</p><p>{c.unknown?.safetyId} + {c.unknown?.functionId} / {c.unknown?.scope} / {c.unknown?.validFrom} → {c.unknown?.validUntil}</p><button className="button" onClick={() => dispatch({ type: "query" })}>查询原回执</button>{c.queried && <p role="status">仍unknown，原key/输入不变；不新key重做或补成功。</p>}</>}
 {panel === "boundary" && <><p>本页精确3身份：recordAcceptance、restoreAccepted、本页restrictQualification。3动作均有有限正常/异常合成代表，未声明完整协议或六端验收。</p><p>完整外部身份验证、真实 1—1000 大规模映射原件、全部批准与范围编译、全部停机选择与并发来源条件、真实设备与网络未实现。验收与恢复不添加未来工单事件或新API。</p></>}
 </Detail>}
 </div></>;
}
