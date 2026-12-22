// @ts-nocheck — 视觉稿移植（九十三节）
import LocalOrderLifecycleWorkspace from './LocalOrderLifecycleWorkspace';
import OrderConfirmationPreparationWorkspace from './OrderConfirmationPreparationWorkspace';
import OrderMaterializationWorkspace from './OrderMaterializationWorkspace';
import OrderDraftWorkspace from './OrderDraftWorkspace';
import { createPortal } from "react-dom";
import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, useId } from "react";
import { usePendingOrders } from "./usePendingOrders";
// phosphor-icons 内联替换（视觉稿移植）
const ArrowRight=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>;
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;
const X=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>;
const ListChecks=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 4h1.5M2 8h1.5M2 12h1.5M5.5 4H14M5.5 8H14M5.5 12H14"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;
const Check=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 5"/></svg>;;
import { useWorkspaceReducer, useWorkspaceState } from '../customerDemand/WorkspaceSession';
import { DesignTool } from '../../../components/visualShared/DesignReviewTools';
import Pager from '../../../components/visualShared/Pager';
import {useDurableState} from '../../../components/visualShared/durableState';
import { actions, roles, route as orderRoute, boundaries } from "./orderModel";
import { useOrderBookSummary } from "../orderJourneyVisual/useOrderBookSummary";
import "./salesOrders.css";
import SendToStats from '../../../components/visualShared/SendToStats';
// 2026-12-18 验收复审：删顶部「子链路·本页办理动作」——订单确认 / 分批交付在本页没有对应办理区块
// （本页只读核对现有订单底数与在制订单清单；可办入口收在下方「其他订单办理入口」），
// 留着两个点不动的节点只会让人以为本页能办；只保留上方主链路定位。
let closeOrderTip = null;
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
    closeOrderTip?.();
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    closeOrderTip = close;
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
      if (closeOrderTip === close) closeOrderTip = null;
    };
  }, [open]);
  return <span ref={ref} className={`sorder-hint ${className}`} tabIndex={children.props.disabled ? 0 : void 0} aria-describedby={open ? id : void 0} onMouseEnter={show} onFocus={show} onMouseLeave={() => {
    if (!ref.current?.contains(document.activeElement)) setOpen(false);
  }} onBlur={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }}>{React.cloneElement(children, { "aria-describedby": open ? id : void 0 })}{open && createPortal(<span ref={tipRef} id={id} role="tooltip" className="sorder-tooltip" style={position}>{uiText(text2)}</span>, document.body)}</span>;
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
      const items = [...ref.current.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),summary,[tabindex="0"]')];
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
  return <div className="sorder-detail-layer"><div className="sorder-scrim" aria-hidden="true" onClick={close} /><section className="sorder-detail" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}><header><div><small>订单、批次与商业条款 · 业务资料</small><h2 id={id}>{title}</h2></div><Hint text="保留当前任务与记录，关闭详情返回原位置。"><button type="button" className="sorder-close" aria-label="关闭订单详情" onClick={close}><X size={22} /></button></Hint></header><div className="sorder-detail-body">{children}</div></section></div>;
}
function Fact({ label, children }) {
  return <div className="sorder-fact"><small>{label}</small><strong>{children}</strong></div>;
}
// 2026-12-10 Q22：原来这里写死 6 条假订单（XS-2026-041 客户（未接入主数据） 300 支…），
// 真数据是 page/orderSecondDelivery/list 的 5,369 单未交；清单改由 usePendingOrders 取。
function OrderRegister(){
 const [page,setPage]=useState(1);
 const [keyword,setKeyword]=useState('');
 // 2026-12-21 第十三轮：承接上游带过来的客户名（?customerName=，如 SAL-01 需求 / SAL-02 报价链导航带客户来）
 // 未交订单接口只能按订单号关键字查（服务端不支持按客户名筛）→ 这里只作「上游承接客户」提示展示，不冒充能筛
 const [custFilter,setCustFilter]=useState<string>(()=>{ try { const q=new URLSearchParams((globalThis.location && globalThis.location.hash || '').split('?')[1]||''); return q.get('customerName')||''; } catch { return ''; } });
 const PAGE=12; // 2026-12-21 紧凑化：每页 20→12（20 条×640px 过长）；分页容量与 TableAutoPager 口径说明见下
 // 2026-12-10 Q22：分页/筛选/排序全部下推后端；页面只渲染当前页。
 const [sort,setSort]=useDurableState('sales.order.register.sort.v1',{key:'due',dir:'asc'});
 const sortToApi = sort.key==='no' ? 'order' : sort.key==='open' ? 'pending' : 'due';
 // 说明：未交订单接口只能按订单号关键字查（keyword），按客户名筛服务端不支持 → ?customerName= 只作「承接提示」展示（表明从哪个客户来），不冒充能筛。
 const real = usePendingOrders(page, PAGE, keyword, sortToApi);
 const rows = real.rows;
 const total = real.total;
 const pages = Math.max(1, Math.ceil(total / PAGE));
 const pageNo = Math.min(page, pages);
 const toggleSort=key=>{setSort(current=>current.key===key?{key,dir:current.dir==='asc'?'desc':'asc'}:{key,dir:'asc'});setPage(1);};
 const sortMark=key=>sort.key===key?(sort.dir==='asc'?'▲':'▼'):'';
 const resetFilters=()=>{setKeyword('');setCustFilter('');setPage(1);};
 return <section className="surface sorder-register" aria-label="在制订单清单">
  <header className="sorder-register-head"><div><h2>在制订单清单</h2><p>{real.loading?'正在读取未交订单…':real.error?('未交订单读取失败：'+real.error):('全库 '+total.toLocaleString('zh-CN')+' 单未交（订货量 − 已发量 > 0），来自现有客户订单行按订单号聚合。')}</p></div><span>{real.loading?'…':('共 '+total.toLocaleString('zh-CN')+' 单 · 本页 '+rows.length+' 单')}</span></header>
  <div className="sorder-register-filters"><label className="sorder-register-field">状态<select value="全部" disabled onChange={()=>{}}><option value="全部">全部状态（本清单=未交）</option></select></label>
   <label className="sorder-register-field">查找<input value={keyword} onChange={event=>{setKeyword(event.target.value);setCustFilter('');setPage(1);}} placeholder="按订单号"/></label>
   {custFilter&&<p className="sorder-register-cust">当前客户：<strong>{custFilter}</strong>（本清单只能按订单号查找，暂不能按客户筛选）<button type="button" className="sorder-register-reset" onClick={()=>{setCustFilter('');}}>清除提示</button></p>}
   {keyword.trim()&&<button type="button" className="sorder-register-reset" onClick={resetFilters}>清除筛选</button>}
  </div>
  <div className="sorder-table-wrap"><table data-no-pager><thead><tr><th><button type="button" className={`sorder-sort${sort.key==='no'?' is-on':''}`} aria-sort={sort.key==='no'?(sort.dir==='asc'?'ascending':'descending'):'none'} onClick={()=>toggleSort('no')}>订单号<span aria-hidden="true">{sortMark('no')}</span></button></th><th>客户</th><th>订货量 / 已发</th><th>批次</th><th><button type="button" className={`sorder-sort${sort.key==='due'?' is-on':''}`} aria-sort={sort.key==='due'?(sort.dir==='asc'?'ascending':'descending'):'none'} onClick={()=>toggleSort('due')}>最近交期<span aria-hidden="true">{sortMark('due')}</span></button></th><th><button type="button" className={`sorder-sort${sort.key==='open'?' is-on':''}`} aria-sort={sort.key==='open'?(sort.dir==='asc'?'ascending':'descending'):'none'} onClick={()=>toggleSort('open')}>未交量<span aria-hidden="true">{sortMark('open')}</span></button></th><th>状态</th></tr></thead>
   <tbody>{rows.map(item=><tr key={item.no}><td>{item.no}</td><td>{item.customer}</td><td>{item.qty}</td><td>{item.batches}</td><td>{item.due}</td><td>{item.open.toLocaleString('zh-CN')} kg</td><td>{item.state}</td></tr>)}</tbody></table></div>
  {rows.length?<Pager page={pageNo} pages={pages} total={total} unit="单" size={PAGE} label="订单清单分页" onChange={setPage}/>:<p className="sorder-register-empty" role="status">{real.loading?'读取中…':real.error?('读取失败：'+real.error):'没有符合条件的未交订单。'}{!real.loading&&!real.error&&keyword.trim()&&<button type="button" className="sorder-register-reset" onClick={resetFilters}>清除筛选</button>}</p>}
 </section>;
}
function RealBoundary(){
  const book = useOrderBookSummary();
  const num = (v) => (v === undefined || v === null ? '…' : Number(v).toLocaleString('zh-CN'));
  return <section className="surface sorder-object" aria-label="现有订单口径">
    <div className="sorder-title"><div><small>现有数据口径（真实读数）</small><h2>订单与交付的真实底数</h2></div></div>
    <p>{book === null ? '正在读取现有订单口径……'
      : book.error ? '现有订单口径读取失败，本页不展示订单行。'
      : `销售订单 ${num(book.orders)} 张、明细 ${num(book.lines)} 行、客户 ${num(book.customers)} 个（下单区间 ${book.from} ~ ${book.to}）；现有数据发货侧：发货通知 ${num(book.notices)} 条、实发 ${num(book.execLines)} 行、发货单 ${num(book.noticeHeaders)} 张。`}</p>
    <p className="ui-hint">本系统订单全部是 draft（迁移快照）、明细全部 open —— 库里没有「已确认订单」「已交付批次」这种口径。分批交付这件事在新库还没有承接：没有批次表、没有确认记录、没有交付序列。</p>
    <p className="ui-hint">批准也没有：审批实例 2 行全是迁移占位，业务审批 0 条。所以「形成订单 / 确认批次 / 发布条款」三个需要批准的动作在本系统都办不了，只能保存草稿。</p>
  </section>;
}

