// @ts-nocheck — 视觉稿通用件移植（八十五节）
import React from 'react';
import './workbenchActionBar.css';

// 页首“现在要做的”：主操作 + 上游来源 + 下游接手，防止各组件信息成孤岛。
export default function WorkbenchActionBar({title,description,primary,upstream,downstream,note}){
 const action=primary?(primary.href?<a className="button primary" href={primary.href}>{primary.label}</a>:<button type="button" className="button primary" onClick={primary.onClick} disabled={primary.disabled}>{primary.label}</button>):null;
 return <section className="workbench-action-bar" aria-label="本页当前办理与上下游">
  <div className="wab-main"><small>现在要做的</small><strong>{title}</strong>{description&&<p>{description}</p>}</div>
  {action&&<div className="wab-action">{action}</div>}
  {(upstream||downstream)&&<div className="wab-relay" aria-label="本页上下游">
   {upstream&&<a href={upstream.href}><small>上游</small><span>{upstream.label}</span></a>}
   <i aria-hidden="true">→</i><b>本页</b><i aria-hidden="true">→</i>
   {downstream&&<a href={downstream.href}><small>下游</small><span>{downstream.label}</span></a>}
  </div>}
  {note&&<p className="wab-note">{note}</p>}
 </section>;
}
