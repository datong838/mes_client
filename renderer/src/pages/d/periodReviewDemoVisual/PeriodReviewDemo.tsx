// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './periodReviewDemo.css';

const pending = [
  {code:'CL-2026-0187',title:'采购发票核对',detail:'2 张采购发票待核对金额和单据。',owner:'结算会计 · 周宁',period:'2026 年 11 月',amount:'¥ 128,400.00',status:'待处理'},
  {code:'CL-2026-0188',title:'生产成本资料',detail:'一车间能源费用待查看。',owner:'成本会计 · 罗敏',period:'2026 年 11 月',amount:'待补充',status:'待处理'},
  {code:'CL-2026-0189',title:'库存盘点差异',detail:'1 项盘点差异待仓储与财务核对。',owner:'仓储 · 吴桐 / 财务 · 王岚',period:'2026 年 11 月',amount:'¥ 3,260.00',status:'待处理'},
];
const ready = [
  {code:'CL-2026-0176',title:'销售结算资料',detail:'本期结算资料已完成核对。',owner:'结算会计 · 周宁',period:'2026 年 11 月',amount:'¥ 246,000.00',status:'已就绪'},
  {code:'CL-2026-0177',title:'设备费用资料',detail:'本期设备费用资料已完成核对。',owner:'成本会计 · 罗敏',period:'2026 年 11 月',amount:'¥ 18,750.00',status:'已就绪'},
];
const history = [
  {period:'2026 年 10 月',code:'PC-2026-1018',state:'已关闭',date:'2026-11-05',detail:'期间资料核对后记录关闭，原封存保留。',owner:'成本主管 · 韩斌'},
  {period:'2026 年 9 月',code:'PC-2026-0917',state:'已关闭',date:'2026-10-06',detail:'期间资料核对后记录关闭，原封存保留。',owner:'成本主管 · 韩斌'},
];

export default function PeriodReviewDemo() {
  const [view,setView] = useState('check');
  const [checkState,setCheckState] = useState('pending');
  const [selected,setSelected] = useState('2026 年 10 月');
  const record = history.find(item=>item.period===selected);
  return <main className="prd-page">
    <header className="prd-header"><div><p>财务工作 / 期间核对</p><h1>查看期间结账准备</h1><span>查看待完成事项、历史关闭记录和重开申请对照。</span></div><a href="#cost-comparison">返回成本对比</a></header>
    <div className="prd-notice">本页只做关账前预检与历史记录查看：不会执行关账、重开或审批，也不改写已封存期间。</div>
    <section className="prd-summary"><div><span>当前期间</span><strong>2026 年 11 月</strong><small>结账前查看 · 责任岗 成本主管 韩斌</small></div><div><span>未完成项目</span><strong>3 项待核对</strong><small>请相关岗位分别查看</small></div><div><span>期间状态</span><strong>未关闭</strong><small>预检不代表已关账</small></div></section>
    <nav className="prd-tabs" aria-label="期间查看内容"><button type="button" aria-pressed={view==='check'} onClick={()=>setView('check')}>结账前预检</button><button type="button" aria-pressed={view==='history'} onClick={()=>setView('history')}>历史关闭与重开</button></nav>
    {view==='check' ? <section className="prd-card" aria-live="polite"><div className="prd-heading"><div><h2>结账前事项</h2><p>先核对各岗位的资料，再查看期间状态。</p></div><span>{checkState==='pending'?'3 项待处理':'2 项已就绪'}</span></div><div className="prd-tabs" aria-label="预检事项状态"><button type="button" aria-pressed={checkState==='pending'} onClick={()=>setCheckState('pending')}>待处理 · 3</button><button type="button" aria-pressed={checkState==='ready'} onClick={()=>setCheckState('ready')}>已就绪 · 2</button></div><div className="prd-list">{(checkState==='pending'?pending:ready).map(item=><article key={item.code}><div><h3>{item.code} · {item.title}</h3><p>{item.detail}</p><p className="prd-item-meta">{item.period} · 金额 {item.amount}</p></div><small>{item.owner} · {checkState==='pending'?'待处理':'已就绪'}</small><details className="prd-item-detail"><summary>查看项目明细</summary><p>事项编号：{item.code}</p><p>责任岗位：{item.owner}</p><p>所属期间：{item.period}</p><p>涉及金额：{item.amount}</p><p>当前情况：{item.detail}</p><p>{checkState==='pending'?'下一步：由责任岗位继续核对。':'状态：本期资料已就绪，仍需结合其他项目查看。'}</p></details></article>)}</div><div className="prd-note"><strong>预检用于查看</strong><p>本页查看不执行结账、不生成关闭记录，也不代替独立批准；资料不齐时保持待处理，不按零结转。</p></div><a className="prd-link" href="#period-close">查看期间工作区 →</a><small className="prd-hint">进入工作区后请重新选择期间，页面不会自动带入。</small></section> : <div className="prd-layout" aria-live="polite"><section className="prd-card"><h2>历史关闭记录</h2><p>选择期间查看记录。</p><div className="prd-options">{history.map(item=><button key={item.period} type="button" aria-pressed={selected===item.period} onClick={()=>setSelected(item.period)}><span>{item.period}</span><small>{item.state} · {item.date}</small></button>)}</div></section><section className="prd-card"><p className="prd-kicker">历史期间 / {record.period}</p><h2>{record.period}关闭记录</h2><div className="prd-record"><span>{record.state}</span><p>关闭记录编号：{record.code}</p><p>记录日期：{record.date}</p><p>责任岗：{record.owner}</p><p>{record.detail}</p></div><div className="prd-request"><h3>重开申请</h3><p>申请原因：补充核对晚到的费用资料。</p><dl><div><dt>申请编号</dt><dd>RQ-2026-1026</dd></div><div><dt>申请状态</dt><dd>待审批</dd></div><div><dt>期间状态</dt><dd>仍为已关闭</dd></div><div><dt>责任岗</dt><dd>成本主管 · 韩斌</dd></div></dl><small>申请不代表已批准或期间已重开。</small><a className="prd-reopen-link" href="#period-reopen-demo">查看期间重开对照 →</a><small>相关页面资料独立，需重新选择期间。</small></div></section></div>}
  </main>;
}
