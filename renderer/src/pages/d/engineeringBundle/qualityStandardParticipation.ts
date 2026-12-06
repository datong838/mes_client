// @ts-nocheck — 视觉稿移植
import {captureEngineeringPassiveState} from './localEngineeringPassiveStateFence';
import {captureQualityMethodCohortFence} from './qualityMethodMaterials';
import {captureLocalEngineeringQualitySourceFence} from './localEngineeringQuality';
import {readQualityMethodCohortCachedMaterials,readQualityMethodMaterials} from './qualityMethodMaterials';
import {inspectLocalEngineeringQuality} from './localEngineeringQuality';
import {engineeringCanonical as canonical,engineeringDigest as digest} from './localEngineeringCodec';
import {localEngineeringSchemaErrors} from './localEngineeringSchema';
import {qualityApplicabilityMaterialIssues,qualityApplicabilityForMaterialization} from './localEngineeringQualityApplicability';
import schema from './localEngineeringQualityApplicabilitySchema.json' with {type:'json'};

const owners=new WeakMap(),copy=x=>structuredClone(x),uid=()=>crypto.randomUUID(),same=(a,b)=>canonical(a)===canonical(b);
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const fail=(state,issues=[])=>({ok:false,state,issues});
function capture(p,authorizeWriter=false){
 const materials=(!authorizeWriter&&readQualityMethodCohortCachedMaterials(p.materialReader))||readQualityMethodMaterials(p.materialReader),quality=inspectLocalEngineeringQuality(p.qualityOwner);
 if(!materials||quality.state==='denied'||quality.state==='owner_ended')return null;
 const head=quality.head;
 if(!head||quality.pending||!quality.current||!materials.current||quality.state!=='current_received'||!same(head.revision.payload.specBinding.specDraft,materials.origin.specDraft)||!same(head.revision.payload.routeBinding.routeDraft,materials.origin.routeDraft)||head.draft.tenant_id!==materials.delegation.scope.tenantId)return null;
 const original=quality.received.find(r=>r.revision.id===head.revision.id&&r.requestDigest===head.requestDigest);
 if(!original||head.revision.content_digest!==digest(head.revision.payload))return null;
 return {materials,quality,head,scope:{tenantId:head.draft.tenant_id,qualityDraftId:head.draft.id,qualityDraftVersion:head.draft.version,qualityRevisionId:head.revision.id,qualityContentDigest:head.revision.content_digest,origin:materials.origin,methodId:materials.delegation.scope.methodId},frame:{qualityRevisionId:head.revision.id,qualityVersion:head.draft.version,contentDigest:head.revision.content_digest,sourceFrame:materials.frame}};
}
function policyIssues(body,s){
 const issues=localEngineeringSchemaErrors(schema,body);if(issues.length)return issues;
 issues.push(...qualityApplicabilityMaterialIssues(body,id=>s.materials.documents.find(d=>d.kind==='characteristic'&&d.revisionId===id&&d.current&&d.control.state==='active')));
 try{qualityApplicabilityForMaterialization(s.head.revision.payload,{kind:'criterion_applicability_policy',revisionId:'00000000-0000-4000-8000-000000000001',body});}catch(e){issues.push(e.message);}
 // all_applicable does not rank requirements. Explicit null is retained, never
 // inferred as 0 or replaced by an order based on origin labels.
 if(body.sourceRules.some(r=>r.priority!==null))issues.push('all_applicable_requires_explicit_no_ranking');
 return [...new Set(issues)];
}
export function createQualityStandardParticipation(materialReader,qualityOwner){
 const p={materialReader,qualityOwner,role:'author',draft:null,review:null,head:null,pending:null,records:new Map(),received:new Set(),history:[],epoch:0};
 const before=capture(p);if(!before||before.materials.delegation.enterpriseIssued!==false)return fail('current_received_quality_required');
 if(before.materials.delegation.roles.author!==before.head.draft.creator_id)return fail('actual_standard_author_required');
 p.scope=freeze(copy(before.scope));p.delegation=freeze({profile:'quality.participation.delegation.local.1',sourceDelegation:before.materials.delegation,qualityScope:copy(before.scope),createdAt:new Date().toISOString(),enterpriseIssued:false});
 const after=capture(p);if(!after||!same(before.frame,after.frame))return fail('source_changed');
 const owner=Object.freeze({kind:'quality_standard_participation'});owners.set(owner,p);return {ok:true,owner};
}
export function selectQualityStandardParticipationRole(owner,role){const p=owners.get(owner);if(!p||!['author','reviewer','issuer'].includes(role))return fail('owner_or_role_invalid');if(p.pending)return fail('pending_original');p.role=role;p.epoch++;return {ok:true,role};}
export function qualityStandardParticipationTemplate(owner){
 const p=owners.get(owner),s=p&&capture(p);if(!s||!same(s.scope,p.scope))return null;
 return {title:'本工程检验要求适用范围',algorithmCode:'all_applicable_v1',purpose:'plan_source_participation_not_lot_release',sourceRules:s.head.revision.payload.groups.flatMap(g=>(g.standards||[]).map((line,i)=>({ruleKey:g.clientGroupKey+'-RULE-'+(i+1),groupKey:g.clientGroupKey,sourceLineKey:line.clientLineKey,characteristicRevisionId:line.characteristicRevisionId,criterionMode:line.criterionMode,standardOrigin:line.standardOrigin,decision:line.criterionMode==='record_only'?'record_only':'include',mandatory:null,priority:'',reason:''})))};
}
export function saveQualityStandardParticipationDraft(owner,bodyText,reason){
 const p=owners.get(owner);if(!p||p.role!=='author')return fail('author_required');if(p.head||p.pending)return fail('issued_or_pending');
 const before=capture(p,true);if(!before||!same(before.scope,p.scope))return fail('current_received_quality_required');if(typeof reason!=='string'||!reason.trim()||[...reason].length>2000)return fail('reason_required');
 let body;try{body=JSON.parse(bodyText);}catch{return fail('invalid_json');}const issues=policyIssues(body,before);if(issues.length)return fail('participation_invalid',issues);
 const epoch=p.epoch,next=freeze({kind:'criterion_applicability_policy',revisionId:uid(),body:copy(body),contentDigest:digest(body),authorId:p.delegation.sourceDelegation.roles.author,state:'draft',scope:p.scope,createdAt:new Date().toISOString()});
 const after=capture(p,true);if(!after||!same(before.frame,after.frame)||epoch!==p.epoch)return fail('source_changed');p.draft=next;p.review=null;p.history.push({action:'draft',document:next,actorId:next.authorId,reason,receiptId:uid()});return {ok:true,state:'draft',document:copy(next)};
}
export function reviewQualityStandardParticipation(owner,decision,reason){
 const p=owners.get(owner);if(!p||p.role!=='reviewer'||!p.draft||p.head||p.pending)return fail('reviewer_required');if(!['approve','reject'].includes(decision)||typeof reason!=='string'||!reason.trim()||[...reason].length>2000)return fail('decision_and_reason_required');
 const before=capture(p,true),draft=p.draft,epoch=p.epoch;if(!before||!same(before.scope,p.scope)||policyIssues(draft.body,before).length)return fail('source_changed');const actorId=p.delegation.sourceDelegation.roles.reviewer;if(actorId===draft.authorId)return fail('independent_reviewer_required');
 const review=freeze({id:uid(),draftRevisionId:draft.revisionId,contentDigest:draft.contentDigest,actorId,decision,reason,at:new Date().toISOString()});const after=capture(p,true);if(!after||!same(before.frame,after.frame)||epoch!==p.epoch||p.draft!==draft)return fail('source_changed');p.review=review;p.history.push({action:'review',review,receiptId:uid()});return {ok:true,state:decision==='approve'?'reviewed':'rejected',review:copy(review)};
}
export function issueQualityStandardParticipation(owner,key,reason,delivery='known'){
 const p=owners.get(owner);if(!p||p.role!=='issuer'||!p.draft||!p.review)return fail('issuer_required');if(typeof key!=='string'||!key||key.length>128||!['known','unknown'].includes(delivery)||typeof reason!=='string'||!reason.trim()||reason.length>2000)return fail('invalid_input');
 const before=capture(p,true);if(!before||!same(before.scope,p.scope))return fail('source_changed');const command='local.quality.participation.issue',request={command,key,scope:p.scope,draftRevisionId:p.draft.revisionId,contentDigest:p.draft.contentDigest,reviewId:p.review.id,reason},requestDigest=digest(request),prior=p.records.get(key);
 if(prior)return prior.requestDigest===requestDigest?{ok:true,state:p.pending?'pending_original':'received',record:p.received.has(key)?copy(prior):null}:fail('key_conflict');
 if(p.pending)return fail('pending_original');if(p.head)return fail('already_issued');if(p.review.decision!=='approve'||p.review.draftRevisionId!==p.draft.revisionId||p.review.contentDigest!==p.draft.contentDigest||p.review.actorId===p.draft.authorId||policyIssues(p.draft.body,before).length)return fail('independent_approved_original_required');
 const epoch=p.epoch,document=freeze({...p.draft,state:'issued',review:p.review,control:{state:'active',version:'1'},issuance:{actorId:p.delegation.sourceDelegation.roles.issuer,receiptId:uid(),at:new Date().toISOString()},enterpriseIssued:false}),record=freeze({command,key,requestDigest,request,document,receiptId:uid()});
 const after=capture(p,true);if(!after||!same(before.frame,after.frame)||epoch!==p.epoch)return fail('source_changed');p.head=record;p.records.set(key,record);p.history.push({action:'issue',record});if(delivery==='unknown'){p.pending=freeze({command,key,requestDigest});return {ok:true,state:'unknown',pending:copy(p.pending)};}p.received.add(key);return {ok:true,state:'received',record:copy(record)};
}
export function recoverQualityStandardParticipation(owner,key,requestDigest){
 const p=owners.get(owner),before=p&&capture(p);if(!before)return null;const record=p.records.get(key);if(!record||record.requestDigest!==requestDigest||!p.pending||p.pending.key!==key||p.pending.requestDigest!==requestDigest)return null;const after=capture(p);if(!after||!same(before.frame,after.frame))return null;p.received.add(key);p.pending=null;return freeze(copy(record));
}
export function inspectQualityStandardParticipation(owner){
 const p=owners.get(owner);if(!p)return {state:'owner_ended'};const s=capture(p);if(!s)return {state:'source_unavailable'};const visible=p.head&&p.received.has(p.head.key),current=same(s.scope,p.scope);return freeze(copy({state:p.pending?'pending_original':visible?current?'current_received':'historical':p.review?.decision==='reject'?'rejected':p.review?'reviewed':p.draft?'draft':'unsaved',current,role:p.role,scope:p.scope,draft:p.draft,review:p.review,issued:visible?p.head:null,pending:p.pending,history:p.history,delegation:p.delegation}));
}
export function readQualityStandardParticipationInput(owner){
 const p=owners.get(owner),before=p&&capture(p);if(!before||!same(before.scope,p.scope)||p.pending||!p.head||!p.received.has(p.head.key))return null;const policy=p.head.document;if(policyIssues(policy.body,before).length)return null;const applicability=qualityApplicabilityForMaterialization(before.head.revision.payload,policy),out=freeze({profile:'quality.participation.input.local.1',scope:p.scope,originalQualityReceipt:before.head.response.receipt,policy,applicability,qualityBody:before.head.revision.payload,publicationCreated:false,qualityReleased:false,enterpriseIssued:false});const after=capture(p);if(!after||!same(before.frame,after.frame))return null;return out;
}

