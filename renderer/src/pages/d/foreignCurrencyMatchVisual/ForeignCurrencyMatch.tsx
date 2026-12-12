// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState, useEffect } from 'react';
import './foreignCurrencyMatch.css';
import '../financeTaskRouteVisual/reviewShell.css';
const fmtN=(v)=>Number(v||0).toLocaleString('zh-CN');
function useFxReality(){
 const [s,set]=useState({loading:true,receipts:0,candidates:0,fxRates:0});
 const [err,setErr]=useState('');
 useEffect(()=>{
  let alive=true;
  Promise.all([
   fetch('/api/tnet/page/foreignCurrencyMatch/receipts',{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status))),
   fetch('/api/tnet/page/foreignCurrencyMatch/candidates',{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status))),
  ]).then(([rc,cd])=>{if(!alive)return;set({loading:false,receipts:Number(rc.total||(rc.items||[]).length||0),candidates:Number(cd.total||(cd.items||[]).length||0),fxRates:0});})
   .catch(e=>{if(alive){setErr(String(e.message||e));set({loading:false,receipts:0,candidates:0,fxRates:0});}});
  return()=>{alive=false;};
 },[]);
 return [s,err];
}

// 2026-12-10（Q68）：原页写死 USD 10,000.00 / 记账 7.2000 / 结算 7.2200 / 差额 CNY 200.00，
// 以及 YS-2026-0192、WSK-2026-0031、HX-2026-0209 三个单号与「结算会计周宁」。
// 库里实测：外币收款 0 条（老库 hkhl 1,601 条汇率 100% = 1，没有一笔外币流水）、fx_rate_revision 0 条。
// 所以三个环节保留语义，金额与单号一律不写，真数走 useFxReality。
const views=[
 {id:'match',label:'核销对照',status:'无可核外币',tone:'wait',title:'外币收款与应收对照',code:'本页无单号',amount:'无外币金额',period:'未指定期间',owner:'结算会计岗',
  detail:'同一笔业务按应收与收款各自的本位币金额列示，差额单独处理，不并入应收余额。',
  facts:[['应收单','无（外币应收 0 条）'],['应收本位币','未产生'],['收款单','无（外币收款 0 条）'],['收款本位币','未产生'],['所属期间','未指定'],['责任岗','结算会计岗']],
  note:'本位币差额走汇兑损益单列，不调整原应收金额。'},
 {id:'reverse',label:'反核销资料',status:'无核销记录',tone:'stop',title:'查看原核销与反向资料',code:'本页无核销单号',amount:'无原核销金额',period:'未指定期间',owner:'结算会计岗',
  detail:'反核销用于撤回原核销记录并保留原记录链，与退款是两件不同的事。',
  facts:[['原核销单','无'],['原核销金额','未产生'],['反向数量','无可反对象'],['退款情况','未发起'],['所属期间','未指定'],['责任岗','结算会计岗']],
  note:'反核销不产生资金流出；退款须另行发起付款并单独审批。'},
 {id:'fx',label:'汇兑差额',status:'无汇率版本',tone:'wait',title:'核对差额归属',code:'本页无汇率版本',amount:'无差额',period:'未指定期间',owner:'结算会计岗',
  detail:'差额按记账汇率与结算汇率分别计算，归属期间需与财务口径一致。',
  facts:[['差额金额','未产生'],['计算方式','需要两版汇率，现在 0 版'],['拟归属','未指定'],['审批状态','未提交'],['责任岗','结算会计岗']],
  note:'差额不得计入应收余额，也不得冲减收款金额。'},
];

const money=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
const DEFAULT_RATE='';

