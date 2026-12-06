// @ts-nocheck — 视觉稿原样移植
import {readDemandDraftSession,readDemandDraftFixed} from './demandDraftSessionModel.js';
import {canonicalDemand,hashDemand} from './demandDraftHash.js';
import catalog from './demandAuthorizationContractCatalog.json' with {type:'json'};
const preparations=new WeakMap(),copy=x=>structuredClone(x),same=(a,b)=>canonicalDemand(a)===canonicalDemand(b);
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
// This reader takes the actual opaque draft session. A copied head, archived R,
// source UUID, caller passed/complete flag or a fixed-history selection cannot
// register new sources, validation reports, approval or a formal demand.
export function createDemandAuthorizationPreparation(draftSession){const h=Object.freeze({kind:'local_demand_authorization_preparation'});preparations.set(h,{draftSession,generation:0,inflight:false,capture:null,ack:null,error:''});return h;}
function observe(p){
 let v;try{v=readDemandDraftSession(p.draftSession);}catch{return {state:'unavailable',reason:'原草稿读取失败，不从旧档补值。'};}
 if(v.state==='owner_ended'||v.state==='denied')return {state:v.state,reason:v.reason};
 if(v.state==='pending_original')return {state:'pending_original',reason:'原需求保存尚未收到；先回原事项按原请求号核结果，不用历史作当前稿。'};
 if(v.state==='source_reused')return {state:'source_reused',reason:'当前是另一事项固定原件复用；回原拥有者核今天头，不把固定历史变成新授权来源。'};
 if(!v.head)return {state:'no_received_draft',reason:'尚无已收到的草稿，先在编制事项完成原保存。'};
 const r=v.records.findLast(r=>r.head.id===v.head.id&&r.head.version===v.head.version),key=r?.input?.nativeRequest?.idempotencyKey,fixed=key&&readDemandDraftFixed(p.draftSession,key);
 if(!fixed||fixed.head.id!==v.head.id||fixed.head.version!==v.head.version||!same(fixed.head.body,v.head.body))return {state:'current_original_unavailable',reason:'当前头与已收到原记录未对齐，不以历史或最新列表补来源。'};
 let unsavedBodyChanged=true;try{unsavedBodyChanged=!same(JSON.parse(v.input.bodyText),fixed.head.body);}catch{}
 const frame={draftId:fixed.head.id,version:fixed.head.version,body:fixed.head.body,localContentDigest:fixed.head.localContentDigest,key,receiptId:fixed.nativeResponse.receipt.receiptId,source:v.sourceObservation,authority:v.authority,inputRevision:v.inputRevision,preparationRevision:v.preparationRevision};
 return {state:v.sourceObservation.sourceState==='current'?'readable':'source_stale',reason:v.sourceObservation.sourceState==='current'?'':'当前来源已变化，固定历史可读，准备须重新核来源。',v,fixed,frame,unsavedBodyChanged};
}
function current(p,o){return !!p.capture&&!!o.frame&&o.state==='readable'&&same(p.capture.frame,o.frame);}
const authorizationGates=freeze([
 {key:'domain_draft_and_revision',label:'草稿完整物理身份、修订与引用',reason:'当前作者保本地头和正文；完整domain_draft/revision/reference原行未捕获。'},
 {key:'all_draft_lines',label:'同一修订的全部草稿行',reason:'完整行源未捕获，行数未知；不把单正文当作已证明零行，也不凭空生成唯一行。'},
 {key:'formal_content_codec',label:'准确完整内容摘要及codec',reason:'已收稿只有指定本地解释摘要，正式codec与原签发前像未核。'},
 {key:'validation_report',label:'当前完整领域校验报告',reason:'没有本草稿/修订/来源/政策同帧的完整报告原件；本地结构检查或采购collector不是本需求报告。'},
 {key:'dependency_snapshot',label:'冻结依赖与引用版本',reason:'没有真实固定当时依据的资料；不以新UUID或当前列表充当冻结点。'},
 {key:'independent_approval',label:'独立批准原件与准确范围',reason:'没有当前固定稿/报告/依赖绑定的独立批准；草稿作者和办理者不自行兼批准。'},
 {key:'current_source_guard',label:'当前来源守卫与责任岗位权限',reason:'现有来源明确trusted137=false，未取得完整139/current137 guard、当前IAM/期间及writer依据。'}
]);
export async function captureDemandAuthorizationPreparation(handle){
 const p=preparations.get(handle);if(!p)return {ok:false,state:'owner_ended',reason:'准备拥有者已结束。'};if(p.inflight)return {ok:false,state:'inflight',reason:'本次读取尚未完成。'};
 const before=observe(p);if(before.state!=='readable'){p.error=before.reason;return {ok:false,state:before.state,reason:before.reason};}
 const generation=++p.generation;p.ack=null;p.inflight=true;
 try{
  const digest=await hashDemand(before.fixed.head.body),after=observe(p);
  if(generation!==p.generation||after.state!=='readable'||!same(before.frame,after.frame)){p.error='读取摘要期间草稿、准备或权限已变化；没有采纳旧帧。';return {ok:false,state:'changed_during_read',reason:p.error};}
  if(digest!==before.fixed.head.localContentDigest){p.error='本地头的正文摘要与实际已收原文不一致。';return {ok:false,state:'local_digest_mismatch',reason:p.error};}
  p.capture=freeze({generation,frame:copy(before.frame),original:copy(before.fixed),localContentDigest:digest,scope:'真实草稿原件读取；不证明正式codec、完整物理行、报告、批准或授权事务'});p.error='';return {ok:true,state:'captured_local_draft',generation};
 }finally{p.inflight=false;}
}
export function refreshDemandAuthorizationPreparation(handle){const p=preparations.get(handle);if(!p)return false;p.generation++;p.ack=null;p.error='';return true;}
export function acknowledgeDemandAuthorizationPreparation(handle,on){const p=preparations.get(handle);if(!p)return false;const o=observe(p);p.generation++;p.ack=on===true&&current(p,o)?{frame:copy(o.frame),generation:p.generation}:null;return !!p.ack;}
export function readDemandAuthorizationPreparation(handle){
 const p=preparations.get(handle);if(!p)return freeze({state:'owner_ended',draft:null,missing:[],canAuthorize:false,reason:'准备拥有者已结束，不从归档恢复。'});
 const o=observe(p);if(!o.frame)return freeze({state:o.state,draft:null,missing:[],canAuthorize:false,reason:o.reason,inflight:p.inflight});
 const c=current(p,o),ack=!!p.ack&&c&&same(p.ack.frame,o.frame),head=o.fixed.head;
 return freeze(copy({state:o.state,reason:o.reason,inflight:p.inflight,draft:{id:head.id,version:head.version,kind:head.body.kind,quantity:head.body.quantity,partner:head.body.partner||null,specRevision:head.body.specRevision||null,body:head.body,originalKey:o.frame.key,receiptId:o.frame.receiptId,localContentDigest:head.localContentDigest,sourceObservation:o.frame.source},unsavedBodyChanged:o.unsavedBodyChanged,capturedCurrent:c,captureHistorical:!!p.capture&&!c,acknowledged:ack,missing:authorizationGates.map(g=>({...g,status:'not_supplied'})),draftLineCount:null,lineMappings:null,formalContentDigest:null,formalValidationReport:null,formalApproval:null,canAuthorize:false,nativeRequest:null,nativeResponse:null,error:p.error,contract:{identity:catalog.identities.authorize.identity,nativeRequired:catalog.identities.authorize.roles.nativeRequest.schema.required,payloadRequired:catalog.identities.authorize.roles.nativeRequest.schema.properties.payload.required},handoff:{next:'取得同一固定稿的完整物理行/来源及本域报告，再由独立责任岗批准；缺任一项不办理授权',conversion:'授权后返回实际demandId，再核全部正反转换/关闭量、既有订单/行、客户规格单位、价格信用与来源转为正式授权。'}}));
}
// A fixed capture can be inspected as historical evidence under TODAY's read
// permission, but never adopted as the current draft after a head/epoch change.
export function readDemandAuthorizationFixedCapture(handle){const p=preparations.get(handle);if(!p?.capture)return null;const o=observe(p);if(['denied','owner_ended','unavailable'].includes(o.state))return null;return freeze(copy({capture:p.capture,current:current(p,o),meaning:current(p,o)?'当前本地读取截点；仍缺正式准入材料':'历史固定读取；不能代替今天稿头或批准资格'}));}
