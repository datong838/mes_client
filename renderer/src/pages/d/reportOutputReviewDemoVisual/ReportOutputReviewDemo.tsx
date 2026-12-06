// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import {useWorkspaceState,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';
import '../documentJourneyVisual/documentSurface.css';
import './reportOutputReviewDemo.css';

const data = {
  '一车间':[{order:'SC-2026-026',process:'挤压',quantity:'60 支'}, {order:'SC-2026-027',process:'时效',quantity:'40 支'}],
  '二车间':[{order:'SC-2026-031',process:'切割',quantity:'50 支'}],
};

const outputTodos=[
 {id:'lot0718',scope:'一车间',date:'2026-11-24',no:'LOT-2026-0718',name:'生产日报 · 一车间',note:'2 张生产单待汇总',amount:'2 单 / 100 支',amountNote:'对照数量',owner:'报表编制 郑昊',status:'待输出',tone:'warn'},
 {id:'lot0719',scope:'二车间',date:'2026-11-24',no:'LOT-2026-0719',name:'生产日报 · 二车间',note:'1 张生产单待汇总',amount:'1 单 / 50 支',amountNote:'对照数量',owner:'报表编制 郑昊',status:'待输出',tone:'info'},
 {id:'lot0702',date:'2026-11-01',no:'LOT-2026-0702',name:'生产日报 · 11 月 1 日',note:'本期已输出并归档',amount:'3 单 / 150 支',amountNote:'对照数量',owner:'报表编制 郑昊',status:'已输出',tone:'done'},
];

export default function ReportOutputReviewDemo() {
  const [template,setTemplate] = useWorkspaceState('report-output-template','明细模板');
  const [preview,setPreview] = useState(null);
  const [active,setActive] = useWorkspaceState('report-output-selected','lot0718');
  const setNavigationState=useWorkspaceNavigationState();
  const row = outputTodos.find(entry=>entry.id===active)||outputTodos[0];
  const rows = preview ? data[preview.scope] : [];
  const total = rows.reduce((sum,item)=>sum+Number.parseInt(item.quantity,10),0);
  return <main className="ror-page">
    <header className="ror-header"><div><p>文件与输出 / 报表预览</p><h1>查看受控报表对照</h1><span>选择数据范围与模板，查看页面预览和输出状态。</span></div><a href="#document-journey">返回文件知识跟进</a></header>
    <div className="ror-notice">本次预览展示业务数据；不生成、不下载、不打印真实报表，也不发布输出文件。</div>
    <section className="ror-summary ror-summary-wide"><div><span>报表</span><strong>生产日报</strong><small>报表日期 {row.date}</small></div><div><span>当前输出单</span><strong>{row.no}</strong><small>{row.name}</small></div><div><span>输出状态</span><strong>{row.status}</strong><small>{row.amount} · {row.amountNote}</small></div><div><span>责任岗</span><strong>{row.owner}</strong><small>待办 {outputTodos.length} 条</small></div></section>
    <section className="ror-todo"><div className="ror-todo-head"><h2>我的输出待办</h2><span>{outputTodos.length} 条</span></div><div className="ror-todo-list">{outputTodos.map(entry=><button type="button" key={entry.id} aria-pressed={active===entry.id} onClick={()=>{setActive(entry.id);setPreview(null);}}><span className="ds-no">{entry.no}</span><span className="ds-name"><strong>{entry.name}</strong><small>{entry.note}</small></span><span className="ds-amount">{entry.amount}<small>{entry.amountNote}</small></span><span className="ds-owner">{entry.owner}</span><span className={`ds-state${entry.tone?` is-${entry.tone}`:''}`}>{entry.status}</span></button>)}</div></section>
    <div className="ror-layout"><section className="ror-card"><h2>选择预览内容</h2><p>预览随所选输出单切换。</p><div className="ror-fields"><p>数据范围：{row.scope||'已归档报表'}</p><label>报表模板<select value={template} onChange={event=>{setTemplate(event.target.value);setPreview(null);}}><option>明细模板</option><option>汇总模板</option></select></label></div>{row.scope?<button className="ror-primary" type="button" onClick={()=>setPreview({scope:row.scope,template,number:row.no,date:row.date})}>查看对照预览</button>:<a href="#output-history-demo" onClick={()=>setNavigationState('output-history-source',row)}>查看输出历史</a>}<div className="ror-note"><strong>{row.scope?'输出尚未生成':'本期输出已归档'}</strong><p>预览不会创建正式文件或执行下载、打印。</p></div></section>
      <section className="ror-card ror-preview" aria-live="polite"><div className="ror-preview-head"><div><p className="ror-kicker">生产日报 / 业务数据</p><h2>报表预览</h2></div><span>{row.scope?'未生成':'已归档'}</span></div>{preview ? <><div className="ror-report"><div className="ror-report-head"><strong>生产日报 · {preview.template}</strong><small>{preview.number} · {preview.date} · {preview.scope}</small></div>{preview.template==='明细模板' ? <div className="ror-table-wrap"><table><thead><tr><th>生产单</th><th>工序</th><th>数量</th></tr></thead><tbody>{rows.map(row=><tr key={row.order}><td data-label="生产单">{row.order}</td><td data-label="工序">{row.process}</td><td data-label="数量">{row.quantity}</td></tr>)}</tbody></table><p>本次范围：{rows.length} 项生产任务 · 对照数量合计 {total} 支</p></div> : <dl><div><dt>生产任务</dt><dd>{rows.length} 项</dd></div><div><dt>对照数量合计</dt><dd>{total} 支</dd></div></dl>}</div><p className="ror-hint">预览内容为对照，不代表正式输出已完成。</p></> : <div className="ror-empty"><strong>选择后查看预览</strong><p>{row.scope?'选好模板后，点击“查看对照预览”。':'已归档报表可到输出历史查看。'}</p></div>}<a href="#controlled-output">查看报表与输出工作区 →</a><small>进入工作区后请重新选择范围和模板，页面不会自动带入。</small></section></div>
    <section className="ds-card ror-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices"><li className="ds-notice is-danger"><strong>预览 ≠ 已输出</strong><p>页面预览保留所选输出单的当前状态。</p></li><li className="ds-notice is-warn"><strong>范围不越权</strong><p>选定车间范围只汇总该范围数据；看不到的车间数据不并入合计数量。</p></li><li className="ds-notice is-info"><strong>清洁 ≠ 发布</strong><p>输出件完成清洁检查后仍需按流程发布，预览通过不等于已发布。</p><button className="ui-assist-hint" type="button" onClick={()=>{window.dispatchEvent(new CustomEvent('mes-chat-open',{detail:{theme:'clean-not-publish'}}));}}>？助手提示</button></li><li className="ds-notice is-warn"><strong>模板与版本分开记录</strong><p>明细模板与汇总模板是不同输出对象，切换模板不会覆盖已归档批次。</p></li></ul></section>
  </main>;
}