// This input is authenticated by the actual participation owner and its exact
// quality owner. A policy JSON/revision ID alone cannot qualify publication.
export function readQualityStandardPublicationInput(owner,qualityOwner,reference){
 const p=owners.get(owner);if(!p||p.qualityOwner!==qualityOwner||!reference)return null;
 const qualityRevisionId=reference.qualityRevisionId,applicabilityPolicyRevisionId=reference.applicabilityPolicyRevisionId;
 if(typeof qualityRevisionId!=='string'||typeof applicabilityPolicyRevisionId!=='string')return null;
 const head=p.head,epoch=p.epoch,input=readQualityStandardParticipationInput(owner);
 if(!input||p.pending||!head||p.head!==head||input.scope.qualityRevisionId!==qualityRevisionId||input.policy.revisionId!==applicabilityPolicyRevisionId)return null;
 const policy=input.policy,roles=p.delegation.sourceDelegation.roles;
 if(policy.state!=='issued'||policy.control?.state!=='active'||policy.contentDigest!==digest(policy.body)||policy.review?.decision!=='approve'||policy.review.contentDigest!==policy.contentDigest||policy.review.draftRevisionId!==policy.revisionId||policy.authorId!==roles.author||policy.review.actorId!==roles.reviewer||policy.issuance?.actorId!==roles.issuer||new Set([roles.author,roles.reviewer,roles.issuer]).size!==3)return null;
 const result=freeze(copy({qualityDraftId:input.scope.qualityDraftId,qualityDraftVersion:input.scope.qualityDraftVersion,qualityRevisionId,qualityContentDigest:input.scope.qualityContentDigest,qualityBody:input.qualityBody,qualityReceipt:input.originalQualityReceipt,applicabilityPolicy:policy,applicability:input.applicability,origin:input.scope.origin,sourceFrameDigest:digest({scope:input.scope,qualityReceipt:input.originalQualityReceipt,participationReceiptId:head.receiptId,policyRevisionId:policy.revisionId,policyContentDigest:policy.contentDigest}),participationOriginal:{delegation:p.delegation,record:head},sourceQualifiedFor:'current LOCAL quality draft and its actual independently issued participation only',publicationCreated:false,qualityReleased:false,enterpriseIssued:false}));
 if(p.head!==head||p.epoch!==epoch||p.pending||!p.received.has(head.key))return null;
 return result;
}

export function captureQualityStandardParticipationSourceFence(owner){const p=owners.get(owner);if(!p)return null;const gates=[captureQualityMethodCohortFence(p.materialReader),captureLocalEngineeringQualitySourceFence(p.qualityOwner),captureEngineeringPassiveState(p)];if(gates.some(f=>typeof f!=='function'))return null;return ()=>owners.get(owner)===p&&gates.every(f=>f());}
