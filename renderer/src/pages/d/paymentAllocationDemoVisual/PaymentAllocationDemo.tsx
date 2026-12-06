// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './paymentAllocationDemo.css';
import '../financeTaskRouteVisual/reviewShell.css';

const receipt={id:'SK-2026-0412',total:120000,pending:120000,date:'2026-11-12',account:'基本户 · 尾号 1234',period:'2026 年 11 月',owner:'结算会计 · 周宁'};
const receivables=[
 {id:'YS-2026-0187',order:'SO-2026-0311',issued:160000,allocated:60000,pending:100000,due:'2026-12-10'},
 {id:'YS-2026-0188',order:'SO-2026-0324',issued:40000,allocated:20000,pending:20000,due:'2026-12-25'},
];
const money=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
const parse=text=>/^\d+(\.\d{1,2})?$/.test(text)?Number(text):null;

export default function PaymentAllocationDemo(){
 const [amounts,setAmounts]=useState({});
 const [preview,setPreview]=useState(null);
 const rows=receivables.map(item=>({...item,value:amounts[item.id]??''}));
 const numeric=rows.map(item=>({...item,num:parse(item.value)}));
 const filled=numeric.filter(item=>item.num!==null);
 const total=filled.reduce((sum,item)=>sum+item.num,0);
 const overRow=numeric.find(item=>item.num!==null&&item.num>item.pending);
 const overReceipt=total>receipt.pending;
 const anyInvalid=numeric.some(item=>item.value!==''&&item.num===null);
 const valid=filled.length>0&&!overRow&&!overReceipt&&!anyInvalid;
 const rest=receipt.pending-total;
 return <main className="rv allocation-page">
  <header className="rv-top"><div><p className="rv-kicker">资金与核销 / 收款核销</p><h1>收款按单据核销</h1><p>一笔收款可对应多张应收单，逐单填写核销金额，未核销部分保留为预收。</p></div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>收款单</span><strong>{receipt.id}</strong><small>{receipt.date} 到账 · {receipt.account}</small></div>
   <div className="rv-stat"><span>收款可核销</span><strong>¥ {money(receipt.pending)}</strong><small>人民币 · 未核销余额</small></div>
   <div className="rv-stat"><span>待核销应收</span><strong>¥ 120,000.00</strong><small>2 张应收单 · 期间 {receipt.period}</small></div>
   <div className="rv-stat"><span>责任岗</span><strong>结算会计 · 周宁</strong><small>复核 资金主管 陈启</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>待核销应收</h2>
    <p>按订单分别核销，不得把一笔收款整笔冲销在单张应收上。</p>
    <div className="rv-todo">{rows.map(item=><div key={item.id} className="rv-todo-item">
      <span className="rv-todo-line"><strong>{item.id}</strong><em className="rv-tag wait">未核销 ¥ {money(item.pending)}</em></span>
      <span className="rv-todo-meta"><span>订单 {item.order} · 应收 <b>¥ {money(item.issued)}</b></span><span>已核销 ¥ {money(item.allocated)}</span></span>
      <span className="rv-todo-meta"><span>到期日 {item.due}</span><span>期间 {receipt.period}</span></span>
    </div>)}</div>
    <div className="rv-exception">
     <article className="warn"><strong>余额口径</strong>应收余额＝应收金额−已核销；收款余额＝到账金额−已核销。两边分别计算，不相互抵扣。</article>
     <article className="stop"><strong>部分核销余额</strong>一笔收款跨多张应收时逐单填写；未分配部分保留为预收余额，不提前结转任何一张应收单，也不整笔冲销单张应收。</article>
    </div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>填写本次核销金额</h2>
    <p>逐单填写，金额最多两位小数，不得超过该单未核销余额。</p>
    <div className="rv-form">
     {rows.map(item=><label className="rv-field" key={item.id}>{item.id} · 最多 {money(item.pending)} 元
      <input type="number" min="0" step="0.01" inputMode="decimal" value={item.value} placeholder="0.00"
       onChange={event=>{const next=event.target.value;setAmounts(previous=>({...previous,[item.id]:next}));setPreview(null);}}/>
     </label>)}
     <div className="rv-actions">
      <button type="button" className="rv-btn" onClick={()=>{setAmounts({'YS-2026-0187':'60000','YS-2026-0188':'20000'});setPreview(null);}}>按最小余额核销</button>
      <button type="button" className="rv-btn" onClick={()=>{setAmounts({'YS-2026-0187':'100000','YS-2026-0188':'20000'});setPreview(null);}}>全部核销 120,000.00</button>
      <button type="button" className="rv-btn primary" disabled={!valid} onClick={()=>setPreview({total,rest})}>预览核销结果</button>
     </div>
    </div>
    {anyInvalid&&<p className="rv-note warn" style={{marginTop:10}}>金额格式不正确，请填写大于 0 且最多两位小数的金额。</p>}
    {overRow&&<p className="rv-note warn" style={{marginTop:10}}>{overRow.id} 本次核销超过未核销余额 {money(overRow.pending)} 元，请调整。</p>}
    {!overRow&&overReceipt&&<p className="rv-note warn" style={{marginTop:10}}>本次合计 ¥ {money(total)} 超过收款可核销 ¥ {money(receipt.pending)}，请调整。</p>}
    {preview?<div className="rv-outcome"><strong>核销结果 · 草稿未提交</strong>
      <p>收款 {receipt.id}：到账 ¥ {money(receipt.pending)} → 本次核销 ¥ {money(preview.total)} → 收款剩余 ¥ {money(preview.rest)}</p>
      {numeric.filter(item=>item.num).map(item=><p key={item.id}>{item.id}：未核销 ¥ {money(item.pending)} → ¥ {money(item.pending-item.num)}</p>)}
      <p>{preview.rest>0?`收款余 ¥ ${money(preview.rest)} 保留为预收，后续到账时再核销。`:'收款已全部核销，无预收余额。'}</p>
      <p>核销后两张应收单分别结转，不做合并结转。</p>
      <p>本次填写不上账、不生成核销记录、不改变应收余额与实际收款；核销须在工作区按权限办理。</p>
    </div>:<p className="rv-note" style={{marginTop:10}}>填写金额后可预览两边余额变化。</p>}
    <p className="rv-note" style={{marginTop:10}}>本次填写不上账、不生成核销记录、不改变应收余额与实际收款；提交需在工作区按权限办理。</p>
    <div className="rv-links"><a href="#foreign-currency-match-demo">外币核销对照 →</a><a href="#receivable-preview">应收跟进 →</a><a href="#finance">核销工作区 →</a></div>
   </section>
  </div>
 </main>;
}
