// @ts-nocheck — 视觉稿移植（九十节）
import React,{useState} from 'react';
import {readPayrollReportDefinitionCandidateDeclarations as read} from './payrollReportDefinitionCandidateCase.mjs';
import {decodePayrollReportDefinitionCandidate as decode} from './payrollReportDefinitionCandidate.mjs';

function MaterialText({value,label}) {
 const [page,setPage]=useState(0),text=JSON.stringify(value,null,2),count=Math.max(1,Math.ceil(text.length/5000)),at=Math.min(page,count-1);
 return <div aria-label={label}><p>材料第 {at+1} / {count} 段，共 {text.length} 字符。</p><div className="definition-controls"><button disabled={!at} onClick={()=>setPage(at-1)}>上一段材料</button><button disabled={at+1>=count} onClick={()=>setPage(at+1)}>下一段材料</button></div><pre tabIndex={0}>{text.slice(at*5000,(at+1)*5000)}</pre></div>;
}

export default function PayrollReportDefinitionMaterialEditor({sourceFrame,busy,onReplace}) {
 const [editing,setEditing]=useState(null),[error,setError]=useState('');
 const available=sourceFrame.permissions.read&&sourceFrame.permissions.sourceRead;
 const current=editing?.head===sourceFrame&&available;
 const load=()=>{try{const value=read(sourceFrame);setEditing({head:sourceFrame,value});setError('');}catch(e){setEditing(null);setError(e.message);}};
 const change=(kind,key,value)=>setEditing(old=>({...old,value:{...old.value,[kind]:{...old.value[kind],nativeRequest:{...old.value[kind].nativeRequest,...(key==='name'?{payload:{...old.value[kind].nativeRequest.payload,name:value}}:{[key]:value})}}}}));
 const apply=()=>{try{decode('dataset.createDraft',editing.value.datasetInput.nativeRequest);decode('template.createDraft',editing.value.templateInput.nativeRequest);onReplace(editing.head,editing.value);setEditing(null);setError('');}catch(e){setError(e.message);}};
 return <section aria-label="候选声明核对与修改"><h3>先核对本次声明材料</h3><p>可修改名称、业务日期和办理原因；版本与引用保持原声明。采用修改会使已有准备失效，已保存原件保持原文。</p>
  <p>当前声明用于核对内容关系，参数与查询尚未接合完整报表合同。来源版本、政策签发与实际登记仍由对应维护岗交付。</p>
  <button disabled={busy||!available} onClick={load}>{editing?'重新读取当前声明':'读取当前声明材料'}</button>
  {!available&&<p role="status">声明全文读取未获准。请先核对当前读取职责。</p>}
  {editing&&!current&&<p role="status">材料来源或读取职责已变化。先重新读取，再核对修改。</p>}
  {error&&<p role="alert">{error}</p>}
  {current&&<div>{[['datasetInput','数据集'],['templateInput','模板']].map(([kind,title])=>{const input=editing.value[kind],b=input.nativeRequest;return <fieldset key={kind} disabled={busy}><legend>{title}声明</legend>
   <label>{title}名称<input value={b.payload.name} onChange={e=>change(kind,'name',e.target.value)}/></label>
   <label>{title}业务日期<input type="date" value={b.businessDate} onInput={e=>change(kind,'businessDate',e.currentTarget.value)} onChange={e=>change(kind,'businessDate',e.target.value)}/></label>
   <label>{title}办理原因<textarea value={b.reason} onChange={e=>change(kind,'reason',e.target.value)}/></label>
   <dl><dt>代码</dt><dd>{b.payload.code}</dd><dt>声明行版本</dt><dd>{input.identity.version}</dd></dl>
   <details><summary>{title}完整动作输入</summary><p>这是本次声明的完整输入；实际准备时生成独立保存键，不作为正式命令提交。</p><MaterialText value={b} label={title+'动作全文'}/></details>
   <details><summary>{title}引用与全文材料</summary><p>以下为完整声明行与文档，字段存在和摘要相符仍不授予登记、政策或发布资格。</p><MaterialText value={input.parents} label={title+'引用全文'}/></details>
  </fieldset>;})}
   <div className="definition-controls"><button disabled={busy||!sourceFrame.permissions.localSave} onClick={apply}>采用本地声明修改</button><button disabled={busy} onClick={()=>{setEditing(null);setError('');}}>放弃未采用修改</button></div>
   {!sourceFrame.permissions.localSave&&<p role="status">当前可核对材料，不能采用修改。保存职责须单独恢复。</p>}
  </div>}
 </section>;
}
