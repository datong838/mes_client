// @ts-nocheck — 视觉稿移植（八十五节）
import React,{useState} from 'react';
import OriginalFacts from '../../../components/visualShared/OriginalFacts';

// 展开后先给中文摘要（children），技术原文再折一层：
// 客户不需要读英文键值，开发与审计仍能下钻到完整原值。
// 父级保留原有读取边界与原值，这里只改呈现。
export default function OnDemandOriginal({label,value,children,downloadName}){
 const[open,setOpen]=useState(false);
 const keys=value&&typeof value==='object'?Object.keys(value).length:0;
 const download=()=>{
   const text=typeof value==='string'?value:JSON.stringify(value,null,2);
   const blob=new Blob([text],{type:'application/json;charset=utf-8'});
   const url=URL.createObjectURL(blob);
   const anchor=document.createElement('a');
   anchor.href=url;
   anchor.download=(downloadName||label||'原记录').replace(/[\\/:*?"<>|]/g,'-')+'.json';
   anchor.click();
   URL.revokeObjectURL(url);
 };
 return <details className="sources-original" open={open} onToggle={e=>setOpen(e.currentTarget.open)}>
   <summary>{label}</summary>
   {open&&<>
     {children}
     {value!=null&&<div className="sources-download-row"><button type="button" className="button sources-download" onClick={download}>下载原件附件</button><small>JSON 文件，保留原字段与原编号，供归档和审计核对。</small></div>}
     {!children&&<p className="sources-raw-note">这是一份原记录，含 {keys} 项技术字段；业务上的时间、动作和结果，以页面上的中文说明和原编号为准。</p>}
     <details className="sources-raw"><summary>技术原文（开发与审计核对用）</summary><OriginalFacts value={value}/><pre tabIndex={0}>{JSON.stringify(value,null,2)}</pre></details>
   </>}
 </details>;
}
