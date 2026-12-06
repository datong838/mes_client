// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './bankAccountDemo.css';
import '../financeTaskRouteVisual/reviewShell.css';

const accounts=[ {id:'a',code:'ACC-2026-0187',name:'基本存款账户',bank:'城东支行',masked:'•••• •••• 1234',purpose:'客户回款、日常收付',status:'使用中',tone:'done',manager:'出纳 · 林明',checked:'2026-11-10',limit:'单笔 500,000.00 元以上需复核',amount:'¥ 1,284,600.00',period:'2026 年 11 月',pending:'用途与收款单一致',note:'用于客户回款与供应商付款，收付款单据须与账户用途一致。'},
 {id:'b',code:'ACC-2026-0188',name:'一般存款账户',bank:'城南支行',masked:'•••• •••• 5678',purpose:'供应商付款专用',status:'待重新核对',tone:'wait',manager:'出纳 · 周宁',checked:'2026-09-28',limit:'单笔 200,000.00 元以上需复核',amount:'¥ 386,240.00',period:'2026 年 11 月',pending:'开户资料变更，用途待重新确认',note:'开户资料近期变更，账户用途与授权需重新核对后启用。'},
 {id:'c',code:'ACC-2026-0189',name:'外币结算账户',bank:'城东支行',masked:'•••• •••• 9012',purpose:'外币收款 · USD',status:'使用中',tone:'done',manager:'结算会计 · 周宁',checked:'2026-11-05',limit:'结汇需资金主管审批',amount:'USD 210,000.00',period:'2026 年 11 月',pending:'本期已收 1 笔外币款待核销',note:'仅用于外币收款与结汇，不与人民币账户混用。'},
];

export default function BankAccountDemo({onBack}){
 const [selected,setSelected]=useState('a');
 const [note,setNote]=useState('');
 const [preview,setPreview]=useState(false);
 const current=accounts.find(item=>item.id===selected)||accounts[0];
 return <main className="rv bank-account-demo">
  <header className="rv-top"><div><p className="rv-kicker">财务工作台 / 账户资料</p><h1>银行账户与收付用途</h1><p>核对账户用途、开户行和授权范围；账号始终遮蔽，完整账号不在页面展示。</p></div><button type="button" className="rv-back" onClick={()=>onBack?onBack():(window.location.hash='#finance-task-route')}>返回财务工作台</button></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>本期待办</span><strong>3 个账户</strong><small>基本户 1 · 一般户 1 · 外币户 1</small></div>
   <div className="rv-stat"><span>待重新核对</span><strong>1 个 · ACC-2026-0188</strong><small>一般户 · 开户资料变更</small></div>
   <div className="rv-stat"><span>本期余额合计</span><strong>¥ 1,670,840.00</strong><small>另 USD 210,000.00 外币户</small></div>
   <div className="rv-stat"><span>期间 / 责任岗</span><strong>2026 年 11 月</strong><small>出纳 · 林明 · 复核 资金主管 陈启</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>本期待办账户</h2>
    <p>按状态排列，先处理待重新核对的账户；账号始终遮蔽。</p>
    <div className="rv-todo">{accounts.map(item=><button type="button" key={item.id} className="rv-todo-item" aria-pressed={current.id===item.id} onClick={()=>{setSelected(item.id);setPreview(false);}}>
      <span className="rv-todo-line"><strong>{item.code} · {item.name}</strong><em className={'rv-tag '+(item.tone||'')}>{item.status}</em></span>
      <span className="rv-todo-meta"><span>用途 {item.purpose}</span><span>余额 <b>{item.amount}</b></span><span>期间 {item.period}</span></span>
      <span className="rv-todo-meta"><span>责任岗 {item.manager}</span><span>{item.pending}</span></span>
    </button>)}</div>
    <div className="rv-note warn" style={{marginTop:11}}><strong>受限资料</strong> 完整账号、印鉴与网银权限不在本页显示；需要核对时按授权流程由资金主管办理。</div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>{current.code} · {current.name}</h2>
    <p>{current.note}</p>
    <dl className="rv-facts">
     <div><dt>账户编号</dt><dd>{current.code}</dd></div>
     <div><dt>开户银行</dt><dd>{current.bank}</dd></div>
     <div><dt>账号</dt><dd>{current.masked}（已遮蔽）</dd></div>
     <div><dt>账户用途</dt><dd>{current.purpose}</dd></div>
     <div><dt>本期余额</dt><dd>{current.amount}</dd></div>
     <div><dt>授权范围</dt><dd>{current.limit}</dd></div>
     <div><dt>账户管理员</dt><dd>{current.manager}</dd></div>
     <div><dt>最近核对</dt><dd>{current.checked}</dd></div>
     <div><dt>当前期间</dt><dd>{current.period}</dd></div>
     <div><dt>当前状态</dt><dd>{current.status}</dd></div>
     <div><dt>本期事项</dt><dd>{current.pending}</dd></div>
    </dl>
    <div className="rv-exception">
     <article className={current.tone==='wait'?'':'ok'}><strong>当前状态与责任</strong>{current.status==='使用中'?'本期该账户可直接承接用途相符的收付款单据；单笔超过授权范围时仍须资金主管复核。':'本期该账户仍为待重新核对，开户资料变更未确认前不启用新的付款用途，已在途款项仍按原受准记录处理。'}</article>
     <article className="warn"><strong>账号遮蔽规则</strong>本页只显示账户别名与尾四位，完整账号不随页面下发；尾号不可读时也不推断账户不存在。</article>
    </div>
    <div className="rv-form">
     <label className="rv-field">本次核对说明
      <textarea rows="3" value={note} placeholder="填写与银行核对的用途、授权或状态结果" onChange={event=>{setNote(event.target.value);setPreview(false);}}/>
     </label>
     <div className="rv-actions"><button type="button" className="rv-btn primary" disabled={note.trim().length<2} onClick={()=>setPreview(true)}>预览核对记录</button></div>
    </div>
    {preview?<div className="rv-outcome"><strong>账户核对记录 · 未提交</strong>
     <p>{current.code} · {current.name} · {current.bank} · {current.masked}</p>
     <p>核对时间：2026-11-14 · 核对人：林明 · 期间 {current.period}</p>
     <p>核对说明：{note.trim()}</p>
     <p>账户状态、用途与本期余额均未改变，记录未写入账户资料。</p>
    </div>:<p className="rv-note" style={{marginTop:10}}>填写后可预览核对记录。</p>}
    <p className="rv-note" style={{marginTop:10}}>本页不上账、不修改账户资料、不发起支付；账户变更需走审批并留存原件。</p>
    <div className="rv-links"><a href="#payments">收付款工作区 →</a><a href="#finance-task-route">财务工作台 →</a></div>
   </section>
  </div>
 </main>;
}
