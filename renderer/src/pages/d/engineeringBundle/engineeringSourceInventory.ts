// @ts-nocheck — 视觉稿移植
import {routeSessionAvailable,routeAuthority,localRouteSources,receivedRouteHistory,pendingRouteAttempt,routeForBom,readRouteMaterial} from './routeSessionModel';
import {bomSessionAvailable,bomAuthority,bomSources,bomHistory,pendingBomAttempt,readBomMaterial} from './bomSessionModel';
import {specDraftAvailable,specDraftAuthority,specDraftSource,specDraftSources,specDraftHistory,pendingSpecDraftAttempt,createSpecEngineeringReader,readSpecEngineeringSource} from '../productSpecification/specDraftSessionModel';

const clone=x=>structuredClone(x);
const freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
const ref=x=>x?{id:x.id,version:x.version,revision:x.revision,digest:x.digest}:null;
const missing=(role,state,reason)=>({role,state,reason,records:[],sources:null,currentHead:null,pending:null});
function observe(role,s){
 if(!s)return missing(role,'missing','尚未接入本应用实际作者会话。');
 const api=role==='spec'?{available:specDraftAvailable,authority:specDraftAuthority,history:specDraftHistory,sources:specDraftSources,pending:pendingSpecDraftAttempt}:role==='route'?{available:routeSessionAvailable,authority:routeAuthority,history:receivedRouteHistory,sources:localRouteSources,pending:pendingRouteAttempt}:{available:bomSessionAvailable,authority:bomAuthority,history:bomHistory,sources:bomSources,pending:pendingBomAttempt};
 if(!api.available(s))return missing(role,'owner_ended','原私有作者已结束；归档正文不能恢复作者。');
 const authority=api.authority(s);
 if(!authority.reader)return {...missing(role,'denied','当前读取已撤销，正文、原件和定位不显示。'),authority};
 const records=api.history(s),pending=api.pending(s),sources=api.sources(s);
 let currentHead=null,currentHeadState='not_exposed',privateObservation;
 if(role==='spec'){
  privateObservation=readSpecEngineeringSource(createSpecEngineeringReader(s));
  currentHeadState=privateObservation.state;
  if(privateObservation.state==='current_received')currentHead=ref(privateObservation.head);
 }else{
  privateObservation=role==='route'?readRouteMaterial(s):readBomMaterial(s);
  currentHeadState=privateObservation.state;
  if(privateObservation.current)currentHead=ref(privateObservation.current.head);
 }

 return {role,state:pending?'pending_original':records.length?'received':'unsaved',owner:s.owner,authority,
  sourceObservation:role==='spec'?specDraftSource(s):{state:'not_privately_exposed',note:'界面来源选择不作为私有源新鲜度证明。'},
  records,sources,pending,currentHead,currentHeadState,cohort:privateObservation.cohort||null,
  latestReceived:ref(records.at(-1)?.head),
  reason:pending?'原保存待核；本盘点不执行查询、保存或重放。':'已收到原件与今天头分列；最近收到记录不自动等于私有当前头。'};
}
function recordView(record){
 const h=record?.head,b=h?.body;
 if(!b)return null;
 const steps=Array.isArray(b.steps)?b.steps:[],lines=Array.isArray(b.lines)?b.lines:[];
 return {head:ref(h),command:record.input?.identity?.command||null,
  nativeSchema:record.input?.nativeRequest?.schemaVersion||null,
  logicalSchema:record.input?.logicalBusiness509?.schemaVersion||null,
  tenantId:record.input?.pureBusiness?.tenantId||null,
  bodySchema:b.schemaVersion||null,
  localKeys:{steps:steps.map(x=>x.clientLineKey),lines:lines.map(x=>x.clientLineKey)},
  parentRefs:{specDraft:b.specDraft||null,specRevision:b.specRevision||null,routeDraft:b.routeDraft||null,spec:b.spec||null},
  persistedLineReferenceState:'not_proven',
  note:'clientLineKey及routeStepKey是正文稳定键；未证明实际sourceLineId/reference行或codec注册。'};
}
export function observeEngineeringSources({specSession,routeSession,bomSession}={}){
 const roles={spec:observe('spec',specSession),route:observe('route',routeSession),bom:observe('bom',bomSession),quality:missing('quality','external_missing','本拥有者没有质量原稿读取接口；待质量域交原件。')};
 for(const r of Object.values(roles))r.fixedRecords=r.records.map(recordView);
 const spec=roles.spec.records.at(-1),route=roles.route.records.at(-1),bom=roles.bom.records.at(-1);
 const diagnostics=[];
 const add=(code,state,detail)=>diagnostics.push({code,state,detail});
 add('four_roles',Object.values(roles).every(x=>x.records.length)?'observed':'incomplete','四角色逐一核原拥有者和可读已存记录；缺项不补假成员。');
 if(spec&&route){
  const expected=route.head.body.specDraft,head=spec.head;
  add('spec_route_parent',expected?.id===head.id&&expected.expectedVersion===head.version?'matched':'mismatch','只比较实际规格草稿id/version与路线specDraft；正式specRevision另需对应正式原件，不能借技术草稿充当。');
  add('spec_route_tenant',spec.input.pureBusiness.tenantId===route.input.pureBusiness.tenantId?'matched':'mismatch','本地租户不能因名称相同合并。');
 }else add('spec_route_parent','incomplete','缺可读已存规格或路线，不能核同父。');
 if(route&&bom){
  const p=bom.head.body.routeDraft,h=route.head;
  add('bom_route_parent',p?.id===h.id&&p.expectedVersion===h.version?'matched':'mismatch','固定BOM所引用路线，与最近收到的路线记录比较；不冒当前头验证。');
  const keys=new Set(route.head.body.steps.map(x=>x.clientLineKey));
  add('bom_route_step_keys',bom.head.body.lines.every(x=>keys.has(x.routeStepKey))?'matched':'mismatch','逐行routeStepKey必须属于该路线完整步骤。');
  const kinds=bom.head.body.lines.map(x=>x.quantityKind);
  add('bom_quantity_branches','observed',kinds.join('、'));
 }else add('bom_route_parent','incomplete','缺可读已存路线或BOM。');
 add('source_line_reference_registry','incomplete','原正文键不等持久行/ref。需准确line/ref父链、codec和注册原件；本接口不生成这些行。');
 add('formal_governance','incomplete','指定政策/程序仅为本页参数；正式治理来源、quality及完整nested闭包另核。');
 return freeze(clone({scope:'synthetic_readonly_source_inventory',roles,diagnostics,canCompose:false,effects:[]}));
}
// A captured observation is immutable historical material. Calling read again always
// consults the live private owners; a caller-provided observation is never an input.
export function createEngineeringSourceReader(sessions){
 const refs={specSession:sessions?.specSession,routeSession:sessions?.routeSession,bomSession:sessions?.bomSession};
 return Object.freeze({read:()=>observeEngineeringSources(refs)});
}

export function readEngineeringFixedSource(sessions,role,draftRevisionId){
 if(!['spec','route','bom','quality'].includes(role)||typeof draftRevisionId!=='string'||!draftRevisionId)return freeze({state:'invalid_selector',record:null});
 const observation=observeEngineeringSources(sessions),source=observation.roles[role];
 if(['missing','owner_ended','denied','external_missing'].includes(source.state))return freeze({state:source.state,record:null});
 const record=source.records.find(r=>r.head.revision===draftRevisionId);
 return freeze(clone({state:record?'fixed_received':'not_received',record:record||null,currentHead:source.currentHead,currentHeadState:source.currentHeadState||'not_exposed',pending:!!source.pending}));
}
