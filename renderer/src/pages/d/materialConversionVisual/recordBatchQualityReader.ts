// @ts-nocheck — 视觉稿移植（八十六节）
import {sha256} from '../../../components/visualShared/localDigest';
import {decimal,display} from './conversionLedgerModel';
import {RECORD_BATCH_QUALITY_ADAPTER,RECORD_BATCH_BUSINESS_FIELDS,ORIGINAL_CONSUMER_FIELDS,inspectRecordBatchQualityDraft} from './recordBatchQualityAdapter';
import {conversionBatchSourceView,batchInputsForFurnace,captureBatchSourceFrame,readCapturedBatchSourceFrame} from './conversionBatchSource';

export const BATCH_QUALITY_READER='RecordBatchQualityReader.local.1';
const owners=new WeakMap(),prepared=new WeakMap(),issuers=new WeakMap(),readFrames=new WeakMap();
const copy=x=>structuredClone(x),id=()=>crypto.randomUUID();
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const digest=x=>sha256(canonical(x));
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const closed=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...keys].sort().join(',');
function jsonValue(x,seen=new Set()){
  if(x===null||typeof x==='string'||typeof x==='boolean')return true;
  if(typeof x==='number')return Number.isFinite(x);
  if(typeof x!=='object'||seen.has(x))return false;
  if(!Array.isArray(x)&&![Object.prototype,null].includes(Object.getPrototypeOf(x)))return false;
  seen.add(x);
  const entries=Object.values(x),valid=Reflect.ownKeys(x).every(k=>typeof k==='string')&&(!Array.isArray(x)||entries.length===x.length)&&entries.every(v=>jsonValue(v,seen));
  seen.delete(x);return valid;
}
const businessEnvelope=b=>jsonValue(b)&&closed(b,RECORD_BATCH_BUSINESS_FIELDS)&&['reason','sourceNamespace','sourceEventKey','supplierBatchReference'].every(k=>typeof b[k]==='string'&&[...b[k]].length>=1&&[...b[k]].length<=(k==='reason'?2000:128));
const refOK=x=>closed(x,['id','contentSchemaRevisionId','contentDigest'])&&typeof x.id==='string'&&typeof x.contentSchemaRevisionId==='string'&&/^[a-f0-9]{64}$/.test(x.contentDigest);
const roles={physical_selection:['bindingDigest','tenantId','sourceOwnerId','readViewId','sourceClientKey','measurement','physicalPortionKey','nativeUomId','segmentStart','segmentEnd','source'],source_locator:['context','sourceClientKey','sourceKind','measurement','source','unitDefinition','qualificationBasis'],no_root:['context','predicate','collectionRevision','collectionDigest','resultIds','resultCount'],consumer_plan:['context','consumerPlan','mapping','effects']};
function profile(role){return{$schema:'https://json-schema.org/draft/2020-12/schema',$id:`urn:mrpmes:local-record-batch-quality-reader.1:${role}`,type:'object',additionalProperties:false,required:roles[role],properties:Object.fromEntries(roles[role].map(k=>[k,{}]))};}
function roleBody(role,body){if(!closed(body,roles[role]))return false;if(role==='physical_selection')return decimal(body.segmentStart)!==null&&decimal(body.segmentEnd)!==null&&decimal(body.segmentEnd)>decimal(body.segmentStart)&&typeof body.sourceClientKey==='string';if(role==='no_root')return body.resultCount==='0'&&Array.isArray(body.resultIds)&&body.resultIds.length===0&&body.predicate&&typeof body.collectionDigest==='string';if(role==='consumer_plan')return Array.isArray(body.consumerPlan)&&body.consumerPlan.every(row=>closed(row,ORIGINAL_CONSUMER_FIELDS)&&refOK(row.sourceLocatorEvidence)&&row.ordinaryNative==='0'&&row.ordinaryRootIds.length===0&&row.ordinaryCaptures.length===0&&row.ordinaryComparisons.length===0&&refOK(row.noRootEvidence))&&body.effects.inventory===false&&body.effects.qualityUse===false;return body.context&&body.unitDefinition&&typeof body.sourceClientKey==='string';}
function issue(o,role,body){if(!issuers.has(o.issuer)||!roleBody(role,body))throw Error('fixed_local_role_or_issuer_invalid');const p=o.profiles.get(role),bytes=canonical(body),ref={id:id(),contentSchemaRevisionId:p.id,contentDigest:sha256(bytes)};o.documents.set(ref.id,freeze({role,ref,bytes,body:copy(body),issuer:o.issuer}));return copy(ref);}
function document(o,ref,role){if(!refOK(ref))return null;const d=o.documents.get(ref.id),p=o.profiles.get(role);return d&&p&&d.role===role&&issuers.get(d.issuer)===o.token&&d.ref.contentSchemaRevisionId===p.id&&canonical(d.ref)===canonical(ref)&&sha256(d.bytes)===ref.contentDigest&&roleBody(role,d.body)?d:null;}
function readable(o){return Boolean(o&&issuers.get(o.issuer)===o.token&&o.condition==='ready'&&['operator','reviewer'].includes(o.role)&&conversionBatchSourceView(o.sourceOwner).state==='observed');}
function policies(){return freeze({material:{id:id(),version:'1',code:'record_batch_local_material_check',state:'active'},quality:{id:id(),version:'1',code:RECORD_BATCH_QUALITY_ADAPTER,state:'active',companyBasis:'whole_current_reserved_native.local.1'}});}
function bindingDigest(b){const c=copy(b);for(const rows of [c.qualityIntent.scopeSelections,c.qualityIntent.normalSelections])for(const row of rows)delete row.physicalSelectionEvidence;return digest(c);}
const sourceIdentity=s=>s.kind==='dispatch'?{kind:'dispatch',dispatchId:s.dispatchId,dispatchLineId:s.dispatchLineId,lotId:s.lotId,ownerPartnerId:s.ownerPartnerId}:{kind:'supplier_added',lotId:s.lotId,ownerPartnerId:s.ownerPartnerId,sourceNamespace:s.sourceNamespace,sourceEventKey:s.sourceEventKey};

