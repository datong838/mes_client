// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import {AiPageBlock} from '../../../components/chainNav/AiPageBlock';
import './taxComparison.css';
import '../financeTaskRouteVisual/reviewShell.css';
import {useFinanceReality,describeFinance} from '../shared/useFinanceReality';

// 2026-12-10（Q68）：原来写死一张报价单 BJ-2026-1218（不含税 ¥10,000 / 税 13% / 含税 ¥11,300）
// 与三条待核对记录（含「瑞和铝业」与两位人名）。customer_quote 0 行、tax_document 0 行 —— 没有报价就没有价税可对。
// 现在本页只剩两件事：说明价税口径，以及给一个本地试算器（试算不落账、不开票）。
const todos=[];
const money=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});

export default function TaxComparison(){
 const real=useFinanceReality();
 const [view,setView]=useState('gross');
 const [net,setNet]=useState('');
 const [rate,setRate]=useState('13');
 const [preview,setPreview]=useState(false);
 const netValid=/^\d+(\.\d{1,2})?$/.test(net)&&Number(net)>0;
 const rateValid=/^\d+(\.\d{1,2})?$/.test(rate)&&Number(rate)>=0&&Number(rate)<=100;
 const tax=Math.round(Number(net)*Number(rate))/100;
 return <main className="rv tcd-page">
  <header className="rv-top"><div><p className="rv-kicker">财务结算 / 价税对照</p><h1>报价价税构成核对</h1><p>不含税金额、税额与含税金额同一报价的两种口径，分别计算、不相互叠加。</p></div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>报价单</span><strong>{real.loading?'…':real.quotes} 张</strong><small>没有报价就没有价税可对</small></div>
   <div className="rv-stat"><span>税票</span><strong>{real.loading?'…':real.taxDocs} 张</strong><small>税票记录也还没有</small></div>
   <div className="rv-stat"><span>可识别客户</span><strong>{real.loading?'…':real.customers} 个</strong><small>来自销售订单的客户身份</small></div>
   <div className="rv-stat"><span>责任岗</span><strong>定价 / 税务复核</strong><small>岗位固定，不写具体人</small></div>
  </div>
  <p className="rv-note">{describeFinance(real,'tax')}</p>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>本期待核对报价</h2>
    <p>先看待核对报价单，再选择查看口径。</p>
    <div className="rv-todo">{todos.length===0&&<p className="rv-note" role="status">没有待核对的报价单：还没有报价记录，也就没有含税/不含税金额需要对。</p>}{todos.map(item=><button type="button" key={item.code} className="rv-todo-item" aria-pressed={false} onClick={()=>{setPreview(false);}}>
     <span className="rv-todo-line"><strong>{item.code}</strong><em className={'rv-tag '+(item.tone||'')}>{item.status}</em></span>
     <span className="rv-todo-meta"><span>{item.name}</span></span>
     <span className="rv-todo-meta"><b>{item.amount}</b></span>
     <span className="rv-todo-meta"><span>{item.period}</span><span>责任岗 {item.owner}</span></span>
    </button>)}</div>
    <div className="rv-tabs" style={{marginTop:11}}>
     <button type="button" aria-pressed={view==='gross'} onClick={()=>setView('gross')}>含税视角</button>
     <button type="button" aria-pressed={view==='net'} onClick={()=>setView('net')}>不含税视角</button>
    </div>
    <dl className="rv-facts" style={{marginTop:11}}>
     <div><dt>不含税</dt><dd>未产生</dd></div>
     <div><dt>税率</dt><dd>未产生</dd></div>
     <div><dt>税额</dt><dd>未产生</dd></div>
     <div><dt>含税</dt><dd>未产生</dd></div>
    </dl>
    <div className="rv-exception">
     <article className="warn"><strong>口径不能相加</strong>含税金额与不含税金额相加会重复计税额，报价与合同只能选用一种口径。</article>
     <article className="stop"><strong>混合税率须分行</strong>存在折扣、运费或混合税率时须分行计算后再汇总；不同税率的金额不得合并为一行。</article>
    </div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>{view==='gross'?'含税视角':'不含税视角'}</h2>
    <p>{view==='gross'?'含税金额为对客户报价口径，开票金额需与合同约定一致。':'不含税金额用于核算收入与税额，不作为对客户报价。'}</p>
    <div className="rv-note" style={{fontSize:20,color:'var(--ink)',fontWeight:600,padding:'14px'}}>{netValid?'¥ '+money(view==='gross'?Number(net)+tax:Number(net)):'填金额后试算'}</div>
    <dl className="rv-facts">
     <div><dt>计算式</dt><dd>{netValid?`¥ ${money(Number(net))} × ${Number(rate)}% ＝ ¥ ${money(tax)}`:'填入金额与税率后显示'}</dd></div>
     <div><dt>含税金额</dt><dd>{netValid?`¥ ${money(Number(net))} ＋ ¥ ${money(tax)} ＝ ¥ ${money(Number(net)+tax)}`:'填入金额与税率后显示'}</dd></div>
     <div><dt>适用依据</dt><dd>本页无报价单引用（暂无报价）· 增值税一般计税口径</dd></div>
     <div><dt>所属期间</dt><dd>待定</dd></div>
     <div><dt>责任岗</dt><dd>定价岗 · 税务复核岗</dd></div>
     <div><dt>当前状态</dt><dd>口径待核对</dd></div>
    </dl>

    <div className="rv-form">
     <label className="rv-field">试算不含税金额（元）
      <input type="number" min="0" step="0.01" inputMode="decimal" value={net} onChange={event=>{setNet(event.target.value);setPreview(false);}}/>
     </label>
     <label className="rv-field">试算税率（%）
      <input type="number" min="0" max="100" step="0.01" inputMode="decimal" value={rate} onChange={event=>{setRate(event.target.value);setPreview(false);}}/>
     </label>
     <div className="rv-actions">
      <button type="button" className="rv-btn primary" disabled={!netValid||!rateValid} onClick={()=>setPreview(true)}>预览试算</button>
      <button type="button" className="rv-btn" onClick={()=>{setNet('');setRate('13');setPreview(false);}}>清空试算</button>
     </div>
    </div>
    {!netValid||!rateValid?<p className="rv-note warn" style={{marginTop:10}}>请填写大于 0 的不含税金额与 0 至 100 的税率。</p>:preview?<div className="rv-outcome"><strong>试算结果 · 不改变原报价</strong>
     <p>不含税 ¥ {money(Number(net))} × {Number(rate)}% ＝ 税额 ¥ {money(tax)}</p>
     <p>含税合计 ¥ {money(Number(net)+tax)}</p>
     <p>本页没有原报价可改：试算纯本地，未生成发票或报价变更。</p>
     <p>本次试算不上账、不开票、不修改报价单；税率与金额以报价单及实际票据为准。</p>
    </div>:<p className="rv-note" style={{marginTop:10}}>填写后可试算其他金额，试算不影响原报价。</p>}

    <div className="rv-note warn" style={{marginTop:10}}><strong>例外</strong> 存在折扣、运费或混合税率时须分行计算后再汇总；不同税率的金额不得合并为一行。</div>
    <p className="rv-note" style={{marginTop:10}}>本页不生成发票、不审核、不付款；税率与金额以报价单及实际票据为准。</p>
    <div className="rv-links"><a href="#quotation">报价工作区 →</a><a href="#finance-task-route">财务工作台 →</a></div>
   </section>
  </div>
 <AiPageBlock ws="taxComparisonReview" group="finance" role="报价审价岗" summary="先让 AI 核报价价税构成"/>
 </main>;
}
