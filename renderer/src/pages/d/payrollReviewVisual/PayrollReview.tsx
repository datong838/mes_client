// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './payrollReview.css';
import '../peopleTaskRoute/peopleShell.css';
import {useFinanceReality,describeFinance,fmtN} from '../shared/useFinanceReality';

// 2026-12-10（Q68）：原来三个环节各带编好的单据号与金额（SH-2026-0132 / FB-2026-0132 / FK-2026-010，
// 20 人 · ¥120,000，薪资专员周航 / 负责人韩冰 / 财务何静）。payroll_run 与 payroll_line 各只有 1 行迁移占位，
// payment 0 笔 —— 没有算过的工资单，也没有支付记录。现在只留环节语义与规则，不摆编号金额。
const stages = [
  {id:'review',label:'工资审核',status:'无工资单',title:'查看工资审核汇总',detail:'工资汇总要先有本期工资单；库里只有 1 行迁移占位，不是算过的工资。',code:'本页无审核编号',amount:'应发合计未产生',period:'未指定期间',owner:'薪资专员岗',facts:[['审核编号','无'],['汇总人数','无（没有工资单）'],['应发合计','未产生'],['所属期间','未指定'],['责任岗','薪资专员岗'],['审核结果','无法出具']],next:'先有工资单（payroll_run 有真实记录），才有审核对象。'},
  {id:'publish',label:'工资发布',status:'无发布记录',title:'查看工资发布状态',detail:'发布不等于支付；现在连可发布的工资资料都没有。',code:'本页无发布编号',amount:'发布范围未产生',period:'未指定期间',owner:'薪资负责人岗',facts:[['发布编号','无'],['工资期间','未指定'],['发布范围','未产生'],['责任岗','薪资负责人岗'],['发布状态','无法发布'],['支付状态','无支付记录']],next:'发布前要先完成审核；发布后仍需财务单独核实支付。'},
  {id:'payment',label:'支付核实',status:'无支付记录',title:'查看支付核实情况',detail:'支付结果要按银行回单核；payment 表 0 笔，没有可核的批次。',code:'本页无支付批次',amount:'支付金额未产生',period:'未指定期间',owner:'财务岗',facts:[['支付批次','无'],['关联发布','无'],['支付金额','未产生'],['责任岗','财务岗'],['实际结果','无回单可核']],next:'支付核实要有支付批次与银行回单，两者都还没有。'},
];

const exceptions=[
 {tone:'warn',title:'草算、发布、支付三段分开',text:'工资草算需独立复核后才能发布；发布只是让工资资料可见，资金是否到位仍由财务按支付批次单独核实。'},
 {tone:'stop',title:'已支付历史不被更正覆盖',text:'2026 年 10 月已支付的原始工资单与支付记录按原样保留；后续更正只调整拟调整金额，差额单独核对、单独审批、单独支付。'},
 {tone:'',title:'本人、代办与审批分离',text:'本人只能查看自己的工资条；受准代办只能查看授权对象与时限内的摘要；审核与发布由薪资岗位单独执行，互不替代。'},
 {tone:'ok',title:'汇总金额不等于个人金额',text:'本页只显示汇总口径与单据编号；个人应发、扣项与实发由本人查看工资条，其他岗位一律遮蔽。'},
];

export default function PayrollReview() {
  const real = useFinanceReality();
  const [selected,setSelected] = useState('review');
  const current = stages.find(item=>item.id===selected);
  return <main className="pyr-page">
    <header className="pyr-header"><div><p>人事与薪资 / 工资核对</p><h1>查看工资审核与支付</h1><span>分别查看审核、发布和支付核实状态。</span></div><a href="#people-journey">返回人员与薪资跟进</a></header>
    <div className="pyr-notice">本页分别展示审核、发布与支付三个环节的当前状态，各环节使用各自的单据编号与责任岗；不展示其他员工明细。查看不会审核、发布或付款。</div>
    <section className="pyr-summary"><div><span>工资单</span><strong>{real.loading?'…':fmtN(real.payrollRuns)} 张</strong><small>工资行 {real.loading?'…':fmtN(real.payrollLines)} 条（迁移占位）</small></div><div><span>工资审核</span><strong>无对象</strong><small>没有算过的工资单</small></div><div><span>工资发布</span><strong>无记录</strong><small>发布不等于支付</small></div><div><span>实际支付</span><strong>{real.loading?'…':fmtN(real.payments)} 笔</strong><small>payment 表 0 笔</small></div></section>
    <p className="pyr-notice">{describeFinance(real,'payroll')}</p>
    <div className="pq-todo">{stages.map(item=><button type="button" key={item.code} className="pq-todo-item" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span className="pq-todo-line"><strong>{item.code}</strong><em>{item.status}</em></span><span>{item.label} · 2026 年 10 月工资</span><span className="pq-todo-meta"><span>金额/数量 <b>{item.amount}</b></span><span>期间 <b>{item.period}</b></span><span>责任岗 <b>{item.owner}</b></span></span></button>)}</div>
    <div className="pyr-layout"><section className="pyr-card"><h2>选择查看环节</h2><p>分别核对工资资料和资金结果。</p><div className="pyr-options" aria-label="工资核对环节">{stages.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.status}</small></button>)}</div><div className="pyr-reminder"><strong>发布与支付分开</strong><p>工资资料发布后，实际支付仍需财务核实。</p></div></section>
      <section className="pyr-card pyr-detail" aria-live="polite"><div className="pyr-detail-head"><div><p className="pyr-kicker">工资汇总 / {current.label}</p><h2>{current.title}</h2></div><span>{current.status}</span></div><p className="pyr-description">{current.detail}</p><dl className="pyr-facts">{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="pq-exception">{exceptions.map(item=><article key={item.title} className={item.tone}><strong>{item.title}</strong><p>{item.text}</p></article>)}</div><div className="pq-outcome"><strong>{current.code} · {current.label}</strong><p>当前状态：{current.status} · 所属期间 {current.period} · 责任岗 {current.owner}</p><p>本次查看不上账、不审核、不发布工资，也不发起支付。</p></div><div className="pyr-next"><h3>下一步</h3><p>{current.next}</p><a href="#payroll-settlement">查看薪资工作区 →</a><small>进入工作区后请重新选择期间，页面不会自动带入。</small></div></section></div>
  </main>;
}