export function openRecordBatchQualityReader(sourceOwner){
  const source=conversionBatchSourceView(sourceOwner);if(source.state!=='observed'||!source.unitDefinitions?.length)return null;
  const token=Object.freeze({}),issuer=Object.freeze({});
  const o={token,issuer,sourceOwner,ownerId:id(),actorId:id(),tenantId:source.tenantId,role:'operator',condition:'ready',generation:1n,policies:policies(),profiles:new Map(),documents:new Map(),parts:new Map(),bindings:new Map(),businessBindings:new Map(),ordinaryRoots:new Map(),rootCollectionRevision:1n,queryLog:[]};
  issuers.set(issuer,token);
  for(const role of Object.keys(roles)){const definition=profile(role);o.profiles.set(role,freeze({id:id(),role,definition,schemaDigest:digest(definition)}));}
  for(const m of source.measurements){const src=source.sources.find(s=>s.key===m.sourceKey),unit=source.unitDefinitions.find(u=>u.id===m.nativeUomId);if(!src||!unit)throw Error('actual_source_unit_missing');
    o.parts.set(m.ref.documentRevisionId,freeze({measurement:copy(m.ref),source:sourceIdentity(src),sourceKey:src.key,physicalPortionKey:m.key,nativeUomId:m.nativeUomId,unitVersion:unit.version,
      origin:src.kind==='dispatch'?{id:id(),tenantId:source.tenantId,lotId:src.lotId,nativeUomId:m.nativeUomId,physicalPortionKey:m.key}:null,
      release:src.kind==='dispatch'?{id:id(),state:'active',admittedAdapter:RECORD_BATCH_QUALITY_ADAPTER}:null,
      account:src.kind==='dispatch'?{id:id(),version:'9007199254740993',availableNative:m.nativeQuantity,nativeUomId:m.nativeUomId,physicalPortionKey:m.key}:null}));}
  owners.set(token,o);return token;
}
export function recordBatchQualityReaderView(token){const o=owners.get(token);if(!o)return{state:'unavailable',role:'missing',condition:'missing',ownerId:null,registry:[],policies:null};const canRead=readable(o);return{edition:BATCH_QUALITY_READER,adapter:RECORD_BATCH_QUALITY_ADAPTER,state:canRead?'readable':'unavailable',ownerId:o.ownerId,role:o.role,condition:o.condition,generation:String(o.generation),policies:canRead?copy(o.policies):null,registry:canRead?[...o.profiles.values()].map(copy):[],queryCount:o.queryLog.length,ordinaryRootCount:canRead?o.ordinaryRoots.size:null,scopePartCount:canRead?[...o.parts.values()].filter(p=>p.account).length:null,writeAdmission:false};}
export function setRecordBatchQualityCondition(token,condition){const o=owners.get(token);if(!o||!['ready','denied','ordinary_partial','offline'].includes(condition))return false;if(o.condition!==condition){o.condition=condition;o.generation++;}return true;}
export function setRecordBatchQualityRole(token,role){const o=owners.get(token);if(!o||!['operator','reviewer','warehouse'].includes(role))return false;if(o.role!==role){o.role=role;o.generation++;}return true;}
export function advanceRecordBatchQualityPolicy(token){const o=owners.get(token);if(!o)return false;o.policies=policies();o.generation++;return true;}
export function advanceRecordBatchScopeAccount(token,measurementId){const o=owners.get(token),p=o?.parts.get(measurementId);if(!p?.account)return false;o.parts.set(measurementId,freeze({...copy(p),account:{...copy(p.account),version:String(BigInt(p.account.version)+1n)}}));o.generation++;return true;}
export function revokeRecordBatchScopeRelease(token,measurementId){const o=owners.get(token),p=o?.parts.get(measurementId);if(!p?.release)return false;o.parts.set(measurementId,freeze({...copy(p),release:{...copy(p.release),state:'revoked'}}));o.generation++;return true;}
export function addRecordBatchOrdinaryRoot(token,measurementId){const o=owners.get(token),p=o?.parts.get(measurementId);if(!p)return false;const root={id:id(),tenantId:o.tenantId,source:copy(p.source),nativeUomId:p.nativeUomId,physicalPortionKey:p.physicalPortionKey,state:'active'};o.ordinaryRoots.set(root.id,freeze(root));o.rootCollectionRevision++;o.generation++;return true;}
export function revokeRecordBatchQualityIssuer(token){const o=owners.get(token);if(!o)return false;issuers.delete(o.issuer);o.generation++;return true;}

