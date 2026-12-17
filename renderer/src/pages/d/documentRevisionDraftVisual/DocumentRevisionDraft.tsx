// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import '../documentJourneyVisual/documentSurface.css';
import './documentRevisionDraft.css';

// 2026-12-11 Q88：原来这里是三条写死待办（编号、文件名、版本号、文件编制人姓名都是编的）。
// 真库 document 只有 2 行（1 行 LEGACY_DEFAULT 占位 + 1 行 code/title 同为 2023050001 的 draft），
// document_revision 1 行；DOC-/EMP-/SB- 前缀在真库 0 命中。改为从 page/document-revision-reality 读取。
const DOC_API = '/api/tnet/page/document-revision-reality';
const toTodo = d => ({
  id: d.code,
  no: d.code,
  name: d.title && d.title !== d.code ? d.title : '标题未填',
  note: d.revisionCount > 0 ? `已有 ${d.revisionCount} 个修订` : '无修订记录',
  amount: '未取得',
  amountNote: '版本未取得',
  owner: d.departmentName || '未指定部门',
  status: d.status === 'published' ? '已发布' : d.status === 'draft' ? '草稿' : (d.status || '未取得'),
  tone: d.status === 'published' ? 'done' : 'warn',
  scope: d.documentKind || '',
});
const emptyDraft=scope=>({title:'',description:'',reviewer:'',scope:scope||''});

export default function DocumentRevisionDraft(){
 // 草稿按文件分开存：切到另一份文件只显示它自己的内容（没有就是空表单），切回来仍恢复原值。
 const [todos,setTodos]=useState([]);
 const [real,setReal]=useState(null);
 React.useEffect(()=>{let alive=true;fetch(DOC_API,{headers:{Accept:'application/json'}})
  .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
  .then(d=>{if(!alive)return;setReal(d);setTodos((Array.isArray(d?.documents)?d.documents:[]).map(toTodo));})
  .catch(e=>{if(alive)setReal({error:String((e&&e.message)||e)});});
  return()=>{alive=false;};},[]);
 const [drafts,setDrafts]=useState({});
 const [preview,setPreview]=useState(false);const [active,setActive]=useState('');
 const row=todos.find(entry=>entry.id===active)||todos[0]||{id:'',no:'未取得',name:'未取得',note:'',amount:'未取得',amountNote:'版本未取得',owner:'未指定部门',status:'未取得',tone:'warn',scope:''};
 const draft=drafts[active]||emptyDraft(row.scope);
 const {title,description,reviewer,scope}=draft;
 const field=key=>value=>{setDrafts(previous=>({...previous,[active]:{...(previous[active]||emptyDraft(row.scope)),[key]:value}}));setPreview(false);};
 const valid=title.trim()&&description.trim()&&reviewer.trim();
 const pick=id=>{setActive(id);setPreview(false);};
 return <main className="docrev-page"><header className="docrev-head"><div><p>文件工作台 / 修订草稿</p><h1>文件修订草稿</h1><span>填写变化与拟审阅人，预览修订资料。</span></div><a href="#document-journey">返回文件跟进</a></header><p className="docrev-notice">本次填写只形成修订草稿；不提交修订、不生成新版本、不发布文件，也不改变当前生效版本。</p>
 <section className="docrev-todo"><div className="docrev-todo-head"><h2>我的修订待办</h2><span>{todos.length} 条</span></div><div className="docrev-todo-list">{todos.map(entry=><button type="button" key={entry.id} aria-pressed={active===entry.id} onClick={()=>pick(entry.id)}><span className="ds-no">{entry.no}</span><span className="ds-name"><strong>{entry.name}</strong><small>{entry.note}</small></span><span className="ds-amount">{entry.amount}<small>{entry.amountNote}</small></span><span className="ds-owner">{entry.owner}</span><span className={`ds-state${entry.tone?` is-${entry.tone}`:''}`}>{entry.status}</span></button>)}{!todos.length&&<p>{real?.error?`文件口径读取失败（${real.error}）；本页不展示任何本地待办。`:'现有数据没有可修订的文件记录。'}</p>}</div></section>
 <div className="docrev-grid"><section className="docrev-card"><h2>当前文件</h2><dl><div><dt>文件编号</dt><dd>{row.no}</dd></div><div><dt>文件名称</dt><dd>{row.name}</dd></div><div><dt>当前版本</dt><dd>{row.amountNote} · 对照</dd></div><div><dt>适用岗位</dt><dd>{row.scope}</dd></div><div><dt>文件状态</dt><dd>{row.status}</dd></div></dl></section><section className="docrev-card"><h2>填写修订草稿</h2><label>修订标题<input value={title} onChange={e=>field('title')(e.target.value)} placeholder="填写修订标题"/></label><label>修订说明<textarea rows="4" value={description} onChange={e=>field('description')(e.target.value)} placeholder="说明拟调整内容"/></label><label>拟适用岗位<input value={scope} onChange={e=>field('scope')(e.target.value)} placeholder="填写拟适用岗位"/></label><label>拟审阅人<input value={reviewer} onChange={e=>field('reviewer')(e.target.value)} placeholder="填写拟审阅人"/></label><button type="button" onClick={()=>setPreview(true)}>预览修订</button>{preview&&!valid&&<p className="docrev-error" role="status">请填写修订标题、说明和拟审阅人。</p>}</section></div>{preview&&valid&&<section className="docrev-card docrev-preview" aria-live="polite"><div className="docrev-title"><h2>修订对照</h2><span>草稿未提交</span></div><div className="docrev-comparison"><div><strong>当前文件</strong><p>{row.name} · {row.amountNote}</p><p>当前版内容以文件工作区为准。</p></div><div><strong>拟修订草稿</strong><p>标题：{title}</p><p className="docrev-description">说明：{description}</p><p>拟适用岗位：{scope.trim()||'待核对'}</p><p>拟审阅人：{reviewer}</p></div></div><div className="docrev-followup"><strong>审阅准备</strong><p>核对拟修订内容与适用岗位后，交拟审阅人查看；当前版本仍需保留。</p><a href="#document-review">查看文件审阅工作区 →</a><small>进入后请重新选择文件，页面资料不会自动带入。</small></div><small>仅页面预览，尚未生成正式版本或送审。</small></section>}
 <section className="ds-card docrev-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices"><li className="ds-notice is-danger"><strong>草稿 ≠ 新版本</strong><p>修订草稿只是拟改内容；当前生效版本仍以文件工作区原件为准。</p></li><li className="ds-notice is-warn"><strong>旧版本不被覆盖</strong><p>提交修订也不删除旧版本；旧版本作为历史留档继续可查。</p></li><li className="ds-notice is-info"><strong>清洁 ≠ 发布</strong><p>内容清洁检查通过后仍需独立审阅，才可能走发布流程。</p></li><li className="ds-notice is-warn"><strong>岗位变更单独审阅</strong><p>拟适用岗位改动需单独确认，不随草稿提交自动生效。</p></li></ul></section></main>;
}
