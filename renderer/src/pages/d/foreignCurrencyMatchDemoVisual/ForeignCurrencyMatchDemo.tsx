// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import './foreignCurrencyMatchDemo.css';
import '../financeTaskRouteVisual/reviewShell.css';

const views=[
 {id:'match',label:'核销对照',status:'待核对',tone:'wait',title:'外币收款与应收对照',code:'YS-2026-0192 / WSK-2026-0031',amount:'USD 10,000.00 · 本位币差额 CNY 200.00',period:'2026 年 11 月',owner:'结算会计 · 周宁',
  detail:'同一笔业务分别按应收与收款记录的本位币金额列示，差额单独处理，不并入应收余额。',
  facts:[['应收单','YS-2026-0192 · USD 10,000.00'],['应收本位币','CNY 72,000.00 · 记账汇率 7.2000'],['收款单','WSK-2026-0031 · USD 10,000.00'],['收款本位币','CNY 72,200.00 · 结算汇率 7.2200'],['所属期间','2026 年 11 月'],['责任岗','结算会计 · 周宁 · 复核 资金主管 陈启']],
  note:'本位币差额 CNY 200.00 单独走汇兑损益，不调整原应收金额。'},
 {id:'reverse',label:'反核销资料',status:'需审批',tone:'stop',title:'查看原核销与反向资料',code:'HX-2026-0209',amount:'原核销 USD 10,000.00 · 退款未发起',period:'2026 年 11 月',owner:'结算会计 · 周宁',
  detail:'反核销用于撤回原核销记录并保留原记录链，与退款是两件不同的事。',
  facts:[['原核销单','HX-2026-0209'],['原核销金额','USD 10,000.00'],['反向数量','待核对'],['退款情况','未发起'],['所属期间','2026 年 11 月'],['责任岗','结算会计 · 周宁']],
  note:'反核销不产生资金流出；退款须另行发起付款并单独审批。'},
 {id:'fx',label:'汇兑差额',status:'待确认口径',tone:'wait',title:'核对差额归属',code:'WSK-2026-0031',amount:'本位币差额 CNY 200.00',period:'2026 年 11 月',owner:'结算会计 · 周宁',
  detail:'差额按记账汇率与结算汇率分别计算，归属期间需与财务口径一致。',
  facts:[['差额金额','CNY 200.00'],['计算方式','USD 10,000.00 ×（7.2200−7.2000）'],['拟归属','2026 年 11 月 · 汇兑损益'],['审批状态','未提交'],['责任岗','结算会计 · 周宁']],
  note:'差额不得计入应收余额，也不得冲减收款金额。'},
];
const money=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
const receiveRate=7.22,bookRate=7.2;

