// @ts-nocheck — 视觉稿通用件移植（九十五节）
import React,{useState} from 'react';
import './businessDirectory.css';

// 只读型业务目录：统一“标题—说明—查找—卡片入口—空态”的结构。
// 只负责浏览与跳转；办理动作仍在各自工作区，不在本组件里伪造按钮。
export default function BusinessDirectory({eyebrow,title,description,note,entries=[],searchPlaceholder='查找业务',emptyTitle='没有找到相关业务',emptyDescription='请尝试其他业务名称。',backHref='#review-portal',backLabel='返回浏览入口',onBack}){
 const[query,setQuery]=useState('');
 const text=query.trim().toLowerCase();
 const visible=entries.filter(item=>[item.name,item.description].some(value=>String(value).toLowerCase().includes(text)));
 return <main className="business-directory">
  <header className="bd-head"><div><p>{eyebrow}</p><h1>{title}</h1><span>{description}</span></div>{onBack?<button type="button" className="button" onClick={onBack}>{backLabel}</button>:<a className="button" href={backHref}>{backLabel}</a>}</header>
  {note&&<p className="bd-note">{note}</p>}
  <section className="bd-panel">
   <div className="bd-panel-head"><div><h2>选择业务</h2><p role="status">显示 {visible.length} 个入口</p></div><label>查找业务<input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder={searchPlaceholder}/></label></div>
   {visible.length?<div className="bd-grid">{visible.map(item=><article key={item.id||item.name}><div className="bd-icon" aria-hidden="true">{String(item.name).slice(0,1)}</div><div><h3>{item.name}</h3><p>{item.description}</p><a href={item.href}>{item.action} <span aria-hidden="true">→</span></a></div></article>)}</div>:<div className="bd-empty" role="status"><strong>{emptyTitle}</strong><p>{emptyDescription}</p><button type="button" className="button" onClick={()=>setQuery('')}>清除搜索</button></div>}
  </section>
 </main>;
}
