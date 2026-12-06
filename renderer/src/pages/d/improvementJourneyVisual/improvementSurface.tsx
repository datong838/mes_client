// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import './improvementSurface.css';

const toneClass=tone=>tone?` is-${tone}`:'';

/* P22 经营风险 / 改进 / 敞口共享表层：结构与 P20 pw-、P21 ds- 保持一致。 */
export function ManagementSurface({eyebrow,title,lead,meta,summary,actions,back,children,className=''}){
  return <main className={`ms-page ${className}`.trim()}>
    <header className="ms-head"><div className="ms-head-main">{eyebrow&&<p className="ms-eyebrow">{eyebrow}</p>}<h1>{title}</h1>{lead&&<p className="ms-lead">{lead}</p>}{meta&&<ul className="ms-meta">{meta.map(item=><li key={item}>{item}</li>)}</ul>}</div><div className="ms-head-side">{actions}{back&&<a className="ms-back" href={back.href||'#improvement-journey'}>{back.label||'返回经营改进跟进'}</a>}</div></header>
    {summary&&<section className="ms-summary">{summary.map(item=><div key={item.label} className={item.tone?`is-${item.tone}`:undefined}><span>{item.label}</span><strong>{item.value}</strong>{item.note&&<small>{item.note}</small>}</div>)}</section>}
    {children}
  </main>;
}

export function ManagementSplit({main,side}){
  return <div className="ms-split"><div className="ms-main">{main}</div><div className="ms-side">{side}</div></div>;
}

export function ManagementQueue({title,note,rows,value,onChange,empty='当前没有待办事项'}){
  return <section className="ms-card ms-queue"><header className="ms-card-head"><div><h2>{title}</h2>{note&&<p>{note}</p>}</div><span className="ms-count">{rows.length} 条</span></header>{rows.length?<div className="ms-table"><div className="ms-tr ms-th"><span>对象编号</span><span>名称与说明</span><span>数量 / 读数 / 金额</span><span>责任岗</span><span>状态</span></div>{rows.map(row=><button type="button" key={row.id} className={`ms-tr${value===row.id?' is-active':''}`} aria-pressed={value===row.id} onClick={()=>onChange?.(row.id)}><span className="ms-no">{row.no}</span><span className="ms-name"><strong>{row.name}</strong><small>{row.note}</small></span><span className="ms-amount">{row.amount}<small>{row.amountNote}</small></span><span className="ms-owner">{row.owner}</span><span className={`ms-state${toneClass(row.tone)}`}>{row.status}</span></button>)}</div>:<p className="ms-empty">{empty}</p>}</section>;
}

export function ManagementPanel({title,note,children,actions}){
  return <section className="ms-card"><header className="ms-card-head"><div><h2>{title}</h2>{note&&<p>{note}</p>}</div>{actions}</header>{children}</section>;
}

export function ManagementFields({fields}){
  return <div className="ms-fields">{fields.map(field=><label key={field.label} className={`ms-field${field.wide?' is-wide':''}`}><span>{field.label}{field.hint&&<em>{field.hint}</em>}</span>{field.type==='textarea'?<textarea value={field.value} onChange={event=>field.onChange(event.target.value)} placeholder={field.placeholder} rows={field.rows||3}/>:field.type==='select'?<select value={field.value} onChange={event=>field.onChange(event.target.value)}>{field.options.map(option=><option key={option}>{option}</option>)}</select>:<input value={field.value} onChange={event=>field.onChange(event.target.value)} placeholder={field.placeholder}/>} {field.note&&<small>{field.note}</small>}</label>)}</div>;
}

export function ManagementPreview({title,rows,note,empty='填写后预览本次结果',tone}){
  return <section className={`ms-card ms-preview${tone?` is-${tone}`:''}`}><header className="ms-card-head"><div><h2>{title}</h2></div></header>{rows&&rows.length?<dl className="ms-preview-rows">{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>:<p className="ms-empty">{empty}</p>}{note&&<p className="ms-preview-note">{note}</p>}</section>;
}

export function ManagementNotices({title='例外与结果',note='以下情形各自独立判定，不能用前一步的结果替代。',items}){
  return <section className="ms-card ms-notices-card"><header className="ms-card-head"><div><h2>{title}</h2><p>{note}</p></div></header><ul className="ms-notices">{items.map(item=><li key={item.title} className={`ms-notice${toneClass(item.tone)}`}><strong>{item.title}</strong><p>{item.text}</p></li>)}</ul></section>;
}

export function ManagementFacts({items}){
  return <dl className="ms-facts">{items.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

export function ManagementActions({children}){
  return <div className="ms-actions">{children}</div>;
}

export function ManagementButton({children,onClick,disabled,ghost,type='button'}){
  return <button type={type} className={`ms-btn${ghost?' is-ghost':''}`} onClick={onClick} disabled={disabled}>{children}</button>;
}
