// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import '../documentJourneyVisual/documentSurface.css';
import './knowledgeScope.css';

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

export default function KnowledgeScope() {
  const [view,setView] = useState('article'),[role,setRole]=useState('leader'),[version,setVersion]=useState('v2'),[active,setActive]=useState('kb021');
 const [todos,setTodos]=React.useState([]);
 const [real,setReal]=React.useState(null);
 React.useEffect(()=>{let alive=true;fetch(KNOWLEDGE_API,{headers:{Accept:'application/json'}})
  .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
  .then(d=>{if(!alive)return;setReal(d);setTodos((Array.isArray(d?.articles)?d.articles:[]).map(toTodo));})
  .catch(e=>{if(alive)setReal({error:String((e&&e.message)||e)});});
  return()=>{alive=false;};},[]);
 const row=todos.find(item=>item.id===active)||todos[0]||{id:'',no:'未取得',name:'未取得',note:'',amount:'未取得',amountNote:'版本未取得',owner:'未指定责任岗',status:'未取得',tone:'warn'};
  return <main className="ksd-page">
    <header className="ksd-header"><div><p>文件与知识 / 岗位知识</p><h1>查看车间交班知识</h1><span>查看当前文章、适用岗位及参考资料。</span></div><a href="#document-journey">返回文件知识跟进</a></header>
    <section className="ksd-summary ksd-summary-wide"><div><span>文章</span><strong>{row.name}</strong><small>{row.no} · {row.amountNote}</small></div><div><span>当前状态</span><strong>{row.status}</strong><small>{row.amount} · {row.amountNote}</small></div><div><span>适用岗位</span><strong>班组长 / 现场人员</strong><small>按实际职责查看</small></div><div><span>责任岗</span><strong>{row.owner}</strong><small>待办 {todos.length} 项</small></div></section>
    <div className="ksd-todo"><div className="ksd-todo-head"><h2>我的知识待办</h2><span>共 {todos.length} 条 · 待更新 {todos.filter(x=>x.status==='待更新').length} 篇 / 来源变化 {todos.filter(x=>x.status==='来源变化').length} 篇</span></div><div className="ksd-todo-table"><table><thead><tr><th>编号</th><th>知识名称</th><th>待办量</th><th>责任岗</th><th>状态</th><th>操作</th></tr></thead><tbody>{todos.map(item=><tr key={item.id} className={active===item.id?'is-active':''}><td><span className="ds-no">{item.no}</span></td><td><strong>{item.name}</strong><small>{item.note}</small></td><td>{item.amount}<small>{item.amountNote}</small></td><td>{item.owner}</td><td><span className={`ds-state${item.tone?` is-${item.tone}`:''}`}>{item.status}</span></td><td><button type="button" className="link" aria-pressed={active===item.id} onClick={()=>setActive(item.id)}>查看对照</button></td></tr>)}{!todos.length&&<tr><td colSpan={6}>{real?.error?`知识文章口径读取失败（${real.error}）；本页不展示任何本地待办。`:'现有数据没有知识库文章（kb_article 无记录），本页不展示任何本地待办。'}</td></tr>}</tbody></table></div></div>
    <div className="ksd-notice">本次查看只读文章、适用岗位与来源；不发布文章，也不改写已生效版本或岗位权限。</div>
    <div className="ksd-layout"><section className="ksd-card"><h2>查看内容</h2><p>分别查看文章和资料来源。</p><div className="ksd-options" aria-label="知识查看内容"><button type="button" aria-pressed={view==='article'} onClick={()=>setView('article')}><span>文章内容</span><small>查看交班要点</small></button><button type="button" aria-pressed={view==='source'} onClick={()=>setView('source')}><span>参考来源</span><small>查看文件与核对时间</small></button></div><div className="ksd-reminder"><strong>待更新提示</strong><p>{todos.length?`当前 ${todos.length} 篇知识文章来自知识库口径，逐篇状态见上表。`:'知识库没有任何文章（kb_article 0 行），没有可提示的待更新文章。'}</p></div></section>
      <section className="ksd-card ksd-detail" aria-live="polite"><div className="ksd-detail-head"><div><p className="ksd-kicker">{row.name} / {row.amountNote}</p><h2>{view==='article'?'文章内容':'参考来源'}</h2></div><span>当前版</span></div>{view==='article' ? <><p className="ksd-intro">交班前核对生产单、设备和材料情况，向接班人员说明未完成事项。</p><ol><li>核对当前生产单、工序和已完成数量。</li><li>查看设备状态、材料准备及现场安全情况。</li><li>记录待处理事项，并与接班人员确认。</li></ol><div className="ksd-note"><strong>实际记录另行办理</strong><p>文章用于参考，交班与生产情况仍需按现场实际记录。</p></div></> : <><dl className="ksd-facts"><div><dt>参考文件</dt><dd>未取得</dd></div><div><dt>适用岗位</dt><dd>班组长 / 现场人员</dd></div><div><dt>最近核对时间</dt><dd>未取得（库里没有该文章的核对记录）</dd></div><div><dt>更新提示</dt><dd>{todos.length?'按上表逐篇状态判断，本页不预设某篇待更新':'无文章，无更新提示'}</dd></div></dl><div className="ksd-note"><strong>请核对正式文件</strong><p>本页资料为对照，正式工作请以可用的当前文件为准。</p></div></>}<section className="ksd-scope"><h3>岗位与任务</h3><div className="ksd-switch" role="group" aria-label="选择适用岗位"><button type="button" aria-pressed={role==='leader'} onClick={()=>setRole('leader')}>班组长</button><button type="button" aria-pressed={role==='operator'} onClick={()=>setRole('operator')}>现场人员</button></div><p>{role==='leader'?'交班任务：核对未完成事项并与接班班组沟通。':'交班任务：整理本工序的设备、材料与现场情况。'}</p><h3>版本资料说明</h3><p>上方文章正文以现行版为准；下方切换仅查看版本说明。</p><div className="ksd-switch" role="group" aria-label="选择文章版本"><button type="button" aria-pressed={version==='v2'} onClick={()=>setVersion('v2')}>现行版</button><button type="button" aria-pressed={version==='v1'} onClick={()=>setVersion('v1')}>上一版</button></div><p>{version==='v2'?'现行版 · 当前对照。':'上一版 · 历史对照，用于查看。'}</p><small>切换只查看对照，不修改知识文章或岗位权限。</small></section><a className="ksd-link" href="#knowledge-wiki">查看知识工作区 →</a><small className="ksd-hint">进入工作区后请重新选择文章，页面不会自动带入。</small></section></div>
    <section className="ds-card ksd-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices"><li className="ds-notice is-danger"><strong>文章 ≠ 真实事实</strong><p>交班要点是岗位指引文本，不是设备实际参数；实际值以现场计量与检验记录为准。</p></li><li className="ds-notice is-warn"><strong>待更新 ≠ 已失效</strong><p>知识文章若显示待更新，现行版仍生效；岗位不因待更新而停用现有指引。</p></li><li className="ds-notice is-warn"><strong>来源变化保留旧版</strong><p>知识文章若标记来源已变更，旧版保留待复核，不直接覆盖，也不自动改为新版。</p></li><li className="ds-notice is-info"><strong>切换岗位不改权限</strong><p>切换适用岗位只查看对应说明，不授予该岗位的实际数据可见范围。</p></li></ul></section>
  </main>;
}
