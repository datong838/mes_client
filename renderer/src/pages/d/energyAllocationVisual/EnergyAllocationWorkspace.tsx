// @ts-nocheck — 视觉稿移植（九十节）
import { createPortal } from "react-dom";
import {InPageStepBar} from '../../../components/visualShared/InPageStepBar';
import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, useId } from "react";
// phosphor-icons 内联替换（视觉稿移植）
const ArrowRight=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>;
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;
const X=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>;
const ListChecks=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 4h1.5M2 8h1.5M2 12h1.5M5.5 4H14M5.5 8H14M5.5 12H14"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;
const Check=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 5"/></svg>;
const Coins=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="5.5" cy="5.5" r="3.5"/><circle cx="10.5" cy="10.5" r="3.5"/><path d="M8 8l1.5 1.5"/></svg>;
const GitBranch=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="4" cy="4" r="1.5"/><circle cx="4" cy="12" r="1.5"/><circle cx="12" cy="8" r="1.5"/><path d="M4 5.5v5M5.5 4h3c2 0 3 1.5 3 2.5M8.5 8c1.5 0 2 0 2.5-.5"/></svg>;;
import { useWorkspaceReducer, useWorkspaceState } from '../customerDemand/WorkspaceSession';
import { useEnergyQualificationReality } from './useEnergyQualificationReality';
import { roles, actions, tasks, route, initialAllocationState, allocationReducer, current, boundaryPreview, allocationPreview, balances, lineNet, expectedDelta, queueStatus, issue } from "./allocationModel";
import { Queue, Notices } from '../maintenanceJourneyVisual/equipmentSurface';
import "./energyAllocation.css";
import { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
// N27 · ENE-02 能源分摊与估值：四节点定位条（表计读数 → 边界 → 分摊 → 估值交接）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const ENA_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '表计读数', hint: '上游表计与读数：表计 1 条、读数 0', state: 'current' },
  { no: 2, label: '边界', hint: '能源边界与边界版；新库边界 0 条', state: 'todo' },
  { no: 3, label: '分摊', hint: '分摊运行与分摊行；各 0 条', state: 'todo' },
  { no: 4, label: '估值交接', hint: '估值与费用；0 条', state: 'todo' },
];
export const ENA_STEPPER_GOAL = '表计读数 → 边界 → 分摊 → 估值交接';
export const ENA_STEPPER_HINT = '本页真口径：设备 102 台在册、能源计量台账未建立（表计 1 条 LEGACY 占位）、边界/分摊/费用全 0（allocationAvailable=false），本页只做只读核对。';
// P25 同法：子链路 4 节点（表计读数→边界→分摊→估值交接）全无 route、与页内办理区换名重复，整条不画。
export const ENA_BOUNDARY = '本页只核对能源用量、边界、分摊与估值规则，不产生边界、用量或费用记录；表计读数与来源用量请回到表计与读数查看。';
import {AiWorkspaceReview} from '../../../components/chainNav/AiReviewLink';

