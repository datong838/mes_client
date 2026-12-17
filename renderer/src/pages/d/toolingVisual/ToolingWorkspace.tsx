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
import { caseDefinitions, roles, route, initialToolingState, toolingReducer, currentCase, basis, taskStatus, issue } from "./toolingModel";
import "./tooling.css";
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import MoldLedgerReview from './MoldLedgerReview';
// N20 · MOLD-01 模具定义与技术验收：四节点定位条（模具定义 → 试模验收 → 适配 → 保管）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const MOLD_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '模具定义', hint: '本页：模具台账 6,212 副、身份 6,212 副（状态映射缺失）', state: 'current' },
  { no: 2, label: '试模验收', hint: '技术验收、保证版本与寿命事件；新库失败验收 0', state: 'todo' },
  { no: 3, label: '适配', hint: '适配与复用许可；新库适配 0', state: 'todo' },
  { no: 4, label: '保管', hint: '领用保管控制与保养；新库保管控制 0', state: 'todo' },
];
export const MOLD_STEPPER_GOAL = '模具定义 → 试模验收 → 适配 → 保管';
export const MOLD_STEPPER_HINT = '本页真口径：模具主数据 10,924 副、模具身份 6,212 副、老库使用记录 6,805 条是真的；技术验收/适配/保证版本/寿命事件/保管控制全 0，本页只做只读核对。';
import {useToolingLifecycleSummary,describeToolingLifecycle} from '../shared/useTodaySummaries';
function TwRealSummary(){const real=useToolingLifecycleSummary();return <section className="ui-hint" role="status"><strong>{describeToolingLifecycle(real)}</strong><br/><span>本页台账与寿命记录为本地对照。</span></section>;}
let closeToolingTip = null;
function Hint({ text, children, className = "" }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef(null);
  const show = () => {
    closeToolingTip?.();
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    closeToolingTip = close;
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
      if (closeToolingTip === close) closeToolingTip = null;
    };
  }, [open]);
  return <span ref={ref} className={`tooling-hint ${className}`} tabIndex={children.props.disabled ? 0 : void 0} aria-describedby={open ? id : void 0} onMouseEnter={show} onFocus={show} onMouseLeave={() => {
    if (!ref.current?.contains(document.activeElement)) setOpen(false);
  }} onBlur={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }}>{React.cloneElement(children, { "aria-describedby": open ? id : void 0 })}{open && <span id={id} role="tooltip" className="tooling-tooltip">{text}</span>}</span>;
}
function Detail({ title, close, children }) {
  const ref = useRef(null), id = useId();
  useLayoutEffect(() => {
    const previous = document.activeElement, overflow = document.body.style.overflow;
    const background = ref.current?.closest(".tooling-workspace")?.querySelector(".tooling-main");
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
  return <div className="tooling-detail-layer"><div className="tooling-scrim" aria-hidden="true" onClick={close} /><section className="tooling-detail" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}><header><div><small>模具身份与资格 · 业务资料</small><h2 id={id}>{title}</h2></div><Hint text="保留当前任务与记录，关闭详情返回原位置。"><button type="button" className="tooling-close" aria-label="关闭模具详情" onClick={close}><X size={22} /></button></Hint></header><div className="tooling-detail-body">{children}</div></section></div>;
}
const decisionLabels = { accepted: '技术验收通过（accepted）', rejected: '不予准用（rejected）', restricted: '有据受限（restricted）' };
const effectLabels = { granted_initial: '首次技术资格已授予（granted_initial）', granted_reactivation: '再资格已授予（granted_reactivation）', awaiting_maintenance_restore: '复验已通过，等待独立恢复资格（awaiting_maintenance_restore）', restricted: '资格受限（restricted）', not_granted: '未授予技术资格（not_granted）' };
const stateLabels = { pending_qualification: '待资格确认（pending_qualification）', ready: '技术准用，位置与新用途另核（ready）', in_use: '使用中（in_use）', repair: '维修状态，尚待独立恢复（repair）', retired: '已退役（retired）' };
const publicationLabels = { created_pending_qualification: '新定义已发布，等待资格确认（created_pending_qualification）', definition_only: '仅正式定义，未授技术资格（definition_only）' };
const displayDecision = value => decisionLabels[value] || value;
const displayEffect = value => effectLabels[value] || value;
const displayState = value => stateLabels[value] || value;
const displayPublication = value => publicationLabels[value] || value;
function Fact({ label, children }) {
  return <div className="tooling-fact"><small>{label}</small><strong>{children}</strong></div>;
}
const tabs = [["identity", "身份与正式定义"], ["acceptance", "试模、验收与适配"], ["handoff", "位置与后继交接"], ["history", "版本与原历史"]];
const titles = { source: "原身份、资格依据与当前缺项", journey: "办这件事的完整路线", step: "步骤责任与完成证据", publishReview: "本定义修订的发布资料", acceptReview: "同对象、同basis与Scope的验收资料", publish: "定义发布只到待资格", accept: "确认本次技术结论", unknown: "只核原验收尝试", legs: "保管交接的两条实际腿", coverage: "MOLD-01准确范围与端边界" };
export default function ToolingWorkspace() {
  const [state, dispatch] = useWorkspaceReducer("mold.tooling.workspace.v1", toolingReducer, initialToolingState);
  const [tab, setTab] = useWorkspaceState("mold.tooling.tab.v1", "identity");
  const [panel, setPanel] = useState(null), [step, setStep] = useState(0);
  const [moldDetail,setMoldDetail]=useState('qualification');
  const close = useCallback(() => setPanel(null), []);
  useLayoutEffect(() => {
    dispatch({ type: "begin_review_session" });
  }, [dispatch]);
  const c = currentCase(state), task = caseDefinitions.find((x) => x.id === c.id), edit = (patch) => dispatch({ type: "edit", patch }), editAccept = (patch) => dispatch({ type: "editAccept", patch });
  const commit = (type) => {
    dispatch({ type });
    close();
  };
  const showStep = (i) => {
    setStep(i);
    setPanel("step");
  };
  const locked = Boolean(c.publication), acceptLocked = Boolean(c.acceptance || c.unknown);
  const open = (name, label, text) => <Hint text={text}><button type="button" className="link" onClick={() => setPanel(name)}>{label}<ArrowRight size={15} /></button></Hint>;
  const button = (type, label, primary = false) => <Hint text={issue(c, type) || `只本次${label}，不自动派工、接收或付款。`}><button type="button" className={`button ${primary ? "primary" : ""}`} disabled={Boolean(issue(c, type))} onClick={() => commit(type)}>{label}</button></Hint>;
  return <><NodeStepper steps={MOLD_NODE_STEPS} goal={MOLD_STEPPER_GOAL} currentHint={MOLD_STEPPER_HINT} /><MoldLedgerReview /><div className="tooling-workspace"><div className="tooling-main">
 <header className="tooling-heading"><div><small>模具工作区 / MOLD-01</small><h1>模具身份、试模验收与适配</h1></div><DesignTool title="模具业务资料边界"><span className="tooling-demo">业务工作区 · 业务资料</span></DesignTool></header><TwRealSummary/>
  <p className="ui-hint">它是谁、技术上能否用、实际在哪，以及能否投入现场，各有自己的依据。</p>
 <section className="tooling-review" aria-label="模具任务明细"><div className="tooling-review-head"><div><small>本次案例</small><h2>模具任务明细</h2><p>选择任务查看模具资料与当前状态。</p></div></div><div className="tooling-review-scroll"><table><thead><tr><th>编号</th><th>任务</th><th>状态</th><th>操作</th></tr></thead><tbody>{caseDefinitions.map(item=><tr key={item.id} className={item.id===c.id?"tooling-review-current":""}><td>{item.code}</td><td>{item.title}</td><td>{taskStatus(state.cases[item.id])}</td><td><button type="button" aria-pressed={item.id===c.id} onClick={()=>{dispatch({type:'select',id:item.id});setTab(item.id==='new'?'identity':'acceptance');requestAnimationFrame(()=>document.querySelector('.tooling-object')?.scrollIntoView({behavior:'smooth',block:'start'}));}}>{item.id===c.id?"当前任务":"查看任务"}</button></td></tr>)}</tbody></table></div><p>各任务使用独立资料；查看不会办理验收或更改资格。</p></section>
 <div className="tooling-toolbar"><DesignTool title="模具职责验证"><label>核对责任视图<select value={c.role} onChange={(e) => dispatch({ type: "role", id: e.target.value })}>{roles.map((x) => <option value={x.id} key={x.id}>{x.name}</option>)}</select></label></DesignTool><span><Info size={16} />定义发布、技术验收与本人接收分别核对职责及权限。</span></div>
 <section className="ui-panel"><p className="ui-state">办理全程与岗位职责：先看完整路线与每步责任，再逐环节办理；定义发布、技术验收与现场接收分别核对。</p><section className="surface tooling-route"><Hint text="先看身份/定义、真实资格basis、保管两腿及现场重新核准的完整路线，不把发布当可用。"><button type="button" className="tooling-route-heading" onClick={() => setPanel("journey")}><ListChecks size={22} /><span><strong>这件事怎么办</strong><small>办理前看全程与下一责任</small></span></button></Hint><div className="tooling-route-steps">{route.map((x, i) => <Hint key={x.title} text={`${x.before} 责任：${x.who}。`}><button type="button" className="tooling-route-step" onClick={() => showStep(i)}><span>{i + 1}</span><strong>{x.title}</strong></button></Hint>)}</div></section></section>
 <div className="tooling-layout"><aside className="surface tooling-queue"><header><h2>模具任务</h2><small>本次案例</small><DesignTool title="模具独立任务覆盖"><small>4 个独立任务</small></DesignTool></header><p className="tooling-queue-help">当前：{task.title}。左右滚动可切换任务。</p><div className="tooling-task-list" role="group" aria-label="模具任务选择" tabIndex={0}>{caseDefinitions.map((x) => <Hint className="tooling-queue-hint" key={x.id} text={`${x.note} 打开此任务，保留其它任务当前记录。`}><button type="button" className={`tooling-task ${x.id === c.id ? "tooling-selected" : ""}`} aria-pressed={x.id === c.id} onClick={() => {
    dispatch({ type: "select", id: x.id });
    setTab(x.id === "new" ? "identity" : "acceptance");
  }}><small>{x.code}</small><strong>{x.title}</strong><span>{taskStatus(state.cases[x.id])}</span></button></Hint>)}</div></aside>
 <div className="tooling-center"><section className="surface tooling-object"><header><Hint text="查看同一资产/定义/版本、真实资格basis、原检验试模、保证和当前未确认状态。"><button type="button" className="tooling-object-link" onClick={() => setPanel("source")}><Wrench size={23} /><span>{c.publication?.id || c.form.code}<small>{c.publication?.definition || "编制中 · 未正式"} / 一厂</small></span><ArrowRight size={18} /></button></Hint><span className="tooling-tag">{taskStatus(c)}</span></header><p>{task.note}</p><div className="tooling-axis-grid"><Fact label="技术资格 / 资产状态">{c.unknown ? "原最后可证待资格确认（pending_qualification）/ 本次效力待核" : c.publication ? displayState(c.assetState) : "尚无正式资产资格"}<small>{c.acceptance ? displayEffect(c.acceptance.effect) : "未有本次验收资格效力"}</small></Fact><Fact label="真实保管 / 位置">{c.id === "maintenance" ? "原接收：厂内模具库" : "未知 / 接收证据另核"}<small>实际占用/保留：待核，不当空闲（idle）</small></Fact><Fact label="寿命">期初 / 完整累计待核<small>使用次数与重量（kg）分开，缺源不补0</small></Fact><Fact label="维修事实">{c.id === "maintenance" ? "原维修已完工，恢复另核" : "本例未提供当前维修事实"}<small>验收不重开或自动完成维修</small></Fact><Fact label="费用 / 支付">费用原档无读取权<small>本步不产生付款（financialPaymentEffect=false）</small></Fact></div><div className="tooling-detail-switch" role="group" aria-label="查看模具详情">{[['qualification','技术资格'],['location','保管位置']].map(([key,label])=><button type="button" key={key} aria-pressed={moldDetail===key} onClick={()=>setMoldDetail(key)}>{label}</button>)}</div><section className="tooling-focus-detail" aria-label="当前模具详情"><small>{c.publication?.id||c.form.code}</small><h3>{moldDetail==='qualification'?'技术资格':'保管位置'}</h3>{moldDetail==='qualification'?<><p>{c.unknown?'原资格待确认，本次结果待核':c.publication?displayState(c.assetState):'尚无正式资产资格'}</p><small>{c.acceptance?displayEffect(c.acceptance.effect):'未有本次验收资格效力'}</small></>:<><p>{c.id==='maintenance'?'原接收：厂内模具库':'未知 / 接收证据另核'}</p><small>实际占用待核，不以位置推断空闲。</small></>}</section><details className="tooling-focus-detail"><summary>查看模具资料与试模摘要</summary><dl><dt>模具码</dt><dd>{c.publication?.id||c.form.code||'未填写'}</dd><dt>腔数</dt><dd>{c.form.cavityCount||'待核'}</dd><dt>关联物料</dt><dd>{c.form.item==='bound'?'受准物料 6063 挤压模芯':c.form.item==='none'?'未关联物料':'待核'}</dd><dt>试模资料</dt><dd>{!c.publication?'定义尚未发布，试模资料待核':c.id==='missing'?'试模资料缺失，待补充':'试模记录 TRIAL-2026-08；适配范围 SPEC-v5 / PRESS-03'}</dd><dt>本次技术资格</dt><dd>{c.unknown?'结果待核':c.acceptance?displayEffect(c.acceptance.effect):'尚无本次验收资格效力'}</dd></dl><small>查看资料不登记验收，位置与实际占用仍需另核。</small></details></section>
 <div className="tooling-tabs" role="tablist" aria-label="模具首工作区工作面">{tabs.map(([id, label]) => <button type="button" role="tab" id={`tooling-tab-${id}`} aria-controls={`tooling-panel-${id}`} aria-selected={tab === id} key={id} onClick={() => setTab(id)}>{label}</button>)}</div>
 <section className="surface tooling-work-panel" role="tabpanel" id={`tooling-panel-${tab}`} aria-labelledby={`tooling-tab-${tab}`}>
 {tab === "identity" && <><header className="tooling-section-heading"><div><h2>模具资料</h2><p>查看并填写模具定义，技术资格另行核对。</p></div><span className="tooling-small-state">{c.publication ? "正式定义已在" : c.draft ? `草稿v${c.draft.version}` : "未保存编制"}</span></header><div className="tooling-form"><label className="tooling-field">模具码<input value={c.form.code} maxLength={64} disabled={locked} onChange={(e) => edit({ code: e.target.value })} /></label><label className="tooling-field">真实腔数<input value={c.form.cavityCount} inputMode="numeric" disabled={locked} placeholder="未知不填默认1" onChange={(e) => edit({ cavityCount: e.target.value })} /></label><label className="tooling-field">关联物料<select value={c.form.item} disabled={locked} onChange={(e) => edit({ item: e.target.value })}><option value="bound">受准物料 6063 挤压模芯</option><option value="none">NULL · 未关联物料</option></select></label><label className="tooling-field">权属伙伴引用<select value={c.form.owner} disabled={locked} onChange={(e) => edit({ owner: e.target.value })}><option value="none">NULL · 未指定伙伴</option><option value="bound">华源制造（既有原件）</option></select></label><label className="tooling-field">定义收货日期<input type="date" value={c.form.receivedOn} disabled={locked} onChange={(e) => edit({ receivedOn: e.target.value })} /></label><p className="tooling-form-note">日期未确认时可留空；实际接收请在保管交接中核对。</p><label className="tooling-field tooling-wide">登记原因<textarea rows={3} value={c.form.reason} disabled={locked} onChange={(e) => edit({ reason: e.target.value })} /></label></div><details className="tooling-focus-detail"><summary>预览本次模具资料</summary><dl aria-live="polite"><dt>模具码</dt><dd>{c.form.code||'待填写'}</dd><dt>腔数</dt><dd>{c.form.cavityCount||'待填写'}</dd><dt>关联物料</dt><dd>{c.form.item==='bound'?'受准物料 6063 挤压模芯':'未关联物料'}</dd><dt>权属伙伴</dt><dd>{c.form.owner==='bound'?'已选权属伙伴':'未指定'}</dd><dt>定义收货日期</dt><dd>{c.form.receivedOn||'未填写'}</dd><dt>登记原因</dt><dd>{c.form.reason||'待填写'}</dd></dl><p>当前为填写内容，查看不保存定义或授予模具资格。</p></details><div className="tooling-draft-actions">{button("create", "登记定义草稿")}{button("revise", "保存草稿修订")}<span>{c.draft?.revision || "target=NULL 的新定义代表分支；既有定义只读"}</span></div>{c.publication && <div className="tooling-recorded"><Check size={18} /><div><strong>{c.publication.definition}</strong><small>{displayPublication(c.publication.effect)} / 技术资格未授予（technicalQualificationGranted=false）</small></div></div>}</>}
 {tab === "acceptance" && <><header className="tooling-section-heading"><div><h2>先核真实依据，再记技术结论</h2><p>首次资格、维修复验、再评估后再资格和技术观察是不同basis，不靠切选绕过。</p></div>{open("source", "看完整资格依据", "核原定义、原检验、试模/保证、适配Scope与普通质量门，不只看accepted字样。")}</header><div className="tooling-scope-strip"><Fact label="本模具的固定验收依据">{basis(c)}</Fact><Fact label="定义 / 当前版本">{c.publication?.definition || "尚未发布"} / {c.publication ? `对象v${c.objectVersion}` : "尚未物化，不预填正式版本"}</Fact><Fact label="同原维修事件">{c.id === "maintenance" ? "MAINT-2026-08 / EVENT-COMPLETE-09" : "不适用，不虚编维修记录"}</Fact></div><div className="tooling-table-scroll"><table className="tooling-table"><thead><tr><th>原资料</th><th>当前真实说明</th><th>承担职责</th></tr></thead><tbody><tr><td>检验 / 版本</td><td>JY-2026-{c.id} / v3</td><td>固定结果及真实受准关联，不假设inspection表有mold_id</td></tr><tr><td>试模</td><td>{c.id === "missing" ? "尚缺；trialReportIds=[]" : "TRIAL-2026-08（预置合成）"}</td><td>accepted必须有真实试模报告</td></tr><tr><td>保证修订</td><td>{c.id === "missing" ? "NULL · 未取得" : "GUARANTEE-2026-v4"}</td><td>accepted不可把NULL补为默认保证</td></tr><tr><td>请求适配Scope</td><td>SPEC-v5 / PRESS-03</td><td>独立typed原件和当前普通质量义务；不授任意规格/机台</td></tr></tbody></table></div><div className="tooling-form"><label className="tooling-field">本次技术结论<select value={c.acceptForm.decision} disabled={acceptLocked} onChange={(e) => editAccept({ decision: e.target.value })}><option value="accepted">技术验收通过（accepted）</option><option value="rejected">不予准用（rejected）</option><option value="restricted">有据受限（restricted）</option></select></label><label className="tooling-field">请求适配范围<select value={c.acceptForm.scope} disabled={acceptLocked} onChange={(e) => editAccept({ scope: e.target.value })}><option value="supported">已核 SPEC-v5 / PRESS-03</option><option value="unsupported">另规格/机台 · 缺适配依据</option></select></label><label className="tooling-field tooling-wide">本次真实结论原因<textarea rows={3} value={c.acceptForm.reason} disabled={acceptLocked} onChange={(e) => editAccept({ reason: e.target.value })} /></label></div><details className="tooling-accept-preview"><summary>预览本次技术结论填写</summary><dl><div><dt>模具</dt><dd>{c.publication?.id||c.form.code||'尚未填写'}</dd></div><div><dt>验收依据</dt><dd>{c.id==='maintenance'?'维修后复验':'首次定义资格核对'}</dd></div><div><dt>拟技术结论</dt><dd>{{accepted:'技术验收通过',rejected:'不予准用',restricted:'有据受限'}[c.acceptForm.decision]||'待选择'}</dd></div><div><dt>请求适配范围</dt><dd>{c.acceptForm.scope==='supported'?'SPEC-v5 / PRESS-03':'另规格或机台，依据待核'}</dd></div><div><dt>结论原因</dt><dd>{c.acceptForm.reason?.trim()||'未填写'}</dd></div><div><dt>当前资格</dt><dd>{c.unknown?'结果待核':c.acceptance?displayEffect(c.acceptance.effect):'尚无本次验收资格效力'}</dd></div></dl><p>当前填写供核对，预览不登记验收或恢复模具资格。</p></details>{c.id === "maintenance" && <div className="inline-note"><Info size={20} />同maintenance/current event的复验即使accepted，结果只能awaiting_maintenance_restore；MOLD-03 restoreQualified与内部到位、无未决交接/占用/hold等门仍独立。</div>}{c.unknown && <div className="inline-note tooling-warn"><Warning size={20} /><span>原验收结果未知，原输入与basis只读。</span>{open("unknown", "核原回执", "不改key重发验收；查未到不等原尝试未发生。")}</div>}{c.acceptance && <div className="tooling-result"><strong>{c.acceptance.id}</strong><dl className="facts"><dt>技术结论</dt><dd>{displayDecision(c.acceptance.decision)}</dd><dt>资格效力</dt><dd>{displayEffect(c.acceptance.effect)}</dd><dt>资产技术状态</dt><dd>{displayState(c.acceptance.state)}</dd><dt>独立影响</dt><dd>保管位置不变（custodyChanged=false）；不产生付款（financialPaymentEffect=false）</dd></dl><p>技术准用（ready）仍要另核当前位置、当前用途与现场资源；本页未开机、未运输、未记寿命或支付。</p></div>}</>}
 {tab === "handoff" && <><header className="tooling-section-heading"><div><h2>技术验收与保管两腿分开</h2><p>这是后继MOLD-02/MOLD-03责任说明，本4身份包没有借还写按钮。</p></div>{open("legs", "展开两条实际腿", "prepare只是计划；实际发出与实际接收独立，归还也重走两腿。")}</header><div className="tooling-custody-flow">{[["prepare", "筹备交接", "只产生prepared任务，没有实物事件"], ["dispatch", "实际发出", "真实dispatch / 转移在途；不是目标已收"], ["receive", "本人实际接收", "同transfer+原dispatch的receive；仅interactive_desktop"]].map(([id, name, note], i) => <Hint key={id} text={`${name}：${note}。这里只说明后继职责，不执行。`}><button type="button" className="tooling-custody-node" onClick={() => setPanel("legs")}><span>{i + 1}</span><div><strong>{name}</strong><small>{note}</small></div><ArrowRight size={17} /></button></Hint>)}</div><div className="tooling-reference"><strong>{c.id === "maintenance" ? "本合成原返厂已有发出与接收两事件" : "当前未有本例接收证据，不凭定义日期补收货"}</strong><p>{c.id === "maintenance" ? "TRF-2026-08 / DISPATCH-09 / RECEIVE-10，保原同一transfer关联；这些是已有业务资料，不是本页新提交。" : "方向、保管方、位置/control/head须到准确保管任务核；没有head不补version1。"}</p><p>使用记账在MOLD-03，不授开机许可。归还沿真实loan_return/return_from_repair等准确方向重新prepare→dispatch→receive，不以“归还完成”自动补两腿。</p></div></>}
 {tab === "history" && <><header className="tooling-section-heading"><div><h2>原版本、结果与未知分开保留</h2><p>当前记录是合成设计事实，不是完整canonical响应或运行授权。</p></div></header><dl className="facts tooling-history-facts"><dt>原定义</dt><dd>{c.id === "new" ? c.draft?.revision || "尚无已保存草稿" : "DEFINITION-2026-v3 · 原资产身份不变"}</dd><dt>正式发布</dt><dd>{c.publication?.definition || "未发布"} / {c.publication ? displayPublication(c.publication.effect) : "无正式效力"}</dd><dt>本次验收</dt><dd>{c.acceptance ? `${c.acceptance.id} / ${displayEffect(c.acceptance.effect)}` : c.unknown ? "原结果未知，不能补成功" : "尚未记录"}</dd><dt>原寿命 / 费用</dt><dd>未重置；NULL期初不补0，无读取权费用不显示为0或未收费。</dd></dl>{c.history.length ? <ol className="tooling-history-list">{c.history.map((h, i) => <li key={i}><strong>{h.kind}</strong><small>{h.version ? `草稿v${h.version}` : `${displayDecision(h.decision)} / ${displayEffect(h.effect)}`}</small></li>)}</ol> : <p className="tooling-no-events">暂无本包新增事件，既有原定义/原key仍保留。</p>}</>}
 </section>{(c.error || c.notice) && <div className={`tooling-feedback ${c.error ? "tooling-feedback-error" : ""}`} role={c.error ? "alert" : "status"}>{c.error ? <Warning size={18} /> : <Check size={18} />}<span>{c.error || c.notice}</span></div>}
 </div><aside className="surface tooling-context"><header><ShieldCheck size={23} /><h2>{tab === "identity" ? "定义发布与资格分开" : tab === "acceptance" ? "本次验收的责任" : tab === "handoff" ? "后继交接的责任" : "原记录与结果"}</h2></header><p>{tab === "identity" ? "先形成真实定义，不把发布日期、收货日期或默认腔数当技术准入。" : tab === "acceptance" ? "只处理当前依据下的技术决定；保管、占用、恢复和财务有各自责任。" : tab === "handoff" ? "保管岗位分别核对发出与本人接收；使用、维修和恢复另由相应岗位办理。" : "查看原定义与验收记录，未确认的原结果仍须沿原回执核对。"}</p><div className="tooling-context-facts"><Fact label="本任务办理职责">{roles.find((x) => x.id === c.role).name}</Fact><Fact label="当前资格 / 位置">{c.unknown ? "原资格状态待原回执核对" : c.publication ? displayState(c.assetState) : "尚无正式资产资格"} / {c.id === "maintenance" ? "厂内原接收有据" : "位置待核"}</Fact><Fact label="本轮来源">{c.sourceRead ? "已查看，不等批准" : "尚未查看"}</Fact></div><Hint className="tooling-full-hint" text="核原身份、版本、受准关联、资格日期、试模保证与当前缺源，不能补造。"><button type="button" className="button tooling-full" onClick={() => setPanel("source")}>查看办理前依据</button></Hint>{tab === "identity" ? <><Hint className="tooling-full-hint" text="只核本草稿修订原摘要/依赖/校验及生效时点，不签发新批准。"><button type="button" className="button tooling-full" disabled={!c.draft || Boolean(c.publication)} onClick={() => setPanel("publishReview")}>核定义发布资料</button></Hint><Hint className="tooling-full-hint" text={issue(c, "publish") || "单独发布正式定义，仅到pending_qualification，不自动验收。"}><button type="button" className="button primary tooling-full" disabled={Boolean(issue(c, "publish"))} onClick={() => setPanel("publish")}>发布定义，进入待资格</button></Hint><p className="tooling-block-reason">{issue(c, "publish")}</p></> : tab === "acceptance" ? <><Hint className="tooling-full-hint" text="核同对象/版本/basis/结论/Scope的原资料；编辑或重挂清本轮确认。"><button type="button" className="button tooling-full" disabled={!c.publication || Boolean(c.acceptance) || Boolean(c.unknown)} onClick={() => setPanel("acceptReview")}>核本次验收资料</button></Hint><Hint className="tooling-full-hint" text={issue(c, "accept") || "单独登记技术结论；与当前实际资格效力分别展示，不改位置/寿命/支付。"}><button type="button" className="button primary tooling-full" disabled={Boolean(issue(c, "accept"))} onClick={() => setPanel("accept")}>登记本次技术结论</button></Hint><p className="tooling-block-reason">{issue(c, "accept")}</p></> : <p>{tab === "handoff" ? "需要办理保管交接时，请进入借还、位置与实际交接工作区；此处仅说明责任。" : "需要登记技术结论时，请返回试模、验收与适配工作面。"}</p>}{c.unknown && open("unknown", "只查原验收回执", "原key/输入/basis保留，不换键重发。")}<details className="tooling-boundary"><summary>查看技术资格与其他状态的区别</summary><ul><li>已到位、已接收或空闲。</li><li>当前任意机台/规格可用。</li><li>维修已恢复、寿命重置。</li><li>费用已支付或现场已开机。</li></ul></details>{open("coverage", "准确范围与端边界", "首MOLD-01仅4身份，交接六动作与寿命维修另包，不默认扩端准入。")}</aside></div>
 <DesignTool title="模具会话与验证边界"><footer className="tooling-footer">会话内保草稿与事实；重挂清查阅确认。</footer></DesignTool>
 </div>{panel && <Detail title={panel === "step" ? `${step + 1}. ${route[step].title}` : titles[panel]} close={close}>
 {panel === "source" && <><p>定义、资格依据、保管与现场资源不是同一份“可用状态”。</p><dl className="facts"><dt>原模具 / 版本</dt><dd>{c.publication?.id || "target=NULL，新定义候选"} / {c.publication?.definition || "尚未发布"} / {c.publication ? `对象v${c.objectVersion}` : "尚未物化，不预填正式版本"}</dd><dt>本次资格依据</dt><dd>{basis(c)}；{c.id === "maintenance" ? "maintenance MAINT-2026-08 / 当前EVENT-COMPLETE-09，不能改kind为initial绕维修" : "首次定义原修订；本包不伪造reactivation评估或维修"}</dd><dt>原检验 / 试模</dt><dd>INSPECTION-2026-{c.id} / {c.id === "missing" ? "trialReportIds=[]（缺源）" : "TRIAL-2026-08"}；inspection与mold按受准关联原件，不假FK。</dd><dt>保证修订 / 适配范围</dt><dd>{c.id === "missing" ? "guaranteeRevisionId=NULL" : "GUARANTEE-2026-v4"} / SPEC-v5、PRESS-03；外形或名称相同不授其它范围。</dd><dt>人员资格日期</dt><dd>核对资格valid_from=2025-01-01、valid_to=NULL（真实无期限，非缺源）；保date粒度按工厂日历，不补终日午夜。当前任职/独立责任仍另核。</dd><dt>真实位置 / 占用</dt><dd>{c.id === "maintenance" ? "既有返厂receive原件有据，现场hold/占用仍待核" : "当前保管未知，不能用定义receivedOn或ready反推接收/idle"}</dd></dl><div className="inline-note"><Info size={19} />accepted需真实试模与非NULL保证；负/受限结论保缺项。寿命NULL不补0，费用无权不当unknown或免费。</div><button type="button" className="button primary wide" onClick={() => commit("read")}>已查看本轮依据，返回任务</button></>}
 {panel === "journey" && <>{route.map((x, i) => <Hint className="tooling-route-detail-hint" key={x.title} text={`${x.before} 完成证据：${x.done}`}><button type="button" className="tooling-route-detail" onClick={() => showStep(i)}><span>{i + 1}</span><div><strong>{x.title}</strong><small>{x.who} · {x.before}</small></div><ArrowRight size={18} /></button></Hint>)}<div className="inline-note">这是完整责任路线；MOLD01本次只实现4准确身份，保管/恢复/使用属于后继准确工作区。</div></>}
 {panel === "step" && <><h3>谁负责</h3><p>{route[step].who}</p><h3>先有什么、怎样办理</h3><p>{route[step].before}</p><h3>怎样才算完成</h3><p>{route[step].done}</p><div className="inline-note"><Info size={19} />{route[step].boundary}</div><button type="button" className="button primary wide" onClick={() => {
    setTab(step < 2 ? "identity" : step === 2 ? "acceptance" : "handoff");
    close();
  }}>返回对应工作面</button><button type="button" className="button wide" onClick={() => setPanel("journey")}><ArrowLeft size={16} />回完整路线</button></>}
 {["publishReview", "publish"].includes(panel) && <><dl className="facts"><dt>准确动作</dt><dd>master.mold.publishDraft</dd><dt>原草稿 / 摘要</dt><dd>{c.draft?.revision || "尚未登记"}；完整contentDigest按真实正文/证据规范计算，本DEMO码不冒真实摘要。</dd><dt>原输入</dt><dd>businessDate=2026-10-26、reason；payload draft/contentDigest/dependencySnapshotId/effectiveAt/validationReportId。依赖DEPENDENCY-2026-08、报告VALIDATION-2026-08，生效2026-10-26T13:00:00+08:00（均预置合成）。</dd><dt>实际结果</dt><dd>publishedRevisionId/objectVersion/转换；publicationEffect=created_pending_qualification、technicalQualificationGranted=false。</dd></dl>{panel === "publishReview" ? <button type="button" className="button primary wide" onClick={() => {
    dispatch({ type: "confirm", phase: "publish" });
    close();
  }}>已看本修订既有资料，返回</button> : <>{button("publish", "发布待资格定义", true)}<p className="tooling-block-reason">{issue(c, "publish")}</p></>}</>}
 {["acceptReview", "accept"].includes(panel) && <><dl className="facts"><dt>模具档案与验收依据</dt><dd>{c.publication?.id} / {c.publication ? `对象v${c.objectVersion}` : "尚未物化，不预填正式版本"} / {basis(c)}；{c.id === "maintenance" ? "同maintenance与expectedCurrentEventId" : "同原definitionDraftRevisionId"}</dd><dt>技术结论 / 范围</dt><dd>{displayDecision(c.acceptForm.decision)} / {c.acceptForm.scope === "supported" ? "SPEC-v5 / PRESS-03" : "超出已核适配范围"}</dd><dt>原资料</dt><dd>inspection v3、{c.id === "missing" ? "trial=[] / guarantee=NULL（负事实保留）" : "试模TRIAL-2026-08、保证GUARANTEE-v4"}；证据修订EVID-2026-v4、请求兼容Scope typed文档SCOPE-2026-v2、当前普通质量门与准确批准由服务完整核。</dd><dt>本步不改变</dt><dd>custodyChanged=false、financialPaymentEffect=false；不发起新维修/移动/使用/派工，也不清现实占用。</dd></dl>{c.id === "maintenance" && <div className="inline-note">accepted复验只能awaiting_maintenance_restore；资产不会自动ready，restoreQualified另办。</div>}{panel === "acceptReview" ? <button type="button" className="button primary wide" onClick={() => {
    dispatch({ type: "confirm", phase: "accept" });
    close();
  }}>已看同版本、basis和Scope资料，返回</button> : <>{button("accept", "登记技术结论", true)}<p className="tooling-block-reason">{issue(c, "accept")}</p></>}</>}
 {panel === "unknown" && <><div className="inline-note tooling-warn"><Warning size={19} />原结果未知只核原尝试，不更换key/输入/basis再次验收。</div><dl className="facts"><dt>原验收动作 / 请求键</dt><dd>{c.unknown?.action}<br />{c.unknown?.key}</dd><dt>原输入 / 版本</dt><dd>{c.unknown?.input} / mold v{c.unknown?.moldVersion} / {c.unknown?.basis}</dd><dt>当前资格效力</dt><dd>原验收提交效力待核，不补granted或0。</dd></dl><button type="button" className="button primary wide" onClick={() => dispatch({ type: "query" })}><MagnifyingGlass size={17} />查询同一原验收</button>{c.queried && <p role="status">仍未确认。原key保留，未再次执行验收或恢复。</p>}</>}
 {panel === "legs" && <><h3>每一腿都是真实责任</h3><ol><li>prepareCustodyTransfer只筹备prepared，不产生实物接收。</li><li>dispatchCustodyTransfer形成原transfer的实际发出及在途，不当目标已收。</li><li>receiveCustodyTransfer必须同transfer/originalDispatchEventId，由真实接收本人完成。</li></ol><p>receive当前logical仅interactive_desktop；不把Web/触摸/移动当该渠道别名，不以authorized_assistant或管理员身份替本人接收。</p><p>归还要有新的准确方向、原任务和真实发出/接收两腿。记录纠正不重演运输，unknown只原key。此处为交接说明，未实现MOLD-02任何写动作。</p></>}
 {panel === "coverage" && <><p>以memory10现行516/517及actualActions交集确认MOLD-01仅4身份：mold.accept及master.mold create/revise/publish三受权子任务。原B/R在mold489，主数据叶沿准确ref回mold488；所选协议在mold493new，不能用历史mold493猜新版。</p><p>本包代表链为新定义到首次资格、缺源负结论、维修复验与UNKNOWN。未实现reactivation、technical_observation、既有主数据definition_only修订、多Scope/全试模治理、MOLD02交接及MOLD03恢复/寿命/维护/费用。逐项覆盖与准确指针见交付文档。</p><p>本4动作enum中的interactive_desktop/authorized_assistant不自动授六端许可；createDraft另有approved_import_adapter也不是任意导入授权。无网络、真实批准、实物或MES后端。</p></>}
 {panel !== "step" && <button type="button" className="button wide" onClick={close}><ArrowLeft size={16} />保留原记录，返回任务</button>}
 </Detail>}</div></>;
}
