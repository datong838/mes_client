// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './payrollCorrectionDemo.css';
import '../peopleTaskRoute/peopleShell.css';

const views = [
  {id:'original',label:'原记录',code:'PR-2026-0101',amount:'¥ 6,000.00',status:'已支付历史 · 保留',detail:'原工资记录金额 6,000.00 元，已支付历史按原记录保留。',date:'2026-10-31',period:'2026 年 10 月',owner:'财务 · 何静',next:'查看原工资组成和支付记录，核对需要更正的项目。'},
  {id:'draft',label:'更正草稿',code:'GZ-2026-0166',amount:'¥ 6,200.00',status:'差额待核 · 未提交',detail:'拟将工资金额调整为 6,200.00 元，与原记录相差 200.00 元。',date:'拟调整 · 待核对',period:'2026 年 10 月',owner:'薪资专员 · 周航',next:'核对更正依据和差额；本草稿不代表已批准或已支付。'},
  {id:'review',label:'后续核对',code:'JC-2026-0166',amount:'¥ 200.00',status:'差额待核 · 未支付',detail:'核对更正依据、拟调整差额和后续处理安排；不改变已支付历史。',date:'待薪资岗位核对',period:'2026 年 10 月',owner:'薪资负责人 · 韩冰',next:'差额待核对，审核和支付均未办理。'},
];

const exceptions=[
 {tone:'stop',title:'已支付历史不被更正覆盖',text:'原工资单 PR-2026-0101 与支付记录按原样保留，不因更正草稿改写或删除；更正只调整拟调整金额与差额。'},
 {tone:'warn',title:'更正与支付是两件事',text:'更正草稿经核对与审批后，差额仍需由财务单独发起支付；草稿已提交不等于差额已到账。'},
 {tone:'',title:'本人、代办与审批分离',text:'本人查看自己的工资条与更正说明；代办只能看授权范围内的摘要；审批由薪资负责人单独执行。'},
 {tone:'ok',title:'差额单独成单',text:'差额 JC-2026-0166 独立编号、独立核对，不并入下一期工资计算，避免与当期金额混淆。'},
];

export default function PayrollCorrectionDemo() {
  const [selected,setSelected] = useState('original');
  const current = views.find(item=>item.id===selected);
  return <main className="pcd-page">
    <header className="pcd-header"><div><p>本人资料 / 工资更正</p><h1>查看本人工资更正草稿</h1><span>分别查看原记录和拟调整内容。</span></div><a href="#people-journey">返回人员与薪资跟进</a></header>
    <div className="pcd-notice">本页只展示本人的原记录、更正草稿与差额核对，不展示他人资料；查看不会修改历史、不会提交更正，也不会付款。</div>
    <section className="pcd-summary"><div><span>工资期间</span><strong>2026 年 10 月</strong><small>本人工资单 PR-2026-0101</small></div><div><span>已支付历史</span><strong>¥ 6,000.00</strong><small>原记录保留</small></div><div><span>拟调整差额</span><strong>¥ 200.00</strong><small>待核对，不代表已支付</small></div><div><span>责任岗</span><strong>薪资专员 · 周航</strong><small>审批 薪资负责人 韩冰</small></div></section>
    <div className="pq-todo">{views.map(item=><button key={item.code} type="button" className="pq-todo-item" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span className="pq-todo-line"><strong>{item.code}</strong><em>{item.status}</em></span><span>{item.label} · 2026 年 10 月工资</span><span className="pq-todo-meta"><span>金额/数量 <b>{item.amount}</b></span><span>期间 <b>{item.period}</b></span><span>责任岗 <b>{item.owner}</b></span></span></button>)}</div>
    <div className="pcd-layout"><section className="pcd-card"><h2>选择查看内容</h2><p>原记录、更正草稿和后续核对分别查看。</p><div className="pcd-options" aria-label="工资更正资料">{views.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.status}</small></button>)}</div><div className="pcd-history"><strong>已支付历史保持不变</strong><p>拟调整金额不会覆盖原工资或支付记录。</p></div></section>
      <section className="pcd-card pcd-detail" aria-live="polite"><div className="pcd-detail-head"><div><p className="pcd-kicker">本人工资 / 2026 年 10 月</p><h2>{current.label}</h2></div><span>{current.status}</span></div><div className="pcd-amount"><span>{selected==='original'?'原记录金额':selected==='draft'?'拟调整金额':'拟调整差额'}</span><strong>{current.amount}</strong><small>人民币 · 本人工资</small></div><dl className="pcd-facts"><div><dt>单据编号</dt><dd>{current.code}</dd></div><div><dt>{selected==='original'?'支付日期':selected==='draft'?'草稿状态':'核对状态'}</dt><dd>{current.date}</dd></div><div><dt>所属期间</dt><dd>{current.period}</dd></div><div><dt>责任岗</dt><dd>{current.owner}</dd></div><div><dt>说明</dt><dd>{current.detail}</dd></div></dl><div className="pq-exception">{exceptions.map(item=><article key={item.title} className={item.tone}><strong>{item.title}</strong><p>{item.text}</p></article>)}</div><div className="pq-outcome"><strong>{current.code} · {current.label}</strong><p>当前状态：{current.status} · 所属期间 {current.period} · 责任岗 {current.owner}</p><p>本次查看不上账、不修改已支付历史、不提交更正，也不发起任何支付。</p></div><div className="pcd-note"><strong>差额单独核对</strong><p>{current.next}</p></div><a className="pcd-link" href="#payroll-settlement">查看薪资工作区 →</a><small className="pcd-hint">进入工作区后请重新选择资料，页面不会自动带入。</small></section></div>
  </main>;
}