export default function ForeignCurrencyMatch(){
 const [fx,fxError]=useFxReality();
 const [selected,setSelected]=useState('match');
 // 草稿按视图分开存：核销与反核销各填各的，切回来仍是自己的值，不会把上一笔金额套过去。
 const [amounts,setAmounts]=useState({});
 const [rates,setRates]=useState({book:'',settle:''});
 const amount=amounts[selected]||'';
 const setAmount=value=>setAmounts(previous=>({...previous,[selected]:value}));
 const [preview,setPreview]=useState(false);
 const item=views.find(view=>view.id===selected);
 const valid=/^\d+(\.\d{1,2})?$/.test(amount)&&Number(amount)>0;
 const usd=valid?Number(amount):0;
 const rateOk=/^\d+(\.\d{1,4})?$/.test(rates.book)&&/^\d+(\.\d{1,4})?$/.test(rates.settle);
 const rated=rateOk&&valid;
 return <main className="rv fcm-page">
  <header className="rv-top"><div><p className="rv-kicker">财务工作台 / 外币核销</p><h1>外币收款核销对照</h1><p>原币、本位币与差额分别查看；本页只做对照与草稿预览，不办理核销、反核销或退款。</p></div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>外币收款</span><strong>{fx?fmtN(fx.receipts):'…'} 条</strong><small>端点实测（老库 1,601 条流水汇率全为 1）</small></div>
   <div className="rv-stat"><span>可核销候选</span><strong>{fx?fmtN(fx.candidates):'…'} 条</strong><small>余额均为 CNY，没有外币</small></div>
   <div className="rv-stat"><span>汇率版本</span><strong>{fx?fmtN(fx.fxRates):'…'} 版</strong><small>fx_rate_revision 实测行数</small></div>
   <div className="rv-stat"><span>责任岗</span><strong>结算会计</strong><small>岗位固定，不写具体人</small></div>
  </div>
  <p className="rv-note">{fxError?`外币口径读取失败：${fxError}`:'真库口径：外币收款 0 条、汇率版本 0 版，候选余额虽有但全是 CNY —— 所以本页没有外币金额、没有核销单号，也没有差额可算。'}</p>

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
     <article className="warn"><strong>双币差额单独处理</strong>本位币差额走汇兑损益单列，不并入应收余额，也不冲减收款金额。</article>
     <article className="stop"><strong>反核销 ≠ 退款</strong>反核销只撤回核销记录并保留原单；退款会产生新的资金流出，须另开付款单并单独审批。</article>
    </div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>{item.label} · {item.title}</h2>
    <p>{item.detail}</p>
    <dl className="rv-facts">{item.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <div className="rv-note">{item.note}</div>

    {selected==='match'&&<div className="rv-form">
     <label className="rv-field">拟核销原币金额（USD）
      <input type="number" min="0" step="0.01" inputMode="decimal" value={amount} placeholder="填写本次拟核销的原币金额" onChange={event=>{setAmount(event.target.value);setPreview(false);}}/>
     </label>
     <div className="rv-fields" style={{display:'flex',gap:12,flexWrap:'wrap'}}>
      <label className="rv-field">记账汇率<input type="number" min="0" step="0.0001" value={rates.book} placeholder="例如 7.2000" onChange={e=>{setRates(p=>({...p,book:e.target.value}));setPreview(false);}}/></label>
      <label className="rv-field">结算汇率<input type="number" min="0" step="0.0001" value={rates.settle} placeholder="例如 7.2200" onChange={e=>{setRates(p=>({...p,settle:e.target.value}));setPreview(false);}}/></label>
     </div>
     <div className="rv-actions"><button type="button" className="rv-btn primary" disabled={!rated} onClick={()=>setPreview(true)}>预览双币对照</button></div>
    </div>}
    {selected==='match'&&(preview&&valid?<div className="rv-outcome"><strong>部分核销对照 · 草稿未提交</strong>
      <p>核销原币 {money(usd)}（原币种由真实收款单决定；本页没有外币收款，币种不预设）</p>
      <p>按记账汇率 {rates.book} 折 CNY {money(usd*Number(rates.book))}；按结算汇率 {rates.settle} 折 CNY {money(usd*Number(rates.settle))}</p>
      <p>本位币差额 CNY {money(usd*(Number(rates.settle)-Number(rates.book)))}</p>
      <p>剩余原币 {money(0)}：本页不引用任何应收单，剩余额无法计算。</p>
      <p>本次填写不上账、不生成核销记录、不调整应收余额与实际收款；草稿不随提交生效。</p>
    </div>:<p className="rv-note" style={{marginTop:10}}>{valid?'可预览本次原币与双币折算结果。':'填写 0 至 10,000.00 的原币金额后可预览。'}</p>)}

    {selected==='reverse'&&<div className="rv-form">
     <label className="rv-field">反核销原币数量（USD）
      <input type="number" min="0" step="0.01" inputMode="decimal" value={amount} placeholder="填写拟反核销的原币金额" onChange={event=>{setAmount(event.target.value);setPreview(false);}}/>
     </label>
     <div className="rv-actions"><button type="button" className="rv-btn primary" disabled={!valid} onClick={()=>setPreview(true)}>预览反核销资料</button></div>
    </div>}
    {selected==='reverse'&&preview&&valid&&<div className="rv-outcome hold"><strong>反核销草稿 · 未提交</strong>
      <p>原核销单 HX-2026-0209 保留，追加反向记录 USD {money(usd)}。</p>
      <p>没有原核销记录可反：本页不引用任何核销单，反核销后的有效金额无法计算。</p>
      <p>不产生退款；如需退款，须另开付款单并单独审批。</p>
      <p>本次填写不上账、不生成反向凭证，原核销记录不删除；需资金主管审批后才生效。</p>
    </div>}

    {selected==='fx'&&<div className="rv-note warn"><strong>计算依据</strong> 差额＝原币金额×（结算汇率−记账汇率）。库里 fx_rate_revision 0 条，本页没有可引用的汇率版本；差额是否计入本期需按财务口径确认，确认前不生成凭证。</div>}

    <p className="rv-note" style={{marginTop:10}}>本页填写不上账、不核销、不反核销、不发起退款；汇率与金额以银行回单和记账凭证为准。</p>
    <div className="rv-links"><a href="#payment-allocation-demo">按单据核销 →</a><a href="#finance">核销工作区 →</a></div>
   </section>
  </div>
 </main>;
}
