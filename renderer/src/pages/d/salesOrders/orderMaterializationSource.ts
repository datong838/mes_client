// @ts-nocheck — 视觉稿移植（八十五节）
import{inspectOrderDraft,readOrderFixed}from './orderDraftSessionModel';
import{canonicalOrder,hashOrder}from './orderDraftHash';
import{orderSchemaErrors}from './orderDraftSchema';
import draftCatalog from'./orderDraftContractCatalog.json'with{type:'json'};
import catalog from'./orderMaterializationCatalog.json'with{type:'json'};
const owners=new WeakMap(),clone=x=>structuredClone(x),obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),arr=x=>Array.isArray(x)?x:[],eq=(a,b)=>{try{return canonicalOrder(a)===canonicalOrder(b);}catch{return false;}},sameId=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.toLowerCase()===b.toLowerCase();
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const column=(table,name)=>catalog.tables[table].definition.columns.find(c=>c.name===name),lengthLimit=(table,name)=>Number(/^varchar\((\d+)\)$/.exec(column(table,name).type)[1]);
const requirements=freeze([
 {key:'physical_draft',label:'同一稿头、固定修订与全部物理行',reason:'已读的是本地typed原稿；真实domain_draft/current_revision及全部行原件未供，物理行数未知。'},
 {key:'all_references',label:'全部引用原行与来源模式',reason:'已列全部正文引用路径和本地观察；正式reference行、三模式、subject/FK与当前受权来源未供。'},
 {key:'formal_codec',label:'全文、行与来源的正式内容摘要',reason:'本地正文SHA不覆盖正式全部行/来源codec前像，不填物化contentDigest。'},
 {key:'validation_report',label:'本订单领域完整校验报告',reason:'需同稿/修订/命令/政策/依赖及有效时点的实际报告，不借别族或本地结构计数。'},
 {key:'dependency_snapshot',label:'同稿完整冻结依赖与水位',reason:'需实际依赖头及全部item、scope/schema/content/watermark与时效，不能以当前列表补。'},
 {key:'approval_policy',label:'本次准入政策及实际转换绑定',reason:'客户端approvalRef可省；需核实际政策、岗位和转换binding，不能据此认定必需或免除某一人工批准。'},
 {key:'current_guard',label:'当前来源、责任岗位与办理效力',reason:'未取得完整137/139来源/guard/角色绑定、期间与实际写者资格。'},
 {key:'materialization_claim',label:'永久物化claim及同事务全部结果',reason:'原稿须只物化一次，实际claim/conversion/order/line/terms/receipt尚未产生或供读。'}
]);
function localRef(path,value,kind,observed){
 const doc=obj(value),id=doc?value.id:value,version=doc?value.expectedVersion:null,meta=obj(observed)?observed:null,matched=!!meta&&sameId(id,meta.id)&&(version===null||version===meta.version);
 return {path,kind,requestForm:doc?'DocRef':'id_only',requestedId:id,requestedVersion:version,localMetadataObserved:matched,localObservation:matched?{id:meta.id,name:meta.name||null,version:typeof meta.version==='string'?meta.version:null,versionColumn:meta.versionColumn||null,contentDigest:meta.contentDigest||null,enterpriseUploadVerified:meta.enterpriseUploadVerified===true,formalRegistryVerified:meta.formalRegistryVerified===true}:null,physicalReferenceRow:null,registeredReferenceMode:null,formalSourceQualified:false};
}
// Finite explanatory audit only. Caller-provided rows/flags/UUIDs cannot make a
// private source or populate native materialization/confirmation requests.
export function analyzeOrderMaterializationInput(body,sources={}){
 try{canonicalOrder(body);canonicalOrder(sources);}catch(e){return freeze({state:'invalid_json',issues:[e.message],typedLineCount:null,references:[],physicalColumnConflicts:[],canMaterialize:false});}
 const errors=orderSchemaErrors(draftCatalog.identities.create.roles.nativeRequest.schema.properties.payload,body);
 if(errors.length)return freeze({state:'invalid_typed_body',issues:errors,typedLineCount:null,references:[],physicalColumnConflicts:[],canMaterialize:false});
 const p=obj(sources)?sources:{},refs=[],cols=[],add=(path,value,kind,meta)=>refs.push(localRef(path,value,kind,meta)),find=(xs,id)=>arr(xs).find(x=>obj(x)&&sameId(x.id,id));
 for(const[k,kind]of[['legalEntity','legal_entity'],['site','site'],['customer','business_partner']])add('/'+k,body[k],kind,p[k]);
 add('/draftPolicyRevisionId',body.draftPolicyRevisionId,'draft_policy_revision_not_resolved',p.draftPolicy);
 body.customerEvidenceRevisionIds.forEach((id,i)=>add('/customerEvidenceRevisionIds/'+i,id,'document_revision',find(p.customerEvidence,id)));
 const checkLength=(path,value,table,name)=>{const limit=lengthLimit(table,name),observed=[...value].length;cols.push({path,table,column:name,declaredType:column(table,name).type,observedCharacters:observed,maximumCharacters:limit,knownLengthConflict:observed>limit,physicalWriteVerified:false});};
 checkLength('/customerOrderNo',body.customerOrderNo,'sales_order','customer_order_no');
 const linePlans=body.lines.map((l,i)=>{
  const root='/lines/'+i;add(root+'/item',l.item,'item',find(p.items,l.item.id));if(l.specRevision)add(root+'/specRevision',l.specRevision,'product_spec_revision',p.spec);
  const uom=Object.values(obj(p.uoms)?p.uoms:{}).find(x=>obj(x)&&sameId(x.id,l.quantity.uomId));add(root+'/quantity/uomId',l.quantity.uomId,'uom',uom);
  if(l.pricingMode==='unit'){add(root+'/pricePolicyRevision',l.pricePolicyRevision,'price_rule_revision',p.pricePolicy);const priceUom=Object.values(obj(p.uoms)?p.uoms:{}).find(x=>obj(x)&&sameId(x.id,l.priceUomId));add(root+'/priceUomId',l.priceUomId,'uom',priceUom);}else add(root+'/amountPolicyRevisionId',l.amountPolicyRevisionId,'amount_policy_revision_not_resolved',p.amountPolicy);
  checkLength(root+'/clientLineKey',l.clientLineKey,'domain_draft_line','client_line_key');
  return {index:i+1,clientLineKey:l.clientLineKey,item:l.item,itemName:find(p.items,l.item.id)?.name||null,quantity:l.quantity,quantityUomName:uom?.name||null,dueOn:l.dueOn,pricingMode:l.pricingMode,priceBasis:l.priceBasis,candidatePrice:l.pricingMode==='unit'?{unitPrice:l.expectedUnitPrice,priceUomId:l.priceUomId,pricePolicyRevision:l.pricePolicyRevision}:{fixedTotalAmount:l.expectedTotalAmount,amountPolicyRevisionId:l.amountPolicyRevisionId},taxBasis:l.taxBasis,taxRate:l.taxRate,formalLineId:null,commercialTermsRevisionId:null,legacyPriceBasisMapping:'not_adopted',requiredDerivedTermsSources:['rounding_policy_revision_id','algorithm_revision_id','evidence_revision_id','approval_id','source_digest','receipt_id'],scope:'实际已收typed候选行，非物理行或条款原件'};
 });
 const docs=arr(p.customerEvidence),original=docs[0]?.content,differences=[];
 if(obj(original)){
  for(const k of ['legalEntity','site','customer','customerOrderNo','orderedOn','currencyCode'])if(!eq(body[k],original[k]))differences.push({path:'/'+k,candidate:body[k],customerOriginal:original[k],status:'candidate_difference_requires_review'});
  const prior=arr(original.originalRequestedLines);body.lines.forEach((l,i)=>{const old=prior.find(x=>obj(x)&&x.clientLineKey===l.clientLineKey);if(!old){differences.push({path:'/lines/'+i,clientLineKey:l.clientLineKey,status:'candidate_new_line_requires_source_review'});return;}for(const k of new Set([...Object.keys(l),...Object.keys(old)]))if(!eq(Object.hasOwn(l,k)?l[k]:null,Object.hasOwn(old,k)?old[k]:null))differences.push({path:'/lines/'+i+'/'+k,clientLineKey:l.clientLineKey,candidate:Object.hasOwn(l,k)?l[k]:null,customerOriginal:Object.hasOwn(old,k)?old[k]:null,status:'candidate_difference_requires_review'});});
  prior.forEach((l,i)=>{if(obj(l)&&!body.lines.some(x=>x.clientLineKey===l.clientLineKey))differences.push({path:'/customerOriginal/lines/'+i,clientLineKey:l.clientLineKey,customerOriginal:l,status:'original_line_not_in_candidate_requires_review'});});
 }
 const uniqueRefs=new Set(refs.map(r=>r.kind+'|'+r.requestedId.toLowerCase()+'|'+(r.requestedVersion||''))),conflicts=cols.filter(c=>c.knownLengthConflict);
 return freeze({state:'local_typed_source_audited',issues:[],typedLineCount:body.lines.length,references:refs,referenceOccurrenceCount:refs.length,uniqueRequestedReferenceCount:uniqueRefs.size,localMetadataMatchedCount:refs.filter(r=>r.localMetadataObserved).length,physicalColumnChecks:cols,physicalColumnConflicts:conflicts,physicalCompatibilityState:conflicts.length?'known_length_mapping_conflict':'no_known_length_conflict_not_admission',linePlans,customerOriginalDifferences:differences,customerOriginalComparisonState:obj(original)?'local_original_compared':'original_metadata_unavailable',physicalDraftRevisionId:null,physicalLineCount:null,physicalReferenceCount:null,formalContentDigest:null,formalSourceQualified:false,canMaterialize:false,scope:'全部已收typed行/引用路径与有限物理列长度比较；不执行SQL、正式codec、来源模式或物化'});
}
export function createOrderMaterializationSource(session){const h=Object.freeze({kind:'order_local_materialization_source'});owners.set(h,{session,generation:0,inflight:false,capture:null,captures:[],ack:null,error:''});return h;}
function observe(p){
 const v=inspectOrderDraft(p.session);if(['owner_ended','denied'].includes(v.state))return{state:v.state,reason:v.reason};if(v.state==='pending_original')return{state:'pending_original',reason:'原订单保存投递未知，先回原事项按原请求号核结果，旧稿不替今天头。'};if(!v.head)return{state:'no_received_draft',reason:'尚无已收到的本事项草稿，先回编制保存。'};
 const r=v.records.findLast(r=>r.head.id===v.head.id&&r.head.version===v.head.version),original=r&&readOrderFixed(p.session,r.key);if(!original||!eq(original.head,v.head))return{state:'current_original_unavailable',reason:'当前头与实际已收固定原件不对应。'};
 let unsavedBodyChanged=true;try{unsavedBodyChanged=!eq(JSON.parse(v.input.bodyText),original.head.body);}catch{}
 const frame={draftId:v.head.id,version:v.head.version,localContentDigest:v.head.localContentDigest,originalKey:original.key,receiptId:original.nativeResponse.receipt.receiptId,inputRevision:v.inputRevision,preparationRevision:v.preparationRevision,authorityRevision:v.authorityRevision,authority:v.authority,sourceObservation:v.sourceObservation};
 return{state:v.sourceObservation.state==='current'?'readable':'source_stale',reason:v.sourceObservation.state==='current'?'':'来源待重核，固定原稿可读但不作本轮资格。',frame,original,unsavedBodyChanged};
}
function current(p,o){return !!p.capture&&p.capture.generation===p.generation&&o.state==='readable'&&eq(p.capture.frame,o.frame);}
export async function captureOrderMaterializationSource(handle){
 const p=owners.get(handle);if(!p)return{ok:false,state:'owner_ended'};if(p.inflight)return{ok:false,state:'inflight'};const before=observe(p);if(before.state!=='readable'){p.error=before.reason;return{ok:false,state:before.state,reason:before.reason};}const generation=++p.generation;p.ack=null;p.inflight=true;
 const unchanged=()=>{const o=observe(p);return p.generation===generation&&o.state==='readable'&&eq(before.frame,o.frame);};
 try{
  const localBodyDigest=await hashOrder(before.original.head.body);if(!unchanged()){p.error='核正文期间稿头、候选、权限或来源变了，请重新读取。';return{ok:false,state:'changed_during_read',reason:p.error};}
  if(localBodyDigest!==before.original.head.localContentDigest){p.error='原正文与本地原摘要不一致。';return{ok:false,state:'local_digest_mismatch',reason:p.error};}
  const sources=before.original.sourceOriginals,documentChecks=await Promise.all(arr(sources.customerEvidence).map(async doc=>({id:doc.id,localDocumentContentDigest:await hashOrder(doc.content),declaredLocalDigest:doc.contentDigest,localFileComplete:doc.localFileComplete===true,enterpriseUploadVerified:doc.enterpriseUploadVerified===true})));
  if(!unchanged()){p.error='核客户原文件期间读取帧已变，没有采用旧材料。';return{ok:false,state:'changed_during_read',reason:p.error};}
  if(documentChecks.some(x=>x.localDocumentContentDigest!==x.declaredLocalDigest)){p.error='客户本地原文件正文与原摘要不一致。';return{ok:false,state:'local_document_digest_mismatch',reason:p.error};}
  const analysis=analyzeOrderMaterializationInput(before.original.head.body,sources),frameDigest=await hashOrder({frame:before.frame,original:before.original,analysis,documentChecks});if(!unchanged()){p.error='核完整行引用帧期间发生变化，需显式重读。';return{ok:false,state:'changed_during_read',reason:p.error};}
  p.capture=freeze({generation,frame:clone(before.frame),original:clone(before.original),localBodyDigest,analysis,documentChecks,frameDigest});p.captures.push(p.capture);p.error='';return{ok:true,state:'captured_local_order_source',generation};
 }finally{p.inflight=false;}
}
export function refreshOrderMaterializationSource(handle){const p=owners.get(handle);if(!p)return false;p.generation++;p.ack=null;p.error='';return true;}
export function acknowledgeOrderMaterializationSource(handle,on){const p=owners.get(handle);if(!p)return false;if(on!==true){p.generation++;p.ack=null;return false;}const o=observe(p);p.ack=!p.inflight&&current(p,o)?{frame:clone(o.frame),generation:p.generation}:null;return !!p.ack;}
export function readOrderMaterializationSource(handle){
 const p=owners.get(handle);if(!p)return freeze({state:'owner_ended',draft:null,analysis:null,capturedCurrent:false,canMaterialize:false,canConfirm:false});const o=observe(p);if(!o.frame)return freeze({state:o.state,reason:o.reason,draft:null,analysis:null,capturedCurrent:false,canMaterialize:false,canConfirm:false,inflight:p.inflight});
 const c=current(p,o),a=c?p.capture.analysis:null,h=o.original.head,root=catalog.identities.materialize.roles.nativeRequest.schema,approvalSlotRequired=root.required.includes('approvalRef');
 return freeze(clone({state:o.state,reason:o.reason,draft:{id:h.id,version:h.version,body:h.body,localContentDigest:h.localContentDigest,originalKey:o.frame.originalKey,receiptId:o.frame.receiptId,customerName:o.original.sourceOriginals.customer.name},sourceObservation:o.frame.sourceObservation,authority:o.frame.authority,unsavedBodyChanged:o.unsavedBodyChanged,inflight:p.inflight,capturedCurrent:c,captureHistorical:!!p.capture&&!c,acknowledged:!!p.ack&&c&&eq(p.ack.frame,o.frame),analysis:a,documentChecks:c?p.capture.documentChecks:null,captureHistory:p.captures.map(x=>({generation:x.generation,draftVersion:x.frame.version,current:x===p.capture&&c})),missing:requirements.map(x=>({...x,status:x.key==='approval_policy'?'policy_requirement_unknown':'not_supplied'})),approvalResponsibility:{clientApprovalRefRequired:approvalSlotRequired,actualPolicyRequirement:'unknown',physicalConversionBindingRequired:true,actualBinding:null,scope:'客户端可省不免真实转换binding；未核政策不泛称必需或不需同一人工批准'},physicalDraftRevisionId:null,physicalLineCount:null,physicalReferenceCount:null,formalContentDigest:null,validationReport:null,dependencySnapshot:null,claim:null,canMaterialize:false,canConfirm:false,nativeMaterializationRequest:null,nativeMaterializationResponse:null,formalOrderId:null,lineMappings:null,commercialTermsMappings:null,mappingHasMore:null,mappingNextCursor:null,error:p.error,contract:{materializeIdentity:catalog.identities.materialize.identity,requiredRoot:root.required,payloadRequired:root.properties.payload.required,resultFields:catalog.identities.materialize.roles.nativeBusinessResult.schema.required,confirmIdentity:catalog.identities.confirm.identity,confirmPayloadRequired:catalog.identities.confirm.roles.nativeRequest.schema.properties.payload.required},next:'先按同稿取得完整物理行/引用、正式codec、本族报告依赖及实际政策绑定，再核永久claim与全部正式行/条款结果；分批确认另走sourceContext和真实承诺批次。'}));
}
export function readOrderMaterializationFixed(handle,generation){const p=owners.get(handle);if(!p?.capture)return null;const o=observe(p);if(['owner_ended','denied'].includes(o.state))return null;const capture=generation===undefined?p.capture:p.captures.find(x=>x.generation===generation);return capture?freeze(clone({capture,current:capture===p.capture&&current(p,o),scope:'今天读取权下的固定本地原稿/全部typed引用；历史不授今天物化或确认'})):null;}
