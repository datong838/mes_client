// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10 Q68：原来写死收款单 SK-2026-0412（¥120,000 / 尾号 1234 / 结算会计周宁）
// 与两张应收单 YS-2026-0187/0188（SO-2026-0311/0324）。实测 payment / payment_use_scope / payment_bank_event 全 0 行
// → 一次收款都没登记过，核销无从发生；应收侧真载体是老库销售结算单 xsjsdml 2 张（客户名反查 business_partner）。
import React, {useEffect, useState} from 'react';
import './paymentAllocation.css';
import '../financeTaskRouteVisual/reviewShell.css';

const money=value=>Number(value||0).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
const parse=text=>/^\d+(\.\d{1,2})?$/.test(text)?Number(text):null;

export default function PaymentAllocation(){
 const [settles,setSettles]=useState([]),[summary,setSummary]=useState(null),[loadErr,setLoadErr]=useState('');
 const [amounts,setAmounts]=useState({});
 const [preview,setPreview]=useState(null);
 useEffect(()=>{let alive=true;fetch('/api/tnet/page/payment-allocation-reality',{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then(d=>{if(!alive)return;setSummary(d?.summary||null);setSettles(Array.isArray(d?.settles)?d.settles:[]);})
   .catch(e=>{if(alive)setLoadErr(String(e?.message||e));});
  return()=>{alive=false;};},[]);
 const receivables=settles.map(item=>({id:item.settleNo,order:item.customerName,customerCode:item.customerCode,issued:Number(item.amount||0),allocated:0,pending:Number(item.amount||0),due:item.settleDate}));
 const rows=receivables.map(item=>({...item,value:amounts[item.id]??''}));
 const numeric=rows.map(item=>({...item,num:parse(item.value)}));
 const filled=numeric.filter(item=>item.num!==null);
 const total=filled.reduce((sum,item)=>sum+item.num,0);
 const openReceivable=receivables.reduce((sum,item)=>sum+item.pending,0);
 const payments=summary?summary.payments:0;
 const hasReceipt=payments>0;
 const overRow=numeric.find(item=>item.num!==null&&item.num>item.pending);
 const anyInvalid=numeric.some(item=>item.value!==''&&item.num===null);
 const valid=hasReceipt&&filled.length>0&&!overRow&&!anyInvalid;
 const rest=0-total;
 return <main className="rv allocation-page">
  <header className="rv-top"><div><p className="rv-kicker">资金与核销 / 收款核销</p><h1>收款按单据核销</h1><p>一笔收款可对应多张应收单，逐单填写核销金额，未核销部分保留为预收。</p></div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

  <div className="rv-stats" style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:10}}>
   <div className="rv-stat"><span>收款单</span><strong>{summary?`${payments} 张`:'—'}</strong><small>{summary?`收款使用 ${summary.uses} 次 · 银行事件 ${summary.bankEvents} 条`:'读取中…'}</small></div>
   <div className="rv-stat"><span>收款可核销</span><strong>{hasReceipt?'见收款单':'无收款单'}</strong><small>人民币 · 未核销余额</small></div>
   <div className="rv-stat"><span>待核销应收</span><strong>¥ {money(openReceivable)}</strong><small>{settles.length} 张销售结算单（老库 xsjsdml）</small></div>
   <div className="rv-stat"><span>责任岗</span><strong>结算会计（未分配）</strong><small>复核 资金主管（未分配）</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>待核销应收</h2>
    <p>按结算单分别核销，不得把一笔收款整笔冲销在单张应收上。</p>
    <div className="rv-todo">{rows.map(item=><div key={item.id} className="rv-todo-item">
      <span className="rv-todo-line"><strong>{item.id}</strong><em className="rv-tag wait">未核销 ¥ {money(item.pending)}</em></span>
      <span className="rv-todo-meta"><span>客户 {item.order}（{item.customerCode}） · 应收 <b>¥ {money(item.issued)}</b></span><span>已核销 ¥ {money(item.allocated)}</span></span>
      <span className="rv-todo-meta"><span>结算日 {item.due}</span><span>核销记录 0 笔</span></span>
    </div>)}{!rows.length&&!loadErr&&<p className="rv-note">没有销售结算单；核销无从发生，不摆样例单据。</p>}{loadErr&&<p className="rv-note warn">读取失败：{loadErr}</p>}</div>
    <div className="rv-exception">
     <article className="warn"><strong>余额口径</strong>应收余额＝应收金额−已核销；收款余额＝到账金额−已核销。两边分别计算，不相互抵扣。</article>
     <article className="stop"><strong>部分核销余额</strong>一笔收款跨多张应收时逐单填写；未分配部分保留为预收余额，不提前结转任何一张应收单，也不整笔冲销单张应收。</article>
    </div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>填写本次核销金额</h2>
    <p>逐单填写，金额最多两位小数，不得超过该单未核销余额。当前没有收款单，核销金额无处落账。</p>
    <div className="rv-form">
     {rows.map(item=><label className="rv-field" key={item.id}>{item.id} · 最多 {money(item.pending)} 元
      <input type="number" min="0" step="0.01" inputMode="decimal" value={item.value} placeholder="0.00" disabled={!hasReceipt}
       onChange={event=>{const next=event.target.value;setAmounts(previous=>({...previous,[item.id]:next}));setPreview(null);}}/>
     </label>)}
     <div className="rv-actions">
      <button type="button" className="rv-btn" disabled={!hasReceipt} onClick={()=>{setAmounts(Object.fromEntries(receivables.slice(0,2).map(r=>[r.id,String(r.pending)])));setPreview(null);}}>按未核销余额填满</button>
      <button type="button" className="rv-btn primary" disabled={!valid} onClick={()=>setPreview({total,rest})}>预览核销结果</button>
     </div>
    </div>
    {!hasReceipt&&<p className="rv-note warn" style={{marginTop:10}}>库内 0 张收款单（payment 0 行），没有可分配金额；先在收款工作区登记实际收款，再回本页核销。</p>}
    {anyInvalid&&<p className="rv-note warn" style={{marginTop:10}}>金额格式不正确，请填写大于 0 且最多两位小数的金额。</p>}
    {overRow&&<p className="rv-note warn" style={{marginTop:10}}>{overRow.id} 本次核销超过未核销余额 {money(overRow.pending)} 元，请调整。</p>}
    {preview?<div className="rv-outcome"><strong>核销结果 · 草稿未提交</strong>
      <p>本次核销合计 ¥ {money(preview.total)}；收款单未登记，无法扣减收款余额。</p>
      {numeric.filter(item=>item.num).map(item=><p key={item.id}>{item.id}：未核销 ¥ {money(item.pending)} → ¥ {money(item.pending-item.num)}</p>)}
      <p>本次填写不上账、不生成核销记录、不改变应收余额与实际收款；核销须在工作区按权限办理。</p>
    </div>:<p className="rv-note" style={{marginTop:10}}>填写金额后可预览应收余额变化。</p>}
    <div className="rv-links"><a href="#foreign-currency-match-demo">外币核销对照 →</a><a href="#receivable-preview">应收跟进 →</a><a href="#finance">核销工作区 →</a></div>
   </section>
  </div>
 </main>;
}
