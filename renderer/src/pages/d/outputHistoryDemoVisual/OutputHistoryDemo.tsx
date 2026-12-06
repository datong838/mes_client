// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './outputHistoryDemo.css';
import {useWorkspaceSnapshot,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';

const historySamples = [
  {id:'queued',label:'排队中',number:'SCBB-2026-025',period:'2026 年 11 月 25 日',created:'11 月 25 日 16:30',status:'排队中 · 案例',detail:'对照记录正在等待生成，当前没有可查看的报表内容。'},
  {id:'complete',label:'生成完成',number:'SCBB-2026-024',period:'2026 年 11 月 24 日',created:'11 月 24 日 17:00',status:'生成完成 · 案例',detail:'对照生产日报已生成，以下内容用于预览。'},
  {id:'failed',label:'生成失败',number:'SCBB-2026-023',period:'2026 年 11 月 23 日',created:'11 月 23 日 17:00',status:'生成失败 · 案例',detail:'对照提示：部分生产资料待核对，未生成报表。'},
];

export default function OutputHistoryDemo() {
  const source=useWorkspaceSnapshot('output-history-source');
  const setNavigationState=useWorkspaceNavigationState();
  const archived=source&&{id:'archived',label:'已归档',number:source.no,period:source.date,created:'未提供',status:'已归档 · 历史记录',detail:`${source.name} · ${source.amount}。当前可查看归档摘要。`};
  const records=archived?[archived,...historySamples]:historySamples;
  const [selected,setSelected] = useState(archived?'archived':'complete');
  const current = records.find(item=>item.id===selected);
  return <main className="ohd-page">
    <header className="ohd-header"><div><p>报表与输出 / 生成记录</p><h1>查看生产日报生成记录</h1><span>选择一条记录，查看期间、状态和对照内容。</span></div><a href={source?'#report-output-review-demo':'#report-preview'} onClick={()=>setNavigationState('output-history-source',null)}>返回报表预览</a></header>
    <div className="ohd-notice">本页按生成状态查看对照记录；正式输出以受控发布为准。</div>
    <section className="ohd-summary"><div><span>报表名称</span><strong>生产日报</strong><small>对照模板</small></div><div><span>生成记录</span><strong>{records.length} 条</strong><small>不同状态案例</small></div><div><span>输出范围</span><strong>页面查看</strong><small>不产生正式文件</small></div></section>
    <div className="ohd-layout"><section className="ohd-card"><h2>选择生成记录</h2><p>查看排队、完成和失败的对照。</p><div className="ohd-options" aria-label="报表生成记录">{records.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.period} · {item.number}</small></button>)}</div></section>
      <section className="ohd-card ohd-detail" aria-live="polite"><div className="ohd-detail-head"><div><p className="ohd-kicker">生产日报 / {current.number}</p><h2>{current.period}</h2></div><span className={'ohd-status ohd-status--'+current.id}>{current.status}</span></div><dl className="ohd-facts"><div><dt>统计期间</dt><dd>{current.period}</dd></div><div><dt>任务创建时间</dt><dd>{current.created}</dd></div><div><dt>状态</dt><dd>{current.status}</dd></div></dl><div className="ohd-message"><strong>记录说明</strong><p>{current.detail}</p></div>{current.id==='complete' ? <><h3>日报内容预览</h3><div className="ohd-table-wrap"><table><thead><tr><th>生产单</th><th>工序</th><th>班组</th><th>数量</th></tr></thead><tbody><tr><td data-label="生产单">SC-2026-026</td><td data-label="工序">挤压</td><td data-label="班组">一班</td><td data-label="数量">60 支</td></tr><tr><td data-label="生产单">SC-2026-027</td><td data-label="工序">时效</td><td data-label="班组">二班</td><td data-label="数量">40 支</td></tr></tbody></table></div></> : <div className="ohd-empty"><strong>暂无预览内容</strong><p>{current.id==='queued'?'排队对照尚未生成。':current.id==='archived'?'此案例只保留归档摘要。':'失败对照未生成报表，请先核对资料。'}</p></div>}<p className="ohd-hint">记录和报表内容均为核对资料，不代表正式输出。进入工作区后请重新选择任务。</p><a className="ohd-workspace-link" href="#controlled-output">进入报表与输出工作区 →</a></section></div>
  </main>;
}
