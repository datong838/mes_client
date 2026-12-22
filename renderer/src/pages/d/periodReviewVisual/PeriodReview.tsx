// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './periodReview.css';
import {useEffect} from 'react';

// 2026-12-10（Q68）：原来 5 条预检事项 + 2 条历史关闭记录全是编的
// （CL-2026-0187/0188/0189/0176/0177、¥128,400/¥3,260/¥246,000/¥18,750、周宁/罗敏/吴桐/王岚/韩斌、
// PC-2026-1018/0917 已关闭、重开申请 RQ-2026-1026）。
// 库里实测（page/period-close-summary）：合同期间 1 个且未结、关账 0 次、预检 0 次、关闭回执 0 条、
// 凭证 1 张但分录 0 行；老库 84 个期间也全未结账。所以没有预检事项，也没有历史关闭记录。
const pending = [];
const ready = [];
const history = [];
export default function PeriodReview() {
  const [real,setReal] = useState(null);
  useEffect(()=>{
    let alive=true;
    fetch('/api/tnet/page/period-close-summary',{headers:{Accept:'application/json'}})
      .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
      .then(d=>{if(alive)setReal(d.summary||false);})
      .catch(()=>{if(alive)setReal(false);});
    return()=>{alive=false;};
  },[]);
  const [view,setView] = useState('check');
  const [checkState,setCheckState] = useState('pending');
  const [selected,setSelected] = useState('2026 年 10 月');
  const record = history.find(item=>item.period===selected);
  return <main className="prd-page">
    <header className="prd-header"><div><p>财务工作 / 期间核对</p><h1>查看期间结账准备</h1><span>查看待完成事项、历史关闭记录和重开申请对照。</span></div><a href="#cost-comparison">返回成本对比</a></header>
    <div className="prd-notice">本页只做关账前预检与历史记录查看：不会执行关账、重开或审批，也不改写已封存期间。</div>
    <section className="prd-summary"><div><span>合同期间</span><strong>{real?real.contractPeriods:'…'} 个</strong><small>未结期间 {real?real.contractOpenPeriods:'…'} 个 · 最近截止 {real?real.contractLatestEnd:'…'}</small></div><div><span>关账 / 预检</span><strong>{real?`${real.closeRuns} / ${real.precheckRuns}`:'…'}</strong><small>一次都没跑过</small></div><div><span>期间状态</span><strong>未关闭</strong><small>预检不代表已关账；现有数据 84 个期间也全未结</small></div></section>
    <nav className="prd-tabs" aria-label="期间查看内容"><button type="button" aria-pressed={view==='check'} onClick={()=>setView('check')}>结账前预检</button><button type="button" aria-pressed={view==='history'} onClick={()=>setView('history')}>历史关闭与重开</button></nav>
    {view==='check' ? <section className="prd-card" aria-live="polite"><div className="prd-heading"><div><h2>结账前事项</h2><p>先核对各岗位的资料，再查看期间状态。</p></div><span>{checkState==='pending'?'待处理事项':'已就绪'}</span></div><div className="prd-tabs" aria-label="预检事项状态"><button type="button" aria-pressed={checkState==='pending'} onClick={()=>setCheckState('pending')}>待处理 · 3</button><button type="button" aria-pressed={checkState==='ready'} onClick={()=>setCheckState('ready')}>已就绪 · 2</button></div><div className="prd-list">{(checkState==='pending'?pending:ready).length===0&&<p role="status" className="prd-note">没有{(checkState==='pending'?'待处理':'已就绪')}的预检事项：现有数据里关账与预检都是 0 次，没有清单可列。要出这张清单，先要有期间关账预检表与各域资料的关账标记。</p>}{(checkState==='pending'?pending:ready).map(item=><article key={item.code}><div><h3>{item.code} · {item.title}</h3><p>{item.detail}</p><p className="prd-item-meta">{item.period} · 金额 {item.amount}</p></div><small>{item.owner} · {checkState==='pending'?'待处理':'已就绪'}</small><details className="prd-item-detail"><summary>查看项目明细</summary><p>事项编号：{item.code}</p><p>责任岗位：{item.owner}</p><p>所属期间：{item.period}</p><p>涉及金额：{item.amount}</p><p>当前情况：{item.detail}</p><p>{checkState==='pending'?'下一步：由责任岗位继续核对。':'状态：本期资料已就绪，仍需结合其他项目查看。'}</p></details></article>)}</div><div className="prd-note"><strong>预检用于查看</strong><p>本页查看不执行结账、不生成关闭记录，也不代替独立批准；资料不齐时保持待处理，不按零结转。</p></div><a className="prd-link" href="#period-close">查看期间工作区 →</a><small className="prd-hint">进入工作区后请重新选择期间，页面不会自动带入。</small></section> : <div className="prd-layout" aria-live="polite"><section className="prd-card"><h2>历史关闭记录</h2><p>选择期间查看记录。</p>{history.length===0&&<p role="status" className="prd-note">没有历史关闭记录：关账 0 次、关闭回执 0 条，一个期间都没关过。</p>}<div className="prd-options">{history.map(item=><button key={item.period} type="button" aria-pressed={selected===item.period} onClick={()=>setSelected(item.period)}><span>{item.period}</span><small>{item.state} · {item.date}</small></button>)}</div></section><section className="prd-card">{!record?<><p className="prd-kicker">历史期间 / 无</p><h2>没有关闭记录可看</h2><div className="prd-record"><span>空</span><p>关闭记录编号：无</p><p>记录日期：无</p><p>责任岗：成本主管岗</p><p>现有数据里没有任何期间被关闭过，所以没有封存版本，也没有可重开的对象。</p></div></>:<><p className="prd-kicker">历史期间 / {record.period}</p><h2>{record.period}关闭记录</h2><div className="prd-record"><span>{record.state}</span><p>关闭记录编号：{record.code}</p><p>记录日期：{record.date}</p><p>责任岗：{record.owner}</p><p>{record.detail}</p></div></>}<div className="prd-request"><h3>重开申请</h3><p>重开只对已关闭期间有意义；本库没有已关闭期间，所以没有申请可提。</p><dl><div><dt>申请编号</dt><dd>无</dd></div><div><dt>申请状态</dt><dd>未发生</dd></div><div><dt>期间状态</dt><dd>未关闭</dd></div><div><dt>责任岗</dt><dd>成本主管岗</dd></div></dl><small>申请不代表已批准或期间已重开。</small><a className="prd-reopen-link" href="#period-reopen-demo">查看期间重开对照 →</a><small>相关页面资料独立，需重新选择期间。</small></div></section></div>}
  </main>;
}
