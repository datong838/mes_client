// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './reportCapabilityDemo.css';

const records = [
  {id:'generating',label:'生成中',number:'RPT-2026-025',period:'2026-11-25',time:'11 月 25 日 16:30',status:'生成中 · 案例',capability:'下载状态待核',detail:'对照记录仍在生成，当前没有可查看的内容。'},
  {id:'pending',label:'待核',number:'RPT-2026-024',period:'2026-11-24',time:'11 月 24 日 17:00',status:'结果待核 · 案例',capability:'下载状态待核',detail:'对照生成结果尚待核对，不能据此认定文件已可下载。'},
  {id:'viewable',label:'可查看',number:'RPT-2026-023',period:'2026-11-23',time:'11 月 23 日 17:00',status:'可查看 · 案例',capability:'本页不提供下载',detail:'对照内容可在本页查看，正式文件与下载能力需另行核对。'},
];

export default function ReportCapabilityDemo() {
  const [selected,setSelected] = useState('generating');
  const current = records.find(item=>item.id===selected);
  return <main className="rcd-page">
    <header className="rcd-header"><div><p>报表与输出 / 生成记录</p><h1>查看报表与下载状态</h1><span>选择记录，查看生成情况和输出能力提示。</span></div><a href="#report-preview">返回报表预览</a></header>
    <div className="rcd-notice">本页为独立的参考业务对照；切换不会真实生成或下载报表。</div>
    <section className="rcd-summary"><div><span>报表名称</span><strong>生产日报</strong><small>对照模板</small></div><div><span>记录状态</span><strong>生成中 / 待核 / 可查看</strong><small>独立状态对照</small></div><div><span>下载能力</span><strong>需另行核对</strong><small>本页不提供下载</small></div></section>
    <div className="rcd-layout"><section className="rcd-card"><h2>选择生成记录</h2><p>查看三种对照状态。</p><div className="rcd-options" aria-label="报表生成记录">{records.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.number} · {item.period}</small></button>)}</div></section>
      <section className="rcd-card rcd-detail" aria-live="polite"><div className="rcd-detail-head"><div><p className="rcd-kicker">生产日报 / {current.number}</p><h2>{current.period}</h2></div><span>{current.status}</span></div><dl className="rcd-facts"><div><dt>生成时间</dt><dd>{current.time}</dd></div><div><dt>生成状态</dt><dd>{current.status}</dd></div><div><dt>下载能力</dt><dd>{current.capability}</dd></div></dl><div className="rcd-description"><strong>记录说明</strong><p>{current.detail}</p></div>{selected==='viewable' ? <div className="rcd-preview"><strong>生产日报对照内容</strong><p>SC-2026-026 · 挤压 · 60 支</p><small>用于页面查看，不是正式输出文件。</small></div> : <div className="rcd-empty"><strong>暂无可查看内容</strong><p>请先核对生成结果与资料状态。</p></div>}<a className="rcd-link" href="#controlled-output">查看报表与输出工作区 →</a><small className="rcd-hint">进入工作区后请重新选择记录，页面不会自动带入。</small></section></div>
  </main>;
}
