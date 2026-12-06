// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './taxComparisonDemo.css';
import '../financeTaskRouteVisual/reviewShell.css';

const quote={id:'BJ-2026-1218',customer:'华辰制造',product:'铝型材 A-01',net:10000,rate:13,tax:1300,gross:11300,valid:'2026-12-31'};
const todos=[
 {code:'BJ-2026-1218',name:'华辰制造 · 铝型材 A-01',amount:'含税 ¥ 11,300.00 · 不含税 ¥ 10,000.00 · 税率 13%',status:'口径待核对',tone:'wait',period:'2026 年 11 月',owner:'定价 销售 刘洋'},
 {code:'BJ-2026-1224',name:'瑞和铝业 · 铝型材 B-02',amount:'含税 ¥ 7,080.00 · 不含税 ¥ 6,000.00 · 税率 18%',status:'税率待确认',tone:'stop',period:'2026 年 11 月',owner:'定价 销售 刘洋'},
 {code:'BJ-2026-1231',name:'恒昌电子 · 精加工件 C-03',amount:'含税 ¥ 2,260.00 · 不含税 ¥ 2,000.00 · 税率 13%',status:'已核对',tone:'done',period:'2026 年 11 月',owner:'财务 税务 王岚'},
];
const money=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});

export default function TaxComparisonDemo(){
 const [view,setView]=useState('gross');
 const [net,setNet]=useState('10000');
 const [rate,setRate]=useState('13');
 const [preview,setPreview]=useState(false);
 const netValid=/^\d+(\.\d{1,2})?$/.test(net)&&Number(net)>0;
 const rateValid=/^\d+(\.\d{1,2})?$/.test(rate)&&Number(rate)>=0&&Number(rate)<=100;
 const tax=Math.round(Number(net)*Number(rate))/100;
 return <main className="rv tcd-page">
  <header className="rv-top"><div><p className="rv-kicker">财务结算 / 价税对照</p><h1>报价价税构成核对</h1><p>不含税金额、税额与含税金额同一报价的两种口径，分别计算、不相互叠加。</p></div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>本期待办</span><strong>3 张报价单</strong><small>口径待核对 1 · 税率待确认 1 · 已核对 1</small></div>
   <div className="rv-stat"><span>报价单</span><strong>{quote.id}</strong><small>{quote.customer} · {quote.product}</small></div>
   <div className="rv-stat"><span>不含税金额</span><strong>¥ {money(quote.net)}</strong><small>铝型材销售 · 税率 13%</small></div>
   <div className="rv-stat"><span>含税金额</span><strong>¥ {money(quote.gross)}</strong><small>有效期至 {quote.valid} · 2026 年 11 月</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>本期待核对报价</h2>
    <p>先看待核对报价单，再选择查看口径。</p>
    <div className="rv-todo">{todos.map(item=><button type="button" key={item.code} className="rv-todo-item" aria-pressed={item.code===quote.id} onClick={()=>{setPreview(false);}}>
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
     <div><dt>不含税</dt><dd>¥ {money(quote.net)}</dd></div>
     <div><dt>税率</dt><dd>{quote.rate}%</dd></div>
     <div><dt>税额</dt><dd>¥ {money(quote.tax)}</dd></div>
     <div><dt>含税</dt><dd>¥ {money(quote.gross)}</dd></div>
    </dl>
    <div className="rv-exception">
     <article className="warn"><strong>口径不能相加</strong>含税 11,300.00 元与不含税 10,000.00 元相加会重复计税额，报价与合同只能选用一种口径。</article>
     <article className="stop"><strong>混合税率须分行</strong>存在折扣、运费或混合税率时须分行计算后再汇总；不同税率的金额不得合并为一行。</article>
    </div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>{view==='gross'?'含税视角':'不含税视角'}</h2>
    <p>{view==='gross'?'含税金额为对客户报价口径，开票金额需与合同约定一致。':'不含税金额用于核算收入与税额，不作为对客户报价。'}</p>
    <div className="rv-note" style={{fontSize:20,color:'var(--ink)',fontWeight:600,padding:'14px'}}>¥ {money(view==='gross'?quote.gross:quote.net)}</div>
    <dl className="rv-facts">
     <div><dt>计算式</dt><dd>¥ 10,000.00 × 13% ＝ ¥ 1,300.00</dd></div>
     <div><dt>含税金额</dt><dd>¥ 10,000.00 ＋ ¥ 1,300.00 ＝ ¥ 11,300.00</dd></div>
     <div><dt>适用依据</dt><dd>报价单 {quote.id} · 增值税一般计税</dd></div>
     <div><dt>所属期间</dt><dd>2026 年 11 月</dd></div>
     <div><dt>责任岗</dt><dd>定价 销售 刘洋 · 复核 财务 税务 王岚</dd></div>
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
      <button type="button" className="rv-btn" onClick={()=>{setNet('10000');setRate('13');setPreview(false);}}>恢复原报价金额</button>
     </div>
    </div>
    {!netValid||!rateValid?<p className="rv-note warn" style={{marginTop:10}}>请填写大于 0 的不含税金额与 0 至 100 的税率。</p>:preview?<div className="rv-outcome"><strong>试算结果 · 不改变原报价</strong>
     <p>不含税 ¥ {money(Number(net))} × {Number(rate)}% ＝ 税额 ¥ {money(tax)}</p>
     <p>含税合计 ¥ {money(Number(net)+tax)}</p>
     <p>原报价 {quote.id} 仍为含税 ¥ 11,300.00，未生成发票或报价变更。</p>
     <p>本次试算不上账、不开票、不修改报价单；税率与金额以报价单及实际票据为准。</p>
    </div>:<p className="rv-note" style={{marginTop:10}}>填写后可试算其他金额，试算不影响原报价。</p>}

    <div className="rv-note warn" style={{marginTop:10}}><strong>例外</strong> 存在折扣、运费或混合税率时须分行计算后再汇总；不同税率的金额不得合并为一行。</div>
    <p className="rv-note" style={{marginTop:10}}>本页不生成发票、不审核、不付款；税率与金额以报价单及实际票据为准。</p>
    <div className="rv-links"><a href="#quotation">报价工作区 →</a><a href="#finance-task-route">财务工作台 →</a></div>
   </section>
  </div>
 </main>;
}