export function SalesOrdersDrawer({ onClose }: { onClose: () => void }) {
  return <aside className="sorder-drawer" data-testid="sales-orders-drawer" role="dialog" aria-label="口径与来源">
    <header><strong>口径与来源</strong><button type="button" className="button secondary" onClick={onClose}>关闭</button></header>
    <section>
      <h3>在制订单清单与底数（真实端点）</h3>
      <ul className="sorder-drawer-list">
        <li>在制清单：<code>GET /api/tnet/page/orderSecondDelivery/list</code>（服务端分页 / 查找 / 排序；未交 = 订货量 − 已发量 &gt; 0）</li>
        <li>真实底数：<code>GET /api/tnet/page/order-lifecycle-summary</code>（订单、明细行、客户、发货侧计数）</li>
        <li>口径：<code>sales_order</code> 全部为迁移快照 draft、<code>sales_order_line</code> 全部 open；不把 draft 当已确认订单，不编批次或交付序列。</li>
      </ul>
    </section>
    <section>
      <h3>这页能做什么、不能做什么（{boundaries.length} 条边界）</h3>
      <ol className="sorder-rules">{boundaries.map((b, i) => <li key={i}>{b}</li>)}</ol>
    </section>
    <section>
      <h3>办理路线与岗位</h3>
      {orderRoute.map(([title, what, guard]) => <article key={title}>
        <h4>{title}</h4><p>{what}</p><p className="ui-hint">{guard}</p>
      </article>)}
    </section>
    <section>
      <h3>动作与命令</h3>
      {Object.entries(actions).map(([key, [label, command, role, note]]) => <article key={key}>
        <h4>{label}</h4><p>{note}</p><p className="ui-hint">办理岗位：{role} · 命令 {command}</p>
      </article>)}
    </section>
    <section>
      <h3>时限与数据边界</h3>
      <p>页面不设默认时限或 SLA；无真源一律留空待业务。查阅不代替独立批准。</p>
    </section>
  </aside>;
}