const allocTodoMeta = { normal:["60 kWh","余 50 · 1:2 权重","能源分摊 郑昊","待分摊","info"], quantity:["60 kWh","金额未确认 · 非 0","能源分摊 郑昊","待分摊","warn"], boundary:["父 100 / 子 40+50","三模式择一","能源分摊 郑昊","待核对","info"], charge:["200 CNY","费用根已确认","资金计划 周敏","待确认","info"], zero:["0 CNY","真实 0 费用","资金计划 周敏","待确认","info"], firstPrice:["60 kWh","首次补价","能源分摊 郑昊","待计价","warn"], reprice:["60 kWh","价差 -3 CNY","能源分摊 郑昊","待调价","warn"], overPhysical:["物理剩 80","候选要 90","能源分摊 郑昊","超可用量","danger"], overComponent:["分量剩 50","候选要 70","能源分摊 郑昊","超可用量","danger"], overBoundary:["边界已占 70","余 30","能源分摊 郑昊","超可用量","danger"], zeroBasis:["基数全 0","缺真实目标","能源分摊 郑昊","待补齐","danger"], lineage:["20 CNY","已直入成本","能源分摊 郑昊","谱系冲突","danger"], closed:["原量价保留","期间已关","能源分摊 郑昊","待重开","warn"], missing:["来源缺项","真实目标待核","能源分摊 郑昊","待补齐","danger"], unknown:["待查回执","原请求号待核","能源分摊 郑昊","结果待核","warn"] };
const allocTodoRows = tasks.map((t) => { const m = allocTodoMeta[t.id] || ["用量待核","金额待核","责任岗待核","待核","info"]; return { id: t.id, no: t.code, name: t.title, note: t.note, amount: m[0], amountNote: m[1], owner: m[2], status: m[3], tone: m[4] }; });
let closeAllocationTip = null;
function Hint({ text: text2, children, className = "" }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef(null), tipRef = useRef(null);
  const [position, setPosition] = useState({ left: 8, top: 8 });
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = ref.current?.getBoundingClientRect(), t = tipRef.current?.getBoundingClientRect();
      if (!r || !t) return;
      if (r.bottom < 0 || r.top > window.innerHeight) {
        setOpen(false);
        return;
      }
      const below = r.bottom + 10;
      setPosition({ left: Math.max(8, Math.min(r.left, window.innerWidth - t.width - 8)), top: Math.max(8, Math.min(below + t.height <= window.innerHeight - 8 ? below : r.top - t.height - 10, window.innerHeight - t.height - 8)) });
    };
    place();
    window.addEventListener("resize", place);
    document.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      document.removeEventListener("scroll", place, true);
    };
  }, [open]);
  const show = () => {
    closeAllocationTip?.();
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    closeAllocationTip = close;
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
      if (closeAllocationTip === close) closeAllocationTip = null;
    };
  }, [open]);
  return <span ref={ref} className={`ealloc-hint ${className}`} tabIndex={children.props.disabled ? 0 : void 0} aria-describedby={open ? id : void 0} onMouseEnter={show} onFocus={show} onMouseLeave={() => {
    if (!ref.current?.contains(document.activeElement)) setOpen(false);
  }} onBlur={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }}>{React.cloneElement(children, { "aria-describedby": open ? id : void 0 })}{open && createPortal(<span ref={tipRef} id={id} role="tooltip" className="ealloc-tooltip" style={position}>{text2}</span>, document.body)}</span>;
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
  return <div className="ealloc-detail-layer"><div className="ealloc-scrim" aria-hidden="true" onClick={close} /><section className="ealloc-detail" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}><header><div><small>能源分摊与经济归属 · 业务资料</small><h2 id={id}>{title}</h2></div><Hint text="保留当前任务与记录，关闭详情返回原位置。"><button type="button" className="ealloc-close" aria-label="关闭分摊详情" onClick={close}><X size={22} /></button></Hint></header><div className="ealloc-detail-body">{children}</div></section>
 <details className="ealloc-ai ai-block"><summary>AI 辅助核对 · 能源分摊</summary><AiWorkspaceReview ws="energyAlloc" group="equipment" role="设备管理员"/></details></div>;
}
function Fact({ label, children }) {
  return <div className="ealloc-fact"><small>{label}</small><strong>{children}</strong></div>;
}
const modes = { parent_direct: "只用父表", children_direct: "只用完整子表", disjoint_components: "子表＋互斥残差" };
const descriptions = { boundary: "同一期间的父子表区间、单位、拓扑与身份配置，含完整分量与排除子集合；三种模式互斥，稳定分量跨版不重置预算。", charge: "沿用原费用或原校验值，同一笔费用一个版本，含能源可归属金额、原币、主体、价税与覆盖原件；独立批准，不按估值另起费用根。", restrictCharge: "按当前有效费用与原原因，只限制未来经济承接，原费用、估值与已计成本历史保留。", valuation: "按原区间与用量版本、已确认费用与原币、真实价款、单位、规则及上次估值；只独立估值，不新增物理占用或成本。", allocate: "真实捕获前业务依据、摘要、报告与独立批准，含完整来源、目标、明细计划、未分摊与双尾差；四重数量预算与同费用谱系一并校验。", reverse: "只针对原分摊批次、明细来源与来源用量，量或金额非负且至少一维为正，累计不超原净剩；只金额反向不释放量，不是退款。", release: "只针对原来源用量封存的未分摊部分，据真实原因与原件及净剩，原明细来源编号未录入；不假造一行，也不减两次未分摊。", adjust: "按原明细来源与用量、新实际估值、前次调整、首次计价或重估及有符号价差；数量差量不接受输入，结果为 0，不自动付款退款。" };
export default function EnergyAllocationWorkspace() {
  // 2026-12-11 Q76：真库没有能源边界与分摊运行 → 本页只作口径对照，并先给真底数。
  const reality = useEnergyQualificationReality();
  const [state, dispatch] = useWorkspaceReducer("energy.allocation.workspace.v1", allocationReducer, initialAllocationState), [tab, setTab] = useWorkspaceState("energy.allocation.tab.v1", "allocation");
  // R21：页顶 4 段步骤条改为受控——第 1 段「表计读数」回上游表计与读数页取来源，第 2/3/4 段落到 边界 / 分摊 / 估值 工作面；页签反向决定高亮段。
  const ENA_STEP_TAB = [null, "boundary", "allocation", "economic"];
  const ENA_TAB_STEP = { boundary: 1, allocation: 2, economic: 3 };
  const [enaStep, setEnaStep] = useState(2);
  useEffect(() => { const k = ENA_TAB_STEP[tab]; if (k != null) setEnaStep(k); }, [tab]);
  const pickEnaStep = (i) => {
    if (i === 0) { window.location.hash = "#/page/energy-metering"; return; }
    setEnaStep(i);
    setTab(ENA_STEP_TAB[i]);
    requestAnimationFrame(() => document.querySelector(".ealloc-tabs")?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };
  const [panel, setPanel] = useState(null), [action, setAction] = useState("allocate"), [step, setStep] = useState(0), [previewTarget, setPreviewTarget] = useState(null);
  const close = useCallback(() => setPanel(null), []);
  useLayoutEffect(() => {
    dispatch({ type: "begin_review_session" });
  }, [dispatch]);
  const c = current(state), f = c.form, B = balances(c), P = allocationPreview(c), BP = boundaryPreview(c), task = tasks.find((t) => t.id === c.id), locked = Boolean(c.unknown), edit = (patch) => dispatch({ type: "edit", patch });
  const field = (label, key) => <label className="ealloc-field">{label}<input value={f[key]} disabled={locked} onChange={(e) => edit({ [key]: e.target.value })} /></label>;
  const pick = (label, key, options) => <label className="ealloc-field">{label}<select value={f[key]} disabled={locked} onChange={(e) => edit({ [key]: e.target.value })}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;
  const open = (name, label, hint) => <Hint text={hint}><button type="button" className="link" onClick={() => setPanel(name)}>{label}<ArrowRight size={16} /></button></Hint>;
  const act = (a) => <Hint text={descriptions[a]}><button type="button" className="button secondary" onClick={() => {
    setAction(a);
    setPanel("action");
  }}>{actions[a].label}</button></Hint>;
  const rolePicker = <label className="ealloc-role">当前办理岗位<select value={c.role} onChange={(e) => dispatch({ type: "role", id: e.target.value })}>{roles.map((r) => <option value={r.id} key={r.id}>{r.name}</option>)}</select></label>;
  const PlanArea = c.run || locked ? "details" : "div";
  if (c.role === "department") {
    const own = c.run ? lineNet(c, "A") : null;
    return <><p className="ealloc-boundary" data-testid="ealloc-boundary">{ENA_BOUNDARY}</p><div className="ealloc-workspace"><header className="ealloc-heading"><div><small>设备与资源 · 能源分摊与估值 · 受限展示</small><h1>本部门能源用量</h1></div></header><p className="ui-hint">只读本范围，不返回全源预算、其他目标、费用或金额；遮蔽不等同于 0 或未录入事实。</p>{rolePicker}<section className="surface ealloc-editor"><h2>本部门已分摊用量</h2><Fact label="本部门用量">{own ? `${own.netQuantity} kWh` : "尚无已提交份额"}</Fact><p className="ealloc-note">当前仅展示本部门用量，其他部门及金额未显示。</p><Hint text="该视图只展示本部门已提交量，不提供正式动作；切换办理角色不等真实授权。"><button className="button secondary" disabled>仅查看</button></Hint><p>本次案例</p></section></div></>;
  }
  return <><InPageStepBar steps={ENA_NODE_STEPS} label="本页办理环节" active={enaStep} onSelect={pickEnaStep}/><p className="ealloc-boundary" data-testid="ealloc-boundary">{ENA_BOUNDARY}</p><div className="ealloc-workspace"><div className="ealloc-main" inert={Boolean(panel)}><header className="ealloc-heading"><div><small>设备与资源 · 能源分摊与估值</small><h1>能源分摊与估值</h1></div><span className="ealloc-demo">业务工作区 · 业务资料</span></header>
  <p className="ui-hint">能源分摊异常与成本交接 · 原物理量、分量、份额、未分摊及净估值各自有账。</p>
  <p className="ealloc-reality" role="status">{reality.loading?'正在核对是否有能源边界与分摊运行记录…':reality.error?`能源分摊底数读取失败：${reality.error}，不显示替代情形。`:reality.allocationReason}</p><section className="pw-summary ealloc-summary" aria-label="当前分摊概况"><div><span>当前任务</span><strong>{task.code}</strong><small>{task.title}</small></div><div className="is-info"><span>来源用量 / 金额</span><strong>{c.run ? `${c.run.sourceQuantity} kWh` : "60 kWh"}</strong><small>{c.run ? (c.run.sourceAmount === null ? "原金额未确认 · 非 0" : `${c.run.sourceAmount} CNY`) : "分摊量与金额分开"}</small></div><div><span>责任岗</span><strong>{roles.find((r) => r.id === c.role)?.name || "责任待核"}</strong><small>分摊与资金责任分开</small></div><div className="is-warn"><span>当前状态</span><strong>{c.unknown ? "结果待核" : c.run ? "已登记" : "尚未登记"}</strong><small>本页不产生付款</small></div></section><Queue title="当前待办能源分摊" note="选择一条任务查看其用量、边界与费用依据。" rows={allocTodoRows} value={c.id} onChange={(id) => dispatch({ type: "select", id })} columns={["任务号", "分摊事项", "用量 / 金额", "责任岗", "状态"]} footer="用量、比例与成本分轴：比例是分摊依据，金额是已确认费用根，估值面额不另算一份成本。"  fold/><section className="ealloc-review" aria-label="当前能源分摊任务"><div className="ealloc-review-head"><div><small>本次案例</small><h2>当前能源分摊任务</h2><p>选择任务并查看用量和费用。</p></div><button type="button" className="button primary" onClick={()=>{const details=document.querySelector('.ealloc-work-details');if(details){details.open=true;requestAnimationFrame(()=>details.scrollIntoView({behavior:'smooth',block:'start'}));}}}>查看分摊任务</button></div><dl><div><dt>任务</dt><dd>{task.title}</dd></div><div><dt>可承接物理用量</dt><dd>{c.sourceComplete?`${boundaryPreview(c).quantity} kWh`:"资料待核"}</dd></div><div><dt>分摊状态</dt><dd>{c.unknown?'结果待核':c.run?'已登记':'尚未登记'}</dd></div><div><dt>登记用量</dt><dd>{c.run?`${c.run.sourceQuantity} kWh`:c.unknown?'待核对':'尚无记录'}</dd></div></dl>{P.valid&&<div className="ealloc-review-plan"><div className="ealloc-review-plan-head"><h3>分摊计划预览</h3><span>用于核对</span></div><div className="ealloc-review-plan-scroll"><table><thead><tr><th>部门</th><th>用量（千瓦时）</th><th>参考金额（元）</th></tr></thead><tbody>{P.lines.map(line=><tr key={line.key}><td>{line.key==='A'?`接收部门 A（按实际部门）`:line.key==='B'?`接收部门 B（按实际部门）`:`部门 ${line.key}`}</td><td>{line.quantity}</td><td>{line.amount===null?'待确认':line.amount}</td></tr>)}<tr><td>暂未分摊</td><td>{P.unallocated}</td><td>{P.unallocatedAmount===null?'待确认':P.unallocatedAmount}</td></tr></tbody></table></div><small>本表仅显示本次计划，不含其他已占用用量；随本页填写变化，当前记录状态见上方。</small></div>}</section><details className="ealloc-work-details"><summary>查看并编辑分摊明细</summary><div className="ealloc-toolbar">{rolePicker}<p><Info size={17} />切角色/读资料不授执行权，不触发仪器、付款、退款或第二次耗量。</p></div>
 <section className="ui-panel"><p className="ui-state">办理全程与岗位职责：先看完整路线与每步责任，再逐环节办理；原量、费用、估值与纠正分别核对。</p><section className="surface ealloc-route"><Hint text="办前先读互斥源→真实费用与估值→完整T/目标计划→一次正式承接→原份额纠正，知道每一步条件和后继。"><button className="ealloc-route-heading" onClick={() => setPanel("journey")}><ListChecks size={23} /><span><strong>办理前先看完整路线</strong><small>前提 · 责任 · 本步效力 · 后继边界</small></span></button></Hint><div className="ealloc-route-steps">{route.map((r, i) => <Hint key={r.title} text={`${r.before} ${r.boundary}`}><button onClick={() => {
    setStep(i);
    setPanel("step");
  }}><span>{i + 1}</span>{r.title}</button></Hint>)}</div></section></section>
 <div className="ealloc-layout"><aside className="surface ealloc-queue"><h2>分摊任务</h2><p>选择一项能源分摊任务查看明细。</p>{tasks.map((t) => <Hint key={t.id} text={t.note}><button className={c.id === t.id ? "ealloc-task selected" : "ealloc-task"} onClick={() => dispatch({ type: "select", id: t.id })}><small>{t.code}</small><strong>{t.title}</strong><span>{queueStatus(state.cases[t.id])}</span></button></Hint>)}</aside><div className="ealloc-content"><section className="surface ealloc-object"><div className="ealloc-title"><div><small>{task.code}</small><h2>{task.title}</h2></div>{open("source", "查看用量及费用资料", "原区间与用量、稳定边界与分量、全部用量、反向与未分摊、真实费用、估值、期间及批准；页面片段不等同完整来源。")}</div><div className="ealloc-facts"><Fact label="能源用量">YL-2026-INTERVAL-A<small>对照用量 100 千瓦时 · 记录 USAGE-100-R4</small></Fact><Fact label="分摊范围">{c.boundary?.mode || "尚未发布"}<small>{c.boundary?.revision || "尚未建立边界版"}</small></Fact><Fact label="分摊用量 / 金额">{c.run ? `${c.run.sourceQuantity} kWh` : locked ? "原回执待查" : "尚未登记"}<small>{c.run?.sourceAmount === null ? "原金额未确认，非 0 元" : c.run ? `${c.run.sourceAmount} CNY` : locked ? "按原请求号查询" : "暂无已登记结果"}</small></Fact><Fact label="能源费用与状态">{c.expense.id}<small>{c.charge?.state || "尚无费用确认"} / {c.charge?.amount === null ? "当前金额未录入（受限）" : c.charge ? `${c.charge.amount} CNY` : "待确认，非 0"}</small></Fact></div>{!c.sourceComplete && <p className="ealloc-block">来源缺页/无权不等0行，不能沿不完整预算正式办理。</p>}{!c.periodOpen && <p className="ealloc-block">原期间已关，正式分摊/反向/调价须真实有界重开；不能改period绕关。</p>}</section>
 {c.unknown && <section className="surface ealloc-unknown"><h2>原分摊回执未知</h2><p>{c.unknown.key} / {c.unknown.input}</p>{open("unknown", "只查原分摊键", "保原T/source/component/完整目标及输入，不新key/新run重做。")}</section>}
 <nav className="ealloc-tabs" aria-label="能源分摊办理面板">{[["allocation", "用量与费用分摊"], ["boundary", "用量来源与可分摊量"], ["economic", "费用与估值"], ["correction", "分摊调整与计价"], ["history", "分摊记录与结果"]].map(([id, t]) => <Hint key={id} text={{ allocation: "完整来源/目标/未分摊和双尾差按真实T，改字段不能沿旧批准。", boundary: "物理interval/稳定component/边界总量和本次守恒分别核，未分摊含在netConsumed。", economic: "唯一expense/真实价与经济归属，不把估值面额再算成本，不自动退款。", correction: "原line_source与原use未分摊分开，first_price/reprice前链正确，原金额不覆盖。", history: "原批次与明细的原量价不变，净量、净估值、金额未确认与真实 0 及当前权限分别看。" }[id]}><button className={tab === id ? "active" : ""} onClick={() => setTab(id)}>{t}</button></Hint>)}</nav>
 <section className="surface ealloc-editor">
 {tab === "allocation" && <>
 {locked ? <><h2>分摊原回执待查</h2><p>请按上方原请求号查询。当前预览用于对照，原登记结果以回执为准。</p></>
   : c.run ? <><h2>本次分摊已登记</h2>
     <dl className="ealloc-source">
       <dt>原分摊单号</dt><dd>{c.run.id}</dd>
       <dt>登记来源量 / 原金额</dt><dd>{c.run.sourceQuantity} kWh / {c.run.sourceAmount === null ? "金额不适用" : `${c.run.sourceAmount} CNY`}</dd>
       <dt>本单当前净占用</dt><dd>{B.newQuantity} kWh（含未分摊 {B.reserved} kWh）</dd>
     </dl>
     <p>逐项原量和净量见「分摊记录与结果」。反向、释放或调价请从「分摊调整与计价」办理。</p></>
   : <h2>核对本次分摊计划</h2>}
 <PlanArea key={c.id}>
 {(locked || c.run) && <summary>查看本地计划预览（用于对照）</summary>}
 {c.role === "approver" && c.sourceRead && c.sourceComplete && c.periodOpen && !locked && !c.run && P.valid && <details><summary>核对当前分摊预览与原 T</summary><p>以下按当前填写整理并生成核对建议；采纳与登记由责任岗决定，不代批准或执行。</p><dl className="ealloc-source"><dt>原批准来源量 / 未分摊</dt><dd>{c.approvedT.sourceQuantity} / {c.approvedT.unallocated} kWh</dd><dt>当前预览来源量 / 未分摊</dt><dd>{P.sourceQuantity} / {P.unallocated} kWh</dd><dt>当前物理 / 分量 / 边界可用量</dt><dd>{B.physicalAvailable} / {B.componentAvailable} / {B.boundaryAvailable} kWh</dd><dt>当前预览金额</dt><dd>{P.sourceAmount === null ? "未确认，非 0 元" : `${P.sourceAmount} CNY`}</dd><dt>费用确认状态</dt><dd>{!c.charge ? "尚未确认" : c.charge.state === "restricted" ? "已限制，当前金额未录入" : `${c.charge.state} / ${c.charge.amount} CNY`}</dd></dl><p>本工作区为当前来源，不承接上一工作区当前数值；计划更改须核新的T及批准，预算和期间须分别核对。</p></details>}<p>页面预览随填写变化。计划变更后，须重新核对完整来源和独立批准。</p><div className="ealloc-form">{pick("分摊方式", "mode", [["priced", "分摊用量与费用"], ["quantity_only", "仅分摊用量，价格待确认"]])}{field("本次分摊用量（kWh）", "sourceQuantity")}{field("保留未分摊用量（kWh）", "unallocated")}{field("用量开始时间", "from")}{field("用量结束时间", "until")}</div><h3>各部门分摊依据</h3><div className="ealloc-table-wrap"><table><thead><tr><th scope="col">部门或设备</th><th scope="col">工时依据</th><th scope="col">分摊比例</th></tr></thead><tbody><tr><th scope="row">生产一部 / 设备 A</th><td>{field("生产一部工时（小时）", "basisA")}</td><td>{field("生产一部分摊比例", "weightA")}</td></tr><tr><th scope="row">B · 生产二部</th><td>{field("生产二部工时（小时）", "basisB")}</td><td>{field("生产二部分摊比例", "weightB")}</td></tr></tbody></table></div><p className="ealloc-note">对照按工时比例分摊，数量与金额分别处理小数尾差。</p>
 {P.valid ? <div className="ealloc-table-wrap"><table><thead><tr><th scope="col">本地计划预览</th><th scope="col">用量（千瓦时）</th><th scope="col">金额（元）</th><th scope="col">用量 / 金额尾差</th></tr></thead><tbody>{P.lines.map((l) => <tr key={l.key}><th scope="row"><button type="button" className="ealloc-preview-select" aria-pressed={previewTarget===l.key} onClick={()=>setPreviewTarget(l.key)}>{l.key==='A'?'生产一部 / 设备A':l.key==='B'?'生产二部':`部门 ${l.key}`} · 查看明细</button></th><td>{l.quantity}</td><td>{l.amount === null ? "未确认（非 0 价）" : l.amount}</td><td>{l.quantityTail} / {l.amountTail === null ? "未确认" : l.amountTail}</td></tr>)}<tr><th scope="row">未分摊保留</th><td>{P.unallocated}</td><td>{P.unallocatedAmount === null ? "未确认" : P.unallocatedAmount}</td><td>暂不分摊</td></tr><tr><th scope="row">完整来源合计</th><td>{P.sourceQuantity}</td><td>{P.sourceAmount === null ? "未确认" : P.sourceAmount}</td><td>合计核对</td></tr></tbody></table>{P.lines.filter(l=>l.key===previewTarget).map(l=><div className="ealloc-preview-detail" role="status" key={l.key}><strong>目标{l.key} · {l.key==='A'?'生产一部 / 设备A':'生产二部'}</strong><span>预览用量 {l.quantity} kWh · 预览金额 {l.amount===null?'不适用':`${l.amount} CNY`}</span><span>覆盖期间 {f.from} 至 {f.until}；这是计划预览，尚非分摊结果。</span></div>)}</div> : <p className="ealloc-block">预览待核：{P.reason}</p>}
 </PlanArea>
 <div className="ealloc-actions">{!locked && !c.run && act("allocate")}{open("budgets", "先看当前四数量预算", "物理、稳定分量、边界总量及各批次分别守恒；物理可用不代表分量或边界可用，预检不授正式执行。")}</div></>}
 {tab === "boundary" && <>{c.id === "boundary" ? <><h2>父子表是同一边界的不同观察</h2><div className="ealloc-tree"><div><strong>父表 100 kWh</strong><small>完整同窗已确认</small></div><span aria-hidden="true">↓</span><div className="ealloc-tree-children"><div>子A 40</div><div>子B 50</div><div>完整排除后残差10</div></div></div>{pick("本次互斥分解模式", "boundaryMode", Object.entries(modes))}<label className="ealloc-check"><input type="checkbox" checked={f.completeChildren} disabled={locked} onChange={(e) => edit({ completeChildren: e.target.checked })} />已完整选择同窗全部子interval及原排除证据（仅本地选择，不自证完整源）</label><div className="ealloc-components">{BP.components.map((x) => <article key={x.key}><small>{x.key}</small><strong>{x.kind === "residual" ? "互斥残差" : "物理分量"} · {x.quantity} kWh</strong></article>)}</div><p>所选{modes[f.boundaryMode]}总量{BP.quantity}；不能100+40+50+10。children_direct的父子差10只是核对，只有disjoint_components有受准残差来源；稳定key跨版不重置。</p><div className="ealloc-form">{field("分解同窗起点", "from")}{field("分解同窗终点", "until")}</div><div className="ealloc-actions">{act("boundary")}</div></> : <><h2>当前原边界与稳定分量</h2><p>本任务当前模式 {c.boundary?.mode}，候选原分量 {c.componentKey}。本图不临时替换拓扑或发布另一份批准；编制父100/子40、50的三模式分解，请选左侧独立分解任务。</p><div className="ealloc-components">{c.boundary?.components.map((x) => <article key={x.key}><small>{x.key}</small><strong>{x.kind === "residual" ? "有完整排除原件的残差" : "物理分量"} · {x.quantity} kWh</strong></article>)}</div>{c.id === "overBoundary" && <p className="ealloc-note">当前边界净占70含其它/旧版来源已占的份额；完整源保既有占用并阻本次60，不用当前interval余量代边界总余量。</p>}</>}<hr /><h3>当前四重数量预算</h3><BudgetGrid c={c} B={B} /><p className="ealloc-note">netConsumed已经含未分摊{B.reserved}。available=确认总量−净占用，不再减一次未分摊。预算视图grantsExecution=false；本次run守恒在正式动作再核。</p></>}
 {tab === "economic" && <><h2>费用只有一个真实经济根</h2><div className="ealloc-lineage"><strong>原费用 {c.expense.id} / 第{c.expense.version}版</strong><div><span>已直入经济分量 {c.directEconomic} CNY</span><span>既有能源净归属 {c.oldEnergyEconomic} CNY</span><span>本次已知能源净归属 {B.knownNewMoney} CNY</span></div><p>本次独立估值面额不再加一次成本；实际成本发布责任另核，不因本页登记估值就宣称已计入成本。</p></div><div className="ealloc-form">{field("原expense能源可归属金额（CNY）", "chargeAmount")}{pick("指定真实价格原件", "quote", [["base", "BASE · 100kWh对应100 CNY"], ["lower", "LOWER · 100kWh对应90 CNY"], ["zero", "ZERO · 真实费用0的独立原件"]])}{field("本次估值面额（100kWh）", "valuationAmount")}</div><p>正常费用任务有真实 200 份额；真实 0 任务有费用为 0 的原件。价款字段变化不能沿用旧费用原件。估值引用同一原费用、原币和上次估值，不新造另一笔费用额度。</p><div className="ealloc-actions">{act("charge")}{act("restrictCharge")}{act("valuation")}</div><div className="ealloc-records">{c.valuations.map((v) => <article key={v.id}><strong>{v.id} · {v.amount} CNY / {v.valuedQuantity} kWh</strong><small>原报价={v.quote}；上次估值={v.previousValuationId || "未录入（已有或初版）"}；面额不是额外成本或物量占用</small></article>)}</div><p className="ealloc-result">同唯一费用已知经济净归属 {B.economicUsed} CNY；当前经济可用 {B.economicAvailable === null ? "未确认/已限制，非 0" : `${B.economicAvailable} CNY`}{B.partlyUnpriced ? "；仍有未计价份额，不把其未知价当0成本或直接授执行。" : ""}</p>{c.lineageConflict && <p className="ealloc-block">候选派生能源份额与已直入的同一经济分量重叠，不能再计一份。</p>}</>}
 {tab === "correction" && <><h2>只办理原分摊批次的真实份额</h2>{c.run ? <><div className="ealloc-form">{pick("原明细来源（不是任意目标）", "line", c.run.lines.map((l) => [l.key, `${l.sourceId} · ${l.key}`]))}{field("反向量（非负，可真0）", "reverseQuantity")}{field("反向金额（非负；原金额未确认留空）", "reverseAmount")}{field("释放原未分摊量", "releaseQuantity")}{field("释放原未分摊金额（原金额未确认留空）", "releaseAmount")}{pick("真实纠正原因", "reason", [["allocation_error", "allocation_error · 分摊误记"], ["reading_correction", "reading_correction · 读数修订"], ["valuation_adjustment", "valuation_adjustment · 计价调整"]])}</div><div className="ealloc-actions">{act("reverse")}{act("release")}</div><p className="ealloc-note">反向只针对原明细来源；释放只针对原用量封存的未分摊部分，原明细来源编号未录入。不做负向冲减，量或金额至少一维为正；只金额反向不返量，不自动退款。</p><hr /><h3>首次计价/重估，只追加原币价差</h3><div className="ealloc-form">{pick("计价路径", "adjustKind", [["first_price", "first_price · 原金额未确认首次计价"], ["reprice", "reprice · 已计价份额重估"]])}{pick("真实已登记估值来源", "adjustQuote", [["base", "BASE · 已有100/100原件"], ["lower", "LOWER · 须已有真实90/100原件"], ["zero", "ZERO · 仅真实0费用任务"]])}{field("有符号amountDelta（按精度，真实 0 须依据）", "amountDelta")}</div><p>所选原份额当前净量{lineNet(c, f.line)?.netQuantity}；当前净金额{lineNet(c, f.line)?.netAmount ?? "未确认，非 0"}；原前调整 {lineNet(c, f.line)?.lastAdjustment || "未录入"}。按真实新估值与净前链应为价差 {expectedDelta(c) ?? "待核"} CNY。</p><Hint text="只把当前真实新估值与原净金额计算到本地草案；不代独立批准，不新增估值或执行。"><button className="button secondary" disabled={locked} onClick={() => dispatch({ type: "adoptDelta" })}>采用当前有据价差到草案</button></Hint><p className="ealloc-note">数量差量不提供输入，结果为 0，不重耗或释放物量；原分摊批次与明细金额为未确认时保持未确认，仅在净估值出现首次价格；不是付款或退款。</p><div className="ealloc-actions">{act("adjust")}</div></> : <p>当前尚无原分摊批次与来源用量，先正常分摊或选独立已有原份额任务；不预先编发明细编号。</p>}</>}
 {tab === "history" && <><h2>原量价不变，净效力另列</h2>{c.run && <><p>原分摊批次 {c.run.id} / 原归档 {c.run.inputArchive}；原来源数量={c.run.sourceQuantity} / 金额={c.run.sourceAmount === null ? "未确认" : c.run.sourceAmount} / 方式={c.run.mode}。</p><div className="ealloc-table-wrap"><table><thead><tr><th scope="col">原来源</th><th scope="col">原量 / 净量kWh</th><th scope="col">原额 / 净额CNY</th></tr></thead><tbody>{B.lines.map((l) => <tr key={l.key}><th scope="row">{l.sourceId}</th><td>{l.quantity} / {l.netQuantity}</td><td>{l.amount === null ? "未确认" : l.amount} / {l.netAmount === null ? "未确认（非 0）" : l.netAmount}</td></tr>)}<tr><th scope="row">原use未分摊</th><td>{c.run.unallocatedQuantity} / {B.reserved}</td><td>{c.run.unallocatedAmount === null ? "未确认" : c.run.unallocatedAmount} / {B.reservedAmount === null ? "未确认" : B.reservedAmount}</td></tr></tbody></table></div></>}{c.history.length ? c.history.map((h) => <article className="ealloc-history" key={h.id}><small>{h.command} / {h.id}</small><strong>{actions[h.action].label} · 本步有限结果</strong><p>{h.result.runId ? `原分摊批次 ${h.result.runId}；来源用量与明细仅本次实际集合。` : ""}{h.result.componentKind ? `分量类型 ${h.result.componentKind}；原明细来源 ${h.result.originalLineSourceId ?? "未录入"}；量 ${h.result.quantity}；额 ${h.result.amount === null ? "未确认" : h.result.amount}。` : ""}{h.result.amountDelta !== void 0 ? `原价差 ${h.result.amountDelta}，数量差量 ${h.result.quantityDelta}。` : ""}{h.result.confirmedEnergyAmount !== void 0 ? `当前费用提交结果 ${h.result.confirmedEnergyAmount === null ? "未录入（受限）" : h.result.confirmedEnergyAmount}。` : ""}</p><p className="ealloc-note">原结果按原样保留；无仪器命令、付款退款或第二次耗量。当前预算与权限另核。</p></article>) : <p>尚无本轮新增结果；任务中已有原件不冒本轮执行。</p>}{open("boundaryScope", "准确覆盖与未覆盖", "本页只展示有限代表案例，不含表计读数的用量命令；全部复杂目标、审批、并发及真实成本与资金仍待工程实现。")}</>}
 <label className="ealloc-field ealloc-common-note">本步实际依据/原件说明<textarea value={f.note} disabled={locked} onChange={(e) => edit({ note: e.target.value })} /></label></section><Notices title="例外与结果" note="以下情形各自独立判定，不能用前一步的结果替代。" items={[{ title: "分摊比例 ≠ 成本", text: "分摊比例（1:2 工时基数、12 位权重）只是分摊依据；成本来自唯一已确认费用根，两者分别成立，不互相推定。", tone: "warn" }, { title: "估值面额 ≠ 额外成本", text: "本次独立估值面额不再加一次成本；登记估值不等于已计入成本，实际成本发布责任另核。", tone: "danger" }, { title: "物理余量 ≠ 分量余量", text: "物理剩 80 kWh 时稳定分量只剩 50 kWh；分摊岗须按物理、分量、边界与已占四量分别核。", tone: "danger" }, { title: "父子表不重复相加", text: "父 100 与子 40+50 是同一边界的不同观察，不能 100+40+50；只有互斥残差模式有受准残差来源。", tone: "warn" }, { title: "金额未确认 ≠ 0 元", text: "金额未确认表示不适用，不是 0 元；真实 0 费用须有独立原件。调价只追加原币价差，不返量、不自动退款。", tone: "info" }]} /></div></div></details>{c.error && <p className="ealloc-feedback error" role="alert"><Warning size={18} />{c.error}</p>}{c.notice && <p className="ealloc-feedback" role="status"><Check size={18} />{c.notice}</p>}</div>
 {panel && <Detail title={panel === "source" ? "当前真实来源与准确批准" : panel === "journey" ? "办理前完整承接路线" : panel === "step" ? route[step].title : panel === "action" ? actions[action].label : panel === "execute" ? "只办理本步独立效力" : panel === "budgets" ? "四数量预算及经济上限" : panel === "unknown" ? "只查询原分摊回执" : "准确覆盖与剩余"} close={close}>
 {panel === "source" && <><dl className="ealloc-source"><dt>物理/边界</dt><dd>独立既有区间 YL-2026-INTERVAL-A / 用量记录 USAGE-100-R4 = 100kWh，原期间确认、完整倍率与单位转换已完成。边界版 BOUNDARY-R4 / 稳定分量 {c.componentKey}，跨版净占不按新行重置。</dd><dt>完整依据与目标</dt><dd>批准依据 FT-2026-T-R5 / 原摘要、依赖、报告与独立批准；完整 1:2 工时目标与 12 位权重，逐来源逐行与未分摊、双尾差原件。修改需新的真实依据，不是本地勾选造批准。</dd><dt>真实费用与估值</dt><dd>{c.expense.id} 第{c.expense.version}版 / 能源可归属 {c.expense.energyAmount} CNY，所有直入、派生、净反向及实际成本源同谱系。估值各自原件，不因多次估值产生多笔费用额度。</dd><dt>原份额</dt><dd>{c.run ? `${c.run.id} / ${c.run.sourceUse}；原明细来源与封存未分摊有完整原归档与原件。` : "尚无新的分摊批次，不拿未来编号作读源条件。"}</dd><dt>完整性/期间</dt><dd>{c.sourceComplete ? "当前相关记录、全部写入来源、原净量价业务来源齐全" : "来源缺页，不冒无记录或未确认"}；{c.periodOpen ? "当前原期与登记期均有准入" : "原期已关且缺有界重开，不能换期间"}。</dd><dt>类型与权限</dt><dd>记录版本、摘要、真实字节、角色、用途与寿命另核；七项准备预检不授权锁定内写入。三种金额状态（未确认、未知、已遮蔽）与真实 0 分开。原私有原始记录与全部权限不返回岗位。</dd></dl><button className="button" onClick={() => {
    dispatch({ type: "read" });
    close();
  }}>本轮已核完整有权来源，返回办理</button></>}
 {panel === "journey" && route.map((r, i) => <article className="ealloc-route-detail" key={r.title}><h3>{i + 1}. {r.title}</h3><p>责任：{r.who}</p><p>前提：{r.before}</p><p>本步结果：{r.after}</p><p className="ealloc-note">{r.boundary}</p></article>)}
 {panel === "step" && <><h3>责任：{route[step].who}</h3><p>{route[step].before}</p><p>{route[step].after}</p><p className="ealloc-note">{route[step].boundary}</p><button className="button secondary" onClick={() => setPanel("journey")}>返回完整路线</button></>}
 {panel === "action" && <><small>{actions[action].code}</small><h3>本动作原资料</h3><p>{descriptions[action]}</p><p>原边界 {c.boundary?.revision || "未录入"}；费用第 {c.charge?.version || "未录入"} 版；原分摊批次 {c.run?.id || "尚无"}。当前全部净余额与前链须按同版输入核。</p><p className="ealloc-note">仅限电脑端交互与授权助手使用，不借采集或普通导入；助手不代独立批准。所有本地数据为合成样例，不签发真实准入。</p><button className="button" onClick={() => {
    dispatch({ type: "confirm", action });
    setPanel("execute");
  }}>核同版资料，继续看效力</button></>}
 {panel === "execute" && <><h3>{actions[action].label}</h3><div className="ealloc-confirm"><p>{descriptions[action]}</p><p>{action === "allocate" ? `本次${f.sourceQuantity}kWh，未分摊${f.unallocated}也占源；${f.mode}；完整依据不能换内容。` : action === "reverse" ? `原明细${f.line}；量${f.reverseQuantity}，额${f.reverseAmount || "未确认"}，只有量反向才返物量。` : action === "release" ? `只原用量未分摊；量${f.releaseQuantity}，额${f.releaseAmount || "未确认"}；无明细编号。` : action === "adjust" ? `价差${f.amountDelta}；数量差量结果为 0、不可写，不退款。` : "只本动作指定阶段结果，不自动代办后继。"}</p></div>{issue(c, action) && <p className="ealloc-block" role="status">{issue(c, action)}</p>}<div className="ealloc-actions"><button className="button secondary" onClick={() => setPanel("action")}>返回资料</button><Hint text={issue(c, action) || "只写本步业务资料事实，保原结果；没有真实网络/资金/仪器。"}><button className="button" disabled={Boolean(issue(c, action))} onClick={() => {
    dispatch({ type: action });
    close();
  }}>只记录这一步</button></Hint></div></>}
 {panel === "budgets" && <><BudgetGrid c={c} B={B} /><p className="ealloc-note">物理有 80，不代表稳定分量或边界也有 80。原批次、来源、明细、未分摊逐条守恒；未分摊是净耗用的子集。不重复加费用面额、估值面额及派生成本。</p></>}
 {panel === "unknown" && <><p>{c.unknown?.key} / {c.unknown?.input}</p><p>{c.unknown?.draft} / {c.unknown?.interval} / {c.unknown?.component}；完整原目标计划保留。</p><button className="button" onClick={() => dispatch({ type: "query" })}>查询原回执</button>{c.queried && <p role="status">仍unknown，不新key/新run/价版重做。</p>}</>}
 {panel === "boundaryScope" && <><p>本页 8 类情形均有有限独立代表，未新增退款、支付、成本发布或表计读数用量命令。原结果、净量/净价和当前权限分开。</p><p>复杂多源、多目标、多币、分类基数、全部类型化编译与审批、期间与并发写入、完整首次计价后混合金额反向与未计价保留处理仍未覆盖；不得把有限样例当作全部协议与多端验收。</p></>}
 </Detail>}
 </div></>;
}
function BudgetGrid({ c, B }) {
  return <div className="ealloc-budget-grid"><Fact label="① 同物理区间">总{c.physicalCap} − 净占{B.physicalUsed} = {B.physicalAvailable} kWh</Fact><Fact label="② 稳定分量跨版">总{c.componentCap} − 净占{B.componentUsed} = {B.componentAvailable} kWh</Fact><Fact label="③ 同边界全部分量">总{c.boundaryCap} − 净占{B.boundaryUsed} = {B.boundaryAvailable} kWh</Fact><Fact label="④ 本批次/来源/明细/未分摊">本批次净占 {B.newQuantity}（含未分摊 {B.reserved}）kWh</Fact></div>;
}