export default function ForeignCurrencyMatchDemo(){
 const [selected,setSelected]=useState('match');
 // 草稿按视图分开存：核销与反核销各填各的，切回来仍是自己的值，不会把上一笔金额套过去。
 const [amounts,setAmounts]=useState({});
 const amount=amounts[selected]||'';
 const setAmount=value=>setAmounts(previous=>({...previous,[selected]:value}));
 const [preview,setPreview]=useState(false);
 const item=views.find(view=>view.id===selected);
 const valid=/^\d+(\.\d{1,2})?$/.test(amount)&&Number(amount)>0&&Number(amount)<=10000;
 const usd=valid?Number(amount):0;
 return <main className="rv fcm-page">
  <header className="rv-top"><div><p className="rv-kicker">财务工作台 / 外币核销</p><h1>外币收款核销对照</h1><p>原币、本位币与差额分别查看；本页只做对照与草稿预览，不办理核销、反核销或退款。</p></div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>外币收款</span><strong>USD 10,000.00</strong><small>WSK-2026-0031 · 2026-11-12 到账</small></div>
   <div className="rv-stat"><span>应收本位币</span><strong>CNY 72,000.00</strong><small>记账汇率 7.2000 · YS-2026-0192</small></div>
   <div className="rv-stat"><span>收款本位币</span><strong>CNY 72,200.00</strong><small>结算汇率 7.2200 · WSK-2026-0031</small></div>
   <div className="rv-stat"><span>本位币差额</span><strong>CNY 200.00</strong><small>2026 年 11 月 · 结算会计 周宁 · 待确认口径</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>查看内容</h2>
    <p>核销对照、反核销资料与差额归属分别查看。</p>
    <div className="rv-todo">{views.map(view=><button type="button" key={view.id} className="rv-todo-item" aria-pressed={selected===view.id} onClick={()=>{setSelected(view.id);setPreview(false);}}>
     <span className="rv-todo-line"><strong>{view.code}</strong><em className={'rv-tag '+(view.tone||'')}>{view.status}</em></span>
     <span className="rv-todo-meta"><span>{view.label} · {view.title}</span></span>
     <span className="rv-todo-meta"><b>{view.amount}</b></span>
     <span className="rv-todo-meta"><span>{view.period}</span><span>责任岗 {view.owner}</span></span>
    </button>)}</div>
    <div className="rv-exception">
     <article className="warn"><strong>双币差额单独处理</strong>本位币差额 CNY 200.00 走汇兑损益单列，不并入应收余额，也不冲减收款金额。</article>
     <article className="stop"><strong>反核销 ≠ 退款</strong>反核销只撤回核销记录并保留原单（HX-2026-0209 仍可查）；退款会产生新的资金流出，须另开付款单并单独审批。</article>
    </div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>{item.label} · {item.title}</h2>
    <p>{item.detail}</p>
    <dl className="rv-facts">{item.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <div className="rv-note">{item.note}</div>

    {selected==='match'&&<div className="rv-form">
     <label className="rv-field">拟核销原币金额（USD）
      <input type="number" min="0" max="10000" step="0.01" inputMode="decimal" value={amount} placeholder="0.00（不超过 10,000.00）" onChange={event=>{setAmount(event.target.value);setPreview(false);}}/>
     </label>
     <div className="rv-actions"><button type="button" className="rv-btn primary" disabled={!valid} onClick={()=>setPreview(true)}>预览双币对照</button></div>
    </div>}
    {selected==='match'&&(preview&&valid?<div className="rv-outcome"><strong>部分核销对照 · 草稿未提交</strong>
      <p>核销原币 USD {money(usd)}，占应收原币 {((usd/10000)*100).toFixed(2)}%</p>
      <p>按记账汇率折 CNY {money(usd*bookRate)}；按结算汇率折 CNY {money(usd*receiveRate)}</p>
      <p>本位币差额 CNY {money(usd*(receiveRate-bookRate))}</p>
      <p>剩余原币 USD {money(10000-usd)}，未核销部分继续保留在应收 YS-2026-0192。</p>
      <p>本次填写不上账、不生成核销记录、不调整应收余额与实际收款；草稿不随提交生效。</p>
    </div>:<p className="rv-note" style={{marginTop:10}}>{valid?'可预览本次原币与双币折算结果。':'填写 0 至 10,000.00 的原币金额后可预览。'}</p>)}

    {selected==='reverse'&&<div className="rv-form">
     <label className="rv-field">反核销原币数量（USD）
      <input type="number" min="0" max="10000" step="0.01" inputMode="decimal" value={amount} placeholder="0.00" onChange={event=>{setAmount(event.target.value);setPreview(false);}}/>
     </label>
     <div className="rv-actions"><button type="button" className="rv-btn primary" disabled={!valid} onClick={()=>setPreview(true)}>预览反核销资料</button></div>
    </div>}
    {selected==='reverse'&&preview&&valid&&<div className="rv-outcome hold"><strong>反核销草稿 · 未提交</strong>
      <p>原核销单 HX-2026-0209 保留，追加反向记录 USD {money(usd)}。</p>
      <p>原核销 USD 10,000.00 → 反核销后有效 USD {money(10000-usd)}。</p>
      <p>不产生退款；如需退款，须另开付款单并单独审批。</p>
      <p>本次填写不上账、不生成反向凭证，原核销记录不删除；需资金主管审批后才生效。</p>
    </div>}

    {selected==='fx'&&<div className="rv-note warn"><strong>计算依据</strong> CNY 200.00＝USD 10,000.00×（7.2200−7.2000）。差额是否计入本期需按财务口径确认，确认前不生成凭证。</div>}

    <p className="rv-note" style={{marginTop:10}}>本页填写不上账、不核销、不反核销、不发起退款；汇率与金额以银行回单和记账凭证为准。</p>
    <div className="rv-links"><a href="#payment-allocation-demo">按单据核销 →</a><a href="#finance">核销工作区 →</a></div>
   </section>
  </div>
 </main>;
}