export function makeRecordBatchQualityBusiness(token,physicalBusiness){
  const o=owners.get(token);if(!readable(o)||o.role!=='operator')return{status:'unavailable',business:null,reason:'current_reader_or_role_unavailable'};
  if(!businessEnvelope(physicalBusiness))return{status:'blocked',business:null,reason:'complete_JSON_business_and_native_text_bounds_required'};
  const prior=physicalBusiness.qualityIntent;
  if(prior?.purpose==='record_actual_restricted')return{status:'restricted_basis_pending',business:null,reason:'restricted_history_must_not_be_rewritten_as_prospective'};
  if(prior?.normalSelections?.length)return{status:'ordinary_capture_required',business:null,reason:'existing_ordinary_intent_must_not_be_dropped'};
  if(prior!==null&&(!closed(prior,['purpose','policyRevisionId','scopeSelections','normalSelections','historicalFactEvidence'])||prior.purpose!=='prospective'||prior.historicalFactEvidence!==null||!Array.isArray(prior.scopeSelections)||!Array.isArray(prior.normalSelections)))return{status:'blocked',business:null,reason:'existing_quality_intent_invalid'};
  const source=conversionBatchSourceView(o.sourceOwner),b=copy(physicalBusiness);
  b.policyRevisionId=o.policies.material.id;b.qualityIntent={purpose:'prospective',policyRevisionId:o.policies.quality.id,scopeSelections:[],normalSelections:[],historicalFactEvidence:null};
  const capture=captureBatchSourceFrame(o.sourceOwner,b);if(capture.status!=='captured')return{status:'incomplete',business:null,reason:'physical_source_not_checked',errors:capture.errors||[]};
  const actual=readCapturedBatchSourceFrame(o.sourceOwner,capture.token,b);if(!actual)return{status:'unavailable',business:null,reason:'source_frame_changed'};
  for(const input of b.inputs){if(input.source.kind==='supplier_added')continue;const p=o.parts.get(input.quantity.measurement.documentRevisionId);if(!p?.account)return{status:'incomplete',business:null,reason:'actual_scope_account_missing'};b.qualityIntent.scopeSelections.push({sourceClientKey:input.clientInputKey,originId:p.origin.id,releaseId:p.release.id,sourceAccountId:p.account.id,sourceAccountVersion:p.account.version,selectedNative:input.quantity.nativeQuantity,physicalSelectionEvidence:null});}
  const binding=bindingDigest(b),jointView={readViewId:id(),sourceReadViewId:source.readViewId,sourceEpoch:source.epoch,qualityGeneration:String(o.generation)};o.bindings.set(binding,freeze(jointView));
  for(const selection of b.qualityIntent.scopeSelections){const input=b.inputs.find(i=>i.clientInputKey===selection.sourceClientKey),p=o.parts.get(input.quantity.measurement.documentRevisionId);selection.physicalSelectionEvidence=issue(o,'physical_selection',{bindingDigest:binding,tenantId:o.tenantId,sourceOwnerId:source.ownerId,readViewId:jointView.readViewId,sourceClientKey:input.clientInputKey,measurement:copy(input.quantity.measurement),physicalPortionKey:p.physicalPortionKey,nativeUomId:input.quantity.nativeUomId,segmentStart:'0',segmentEnd:input.quantity.nativeQuantity,source:copy(input.source)});}
  o.businessBindings.set(digest(b),freeze({business:copy(b),jointView:copy(jointView)}));
  return{status:'prepared_business',business:b,meaning:'显式准备新local政策/份额候选，不静默覆盖旧已批意图；尚未编译plan'};
}
export function defaultRecordBatchQualityBusiness(token,furnace='F1'){
  const o=owners.get(token);if(!readable(o))return{status:'unavailable',business:null};const v=conversionBatchSourceView(o.sourceOwner),f=v.furnaces.find(f=>f.key===furnace);if(!f)return{status:'incomplete',business:null};
  return makeRecordBatchQualityBusiness(token,{policyRevisionId:null,reason:'根新明订local prospective整份保留资格核对；原件不授企业执行。',conversionOrder:v.conversionOrder,subcontractOrder:v.subcontractOrder,sourceNamespace:f.sourceNamespace,sourceEventKey:f.sourceEventKey,supplierBatchReference:f.supplierBatchReference,occurredAt:f.occurredAt,physicalEvidence:f.physicalEvidence,inputs:batchInputsForFurnace(o.sourceOwner,furnace),qualityIntent:null});
}
function queryOrdinary(o,frame,input,part){
  if(o.condition!=='ready')return{status:'incomplete',rows:null};
  const predicate={tenantId:o.tenantId,lotId:part.source.lotId,ownerPartnerId:part.source.ownerPartnerId,queryScope:'all_local_ordinary_roots_for_lot_and_owner'};
  const rows=[...o.ordinaryRoots.values()].filter(r=>r.tenantId===predicate.tenantId&&r.source.lotId===predicate.lotId&&r.source.ownerPartnerId===predicate.ownerPartnerId);
  const collection=[...o.ordinaryRoots.values()].map(copy);o.queryLog.push(freeze({frameId:frame.frameId,readViewId:frame.readViewId,predicate,resultIds:rows.map(r=>r.id),collectionRevision:String(o.rootCollectionRevision),collectionDigest:digest(collection)}));
  return{status:'queried',rows,predicate,collectionRevision:String(o.rootCollectionRevision),collectionDigest:digest(collection)};
}
export function compileRecordBatchQualityConsumer(token,business){
  const o=owners.get(token);if(!readable(o)||o.role!=='operator')return{status:'unavailable',consumerPlan:null,writeAdmission:false,errors:['当前reader/岗位/issuer或完整来源不可核']};
  if(!businessEnvelope(business))return{status:'blocked',consumerPlan:null,writeAdmission:false,errors:['完整B须准确十一字段、有效JSON及原文长度；不以undefined签摘要']};
  const b=copy(business),quantity=inspectRecordBatchQualityDraft(b);
  if(quantity.state!=='quantity_draft_checked')return{status:quantity.state,consumerPlan:null,writeAdmission:false,errors:quantity.errors};
  if(b.policyRevisionId!==o.policies.material.id||b.qualityIntent.policyRevisionId!==o.policies.quality.id)return{status:'blocked',consumerPlan:null,writeAdmission:false,errors:['本地当前政策修订与冻结B不符']};
  if(b.qualityIntent.normalSelections.length)return{status:'ordinary_capture_required',consumerPlan:null,writeAdmission:false,errors:['正ordinary实际当前根/capture/comparison尚需准确接合，不能用scope-only版本冒齐']};
  const generation=o.generation,binding=bindingDigest(b),joint=o.bindings.get(binding),sourceNow=conversionBatchSourceView(o.sourceOwner);
  if(!joint||joint.qualityGeneration!==String(generation)||joint.sourceReadViewId!==sourceNow.readViewId||joint.sourceEpoch!==sourceNow.epoch)return{status:'stale_binding',consumerPlan:null,writeAdmission:false,errors:['完整意图/源/政策/账户读取上下文已变，须明确准备新候选，不借旧物证']};
  const captured=captureBatchSourceFrame(o.sourceOwner,b);
  if(captured.status!=='captured')return{status:'incomplete',consumerPlan:null,writeAdmission:false,errors:captured.errors||['物理源未通过']};
  const material=readCapturedBatchSourceFrame(o.sourceOwner,captured.token,b);if(!material)return{status:'unavailable',consumerPlan:null,writeAdmission:false,errors:['同帧源已变']};
  const context=freeze({...copy(material.frame),sourceReadViewId:material.frame.readViewId,readViewId:joint.readViewId,qualityOwnerId:o.ownerId,qualityGeneration:String(generation),adapterVersion:RECORD_BATCH_QUALITY_ADAPTER,materialPolicyId:o.policies.material.id,qualityPolicyId:o.policies.quality.id});
  const rows=[],errors=[],segments=new Map();
  for(const input of b.inputs){
    const p=o.parts.get(input.quantity.measurement.documentRevisionId),unit=material.units.find(u=>u.id===input.quantity.nativeUomId),m=quantity.mapping.find(m=>m.clientInputKey===input.clientInputKey);
    if(!p||!unit||unit.version!==p.unitVersion||p.nativeUomId!==input.quantity.nativeUomId||canonical(p.source)!==canonical(sourceIdentity(input.source))){errors.push(`${input.clientInputKey}：实际source/物权/单位内容版不符`);continue;}
    const selections=b.qualityIntent.scopeSelections.filter(s=>s.sourceClientKey===input.clientInputKey);
    if(input.source.kind==='dispatch')for(const selection of selections){
      const evidence=document(o,selection.physicalSelectionEvidence,'physical_selection'),e=evidence?.body;
      if(!e||e.bindingDigest!==binding||e.tenantId!==o.tenantId||e.sourceOwnerId!==material.frame.ownerId||e.readViewId!==context.readViewId||e.sourceClientKey!==input.clientInputKey||e.physicalPortionKey!==p.physicalPortionKey||e.nativeUomId!==unit.id||canonical(e.measurement)!==canonical(input.quantity.measurement)||canonical(e.source)!==canonical(input.source)){errors.push(`${input.clientInputKey}：物证跨intent/源/原份额/读视图，不凭同lot替代`);continue;}
      const n=decimal(selection.selectedNative),start=decimal(e.segmentStart),end=decimal(e.segmentEnd);
      if(start===null||end===null||end-start!==n||end>decimal(input.quantity.nativeQuantity)){errors.push(`${input.clientInputKey}：实物片段与本次选量不符`);continue;}
      const intervals=segments.get(p.physicalPortionKey)||[];if(intervals.some(x=>start<x.end&&end>x.start))errors.push('不同DocRef仍指同一实物片段重叠，不可重复覆盖');intervals.push({start,end});segments.set(p.physicalPortionKey,intervals);
      if(p.release.state!=='active'||p.release.admittedAdapter!==RECORD_BATCH_QUALITY_ADAPTER||selection.originId!==p.origin.id||selection.releaseId!==p.release.id||selection.sourceAccountId!==p.account.id||selection.sourceAccountVersion!==p.account.version||p.account.nativeUomId!==unit.id||n>decimal(p.account.availableNative))errors.push(`${input.clientInputKey}：当前资格/账户/CAS/原生额度不符`);
    }
    const roots=queryOrdinary(o,context,input,p);
    if(roots.status!=='queried'){errors.push('普通根查询未完成，不以空页补noRoot');continue;}
    if(roots.rows.length){errors.push(`${input.clientInputKey}：真实普通根存在，须准确完整capture/comparison，不能伪noRoot`);continue;}
    const noRootEvidence=issue(o,'no_root',{context,predicate:roots.predicate,collectionRevision:roots.collectionRevision,collectionDigest:roots.collectionDigest,resultIds:[],resultCount:'0'});
    const sourceLocatorEvidence=issue(o,'source_locator',{context,sourceClientKey:input.clientInputKey,sourceKind:m.sourceKind,measurement:copy(input.quantity.measurement),source:copy(input.source),unitDefinition:copy(unit),qualificationBasis:m.qualificationBasis});
    rows.push({sourceClientKey:input.clientInputKey,sourceKind:m.sourceKind,purpose:m.purpose,actualNative:m.actualNative,scopeNative:m.scopeNative,ordinaryNative:m.ordinaryNative,sourceLocatorEvidence,scopeAccountKeys:selections.map(s=>({id:s.sourceAccountId,observedVersion:s.sourceAccountVersion})),ordinaryRootIds:[],ordinaryCaptures:[],ordinaryComparisons:[],noRootEvidence});
  }
  if(errors.length||rows.length!==b.inputs.length||generation!==o.generation||!readCapturedBatchSourceFrame(o.sourceOwner,captured.token,b))return{status:'incomplete',consumerPlan:null,writeAdmission:false,errors:errors.length?errors:['源/政策/读取上下文在编译中已变']};
  const effects={inventory:false,qualityUse:false,qualificationGranted:false,formalBatch:false},planBody={context,consumerPlan:rows,mapping:quantity.mapping,effects},reference=issue(o,'consumer_plan',planBody),planToken=Object.freeze({});
  const original=freeze({context,business:b,consumerPlan:rows,mapping:quantity.mapping,reference,effects});prepared.set(planToken,{owner:token,sourceFrameToken:captured.token,generation,original});
  return Object.freeze({status:'compiled_scope_only',token:planToken,reference:copy(reference),context:copy(context),consumerPlan:copy(rows),mapping:copy(quantity.mapping),effects:copy(effects),writeAdmission:false,meaning:'仅新local scope-only/noRoot完整行已编译；七治理/最终writer与企业发行资格未授'});
}
export function validateRecordBatchQualityPreparation(token,planToken,business){const o=owners.get(token),p=prepared.get(planToken);if(!readable(o)||o.role!=='operator'||!p||p.owner!==token||p.generation!==o.generation||!businessEnvelope(business)||digest(business)!==p.original.context.businessDigest||!readCapturedBatchSourceFrame(o.sourceOwner,p.sourceFrameToken,business)||!document(o,p.original.reference,'consumer_plan'))return{status:'stale_or_unavailable',writeAdmission:false};return{status:'current_local_preparation',writeAdmission:false,businessDigest:p.original.context.businessDigest,effects:copy(p.original.effects)};}
export function readRecordBatchQualityPreparation(token,planToken){const o=owners.get(token),p=prepared.get(planToken);return readable(o)&&p?.owner===token?copy(p.original):null;}
export function readRecordBatchQualityDocument(token,reference,role){const o=owners.get(token);if(!readable(o))return null;const d=document(o,reference,role);return d?{role,reference:copy(d.ref),bytes:d.bytes,body:copy(d.body),edition:BATCH_QUALITY_READER}:null;}

