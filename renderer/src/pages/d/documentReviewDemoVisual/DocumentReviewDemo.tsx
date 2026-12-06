// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import '../documentJourneyVisual/documentSurface.css';
import './documentReviewDemo.css';

const versions=[
 {id:'v2',name:'第 2 版',author:'林工',date:'2026 年 11 月 22 日',status:'待审阅',change:'增加挤压设备检查步骤，并补充异常交接说明。',next:'文控人员核对修订内容后交审阅岗位查看。'},
 {id:'v1',name:'第 1 版',author:'林工',date:'2026 年 8 月 10 日',status:'已发布',change:'建立挤压作业的基本步骤和记录要求。',next:'现行资料的适用情况需在文件工作区另行核对。'},
];

const reviewTasks=[
 {id:'doc008',no:'DOC-2026-008',name:'挤压作业指导书 · 第 2 版',note:'新增设备检查与异常交接说明',amount:'待审阅 1 项',amountNote:'修订 1 处',owner:'审阅人 周工',status:'待审阅',tone:'info'},
 {id:'doc012',no:'DOC-2026-012',name:'模具交接作业指导书 · 第 3 版',note:'文字修订待核对，生效范围未确认',amount:'待核对 2 处',amountNote:'未生效',owner:'文控员 林工',status:'待核对',tone:'warn'},
 {id:'doc009',no:'DOC-2026-009',name:'来料检验作业指导书 · 第 1 版',note:'清洁与格式核对完成，尚未发布',amount:'清洁完成 1 份',amountNote:'未发布',owner:'文控员 林工',status:'清洁待发布',tone:'warn'},
];

export default function DocumentReviewDemo({onBack}){
 const [selected,setSelected]=useState('v2');const [active,setActive]=useState('doc008');const current=versions.find(item=>item.id===selected);const row=reviewTasks.find(item=>item.id===active)||reviewTasks[0];
 return <main className="document-review-demo"><header className="dr-head"><div><p>文件与知识 / 文件修订</p><h1>文件版本与审阅</h1><span>查看文件版本、作者和内容变更。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#document-journey')}>返回文件知识跟进</button></header>
 <section className="dr-summary dr-summary-wide"><div><span>文件名称</span><strong>挤压作业指导书</strong><small>DOC-2026-008</small></div><div><span>当前查看</span><strong>{current.name}</strong><small>{current.status}</small></div><div><span>编写人</span><strong>{current.author}</strong><small>修订日期 {current.date}</small></div><div><span>本次待办</span><strong>{row.amount}</strong><small>{row.owner} · {row.status}</small></div></section>
 <div className="dr-todo"><div className="dr-todo-head"><h2>我的文件待办</h2><span>{reviewTasks.length} 项</span></div><div className="dr-todo-list">{reviewTasks.map(item=><button type="button" key={item.id} aria-pressed={active===item.id} onClick={()=>setActive(item.id)}><span className="ds-no">{item.no}</span><span className="ds-name"><strong>{item.name}</strong><small>{item.note}</small></span><span className="ds-amount">{item.amount}<small>{item.amountNote}</small></span><span className="ds-owner">{item.owner}</span><span className={`ds-state${item.tone?` is-${item.tone}`:''}`}>{item.status}</span></button>)}</div></div>
 <p className="dr-note">本次查看只读版本与审阅情况；不会发布文件、不改写旧版本，也不把知识文章当作现场实际参数。</p>
 <div className="dr-grid"><section className="dr-panel"><h2>版本记录</h2><p>选择版本查看内容变化和状态。</p><div className="dr-options" role="group" aria-label="选择文件版本">{versions.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.author} · {item.date}</small><small>{item.change}</small></span><em className={item.status==='待审阅'?'pending':''}>{item.status}</em></button>)}</div></section>
 <section className="dr-panel" aria-live="polite"><div className="dr-title"><div><p className="dr-kicker">挤压作业指导书 · {current.name}</p><h2>版本内容</h2></div><span className="dr-status">{current.status}</span></div><dl className="dr-facts"><div><dt>版本</dt><dd>{current.name}</dd></div><div><dt>作者</dt><dd>{current.author}</dd></div><div><dt>修订日期</dt><dd>{current.date}</dd></div><div><dt>状态</dt><dd>{current.status}</dd></div></dl><div className="dr-change"><strong>内容变更</strong><p>{current.change}</p></div><details className="dr-compare" key={selected}><summary>查看原版与修订内容</summary><dl><div><dt>第 1 版 · 已发布</dt><dd>挤压作业基本步骤与记录要求</dd></div><div><dt>第 2 版 · 待审阅</dt><dd>增加设备检查与异常交接说明</dd></div><div><dt>审阅待办</dt><dd>核对新增步骤与交接说明</dd></div></dl><p>第 2 版仍待审阅，不代表已发布或替换原版。</p></details><div className="dr-next"><strong>下一步</strong><p>{current.next}</p></div><small>进入文件工作区后请重新选择文件和版本。</small><a href="#document-journey">查看文件知识跟进 <span aria-hidden="true">→</span></a></section></div>
 <section className="ds-card dr-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices"><li className="ds-notice is-warn"><strong>文件清洁 ≠ 发布</strong><p>DOC-2026-009 已完成清洁与格式核对，仍未发布；生效版本仍是上一版，清洁记录不顶替发布记录。</p></li><li className="ds-notice is-danger"><strong>文章 ≠ 真实事实</strong><p>KB-2026-021 的交班要点是岗位指引文本，不是设备实际参数；实际值以现场计量与检验记录为准。</p></li><li className="ds-notice is-info"><strong>第 2 版仍待审阅</strong><p>DOC-2026-008 第 2 版待独立审阅，不替换第 1 版，也不改变现行文件的适用性。</p></li></ul></section></main>;
}
