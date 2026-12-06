// @ts-nocheck — 视觉稿移植（九十三节）
import {inspectQuoteDraft,readQuoteFixed} from './quoteDraftSessionModel';
import {canonicalQuote,hashQuote} from './quoteDraftHash';
import {quoteSchemaErrors} from './quoteDraftSchema';
import catalog from './quotePublishContractCatalog.json' with {type:'json'};
const owners=new WeakMap(),clone=x=>structuredClone(x),same=(a,b)=>{try{return canonicalQuote(a)===canonicalQuote(b);}catch{return false;}},freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const conditionKeys=['materialGrade','color','surfaceThickness','lengthMm','packaging','unitWeight','scrapFraction'];
const gates=freeze([
 {key:'physical_draft',label:'同稿头、固定修订、全部行与引用',reason:'只有本地native形状原件，真实domain_draft/revision/line/reference/dependency及登记未捕获。'},
 {key:'formal_codec',label:'完整获准草稿摘要与正式codec',reason:'本地完整正文SHA不等真实签发codec；sourceSnapshotDigest核完整获准草稿，不能拿展示摘要或编辑者自报替代。'},
 {key:'domain_validation',label:'本报价领域完整报告',reason:'本次只核编辑待补与严格展示结构，没有同一稿/来源/政策/算法的完整领域报告。'},
 {key:'dependency_snapshot',label:'同稿冻结依赖与准确原件',reason:'当前列表与UUID形状不证明冻结完整依赖，不借采购collector或其它family。'},
 {key:'quote_approval_request',label:'quote → quote.publish送审及真实审核流程',reason:'缺本稿实际送审原件、报告与独立审核步骤全集；本地核清单不创建审批请求。'},
 {key:'independent_approval',label:'同稿独立批准与范围',reason:'须真实固定quote稿、报告依赖与quote.publish目标，编制者/操作者不能代独立批准。'},
 {key:'current_source_guard',label:'当前来源、政策与岗位效力守卫',reason:'原来源trusted137=false，真实139/current137、IAM/期间、价格算法与writer准入未交。'}
]);
export function createQuoteReviewPreparation(session){const h=Object.freeze({kind:'quote_local_review_preparation'});owners.set(h,{session,generation:0,inflight:false,capture:null,captures:[],ack:null,error:''});return h;}
function observe(p){
 const v=inspectQuoteDraft(p.session);if(['owner_ended','denied'].includes(v.state))return {state:v.state,reason:v.reason};
 if(v.state==='pending_original')return {state:'pending_original',reason:'原保存投递未知，先回原编制事项按原请求号核结果，历史稿不冒今天头。'};
 if(!v.head)return {state:'no_received_draft',reason:'本事项尚无已收到原稿，先回编制事项保存。'};
 const r=v.records.findLast(r=>r.head.id===v.head.id&&r.head.version===v.head.version&&r.head.draftRevisionId===v.head.draftRevisionId),original=r&&readQuoteFixed(p.session,r.key);
 if(!original||!same(original.head,v.head))return {state:'current_original_unavailable',reason:'今天头与真实已收到固定原件不对应，不从归档补来源。'};
 let unsavedBodyChanged=true;try{unsavedBodyChanged=!same(JSON.parse(v.input.bodyText),original.head.body);}catch{}
 const frame={draftId:v.head.id,draftVersion:v.head.version,draftRevisionId:v.head.draftRevisionId,contentDigest:v.head.contentDigest,originalKey:original.key,receiptId:original.nativeResponse.receipt.receiptId,inputRevision:v.inputRevision,preparationRevision:v.preparationRevision,authorityRevision:v.authorityRevision,authority:v.authority,sourceObservation:v.sourceObservation};
 return {state:v.sourceObservation.state==='current'?'readable':'source_stale',reason:v.sourceObservation.state==='current'?'':'来源已变或待重核，历史原稿可读，不能据此核今天准备。',frame,original,unsavedBodyChanged};
}
// Pure explanatory projection only: no native request, sourceSnapshotDigest or
// root approval is constructed, even for a complete editorial candidate.
export function analyzeQuoteEditorialBody(body){
 let candidate;try{canonicalQuote(body);candidate=clone(body);}catch(e){return freeze({state:'invalid_json',issues:[e.message],candidate:null,strictShapeErrors:[],localEditorialComplete:false});}
 if(!candidate||typeof candidate!=='object'||Array.isArray(candidate)||!Array.isArray(candidate.lines))return freeze({state:'invalid_editorial_shape',issues:['报价完整正文与lines尚未取得。'],candidate:null,strictShapeErrors:[],localEditorialComplete:false});
 const issues=[];delete candidate.draftPolicyRevisionId;
 candidate.lines.forEach((line,i)=>{
  if(!line||typeof line!=='object'||Array.isArray(line)){issues.push({line:i+1,key:null,field:'line',reason:'行结构无效'});return;}
  const key=typeof line.clientLineKey==='string'?line.clientLineKey:null;
  if(line.priceInputState!=='known')issues.push({line:i+1,key,field:'priceInputState',reason:'本行价格待补；不能取0或沿旧价格'});
  delete line.priceInputState;
  for(const k of conditionKeys)if(line.conditions?.[k]?.state==='pending')issues.push({line:i+1,key,field:'conditions.'+k,reason:'技术条件待补；不能改成不限或不适用'});
  if(line.priceWindow?.state==='pending')issues.push({line:i+1,key,field:'priceWindow',reason:'价格窗口待补；未来基准已知政策时才是deferred'});
 });
 const payload=catalog.roles.nativeRequest.schema.properties.payload,shape={...payload,required:payload.required.filter(k=>!['quoteDraft','sourceSnapshotDigest'].includes(k)),properties:Object.fromEntries(Object.entries(payload.properties).filter(([k])=>!['quoteDraft','sourceSnapshotDigest'].includes(k)))};
 const strictShapeErrors=quoteSchemaErrors(shape,candidate);
 return freeze({state:issues.length||strictShapeErrors.length?'editorial_incomplete':'local_editorial_shape_valid',issues,candidate,strictShapeErrors,localEditorialComplete:issues.length===0&&strictShapeErrors.length===0,scope:'完整编辑稿去draftPolicyRevisionId和每行priceInputState后，与发布业务部分作有限结构比较；不是B、领域报告或正式可发布展示'});
}
function current(p,o){return !!p.capture&&p.capture.generation===p.generation&&o.state==='readable'&&same(p.capture.frame,o.frame);}
export async function captureQuoteReviewPreparation(handle){
 const p=owners.get(handle);if(!p)return {ok:false,state:'owner_ended'};if(p.inflight)return {ok:false,state:'inflight'};const before=observe(p);if(before.state!=='readable'){p.error=before.reason;return {ok:false,state:before.state,reason:before.reason};}
 const generation=++p.generation;p.ack=null;p.inflight=true;
 try{
  const localBodyDigest=await hashQuote(before.original.head.body);let after=observe(p);
  if(p.generation!==generation||after.state!=='readable'||!same(before.frame,after.frame)){p.error='读取全文摘要期间稿头、输入、权限或来源变了，请显式重新读取。';return {ok:false,state:'changed_during_read',reason:p.error};}
  if(localBodyDigest!==before.original.head.contentDigest){p.error='真实已收稿全文与本地原摘要不一致。';return {ok:false,state:'local_digest_mismatch',reason:p.error};}
  const analysis=analyzeQuoteEditorialBody(before.original.head.body),frameDigest=await hashQuote({frame:before.frame,original:before.original,analysis});after=observe(p);
  if(p.generation!==generation||after.state!=='readable'||!same(before.frame,after.frame)){p.error='读取固定比较帧期间发生变化，没有采用旧材料。';return {ok:false,state:'changed_during_read',reason:p.error};}
  p.capture=freeze({generation,frame:clone(before.frame),original:clone(before.original),analysis,localBodyDigest,frameDigest});p.captures.push(p.capture);p.error='';return {ok:true,state:'captured_local_quote',generation};
 }finally{p.inflight=false;}
}
export function refreshQuoteReviewPreparation(handle){const p=owners.get(handle);if(!p)return false;p.generation++;p.ack=null;p.error='';return true;}
export function acknowledgeQuoteReviewPreparation(handle,on){const p=owners.get(handle);if(!p)return false;if(on!==true){p.generation++;p.ack=null;return false;}const o=observe(p);p.ack=!p.inflight&&current(p,o)?{generation:p.generation,frame:clone(o.frame)}:null;return !!p.ack;}
export function readQuoteReviewPreparation(handle){
 const p=owners.get(handle);if(!p)return freeze({state:'owner_ended',draft:null,canSubmitForApproval:false,canPublish:false,missing:[]});const o=observe(p);
 if(!o.frame)return freeze({state:o.state,reason:o.reason,draft:null,canSubmitForApproval:false,canPublish:false,missing:[],inflight:p.inflight});
 const c=current(p,o),ack=!!p.ack&&c&&same(p.ack.frame,o.frame),h=o.original.head;
 return freeze(clone({state:o.state,reason:o.reason,draft:{id:h.id,version:h.version,draftRevisionId:h.draftRevisionId,body:h.body,actualAuthorName:o.original.sourceOriginals.actualAuthor.name,customerName:o.original.sourceOriginals.customer.name,receiptId:o.frame.receiptId,originalKey:o.frame.originalKey,localBodyDigest:h.contentDigest},sourceObservation:o.frame.sourceObservation,authority:o.frame.authority,unsavedBodyChanged:o.unsavedBodyChanged,inflight:p.inflight,capturedCurrent:c,captureHistorical:!!p.capture&&!c,acknowledged:ack,analysis:c?p.capture.analysis:null,captureHistory:p.captures.map(x=>({generation:x.generation,draftVersion:x.frame.draftVersion,current:x===p.capture&&c})),missing:gates.map(g=>({...g,status:'not_supplied'})),physicalLineCount:null,physicalLineMappings:null,formalContentDigest:null,formalSourceSnapshotDigest:null,validationReport:null,dependencySnapshot:null,approvalRequest:null,independentApproval:null,canSubmitForApproval:false,canPublish:false,nativeSubmitRequest:null,nativePublishRequest:null,nativePublishResponse:null,error:p.error,contract:{identity:catalog.identity,requiredRoot:catalog.roles.nativeRequest.schema.required,payloadRequired:catalog.roles.nativeRequest.schema.properties.payload.required,resultFields:catalog.roles.nativeBusinessResult.schema.required},next:'先回原编制事项补齐同稿待补，再取得完整物理行/正式codec/本族报告与依赖；由quote类型的独立流程审核，获准后才核严格发布展示。'}));
}
export function readQuoteReviewFixedCapture(handle,generation){const p=owners.get(handle);if(!p?.capture)return null;const o=observe(p);if(['owner_ended','denied'].includes(o.state))return null;const capture=generation===undefined?p.capture:p.captures.find(c=>c.generation===generation);if(!capture)return null;return freeze(clone({capture,current:capture===p.capture&&current(p,o),scope:'历史固定原件受今天读取权约束；不授当前准备、正式摘要或批准'}));}
