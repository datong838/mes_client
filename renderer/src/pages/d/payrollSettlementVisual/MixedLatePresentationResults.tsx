// @ts-nocheck — 视觉稿移植（九十节）
import React,{useState} from 'react';
import {presentationCAS,preserveLatePresentation} from './reconciliationPresentationCommit.mjs';

// Only original-key LOOKUP and original result reading are accepted here.
// The current task is never replaced by a late task and no write is offered.
export default function MixedLatePresentationResults({current,getCurrent,setNative,late,setLate,view,lookup,original,busy=false}){
 const[record,setRecord]=useState(null),[notice,setNotice]=useState('');
 function readable(dto){try{return dto&&view(dto).kind==='readable';}catch{return false;}}
 function sameContext(dto){return getCurrent?.()===current&&readable(current)&&(!current.actorId||current.actorId===dto.actorId)&&(!current.source?.tenantId||current.source.tenantId===dto.source?.tenantId);}
 function candidate(item){const now=getCurrent?.();return now?.caseId===item.caseId?now:item.dto;}
 const visible=late.filter(item=>sameContext(item.dto)&&readable(candidate(item)));
 function inspect(item,key){setNotice('');setRecord(null);try{const before=candidate(item);if(!sameContext(before)||!readable(before))throw Error('当前原结果读取条件不足，先返回获权原任务核对。');const next=lookup(before,key);if(getCurrent?.()===before)setNative(presentationCAS(before,next));setLate(list=>preserveLatePresentation(list,before,next));const body=original(next,key,false);setRecord({dto:next,body});setNotice('已按原任务原请求号读取；没有再办理，也没有替换当前新任务。');}catch(e){setNotice(e.message);}}
 if(!visible.length)return null;
 return <section className="surface" aria-label="原任务晚到状态与回执"><h2>原任务晚到状态已保留</h2><p>当前任务没有被旧回调覆盖。这里仅按原任务原请求号核实，不能据回写被拒判断业务未办理或重新提交。</p>{visible.map(item=><article key={item.caseId}><h3>另一原任务的受控回执</h3>{[...item.dto.attempts,...(item.dto.financeAttempts??[])].length?[...item.dto.attempts,...(item.dto.financeAttempts??[])].map((a,i)=><button className="button" key={a.key} disabled={busy} onClick={()=>inspect(item,a.key)}>查询原任务第{i+1}次原回执</button>):<p>该原状态尚未带可查询的尝试键；原上下文已保留，当前任务未回退。</p>}</article>)}{notice&&<p role="status">{notice}</p>}{record&&sameContext(record.dto)&&readable(record.dto)&&<pre tabIndex={0} aria-label="晚到原任务受控原结果">{JSON.stringify(record.body,null,2)}</pre>}</section>;
}
