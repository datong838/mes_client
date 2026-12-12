// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../financeTaskRouteVisual/reviewShell.css';
import {useFinanceReality,describeFinance} from '../shared/useFinanceReality';

// 2026-12-10（Q68）：原来是两张编好的结算单（JS-2026-0187 ¥160,000 已收 ¥60,000、
// 结算会计「周宁」/ 出纳「林明」、到账 2026-11-12）。老库结算单只有 2 张（xsjsdml）、
// 结算行 16 条（xsjsdnr），资金流水 1,601 条；新实体侧 payment / cash_account_movement 都是 0。
// 所以这里只留两种情形要核对什么，编号与金额一律不写。
const cases={
 partial:{name:'部分到账',tag:'要逐笔核',tone:'wait',due:'应收金额以结算单为准',received:'按到账流水登记',remaining:'未收部分不提前结转',age:'按到期日算账龄',dueDate:'以结算单到期日为准',code:'本页无结算单编号',period:'以结算单所属期间为准',owner:'结算会计岗',item:'情形一 · 客户只付了一部分',
  detail:'客户只支付一部分时，按笔登记到账，不提前把整张应收结转掉。',
  history:[['第一步','拿结算单与客户回款对账'],['第二步','按到账流水登记已收金额'],['第三步','未收部分继续挂账并跟到期日']],
  next:'结算会计跟进余款到账；销售确认客户付款计划。'},
 pending:{name:'到账待核',tag:'先核付款方',tone:'stop',due:'应收金额以结算单为准',received:'银行流水先不登记为已收',remaining:'确认前保持待核',age:'未确认前不计账龄',dueDate:'以结算单到期日为准',code:'本页无结算单编号',period:'以结算单所属期间为准',owner:'出纳岗 · 结算会计岗',item:'情形二 · 银行有一笔钱但认不出是谁',
  detail:'银行流水出现一笔入账但尚未与结算单匹配时，确认前不登记为已收。',
  history:[['第一步','出纳核对回单付款方'],['第二步','结算会计匹配结算单'],['第三步','匹配成功后再登记已收']],
  next:'出纳核对回单付款方，结算会计匹配结算单后再登记。'},
};

export default function ReceivablePreview(){
 const real=useFinanceReality();
 const [selected,setSelected]=useWorkspaceState('receivable-preview-selected','partial');
 const current=cases[selected]||cases.partial;
 return <main className="rv">
  <header className="rv-top"><div><p className="rv-kicker">财务工作台 / 收款与核对</p><h1>应收与收款跟进</h1><p>应收金额、已收金额与待收余额分别列示；到账未匹配时保持待核。</p></div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>老库结算单</span><strong>2 张</strong><small>结算行 16 条（xsjsdml / xsjsdnr 实测）</small></div>
   <div className="rv-stat"><span>老库资金流水</span><strong>1,601 条</strong><small>含票据号与发生日，可逐笔核</small></div>
   <div className="rv-stat"><span>新实体收付记录</span><strong>{real.loading?'…':real.payments} 笔付款</strong><small>资金流水 {real.loading?'…':real.cashMovements} 条 · 收款登记未接入</small></div>
   <div className="rv-stat"><span>责任岗</span><strong>出纳 / 结算会计</strong><small>岗位固定，不写具体人</small></div>
  </div>
  <p className="rv-note">{describeFinance(real,'receivable')}</p>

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
