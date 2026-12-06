// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import '../documentJourneyVisual/documentSurface.css';
import './documentRevisionDraftDemo.css';

const revisionTodos=[
 {id:'doc008',no:'DOC-2026-008',name:'挤压作业指导书',note:'当前 V2 · 待拟修订内容',amount:'待修订 1 项',amountNote:'V2',owner:'文件编制 吴敏',status:'待修订',tone:'warn',scope:'挤压班组'},
 {id:'doc012',no:'DOC-2026-012',name:'来料检验记录模板',note:'当前 V1 · 字段口径待确认',amount:'待修订 2 项',amountNote:'V1',owner:'文件编制 吴敏',status:'待修订',tone:'info',scope:'检验班组'},
 {id:'doc021',no:'DOC-2026-021',name:'设备点检异常处置流程',note:'当前 V4 · 本轮已送审',amount:'已送审 1 项',amountNote:'V4',owner:'文件编制 郑昊',status:'已送审',tone:'done',scope:'设备班组'},
];
const emptyDraft=scope=>({title:'',description:'',reviewer:'',scope:scope||''});

export default function DocumentRevisionDraftDemo(){
 // 草稿按文件分开存：切到另一份文件只显示它自己的内容（没有就是空表单），切回来仍恢复原值。
 const [drafts,setDrafts]=useState({doc008:{title:'补充交班检查要求',description:'',reviewer:'',scope:'挤压班组'}});
 const [preview,setPreview]=useState(false);const [active,setActive]=useState('doc008');
 const row=revisionTodos.find(entry=>entry.id===active)||revisionTodos[0];
 const draft=drafts[active]||emptyDraft(row.scope);
 const {title,description,reviewer,scope}=draft;
 const field=key=>value=>{setDrafts(previous=>({...previous,[active]:{...(previous[active]||emptyDraft(row.scope)),[key]:value}}));setPreview(false);};
 const valid=title.trim()&&description.trim()&&reviewer.trim();
 const pick=id=>{setActive(id);setPreview(false);};
 return <main className="docrev-page"><header className="docrev-head"><div><p>文件工作台 / 修订草稿</p><h1>文件修订草稿</h1><span>填写变化与拟审阅人，预览修订资料。</span></div><a href="#document-journey">返回文件跟进</a></header><p className="docrev-notice">本次填写只形成修订草稿；不提交修订、不生成新版本、不发布文件，也不改变当前生效版本。</p>
 <section className="docrev-todo"><div className="docrev-todo-head"><h2>我的修订待办</h2><span>{revisionTodos.length} 条</span></div><div className="docrev-todo-list">{revisionTodos.map(entry=><button type="button" key={entry.id} aria-pressed={active===entry.id} onClick={()=>pick(entry.id)}><span className="ds-no">{entry.no}</span><span className="ds-name"><strong>{entry.name}</strong><small>{entry.note}</small></span><span className="ds-amount">{entry.amount}<small>{entry.amountNote}</small></span><span className="ds-owner">{entry.owner}</span><span className={`ds-state${entry.tone?` is-${entry.tone}`:''}`}>{entry.status}</span></button>)}</div></section>
 <div className="docrev-grid"><section className="docrev-card"><h2>当前文件</h2><dl><div><dt>文件编号</dt><dd>{row.no}</dd></div><div><dt>文件名称</dt><dd>{row.name}</dd></div><div><dt>当前版本</dt><dd>{row.amountNote} · 对照</dd></div><div><dt>适用岗位</dt><dd>{row.scope}</dd></div><div><dt>文件状态</dt><dd>{row.status}</dd></div></dl></section><section className="docrev-card"><h2>填写修订草稿</h2><label>修订标题<input value={title} onChange={e=>field('title')(e.target.value)} placeholder="填写修订标题"/></label><label>修订说明<textarea rows="4" value={description} onChange={e=>field('description')(e.target.value)} placeholder="说明拟调整内容"/></label><label>拟适用岗位<input value={scope} onChange={e=>field('scope')(e.target.value)} placeholder="填写拟适用岗位"/></label><label>拟审阅人<input value={reviewer} onChange={e=>field('reviewer')(e.target.value)} placeholder="填写拟审阅人"/></label><button type="button" onClick={()=>setPreview(true)}>预览修订</button>{preview&&!valid&&<p className="docrev-error" role="status">请填写修订标题、说明和拟审阅人。</p>}</section></div>{preview&&valid&&<section className="docrev-card docrev-preview" aria-live="polite"><div className="docrev-title"><h2>修订对照</h2><span>草稿未提交</span></div><div className="docrev-comparison"><div><strong>当前文件</strong><p>{row.name} · {row.amountNote}</p><p>当前版内容以文件工作区为准。</p></div><div><strong>拟修订草稿</strong><p>标题：{title}</p><p className="docrev-description">说明：{description}</p><p>拟适用岗位：{scope.trim()||'待核对'}</p><p>拟审阅人：{reviewer}</p></div></div><div className="docrev-followup"><strong>审阅准备</strong><p>核对拟修订内容与适用岗位后，交拟审阅人查看；当前版本仍需保留。</p><a href="#document-review">查看文件审阅工作区 →</a><small>进入后请重新选择文件，页面资料不会自动带入。</small></div><small>仅页面预览，尚未生成正式版本或送审。</small></section>}
 <section className="ds-card docrev-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices"><li className="ds-notice is-danger"><strong>草稿 ≠ 新版本</strong><p>修订草稿只是拟改内容；DOC-2026-008 的 V2 仍是当前生效版本。</p></li><li className="ds-notice is-warn"><strong>旧版本不被覆盖</strong><p>提交修订也不删除 V2；旧版本作为历史留档继续可查。</p></li><li className="ds-notice is-info"><strong>清洁 ≠ 发布</strong><p>内容清洁检查通过后仍需独立审阅，才可能走发布流程。</p></li><li className="ds-notice is-warn"><strong>岗位变更单独审阅</strong><p>拟适用岗位改动需单独确认，不随草稿提交自动生效。</p></li></ul></section></main>;
}
