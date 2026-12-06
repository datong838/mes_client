// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './payrollReviewDemo.css';
import '../peopleTaskRoute/peopleShell.css';

const stages = [
  {id:'review',label:'工资审核',status:'待核对',title:'查看工资审核汇总',detail:'工资汇总待人事与财务核对，个别问题需另行处理。',code:'SH-2026-0132',amount:'应发合计 ¥ 120,000.00',period:'2026 年 10 月',owner:'薪资专员 · 周航',facts:[['审核编号','SH-2026-0132'],['汇总人数','20 人'],['应发合计','¥ 120,000.00'],['所属期间','2026 年 10 月'],['责任岗','薪资专员 · 周航'],['审核结果','待核对']],next:'核对工资组成及汇总资料后，再按实际流程办理审核。'},
  {id:'publish',label:'工资发布',status:'已发布',title:'查看工资发布状态',detail:'工资资料已发布，人员可按各自权限查看；发布不代表资金已支付。',code:'FB-2026-0132',amount:'本次发布 20 人 · ¥ 120,000.00',period:'2026 年 10 月',owner:'薪资负责人 · 韩冰',facts:[['发布编号','FB-2026-0132'],['工资期间','2026 年 10 月'],['发布范围','20 人 · ¥ 120,000.00'],['所属期间','2026 年 10 月'],['责任岗','薪资负责人 · 韩冰'],['发布状态','已发布'],['支付状态','需另行核实']],next:'查看实际支付记录；发布工资不代表资金已支付。'},
  {id:'payment',label:'支付核实',status:'待核实',title:'查看支付核实情况',detail:'支付结果尚待财务核对，不能仅凭发布状态判断到账。',code:'FK-2026-010',amount:'支付金额 ¥ 120,000.00 · 到账未确认',period:'2026 年 10 月',owner:'财务 · 何静',facts:[['支付批次','FK-2026-010'],['关联发布','FB-2026-0132'],['支付金额','¥ 120,000.00'],['所属期间','2026 年 10 月'],['责任岗','财务 · 何静'],['实际结果','待核实']],next:'由财务核对支付批次及到账结果，再更新相应记录。'},
];

const exceptions=[
 {tone:'warn',title:'草算、发布、支付三段分开',text:'工资草算需独立复核后才能发布；发布只是让工资资料可见，资金是否到位仍由财务按支付批次单独核实。'},
 {tone:'stop',title:'已支付历史不被更正覆盖',text:'2026 年 10 月已支付的原始工资单与支付记录按原样保留；后续更正只调整拟调整金额，差额单独核对、单独审批、单独支付。'},
 {tone:'',title:'本人、代办与审批分离',text:'本人只能查看自己的工资条；受准代办只能查看授权对象与时限内的摘要；审核与发布由薪资岗位单独执行，互不替代。'},
 {tone:'ok',title:'汇总金额不等于个人金额',text:'本页只显示汇总口径与单据编号；个人应发、扣项与实发由本人查看工资条，其他岗位一律遮蔽。'},
];

export default function PayrollReviewDemo() {
  const [selected,setSelected] = useState('review');
  const current = stages.find(item=>item.id===selected);
  return <main className="pyr-page">
    <header className="pyr-header"><div><p>人事与薪资 / 工资核对</p><h1>查看工资审核与支付</h1><span>分别查看审核、发布和支付核实状态。</span></div><a href="#people-journey">返回人员与薪资跟进</a></header>
    <div className="pyr-notice">本页分别展示审核、发布与支付三个环节的当前状态，各环节使用各自的单据编号与责任岗；不展示其他员工明细。查看不会审核、发布或付款。</div>
    <section className="pyr-summary"><div><span>工资期间</span><strong>2026 年 10 月</strong><small>本期待办 3 项</small></div><div><span>工资审核</span><strong>待核对</strong><small>SH-2026-0132</small></div><div><span>工资发布</span><strong>已发布</strong><small>FB-2026-0132</small></div><div><span>实际支付</span><strong>待核实</strong><small>FK-2026-010 · 发布不等于已支付</small></div></section>
    <div className="pq-todo">{stages.map(item=><button type="button" key={item.code} className="pq-todo-item" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span className="pq-todo-line"><strong>{item.code}</strong><em>{item.status}</em></span><span>{item.label} · 2026 年 10 月工资</span><span className="pq-todo-meta"><span>金额/数量 <b>{item.amount}</b></span><span>期间 <b>{item.period}</b></span><span>责任岗 <b>{item.owner}</b></span></span></button>)}</div>
    <div className="pyr-layout"><section className="pyr-card"><h2>选择查看环节</h2><p>分别核对工资资料和资金结果。</p><div className="pyr-options" aria-label="工资核对环节">{stages.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.status}</small></button>)}</div><div className="pyr-reminder"><strong>发布与支付分开</strong><p>工资资料发布后，实际支付仍需财务核实。</p></div></section>
      <section className="pyr-card pyr-detail" aria-live="polite"><div className="pyr-detail-head"><div><p className="pyr-kicker">工资汇总 / {current.label}</p><h2>{current.title}</h2></div><span>{current.status}</span></div><p className="pyr-description">{current.detail}</p><dl className="pyr-facts">{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="pq-exception">{exceptions.map(item=><article key={item.title} className={item.tone}><strong>{item.title}</strong><p>{item.text}</p></article>)}</div><div className="pq-outcome"><strong>{current.code} · {current.label}</strong><p>当前状态：{current.status} · 所属期间 {current.period} · 责任岗 {current.owner}</p><p>本次查看不上账、不审核、不发布工资，也不发起支付。</p></div><div className="pyr-next"><h3>下一步</h3><p>{current.next}</p><a href="#payroll-settlement">查看薪资工作区 →</a><small>进入工作区后请重新选择期间，页面不会自动带入。</small></div></section></div>
  </main>;
}
