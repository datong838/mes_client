// @ts-nocheck — 视觉稿移植（九十三节）
import {quotationReviewSample} from '../../../components/visualShared/quotationReviewSample';
import { usePriceMasterBacklog } from './usePriceMasterBacklog';
import QuoteReviewWorkspace from './QuoteReviewWorkspace';
import QuoteDraftWorkspace from './QuoteDraftWorkspace';
import { createPortal } from "react-dom";
import React, { useState, useEffect, useLayoutEffect, useRef, useId, useCallback } from "react";
// phosphor-icons 内联替换（视觉稿移植）
const X=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>;
const ArrowRight=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>;
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;
const ListChecks=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 4h1.5M2 8h1.5M2 12h1.5M5.5 4H14M5.5 8H14M5.5 12H14"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;
const Check=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 5"/></svg>;;
import { useWorkspaceReducer, useWorkspaceState, useWorkspaceNavigationState } from '../customerDemand/WorkspaceSession';
import { actions, roles, tasks, route, initialQuotationState, quotationReducer, current, capacity, lineContent, netAcceptance, priceSnapshot, businessError, status } from "./quotationModel";
import "./quotation.css";
let closeQuotationTip = null;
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
    closeQuotationTip?.();
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    closeQuotationTip = close;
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
      if (closeQuotationTip === close) closeQuotationTip = null;
    };
  }, [open]);
  return <span ref={ref} className={`quote-hint ${className}`} tabIndex={children.props.disabled ? 0 : void 0} aria-describedby={open ? id : void 0} onMouseEnter={show} onFocus={show} onMouseLeave={() => {
    if (!ref.current?.contains(document.activeElement)) setOpen(false);
  }} onBlur={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }}>{React.cloneElement(children, { "aria-describedby": open ? id : void 0 })}{open && createPortal(<span ref={tipRef} id={id} role="tooltip" className="quote-tooltip" style={position}>{text2}</span>, document.body)}</span>;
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
  return <div className="quote-detail-layer"><div className="quote-scrim" aria-hidden="true" onClick={close} /><section className="quote-detail" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}><header><div><small>报价、接受与商业价 · 业务资料</small><h2 id={id}>{title}</h2></div><Hint text="保留当前任务与记录，关闭详情返回原位置。"><button type="button" className="quote-close" aria-label="关闭报价详情" onClick={close}><X size={22} /></button></Hint></header><div className="quote-detail-body">{children}</div></section></div>;
}
function Fact({ label, children }) {
  return <div className="quote-fact"><small>{label}</small><strong>{children}</strong></div>;
}
function readableResult(data) {
  const labels = {
    actualAuthorEmployeeId: "报价编制人", quotedAt: "报价时间", validFrom: "有效期开始", validUntil: "有效期至",
    currencyCode: "币种", lines: "报价明细行", draft: "原草稿版本核对", contentDigest: "内容校验码",
    draftId: "草稿编号", draftVersion: "草稿版本", state: "办理结果", draftRevisionId: "草稿内容版本",
    quoteDraft: "待发布的草稿", quoteId: "正式报价编号", quoteRevisionId: "正式报价版本", lineMappings: "报价行对应关系",
    scopeId: "采用范围编号", scopeVersion: "范围版本", lifecycleEventId: "版本变更记录",
    quote: "报价单", targetKind: "接受对象类型", financialLine: "服务金额记录", amount: "本次金额",
    orderLine: "订单行", orderTermsRevisionId: "订单条款版本", quantity: "本次数量", acceptedAt: "客户接受时间",
    evidenceRevisionId: "客户回应原件", acceptanceId: "接受记录编号", priceSnapshotId: "价格快照编号",
    acceptanceVersion: "接受记录版本", capacityId: "报价余量编号", capacityVersion: "余量版本",
    acceptance: "对应的原接受", impactSnapshotId: "下游影响快照", downstreamResolutionReceiptIds: "下游处置回执",
    reversalId: "撤销记录编号", restoredQuoteBasisAmount: "恢复的原报价金额",
    scopeExpectedVersion: "原范围版本", replacementQuoteRevisionId: "替代版本",
    atomicityMode: "整批生效方式", instruction: "调价指令", selections: "涉及的报价组", batchId: "调价批次编号", groups: "各组结果",
    items: "同步明细", syncId: "同步记录编号", effectiveFrom: "生效开始", partnerRole: "客户角色",
    pricePurpose: "价格用途", sourceKind: "价格来源", pricingMode: "计价方式", unitPrice: "单价",
    priceUomId: "计价单位", scopeKind: "适用范围类型", scopeQuantity: "适用数量", taxBasis: "计税方式",
    taxRate: "税率", pieceSurcharge: "每件附加费", target: "工艺价目标", previousTermsId: "原条款版本",
    priceId: "工艺价编号", revisionId: "条款版本", priceVersion: "价格版本", pieceSurchargeId: "附加费编号",
  };
  const entries = Object.entries(data || {});
  return <><dl className="quote-source">{entries.map(([k, v]) => <React.Fragment key={k}><dt>{labels[k] || k}{labels[k] && <small>（原始字段 {k}）</small>}</dt><dd>{v === null || v === undefined || v === "" ? "—" : typeof v === "object" ? JSON.stringify(v) : String(v)}</dd></React.Fragment>)}</dl><details className="quote-line-detail"><summary>查看原始记录</summary><pre>{JSON.stringify(data, null, 2)}</pre></details></>;
}
export function ReversalPreparation({ c, field }) {
  const original = c.acceptances[0];
  if (!original) return <section className="quote-reversal-preparation"><h3>先明确原接受与本次撤销</h3><p className="quote-block">本任务尚无实际原接受，不能撤销未发生的分量。先读取或登记真实原接受，不使用隐藏默认值。</p></section>;
  const net = netAcceptance(c, original), service = original.amount !== null, cap = capacity(c);
  return <section className="quote-reversal-preparation"><h3>先明确原接受与本次撤销</h3><div className="quote-compare"><Fact label="本次操作的原接受">{original.id}<small>原价格快照 {original.snapshotId} / 当前接受版本 {original.version}</small></Fact><Fact label="原接受当前尚未撤销">{service ? net.amount + " CNY（原报价basis金额）" : net.quantity + " 支"}<small>{service ? "service_debt：按原金额，无quantity" : "order：按原真实支数，无amount"}</small></Fact></div><div className="quote-form">{service ? field("本次撤销原金额（CNY；最多4位）", "reverseAmount") : field("本次撤销原数量（支；最多6位）", "reverseQuantity")}</div><p className="quote-note">本次将对上述原接受撤销{service ? c.form.reverseAmount + " CNY原basis金额" : c.form.reverseQuantity + "支"}，不是撤销全部接受。原价{original.unitPrice === null ? "为固定总额、无单位价" : original.unitPrice + " CNY/支"}，税口径{original.taxBasis} / 原税率{original.taxRate}保持；按原净/税/毛分量恢复，不按当前价重算或退款。</p><p>当前报价源净剩余 {cap.remaining ?? "未知"}{service ? "元" : "支"}；真实目标独立净剩余 {cap.targetRemaining ?? "未知"}{service ? "元" : "支"}。修改本次数量/金额会清本轮查阅与效力确认，必须重新核本步。</p>{net.zeroClosed && <p className="quote-block">原真实0金额承诺已经闭合，不再重复撤销。</p>}</section>;
}
function PartialAcceptanceExample() {
  const [choice, setChoice] = useState('product');
  const product = choice === 'product';
  return <details className="quote-line-detail"><summary>查看部分采纳案例</summary><p>报价对照：客户可分别考虑型材和检测服务；选择仅切换展示，不登记客户接受。</p><div role="group" aria-label="比较报价项目"><button type="button" className="button secondary" aria-pressed={product} onClick={() => setChoice('product')}>型材报价</button><button type="button" className="button secondary" aria-pressed={!product} onClick={() => setChoice('service')}>检测服务</button></div><div className="quote-compare" aria-live="polite"><Fact label="报价项目">{product ? '型材' : '检测服务'}</Fact><Fact label="价格方式">{product ? '32.12345678 CNY/支 · 不含税' : '1,000 CNY · 固定总额 · 不含税'}</Fact><Fact label="案例采纳范围">{product ? '100 支报价中仅考虑 20 支' : '单独考虑服务金额，不换算件数'}</Fact><Fact label="当前结果">仅比较，尚未登记客户接受</Fact></div><details><summary>并列查看两项报价</summary><table><thead><tr><th>报价项目</th><th>价格方式</th><th>案例采纳范围</th></tr></thead><tbody><tr><td>型材</td><td>32.12345678 CNY/支 · 不含税</td><td>100 支中考虑 20 支</td></tr><tr><td>检测服务</td><td>1,000 CNY · 固定总额 · 不含税</td><td>单独考虑服务金额</td></tr></tbody></table></details><p>实际采纳需核客户响应和对应订单或服务资料；本案例不改报价、订单或收款。</p></details>;
}
function QuoteTable(){ const realPrice = usePriceMasterBacklog();
  const [rows,setRows]=useWorkspaceState('quote-review-rows',[
    {id:1,customer:quotationReviewSample.customer,product:quotationReviewSample.product,process:'挤压 → 时效 → 切割',qty:'100',unit:'支',price:'32.12345678',due:'2026-11-28'},
    {id:2,customer:'',product:'',process:'来料检验',qty:'1',unit:'项',price:'1000.00',due:'2026-12-05'},
  ]);
  const setNavigationState=useWorkspaceNavigationState();
  const [saved,setSaved]=React.useState(false);
  const [preview,setPreview]=React.useState(false);
  // 第 31 条：批量调整定价。原料涨价时一批行要同时调价，逐张改不现实，
  // 但「批量」不等于「覆盖」——每次都生成新版本，旧报价仍可查，且必须有调整依据。
  const [picked,setPicked]=React.useState([]);
  const [rev,setRev]=React.useState(7);
  // 历史版本要能查：批量调价不是"改掉旧价"，而是"多一个版本"。
  const [hist,setHist]=React.useState([{rev:7, at:'11 月 20 日 09:12', by:'销售 张伟', note:'初始草稿（客户待核 · 2 行）'}]);
  const [reprice,setReprice]=React.useState({open:false,mode:'percent',value:'',reason:''});
  const edit=(id,k,v)=>{setSaved(false);setRows(rs=>rs.map(r=>r.id===id?{...r,[k]:v}:r));};
  const add=()=>{setSaved(false);setRows(rs=>[...rs,{id:Date.now(),customer:quotationReviewSample.customer,product:'',process:'',qty:'',unit:'支',price:'',due:''}]);};
  const del=(id)=>{setSaved(false);setRows(rs=>rs.filter(r=>r.id!==id));};
  const amount=r=>{
    if(!r.qty.trim()||!r.price.trim())return null;
    const value=Number(r.qty)*Number(r.price);
    return Number.isFinite(value)?value:null;
  };
  const missing=rows.filter(row=>amount(row)===null).length;
  const total=rows.reduce((sum,row)=>sum+(amount(row)??0),0).toFixed(2);
  const pre=[['customer','客户'],['product','产品'],['process','工艺'],['qty','数量'],['unit','单位'],['price','单价']];
  const togglePick=id=>setPicked(p=>p.includes(id)?p.filter(x=>x!==id):[...p,id]);
  const newPrice=r=>{
    const base=Number(r.price);
    if(!r.price.trim()||!Number.isFinite(base))return null;
    const v=Number(reprice.value);
    if(!reprice.value.trim()||!Number.isFinite(v))return null;
    if(reprice.mode==='percent')return +(base*(1+v/100)).toFixed(8);
    if(reprice.mode==='amount')return +(base+v).toFixed(8);
    return +v.toFixed(8); // 按新基价直接设定
  };
  const affected=rows.filter(r=>picked.includes(r.id));
  const repriceDelta=affected.reduce((s,r)=>{
    const np=newPrice(r);
    if(np===null||!r.qty.trim())return s;
    return s+(np-Number(r.price))*Number(r.qty);
  },0);
  return <main className="qj-page">
    <header className="qj-page-head"><div><p>销售 / SAL-02 · 报价编制</p><h1>报价单 {quotationReviewSample.number}</h1><span className="qj-badge" data-tone="warning">草稿 R{rev} · 待独立审价</span></div><a className="qj-btn" href="#workbench">返回我的工作</a></header><p className="ui-state">{realPrice.loading?'正在读取价格主数据口径…':realPrice.error?('价格主数据读取失败：'+realPrice.error):('真实价格主数据：产品价 '+realPrice.productPrice.toLocaleString('zh-CN')+' 条 / 审核通过价 '+realPrice.approvedPrice.toLocaleString('zh-CN')+' 条 / 销售价 '+realPrice.salePrice.toLocaleString('zh-CN')+' 条。')}{!realPrice.loading&&!realPrice.error?' —— 库里没有「客户报价单」表，本页报价单与审价为编制对照，不是已发出的报价。':''}</p>
    <dl className="qj-fieldgrid qj-docmeta">
      <div><dt>报价单号</dt><dd>{quotationReviewSample.number}</dd></div>
      <div><dt>客户 / 法人</dt><dd>{quotationReviewSample.customer} / A 法人</dd></div>
      <div><dt>币种 · 税口径</dt><dd>CNY · 未税（税率 0.13）</dd></div>
      <div><dt>首批交期</dt><dd>2026-11-28</dd></div>
      <div className="qj-validity"><dt>报价有效期至</dt><dd>2026-12-20<small>自出具日 30 天；过期需按当日铝价重新核价，不默认顺延</small></dd></div>
      <div className="qj-price-basis"><dt>铝价依据</dt><dd><a href="#aluminium-price">2026-11-20 长江有色 · 均价 ¥20,862.6</a><small>报价按当日铝价核算；缺价日不允许出价</small></dd></div>
    </dl>
    <div className="qj-titlebar"><h2>报价行项目</h2><span>共 {rows.length} 行 · 金额＝数量 × 单价（未税）</span></div>
    <div className="qj-table-wrap"><table className="qj-table">
      <thead><tr><th>选</th><th>客户</th><th>产品</th><th>工艺</th><th>数量</th><th>单位</th><th>单价</th><th>金额</th><th>交期</th><th>操作</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.id}>
        <td data-label="选"><input type="checkbox" checked={picked.includes(r.id)} onChange={()=>togglePick(r.id)} aria-label={`选择第 ${r.id} 行`}/></td>
        {pre.map(([k,label])=><td key={k} data-label={label}><input className="qj-input" value={r[k]} onChange={e=>edit(r.id,k,e.target.value)} aria-label={label}/>{k==='customer'&&<a className="qj-link quote-customer-picker" title="选本行对应的客户料号行：同一张报价单可以按不同客户行分别报价" href="#customer-selector-review" onClick={()=>setNavigationState('quote-customer-selection',{rowId:r.id})}>选择客户</a>}</td>)}
        <td data-label="金额"><strong>{amount(r)?.toFixed(2)??'待填写'}</strong></td>
        <td data-label="交期"><input className="qj-input" value={r.due} onChange={e=>edit(r.id,'due',e.target.value)} aria-label="交期"/></td>
        <td data-label="操作"><button type="button" className="qj-link" onClick={()=>del(r.id)}>删除</button></td>
      </tr>)}</tbody>
      <tfoot><tr><td colSpan="7">{missing?'已填写金额小计（未税）':'合计（未税）'}</td><td><strong>{total} CNY</strong></td><td colSpan="2">共 {rows.length} 行{picked.length?` · 已选 ${picked.length} 行`:''}</td></tr></tfoot>
    </table></div>
    {rows.length===0&&<p className="qj-empty">报价行项目为空。<button type="button" onClick={add}>新增行</button>后开始编制。</p>}
    <p className="qj-hint">改期 ≠ 改价（交期变更不动单价） · 未税与含税不可混算 · 价格待定保留空白，不写成 0 · 检测服务按「项」计，不折算支数</p>
    <button className="ui-assist-hint" type="button" onClick={()=>{window.dispatchEvent(new CustomEvent('mes-chat-open',{detail:{theme:'reschedule-not-reprice'}}));}}>？助手提示</button>
    <details className="qj-panel qj-history" open>
      <summary><h2>版本历史</h2><span>共 {hist.length} 版 · 旧版只读可查</span></summary>
      <div className="qj-table-wrap"><table className="qj-table">
        <thead><tr><th>版本</th><th>时间</th><th>办理</th><th>依据 / 说明</th><th>状态</th></tr></thead>
        <tbody>{hist.map(h=><tr key={h.rev}>
          <td data-label="版本">R{h.rev}</td><td data-label="时间">{h.at}</td><td data-label="办理">{h.by}</td>
          <td data-label="依据 / 说明">{h.note}</td>
          <td data-label="状态">{h.rev===rev?<span className="rp-tag is-run">现行草稿</span>:<span className="rp-tag is-ok">可查</span>}</td>
        </tr>)}</tbody>
      </table></div>
      <p>调价不改旧版：R{rev-1} 仍是当时提交的那份，客户与审价看到的是 R{rev}。已确认的客户接受不随调价改，要改已接受部分走变更。</p>
    </details>
    <footer className="qj-actions">
      <button type="button" onClick={add}>新增行</button>
      <button type="button" onClick={()=>setSaved(true)}>{saved?'草稿已保存':'保存草稿'}</button>
      <button type="button" disabled={!picked.length} title={picked.length?'选中行的调价会生成新版本，不改历史报价':'先在行首勾选要调价的行'} onClick={()=>setReprice({...reprice,open:true})}>批量调整定价{picked.length?`（${picked.length} 行）`:''}</button>
      <button type="button" aria-expanded={preview} onClick={()=>setPreview(!preview)}>{preview?'收起报价预览':'预览报价单'}</button>
    </footer>
    {reprice.open&&<section className="qj-panel" aria-label="批量调整定价">
      <h2>批量调整定价 · {picked.length} 行</h2>
      <p>只改选中行，不改其他客户与其他行；每次调整生成新版本并留下依据，历史报价仍可查到旧价。</p>
      <div className="qj-fieldgrid">
        <div><dt>调整方式</dt><dd>
          <select value={reprice.mode} onChange={e=>setReprice({...reprice,mode:e.target.value})}>
            <option value="percent">按比例（%）</option>
            <option value="amount">按固定额（元/支）</option>
            <option value="base">按新基价（元/支）</option>
          </select>
        </dd></div>
        <div><dt>{reprice.mode==='percent'?'调整比例（可为负）':reprice.mode==='amount'?'增减金额（元/支）':'新单价（元/支）'}</dt><dd>
          <input className="qj-input" value={reprice.value} onChange={e=>setReprice({...reprice,value:e.target.value})} aria-label="调整参数" placeholder={reprice.mode==='percent'?'3.5':reprice.mode==='amount'?'1.20':'33.50'}/>
        </dd></div>
        <div><dt>调整依据（必填）</dt><dd>
          <input className="qj-input" value={reprice.reason} onChange={e=>setReprice({...reprice,reason:e.target.value})} aria-label="调整依据" placeholder="铝锭 11 月均价上涨 320 元/吨"/>
        </dd></div>
        <div><dt>影响金额（未税）</dt><dd><strong>{repriceDelta>=0?'+':''}{repriceDelta.toFixed(2)} CNY</strong></dd></div>
      </div>
      <div className="qj-table-wrap"><table className="qj-table">
        <thead><tr><th>客户</th><th>产品</th><th>原单价</th><th>新单价</th><th>变化</th><th>数量</th></tr></thead>
        <tbody>{affected.map(r=>{const np=newPrice(r);return <tr key={r.id}>
          <td data-label="客户">{r.customer}</td><td data-label="产品">{r.product}</td>
          <td data-label="原单价">{r.price||'待定'}</td>
          <td data-label="新单价">{np===null?'—（单价或参数待填）':np.toFixed(8)}</td>
          <td data-label="变化">{np===null||!r.price.trim()?'—':`${(np-Number(r.price))>=0?'+':''}${(np-Number(r.price)).toFixed(4)}`}</td>
          <td data-label="数量">{r.qty||'—'}</td>
        </tr>;})}</tbody>
      </table></div>
      <footer className="qj-actions">
        <button type="button" onClick={()=>setReprice({open:false,mode:'percent',value:'',reason:''})}>取消</button>
        <button type="button" disabled={!reprice.reason.trim()||affected.some(r=>newPrice(r)===null)} title={!reprice.reason.trim()?'调价必须写依据，否则历史版本说不清为什么改':affected.some(r=>newPrice(r)===null)?'有行的单价或参数算不出新价':'确认后生成新版本'} onClick={()=>{
          setRows(rs=>rs.map(r=>picked.includes(r.id)?{...r,price:String(newPrice(r))}:r));
          setSaved(false);
          setHist([{rev:rev+1, at:`11 月 20 日 ${new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})}`, by:'销售 张伟', note:`批量调价 ${reprice.mode==='percent'?`${reprice.value}%`:reprice.mode==='amount'?`${reprice.value} 元/支`:`新基价 ${reprice.value}`} · ${picked.length} 行 · 依据：${reprice.reason}`},...hist]);
          setRev(rev+1);
          setPicked([]);
          setReprice({open:false,mode:'percent',value:'',reason:''});
        }}>确认调价（生成新版本）</button>
      </footer>
      <p>确认后草稿升为 R8，R7 保留可查；已确认的客户接受不会因此改价——要改已接受的部分得走变更，不走批量调价。</p>
    </section>}
    {preview&&<section className="qj-panel" aria-label="报价单预览">
      <h2>报价单预览 · {quotationReviewSample.number}</h2>
      <p>{rows.length} 行 · {missing?`已填写金额小计 ${total} CNY（未税） · ${missing} 行待补数量或单价`:`未税合计 ${total} CNY`}</p>
      <p>当前为本地报价草稿。</p>
    </section>}
  </main>;
}
export default function QuotationWorkspace(){return <QuoteTable/>;}
