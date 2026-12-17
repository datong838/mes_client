// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import '../documentJourneyVisual/documentSurface.css';
import './wikiDraft.css';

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

export default function WikiDraft() {
  const [title,setTitle] = useState('');
  const [body,setBody] = useState('');
  const [preview,setPreview] = useState(null);
  const [view,setView] = useState('draft');
  const [active,setActive] = useState('kb023');
  const valid = title.trim() && body.trim();
const [todos,setTodos]=React.useState([]);
 const [real,setReal]=React.useState(null);
 React.useEffect(()=>{let alive=true;fetch(KNOWLEDGE_API,{headers:{Accept:'application/json'}})
  .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
  .then(d=>{if(!alive)return;setReal(d);setTodos((Array.isArray(d?.articles)?d.articles:[]).map(toTodo));})
  .catch(e=>{if(alive)setReal({error:String((e&&e.message)||e)});});
  return()=>{alive=false;};},[]);
  const row = todos.find(item=>item.id===active)||todos[0]||{id:'',no:'未取得',name:'未取得',note:'',amount:'未取得',amountNote:'版本未取得',owner:'未指定责任岗',status:'未取得',tone:'warn'};
  return <main className="wdd-page">
    <header className="wdd-header"><div><p>文件与知识 / 文章草稿</p><h1>编辑车间知识草稿</h1><span>填写标题和正文，预览待审阅的文章。</span></div><a href="#document-journey">返回文件知识跟进</a></header>
    <section className="wdd-summary wdd-summary-wide"><div><span>文章编号</span><strong>{row.no}</strong><small>{row.name}</small></div><div><span>当前状态</span><strong>{row.status}</strong><small>{row.amount} · {row.amountNote}</small></div><div><span>责任岗</span><strong>{row.owner}</strong><small>未指定责任岗</small></div><div><span>待办</span><strong>{todos.length} 项</strong><small>1 篇待审阅 / 1 篇来源变化</small></div></section>
    <div className="wdd-todo"><div className="wdd-todo-head"><h2>我的知识待办</h2><span>{todos.length} 项</span></div><div className="wdd-todo-list">{todos.map(item=><button type="button" key={item.id} aria-pressed={active===item.id} onClick={()=>setActive(item.id)}><span className="ds-no">{item.no}</span><span className="ds-name"><strong>{item.name}</strong><small>{item.note}</small></span><span className="ds-amount">{item.amount}<small>{item.amountNote}</small></span><span className="ds-owner">{item.owner}</span><span className={`ds-state${item.tone?` is-${item.tone}`:''}`}>{item.status}</span></button>)}{!todos.length&&<p>{real?.error?`知识文章口径读取失败（${real.error}）；本页不展示任何本地待办。`:'现有数据没有知识库文章（kb_article 无记录），本页不展示任何本地待办。'}</p>}</div></div>
    <div className="wdd-notice">本次编辑只在本页预览；不保存、不送审、不发布知识文章，也不改写引用来源或岗位权限。</div>
    <div className="wdd-layout"><section className="wdd-card"><h2>编辑草稿</h2><p>填写供审阅的文章内容。</p><div className="wdd-fields"><label>文章标题<input maxLength="80" value={title} onChange={event=>{setTitle(event.target.value);setPreview(null);}} placeholder="输入文章标题" /></label><label>文章正文<textarea rows="9" maxLength="2000" value={body} onChange={event=>{setBody(event.target.value);setPreview(null);}} placeholder="输入交班知识内容" /></label></div><div className="wdd-count">正文 {body.length} / 2000</div><button className="wdd-primary" type="button" disabled={!valid} onClick={()=>setPreview({title:title.trim(),body:body.trim()})}>预览文章草稿</button>{!valid&&<p className="wdd-hint">请填写标题和正文后预览。</p>}</section>
      <section className="wdd-card wdd-preview" aria-live="polite"><div className="wdd-preview-head"><div><p className="wdd-kicker">知识文章 / 草稿</p><h2>文章预览</h2></div><span>待审阅</span></div><nav className="wdd-view-tabs" aria-label="知识草稿查看方式">{[['draft','草稿预览'],['roles','适用岗位'],['review','审阅待办']].map(([id,label])=><button key={id} type="button" aria-pressed={view===id} onClick={()=>setView(id)}>{label}</button>)}</nav>{view==='draft'?(preview ? <article><p className="wdd-meta">车间交班 · 未发布</p><h3>{preview.title}</h3><div className="wdd-body">{preview.body}</div></article> : <div className="wdd-empty"><strong>编辑后查看预览</strong><p>填写标题和正文，再点击“预览文章草稿”。</p></div>):view==='roles'?<div className="wdd-view-detail"><strong>适用岗位 · 对照</strong><p>车间班组长、现场操作人员；使用前结合本班实际生产记录核对。</p></div>:<div className="wdd-view-detail"><strong>待审阅事项 · 对照</strong><p>核对交班步骤、设备状态和未完成事项的表述；尚未发送审阅。</p></div>}<div className="wdd-note"><strong>待审阅不代表已发布</strong><p>页面预览不会通知审阅人或生成正式文章。</p></div><a className="wdd-link" href="#knowledge-wiki">查看知识工作区 →</a><small className="wdd-hint">进入工作区后请重新选择文章，页面不会自动带入。</small></section></div>
    <section className="ds-card wdd-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices"><li className="ds-notice is-danger"><strong>文章 ≠ 真实事实</strong><p>草稿里的交班步骤是岗位指引文本，不是设备实际参数；实际值以现场计量与检验记录为准。</p></li><li className="ds-notice is-warn"><strong>待审阅不代表已发布</strong><p>预览完成后文章仍未进入岗位生效范围，班组长继续按当前已生效版本作业。</p></li><li className="ds-notice is-warn"><strong>来源变化不沿用旧文</strong><p>本页所列文章 的来源文件已变更，旧版保留但需重新核对，不直接覆盖为新版。</p></li><li className="ds-notice is-info"><strong>草稿不改权限</strong><p>编辑知识文章不新增岗位权限，也不改变他人的数据可见范围。</p></li></ul></section>
  </main>;
}
