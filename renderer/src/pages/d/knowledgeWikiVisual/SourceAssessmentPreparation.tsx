// @ts-nocheck — 视觉稿移植（九十节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';

const fields=[
 ['source','来源资料及具体修订'],
 ['locator','原资料位置或段落'],
 ['mapping','本稿各段与原资料的对应关系'],
 ['applicability','适用岗位、工序和有效范围'],
 ['conflicts','替代关系与冲突核对说明'],
 ['redaction','敏感信息与脱敏说明'],
 ['training','培训或阅读确认影响']
];
const empty=()=>Object.fromEntries(fields.map(([key])=>[key,'']));

// This records preparation for a reviewer, not a verified source assessment or approval.
export default function SourceAssessmentPreparation({draft,savedBody,locked}){
 const [state,setState]=useWorkspaceState(`doc02-source-preparation:${draft.id}:${draft.version}`,()=>({fields:empty(),saved:null}));
 const complete=fields.every(([key])=>state.fields[key].trim().length>0);
 const bound=!!state.saved&&state.saved.draftId===draft.id&&state.saved.draftVersion===draft.version&&state.saved.body===JSON.stringify(draft.body);
 const dirty=bound&&JSON.stringify(state.saved.fields)!==JSON.stringify(state.fields);
 const save=()=>setState(x=>({...x,saved:{draftId:draft.id,draftVersion:draft.version,body:JSON.stringify(draft.body),fields:{...x.fields},complete:fields.every(([key])=>x.fields[key].trim().length>0)}}));
 return <section className="surface wikiui-section" aria-label="整理本稿来源核定资料"><h2>整理本稿来源核定资料</h2><p>填写已掌握的出处和对应关系，后续交来源责任岗逐项核定；填写不代表资料已获准。</p>
 {!savedBody&&<p role="status">文章有未保存修改，请先保存完整草稿，再整理对应版本的资料。</p>}
 {fields.map(([key,label])=><label key={key} style={{display:'block',marginBlock:'0.75rem'}}>{label}<textarea aria-label={label} value={state.fields[key]} disabled={locked} maxLength={2000} rows={2} style={{display:'block',width:'100%'}} onChange={e=>setState(x=>({...x,fields:{...x.fields,[key]:e.target.value}}))}/></label>)}
 <button type="button" className="button" disabled={locked||!savedBody} onClick={save}>保存本稿核定资料</button>
 <p role="status">{!savedBody?'当前文章有未保存修改，已保存资料只对应原草稿版本。':bound?(dirty?'资料有未保存修改；已保存版本仍保留。':state.saved.complete?'本版资料已整理，尚未发送给来源责任岗。':'本版资料已保存，仍有项目待补，尚未发送给来源责任岗。'):'尚未整理本版来源核定资料。'}{!complete&&' 未填写的项目保持待补。'}</p>
 <p>资料只保存在当前业务核对会话，重新加载后不保留；此操作不形成受控来源评估、独立批准或送审资格。草稿换版后需重新整理对应资料。</p></section>;
}
