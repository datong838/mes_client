// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import '../documentJourneyVisual/documentSurface.css';
import './knowledgeArticleDraft.css';

// 2026-12-11 Q89：原来这里是三条写死待办（KB- 编号、文章名、正文字数、知识维护员姓名都是编的）。
// 真库 kb_article 0 行、kb_article_revision 0 行 —— 没有任何知识文章，改为读 page/knowledge-reality 走空态。
const KNOWLEDGE_API = '/api/tnet/page/knowledge-reality';
const toTodo = a => ({
  id: a.code || '',
  no: a.code || '未取得',
  name: a.title || '标题未填',
  note: a.revisionCount > 0 ? `已有 ${a.revisionCount} 个修订` : '无修订记录',
  amount: '未取得',
  amountNote: a.version ? `第 ${a.version} 版` : '版本未取得',
  owner: '未指定责任岗',
  status: a.status === 'published' ? '已发布' : a.status === 'draft' ? '草稿' : (a.status || '未取得'),
  tone: a.status === 'published' ? 'done' : 'warn',
});
export default function KnowledgeArticleDraft({onBack}){
 const [draft,setDraft]=useState({title:'',role:'',content:''}),[preview,setPreview]=useState(false),[active,setActive]=useState('kb025');
 const update=(key,value)=>{setDraft(previous=>({...previous,[key]:value}));setPreview(false);};
const [todos,setTodos]=React.useState([]);
 const [real,setReal]=React.useState(null);
 React.useEffect(()=>{let alive=true;fetch(KNOWLEDGE_API,{headers:{Accept:'application/json'}})
  .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
  .then(d=>{if(!alive)return;setReal(d);setTodos((Array.isArray(d?.articles)?d.articles:[]).map(toTodo));})
  .catch(e=>{if(alive)setReal({error:String((e&&e.message)||e)});});
  return()=>{alive=false;};},[]);
 const row=todos.find(item=>item.id===active)||todos[0]||{id:'',no:'未取得',name:'未取得',note:'',amount:'未取得',amountNote:'版本未取得',owner:'未指定责任岗',status:'未取得',tone:'warn'};
 return <main className="knowledge-article-draft-demo"><header className="ka-head"><div><p>文件与知识 / 文章编写</p><h1>编写岗位知识草稿</h1><span>整理来料收货提示，预览后再核对内容。</span></div><button type="button" onClick={()=>onBack?onBack():window.location.hash='#document-journey'}>返回文件知识跟进</button></header>
 <section className="ka-summary ka-summary-wide"><div><span>文章编号</span><strong>{row.no}</strong><small>{row.name}</small></div><div><span>当前状态</span><strong>{row.status}</strong><small>{row.amount} · {row.amountNote}</small></div><div><span>责任岗</span><strong>{row.owner}</strong><small>未指定责任岗</small></div><div><span>待办</span><strong>{todos.length} 项</strong><small>1 篇待审阅 / 1 篇来源变化</small></div></section>
 <div className="ka-todo"><div className="ka-todo-head"><h2>我的知识待办</h2><span>{todos.length} 项</span></div><div className="ka-todo-list">{todos.map(item=><button type="button" key={item.id} aria-pressed={active===item.id} onClick={()=>setActive(item.id)}><span className="ds-no">{item.no}</span><span className="ds-name"><strong>{item.name}</strong><small>{item.note}</small></span><span className="ds-amount">{item.amount}<small>{item.amountNote}</small></span><span className="ds-owner">{item.owner}</span><span className={`ds-state${item.tone?` is-${item.tone}`:''}`}>{item.status}</span></button>)}{!todos.length&&<p>{real?.error?`知识文章口径读取失败（${real.error}）；本页不展示任何本地待办。`:'现有数据没有知识库文章（kb_article 无记录），本页不展示任何本地待办。'}</p>}</div></div>
 <p className="ka-note">本次填写只形成文章草稿；不保存、不送审、不发布知识文章，也不改写岗位权限或引用来源文件。</p>
 <div className="ka-grid"><section className="ka-panel"><h2>文章内容</h2><label>文章标题<input value={draft.title} onChange={event=>update('title',event.target.value)} placeholder="填写标题" /></label><label>适用岗位<input value={draft.role} onChange={event=>update('role',event.target.value)} placeholder="填写岗位" /></label><label>作业提示<textarea rows="5" value={draft.content} onChange={event=>update('content',event.target.value)} placeholder="填写作业提示" /></label><button type="button" className="ka-primary" onClick={()=>setPreview(true)}>预览文章草稿</button></section><section className="ka-panel" aria-live="polite"><div className="ka-title"><h2>文章预览</h2><span>草稿 · 待审</span></div>{preview?<><h3>{draft.title.trim()||'标题未填写'}</h3><dl><div><dt>适用岗位</dt><dd>{draft.role.trim()||'未填写'}</dd></div><div><dt>审阅状态</dt><dd>待审 · 业务对照</dd></div></dl><h3>作业提示</h3><p className="ka-content">{draft.content.trim()||'尚未填写作业提示。'}</p><p className="ka-hint">预览用于核对，尚未送审或发布。</p></>:<p className="ka-hint">填写后点击预览，查看标题、岗位与作业提示。</p>}<a href="#knowledge-wiki">查看知识工作区 →</a><small>进入工作区后请重新选择文章。</small></section></div>
 <section className="ds-card ka-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices"><li className="ds-notice is-danger"><strong>文章 ≠ 真实事实</strong><p>本页所列文章 的交班要点是岗位指引文本，不是设备实际参数；实际值以现场计量与检验记录为准。</p></li><li className="ds-notice is-warn"><strong>待审阅 ≠ 已生效</strong><p>草稿预览完成不进入岗位生效范围，班组长仍按当前已生效版本作业。</p></li><li className="ds-notice is-warn"><strong>来源变化不沿用旧文</strong><p>本页所列文章 的来源文件已变更，旧版保留但需重新核对，不直接覆盖为新版。</p></li><li className="ds-notice is-info"><strong>文章不改权限</strong><p>编写岗位知识不新增岗位权限，也不改变他人的数据可见范围。</p></li></ul></section></main>;
}
