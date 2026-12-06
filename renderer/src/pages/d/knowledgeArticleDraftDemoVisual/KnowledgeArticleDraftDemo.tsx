// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import '../documentJourneyVisual/documentSurface.css';
import './knowledgeArticleDraftDemo.css';

const articleTodos=[
 {id:'kb021',no:'KB-2026-021',name:'挤压岗位知识 · 交班要点',note:'文章待审阅，未进入生效范围',amount:'待审阅 1 篇',amountNote:'正文 1,240 字',owner:'知识维护员 周工',status:'待审阅',tone:'warn'},
 {id:'kb018',no:'KB-2026-018',name:'时效岗位知识 · 温控参数',note:'来源文件已变更，原文章待重新核对',amount:'待复核 1 篇',amountNote:'旧版保留',owner:'知识维护员 周工',status:'来源变化',tone:'danger'},
 {id:'kb025',no:'KB-2026-025',name:'来料收货核对要点',note:'岗位范围已确认，等待正文完善',amount:'编写中 1 篇',amountNote:'草稿',owner:'仓管员 郑莉',status:'编写中',tone:'info'},
];
export default function KnowledgeArticleDraftDemo({onBack}){
 const [draft,setDraft]=useState({title:'来料收货核对要点',role:'仓管员',content:'核对供应商、物料标识和本次到货数量。'}),[preview,setPreview]=useState(false),[active,setActive]=useState('kb025');
 const update=(key,value)=>{setDraft(previous=>({...previous,[key]:value}));setPreview(false);};
 const row=articleTodos.find(item=>item.id===active)||articleTodos[0];
 return <main className="knowledge-article-draft-demo"><header className="ka-head"><div><p>文件与知识 / 文章编写</p><h1>编写岗位知识草稿</h1><span>整理来料收货提示，预览后再核对内容。</span></div><button type="button" onClick={()=>onBack?onBack():window.location.hash='#document-journey'}>返回文件知识跟进</button></header>
 <section className="ka-summary ka-summary-wide"><div><span>文章编号</span><strong>{row.no}</strong><small>{row.name}</small></div><div><span>当前状态</span><strong>{row.status}</strong><small>{row.amount} · {row.amountNote}</small></div><div><span>责任岗</span><strong>{row.owner}</strong><small>知识维护员 周工</small></div><div><span>待办</span><strong>{articleTodos.length} 项</strong><small>1 篇待审阅 / 1 篇来源变化</small></div></section>
 <div className="ka-todo"><div className="ka-todo-head"><h2>我的知识待办</h2><span>{articleTodos.length} 项</span></div><div className="ka-todo-list">{articleTodos.map(item=><button type="button" key={item.id} aria-pressed={active===item.id} onClick={()=>setActive(item.id)}><span className="ds-no">{item.no}</span><span className="ds-name"><strong>{item.name}</strong><small>{item.note}</small></span><span className="ds-amount">{item.amount}<small>{item.amountNote}</small></span><span className="ds-owner">{item.owner}</span><span className={`ds-state${item.tone?` is-${item.tone}`:''}`}>{item.status}</span></button>)}</div></div>
 <p className="ka-note">本次填写只形成文章草稿；不保存、不送审、不发布知识文章，也不改写岗位权限或引用来源文件。</p>
 <div className="ka-grid"><section className="ka-panel"><h2>文章内容</h2><label>文章标题<input value={draft.title} onChange={event=>update('title',event.target.value)} placeholder="填写标题" /></label><label>适用岗位<input value={draft.role} onChange={event=>update('role',event.target.value)} placeholder="填写岗位" /></label><label>作业提示<textarea rows="5" value={draft.content} onChange={event=>update('content',event.target.value)} placeholder="填写作业提示" /></label><button type="button" className="ka-primary" onClick={()=>setPreview(true)}>预览文章草稿</button></section><section className="ka-panel" aria-live="polite"><div className="ka-title"><h2>文章预览</h2><span>草稿 · 待审</span></div>{preview?<><h3>{draft.title.trim()||'标题未填写'}</h3><dl><div><dt>适用岗位</dt><dd>{draft.role.trim()||'未填写'}</dd></div><div><dt>审阅状态</dt><dd>待审 · 业务对照</dd></div></dl><h3>作业提示</h3><p className="ka-content">{draft.content.trim()||'尚未填写作业提示。'}</p><p className="ka-hint">预览用于核对，尚未送审或发布。</p></>:<p className="ka-hint">填写后点击预览，查看标题、岗位与作业提示。</p>}<a href="#knowledge-wiki">查看知识工作区 →</a><small>进入工作区后请重新选择文章。</small></section></div>
 <section className="ds-card ka-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices"><li className="ds-notice is-danger"><strong>文章 ≠ 真实事实</strong><p>KB-2026-021 的交班要点是岗位指引文本，不是设备实际参数；实际值以现场计量与检验记录为准。</p></li><li className="ds-notice is-warn"><strong>待审阅 ≠ 已生效</strong><p>草稿预览完成不进入岗位生效范围，班组长仍按当前已生效版本作业。</p></li><li className="ds-notice is-warn"><strong>来源变化不沿用旧文</strong><p>KB-2026-018 的来源文件已变更，旧版保留但需重新核对，不直接覆盖为新版。</p></li><li className="ds-notice is-info"><strong>文章不改权限</strong><p>编写岗位知识不新增岗位权限，也不改变他人的数据可见范围。</p></li></ul></section></main>;
}
