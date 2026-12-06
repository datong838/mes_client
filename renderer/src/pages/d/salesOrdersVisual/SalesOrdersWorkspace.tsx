// @ts-nocheck — 视觉稿移植（九十三节）
import LocalOrderLifecycleWorkspace from './LocalOrderLifecycleWorkspace';
import OrderConfirmationPreparationWorkspace from './OrderConfirmationPreparationWorkspace';
import OrderMaterializationWorkspace from './OrderMaterializationWorkspace';
import OrderDraftWorkspace from './OrderDraftWorkspace';
import { createPortal } from "react-dom";
import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, useId } from "react";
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
import { actions, roles, tasks, initialOrdersState, ordersReducer, current, status, seriesTotals, bindingIssue, validate, draftBusiness, canonical, dec, fmt } from "./orderModel";
import { approvalDocuments } from "./orderApprovals";
import { uiText, commandLabel, orderName, batchName, readableRoute as route, actionExplanation } from "./orderPresentation";
import { OriginalOrderRecord, OrderResultSummary } from "./orderResultPresentation";
import "./salesOrders.css";
import SendToStats from '../../../components/visualShared/SendToStats';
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
const ORDER_REGISTER = [
 {no:'XS-2026-041',customer:'明远门窗',item:'铝型材 6063',qty:'300 支',batches:'2 批',due:'12-05',state:'履约中',open:'120 支'},
 {no:'XS-2026-042',customer:'德信工业',item:'工业散热型材',qty:'11 吨',batches:'1 批',due:'12-28',state:'已排产',open:'11 吨'},
 {no:'XS-2026-043',customer:'金鹏幕墙',item:'幕墙立柱 6063-T5',qty:'340 支',batches:'3 批',due:'12-20',state:'履约中',open:'180 支'},
 {no:'XS-2026-044',customer:'海联装饰',item:'装饰线条 6063',qty:'520 支',batches:'2 批',due:'12-18',state:'待确认',open:'520 支'},
 {no:'XS-2026-045',customer:'华辰制造',item:'铝型材 A-01',qty:'20 吨',batches:'2 批',due:'11-28',state:'履约中',open:'8 吨'},
 {no:'XS-2026-046',customer:'锐驰机电',item:'电机外壳型材',qty:'5 吨',batches:'1 批',due:'12-09',state:'已排产',open:'5 吨'},
 {no:'XS-2026-047',customer:'新华建材',item:'门窗型材 6063',qty:'280 支',batches:'2 批',due:'12-24',state:'履约中',open:'160 支'},
 {no:'XS-2026-048',customer:'恒达建工',item:'脚手架型材',qty:'14 吨',batches:'3 批',due:'12-22',state:'待确认',open:'14 吨'},
 {no:'XS-2026-049',customer:'金鹏幕墙',item:'隔热断桥型材',qty:'12 吨',batches:'2 批',due:'12-02',state:'逾期风险',open:'4 吨'},
 {no:'XS-2026-050',customer:'明远门窗',item:'纱窗型材',qty:'160 支',batches:'1 批',due:'12-26',state:'已排产',open:'160 支'},
 {no:'XS-2026-051',customer:'海联装饰',item:'铝型材 B-02',qty:'260 支',batches:'2 批',due:'12-06',state:'履约中',open:'90 支'},
 {no:'XS-2026-052',customer:'德信工业',item:'阳极氧化型材',qty:'9 吨',batches:'2 批',due:'12-15',state:'已完工',open:'0 吨'},
 {no:'XS-2026-053',customer:'华辰制造',item:'6061 工业型材',qty:'6 吨',batches:'1 批',due:'11-30',state:'履约中',open:'2 吨'},
 {no:'XS-2026-054',customer:'恒达建工',item:'幕墙横梁 6063',qty:'200 支',batches:'2 批',due:'12-11',state:'已排产',open:'200 支'},
 {no:'XS-2026-055',customer:'新华建材',item:'铝型材 6063',qty:'420 支',batches:'3 批',due:'12-10',state:'履约中',open:'160 支'},
 {no:'XS-2026-056',customer:'锐驰机电',item:'设备底座型材',qty:'4 吨',batches:'1 批',due:'12-13',state:'待确认',open:'4 吨'},
 {no:'XS-2026-057',customer:'金鹏幕墙',item:'幕墙立柱 6063',qty:'150 支',batches:'1 批',due:'12-19',state:'已排产',open:'150 支'},
 {no:'XS-2026-058',customer:'海联装饰',item:'装饰线条 6061',qty:'340 支',batches:'2 批',due:'12-23',state:'履约中',open:'140 支'},
 {no:'XS-2026-059',customer:'明远门窗',item:'推拉门型材',qty:'240 支',batches:'2 批',due:'12-27',state:'待确认',open:'240 支'},
 {no:'XS-2026-060',customer:'德信工业',item:'散热器型材',qty:'8 吨',batches:'2 批',due:'12-30',state:'已排产',open:'8 吨'}, {no:'XS-2026-061',customer:'海联装饰',item:'阳极氧化型材',qty:'5 吨',batches:'2 批',due:'12-10',state:'履约中',open:'1 吨'},
 {no:'XS-2026-062',customer:'锐驰机电',item:'铝型材 B-02',qty:'271 支',batches:'3 批',due:'12-15',state:'已排产',open:'95 支'},
 {no:'XS-2026-063',customer:'新华建材',item:'装饰线条 6063',qty:'480 支',batches:'1 批',due:'12-20',state:'待确认',open:'480 支'},
 {no:'XS-2026-064',customer:'明远门窗',item:'铝型材 6063',qty:'218 支',batches:'2 批',due:'12-25',state:'已完工',open:'0 支'},
 {no:'XS-2026-065',customer:'德信工业',item:'幕墙立柱 6063-T5',qty:'10 吨',batches:'3 批',due:'12-03',state:'逾期风险',open:'4 吨'},
 {no:'XS-2026-066',customer:'华辰制造',item:'工业散热型材',qty:'6 吨',batches:'1 批',due:'12-08',state:'履约中',open:'3 吨'},
 {no:'XS-2026-067',customer:'恒达建工',item:'铝型材 A-01',qty:'10 吨',batches:'2 批',due:'12-13',state:'已排产',open:'2 吨'},
 {no:'XS-2026-068',customer:'金鹏幕墙',item:'隔热断桥型材',qty:'12 吨',batches:'3 批',due:'12-18',state:'待确认',open:'12 吨'},
 {no:'XS-2026-069',customer:'海联装饰',item:'阳极氧化型材',qty:'7 吨',batches:'1 批',due:'12-23',state:'已完工',open:'0 吨'},
 {no:'XS-2026-070',customer:'锐驰机电',item:'铝型材 B-02',qty:'206 支',batches:'2 批',due:'12-28',state:'逾期风险',open:'82 支'},
 {no:'XS-2026-071',customer:'新华建材',item:'装饰线条 6063',qty:'536 支',batches:'3 批',due:'12-06',state:'履约中',open:'188 支'},
 {no:'XS-2026-072',customer:'明远门窗',item:'铝型材 6063',qty:'192 支',batches:'1 批',due:'12-11',state:'已排产',open:'96 支'},
 {no:'XS-2026-073',customer:'德信工业',item:'幕墙立柱 6063-T5',qty:'6 吨',batches:'2 批',due:'12-16',state:'待确认',open:'6 吨'},
 {no:'XS-2026-074',customer:'华辰制造',item:'工业散热型材',qty:'8 吨',batches:'3 批',due:'12-21',state:'已完工',open:'0 吨'},
 {no:'XS-2026-075',customer:'恒达建工',item:'铝型材 A-01',qty:'6 吨',batches:'1 批',due:'12-26',state:'逾期风险',open:'2 吨'},
 {no:'XS-2026-076',customer:'金鹏幕墙',item:'隔热断桥型材',qty:'5 吨',batches:'2 批',due:'12-04',state:'履约中',open:'1 吨'},
 {no:'XS-2026-077',customer:'海联装饰',item:'阳极氧化型材',qty:'9 吨',batches:'3 批',due:'12-09',state:'已排产',open:'3 吨'},
 {no:'XS-2026-078',customer:'锐驰机电',item:'铝型材 B-02',qty:'262 支',batches:'1 批',due:'12-14',state:'待确认',open:'262 支'},
 {no:'XS-2026-079',customer:'新华建材',item:'装饰线条 6063',qty:'331 支',batches:'2 批',due:'12-19',state:'已完工',open:'0 支'},
 {no:'XS-2026-080',customer:'明远门窗',item:'铝型材 6063',qty:'207 支',batches:'3 批',due:'12-24',state:'逾期风险',open:'83 支'},
 {no:'XS-2026-081',customer:'德信工业',item:'幕墙立柱 6063-T5',qty:'12 吨',batches:'1 批',due:'12-02',state:'履约中',open:'6 吨'},
 {no:'XS-2026-082',customer:'华辰制造',item:'工业散热型材',qty:'10 吨',batches:'2 批',due:'12-07',state:'已排产',open:'2 吨'},
 {no:'XS-2026-083',customer:'恒达建工',item:'铝型材 A-01',qty:'17 吨',batches:'3 批',due:'12-12',state:'待确认',open:'17 吨'},
 {no:'XS-2026-084',customer:'金鹏幕墙',item:'隔热断桥型材',qty:'7 吨',batches:'1 批',due:'12-17',state:'已完工',open:'0 吨'},
 {no:'XS-2026-085',customer:'海联装饰',item:'阳极氧化型材',qty:'5 吨',batches:'2 批',due:'12-22',state:'逾期风险',open:'2 吨'},
 {no:'XS-2026-086',customer:'锐驰机电',item:'铝型材 B-02',qty:'318 支',batches:'3 批',due:'12-27',state:'履约中',open:'111 支'},
 {no:'XS-2026-087',customer:'新华建材',item:'装饰线条 6063',qty:'387 支',batches:'1 批',due:'12-05',state:'已排产',open:'194 支'},
 {no:'XS-2026-088',customer:'明远门窗',item:'铝型材 6063',qty:'181 支',batches:'2 批',due:'12-10',state:'待确认',open:'181 支'},
 {no:'XS-2026-089',customer:'德信工业',item:'幕墙立柱 6063-T5',qty:'8 吨',batches:'3 批',due:'12-15',state:'已完工',open:'0 吨'},
 {no:'XS-2026-090',customer:'华辰制造',item:'工业散热型材',qty:'3 吨',batches:'1 批',due:'12-20',state:'逾期风险',open:'1 吨'},
 {no:'XS-2026-091',customer:'恒达建工',item:'铝型材 A-01',qty:'13 吨',batches:'2 批',due:'12-25',state:'履约中',open:'3 吨'},
 {no:'XS-2026-092',customer:'金鹏幕墙',item:'隔热断桥型材',qty:'9 吨',batches:'3 批',due:'12-03',state:'已排产',open:'3 吨'},
 {no:'XS-2026-093',customer:'海联装饰',item:'阳极氧化型材',qty:'7 吨',batches:'1 批',due:'12-08',state:'待确认',open:'7 吨'},
 {no:'XS-2026-094',customer:'锐驰机电',item:'铝型材 B-02',qty:'253 支',batches:'2 批',due:'12-13',state:'已完工',open:'0 支'},
 {no:'XS-2026-095',customer:'新华建材',item:'装饰线条 6063',qty:'443 支',batches:'3 批',due:'12-18',state:'逾期风险',open:'177 支'},
 {no:'XS-2026-096',customer:'明远门窗',item:'铝型材 6063',qty:'196 支',batches:'1 批',due:'12-23',state:'履约中',open:'98 支'},
 {no:'XS-2026-097',customer:'德信工业',item:'幕墙立柱 6063-T5',qty:'14 吨',batches:'2 批',due:'12-28',state:'已排产',open:'3 吨'},
 {no:'XS-2026-098',customer:'华辰制造',item:'工业散热型材',qty:'5 吨',batches:'3 批',due:'12-06',state:'待确认',open:'5 吨'},
 {no:'XS-2026-099',customer:'恒达建工',item:'铝型材 A-01',qty:'9 吨',batches:'1 批',due:'12-11',state:'已完工',open:'0 吨'},
 {no:'XS-2026-100',customer:'金鹏幕墙',item:'隔热断桥型材',qty:'11 吨',batches:'2 批',due:'12-16',state:'逾期风险',open:'4 吨'},
];
function OrderRegister(){
 const [page,setPage]=useState(1);
 const [stateFilter,setStateFilter]=useState('全部');
 const [keyword,setKeyword]=useState('');
 const PAGE=10;
 const kw=keyword.trim().toLowerCase();
 const [sort,setSort]=useDurableState('sales.order.register.sort.v1',{key:'due',dir:'asc'});
 const filtered=ORDER_REGISTER.filter(item=>(stateFilter==='全部'||item.state===stateFilter)&&(!kw||[item.no,item.customer,item.item].some(value=>value.toLowerCase().includes(kw))));
 const sorted=[...filtered];
 if(sort.key==='due')sorted.sort((a,b)=>String(a.due).localeCompare(String(b.due)));
 if(sort.key==='no')sorted.sort((a,b)=>Number(String(a.no).split('-').pop())-Number(String(b.no).split('-').pop()));
 if(sort.dir==='desc')sorted.reverse();
 const toggleSort=key=>{setSort(current=>current.key===key?{key,dir:current.dir==='asc'?'desc':'asc'}:{key,dir:'asc'});setPage(1);};
 const sortMark=key=>sort.key===key?(sort.dir==='asc'?'▲':'▼'):'';
 const pages=Math.max(1,Math.ceil(sorted.length/PAGE));
 const pageNo=Math.min(page,pages);
 const rows=sorted.slice((pageNo-1)*PAGE,pageNo*PAGE);
 const openCount=filtered.filter(item=>item.state!=='已完工').length;
 const resetFilters=()=>{setStateFilter('全部');setKeyword('');setPage(1);};
 return <section className="surface sorder-register" aria-label="在制订单清单">
  <header className="sorder-register-head"><div><h2>在制订单清单</h2><p>本厂 {ORDER_REGISTER.length} 单在制与待确认；未履约量为承诺量减净履约与净关闭，逐批以其自身记录为准。</p></div><span>共 {filtered.length} 单 · 未结 {openCount} 单</span></header>
  <div className="sorder-register-filters"><label className="sorder-register-field">状态<select value={stateFilter} onChange={event=>{setStateFilter(event.target.value);setPage(1);}}>{["全部","履约中","已排产","待确认","已完工","逾期风险"].map(option=><option value={option} key={option}>{option==='全部'?'全部状态':option}</option>)}</select></label><label className="sorder-register-field">查找<input value={keyword} onChange={event=>{setKeyword(event.target.value);setPage(1);}} placeholder="订单号、客户或产品"/></label>{(stateFilter!=='全部'||kw)&&<button type="button" className="sorder-register-reset" onClick={resetFilters}>清除筛选</button>}</div>
  <div className="sorder-table-wrap"><table><thead><tr><th><button type="button" className={`sorder-sort${sort.key==='no'?' is-on':''}`} aria-sort={sort.key==='no'?(sort.dir==='asc'?'ascending':'descending'):'none'} onClick={()=>toggleSort('no')}>订单号<span aria-hidden="true">{sortMark('no')}</span></button></th><th>客户</th><th>产品及数量</th><th>交付批次</th><th><button type="button" className={`sorder-sort${sort.key==='due'?' is-on':''}`} aria-sort={sort.key==='due'?(sort.dir==='asc'?'ascending':'descending'):'none'} onClick={()=>toggleSort('due')}>交期<span aria-hidden="true">{sortMark('due')}</span></button></th><th>未履约量</th><th>状态</th></tr></thead>
   <tbody>{rows.map(item=><tr key={item.no}><td>{item.no}</td><td>{item.customer}</td><td>{item.item} · {item.qty}</td><td>{item.batches}</td><td>{item.due}</td><td>{item.open}</td><td>{item.state}</td></tr>)}</tbody></table></div>
  {filtered.length?<Pager page={pageNo} pages={pages} total={filtered.length} unit="单" size={PAGE} label="订单清单分页" onChange={setPage}/>:<p className="sorder-register-empty" role="status">没有符合筛选条件的订单，<button type="button" className="sorder-register-reset" onClick={resetFilters}>清除筛选</button></p>}
 </section>;
}
export default function SalesOrdersWorkspace() {
  const [localOrderLifecycleOpen,setLocalOrderLifecycleOpen]=useWorkspaceState("sales.order.local.lifecycle.open.v1",false);
  const [draftReturnToLifecycle,setDraftReturnToLifecycle]=useWorkspaceState("sales.order.draft.return.lifecycle.v1",false);
  const [confirmationPreparationOpen,setConfirmationPreparationOpen]=useWorkspaceState("sales.order.confirmation.open.v1",false);
  const [materializationSourceOpen,setMaterializationSourceOpen]=useWorkspaceState("sales.order.materialization.open.v1",false);
  const [completeOrderDraftOpen,setCompleteOrderDraftOpen]=useWorkspaceState("sales.order.completeDraft.open.v1",false);
  const [state, dispatch] = useWorkspaceReducer("sales.orders.workspace.v1", ordersReducer, initialOrdersState), [tab, setTab] = useWorkspaceState("sales.orders.tab.v1", "task");
  const [panel, setPanel] = useState(null), [action, setAction] = useState("confirm"), [step, setStep] = useState(0), [search, setSearch] = useState(""), [taskKind, setTaskKind] = useState("all"), [busy, setBusy] = useState(false), [selectedBatch, setSelectedBatch] = useState(null);
  const visibleTasks = tasks.filter(t => (uiText(t.title) + t.title).includes(search) && (taskKind === "all" || (taskKind === "order" ? !["history","terms","confirm"].includes(t.kind) : t.kind === taskKind)));
  const close = useCallback(() => setPanel(null), []), alive = useRef(true), busyRef = useRef(false), stateRef = useRef(state);
  stateRef.current = state;
  useLayoutEffect(() => {
    dispatch({ type: "mount" });
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, [dispatch]);
  const c = current(state), f = c.form, task = tasks.find((t) => t.id === c.id), proof = approvalDocuments[c.approvalKey], proofAction = proof ? Object.keys(actions).find((k) => actions[k][1] === proof.command) : null, locked = !!c.unknown || c.role === "reader", edit = (patch) => dispatch({ type: "edit", patch }), line = c.order?.lines[0];
  const approvalIssue = proof ? c.unknown ? "原确认签收UNKNOWN；原件相符也不授重发，只查原key。" : bindingIssue(c, proofAction) : "没有本次独立批准原件。";
  const field = (label, key) => <label className="sorder-field">{label}<input disabled={locked || busy} value={f[key] ?? ""} onChange={(e) => edit({ [key]: e.target.value })} /></label>;
  const pick = (label, key, options) => <label className="sorder-field">{label}<select disabled={locked || busy} value={f[key] ?? ""} onChange={(e) => edit({ [key]: e.target.value })}>{options.map(([id, label2]) => <option value={id} key={id}>{label2}</option>)}</select></label>;
  const act = (key) => <Hint text={actionExplanation(key)}><button className="button secondary" onClick={() => {
    setAction(key);
    setPanel("action");
  }}>{uiText(actions[key][0])}</button></Hint>;
  const open = (name, label, note) => <Hint text={note}><button className="link" onClick={() => setPanel(name)}>{label}<ArrowRight size={16} /></button></Hint>;
  const execute = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    const identity = c.id, snapshot = canonical(f);
    try {
      let contentDigest = null;
      if (["create", "revise"].includes(action)) {
        const bytes = new TextEncoder().encode(canonical(draftBusiness(f))), hash = await globalThis.crypto.subtle.digest("SHA-256", bytes);
        contentDigest = [...new Uint8Array(hash)].map((v) => v.toString(16).padStart(2, "0")).join("");
      }
      if (alive.current && identity === current(stateRef.current).id && canonical(current(stateRef.current).form) === snapshot) {
        dispatch({ type: action, contentDigest });
        setPanel("result");
      }
    } catch {
      if (alive.current) {
        dispatch({ type: "localError" });
        setPanel("result");
      }
    } finally {
      busyRef.current = false;
      if (alive.current) setBusy(false);
    }
  };
  const sum = () => {
    if (!c.source.complete || c.unknown) return "未知";
    return fmt(c.series.filter((s) => s.status === "active").reduce((n, s) => n + dec(seriesTotals(s).R), 0n)) + "支";
  };
  if(localOrderLifecycleOpen)return <LocalOrderLifecycleWorkspace onBack={()=>setLocalOrderLifecycleOpen(false)} onOpenDraft={()=>{setDraftReturnToLifecycle(true);setLocalOrderLifecycleOpen(false);setCompleteOrderDraftOpen(true);}}/>;
  if(confirmationPreparationOpen)return <OrderConfirmationPreparationWorkspace onBack={()=>{setConfirmationPreparationOpen(false);setMaterializationSourceOpen(true);}}/>;
  if(materializationSourceOpen)return <><button className="button secondary" onClick={()=>{setMaterializationSourceOpen(false);setCompleteOrderDraftOpen(false);}}>返回原订单任务工作区</button><button className="button secondary" onClick={()=>setConfirmationPreparationOpen(true)}>准备订单确认与分批候选</button><OrderMaterializationWorkspace onOpenDraft={()=>{setDraftReturnToLifecycle(false);setMaterializationSourceOpen(false);setCompleteOrderDraftOpen(true);}}/></>;
  if(completeOrderDraftOpen)return <><a className="button secondary" href="#workbench">返回岗位工作台</a><button className="button secondary" onClick={()=>{setCompleteOrderDraftOpen(false);if(draftReturnToLifecycle)setLocalOrderLifecycleOpen(true);setDraftReturnToLifecycle(false);}}>{draftReturnToLifecycle?"返回订单与分批办理":"返回原订单任务工作区"}</button><button className="button secondary" onClick={()=>{setDraftReturnToLifecycle(false);setMaterializationSourceOpen(true);}}>查看同稿订单物化来源</button><OrderDraftWorkspace/></>;
  return <div className="sorder-workspace"><div className="sorder-main" inert={!!panel}>
 <header className="sorder-heading"><div><small>销售工作台 · 订单与批次交付</small><h1>订单与分批交付</h1><p className="ui-hint">订单稿件、商业条款和交付批次分别核对。确认交付承诺不代表已经完成生产或发货。</p><div style={{marginLeft:'auto'}}><SendToStats className="link" page="订单与分批交付" source="客户订单" label="全部未交订单 · 按客户" /></div></div></header>
 <section className="surface sorder-object"><div className="sorder-title"><div><small>当前选中事项</small><h2>订单与交付概览</h2></div></div><div className="sorder-table-wrap"><table><thead><tr><th>客户</th><th>订单</th><th>当前事项</th><th>产品及数量</th><th>交付批次</th><th>查看</th></tr></thead><tbody><tr><td>明远门窗</td><td>{c.order?orderName(c.order):"订单尚未形成"}</td><td>{uiText(task.title)}</td><td>{c.order?.lines?.length?c.order.lines.map((item,index)=><div key={item.id}>{index===0?"型材订单行":index===1?"支架订单行":`订单行 ${index+1}`} · {item.quantity} 支</div>):"订单行待核"}</td><td>{c.unknown?"确认结果待核":!c.source.complete?"批次资料待核":c.series.length?`${c.series.filter(item=>item.status==="active").length} 个有效批次`:"尚无已确认批次"}</td><td><button type="button" className="button secondary" onClick={()=>{setTab("batches");requestAnimationFrame(()=>document.querySelector(".sorder-tabs")?.scrollIntoView({behavior:"smooth",block:"start"}));}}>查看批次</button></td></tr></tbody></table></div><p><strong>下一步：</strong>{c.unknown?"先核对本次确认结果，再继续查看批次。":({draft:"核对客户、产品与订单行资料。",materialize:"核对订单资料与当前版本。",confirm:"查看各交付批次及数量安排。",terms:"核对当前价格条款与适用范围。",history:"查看已有交付记录及后续事项。"})[task.kind]||"查看当前订单资料。"}</p></section>
 <OrderRegister/>
 <details className="surface sorder-other"><summary>其他订单办理入口</summary><p>分别核对所选资料与办理条件，再进入对应步骤。</p><div className="sorder-other-grid"><article><h2>从草稿到分批确认</h2><p>沿已收草稿核对、独立审核、形成订单并确认交付批次。</p><button className="button secondary" onClick={()=>setLocalOrderLifecycleOpen(true)}>办理订单与分批</button></article><article><h2>核对形成订单的资料</h2><p>查看已收草稿的订单行、引用和需补齐的资料。</p><button className="button secondary" onClick={()=>setMaterializationSourceOpen(true)}>核对订单资料</button></article><article><h2>编制或修改订单草稿</h2><p>根据客户原件填写完整订单行，保存后交后续办理。</p><button className="button secondary" onClick={()=>{setDraftReturnToLifecycle(false);setCompleteOrderDraftOpen(true);}}>进入订单草稿</button></article></div></details>
 <div className="sorder-toolbar"><p>当前办理岗位：{roles.find(([id])=>id===c.role)?.[1] || '岗位待核'}</p><p><Info size={18} />查阅不代替独立批准。</p></div><DesignTool title="订单办理岗位"><label className="sorder-field">切换核查岗位<select value={c.role} onChange={(e) => dispatch({ type: "role", id: e.target.value })}>{roles.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label><p>切换只用于核查本地交互，不授予实际业务权限。</p></DesignTool>
 <p className="ui-state">办理全程与岗位职责：当前在「{c.unknown ? "确认结果待核" : status(state.cases[c.id])}」；准备订单 → 独立审核 → 逐批承诺 → 履约跟踪，每一步的资料、责任岗与完成证据分别核对。</p>
 <section className="surface sorder-route"><Hint text="先看完整办理路线，了解每一步需要什么资料、由谁接手，以及怎样才算完成。"><button className="sorder-route-heading" onClick={() => setPanel("journey")}><ListChecks size={24} /><span><strong>办理前先看完整路线</strong><small>准备订单 · 独立审核 · 逐批承诺 · 履约跟踪</small></span></button></Hint><div className="sorder-route-steps">{route.map(([title, before, after], i) => <Hint key={title} text={before + " " + after}><button onClick={() => {
    setStep(i);
    setPanel("step");
  }}><span>{i + 1}</span>{title}</button></Hint>)}</div></section>
 <div className="sorder-layout"><aside className="surface sorder-queue"><h2>订单办理事项</h2><label className="sorder-field">查找事项<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="批次、条款、未确定的提交…" /></label><div className="sorder-task-filters" role="group" aria-label="按订单事项筛选">{[["all","全部"],["order","订单编制"],["confirm","批次承诺"],["terms","商业条款"],["history","履约记录"]].map(([id,label])=><button type="button" key={id} aria-pressed={taskKind===id} onClick={()=>setTaskKind(id)}>{label}</button>)}</div><p role="status">显示 {visibleTasks.length} 项订单事项。</p>{visibleTasks.length > 0 && !visibleTasks.some((item) => item.id === c.id) && <div className="sorder-empty" role="status"><p>当前详情“{uiText(task.title)}”不在筛选结果中。请选择列表中的事项，或清除筛选查看当前事项。</p><button type="button" className="button secondary" onClick={() => { setSearch(""); setTaskKind("all"); }}>清除筛选</button></div>}<details><summary>查看事项资料说明</summary><p>每个事项的资料分别核对。</p></details>{visibleTasks.map((t) => <Hint key={t.id} text={uiText(t.title) + "：先核对本事项的原记录、完整资料和批准范围。"}><button className={"sorder-task" + (c.id === t.id ? " selected" : "")} onClick={() => {
    dispatch({ type: "select", id: t.id });
    setTab("task");
  }}><small>{t.kind === "history" ? "履约记录" : t.kind === "terms" ? "商业条款" : t.kind === "confirm" ? "批次承诺" : "订单编制与形成"}</small><strong>{uiText(t.title)}</strong><span>{uiText(status(state.cases[t.id]))}</span></button></Hint>)}{!visibleTasks.length&&<div className="sorder-empty" role="status"><p>没有找到符合条件的订单事项。右侧仍显示上次选择的事项。</p><button type="button" className="button secondary" onClick={()=>{setSearch("");setTaskKind("all");}}>清除筛选</button></div>}</aside>
 <div className="sorder-content"><section className="surface sorder-object"><div className="sorder-title"><div><small>明远门窗 / 一厂 / 人民币结算</small><h2>{uiText(task.title)}</h2></div>{open("source", "核对资料与批准", "核对本次原记录、完整稿件、相关资料版本和独立批准；勾选查阅不会产生批准。")}</div><div className="sorder-facts"><Fact label="正式订单">{orderName(c.order)}<small>{c.order ? c.unknown ? "上次提交前为第" + c.order.version + "版，当前确认结果尚未确定" : "当前第" + c.order.version + "版 / " + (c.order.state === "confirmed" ? "已确认交付承诺" : "交付承诺尚未确认") : "形成订单后，由办理结果返回实际记录"}</small></Fact><Fact label="固定条款与约定量">{line ? line.quantity + "支 / 商业条款第" + line.termsNo + "版" : "草稿中的单位价和总额分别准备"}<small>支数、重量和计价数量分别核对</small></Fact><Fact label="交付批次">{c.unknown ? "上次确认结果尚未确定" : !c.source.complete ? "批次资料未齐，待核对" : c.series.length ? c.series.filter((s) => s.status === "active").length + "个有效批次" : "尚未确认新批次"}<small>即使交期相同，批次仍分别保留</small></Fact><Fact label="有效批次的未履约量">{c.unknown || !c.source.complete ? "暂时未知" : c.series.length ? sum() : "尚无已确认承诺"}<small>承诺量减去净履约量和净关闭量；不代表可以立即发货</small></Fact></div></section>
 {c.unknown && <section className="surface sorder-unknown"><h2>上次批次确认的结果尚未确定</h2><p>请先查询上次提交的原记录，不要重新提交另一组批次。</p>{open("unknown", "查询上次确认记录", "保持上次提交的订单、条款、批次和生效时间，先查询是否已经办成。")}</section>}
 {!c.source.complete && <p className="sorder-block">相关客户、条款或履约资料未读完整，暂时无法确认余量和办理条件。请先联系跟单人员补齐，不能把缺记录当数量为零。</p>}
 <nav className="sorder-tabs" aria-label="订单办理工作面">{[["task", "办理本事项"], ["batches", "交付承诺与履约"], ["terms", "商业条款与计量"], ["history", "办理结果与下一步"]].map(([id, label]) => <Hint key={id} text={{ task: "先核本步内容及独立批准，保存、形成订单、确认承诺分别办理。", batches: "逐批核对承诺量、净履约量、净关闭量和未履约量。普通退回不自动恢复承诺。", terms: "单位价与固定总额分开；历史接受和承诺不自动改用新条款。", history: "查看本步结果、原记录及下一责任，不自动完成生产或发货。" }[id]}><button className={tab === id ? "active" : ""} onClick={() => setTab(id)}>{label}</button></Hint>)}</nav>
 {tab === "task" && <section className="surface sorder-editor">
 {["draft", "materialize"].includes(task.kind) && <><h2>核对两行订单内容</h2><div className="sorder-form">{field("客户订单号", "customerOrderNo")}{field("客户订单日期", "orderedOn")}{field("业务日期", "businessDate")}{pick("结算币种", "currency", [["CNY", "人民币（元）"]])}</div><div className="sorder-table-wrap"><table><thead><tr><th>物料与规格</th><th>约定数量</th><th>本行交期</th><th>计价方式</th></tr></thead><tbody><tr><td>型材订单行<br />6063型材 / 已批准规格第6版</td><td>{field("型材数量（支）", "quantityA")}</td><td>{field("型材交期", "dueA")}</td><td>单位计价 · 每支{field("每支单价（元，最多8位小数）", "unitPriceA")}</td></tr><tr><td>支架订单行<br />此物料不要求规格，本稿未填写</td><td>{field("支架数量（支）", "quantityB")}</td><td>{field("支架交期", "dueB")}</td><td>固定总额{field("本范围总额（元，最多4位小数）", "fixedAmountB")}</td></tr></tbody></table></div>{field("本次办理原因", "reason")}<p className="sorder-note">客户、法人、厂区、采购原件和编制规则已准备。固定总额不是单价乘件数。修改数量、交期、价格或原件后，应按当前完整稿件重新审核。</p><div className="sorder-actions">{act("create")}{act("revise")}{act("materialize")}{open("approval", "查看审核稿件与独立批准", "只有完整稿件、审核资料和本次事项与原批准一致，才能形成正式订单。")}</div>{c.order && <p className="sorder-ready">正式订单已形成，交付承诺尚未确认。请查看本步结果，再按该订单的获准批次继续办理。</p>}</>}
 {task.kind === "confirm" && <><h2>交付批次明细</h2><p>型材 · 订单数量 100 支 · 可填写两批数量和交期</p><div className="sorder-table-wrap"><table><thead><tr><th>交付批次</th><th>订单行与单位</th><th>本批数量</th><th>交期</th><th>交付资料版本</th></tr></thead><tbody><tr><td>第一交付批</td><td>型材订单行 / 支</td><td>{field("第一批数量（支）", "batchA")}</td><td>{field("第一批交期", "dueA")}</td><td>第一批交付原件（第2版）</td></tr><tr><td>第二交付批</td><td>型材订单行 / 支</td><td>{field("第二批数量（支）", "batchB")}</td><td>{field("第二批交期", "dueB")}</td><td>第二批交付原件（第2版）</td></tr></tbody></table></div><div className="sorder-form">{field("本次生效时间（含时区）", "effectiveAt")}{field("业务日期", "businessDate")}{field("本次办理原因", "reason")}</div><div className="sorder-flow"><div>订单行获准100支</div><ArrowRight /><div>第一批 {f.batchA}支</div><span>＋</span><div>第二批 {f.batchB}支</div><ArrowRight /><div>合计{dec(f.batchA) !== null && dec(f.batchB) !== null ? fmt(dec(f.batchA) + dec(f.batchB)) : "待核"}支</div></div><p className="sorder-note" role="status">{dec(f.batchA) === null || dec(f.batchB) === null ? "请填写两批数量后核对合计。" : dec(f.batchA)+dec(f.batchB) < dec("100") ? `距订单行获准数量还差 ${fmt(dec("100")-dec(f.batchA)-dec(f.batchB))} 支。` : dec(f.batchA)+dec(f.batchB) > dec("100") ? `两批合计超出订单行获准数量 ${fmt(dec(f.batchA)+dec(f.batchB)-dec("100"))} 支。` : "两批合计与订单行获准数量一致。"} 数量对照不代表已确认交付。</p><details className="sorder-note"><summary>核对本次交付批次</summary><div aria-live="polite"><p>第一批：{f.batchA||"数量待填写"} 支 · 交期 {f.dueA||"待填写"}</p><p>第二批：{f.batchB||"数量待填写"} 支 · 交期 {f.dueB||"待填写"}</p><p>以上为当前填写，确认结果以办理结果为准。</p></div></details><details className="sorder-note"><summary>查看确认前须核对的条件</summary><p>工程、信用、产能和客户用途条件须分别核齐。修改两批数量分配、任一交期、商业条款或生效时间后，须按修改内容重新审核；合计仍为100支也不能直接沿用旧批准。</p><p>生效时间中的“+08:00”表示北京时间，请按原批准时点填写。</p></details><div className="sorder-actions">{act("confirm")}{open("approval", "核对本次与原批准范围", "原批准需对应同一订单行、条款、两个批次及生效时点，不能跨事项使用。")}</div></>}
 {task.kind === "terms" && <><h2>发布获准的商业条款</h2><p>型材订单行当前为第{line?.version}版，采用第{line?.termsNo}版商业条款。原接受和已确认批次继续使用当时的条款，新条款不覆盖历史。</p><div className="sorder-form">{pick("计价方式", "pricingMode", [["unit", "单位计价"], ["fixed_total", "固定总额"]])}{pick("计价依据", "priceBasis", [["piece", "每支"], ["fixed_total", "实际范围总额"]])}{field("适用数量（支）", "scopeQuantity")}{f.pricingMode === "unit" ? field("单价（元/支，最多8位小数）", "unitPrice") : field("范围总额（元，最多4位小数）", "fixedTotalAmount")}{pick("价税口径", "taxBasis", [["exclusive", "不含税"], ["inclusive", "含税"]])}{field("税率（例如0.13表示13%）", "taxRate")}{pick("结算币种", "currency", [["CNY", "人民币（元）"]])}{field("业务日期", "businessDate")}{field("本次办理原因", "reason")}</div><p className="sorder-note">单位计价与固定总额采用不同政策，不能混填。修改计价方式、价税、适用数量或订单行版本后，须重新审核。</p><div className="sorder-actions">{act("terms")}{open("approval", "查看原条款批准", "核对上一版条款、订单行修改版本、实际适用数量和价税资料。")}</div></>}
 {task.kind === "history" && <><h2>查看原承诺与履约记录</h2><p>当前有效承诺100支：发货60支，错误发货已反向10支，另有5支实际退回已获准恢复承诺。关闭20支后又恢复5支，因此净履约45支、净关闭15支、未履约40支。</p><p>另有普通退回8支，不能再次自动恢复承诺。发货、关闭和重开由对应责任岗按各自流程办理。</p><button className="button secondary" onClick={() => setTab("batches")}>逐批查看履约与剩余数量</button></>}
 </section>}
 {tab === "batches" && <section className="surface sorder-editor"><h2>逐批核对承诺与未履约数量</h2><p>同一批次、同一订单行、同一计量单位：未履约量＝承诺量－净履约量－净关闭量。确认承诺不代表已经完工，也不代替实物发货许可。</p>{c.unknown || !c.source.complete ? <p role="status">{c.unknown ? "上次确认结果尚未确定，请先查询原记录；不能推断批次是否存在或未履约量。" : "批次或履约来源未读齐，请联系跟单人员核对原件；不能判断是否存在承诺或给出完整未履约量。"}已有原记录保留，核齐后再查看。</p> : c.series.length ? <><div className="sorder-table-wrap"><table><thead><tr><th>交付批次</th><th>当前状态 / 交期</th><th>承诺量</th><th>净履约量</th><th>净关闭量</th><th>未履约量</th></tr></thead><tbody>{c.series.map((s) => {
    const t = seriesTotals(s);
    return <tr key={s.id}><td><button type="button" className="button secondary" aria-pressed={selectedBatch === s.id} onClick={() => setSelectedBatch(s.id)}>{batchName(s.clientBatchKey)}</button></td><td>{t.active ? "当前有效" : "历史退役"}<small>{s.dueOn}</small></td><td>{t.Q}支</td><td>{t.F}支</td><td>{t.C}支</td><td>{t.R}支<small>{t.active ? "当前未履约量，不代表可立即发货" : "仅查历史，不算当前可执行量"}</small></td></tr>;
  })}</tbody></table></div>{c.series.filter(s => s.id === selectedBatch).map(s => { const totals = seriesTotals(s); return <section className="sorder-history" aria-label="交付批次详情" key={s.id}><h3>{batchName(s.clientBatchKey)} · 交付批次详情</h3><p>交期：{s.dueOn}；状态：{totals.active ? "当前有效" : "历史退役"}。</p><p>承诺 {totals.Q} 支，净履约 {totals.F} 支，净关闭 {totals.C} 支，未履约 {totals.R} 支。</p><small>当前记录；查看不改变承诺或发货状态。</small></section>; })}<Fact label="有效批次未履约合计">{sum()}</Fact>{c.series.map((s) => <article className="sorder-history" key={s.id}><h3>{batchName(s.clientBatchKey)} · 原履约记录</h3><p>发货{s.ship}支－错误反向{s.reverseShipment}支－获准退回并恢复承诺{s.actualReturnReopen}支＝净履约{seriesTotals(s).F}支。</p><p>原关闭{s.closed}支－原恢复{s.reopened}支＝净关闭{seriesTotals(s).C}支。普通实际退回{s.ordinaryReturn}支单独保留，不自动恢复承诺。</p><p>承诺原记录保持不变，当前交付批次为第{s.version}版。</p><OriginalOrderRecord data={s} /></article>)}</> : <p>{c.unknown ? "上次确认结果尚未确定，不能认定没有批次或承诺量为零。" : "本事项尚未确认新的交付批次。不能用订单形成结果或报工数量推算承诺与未发量。"}</p>}{!c.unknown && c.source.complete && !c.series.length && <button type="button" className="button secondary" onClick={() => setTab("task")}>返回当前办理事项</button>}</section>}
 {tab === "terms" && <section className="surface sorder-editor"><h2>商业条款与计量口径</h2>{c.order ? c.order.lines.map((l, i) => <article className="sorder-history" key={l.id}><h3>{i === 0 ? "型材订单行" : "支架订单行"} · 第{l.version}版</h3><div className="sorder-compare"><Fact label="约定实际量">{l.quantity}支<small>约定支数：{l.contractPieces ?? "未填写"}；约定重量：{l.contractWeight === null ? "未填写，不表示零公斤" : l.contractWeight + "公斤"}</small></Fact><Fact label="当前商业条款">第{l.termsNo}版<small>原接受和承诺不自动改用新条款</small></Fact><Fact label="单位价">{l.unitPrice === null ? "不适用，不是零元" : l.unitPrice + "元/支"}</Fact><Fact label="固定总额">{l.fixedTotalAmount === null ? "不适用，不是零元" : l.fixedTotalAmount + "元"}</Fact></div><OriginalOrderRecord data={l} /></article>) : <p>正式订单与商业条款尚未形成，暂时没有可查的正式条款记录。</p>}<p>订单与报价的计价依据须按已批准规则对应。查看当前条款不会改变历史接受和承诺采用的版本。</p></section>}
 {tab === "history" && <section className="surface sorder-editor"><h2>本步结果与下一责任</h2>{c.history.length ? c.history.map((h) => <article className="sorder-history" key={h.key}><OrderResultSummary entry={h} /></article>) : <p>本事项尚无新办理结果，已有原记录不表示本轮已经完成。</p>}{open("handoff", "查看下一步由谁办理", "形成订单、确认承诺、计划、生产、发货和结算分别由对应责任岗位承接。")}</section>}
 {(c.error || c.notice) && <p className={c.error ? "sorder-block" : "sorder-feedback"} role="status">{uiText(c.error || c.notice)}</p>}
 </div></div></div>
 {panel && <Detail title={panel === "action" ? uiText(actions[action][0]) : panel === "result" ? "本步办理结果" : panel === "journey" ? "订单完整办理路线" : panel === "step" ? route[step][0] : panel === "unknown" ? "查询上次提交结果" : panel === "approval" ? "核对审核稿与独立批准" : panel === "handoff" ? "下一责任与办理边界" : "核对本次资料"} close={close}>
 {panel === "journey" && route.map(([title, before, after], i) => <section className="sorder-route-detail" key={title}><h3>{i + 1}. {title}</h3><p>{before}</p><p className="sorder-note">{after}</p></section>)}
 {panel === "step" && <><p>{route[step][1]}</p><p className="sorder-note">{route[step][2]}</p><button className="button secondary" onClick={() => setPanel("journey")}>展开完整路线</button></>}
 {(panel === "source" || panel === "approval") && <><dl className="sorder-source"><dt>本次订单</dt><dd>{orderName(c.order)}</dd><dt>当前记录版本</dt><dd>订单：{c.order?.version ?? "尚未形成"}；订单行：{line?.version ?? "尚未形成"}；草稿：{c.draft ? "第" + c.draft.version + "版" : "没有本次新草稿"}</dd><dt>资料是否齐全</dt><dd>{c.source.complete ? "本事项的原记录已准备" : "相关记录或访问权限不完整，请补齐后核对"}</dd><dt>客户用途条件</dt><dd>{c.source.customerEligibility === "eligible" ? "本次范围已有用途核查资料" : "当前用途受限，请联系客户确认责任岗处理"}</dd><dt>独立审核</dt><dd>{proof ? "孟远 · 独立业务审核（原批准已归档）" : "当前稿件没有对应的独立批准"}</dd><dt>审核报告与相关资料版本</dt><dd>{proof ? "原审核报告及当时的完整资料版本已保留，可展开核对" : "尚未具备，保存或查阅不会自动生成"}</dd></dl>{proof ? <><h3>本次内容是否与原批准相符</h3><p className={approvalIssue ? "sorder-block" : "sorder-ready"}>{approvalIssue ? uiText(approvalIssue) : "本次事项、记录版本、完整稿件或批次、生效时间及相关资料与原批准相符。批准只用于该具体范围。"}</p></> : <p className="sorder-block">新稿可以先保存，再提交独立审核。不能直接选择“已批准”来补齐手续。</p>}<OriginalOrderRecord title="展开原稿、批准与技术编号" data={{ workspace: "SAL-03", order: c.order, draft: c.draft, source: c.source, approval: proof || null }} /><p>资料读权不等办理权限。工程、信用、产能和客户用途须分别核齐；本页为本地交互记录，没有真实签发或访问实际业务系统。</p></>}
 {panel === "unknown" && <><p>上次提交的是原订单的两个交付批次，数量为40支和60支。请保持原订单、商业条款、批次和生效时间，先查询上次是否已经办成。</p><button className="button" onClick={() => dispatch({ type: "query" })}>查询上次确认记录</button><p role="status">已查询{c.unknown?.queries || 0}次，结果仍未确定；没有新增另一组交付批次。</p><OriginalOrderRecord data={c.unknown} /></>}
 {panel === "handoff" && <><h3>形成订单后：订单责任岗</h3><p>读取全部订单行与初始商业条款的对应记录，核对工程、信用、产能、客户用途和本次确认批准。订单形成成功不代表已作出交付承诺。</p><h3>确认承诺后：计划、生产与交付</h3><p>携实际交付批次、承诺原版、数量单位、交期和固定条款交接。生产、库存质量、实物发货与结算仍须各自办理。</p><h3>修改与余量处理</h3><p>普通编辑不能修改已发生事实。订单变更、暂停、关闭或重开须走对应流程，原预约、客户资格或质量限制不会自动恢复。</p></>}
 {panel === "action" && <><p>{actionExplanation(action)}</p>{action === "confirm" && <div className="sorder-compare"><Fact label="本次订单行与条款">型材订单行<small>商业条款第{line?.termsNo ?? "待核"}版，原编号可在资料详情核对</small></Fact><Fact label="本次两个交付批次">第一批{f.batchA}支 / {f.dueA}<small>第二批{f.batchB}支 / {f.dueB}；交期相同也分别保留</small></Fact></div>}<div className="sorder-confirm"><h3>办理前再核对</h3><p>当前办理岗位：{roles.find((r) => r[0] === c.role)?.[1]}。{proof ? "原独立审核资料已保留，仅适用于其准确范围。" : "当前稿件没有对应的独立批准，勾选查阅不能补签。"}</p><label className="sorder-check"><input type="checkbox" checked={c.read} onChange={(e) => dispatch({ type: "read", value: e.target.checked })} />本轮已核对原记录、版本和完整资料（仅表示查阅）</label><label className="sorder-check"><input type="checkbox" checked={c.confirmation === action} onChange={(e) => dispatch({ type: "ack", action, value: e.target.checked })} />已了解本步会产生的结果及下一责任</label><p className={validate(c, action) ? "sorder-block" : "sorder-ready"}>{validate(c, action) ? uiText(validate(c, action)) : "本次办理条件已核齐，可以办理这一步。"}</p><Hint text="只办理当前事项，不自动审批、确认其他批次或产生生产发货效果。"><button disabled={busy} className="button" onClick={execute}>{busy ? "正在核对并保存本地内容…" : uiText(actions[action][0])}</button></Hint></div></>}
 {panel === "result" && <><h3>{c.error ? "本步未办成，原输入已保留" : "本步结果已保存"}</h3><p className={c.error ? "sorder-block" : "sorder-ready"}>{uiText(c.error || c.notice)}</p>{!c.error && c.history.at(-1) && <OrderResultSummary entry={c.history.at(-1)} />}<button className="button secondary" onClick={() => {
    setTab("history");
    close();
  }}>返回本事项查看结果</button></>}
 </Detail>}
 </div>;
}
