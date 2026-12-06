// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import '../documentJourneyVisual/documentSurface.css';
import './ruleReviewDemo.css';

const views=[
 {id:'draft',label:'规则草稿',status:'未发布',title:'查看数量提醒规则',description:'为生产数量核对设置对照提醒条件，具体适用范围需另行审阅。',facts:[['规则名称','生产数量差异提醒'],['对照条件','差异超过 5% 时提醒'],['适用范围','挤压工序 · 对照'],['当前版本','草稿 V0.2']],next:'规则编制人员核对适用范围与提醒内容。'},
 {id:'simulate',label:'对照试算',status:'用于预览',title:'查看试算结果',description:'对照计划 100 支、实际 94 支，差异 6%；按草稿条件展示提醒。',facts:[['计划数量','100 支'],['实际数量','94 支'],['对照差异','6%'],['预览结果','显示数量差异提醒']],next:'审阅人员结合更多业务例子核对提醒是否合适。'},
 {id:'review',label:'审阅与发布',status:'待审阅',title:'查看发布前事项',description:'规则草稿尚未批准或发布，试算结果不改变现场办理。',facts:[['编制状态','草稿'],['独立审阅','待进行'],['正式发布','尚未发布']],next:'完成独立审阅后，再按实际流程决定是否发布。'},
];
const ruleTodos=[
 {id:'rule031',no:'RULE-2026-031',name:'生产数量差异提醒 · 草稿 V0.2',note:'适用范围挤压工序，独立审阅待进行',amount:'待审阅 1 条',amountNote:'草稿',owner:'规则编制 何工',status:'待审阅',tone:'warn'},
 {id:'rule028',no:'RULE-2026-028',name:'到货批次超期提醒 · 草稿 V0.4',note:'列映射正确，待确认后提交',amount:'待提交 1 条',amountNote:'草稿',owner:'规则编制 何工',status:'待提交',tone:'info'},
 {id:'rule019',no:'RULE-2026-019',name:'检验结果必填提醒 · 第 2 版',note:'11-02 已审阅并发布',amount:'已发布 1 条',amountNote:'现行版',owner:'规则编制 何工',status:'已发布',tone:'done'},
];
export default function RuleReviewDemo(){
 const [selected,setSelected]=useState('draft'),[active,setActive]=useState('rule031');const item=views.find(view=>view.id===selected);const row=ruleTodos.find(entry=>entry.id===active)||ruleTodos[0];
 return <main className="rrv-page"><header className="rrv-header"><div><p>平台管理 / 规则编制</p><h1>数量提醒规则对照</h1><span>查看规则草稿、试算结果和审阅事项。</span></div><a href="#document-journey">返回文件与知识跟进</a></header>
 <section className="rrv-summary rrv-summary-wide"><div><span>规则编号</span><strong>{row.no}</strong><small>{row.name}</small></div><div><span>当前状态</span><strong>{row.status}</strong><small>{row.amount} · {row.amountNote}</small></div><div><span>责任岗</span><strong>{row.owner}</strong><small>规则编制 何工</small></div><div><span>待办</span><strong>{ruleTodos.length} 条</strong><small>1 条待审阅 / 1 条待提交</small></div></section>
 <div className="rrv-todo"><div className="rrv-todo-head"><h2>我的规则待办</h2><span>共 {ruleTodos.length} 条 · 1 条待审阅 / 1 条待提交</span></div><div className="rrv-todo-table"><table><thead><tr><th>规则编号</th><th>规则名称</th><th>待办量</th><th>责任岗</th><th>状态</th><th>操作</th></tr></thead><tbody>{ruleTodos.map(entry=><tr key={entry.id} className={active===entry.id?'is-active':''}><td><span className="ds-no">{entry.no}</span></td><td><strong>{entry.name}</strong><small>{entry.note}</small></td><td>{entry.amount}<small>{entry.amountNote}</small></td><td>{entry.owner}</td><td><span className={`ds-state${entry.tone?` is-${entry.tone}`:''}`}>{entry.status}</span></td><td><button type="button" className="link" aria-pressed={active===entry.id} onClick={()=>setActive(entry.id)}>查看对照</button></td></tr>)}</tbody></table></div></div>
 <div className="rrv-notice">本次切换视角只查看草稿与试算；不修改规则、不批准、不发布，试算结果不改变现场办理。</div><div className="rrv-layout"><section className="rrv-card"><h2>选择查看内容</h2><p>按环节查看对照资料。</p><div className="rrv-list">{views.map(view=><button type="button" key={view.id} aria-pressed={selected===view.id} onClick={()=>setSelected(view.id)}><strong>{view.label}</strong><span>{view.status}</span></button>)}</div></section>
 <section className="rrv-card rrv-detail" aria-live="polite"><div className="rrv-title"><div><p>规则编制 / {item.label}</p><h2>{item.title}</h2></div><span>{item.status}</span></div><p>{item.description}</p><h3>对照资料</h3><dl>{item.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="rrv-next"><strong>下一步</strong><p>{item.next}</p><a href="#rule-drafts">查看规则工作区 →</a></div><small>对照资料不自动带入其他工作区。</small></section></div>
 <section className="ds-card rrv-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices"><li className="ds-notice is-danger"><strong>试算 ≠ 已发布</strong><p>RULE-2026-031 仍是草稿 V0.2，试算里出现的数量差异提醒不代表现场已按此规则判定。</p><button className="ui-assist-hint" type="button" onClick={()=>{window.dispatchEvent(new CustomEvent('mes-chat-open',{detail:{theme:'simulate-not-published'}}));}}>？助手提示</button></li><li className="ds-notice is-warn"><strong>草稿不改现场办理</strong><p>规则草稿与试算只在本页显示，不改变任何现场单据的判定结果。</p></li><li className="ds-notice is-info"><strong>适用范围需独立审阅</strong><p>适用范围当前为挤压工序，尚未经独立审阅；审阅完成前不扩大到其他工序。</p></li><li className="ds-notice is-warn"><strong>发布版本单独记录</strong><p>RULE-2026-019 第 2 版已发布，与草稿 V0.2 是不同对象，不互相覆盖。</p></li></ul></section></main>;
}
