// @ts-nocheck — 视觉稿移植（九十六节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './peopleTaskRoute.css';
import './peopleShell.css';

// 2026-12-10（Q68 · p035）：原来 6 条待办全是编的 ——
// HR-2026-0118 岗位资格复核（陈晓 YG-2026-018）、ZY-2026-0126 任职变更（张明 RY-2026-016）、
// HT-2026-0114 合同续签、GZ-2026-0132 工资来源核对（李明 EMP-2026-024 · ¥6,800.00）、
// FK-2026-010 支付核实（¥6,000.00）、YW-2026-0166 本人工资疑问；
// 责任岗还写死「人事专员 林薇 / 薪资专员 周航 / 财务 何静 / 本人 李明」。
// 真源：page/people-task-route 由真实字段派生待办（合同 90 天内到期 + pubygxx 学历未登记人数），
// 状态是老库派生值（DUE / TODO）原样透出，不翻译；page/peopleJourney 给员工档案真数。
// 所以待办改成运行时真数，没有待办就如实说 0 项。
type Todo = {code: string; title: string; amount: string; period: string; owner: string; status: string; step: string};


const exceptions=[
 {tone:'warn',title:'工资草算、工资发布与资金支付分别办理',text:'草算结果需独立复核后才能发布；发布工资资料不代表资金已支付，支付核实由财务岗位单独对账。'},
 {tone:'stop',title:'已支付历史与工资更正分开',text:'已支付期间的原始工资单与支付记录按原样保留，不被后续更正草稿覆盖；更正差额单独核对、单独审批、单独支付。'},
 {tone:'',title:'本人、代办与审批权限分离',text:'本人只能查看自己的工资条与疑问；受准代办只能查看授权对象与时限内的摘要；审批由薪资负责人单独执行，三者互不替代。'},
 {tone:'ok',title:'工资明细只对本人可见',text:'他人的应发、扣项与实发金额在页面上一律遮蔽；人事与薪资经办看到的是金额区间与状态，不代替本人查看工资条。'},
];

