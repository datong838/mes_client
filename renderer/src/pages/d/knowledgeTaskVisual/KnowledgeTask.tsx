// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import '../documentJourneyVisual/documentSurface.css';
import './knowledgeTask.css';

// 2026-12-14（P16 §30）：原来这里是三条写死待办——编号「（知识任务未取得）」、
// 责任岗「知识维护员 周工」、状态「待更新/现行/来源变化」全是编的。
// 真库 kb_article 0 行、kb_article_revision 0 行（page/knowledge-reality 实测 available=false），
// 没有任何知识文章，因此待办改为读真端点；无记录就走空态，不预置示例编号与人名。
const KNOWLEDGE_API = '/api/tnet/page/knowledge-reality';
const EMPTY_ROW = {id:'',no:'未取得',name:'现有数据没有知识文章',note:'',amount:'未取得',amountNote:'版本未取得',owner:'知识维护员岗（不写具体人）',status:'无记录',tone:'warn'};
const toTodo = (a) => ({
  id: a.code || '',
  no: a.code || '未取得',
  name: a.title || '标题未填',
  note: a.revisionCount > 0 ? `已有 ${a.revisionCount} 个修订` : '无修订记录',
  amount: '未取得',
  amountNote: a.version ? `第 ${a.version} 版` : '版本未取得',
  owner: '知识维护员岗（不写具体人）',
  status: a.status === 'published' ? '已发布' : a.status === 'draft' ? '草稿' : (a.status || '未取得'),
  tone: a.status === 'published' ? 'done' : 'warn',
});

const articles=[
 {id:'receive',label:'来料收货',title:'来料收货时核对什么',role:'仓管员',version:'第 3 版 · 对照',summary:'核对到货单、供应商、物料和数量，再按现场流程办理暂收。',points:['核对单据与实物标识','记录本次到货数量','质量检查与后续入库分别办理'],source:'来料收货作业说明 · 对照'},
 {id:'inspect',label:'质量检查',title:'来料检查前准备',role:'质量人员',version:'第 2 版 · 对照',summary:'确认待检查批次及适用检查资料，按实际流程记录结果。',points:['核对待检批次','查看适用检查资料','检查结果由质量岗位确认'],source:'来料质量检查指引 · 对照'},
];
export default function KnowledgeTask(){
 const [selected,setSelected]=useState('receive'),[preview,setPreview]=useState(false),[active,setActive]=useState('');
 const [readingTodos,setTodos]=useState([]);
 const [real,setReal]=useState(null);
 React.useEffect(()=>{let alive=true;fetch(KNOWLEDGE_API,{headers:{Accept:'application/json'}})
  .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
  .then(d=>{if(!alive)return;setReal(d);const list=(Array.isArray(d?.articles)?d.articles:[]).map(toTodo);setTodos(list);if(list[0])setActive(list[0].id);})
  .catch(e=>{if(alive)setReal({error:String((e&&e.message)||e)});});
  return()=>{alive=false;};},[]);
 const item=articles.find(article=>article.id===selected);
 const row=readingTodos.find(entry=>entry.id===active)||readingTodos[0]||EMPTY_ROW;
 const staleCount=readingTodos.filter(entry=>entry.status==='待更新').length;
 const changedCount=readingTodos.filter(entry=>entry.status==='来源变化').length;
 return <main className="ktd-page"><header className="ktd-header"><div><p>岗位知识 / 来料工作</p><h1>来料任务知识参考</h1><span>按岗位查看对照指引与来源。</span></div><a href="#document-journey">返回文件与知识跟进</a></header>
 <section className="ktd-summary ktd-summary-wide"><div><span>当前文章</span><strong>{row.no}</strong><small>{row.name}</small></div><div><span>文章状态</span><strong>{row.status}</strong><small>{row.amount} · {row.amountNote}</small></div><div><span>责任岗</span><strong>{row.owner}</strong><small>知识维护员岗，不写具体人</small></div><div><span>待办</span><strong>{readingTodos.length} 项</strong><small>{readingTodos.length?`待更新 ${staleCount} 篇 / 来源变化 ${changedCount} 篇`:'无知识库文章，暂无待办'}</small></div></section>
 <div className="ktd-todo"><div className="ktd-todo-head"><h2>我的知识待办</h2><span>{readingTodos.length} 项</span></div><div className="ktd-todo-list">{readingTodos.map(entry=><button type="button" key={entry.id} aria-pressed={active===entry.id} onClick={()=>setActive(entry.id)}><span className="ds-no">{entry.no}</span><span className="ds-name"><strong>{entry.name}</strong><small>{entry.note}</small></span><span className="ds-amount">{entry.amount}<small>{entry.amountNote}</small></span><span className="ds-owner">{entry.owner}</span><span className={`ds-state${entry.tone?` is-${entry.tone}`:''}`}>{entry.status}</span></button>)}{!readingTodos.length&&<p className="ds-name" role="status" style={{padding:'12px 10px',margin:0}}>{real?.error?`知识库口径读取失败（${real.error}）；本页不列出任何待办。`:'现有数据没有知识库文章（kb_article 0 行），所以没有可列的编号、版本与责任岗；本表不预置示例待办。'}</p>}</div></div>
 <div className="ktd-notice">本次查阅只预览指引与来源；不生成正式查阅记录，不发布文章，也不改变实际收货或检查结果。</div><div className="ktd-layout"><section className="ktd-card"><h2>选择工作场景</h2><p>查看岗位适用的对照内容。</p><div className="ktd-list">{articles.map(article=><button type="button" key={article.id} aria-pressed={selected===article.id} onClick={()=>{setSelected(article.id);setPreview(false);}}><strong>{article.label}</strong><span>{article.role}</span></button>)}</div></section>
 <article className="ktd-card ktd-detail" aria-live="polite"><div className="ktd-title"><div><p>{item.role} / {item.version}</p><h2>{item.title}</h2></div><span>参考</span></div><p>{item.summary}</p><h3>工作提示</h3><ul>{item.points.map(point=><li key={point}>{point}</li>)}</ul><div className="ktd-next"><strong>参考来源</strong><p>{item.source}</p><a href={selected==='receive'?'#warehouse-receiving-demo':'#quality-task-route'}>查看对应工作页面 →</a></div><button className="ktd-record-button" type="button" onClick={()=>setPreview(value=>!value)}>{preview?'收起查阅预览':'查看本次查阅预览'}</button>{preview&&<div className="ktd-record" role="status"><strong>本次查阅 · 业务对照</strong><p>文章：{item.title} · {item.version}</p><p>适用岗位：{item.role}</p><p>工作内容：{item.summary}</p><p>参考来源：{item.source}</p><small>仅预览，不生成正式查阅记录。</small></div>}<small>进入工作页面后请重新选择单据或任务。</small></article></div>
 <section className="ds-card ktd-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices"><li className="ds-notice is-danger"><strong>文章 ≠ 真实事实</strong><p>知识里的核对步骤是岗位指引文本，不代表实际收货数量或检查结果；实际值以单据与现场记录为准。</p></li><li className="ds-notice is-warn"><strong>查阅预览 ≠ 已查阅</strong><p>展开预览不生成正式查阅记录，岗位本人的阅读确认仍需按流程办理。</p></li><li className="ds-notice is-warn"><strong>来源变化保留旧版</strong><p>来源文件已变更，旧版保留待复核，不直接覆盖为新版。</p></li><li className="ds-notice is-info"><strong>文章不产生业务结果</strong><p>阅读岗位知识不生成收货单、检验单或质量结论。</p></li></ul></section></main>;
}