export default function SalesOrdersWorkspace() {
  const [localOrderLifecycleOpen, setLocalOrderLifecycleOpen] = useWorkspaceState("sales.order.local.lifecycle.open.v1", false);
  const [draftReturnToLifecycle, setDraftReturnToLifecycle] = useWorkspaceState("sales.order.draft.return.lifecycle.v1", false);
  const [confirmationPreparationOpen, setConfirmationPreparationOpen] = useWorkspaceState("sales.order.confirmation.open.v1", false);
  const [materializationSourceOpen, setMaterializationSourceOpen] = useWorkspaceState("sales.order.materialization.open.v1", false);
  const [completeOrderDraftOpen, setCompleteOrderDraftOpen] = useWorkspaceState("sales.order.completeDraft.open.v1", false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  if (localOrderLifecycleOpen) return <LocalOrderLifecycleWorkspace onBack={() => setLocalOrderLifecycleOpen(false)} onOpenDraft={() => { setDraftReturnToLifecycle(true); setLocalOrderLifecycleOpen(false); setCompleteOrderDraftOpen(true); }} />;
  if (confirmationPreparationOpen) return <OrderConfirmationPreparationWorkspace onBack={() => { setConfirmationPreparationOpen(false); setMaterializationSourceOpen(true); }} />;
  if (materializationSourceOpen) return <><button className="button secondary" onClick={() => { setMaterializationSourceOpen(false); setCompleteOrderDraftOpen(false); }}>返回原订单任务工作区</button><button className="button secondary" onClick={() => setConfirmationPreparationOpen(true)}>准备订单确认与分批候选</button><OrderMaterializationWorkspace onOpenDraft={() => { setDraftReturnToLifecycle(false); setMaterializationSourceOpen(false); setCompleteOrderDraftOpen(true); }} /></>;
  if (completeOrderDraftOpen) return <><a className="button secondary" href="#workbench">返回岗位工作台</a><button className="button secondary" onClick={() => { setCompleteOrderDraftOpen(false); if (draftReturnToLifecycle) setLocalOrderLifecycleOpen(true); setDraftReturnToLifecycle(false); }}>{draftReturnToLifecycle ? "返回订单与分批办理" : "返回原订单任务工作区"}</button><button className="button secondary" onClick={() => { setDraftReturnToLifecycle(false); setMaterializationSourceOpen(true); }}>查看同稿订单物化来源</button><OrderDraftWorkspace /></>;
  return <div className="sorder-workspace sorder-compact"><div className="sorder-main">
    <header className="sorder-heading"><div><small>销售工作台 · 订单与批次交付</small><h1>订单与批次交付</h1><p className="ui-hint">本页只读核对现有订单底数与在制订单清单；订单确认与分批交付当前尚未开放正式办理（现有订单均为迁移草稿快照，尚未有确认与交付批次记录），本地准备与候选分批在下方「其他订单办理入口」。确认交付承诺不代表已经完成生产或发货。</p><div style={{marginLeft:'auto'}}><SendToStats className="link" page="订单与分批交付" source="客户订单" label="全部未交订单 · 按客户" /><button type="button" className="button secondary sorder-drawer-btn" onClick={() => setDrawerOpen(true)}>口径与来源</button></div></div></header>
    <RealBoundary />
    <OrderRegister />
    <details className="surface sorder-other"><summary>其他订单办理入口</summary><p>分别核对所选资料与办理条件，再进入对应步骤。</p><div className="sorder-other-grid"><article><h2>从草稿到分批确认</h2><p>沿已收草稿核对、独立审核、形成订单并确认交付批次。</p><button className="button secondary" onClick={() => setLocalOrderLifecycleOpen(true)}>办理订单与分批</button></article><article><h2>核对形成订单的资料</h2><p>查看已收草稿的订单行、引用和需补齐的资料。</p><button className="button secondary" onClick={() => setMaterializationSourceOpen(true)}>核对订单资料</button></article><article><h2>编制或修改订单草稿</h2><p>根据客户原件填写完整订单行，保存后交后续办理。</p><button className="button secondary" onClick={() => { setDraftReturnToLifecycle(false); setCompleteOrderDraftOpen(true); }}>进入订单草稿</button></article><article><h2>订单替代交付</h2><p>订单不改规格改交付：改用库存现货或已发布的替代规格交付，批准才占库存、发货才减库存。</p><a className="button secondary" href="#/page/order-transfer">进入订单替代交付</a></article><article><h2>订单日历</h2><p>按日历看本月每天要交哪些单、有量天数与峰值日，交期吃紧的单从日历跳回本页核明细。</p><a className="button secondary" href="#/page/order-calendar">看订单交期日历</a></article></div></details>
    <div className="sorder-toolbar"><p>本页岗位：{roles.map(([id, label]) => label).join(' / ')}</p><p>查阅不代替独立批准。</p></div>
    {drawerOpen ? <SalesOrdersDrawer onClose={() => setDrawerOpen(false)} /> : null}
  </div></div>;
}
