// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../financeTaskRouteVisual/reviewShell.css';

const cases={
 partial:{name:'部分到账',tag:'待继续跟进',tone:'wait',due:'¥ 160,000.00',received:'¥ 60,000.00',remaining:'¥ 100,000.00',age:'31 天',dueDate:'2026-12-10',code:'JS-2026-0187',period:'2026 年 11 月',owner:'结算会计 · 周宁',item:'JS-2026-0187 · 客户 华辰制造',
  detail:'客户已支付 60,000.00 元，剩余 100,000.00 元未到账；部分到账按笔登记，不提前结转整张应收。',
  history:[['2026-11-05','开具结算单 JS-2026-0187 · ¥ 160,000.00'],['2026-11-12','到账 60,000.00 元 · SK-2026-0407'],['2026-11-14','客户回复余款 12 月 10 日前支付']],
  next:'结算会计跟进余款到账；销售确认客户付款计划。'},
 pending:{name:'到账待核',tag:'等待确认',tone:'stop',due:'¥ 64,000.00',received:'待核对',remaining:'待核对',age:'12 天',dueDate:'2026-12-20',code:'JS-2026-0198',period:'2026 年 11 月',owner:'出纳 林明 · 结算会计 周宁',item:'JS-2026-0198 · 客户 恒昌电子',
  detail:'银行流水出现一笔 64,000.00 元入账，尚未与结算单匹配；确认前不登记为已收。',
  history:[['2026-11-08','开具结算单 JS-2026-0198 · ¥ 64,000.00'],['2026-11-13','银行流水出现 64,000.00 元 · 付款方待认领']],
  next:'出纳核对回单付款方，结算会计匹配结算单后再登记。'},
};

export default function ReceivablePreview(){
 const [selected,setSelected]=useWorkspaceState('receivable-preview-selected','partial');
 const current=cases[selected]||cases.partial;
 return <main className="rv">
  <header className="rv-top"><div><p className="rv-kicker">财务工作台 / 收款与核对</p><h1>应收与收款跟进</h1><p>应收金额、已收金额与待收余额分别列示；到账未匹配时保持待核。</p></div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>本期待办</span><strong>2 张结算单</strong><small>部分到账 1 · 到账待核 1</small></div>
   <div className="rv-stat"><span>结算单</span><strong>JS-2026-0187</strong><small>客户 华辰制造 · 2026 年 11 月</small></div>
   <div className="rv-stat"><span>应收金额</span><strong>¥ 160,000.00</strong><small>含税 · 到期 2026-12-10</small></div>
   <div className="rv-stat"><span>已收 / 待收</span><strong>¥ 60,000.00 / ¥ 100,000.00</strong><small>已收来自 SK-2026-0407 · 待收账龄 31 天 · 结算会计 周宁</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>选择查看情形</h2>
    <p>同一客户的两笔应收分别查看，状态不互相影响。</p>
    <div className="rv-todo">{Object.entries(cases).map(([id,item])=><button type="button" key={id} className="rv-todo-item" aria-pressed={selected===id} onClick={()=>setSelected(id)}>
     <span className="rv-todo-line"><strong>{item.code}</strong><em className={'rv-tag '+(item.tone||'')}>{item.tag}</em></span>
     <span className="rv-todo-meta"><span>{item.item} · {item.name}</span></span>
     <span className="rv-todo-meta"><b>应收 {item.due}</b><span>已收 {item.received}</span></span>
     <span className="rv-todo-meta"><span>待收 {item.remaining} · 账龄 {item.age}</span></span>
     <span className="rv-todo-meta"><span>{item.period}</span><span>责任岗 {item.owner}</span></span>
    </button>)}</div>
    <div className="rv-exception">
     <article className="warn"><strong>部分到账按笔登记</strong>未收部分保留在应收余额，不整单结转，也不冲减其他单据。</article>
     <article className="stop"><strong>到账未匹配不计已收</strong>银行流水未认领、未与结算单匹配前，金额保持待核，不进入已收与账龄计算。</article>
    </div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>{current.name}</h2>
    <p>{current.detail}</p>
    <dl className="rv-facts">
     <div><dt>结算单</dt><dd>{current.code}</dd></div>
     <div><dt>应收金额</dt><dd>{current.due}</dd></div>
     <div><dt>已收金额</dt><dd>{current.received}</dd></div>
     <div><dt>待收余额</dt><dd>{current.remaining}</dd></div>
     <div><dt>到期日</dt><dd>{current.dueDate}</dd></div>
     <div><dt>账龄</dt><dd>{current.age}</dd></div>
     <div><dt>所属期间</dt><dd>{current.period}</dd></div>
     <div><dt>责任岗</dt><dd>{current.owner}</dd></div>
    </dl>
    <ul className="rv-list">{current.history.map(([date,text])=><li key={date}><strong>{date}</strong> {text}</li>)}</ul>
    <div className="rv-note"><strong>下一步</strong> {current.next}</div>
    <p className="rv-note" style={{marginTop:10}}>本页只做查看，不登记收款、不核销、不修改账龄；收款以银行回单为准。</p>
    <div className="rv-links"><a href="#payment-allocation-demo">按单据核销 →</a><a href="#finance">核销工作区 →</a></div>
   </section>
  </div>
 </main>;
}