const steps = [
 {id:'people', label:'核对人员资料', tag:'准备', title:'先核对员工任职与合同', detail:'确认员工、雇主和任职时间，再查看本次工资所需的人员资料。', next:'核对任职资料后查看对应期间的工资来源。',checks:['员工与任职记录','合同和适用期间','当前资料是否完整'], action:'进入人员工作区', href:'#people'},
 {id:'calculation', label:'核对工资草算', tag:'办理', title:'查看工资来源与草算结果', detail:'在工资草算工作区核对工资期间、来源和差异；有待核内容时按页面提示继续。', next:'将待核差异交相关岗位核对，再查看工资发布状态。',checks:['工资期间与人员','工资来源和计算结果','差异与待核资料'], action:'进入工资草算', href:'#payroll-calculation'},
 {id:'settlement', label:'工资发布与支付', tag:'下一步', title:'查看工资发布和支付情况', detail:'在工资发布工作区分别核对工资单、发布状态与支付情况。', next:'分别核对发布与支付情况，再查看本人反馈。',checks:['工资单与发布状态','员工与应付金额','支付记录和后续责任'], action:'进入工资发布', href:'#payroll-settlement'},
 {id:'feedback',label:'查看本人工资疑问',tag:'本人反馈',title:'核对本人疑问与工资期间',detail:'本人查看对应工资期间和疑问说明，核对后续反馈事项。',next:'核对工资明细及问题说明，按工作区提示继续。',checks:['工资期间与明细','疑问内容与状态','后续核对责任'],action:'查看工资疑问',href:'#payslip-appeal-demo'},
];
const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function PeopleTaskRoute({onOpen, onBack}) {
 const [selected,setSelected]=useWorkspaceState('people-task-route.selection.v1','people');
 const [todos,setTodos]=React.useState([]);
 const [stats,setStats]=React.useState(null);
 const [err,setErr]=React.useState('');
 React.useEffect(()=>{
  let alive=true;
  const get=(u)=>fetch(u,{headers:{Accept:'application/json'}}).then((r)=>(r.ok?r.json():Promise.reject(new Error('HTTP '+r.status))));
  Promise.all([get('/api/tnet/page/people-task-route'),get('/api/tnet/page/peopleJourney?pageSize=1')])
   .then(([tr,pj])=>{
    if(!alive) return;
    const steps=Array.isArray(tr.steps)?tr.steps:[];
    setTodos(steps.map((x)=>({
      code:x.id, title:x.title,
      amount:`派生状态 ${x.status||'未记录'}`,
      period:x.updatedAt||'未指定',
      owner:x.owner||'HR',
      status:x.status||'未记录',
      step:'people',
    })));
    setStats(pj.stats||null);
   })
   .catch((e)=>{ if(alive) setErr(String(e.message||e)); });
  return ()=>{alive=false;};
 },[]);
 const current=steps.find(s=>s.id===selected) || steps[0],index=steps.findIndex(step=>step.id===current.id);
 return <section className="htr" aria-labelledby="htr-title">
  <header className="htr-header"><div><p className="htr-kicker">人事工作台 / 人员与薪资</p><h1 id="htr-title">从人员资料到工资支付</h1><p>选择要办理的环节，进入对应工作区核对资料。</p></div><button type="button" className="htr-back" onClick={()=>onBack ? onBack() : (window.location.hash='#workbench')}>返回我的工作</button></header>
  <div className="htr-note"><strong>分别核对资料</strong><span>{stats ? `员工工资档案 ${fmtN(stats.total)} 人（在职 ${fmtN(stats.inJob)} / 离职 ${fmtN(stats.left)} / 合同已填 ${fmtN(stats.contractFilled)} / 本期工时为 0 的 ${fmtN(stats.zeroPay)} 人）；` : ""}进入各工作区后分别选择并核对相应员工和工资单；页面切换不会自动带入资料。</span></div>
  <section className="htr-board" aria-label="当前待办"><div className="htr-board-head"><h2>当前待办</h2><span>{err ? `读取失败：${err}` : `${todos.length} 项 · 由真实字段派生（合同 90 天内到期 + 学历未登记）`}</span></div><div className="pq-todo">{todos.length === 0 && !err && <p className="htr-note" role="status" style={{margin:0}}>当前没有派生待办：没有 90 天内到期的合同，学历也都登记了。待办清单不摆编造事项。</p>}{todos.map(item=><button key={item.code} type="button" className="pq-todo-item" aria-pressed={selected===item.step} onClick={()=>setSelected(item.step)}><span className="pq-todo-line"><strong>{item.code}</strong><em>{item.status}</em></span><span>{item.title}</span><span className="pq-todo-meta"><span>金额/数量 <b>{item.amount}</b></span><span>期间 <b>{item.period}</b></span><span>责任岗 <b>{item.owner}</b></span></span></button>)}</div></section>
  <div className="htr-layout"><nav className="htr-steps" aria-label="人事薪资办理环节"><h2>办理环节</h2>{steps.map((step,i)=><button key={step.id} type="button" className="htr-step" aria-pressed={selected===step.id} onClick={()=>setSelected(step.id)}><span className="htr-num">0{i+1}</span><span><small>{step.tag}</small><strong>{step.label}</strong></span><span aria-hidden="true">›</span></button>)}</nav>
   <section className="htr-detail" aria-live="polite"><p className="htr-kicker">{current.tag} / {current.label}</p><h2>{current.title}</h2><p>{current.detail}</p><h3>进入后重点核对</h3><ul>{current.checks.map(check=><li key={check}>{check}</li>)}</ul><div className="htr-next"><h3>下一步</h3><p>{current.next}</p></div><div className="pq-exception">{exceptions.map(item=><article key={item.title} className={item.tone}><strong>{item.title}</strong><p>{item.text}</p></article>)}</div><div className="pq-outcome"><strong>本页只做导航与待办提示</strong><p>本页选择环节不会修改人员资料、不会生成工资单、不会发布工资，也不会发起任何支付。</p><p>进入对应工作区后的办理动作以该页面显示的编号、期间和责任岗为准。</p></div><div className="htr-switch">{index>0&&<button type="button" onClick={()=>setSelected(steps[index-1].id)}>上一环节 · {steps[index-1].tag}</button>}{index<steps.length-1&&<button type="button" onClick={()=>setSelected(steps[index+1].id)}>下一环节 · {steps[index+1].tag}</button>}</div><a className="htr-primary" href={current.href} onClick={()=>onOpen?.(current.href.slice(1))}>{current.action}<span aria-hidden="true"> →</span></a><p className="htr-caption">进入后以工作区显示的资料和当前条件为准。</p></section>
  </div>
 </section>;
}
