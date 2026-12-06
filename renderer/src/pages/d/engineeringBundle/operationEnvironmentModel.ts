// @ts-nocheck — 视觉稿移植
import {stable} from './draftModel';
import {operationAuthority,operationSource,operationHistory,pendingOperationAttempt,parseOperationBody,setOperationAuthority} from './operationTypeSessionModel';

export const operationEnvironments=Object.freeze({desktop:'专业桌面',web:'Web协作审阅',touch:'车间触摸',mobile:'移动任务',management:'管理看板',device:'设备与同步'});
const views=new Map(),epochs=new Map();let sequence=0;
const clone=x=>structuredClone(x);
function observation(s){
 const authority=operationAuthority(s);if(!authority.reader)return null;
 const history=operationHistory(s),source=operationSource(s),pending=!!pendingOperationAttempt(s);
 return {authority,history,source,pending,stamp:stable({authorityRevision:authority.revision,sourceRevision:source.revision,keys:history.map(r=>r.locator.key),pending,epoch:epochs.get(s.owner)||0})};
}
export function openOperationEnvironment(s,environment){
 if(!Object.hasOwn(operationEnvironments,environment)||environment==='desktop')return {error:'请在专业编制区办理，或选择已设计的查看环境。',token:null};
 const current=observation(s);if(!current)return {error:'当前不能打开这份案例资料，请先核本人身份与读取权限。',token:null};
 const token='OP-VIEW-'+s.owner+'-'+(++sequence);
 views.set(token,{owner:s.owner,environment,stamp:current.stamp,invalid:false});
 return {error:'',token};
}
function currentView(s,token){
 const current=observation(s);if(!current)return {state:'denied',message:'当前读取权限不足，本次资料不显示。'};
 const view=views.get(token);if(!view||view.owner!==s.owner)return {state:'unavailable',message:'没有本会话可读取的查看记录。'};
 if(view.invalid||view.stamp!==current.stamp){view.invalid=true;return {state:'stale',message:'已保存版本、待查结果、来源或权限已变化，请重新读取。'};}
 return {state:'current',current,view};
}
const definition=b=>({code:b.code,name:b.name,categoryCode:b.categoryCode,inventoryNormalization:'inventoryOperationType'in b?{selected:true,expectedVersion:b.inventoryOperationType.expectedVersion}:{selected:false}});
export function readOperationEnvironment(s,token){
 const checked=currentView(s,token);if(checked.state!=='current')return checked;
 const {current,view}=checked,h=current.history,last=h.at(-1),previous=h.at(-2),saved=last?definition(last.head.body):null;
 const common={environment:view.environment,sourceState:current.source.state,syntheticOnly:true,formalExecutionAuthorized:false};
 let data;
 if(view.environment==='web'){
  const parsed=parseOperationBody(s),changedFields=previous?['code','name','categoryCode','inventoryNormalization'].filter(k=>stable(definition(previous.head.body)[k])!==stable(saved[k])):[];
  data={...common,savedDefinition:saved,savedVersion:last?.head.version||null,comparisonBaseVersion:previous?.head.version||null,changedFields,hasUnsavedInput:!!last&&(!!parsed.error||stable(parsed.body)!==stable(last.head.body)),pending:current.pending,publication:'not_proven'};
 }else if(view.environment==='mobile'){
  data={...common,taskLabel:'核对当前业务数据的工程草稿',subject:saved?{code:saved.code,name:saved.name}:null,savedVersion:last?.head.version||null,pending:current.pending,remaining:['核当前原件和已保存版本','补齐独立审核及发布材料','由后岗按实际任务重新核准入'],publication:'not_proven'};
 }else if(view.environment==='touch'){
  data={...common,taskBinding:'missing',publishedEngineeringBasis:'missing',scanner:'synthetic_case_code_only',pending:current.pending};
 }else if(view.environment==='management'){
  data={...common,scopeLabel:'当前单一业务数据',draftObjectCount:last?1:current.pending?null:0,deliveredRevisionCount:String(h.length),pending:current.pending,enterpriseTotals:'not_requested',publication:'not_proven'};
 }else if(view.environment==='device'){
  data={...common,viewer:'human_review_of_adapter_boundary',binding:'not_connected',capture:'not_received',cloudReceipt:'not_observed',domainProcessing:'not_proven',deviceEffect:'not_proven',formalOfflineSubmission:'not_authorized'};
 }
 return {state:'available',data:clone(data)};
}
export function locateOperationTouchCase(s,token,code){
 const checked=currentView(s,token);if(checked.state!=='current')return checked;
 if(checked.view.environment!=='touch')return {state:'unavailable',message:'本入口只核触摸场景的案例识别。'};
 const last=checked.current.history.at(-1);
 if(!last||typeof code!=='string'||code!==last.head.body.code)return {state:'not_available',message:'没有可显示的任务工程依据；请回本人任务核准确对象与权限。'};
 return {state:'draft_only',code:last.head.body.code,version:last.head.version,message:'识别到本案例草稿，尚无任务绑定的已发布工程依据，不能用作现场作业指令。'};
}
export function closeOperationEnvironment(s,token){
 const view=views.get(token);if(view?.owner===s.owner)view.invalid=true;
 return {error:'',token:null};
}
export function clearOperationEnvironmentViews(s){
 epochs.set(s.owner,(epochs.get(s.owner)||0)+1);
 for(const view of views.values())if(view.owner===s.owner)view.invalid=true;
}
export function endOperationEnvironmentPerson(s){
 // Explicit local end-of-view scenario. This revokes the current synthetic
 // reader/author; it neither logs in nor grants permission to the next person.
 clearOperationEnvironmentViews(s);
 return setOperationAuthority(s,{reader:false,author:false});
}
