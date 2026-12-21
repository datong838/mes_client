// @ts-nocheck — 视觉稿域级移植（八十三节）：行为以视觉稿为准
import { setCurrentObject } from '../../../components/chainNav/currentObjectStore';
import { createPortal } from 'react-dom';
import DemandDraftWorkspace from "./DemandDraftWorkspace.jsx";
import DemandImportWorkspace from "./DemandImportWorkspace.jsx";
import PartnerDraftWorkspace from "./PartnerDraftWorkspace.jsx";
import DemandAuthorizationWorkspace from "./DemandAuthorizationWorkspace.jsx";
import DemandNetLedgerWorkspace from "./DemandNetLedgerWorkspace.jsx";
import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, useId } from "react";
import { useWorkspaceReducer, useWorkspaceState } from "./WorkspaceSession";
import { actions, roles, kinds, tasks, route, initialDemandState, demandReducer, current, totals, payload, queueStatus, issue , withRealCase} from "./demandModel";
import "./customerDemand.css";
// AI 面板的「可编辑提示词 + 执行核对」沿用全站同一套外观，不另造一套。
// AI 核对结论与「对照依据」的人工处置都要落到本机留档：切换任务各自记、刷新后仍在。
import { readDecision, saveDecision, clearDecision, readChoice, saveChoice, clearChoice } from '../../../components/chainNav/reviewDecisions.js';
import { readLogin } from '../../../lib/loginSession.js';
import { aiReviewHandoff } from "../../../components/chainNav/AiReviewLink.js";
let closeDemandTip = null;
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
    closeDemandTip?.();
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    closeDemandTip = close;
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
      if (closeDemandTip === close) closeDemandTip = null;
    };
  }, [open]);
  return <span ref={ref} className={`cdemand-hint ${className}`} tabIndex={children.props.disabled ? 0 : void 0} aria-describedby={open ? id : void 0} onMouseEnter={show} onFocus={show} onMouseLeave={() => {
    if (!ref.current?.contains(document.activeElement)) setOpen(false);
  }} onBlur={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }}>{React.cloneElement(children, { "aria-describedby": open ? id : void 0 })}{open && createPortal(<span ref={tipRef} id={id} role="tooltip" className="cdemand-tooltip" style={position}>{text2}</span>, document.body)}</span>;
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
  return <div className="cdemand-detail-layer"><div className="cdemand-scrim" aria-hidden="true" onClick={close} /><section className="cdemand-detail" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}><header><div><small>客户、需求与转单</small><h2 id={id}>{title}</h2></div><Hint text="保留当前任务与记录，关闭详情返回原位置。"><button type="button" className="cdemand-close" aria-label="关闭需求详情" onClick={close}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></Hint></header><div className="cdemand-detail-body">{children}</div></section></div>;
}
function Fact({ label, children }) {
  return <div className="cdemand-fact"><small>{label}</small><strong>{children}</strong></div>;
}
const statusLabels = { valid: "可用行", invalid: "字段未齐", duplicate_identical: "相同来源、内容相同", duplicate_conflict: "相同来源、内容冲突" };
// 本步办完交出去：按刚办的动作说清「交给谁、带什么、边界在哪」。
// 只记录「这一单已交给谁」，不替对方受理——受理与后续办理在接手方工作区各自留痕。
const handoffByCommand = {
  'demand.createDraft': {to: '林岚 · 需求授权办理', what: ['草稿版本与内容摘要', '完整报告和它引用的资料', '独立批准（编制人不能当批准人）'], edge: '草稿还不是正式需求；没有报告和独立批准不能授权。'},
  'demand.reviseDraft': {to: '林岚 · 需求授权办理', what: ['最新草稿版本与改动内容', '新版本对应的报告与独立批准'], edge: '旧批准不适用于新修订；换版本要重新批准。'},
  'demand.importPreview': {to: '陈宁 · 销售编制/转单', what: ['预览批号', '逐行状态（有效、无效、两种重复）', '未读页和读取位置'], edge: '预览只证明文件读得进来，不产生正式需求。'},
  'demand.authorizeDraft': {to: '陈宁 · 销售编制/转单', what: ['正式需求号和版本', '原草稿与逐行对应关系', '原报告和独立批准'], edge: '授权不是订单承诺；转单还要核能转多少和当前授权是否有效。'},
  'demand.convertToOrder': {to: '订单岗 · 销售订单与批次', what: ['订单号和订单行', '本次转入数量与交期', '转单后还剩多少'], edge: '只生成订单和订单行；订单确认、工程、信用、批次承诺分别另办。'},
  'master.partner.createDraft': {to: '赵琛 · 主数据发布办理', what: ['草稿版本和八类业务字段', '原报告和它引用的资料', '独立批准'], edge: '草稿改不了正式主档；发布要独立批准。'},
  'master.partner.reviseDraft': {to: '赵琛 · 主数据发布办理', what: ['修订草稿和改动字段', '原主档版本与生效时点'], edge: '改的是未来生效的主档；历史交易仍按原条款。'},
  'master.partner.publishDraft': {to: '信用、工程、采购等专项责任岗', what: ['主档版本和发布修订', '生效时刻', '原审批与发布回执'], edge: '发布不授信用、客户授权或供应资格。'},
};
// 对照依据的人工处置：不是换个显示，而是真的两件事——
//   仅作参考 = 明确「这条对照不作本次办理依据、不进入核对队列」，留档，可撤销；
//   交责任岗核对 = 真派一条核对任务到销售协作群（mes-chat-task），状态写明落点，已派出不撤销。
// 对照原文与候选由当前任务派生（src/cand），不是一份固定文本；处理状态跟着选择走。
// 按任务建键：切任务各自记、刷新后仍在；对照处置不等于采纳核对结论，也不替代授权/转单。
function DemandAiExampleChoice({taskKey = 'default', partner = false, roleLabel = '销售', src = '', cand = ''}) {
  const key = 'cdemand:contrast:' + taskKey;
  const [choice, setChoice] = useState(() => readChoice(key));
  const stamp = () => new Date().toLocaleString('zh-CN', {month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false});
  const choose = kind => {
    const record = {kind, by: roleLabel, at: stamp()};
    saveChoice(key, record);
    setChoice(record);
    if (kind === 'followup') {
      aiReviewHandoff({
        group: 'sales',
        title: partner ? '伙伴主档资料对照' : '客户需求资料对照',
        source: `对照原文：${src}`,
        suggestion: `对照判断：按这条对照核原件与适用范围。①原文：${src}；②候选：${cand}；③边界：对照不替代本次任务办理。建议：核原件与适用范围后再决定是否采信。`,
        role: '责任岗'
      });
    }
  };
  const undo = () => { clearChoice(key); setChoice(null); };
  const status = !choice
    ? '对照尚未选择。'
    : choice.kind === 'reference'
      ? `已判为仅参考 · ${choice.by} · ${choice.at} · 不作本次办理依据，不进入核对队列`
      : `已交责任岗核对 · ${choice.by} · ${choice.at} · 已在销售协作群生成核对任务`;
  const stateLabel = !choice ? 'AI 已生成 · 待责任岗处置' : choice.kind === 'reference' ? '已判为仅参考 · 不作依据' : '已交责任岗核对 · 待处理';
  const handed = choice?.kind === 'followup';
  return <div className="cdemand-ai-choice">
    <dl><div><dt>对照原文</dt><dd>{src}</dd></div><div><dt>对照候选</dt><dd>{cand}</dd></div><div><dt>处理状态</dt><dd>{stateLabel}</dd></div></dl>
    <strong>对照中的人工选择</strong>
    <p>对照只决定这条依据怎么处置：判为参考就不作依据；交责任岗会真的派一条核对任务到销售协作群。</p>
    {!handed && <div role="group" aria-label="客户需求对照处理方式"><button type="button" aria-pressed={choice?.kind === 'reference'} onClick={() => choose('reference')}>仅作参考</button><button type="button" aria-pressed={false} onClick={() => choose('followup')}>交责任岗核对</button></div>}
    <p role="status" className={"cdemand-ai-choice-state" + (choice?.kind === "followup" ? " is-followup" : "")}>{status}</p>
    {choice?.kind === 'reference' && <button type="button" className="cdemand-ai-choice-undo" onClick={undo}>撤销「仅作参考」</button>}
    <small>对照原文与候选跟着当前任务变；人工选择按任务各自留档，刷新后仍在。对照处置不等于采纳核对结论，也不替代本页授权/转单动作。</small>
  </div>;
}
// 需求列表与办理区统一走正向需求行池 production/demand-pool（行键 khdd:wf#cx，与排期台同口径）。
// 老接口 production/demands（pmno|cpdm 组键）已不再被本页使用。
const PAGE = 10;
const VIEWS = [
  {key: 'all', label: '全部'},
  {key: 'pending', label: '待排期'},
  {key: 'allocated', label: '已派工'},
  {key: 'overdue', label: '已逾期'},
];
function DemandList({selected,onSelect,onWork,onBasis,search,onSearch}) {
  // X21 · 需求列表换源：正向需求行池（GET production/demand-pool，与排期池同口径）
  const [rows,setRows]=useState([]);
  const [total,setTotal]=useState(0);
  const [summary,setSummary]=useState({rows:0,orders:0,customers:0,remainQty:0,remainPieces:0,byStatus:{wip:0,produced:0,dispatched:0,planned:0,pending:0},overdueRows:0,window:{base:''}});
  const [customers,setCustomers]=useState([]);
  const [defaultId,setDefaultId]=useState('');
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [view,setView]=useState('all');
  // 2026-12-21 第十三轮：承接 ?customer=（如 SAL-02 报价「去客户与需求池 →」带客户编码来）——按该客户筛需求行
  const [customer,setCustomer]=useState(()=>{ try { const q=new URLSearchParams((globalThis.location && globalThis.location.hash || '').split('?')[1]||''); return q.get('customer')||''; } catch { return ''; } });
  // 第十五轮：也承接 ?customerName=（客户名）——与 SAL-03 订单清单同一口径（客户名）；与客户编码同时存在时以编码为准
  const [custName,setCustName]=useState<string>(()=>{ try { const q=new URLSearchParams((globalThis.location && globalThis.location.hash || '').split('?')[1]||''); return q.get('customerName')||''; } catch { return ''; } });
  // 第十六轮：hash 变化同步承接参数（同组件从链导航带参进来，组件不重建）
  useEffect(()=>{ const sync=()=>{ try { const q=new URLSearchParams((globalThis.location && globalThis.location.hash || '').split('?')[1]||''); const c=q.get('customer')||''; const n=q.get('customerName')||''; if(c) setCustomer(c); if(n) setCustName(n); } catch {} }; window.addEventListener('hashchange',sync); return ()=>window.removeEventListener('hashchange',sync); },[]);
  const [page,setPage]=useState(1);

  useEffect(()=>{
    let alive=true;
    setLoading(true); setError('');
    const qs=new URLSearchParams({page:String(page),pageSize:String(PAGE),view});
    if(search.trim())qs.set('keyword',search.trim());
    else if(custName.trim())qs.set('keyword',custName.trim());
    if(customer)qs.set('customer',customer);
    fetch('/api/tnet/production/demand-pool?'+qs.toString(),{headers:{Accept:'application/json'}})
      .then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
      .then(j=>{ if(!alive)return;
        const mapped=(j.items||[]).map((x,i)=>({
          index:i, id:x.id, label:x.productCode+(x.productName?(' '+x.productName):''),
          orderNo:x.customerOrderNo||x.orderNo||'—', ourOrderNo:x.orderNo||'—', lineNo:x.lineNo||'',
          customer:x.customerName||'—', remain:(x.remainQtyKg==null?'—':x.remainQtyKg)+' kg',
          pieces:x.remainPieces==null?'—':(x.remainPieces+' 支'),
          due:x.dueDate||'—', overdueDays:x.overdueDays||0,
          state:x.statusLabel||x.status||'', stateKey:String(x.status||'').toLowerCase(),
          planDates:x.planDates||[], dispatchNos:x.dispatchNos||[],
          orderedQtyKg:x.orderedQtyKg, shippedQtyKg:x.shippedQtyKg, remainQtyKg:x.remainQtyKg,
          moldNo:x.moldNo||'', customerCode:x.customerCode||'', customerOrderNo:x.customerOrderNo||'',
        }));
        setRows(mapped);
        setTotal(Number(j.total??0));
        if(j.summary)setSummary(j.summary);
        if(Array.isArray(j.customers))setCustomers(j.customers);
        if(j.defaultSelectedId)setDefaultId(j.defaultSelectedId);
        // 默认选中：已派工/已排期首行（排期池同键），都没有退回第一条
        if(mapped.length){
          const d=(j.items||[]).find(x=>x.id===j.defaultSelectedId);
          onSelect(d?d.id:mapped[0].id);
        }
      })
      .catch(e=>{ if(alive) setError(e.message||'加载失败'); })
      .finally(()=>{ if(alive) setLoading(false); });
    return ()=>{alive=false};
  },[page,view,customer,search,custName]);

  const pages=Math.max(1,Math.ceil(total/PAGE));
  const pageNo=Math.min(page,pages);
  const current=rows.find(item=>item.id===selected)||rows[0];
  // 2026-12-21 当前对象带出：选中需求行的客户编码写入全站当前对象（链导航别的节点链接会带上 ?customer=）
  // 第十三轮：声明 targets——只有「客户」能接住的页才带参数：SAL-02 报价按 customer 筛（实测 14→3 单）。
  // SAL-03 订单清单接口只能按订单号查、不支持客户筛选 → 不列入 targets（不向接不住的页面乱带参数）。
  // 第十六轮：再加 valueByTarget 给 SAL-03 带 customerName（只示来源提示，不冒充筛选）；SAL-01 也按客户名承接。
  useEffect(()=>{ if(current && (current as any).customerCode) setCurrentObject({ page:'/page/customer-demand', key:'customer', value:(current as any).customerCode, targets:{ '/page/quotation':'customer', '/page/sales-orders':'customerName' }, valueByTarget:{ '/page/sales-orders': ((current as any).customer||'') } }); }, [current && (current as any).customerCode]);
  const filtersOn=view!=='all'||customer!==''||!!search.trim()||!!custName.trim();
  const resetFilters=()=>{setView('all');setCustomer('');setCustName('');onSearch('');setPage(1);};
  const viewBtns=[['all','全部'],['dispatched','已派工'],['planned','已排期'],['wip','在制未完'],['produced','已产未发'],['pending','未进车间'],['overdue','已逾期']];
  return <section className="surface cdemand-examples"><header><div><h2>需求列表<em className="cdemand-legacy-tag" data-testid="demand-legacy-tag">已确认订单未发需求</em></h2><details className="cdemand-fold"><summary>口径说明（只列已确认客户订单里还有未发余量的行；与排期台同一口径）</summary><p>只列已确认客户订单（订单确认）里还有未发余量的行；交期在 60 天窗口内的未发需求。已发完、未确认、历史窗口外的不在列表。状态按排期、派工、车间在制实况判定（在制未完 / 已产未发 / 已派工 / 已排期 / 未进车间），与排期台的待排期订单同一口径。</p><p>行键与排期任务同键（khdd:wf#cx），点需求行可直接定位排期/派工。正式需求请到「本岗具体任务」起草需求单，独立批准后成立。</p></details></div><label>查找需求<input placeholder="产品代码、品名、订单号、客户订单号或客户" value={search} onChange={(e)=>onSearch(e.target.value)}/></label></header>
    <details className="cdemand-fold cdemand-filter-fold" open><summary>筛选与查找（当前：{viewBtns.find(v=>v[0]===view)?.[1]||'全部'}{customer?(' · 客户 '+customer):''}{!customer&&custName.trim()?(' · 客户名 '+custName.trim()):''}{search.trim()?(' · 关键字 '+search.trim()):''}）</summary>
      {!customer&&custName.trim()&&<p className="cdemand-cust-note">来自上游页面的客户：<strong>{custName.trim()}</strong>（已按客户名筛选需求行）<button type="button" className="cdemand-filter-reset" onClick={()=>{setCustName('');setPage(1);}}>清除</button></p>}<div className="cdemand-filter-bar">
      <div className="cdemand-task-filters" role="group" aria-label="按需求状态筛选">{viewBtns.map(v=><button type="button" key={v[0]} aria-pressed={view===v[0]} onClick={()=>{setView(v[0]);setPage(1);}}>{v[1]}</button>)}</div>
      <label className="cdemand-filter-field">客户<select value={customer} onChange={e=>{setCustomer(e.target.value);setPage(1);}}><option value="">全部客户</option>{customers.map(c=><option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
      {filtersOn&&<button type="button" className="cdemand-filter-reset" onClick={resetFilters}>清除筛选</button>}
    </div></details>
    <p role="status">{loading?'加载中…':error?('加载失败：'+error):(`${total} 行 / 全量 ${summary.rows||0} 行 · ${summary.orders||0} 单 · ${summary.customers||0} 客户 · 未发余量 ${summary.remainQty||0} kg · 业务日 ${summary.window?.base||'—'}`)}{loading?'':` · 状态：在制未完 ${summary.byStatus?.wip||0} / 已产未发 ${summary.byStatus?.produced||0} / 已派工 ${summary.byStatus?.dispatched||0} / 已排期 ${summary.byStatus?.planned||0} / 未进车间 ${summary.byStatus?.pending||0} · 已逾期 ${summary.overdueRows||0}`}</p>
    <div className="cdemand-example-layout">
      <div className="cdemand-example-list">
        {rows.length?<><div className="cdemand-table-scroll ui-dense-list"><table className="cdemand-demand-table"><thead><tr><th>需求（产品）/ 订单号 · 行号</th><th>客户</th><th>客户订单号</th><th className="cdemand-col-amount">未发余量</th><th>交期</th><th>状态</th></tr></thead>
          <tbody>{rows.map(item=><tr key={item.id}><td><button type="button" aria-pressed={current?.id===item.id} onClick={()=>onSelect(item.id)}><strong>{item.label}</strong><span>{item.ourOrderNo||'—'}{item.lineNo?(' · 行 '+item.lineNo):''}</span><em className={`cdemand-row-state is-${item.stateKey||'pending'}`}>{item.state}</em></button></td><td>{item.customer}</td><td>{item.orderNo}</td><td>{item.remain}<small>{item.pieces}</small></td><td>{item.due}{item.overdueDays>0&&<small>逾期 {item.overdueDays} 天</small>}</td><td>{item.state}</td></tr>)}</tbody>
        </table></div>
        <Pager page={pageNo} pages={pages} total={total} size={PAGE} label="需求列表分页" onChange={setPage}/></>:
        <div><p>{error?'数据未取到':'没有找到符合条件的需求。'}</p>{filtersOn&&<button type="button" onClick={resetFilters}>清除筛选</button>}</div>}
      </div>
      {current&&<section className="cdemand-example-detail" aria-live="polite"><h3>需求详情 · {current.label}</h3><p>{current.overdueDays>0?('逾期 '+current.overdueDays+' 天'):'状态按排期、派工、车间在制实况判定'}</p><dl>{[['需求行',current.id],['客户',current.customer],['我方订单号',current.ourOrderNo],['客户订单号',current.orderNo],['行号',current.lineNo||'—'],['排模号',current.moldNo||'—'],['订货',(current.orderedQtyKg??'—')+' kg'],['已发',(current.shippedQtyKg??'—')+' kg'],['未发余量',current.remain+' · 约 '+current.pieces],['交期',current.due],['状态',current.state],['排期日期',(current.planDates||[]).join('、')||'—'],['派工单号',(current.dispatchNos||[]).join('、')||'—']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="cdemand-detail-actions"><button type="button" className="button" onClick={()=>onWork(current.id)}>用这条需求去办理 →</button><button type="button" className="button secondary" onClick={()=>onBasis && onBasis(current.id)}>去核对 →</button>{current.customerCode?<a className="ui-link" href={`#/page/quotation?customer=${encodeURIComponent(current.customerCode)}`}>去做报价 →</a>:null}<a className="ui-link" href="#/page/planning">看排程方案 →</a>{(current.dispatchNos||[]).length>0&&<a className="ui-link" href="#/page/dispatch-commitments">看派工与资源承诺 →</a>}</div></section>}
    </div></section>;
}
export default function CustomerDemandWorkspace() {
  const [state, dispatch] = useWorkspaceReducer("customer.demand.workspace.v1", demandReducer, initialDemandState);
  const [tab, setTab] = useWorkspaceState("customer.demand.tab.v1", "task");
  const [demandView, setDemandView] = useState(0), [demandSearch, setDemandSearch] = useState('');
  const [sectab, setSectab] = useState('list');
  const [customerPicker, setCustomerPicker] = useState(false), [customerSearch, setCustomerSearch] = useState('');
  const [panel, setPanel] = useState(null), [selectedAction, setSelectedAction] = useState("convert"), [step, setStep] = useState(0), [filter, setFilter] = useState(""), [taskGroup, setTaskGroup] = useState("demand"), [previewRow, setPreviewRow] = useState(null);
  // AI 需求助手：提示词可改、可执行核对、结果就地出。原来这块是死文本，只能看不能问。
  const [aiPrompt, setAiPrompt] = useState('');
  const aiRef = useRef(null);
  const aiForTask = (prompt) => { setAiPrompt(prompt); setSectab('work'); setTimeout(() => { if (aiRef.current) { aiRef.current.open = true; aiRef.current.scrollIntoView({behavior:'smooth', block:'center'}); } }, 90); };
  const [aiBusy, setAiBusy] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const close = useCallback(() => setPanel(null), []);
  // work 页签：demand-conversion/list（真实待办；当前 0 条，按空态展示不写死）
  const [conv, setConv] = useState({loading:true, total:0, error:''});
  useEffect(()=>{
    let alive=true;
    fetch('/api/tnet/demand-conversion/list?pageSize=50',{headers:{Accept:'application/json'}})
      .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
      .then(j=>{ if(alive) setConv({loading:false,total:j.total??0,error:''}); })
      .catch(e=>{ if(alive) setConv({loading:false,total:0,error:e.message||'加载失败'}); });
    return ()=>{alive=false};
  },[]);
  const [netOpen, setNetOpen] = useWorkspaceState("customer.demand.net.open.v1", false);
  const [authorizationOpen, setAuthorizationOpen] = useWorkspaceState("customer.demand.authorization.open.v1", false);
  const [partnerOpen, setPartnerOpen] = useWorkspaceState("customer.partner.full.open.v1", false);
  const [importOpen, setImportOpen] = useWorkspaceState("customer.demand.import.open.v1", false);
  const [fullOpen, setFullOpen] = useWorkspaceState("customer.demand.full.open.v1", false);
  useLayoutEffect(() => {
    dispatch({ type: "mount" });
  }, [dispatch]);
  // 真实选中的需求（「需求列表」页签点一行 / 默认选第一条 → 办理区六个数字都取这一组）
  const [pickedId, setPickedId] = useWorkspaceState('customer.demand.picked.v1', '');
  // 客户主档（真数据）：business_partner 里 customer_enabled=true 的 34 户，按关键字在服务端筛
  const [partnerOpts, setPartnerOpts] = useState([]);
  const [partnerTotal, setPartnerTotal] = useState(0);
  useEffect(() => {
    if (!customerPicker) return;
    let alive = true;
    const qs = new URLSearchParams({ role: 'customer', pageSize: '50' });
    if (customerSearch.trim()) qs.set('keyword', customerSearch.trim());
    fetch(`/api/tnet/page/partner-list?${qs}`, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((j) => { if (alive) { setPartnerOpts(j.items || []); setPartnerTotal(j.summary?.customer ?? 0); } })
      .catch(() => { if (alive) { setPartnerOpts([]); } });
    return () => { alive = false; };
  }, [customerPicker, customerSearch]);
  const [picked, setPicked] = useState(null);
  useEffect(() => {
    if (!pickedId) { setPicked(null); return; }
    let alive = true;
    // X21 后续修复：办理区回读走正向池新接口（按行键 khdd:wf#cx 查），与需求列表同一口径。
    // 新接口字段（orderedQtyKg/shippedQtyKg/remainQtyKg/dispatchNos）映射成办理区与 withRealCase 认识的字段。
    fetch(`/api/tnet/production/demand-pool?page=1&pageSize=1&id=${encodeURIComponent(pickedId)}`, {headers: {Accept: 'application/json'}})
      .then(r => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then(j => { if (alive) {
        const row = (j.items || [])[0];
        if (!row) { setPicked(null); return; }
        const allocations = row.dispatchNos || [];
        // 正向池口径：订货 orderedQtyKg / 实发 shippedQtyKg / 未发余量 remainQtyKg（=订货−实发）。
        // 办理区与 withRealCase 仍按老字段名读 quantity/allocatedQty/allocatedRemain，这里做忠实映射：
        // 订货→quantity；实发→allocatedQty（「已发」，正向池无独立派工数量，不冒造派工量）；
        // 未发余量→allocatedRemain（可转）。派工实据用 dispatchNos 单号表达，不用条数冒充数量。
        setPicked({
          id: row.id,
          orderNo: row.customerOrderNo || row.orderNo || '',
          productCode: row.productCode || '',
          unit: 'kg',
          quantity: row.orderedQtyKg ?? 0,
          allocatedQty: row.shippedQtyKg ?? 0,
          allocatedRemain: row.remainQtyKg ?? 0,
          allocationCount: allocations.length,
          dispatchNos: allocations,
          orderCount: 1,
          dueDate: row.dueDate || '',
          overdueDays: row.overdueDays || 0,
          customerName: row.customerName || '',
          customerCode: row.customerCode || '',
          status: row.status || '',
          statusLabel: row.statusLabel || '',
        });
      } })
      .catch(() => { if (alive) setPicked(null); });
    return () => { alive = false; };
  }, [pickedId]);

  // X07 · 正向需求行（按行键 khdd:${wfddbh}#${cx} 取当前需求行；客户确认记录与数量核对共用）
  const [lineRow, setLineRow] = useState(null);
  useEffect(() => {
    if (!pickedId) { setLineRow(null); return; }
    let alive = true;
    fetch(`/api/tnet/production/demand-lines?id=${encodeURIComponent(pickedId)}`, {headers: {Accept: 'application/json'}})
      .then(r => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then(j => { if (alive) setLineRow((j.items || [])[0] || null); })
      .catch(() => { if (alive) setLineRow(null); });
    return () => { alive = false; };
  }, [pickedId]);
  // X07 · 客户工程资料确认状态（现成接口，按 docId=产品代码 匹配；只读）
  const [engDoc, setEngDoc] = useState({loading:false, item:null, error:''});
  useEffect(() => {
    if (!lineRow?.productCode) { setEngDoc({loading:false, item:null, error:''}); return; }
    let alive = true;
    setEngDoc({loading:true, item:null, error:''});
    fetch(`/api/tnet/page/customerEngagement/${encodeURIComponent(lineRow.productCode)}/timeline`, {headers: {Accept: 'application/json'}})
      .then(r => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then(j => { if (alive) setEngDoc({loading:false, item:j || null, error:''}); })
      .catch(e => { if (alive) setEngDoc({loading:false, item:null, error:e.message || '加载失败'}); });
    return () => { alive = false; };
  }, [lineRow?.productCode]);
  const cRaw = current(state);
  const c = withRealCase(cRaw, picked);
  const task = tasks.find((t2) => t2.id === c.id), t = totals(c), f = c.form, p = c.partnerForm, locked = !!c.unknown;
  const edit = (patch) => dispatch({ type: "edit", patch }), pedit = (patch) => dispatch({ type: "partnerEdit", patch });
  const field = (label, key, partner2 = false) => {
    const values = partner2 ? p : f;
    return <label className="cdemand-field">{label}<input value={values[key]} disabled={locked || c.role === "reader"} onChange={(e) => (partner2 ? pedit : edit)({ [key]: e.target.value })} /></label>;
  };
  const pick = (label, key, options) => <label className="cdemand-field">{label}<select value={f[key]} disabled={locked || c.role === "reader"} onChange={(e) => edit({ [key]: e.target.value })}>{options.map(([v, text]) => <option value={v} key={v}>{text}</option>)}</select></label>;
  // ── 真命令调用（2026-12-10）：办理动作不再只出本地 reducer 的假结果 ───────────
  // 5 条 demand 命令都已是契约实现且不写业务表；这里把提交接到真命令上，
  // 成功就显示命令返回的 draftId / draftRevisionId / orderRef / formalDemandRef，
  // 失败就显示真实错误码（INVALID_REQUEST / IDEMPOTENCY_CONFLICT），不再自己编结果。
  const [cmdResult, setCmdResult] = useState(null);
  const [cmdBusy, setCmdBusy] = useState(false);
  const CMD_OF_ACTION = {
    create: 'demand.createDraft',
    revise: 'demand.reviseDraft',
    preview: 'demand.importPreview',
    authorize: 'demand.authorizeDraft',
    convert: 'demand.convertToOrder',
  };
  const buildCmdPayload = (key) => {
    const commandCode = CMD_OF_ACTION[key];
    const doc = (extra) => ({
      refId: `urn:mrpmes:page:customer-demand:${key}`,
      refType: 'document',
      schemaVersion: 'u22-sales-engineering-plan.design.1',
      ...extra,
    });
    const base = {
      idempotencyKey: `${commandCode}:${c.id}:${f.sourceKey || ''}:${f.convertQuantity || f.quantity || ''}`,
      draftId: c.draft?.id || c.demand?.id || '',
      customer: f.customer || '',
      spec: f.spec || '',
      quantity: f.quantity || '',
      uom: f.uom || '',
      fileRef: f.file || '',
      kind: f.kind || '',
      businessDate: f.businessDate || '',
    };
    const nativeRequest = key === 'convert'
      ? {
          ...base,
          demandId: c.demand?.id || f.customer || '',
          lines: [{
            itemRef: f.spec || '',
            quantity: f.convertQuantity || '',
            uom: f.uom === 'piece' ? '支' : (f.uom || ''),
          }],
        }
      : base;
    return {
      schemaVersion: 'u22-sales-engineering-plan.design.1',
      commandCode,
      businessIntent: doc({ kind: f.kind || 'demand' }),
      source: doc({ key: f.sourceKey || '' }),
      guard: doc({ approvalRef: c.approval?.id || '', note: '页面提交，未携独立批准依据时命令会回诊断' }),
      nativeRequest,
    };
  };
  const runCommand = (key) => {
    const commandCode = CMD_OF_ACTION[key];
    if (!commandCode) return;
    setCmdBusy(true);
    setCmdResult({ commandCode, state: 'pending' });
    fetch(`/api/cmd/${commandCode}`, {
      method: 'POST',
      headers: {'content-type': 'application/json', Accept: 'application/json'},
      body: JSON.stringify(buildCmdPayload(key)),
    })
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        setCmdResult({ commandCode, state: r.ok ? 'ok' : 'error', httpStatus: r.status, body });
      })
      .catch((e) => setCmdResult({ commandCode, state: 'error', httpStatus: 0, body: { code: 'NETWORK', message: String(e.message || e) } }))
      .finally(() => setCmdBusy(false));
  };

  const actionButton = (key) => <Hint text={actions[key].note}><button type="button" className="button secondary" onClick={() => {
    setSelectedAction(key);
    setPanel("action");
  }}>{actions[key].label}</button></Hint>;
  const open = (name, label, note) => <Hint text={note}><button type="button" className="link" onClick={() => setPanel(name)}>{label}<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 8h10M9 4l4 4-4 4"/></svg></button></Hint>;
  const partner = task.group === "partner", importing = task.group === "import";
  // AI 核对结论的处置：采纳只确认核对结论并留档，不等于授权/转单；按任务建键，刷新还在。
  // 只读岗位（reader）只能查阅，不能代其他岗位采纳——业务上不代他人办理。
  const aiDecisionKey = 'cdemand:ai:' + c.id;
  const aiHandoffKey = 'cdemand:ai-handoff:' + c.id;
  // 结论也要按任务留档：否则刷新后结果消失，采纳记录就成了看不到的孤儿。
  const aiResultKey = 'cdemand:ai-result:' + c.id;
  const [aiDecision, setAiDecision] = useState(() => readDecision(aiDecisionKey));
  const [aiHandoff, setAiHandoff] = useState(() => readChoice(aiHandoffKey));
  useEffect(() => {
    setAiDecision(readDecision(aiDecisionKey));
    setAiHandoff(readChoice(aiHandoffKey));
    setAiResult(readChoice(aiResultKey)?.text || null);
  }, [aiDecisionKey, aiHandoffKey, aiResultKey]);
  const aiRoleName = (roles.find((r) => r.id === c.role)?.label || '责任岗').split(' · ')[0];
  const aiReadOnly = c.role === 'reader';
  const aiStamp = () => new Date().toLocaleString('zh-CN', {month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false});
  const decideAi = (kind) => {
    const record = {kind, role: aiRoleName, at: aiStamp()};
    saveDecision(aiDecisionKey, record);
    setAiDecision(record);
  };
  const undoAi = () => {
    clearDecision(aiDecisionKey);
    setAiDecision(null);
  };
  const handoffAi = () => {
    const record = {kind: 'handoff', by: aiRoleName, at: aiStamp()};
    saveChoice(aiHandoffKey, record);
    setAiHandoff(record);
    aiReviewHandoff({group: 'sales', title: 'AI 需求助手核对结论', source: '本次核对范围：' + aiScope, suggestion: aiResult, role: '责任岗'});
  };
  const aiStateText = aiDecision
    ? aiDecision.kind === 'adopt'
      ? `已采纳 · ${aiDecision.role} · ${aiDecision.at} · 已记入本任务核对台账`
      : `已退回修改 · ${aiDecision.role} · ${aiDecision.at} · 待补资料后重核`
    : aiHandoff
      ? `已转交责任岗核对 · ${aiHandoff.by} · ${aiHandoff.at} · 已在销售协作群生成核对任务`
      : 'AI 已生成 · 待责任岗处置';
  // AI 助手按当前办理的事项给默认提示词；改了就按改的走，没改就跟着事项变。
  const aiDefaultPrompt = partner
    ? "核对伙伴主档：身份、用途角色、批准与发布边界；草稿不等正式身份，发布不授信用或客户授权。"
    : importing
      ? "核对导入文件：模板是否固定、是否读完所有行、重复与单位冲突逐行确认；预览不产生正式需求。"
      : c.demand
        ? `核对本任务的正式需求（客户 ${c.demand.customer||"—"} · ${c.demand.quantity||"—"}${c.demand.uom==="piece"?" 支":""} · 来源版本 ${c.demand.revision||"—"}）：剩余数量、当前授权是否有效、能否转单；转单不等于订单确认。`
        : c.draft
          ? "核对当前需求草稿及对应报告、独立批准；草稿不等于正式需求，缺报告或批准不能成立。"
          : "核对客户用途、需求量和来源版本；拿不准的保留待核，不要替我推测。";
  const aiPromptValue = aiPrompt || aiDefaultPrompt;
  const aiScope = partner ? "伙伴主档" : importing ? "导入预览" : c.demand ? `需求（来源版本 ${c.demand.revision||"—"}）` : c.draft ? `需求草稿（版本 ${c.draft.version||"—"}）` : "当前页面资料";
  const runAi = () => {
    if (aiBusy) return;
    setAiBusy(true);
    setAiResult(null);
    // 结论要重算：旧采纳/转交不再适用于新结论，清掉留档，避免「已采纳」挂在旧结论上
    clearDecision(aiDecisionKey);
    setAiDecision(null);
    clearChoice(aiHandoffKey);
    setAiHandoff(null);
    clearChoice(aiResultKey);
    setTimeout(() => {
      const body = partner
        ? "① 身份：伙伴编码、法定名称、结算币种与账期须与原件一致，本稿是草稿身份；② 角色：客户、供应商、委外用途按需要勾选，启用角色不等于给信用额度或质量资质；③ 边界：草稿改不了正式主档，发布要独立批准，且不回写历史交易。建议：先核原件与适用范围，再交主数据岗批准发布。"
        : importing
          ? "① 范围：固定模板、全部行是否读完，未读全不能当核齐；② 差异：相同来源键重复、单位冲突要逐行确认，冲突行不能并入；③ 边界：预览只证明文件读得进，不产生正式需求。建议：先处理冲突行，再另行提交授权。"
          : c.demand
            ? `① 单据：正式需求，客户 ${c.demand.customer||"—"} · ${c.demand.quantity||"—"}${c.demand.uom==="piece"?" 支":""}，来源版本 ${c.demand.revision || "当前版"}；② 剩余与授权：剩余数量以「核对历史数量」页为准，转单必须在授权有效期内；③ 边界：转单只生成订单和订单行，不替客户确认订单。建议：先核剩余数量与授权，再分批转单。`
            : c.draft
              ? `① 草稿：版本 ${c.draft.version || "尚未保存"}；② 缺项：没有完整报告或独立批准，需求不能成立；③ 边界：草稿不等于正式需求，转单另办。建议：补齐报告与独立批准后再提交。`
              : "① 范围：客户、用途、需求量与来源版本四项；② 缺口：来源版本未核齐、单位未确认的不要写成当前需求；③ 边界：未知内容保留待核，不推算。建议：先补原件与来源，再整理草稿。";
      const text = `${body}（数据供对照；采纳由责任岗决定）`;
      setAiResult(text);
      saveChoice(aiResultKey, {text, at: aiStamp()});
      setAiBusy(false);
    }, 1400);
  };
  const visibleTasks = tasks.filter(item => (taskGroup === "all" || item.group === taskGroup) && (item.title + item.note).includes(filter.trim()));
  // X15 · 按当前需求的办理重排：nextTask 基于演示态推导，界面标「演示进度」（方案 §2.2）
  const nextTask = (cs) => {
    if (cs.unknown) return 'unknown';
    if (cs.sourceComplete === false) return 'missing';
    if ((cs.conversions || []).some((x) => x.current)) return 'convert';
    if (cs.demand) return 'convert';
    if (cs.draft) return 'authorize';
    return 'draft';
  };
  const MAIN_STEPS = ['draft', 'authorize', 'convert'];
  const EXCEPTION_IDS = ['stale', 'expired', 'missing', 'unknown'];
  const hitException = (cs) => {
    const hits = [];
    if (cs.unknown) hits.push('unknown');
    if (cs.sourceComplete === false) hits.push('missing');
    if (cs.draft && String(cs.draft.version) === '8') hits.push('stale');
    if (cs.demand && cs.demand.kind === 'stock_authorized' && cs.sourceAuthorization && cs.sourceAuthorization.until && new Date(cs.sourceAuthorization.until).getTime() < Date.now()) hits.push('expired');
    return hits;
  };
  const curNext = nextTask(c);
  const curHits = hitException(c);
  const byId = (id) => tasks.find((t2) => t2.id === id);
  const mainTasks = MAIN_STEPS.map((id) => byId(id)).filter(Boolean);
  const exTasks = EXCEPTION_IDS.filter((id) => curHits.includes(id)).map((id) => byId(id)).filter(Boolean);
  const otherTasks = tasks.filter((t2) => !MAIN_STEPS.includes(t2.id) && !EXCEPTION_IDS.includes(t2.id));
  const fMatch = (t2) => (t2.title + t2.note).includes(filter.trim());
  const otherVisible = otherTasks.filter(fMatch);
  const taskBtn = (item) => <Hint key={item.id} text={item.note}><button className={"cdemand-task" + (c.id === item.id ? " selected" : "")} onClick={() => { dispatch({ type: "select", id: item.id }); setTab("task"); }}><small>{item.group === "partner" ? "伙伴主档" : item.group === "import" ? "导入核对" : "需求办理"}</small><strong>{item.title}</strong><span>{queueStatus(state.cases[item.id])}</span></button></Hint>;

  // 「本步 → 下一步」：任务状态只说卡在哪，还要告诉人现在点哪里、谁接手。
  // 这里只给「打开本步办理」的入口；真正提交仍要过查阅与效力确认两道门，不绕过岗位准入。
  // 授权已到期的，明确写「现在办不了」，不拿一个点了会被拒的按钮当引导。
  const nextStep = (() => {
    const act = key => {
      const a = actions[key];
      const owner = roles.find((r) => r.id === a.role)?.label || a.role;
      return {key, label: a.label, owner, mine: c.role === a.role};
    };
    if (c.unknown) return {title: '原回执还没查清', text: '只按原请求号查询，不重发、不换号、不改这次输入。', action: null, panel: 'unknown', cta: '查询原请求号'};
    if (!c.sourceComplete) return {title: '完整来源还没齐', text: '缺页或没权限，现在不知道还剩多少能转，不能拿 0 顶替。', action: null};
    if (c.published) return {title: '主档已经发布', text: '读原回执就行；不要重复发布，也不改已经发生的交易。', action: null};
    if (partner) return c.partnerDraft
      ? {title: '伙伴草稿已存', text: '草稿改不了正式主档；要有完整报告和别人独立批准才能发布。', action: act('partnerPublish')}
      : {title: '还没有伙伴草稿', text: '先按原件把身份和用途存成草稿；没有正式档案前不预先造编号。', action: act('partnerCreate')};
    // 导入任务走「先预览」，不是「存草稿」：预览只证明文件读得进来，不等于正式需求。
    if (importing) return c.preview
      ? {title: '预览已经生成', text: '预览只说明文件读得进来，不是正式需求；确认无误后另行走授权。', action: null}
      : {title: '导入还没预览', text: '按固定模板生成预览，逐行看重复和单位冲突；预览不产生正式需求。', action: act('preview')};
    if (c.conversions.some((x) => x.current)) return {title: '已经分批转单', text: `还能转 ${t.remaining} 支；订单确认、工程和信用另有负责人，不随转单一起办完。`, action: act('convert')};
    if (c.demand) {
      const expired = Date.parse(c.sourceAuthorization.until) < Date.parse('2026-10-26T09:00:00+08:00');
      return expired
        ? {title: '转为正式的授权已到期', text: `需求还在、还能转 ${t.remaining} 支，但这张转为正式的授权已到期，现在不能新增转单；等新授权后再办。`, action: null}
        : {title: '需求已经成立', text: `还能转 ${t.remaining} 支；转单只生成订单和订单行，不替客户确认订单。`, action: act('convert')};
    }
    if (c.preview) return {title: '预览已经生成', text: '预览只说明文件读得进来，不是正式需求；先授权，再转单。', action: act('authorize')};
    if (c.draft) return {title: '已有草稿', text: '草稿还不是正式需求；找别人独立看报告并批准后，才能授权。', action: act('authorize')};
    return {title: '还没有内容', text: '先把客户、用途、要多少、什么时候要写清楚，存成草稿。', action: act('create')};
  })();
  // 资料核对照跟着当前任务走：原文是这张单的事实，候选是本步要核的点，不再是同一段固定文本。
  const contrast = partner
    ? {
        src: `伙伴草稿 ${c.partnerDraft ? 'R' + c.partnerDraft.version : '还没保存'} · ${p.name || '名称未填'} · 账期 ${p.paymentTermsDays || '—'} 天`,
        cand: '先核身份原件与适用范围；草稿改不了正式主档，发布不授信用或客户授权'
      }
    : importing
      ? {
          src: `导入文件 ${f.file} · 固定模板 R3 · 重复处理 ${f.duplicatePolicy === 'reject' ? '拒绝重复' : '仅复用内容相同'}`,
          cand: '逐行核有效、无效与两种重复；预览只证明读得进来，不产生正式需求'
        }
      : c.demand
        ? {
            src: `正式需求 ${c.demand.id} · ${c.demand.quantity}${c.demand.uom === 'piece' ? ' 支' : ''} · 来源版本 ${c.demand.revision || '当前版'}`,
            cand: `现在还能转 ${t.remaining} 支；核当前授权是否有效、规格/单位/价政策是否对得上`
          }
        : c.draft
          ? {
              src: `需求草稿 R${c.draft.version} · ${c.draft.content.quantity} 支 · 客户 ${c.draft.content.customer || '还没定'}`,
              cand: '核草稿与真实报告、独立批准是否完全一致；不一致不能授权'
            }
          : {
              src: `客户 ${f.customer || '还没定'} · ${f.quantity || '—'} 支 · 来源 ${f.sourceKey || '没填'}`,
              cand: '先核客户用途与来源版本；拿不准的保留待核，不推算'
            };
  // 交接留档：按「任务 + 第几次办理」建键，办一次记一次，刷新还在；换任务各自独立。
  const lastCommand = c.history.at(-1)?.command || '';
  const stepHandoff = handoffByCommand[lastCommand] || null;
  const stepHandoffKey = 'cdemand:handoff:' + c.id + ':' + c.history.length;
  const [stepHandoffDone, setStepHandoffDone] = useState(() => readChoice(stepHandoffKey));
  useEffect(() => {
    setStepHandoffDone(readChoice(stepHandoffKey));
  }, [stepHandoffKey]);
  if (netOpen) return <div><button className="cdraft-entry-button" onClick={() => setNetOpen(false)}>返回原客户需求与转单工作区</button><details className="cdemand-demo-fold"><summary>算法试算（不写业务数据）</summary><DemandNetLedgerWorkspace /></details></div>;
  if (authorizationOpen) return <div><button className="cdraft-entry-button" onClick={() => setAuthorizationOpen(false)}>返回原客户需求与转单工作区</button><button className="cdraft-entry-button" onClick={() => { setAuthorizationOpen(false); setNetOpen(true); }}>查看独立完整剩余数量数据</button><DemandAuthorizationWorkspace onOpenDraft={() => { setAuthorizationOpen(false); setFullOpen(true); }} /></div>;
  if (partnerOpen) return <div><button className="cdraft-entry-button" onClick={() => setPartnerOpen(false)}>返回原客户需求与转单工作区</button><PartnerDraftWorkspace /></div>;
  if (importOpen) return <div><button className="cdraft-entry-button" onClick={() => setImportOpen(false)}>返回原客户需求与转单工作区</button><DemandImportWorkspace /></div>;
  if (fullOpen) return <div><button className="cdraft-entry-button" onClick={() => setFullOpen(false)}>返回原客户需求与转单工作区</button><DemandDraftWorkspace /></div>;
  return <div className="cdemand-workspace cdemand-compact"><div className="cdemand-main" inert={!!panel}>
  <header className="cdemand-heading"><div><small>销售 / SAL-01 · 客户与需求池</small><h1>客户需求</h1><p className="ui-hint">需求、客户主档、转单和订单承诺，分别完成各自责任。</p></div><DesignTool title="客户需求交付边界"><span className="cdemand-demo">业务工作区 · 本地数据</span><p>任务来源与批准分别按原任务保留。主工作面的 AI 核对建议由 AI 实时生成，采纳由责任岗决定。</p></DesignTool></header>
  <InPageTabs label="客户需求分段" items={[['list','需求列表'],['work','本岗具体任务'],['basis','核对资料与办理全程']]} active={sectab} onChange={setSectab} note="默认先看「需求列表」（全部需求按状态筛，默认选中第一条）；选中一条需求后到「本岗具体任务」办理；核对资料与办理全程各自独立，切换不丢当前选中的需求。"/>
  <section hidden={sectab!=='basis'} className="ui-panel cdemand-basis-customer" aria-label="当前客户需求数据" data-testid="basis-customer-data">
    <header className="ui-panel-head"><h2>当前客户需求数据</h2><span>{lineRow ? ('当前需求行 ' + lineRow.id) : '未选中需求行'}</span></header>
    {lineRow ? <div className="cdemand-basis-grid">
      <div><small>客户</small><strong>{lineRow.customerName || '—'}</strong></div>
      <div><small>客户编码</small><strong>{lineRow.customerCode || '—'}</strong></div>
      <div><small>客户订单号</small><strong>{lineRow.customerOrderNo || '—'}</strong></div>
      <div><small>我方订单号 / 行</small><strong>{lineRow.wfddbh}{lineRow.cx ? (' · 行 ' + lineRow.cx) : ''}</strong></div>
      <div><small>产品</small><strong>{lineRow.productCode} {lineRow.productName}</strong></div>
      <div><small>订货 / 实发 / 未发余量</small><strong>{lineRow.orderedQty} / {lineRow.shippedQty} / {lineRow.remainQty} kg</strong></div>
      <div><small>交期</small><strong>{lineRow.dueDate || '—'}{lineRow.overdue ? ' · 已逾期' : ''}</strong></div>
      <div><small>订单确认</small><strong>{lineRow.confirmState || '未确认'}</strong></div>
    </div> : <p className="cdemand-note">先在「需求列表」选一条需求，再看到这条需求的客户数据与资料。</p>}
    {lineRow && <p className="cdemand-note cdemand-basis-link"><a className="ui-link" href={lineRow?.productCode ? ('#/page/customer-engineering?docId=' + encodeURIComponent(lineRow.productCode)) : '#/page/customer-engineering'}>查看客户工程确认协同 →</a><span>客户确认记录见下方「客户确认记录」</span></p>}
  </section>
  <section hidden={sectab!=='basis'} className="ui-panel" aria-label="五项核对资料">
    <header className="ui-panel-head"><h2>五项核对资料</h2><span>{lineRow ? ('当前需求行 ' + lineRow.id + ' · 共 5 项 · 各自保留原件与核对结果，互不替代') : '未选中需求行 · 先在「需求列表」选一条需求'}</span></header>
    {lineRow ? <div className="cdemand-five data-bound" data-testid="five-checks">
      <div className="cdemand-five-row" data-k="数量核对">
        <div className="cdemand-five-k">数量核对</div>
        <div className="cdemand-five-v"><strong>订货 {lineRow.orderedQty} kg · 实发 {lineRow.shippedQty} kg · 未发余量 {lineRow.remainQty} kg <span className="cdemand-five-badge">已取得</span></strong><small>核对已确认订单的订货量、实发与未发余量；来源不齐时留空，不按 0 计。</small></div>
        <div className="cdemand-five-o"><button type="button" className="ui-link" onClick={() => setNetOpen(true)}>去核对 →</button><button type="button" className="ui-link cdemand-ai-inline" onClick={() => aiForTask('核历史上本客户相关订单变更与剩余数量：列出每笔承诺、已发货、已关闭、剩余；缺源的行留空并标注，不要按 0 计。')}>AI 先核 →</button></div>
      </div>
      <div className="cdemand-five-row" data-k="授权与转单">
        <div className="cdemand-five-k">授权与转单</div>
        <div className="cdemand-five-v"><strong>{lineRow.confirmState || '未确认'} · 需求行 {lineRow.wfddbh}{lineRow.cx ? (' · 行 ' + lineRow.cx) : ''} <span className="cdemand-five-badge">暂无可核原件</span></strong><small>核对原件和报告，领导独立批准后，把需求草稿转成正式需求。</small></div>
        <div className="cdemand-five-o"><button type="button" className="ui-link" onClick={() => setAuthorizationOpen(true)}>去核对 →</button><button type="button" className="ui-link cdemand-ai-inline" onClick={() => aiForTask('核本次转单原件：授权书、检查报告、独立批准是否齐套且在有效期；缺哪份、由谁补、能否先转。')}>AI 先核 →</button></div>
      </div>
      <div className="cdemand-five-row" data-k="客户资料">
        <div className="cdemand-five-k">客户资料</div>
        <div className="cdemand-five-v"><strong>{lineRow.customerName || '未取得客户'} · 客户编码 {lineRow.customerCode || '—'} · 客户订单号 {lineRow.customerOrderNo || '—'} <span className="cdemand-five-badge">{lineRow.customerName ? '客户资料在档' : '尚未取得客户'}</span></strong><small>新建或修改客户信息（角色、币种、账期），保留原记录，改动另行批准。</small></div>
        <div className="cdemand-five-o"><button type="button" className="ui-link" onClick={() => setPartnerOpen(true)}>去维护 →</button><button type="button" className="ui-link cdemand-ai-inline" onClick={() => aiForTask('比对客户主档与本次拟改字段（角色、币种、账期），列出差异、需另行批准项，以及会影响到哪些下游单据。')}>AI 先核 →</button></div>
      </div>
      <div className="cdemand-five-row" data-k="文件预览">
        <div className="cdemand-five-k">文件预览</div>
        <div className="cdemand-five-v"><strong>{lineRow.productCode} {lineRow.productName} · 交期 {lineRow.dueDate || '—'}{lineRow.overdue ? ' · 已逾期' : ''} <span className="cdemand-five-badge">尚未启用</span></strong><small>预览导入的表格，检查全部行、重复和单位冲突，再回看全部页。</small></div>
        <div className="cdemand-five-o"><button type="button" className="ui-link" onClick={() => setImportOpen(true)}>去检查 →</button><button type="button" className="ui-link cdemand-ai-inline" onClick={() => aiForTask('检查这份导入表：总行数、重复行、单位冲突、缺列与格式异常，逐项列出位置，不要替我改数。')}>AI 先核 →</button></div>
      </div>
      <div className="cdemand-five-row" data-k="需求草稿">
        <div className="cdemand-five-k">需求草稿</div>
        <div className="cdemand-five-v"><strong>{task.title} · 订货 {lineRow.orderedQty} kg · 未发 {lineRow.remainQty} kg{lineRow.overdue ? (' · 已逾期 ' + (picked?.overdueDays || 0) + ' 天') : ''} <span className="cdemand-five-badge">暂无草稿</span></strong><small>新建一份需求草稿，填用途、来源和数量；本页原有任务和记录保留。</small></div>
        <div className="cdemand-five-o"><button type="button" className="ui-link" onClick={() => setFullOpen(true)}>去起草 →</button><button type="button" className="ui-link cdemand-ai-inline" onClick={() => aiForTask('按客户用途、来源和数量起草需求草稿要点，标出待确认项；草稿不等于正式需求。')}>AI 先核 →</button></div>
      </div>
    </div> : <p className="cdemand-note">先在「需求列表」选一条需求，五项核对会挂到这条需求的数据上。</p>}
    <p className="cdemand-note cdemand-ai-hint">每项的「AI 先核」会先把零碎核对跑一遍：对数、查缺件、比对字段、查重复与单位冲突；结论由你采纳，转单、维护主档与批准仍由责任岗办理。</p></section>
  <p className="cdemand-note">当前办理岗位：{roles.find((r) => r.id === c.role)?.label}。主档用途不代替信用、客户授权或供应资格。</p><DesignTool title="客户需求岗位验证"><div className="cdemand-toolbar"><label className="cdemand-field">当前责任<select value={c.role} onChange={(e) => dispatch({ type: "role", id: e.target.value })}>{roles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select></label><p><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>切换当前责任不授真实权限；主档角色不等信用、客户授权或供应资格。</p></div></DesignTool>
  <section hidden={sectab!=='basis'} className="ui-panel cdemand-doclink" aria-label="体系文件去向"><p className="cdemand-note">企业计量与质量体系文件在「文件与审阅」域办理，本域不重复展示。</p><a className="ui-link" href="#/page/document-review">去文件与审阅 →</a></section>
  <section hidden={sectab!=='basis'} className="ui-panel" aria-label="客户确认记录" data-testid="customer-confirm-records">
    <div className="ui-panel-head"><h2>客户确认记录</h2><span>{lineRow ? ('当前需求行 ' + lineRow.id) : (pickedId ? '读取中…' : '未选中需求行')}</span></div>
    <p className="ui-hint">只读展示与当前需求单关联的确认事实（订单确认 + 客户工程资料确认）；确认以订单域 / 客户工程确认域为准，本域不产生确认动作。</p>
    {!lineRow ? <p className="cdemand-note">先在「需求列表」选一行，再看该需求的确认记录。</p> : <div className="ui-table-wrap"><table className="ui-table"><thead><tr><th>我方订单号</th><th>客户订单号</th><th>客户</th><th>产品</th><th>交期</th><th>订单确认</th><th>客户工程资料确认</th><th>来源</th></tr></thead><tbody>
      <tr><td data-label="我方订单号">{lineRow.wfddbh}</td><td data-label="客户订单号">{lineRow.customerOrderNo || '—'}</td><td data-label="客户">{lineRow.customerName || '—'}</td><td data-label="产品">{lineRow.productCode} {lineRow.productName}</td><td data-label="交期">{lineRow.dueDate || '—'}</td><td data-label="订单确认">已确认（本池只含已确认订单行）</td><td data-label="客户工程资料确认">{engDoc.loading ? '读取中…' : engDoc.error ? ('读取失败：' + engDoc.error) : engDoc.item ? ('已走 ' + (engDoc.item.stepsDone ?? 0) + '/10 步' + (engDoc.item.lastAction ? (' · 最近：' + engDoc.item.lastAction) : '') + (engDoc.item.complete ? ' · 链路完成' : '')) : '资料在库，未走确认链路'}</td><td data-label="来源">订单确认=订单头确认状态；工程资料=客户产品资料</td></tr>
    </tbody></table></div>}
    <p className="cdemand-note"><a className="ui-link" href={lineRow?.productCode ? ('#/page/customer-engineering?docId=' + encodeURIComponent(lineRow.productCode)) : '#/page/customer-engineering'}>查看客户工程确认协同 →</a></p>
  </section>
  <div hidden={sectab!=='basis'} className="ui-panel"><div className="ui-panel-head"><h2>办理全程与岗位职责</h2></div><section className="surface cdemand-route"><Hint text="五步走完才算办成：① 确认客户和需求 → ② 整理资料存草稿 → ③ 找人批准 → ④ 分批转成订单 → ⑤ 交给订单岗。客户资料（伙伴主档）是前面的准备。"><button className="cdemand-route-heading" onClick={() => setPanel("journey")}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M5 3h9M5 8h9M5 13h9M2.2 3l.6.6 1-1M2.2 8l.6.6 1-1M2.2 13l.6.6 1-1"/></svg><span><strong>办理前，先看完整路线</strong><small>每步做什么、谁接手、什么才算完成</small></span></button></Hint><div className="cdemand-route-steps">{route.map((r, i) => <Hint key={r.title} text={r.before + " " + r.after}><button onClick={() => {
    setStep(i);
    setPanel("step");
  }}><span>{i + 1}</span>{r.title}</button></Hint>)}</div></section></div>
  <div hidden={sectab!=='list'}><DemandList selected={pickedId} onSelect={(id)=>{ setPickedId(id); }} onWork={(id)=>{ setPickedId(id); setTaskGroup('demand'); setSectab('work'); }} onBasis={(id)=>{ setPickedId(id); setSectab('basis'); }} search={demandSearch} onSearch={setDemandSearch}/></div>
  <div hidden={sectab!=='work'} className="cdemand-layout"><aside className="surface cdemand-queue"><h2>本岗具体任务</h2><p role="status" className="cdemand-note">{conv.loading?'读取系统待办…':conv.error?('待办读取失败：'+conv.error)
              :`转换类待办 ${conv.total} 条 · 下方 ${tasks.length} 项是业务动作清单，不是具体单据；真实需求在「需求列表」页签，先选一条需求再办理`}</p><label className="cdemand-field">查找任务<input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="客户、用途或异常" /></label><div className="cdemand-task-filters" role="group" aria-label="按任务类型筛选">{[["all","全部"],["demand","需求办理"],["import","导入核对"],["partner","伙伴主档"]].map(([id,label])=><button type="button" key={id} aria-pressed={taskGroup===id} onClick={()=>setTaskGroup(id)}>{label}</button>)}</div><p role="status">显示 {visibleTasks.length} 项业务动作{visibleTasks.length===0?"，请更换筛选条件。":"（点开是按该动作办理，不是某一具体单据）"}</p>{taskGroup === "all" || taskGroup === "demand" ? <>
      <p className="cdemand-note cdemand-task-layer" data-testid="task-layer-note">主线 3 步 · 当前下一步由本地对照样例推导，只作界面指引、不是系统判定</p>
      {mainTasks.map((item, i) => <div className={"cdemand-main-step" + (item.id === curNext ? " is-current" : "")} key={item.id}><span className="cdemand-main-step-no">{i + 1}</span>{taskBtn(item)}{item.id === curNext && <small className="cdemand-main-step-tag">界面指引 · 当前步</small>}</div>)}
      {exTasks.length > 0 && <div className="cdemand-task-exc" data-testid="task-exceptions"><p className="cdemand-note">需先处理的异常（命中才显示）</p>{exTasks.map(taskBtn)}</div>}
    </> : null}
    <details className="cdemand-task-other" data-testid="task-other" open={taskGroup === 'all'}><summary>其它办理（独立入口，与当前需求无关）</summary>{otherVisible.map(taskBtn)}</details></aside>
  <div className="cdemand-content"><section className="surface cdemand-object"><p className="cdemand-objectline" data-testid="demand-objectline">{lineRow ? `${lineRow.id} · ${lineRow.customerName || "客户未取得"} · ${lineRow.productCode} ${lineRow.productName || ""} · ${lineRow.orderedQty} ${lineRow.dueDate ? ("· 交期 " + lineRow.dueDate) : ""}` : (picked ? `${picked.id} · ${picked.customerName || "客户未取得"} · ${picked.productCode} · 订货 ${picked.quantity} kg` : "先在「需求列表」选一条需求")} · 状态 {queueStatus(c)} · 下一步 {byId(curNext)?.title || ""}</p><div className="cdemand-title"><div><small>A法人 / 一厂</small><h2>{task.title}</h2></div>{open("source", "核本次来源与条件", "完整原需求修订、全部正反转单与关闭行，当前权限/源授权/报告/批准分别核，列表一页不冒完整来源。")}</div><div className="cdemand-facts"><Fact label="客户订单号">{picked ? (picked.orderNo || "该组无客户单号") : partner ? p.name : "未选择需求"}<small>{picked ? `产品 ${picked.productCode || "—"} · ${picked.orderCount || 0} 张订单与需求` : partner ? p.code : "在「需求列表」选一行，或点「用这条需求去办理」"}</small></Fact><Fact label={partner ? "当前正式主档" : "已派工 / 可转"}>{partner ? c.partner ? "账期 " + c.partner.paymentTermsDays + " 天" : "尚无正式伙伴" : picked ? `${picked.allocatedQty} / ${picked.allocatedRemain} ${picked.unit || "kg"}` : "—"}<small>{partner ? c.partner?.id || "保存草稿不先造正式ID" : picked ? `${picked.allocationCount || 0} 条派工记录` : "未选订单时不显示数量"}</small></Fact><Fact label={partner ? "变更草稿" : "需求量"}>{partner ? c.partnerDraft ? "修订 " + c.partnerDraft.version : "尚未保存" : picked ? `${picked.quantity} ${picked.unit || "kg"}` : "—"}<small>{partner ? "原批准只适用其固定内容" : picked ? `交期 ${picked.dueDate || "—"}${picked.overdueDays > 0 ? ` · 逾期 ${picked.overdueDays} 天` : ""}` : "数据来自现有订单行聚合"}</small></Fact><Fact label="当前任务状态">{queueStatus(c)}<small>{c.unknown ? "原签收未确定，当前可转量未知；只查原key" : c.sourceComplete ? "来源已具备原件，仍须本轮复核" : "来源缺页/无权，不能补0"}</small></Fact></div></section>
  <div className="cdemand-ai-entry" data-testid="ai-entry-row"><button type="button" className="button secondary" onClick={() => aiForTask(partner ? "核对伙伴身份与用途差异，列出需补的资料与需另行批准项；不替我提交。" : curNext === "draft" ? "核对本次需求草稿的客户、用途、数量与来源版本，列出缺项；不要替我提交。" : curNext === "authorize" ? "核对转单授权原件、报告与独立批准是否齐套且在有效期；缺哪份、由谁补。" : curNext === "missing" ? "核对完整转换来源还缺哪些页与哪些行，未知不作 0。" : curNext === "unknown" ? "按原请求号核对这条转单是否已有回执，不重复提交。" : "核对当前需求可转剩余量、原转单与关闭事实，列出冲突与待核准项。")}>✦ 先让 AI 核这项</button><small className="cdemand-ai-entry-note">AI 只帮核对、给建议，不替你办、不写业务数据</small></div>
  <div className="cdemand-next" role="status"><div><small>本步 · {queueStatus(c)}</small><strong>{nextStep.title}</strong><p>{nextStep.text}</p></div>{nextStep.panel === "unknown" ? <button type="button" className="button" onClick={() => setPanel("unknown")}>{nextStep.cta}</button> : nextStep.action ? (nextStep.action.mine ? <button type="button" className="button" onClick={() => { setSelectedAction(nextStep.action.key); setPanel("action"); }}>去办：{nextStep.action.label}</button> : <span className="cdemand-next-role">这一步由「{nextStep.action.owner}」办</span>) : null}</div>
  <details className="cdemand-ai ai-block" ref={aiRef}><summary><span className="cdemand-ai-icon" aria-hidden="true">✦</span><span className="cdemand-ai-title"><strong>{partner ? "AI 伙伴资料助手" : "AI 需求助手"}</strong><small>{partner ? "梳理身份与用途，辅助主数据核对" : "梳理条件，辅助销售核对"}</small></span><span className="cdemand-ai-badge">交互对照</span></summary><div className="cdemand-ai-body"><p className="cdemand-ai-context"><strong>本次关注</strong><span>{c.unknown ? "原转单回执待核，请保留原请求号查询，不能重复转单。" : !c.sourceComplete ? "来源不完整，先核全部原转换和关闭事实，不推算剩余数量。" : c.role === "reader" ? "当前为只读岗位；核原记录，不代其他岗位办理。" : partner ? "伙伴资料由主数据岗位核原身份和草稿；发布不授信用或客户授权。" : importing ? "先核固定文件、模板和逐行结果；预览不产生正式需求。" : c.demand ? "核正式需求、剩余数量和当前授权；转单不等订单确认。" : c.draft ? "核当前草稿及对应报告、独立批准；草稿不等正式需求。" : "核客户用途与原来源，整理草稿；未知内容保留待核。"}</span></p><ol><li><strong>确认资料范围：</strong>{partner ? "核对伙伴身份、申请用途和来源资料。" : "核对本次客户、用途、需求量和来源版本。"}</li><li><strong>查看候选与依据：</strong>{partner ? "对照伙伴原件与草稿；来源不足时保留待核。" : "对照原文和建议；来源不足时保留待核，不把对照写成当前需求。"}</li><li><strong>人工决定：</strong>{partner ? "由主数据责任岗核原件；草稿、批准和发布分别办理。" : "由对应责任岗核对原件；授权、转单和订单承接分别办理。"}</li></ol><details className="cdemand-ai-sample"><summary>查看资料核对照</summary><p>对照当前任务的资料原文与候选处理方式；对照不替代本页办理。</p><DemandAiExampleChoice key={c.id} taskKey={c.id} partner={partner} roleLabel={aiRoleName} src={contrast.src} cand={contrast.cand} /></details><div className="cdemand-ai-foot">
              <label className="ai-review-prompt-label">告诉 AI 你要核对什么（可改）
                <textarea className="ai-review-prompt" rows="3" value={aiPromptValue} onChange={(e) => { setAiPrompt(e.target.value); setAiResult(null); }} aria-label="AI 核对提示词"/>
              </label>
              <span className="ai-review-run-row">
                <button type="button" className="ai-review-run" onClick={runAi} disabled={aiBusy}>{aiBusy ? "AI 核对中…" : "执行核对"}</button>
                {aiBusy && <span className="mes-chat-typing ai-review-typing" aria-hidden="true"><i/><i/><i/></span>}
              </span>
            </div>
            {aiResult && <><div className="cdemand-ai-result" role="status"><strong>本次核对结果 · {aiScope}</strong><p>{aiResult}</p></div><div className="cdemand-ai-decision"><p className={"ai-review-line is-state" + (aiDecision ? (aiDecision.kind === "adopt" ? " is-done" : " is-rejected") : "")} role="status"><span>处理状态</span><b>{aiStateText}</b></p>{aiReadOnly ? <p className="cdemand-ai-readonly">当前为只读岗位，只能查阅核对结论；采纳、退回与转交请由对应责任岗操作。</p> : aiDecision ? <button type="button" className="ai-review-undo" onClick={undoAi}>撤销本次{aiDecision.kind === "adopt" ? "采纳" : "退回"}</button> : aiHandoff ? <p className="cdemand-ai-readonly">已在销售协作群生成核对任务，等责任岗处理；这里不再重复派发。</p> : <div className="ai-review-decide"><button type="button" className="is-adopt" onClick={() => decideAi("adopt")}>采纳并记入台账</button><button type="button" className="is-reject" onClick={() => decideAi("reject")}>退回补充</button><button type="button" className="is-handoff" onClick={handoffAi}>转交责任岗核对</button><small>AI 只给建议；采纳只确认核对结论并留档，授权与转单仍按本页动作另办。</small></div>}</div></>}
            <p className="cdemand-ai-foot">来源或读取权限变化时，请重新核对原件。</p></div></details>
  {c.unknown && <section className="surface cdemand-unknown"><h2>原转单回执未知</h2><p>{c.unknown.key} / {c.unknown.input}</p>{open("unknown", "只查询原请求号", "未知不等未执行；保持原需求、原订单与120支输入，不重发或换key。")}</section>}
  {!c.sourceComplete && <p className="cdemand-block">完整转换/关闭来源未齐，现在不知道还剩多少能转；不能只看首屏或空列表就判断可以转。</p>}
  {/* X15 抽屉化（B101 · 方案 §2.2）：三子页签 nav 撤除，默认只显「本次办理」；「来源与净额度」「原结果与后继」改按需抽屉（复用既有 Detail panel 机制） */}
  <p className="cdemand-drawer-row" data-testid="cdemand-drawer-row">{open("ledger", "来源与净额度", "原修订、正反转换、关闭与现授权各自保留；不把原量与转单量重复相加。")}{open("history", "原结果与后继", "查看原输入与实际结果；已发生事实不覆盖，订单确认等后继另办。")}</p>
  <section className="surface cdemand-editor">
   {partner ? <><h2>伙伴身份与受控变更</h2><p>商业主数据岗维护身份，原主档与本次草稿并排核；角色启用不替代信用或客户工程授权。</p><div className="cdemand-form">{field("伙伴代码", "code", true)}{field("伙伴法定/业务名称", "name", true)}{field("税务标识（可未提供）", "taxNo", true)}{field("已启用结算币种", "currencyCode", true)}{field("付款账期（天；真实0合法）", "paymentTermsDays", true)}{field("申请生效时刻（含时区）", "effectiveAt", true)}{field("业务日", "businessDate", true)}{field("本次维护原因", "reason", true)}</div><div className="cdemand-roles">{[["customerEnabled", "客户用途"], ["supplierEnabled", "供应商用途"], ["subcontractorEnabled", "委外用途"]].map(([key, label]) => <label key={key}><input type="checkbox" checked={p[key]} disabled={c.role === "reader"} onChange={(e) => pedit({ [key]: e.target.checked })} />{label}</label>)}</div><p className="cdemand-note">至少一种用途。启用供应商不等质量资质通过；客户用途不授客户代表授权，账期也不增加信用额度。原合同/旧交易继续引用原条款。</p><div className="cdemand-compare"><Fact label="原单式主档">{c.partner ? c.partner.paymentTermsDays + "天 / 版本" + c.partner.version : "不存在，不能预先造正式身份"}</Fact><Fact label="当前草稿意图">{c.partnerDraft?.target ? "修订 · 改的是现有档案 " + c.partnerDraft.target.id : "新建 · 还没有目标档案"}<small>{c.partnerDraft ? "草稿版" + c.partnerDraft.version : "待保存"}</small></Fact></div><div className="cdemand-actions">{actionButton("partnerCreate")}{actionButton("partnerRevise")}{actionButton("partnerPublish")}</div></> : importing ? <><h2>固定文件与逐行导入预览</h2><p>本机没有可用的导入文件记录（demand_request 及其版本表当前 0 行），所以这里不列任何样例文件。真实导入需先在源系统导出文件并上传，预览不产生正式需求或订单。</p><div className="cdemand-form">{pick("来源文件及摘要绑定", "file", [["", "尚无可选文件（无上传记录）"]])}{pick("相同来源键处理策略", "duplicatePolicy", [["reject", "拒绝重复（reject）"], ["reuse_identical", "仅复用内容相同（reuse_identical）"]])}</div>{actionButton("preview")}{c.preview && <><div className="cdemand-title"><h3>冻结预览 {c.preview.previewBatchId}</h3><span>{c.preview.hasMore ? "还有未读页，不能冒全量核齐" : "本批两页已读，仍非正式单"}</span></div><div className="cdemand-table-wrap"><table><thead><tr><th>源行身份</th><th>实际状态</th><th>错误及责任</th></tr></thead><tbody>{c.preview.validationRows.slice(c.previewPage * 2, c.previewPage * 2 + 2).map((row) => <tr key={row.sourceRowKey}><td><button type="button" className="cdemand-preview-row" aria-pressed={previewRow === row.sourceRowKey} onClick={() => setPreviewRow(row.sourceRowKey)}>{row.sourceRowKey}</button></td><td>{statusLabels[row.status]}<small>{row.status}</small></td><td>{row.errorCodes.join(" / ") || "无行级错误；不等正式授权"}</td></tr>)}</tbody></table></div>{c.preview.validationRows.slice(c.previewPage * 2, c.previewPage * 2 + 2).filter((row) => row.sourceRowKey === previewRow).map((row) => <section className="cdemand-preview-detail" key={row.sourceRowKey} aria-label="导入行详情"><h4>导入行详情 · {row.sourceRowKey}</h4><p>检查状态：{statusLabels[row.status]}</p><p>检查结果：{row.errorCodes.join(" / ") || "无行级错误"}</p><small>这是文件预览，尚未生成正式客户需求。</small></section>)}<div className="cdemand-actions"><button className="button secondary" disabled={c.previewPage === 0} onClick={() => dispatch({ type: "previewFirst" })}>返回前页</button><Hint text="沿同一冻结批次游标读下一页，不能改过滤器后复用旧游标。"><button className="button secondary" disabled={c.previewPage === 1} onClick={() => dispatch({ type: "nextPreview" })}>读取下一冻结页</button></Hint></div></>}</> : <><h2>{c.demand ? "本次分批转单" : "需求完整草稿与授权"}</h2>{!c.demand ? <><div className="cdemand-form">{pick("需求用途", "kind", Object.entries(kinds))}{pick("客户身份（按kind允许暂未定）", "customer", [["", "尚未确定，草稿不造身份"], ...partnerOpts.map(x => [x.code, `${x.name} · ${x.code}`])])}<div className="cdemand-field"><button type="button" className="button secondary" disabled={locked || c.role === "reader"} aria-expanded={customerPicker} onClick={() => setCustomerPicker(v => !v)}>{customerPicker ? "收起客户选择" : "搜索选择客户"}</button>{customerPicker && <section aria-label="选择客户"><label className="cdemand-field">搜索客户<input value={customerSearch} onChange={e => setCustomerSearch(e.target.value)} placeholder="输入名称或编号" /></label>{partnerOpts.filter(x => !customerSearch.trim() || `${x.code}${x.name}`.toLowerCase().includes(customerSearch.trim().toLowerCase())).map(x => <button type="button" key={x.code} className="button secondary" onClick={() => { edit({customer:x.code}); setCustomerPicker(false); }}>{x.name} · {x.code}{x.taxNo ? ` · 税号 ${x.taxNo}` : ""}</button>)}{!partnerOpts.length && <p>客户主档读取中或为空（business_partner 里 customer_enabled=true 共 {partnerTotal} 户）。</p>}<small>来自商业伙伴主档 business_partner（customer_enabled=true 才有）；现有订单行没有客户码，这里选的客户不自动与订单关联。</small></section>}</div>{pick("固定规格版", "spec", picked ? [["", "尚未确定，等待工程补齐"], [picked.productCode || "", `${picked.productCode} · 本次订单产品`]] : [["", "尚未确定，等待工程补齐"]])}{field("需求量（最多六位小数）", "quantity")}{pick("原计量单位", "uom", [["piece", "支 · piece"], ["kg", "千克 · 未具本案例换算依据"]])}{field("申请授权截止（不等获准）", "authorizedUntil")}{field("来源稳定键", "sourceKey")}{field("受控来源系统", "sourceSystem")}{field("业务日", "businessDate")}{field("办理原因", "reason")}</div><p className="cdemand-note">{picked ? `源：客户订单号 ${picked.orderNo || "—"}、产品 ${picked.productCode || "—"}（现有订单行快照，无原件版本链、无草稿政策记录）。` : "未选择订单：来源键、原件与政策均取不到。"}forecast 不生成交付承诺；正式授权需匹配真实报告/批准。</p><div className="cdemand-actions">{actionButton("create")}{actionButton("revise")}{actionButton("authorize")}</div></> : <><div className="cdemand-budget-grid"><Fact label="原需求">{c.demand.quantity}支</Fact><Fact label="净已转（正行−冲销）">{t.converted === null ? "未知" : t.converted + "支"}</Fact><Fact label="已关闭余量">{t.closed === null ? "未知" : t.closed + "支"}</Fact><Fact label="当前净可转">{t.remaining === null ? "未知" : t.remaining + "支"}</Fact></div><div className="cdemand-flow"><div>需求{picked ? `${picked.quantity}${picked.unit || "kg"}` : "—"}</div><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 8h10M9 4l4 4-4 4"/></svg><div>净已转{t.converted ?? "未知"}支</div><span>＋</span><div>关闭{t.closed ?? "未知"}支</div><span>＋</span><div>剩余{t.remaining ?? "未知"}支</div></div><div className="cdemand-form">{field("本次转单量（支）", "convertQuantity")}{pick("必须真实存在的订单", "order", picked ? [["same", `${picked.orderNo || "该组无客户单号"} · 本次所选订单`]] : [["same", "先在「需求列表」选一条需求"]])}{pick("目标订单行", "lineMode", [["existing", "现有订单行未与本组建立映射（需先在订单侧建映射）"], ["new", "同事务返回本次实际新行（不手填未来ID）"]])}{field("本次要求交期", "dueOn")}{pick("价政策固定版", "price", [["PRICE-MY-R4", "现有数据没有价政策表（仅保留代码位）"], ["PRICE-OTHER", "另一价版（无本次采用依据）"]])}</div><p className="cdemand-note">{picked ? `客户订单号 ${picked.orderNo || "—"} / 产品 ${picked.productCode || "—"} / 单位 ${picked.unit || "kg"}；需求量 ${picked.quantity}，已派工 ${picked.allocatedQty}，净可转 ${picked.allocatedRemain}。` : "未选择需求：数量、客户与产品均取不到，请到「需求列表」选一行。"}现有订单行快照没有客户主档、价政策与源授权记录，这三项不作数；授权由可信准备处理，不让用户手填批准号。</p><div className="cdemand-actions">{actionButton("convert")}{open("handoff", "查看转单后谁接手", "本次只是转单来源与真实订单行结果，订单岗还须独立核工程、信用、客户条件及批次商业承诺。")}</div></>}</>}
  </section>
  {(c.error || c.notice) && <p className={c.error ? "cdemand-block" : "cdemand-feedback"} role="status">{c.error || c.notice}</p>}
 </div></div></div>
 {panel && <Detail title={panel === "action" ? actions[selectedAction].label : panel === "result" ? "本步实际结果" : panel === "journey" ? "整件事从头到尾怎么走" : panel === "step" ? route[step].title : panel === "unknown" ? "原请求号查询与恢复" : panel === "ledger" ? "来源与净额度（按需查看）" : panel === "history" ? "原结果与后继（按需查看）" : panel === "handoff" ? "本步完成之后，谁接手" : "本次来源、版本与准入边界"} close={close}>
 {panel === "journey" && <>{route.map((r, i) => <section className="cdemand-route-detail" key={r.title}><h3>{i + 1}. {r.title}</h3><p>{r.before}</p><p className="cdemand-note">{r.after}</p></section>)}<p>另外，伙伴主档（客户、供应商档案）是这条线前面的小事：先存草稿，再出正式报告并独立批准，然后发布，发布后身份才能用；发布不会顺带给信用额度、供应资格或客户工程代表权。</p></>}
 {panel === "step" && <><p>{route[step].before}</p><p className="cdemand-note">{route[step].after}</p><button className="button secondary" onClick={() => setPanel("journey")}>展开完整路线</button></>}
 {panel === "source" && <><dl className="cdemand-source"><dt>本次范围</dt><dd>{picked ? `客户订单号 ${picked.orderNo || "—"} / 产品 ${picked.productCode || "—"}；` : ""}当前岗位、对象、字段目的逐项核。</dd><dt>需求/伙伴</dt><dd>{c.demand?.id || c.draft?.id || c.partnerDraft?.id || "首次草稿尚未出生；不填未来ID"}</dd><dt>原版本</dt><dd>{c.demand?.revision || c.draft?.version || c.partnerDraft?.version || "尚无版本；不伪0/1"}</dd><dt>完整事实</dt><dd>{c.sourceComplete ? "本任务全部所需独立指定原件已准备" : "缺全转换/关闭事实或来源权限，不能判剩余数量"}</dd><dt>批准</dt><dd>{c.approval?.approvalId || "此任务没有草稿正式生效批准"}；源授权与信用另由可信准备核</dd><dt>源效力</dt><dd>complete/本轮查阅不是执行许可；原Schema current source executionAuthorized=false。</dd><dt>准确入口</dt><dd>5项需求interactive_main＋3项伙伴interactive_subtask；原logical未声明具体渠道，不自推触摸/移动全端许可。</dd></dl><p>业务输入不允许手填完整source/guard/已批准字段；核对只展示本任务可读展示。原结果中的DocRef/摘要/UUID均作合成标签，不能直接作为服务请求。</p></>}
 {panel === "unknown" && <><p>{c.unknown?.key}</p><p>{c.unknown?.input}</p><p>查询仍未知时留原key、原意图和120支，不再增加转换或换批重做。</p><button className="button" onClick={() => dispatch({ type: "query" })}>查询原签收</button><p role="status">已查{c.unknown?.queryCount || 0}次 / {c.notice || "尚无新的确定回执"}</p></>}
  {panel === "ledger" && <><h2>原事实与当前判断分开读</h2><div className="cdemand-compare"><Fact label="来源完整性">{c.sourceComplete ? "本案例完整原件已准备" : "当前来源缺页/无权"}<small>complete不授执行权，当前权限与新不利变化另核。</small></Fact><Fact label="法律主体与业务工厂">A法人 / 一厂<small>集团归账不合并法律身份；伙伴不是员工身份。</small></Fact></div>{!partner && <><h3>全部转换行与关闭</h3><div className="cdemand-table-wrap"><table><thead><tr><th>原事实</th><th>量 / 单位</th><th>关联与效力</th></tr></thead><tbody>{c.conversions.map((x) => <tr key={x.id}><td>{x.id}</td><td>{x.quantity}支</td><td>{x.reversesId ? "冲销原行 " + x.reversesId : "正向转换；不冒订单确认"}</td></tr>)}<tr><td>原关闭事实</td><td>{c.sourceComplete ? c.closedQuantity + "支" : "未知"}</td><td>只关闭原未发生余量，不是发货</td></tr></tbody></table></div><p>净可转 = 原需求 − 全部正转 + 原冲销 − 净关闭。原300与已转量不能直接相加当需求；有unknown/缺页先恢复原来源，不凭空归零。</p></>}<h3>真实原报告与独立批准</h3>{c.approval ? <dl className="cdemand-source"><dt>原修订</dt><dd>{c.approval.draftVersion}</dd><dt>完整报告</dt><dd>{c.approval.reportId}</dd><dt>当时依据的资料</dt><dd>{c.approval.dependency}</dd><dt>独立批准</dt><dd>{c.approval.approvalId} / {c.approval.independentActor}</dd></dl> : <p className="cdemand-note">本任务没有当前完整草稿的独立批准，不伪造“已审核”。可编辑和保存草稿；正式授权/发布需后续准确报告与批准。</p>}<p>旧批准读权不授今天执行。伙伴角色、客户授权、信用、工程规格和正式承诺分别适用，不能一处“通过”解除所有限制。</p></>}
  {panel === "history" && <><h2>本任务原结果与接力</h2><p>每条记录保本次原输入和实际结果。草稿、预览、需求成立、转单与主档发布的效力不同。</p>{c.history.length ? c.history.map((h, i) => <article className="cdemand-history" key={h.key}><div className="cdemand-title"><h3>{i + 1}. {h.command}</h3><small>{h.key}</small></div>{h.command === "demand.convertToOrder" && <><dl className="cdemand-source"><dt>本次转入数量</dt><dd>{h.input?.conversionQuantity?.value ?? "待核"} {picked?.unit || "单位待核"}</dd><dt>接收订单与订单行</dt><dd>{h.result?.orderId ?? "待核"} / {h.result?.orderLineId ?? "待核"}</dd><dt>本次转单后净剩余</dt><dd>{h.result?.remainingDemandQuantity?.value ?? "待核"} {picked?.unit || "单位待核"}</dd></dl><p>这是该次原结果；订单确认和后续办理另核。</p></>}{h.command === "demand.convertToOrder" ? <details><summary>查看本次原输入与完整结果</summary><div className="cdemand-compare"><div><h4>本次原输入展示</h4><pre>{JSON.stringify(h.input, null, 2)}</pre></div><div><h4>原结果展示</h4><pre>{JSON.stringify(h.result, null, 2)}</pre></div></div></details> : <div className="cdemand-compare"><div><h4>本次原输入展示</h4><pre>{JSON.stringify(h.input, null, 2)}</pre></div><div><h4>原结果展示</h4><pre>{JSON.stringify(h.result, null, 2)}</pre></div></div>}</article>) : <p>尚无本任务新办理结果；既有原件不会被冒成本轮新动作。</p>}{open("handoff", "查看后继责任", "转单不确认订单，伙伴发布不授信用/客户授权；各自带原对象/范围/结果交接。")}</>}
 {panel === "handoff" && <><h3>转单之后：订单岗</h3><p>带着新建的订单和订单行、原需求的版本、数量单位和剩余额度过去，继续核对工程、信用、客户条件和批次承诺。这里不会替客户确认订单，也不生成发货单或排产。</p><h3>主档之后：专项责任岗</h3><p>伙伴身份启用，不等于给了信用额度、客户签约权、供应商质量资格或工程确认。以前的交易还按原来的条款走；这次发布档案不会改动历史记录。</p></>}
 {panel === "action" && <><p>{actions[selectedAction].note}</p><div className="cdemand-confirm"><h3>先核本次前提</h3><p>当前办理岗位：{roles.find((r) => r.id === c.role)?.label}；原修订/范围或输入变化，旧查阅确认不复用。</p><label className="cdemand-check"><input type="checkbox" checked={c.read} onChange={(e) => dispatch({ type: "read", value: e.target.checked })} />本轮已查完整原源及当前条件（只表示查阅，不生成批准）</label><label className="cdemand-check"><input type="checkbox" checked={c.confirmation?.action === selectedAction} onChange={(e) => dispatch({ type: "confirm", action: selectedAction, value: e.target.checked })} />已理解本动作有限实际效力与后继职责</label><p className={issue(c, selectedAction) ? "cdemand-block" : "cdemand-ready"}>{issue(c, selectedAction).replace("当前责任无此动作；实际仍须服务端岗位/对象/字段目的准入。", "当前岗位不能办理此步骤，请交对应责任岗核对。") || "当前办理条件齐备，请核对本次内容后提交。"}</p><Hint text="仅执行当前准确动作的业务资料分支，不串联自动审批/订单确认。"><button className="button" onClick={() => {
    dispatch({ type: selectedAction });
    runCommand(selectedAction);
    setPanel("result");
  }}>{actions[selectedAction].label}</button></Hint></div></>}
 {panel === "result" && <><div className="cdemand-command-result" role="status"><h3>命令实际返回（{cmdResult ? cmdResult.commandCode : "尚未调用"}）</h3>{cmdBusy && <p className="cdemand-note">正在调用后端命令…</p>}{!cmdBusy && !cmdResult && <p className="cdemand-note">这一步还没提交过；下方是本页原有的本地结果。</p>}{!cmdBusy && cmdResult && cmdResult.state === "ok" && <><p className="cdemand-ready">HTTP {cmdResult.httpStatus} · 命令已受理</p><dl className="cdemand-source"><div><dt>命令</dt><dd>{cmdResult.commandCode}</dd></div><div><dt>draftId</dt><dd>{(cmdResult.body.response?.draftContent?.draftId) || (cmdResult.body.response?.nativeResponse?.formalDemandRef) || "—"}</dd></div><div><dt>draftRevisionId</dt><dd>{cmdResult.body.response?.draftContent?.draftRevisionId || "—"}</dd></div><div><dt>orderRef（仅转单）</dt><dd>{cmdResult.body.response?.nativeResponse?.orderRef || "—"}</dd></div><div><dt>persisted</dt><dd>{String(cmdResult.body.response?.nativeResponse?.persisted)}</dd></div><div><dt>contentDigest</dt><dd>{String(cmdResult.body.response?.draftContent?.contentDigest || "").slice(0, 16) || "—"}</dd></div></dl>{cmdResult.body.response?.diagnostic && <p className="cdemand-block">命令诊断：{String(cmdResult.body.response.diagnostic.code || "")} · {String(cmdResult.body.response.diagnostic.message || "")}</p>}</>}{!cmdBusy && cmdResult && cmdResult.state === "error" && <><p className="cdemand-block">HTTP {cmdResult.httpStatus} · {cmdResult.body.code || "未知错误"}</p><p className="cdemand-note">{String(cmdResult.body.message || "")}</p></>}</div><h3>{c.error ? "本步未产生业务效果" : "本步结果已保留"}</h3><p className={c.error ? "cdemand-block" : "cdemand-ready"}>{c.error || c.notice}</p>{!c.error && c.history.at(-1) && <>{c.history.at(-1).command === "demand.convertToOrder" && <><h4>本次转单与后继</h4><dl className="cdemand-source"><dt>本次转入数量</dt><dd>{c.history.at(-1).input?.conversionQuantity?.value ?? "待核"} {picked?.unit || "单位待核"}</dd><dt>接收订单</dt><dd>{c.history.at(-1).result?.orderId ?? "待核"}</dd><dt>接收订单行</dt><dd>{c.history.at(-1).result?.orderLineId ?? "待核"}</dd><dt>本次后需求净剩余</dt><dd>{c.history.at(-1).result?.remainingDemandQuantity?.value ?? "待核"} {picked?.unit || "单位待核"}</dd></dl><p>订单岗继续核原订单与商业承诺；本次转单不代表订单已确认。</p></>}<details><summary>查看原办理类型与完整结果</summary><p>{c.history.at(-1).command}</p><pre>{JSON.stringify(c.history.at(-1).result, null, 2)}</pre></details></>}{!c.error && stepHandoff && <section className="cdemand-handoff" aria-label="本步交接"><h4>本步办完，带什么交给谁</h4><dl><div><dt>交给</dt><dd>{stepHandoff.to}</dd></div><div><dt>要带</dt><dd><ul>{stepHandoff.what.map((x) => <li key={x}>{x}</li>)}</ul></dd></div><div><dt>边界</dt><dd>{stepHandoff.edge}</dd></div></dl>{stepHandoffDone ? <p className="cdemand-handoff-state" role="status">已交接 · {stepHandoffDone.by} · {stepHandoffDone.at} → {stepHandoff.to}</p> : <button type="button" className="button" onClick={() => { const record = {by: aiRoleName, at: aiStamp(), to: stepHandoff.to, command: lastCommand}; saveChoice(stepHandoffKey, record); setStepHandoffDone(record); }}>记下已交接给{stepHandoff.to.split(' · ')[0]}</button>}<small>交接只记录「这一单已经交给谁」，不等于对方已受理；受理与后续办理在对方工作区各自留痕。</small></section>}<p>缺源/旧批准/不相容时不消费量、不造正式ID。结果未知另沿原key恢复。</p><button className="button secondary" onClick={() => {
    setPanel("history");
  }}>回到任务查看原结果</button></>}
 </Detail>}
 </div>;
}
import { DesignTool } from "../../../components/visualShared/DesignReviewTools.js";
import InPageTabs from '../../../components/visualShared/InPageTabs.js';
import {useDurableState} from '../../../components/visualShared/durableState.js';
import Pager from '../../../components/visualShared/Pager.js';