// Opaque read capability for the next normal-source stage. It grants no qualifier/writer effect.
export function captureRecordBatchQualityReadFrame(token,business){
  const o=owners.get(token);if(!readable(o)||o.role!=='operator')return{status:'unavailable',token:null};
  let b;try{b=copy(business);}catch{return{status:'blocked',token:null,reason:'complete_JSON_business_required'};}
  if(!businessEnvelope(b))return{status:'blocked',token:null,reason:'complete_JSON_business_required'};
  const quantity=inspectRecordBatchQualityDraft(b);if(quantity.state!=='quantity_draft_checked')return{status:quantity.state,token:null,reason:'quantity_or_intent_not_checked'};
  const joint=o.bindings.get(bindingDigest(b)),now=conversionBatchSourceView(o.sourceOwner);
  if(b.policyRevisionId!==o.policies.material.id||b.qualityIntent.policyRevisionId!==o.policies.quality.id||!joint||joint.qualityGeneration!==String(o.generation)||joint.sourceReadViewId!==now.readViewId||joint.sourceEpoch!==now.epoch)return{status:'stale_binding',token:null};
  const original=o.businessBindings.get(digest(b));if(!original||original.jointView.readViewId!==joint.readViewId||digest(original.business)!==digest(b))return{status:'untrusted_business_evidence',token:null,reason:'full_private_prepared_business_and_original_evidence_required'};
  const source=captureBatchSourceFrame(o.sourceOwner,b),material=source.token?readCapturedBatchSourceFrame(o.sourceOwner,source.token,b):null;
  if(!material)return{status:'incomplete',token:null,reason:'actual_source_frame_unavailable'};
  const frameToken=Object.freeze({}),context=freeze({edition:BATCH_QUALITY_READER,qualityOwnerId:o.ownerId,actorId:o.actorId,tenantId:o.tenantId,readViewId:joint.readViewId,sourceReadViewId:material.frame.readViewId,sourceOwnerId:material.frame.ownerId,sourceEpoch:material.frame.sourceEpoch,qualityGeneration:String(o.generation),ordinaryCollectionRevision:String(o.rootCollectionRevision),businessDigest:digest(b),actionVariant:'AV458-f01b7b7be03732549143',operation:'prospective_reservation_check.local.1'});
  const roots=[...o.ordinaryRoots.values()].filter(r=>b.inputs.some(i=>i.source.lotId===r.source.lotId&&i.source.ownerPartnerId===r.source.ownerPartnerId));
  readFrames.set(frameToken,{owner:token,generation:o.generation,sourceFrame:source.token,business:freeze(b),context,material:freeze(material),roots:freeze(copy(roots)),mapping:freeze(copy(quantity.mapping))});
  return Object.freeze({status:'captured_read_frame',token:frameToken,context:copy(context),writeAdmission:false});
}
export function readCapturedRecordBatchQualityFrame(token,frameToken,business){
  const o=owners.get(token),f=readFrames.get(frameToken);if(!readable(o)||!f||f.owner!==token||f.generation!==o.generation||!businessEnvelope(business)||digest(business)!==f.context.businessDigest||!readCapturedBatchSourceFrame(o.sourceOwner,f.sourceFrame,business))return null;
  return copy({context:f.context,business:f.business,material:f.material,ordinaryRoots:f.roots,mapping:f.mapping});
}
