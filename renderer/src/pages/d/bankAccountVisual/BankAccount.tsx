// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './bankAccount.css';
import '../financeTaskRouteVisual/reviewShell.css';
import {useBankAccounts} from './useBankAccounts';

export default function BankAccount({onBack}){
 const {rows:accounts,loading,error}=useBankAccounts();
 const [selected,setSelected]=useState('');
 const [note,setNote]=useState('');
 const [preview,setPreview]=useState(false);
 const current=accounts.find(item=>item.id===selected)||accounts[0]||null;
 return <main className="rv bank-account-demo">
  <header className="rv-top"><div><p className="rv-kicker">财务工作台 / 账户资料</p><h1>银行账户与收付用途</h1><p>核对账户用途、开户行和授权范围；账号始终遮蔽，完整账号不在页面展示。</p></div><button type="button" className="rv-back" onClick={()=>onBack?onBack():(window.location.hash='#finance-task-route')}>返回财务工作台</button></header>

  <div className="rv-stats" style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:10}}>
   <div className="rv-stat"><span>现有数据账户</span><strong>{loading?'…':`${accounts.length} 个`}</strong><small>pubBankAccount 全量</small></div>
   <div className="rv-stat"><span>使用中</span><strong>{loading?'…':`${accounts.filter(a=>a.status==='使用中').length} 个`}</strong><small>按 state 1/0 映射</small></div>
   <div className="rv-stat"><span>用途填写</span><strong>{loading?'…':`0 / ${accounts.length}`}</strong><small>payUse 10 行全空</small></div>
   <div className="rv-stat"><span>余额 / 责任岗</span><strong>来源缺失</strong><small>现有数据没有余额与管理员字段</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>本期待办账户</h2>
    <p>按状态排列，先处理待重新核对的账户；账号始终遮蔽。</p>
    {(loading||error||!accounts.length)&&<p className="rv-note" role="status">{loading?'正在读取现有数据银行账户…':error?`读取失败：${error}`:'现有数据没有可展示的账户'}</p>}
    <div className="rv-todo">{accounts.map(item=><button type="button" key={item.id} className="rv-todo-item" aria-pressed={current.id===item.id} onClick={()=>{setSelected(item.id);setPreview(false);}}>
      <span className="rv-todo-line"><strong>{item.code} · {item.name}</strong><em className={'rv-tag '+(item.tone||'')}>{item.status}</em></span>
      <span className="rv-todo-meta"><span>用途 {item.purpose}</span><span>余额 <b>{item.amount}</b></span><span>期间 {item.period}</span></span>
      <span className="rv-todo-meta"><span>责任岗 {item.manager}</span><span>{item.pending}</span></span>
    </button>)}</div>
    <div className="rv-note warn" style={{marginTop:11}}><strong>受限资料</strong> 完整账号、印鉴与网银权限不在本页显示；需要核对时按授权流程由资金主管办理。</div>
   </section>

   <section className="rv-card" aria-live="polite">
    {!current?<p>请选择左侧账户。</p>:<>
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
    </>}
   </section>
  </div>
 </main>;
}
