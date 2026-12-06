// @ts-nocheck — 视觉稿通用件移植（八十三节）
import React from 'react';
import './inPageTabs.css';

// 页面内分段导航：内容多、有先后关系时，用页签切换而不是一路平铺。
// 用法：<InPageTabs items={[['order','订单与承诺'],['follow','责任跟进']]} active={tab} onChange={setTab}/>
// 各段用 hidden 切换（<section hidden={tab!=='order'}>），不卸载内容，填写与展开状态不丢。
export default function InPageTabs({items,active,onChange,label='页面内分段导航',note}){
 return <div className="ip-tabs-wrap">
  <nav className="ip-tabs" aria-label={label} role="tablist">
   {items.map(([id,text])=><button key={id} type="button" role="tab" aria-selected={active===id} aria-pressed={active===id} onClick={()=>onChange(id)}>{text}</button>)}
  </nav>
  {note&&<p className="ip-tabs-note">{note}</p>}
 </div>;
}
