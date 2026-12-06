// @ts-nocheck — 视觉稿移植
// 接收岗位读取侧：只做「交出读取权限 / 读取本次资料 / 记录核对」。
// 从 localEngineeringBundleLifecycle.js 拆出，避免这条链把发布、提交、评审、撤回、
// 以及校验器实现（checker 两个 JSON 合计约 1.8MB）一起打进页面。
// 状态（owners / publishedBasisReaders）与写侧共用，见 localEngineeringLifecycleState.js。
import {projectEngineeringPublishedBasis,engineeringPublishedBasisPurposes} from './engineeringPublishedBasisProjection';
import {engineeringCanonical as canonical,engineeringDigest as digest} from './localEngineeringCodec';
import {owners,observe,fail,same,freeze,uid,copy} from './localEngineeringLifecycleState';

// Explicit LOCAL recipient read purposes, issued only by the actual publisher.
// These are app-lifetime read capabilities, not enterprise IAM/read.3 grants.
const publishedBasisReaders=new WeakMap();
export function issueLocalEngineeringPublishedBasisRead(handle,purpose){
 const p=owners.get(handle);if(!p||typeof purpose!=='string'||!Object.hasOwn(engineeringPublishedBasisPurposes,purpose))return fail('published_basis_purpose_or_owner_required');
 const epoch=p.epoch,roleEpoch=p.roleEpoch,before=observe(p),record=p.publication;if(!p.reader||!p.writer||p.role!=='publisher'||!before.readable||!record||p.pending||!p.received.has(canonical([record.command,record.key])))return fail('actual_publisher_and_received_publication_required');
 let packet;try{packet=projectEngineeringPublishedBasis(record,p.bundle,before.source.record,purpose);}catch{return fail('published_basis_integrity_mismatch');}
 const after=observe(p);if(!p.writer||p.role!=='publisher'||p.roleEpoch!==roleEpoch||!after.readable||!same(before.frame,after.frame)||p.epoch!==epoch||p.publication!==record||p.pending)return fail('publication_read_denied');
 const reader=Object.freeze({kind:'local_engineering_published_basis_reader'}),at=Date.now(),grant=freeze({id:uid(),purpose,recipientRole:engineeringPublishedBasisPurposes[purpose].role,recipientActorId:uid(),issuerActorId:p.seats.publisher,tenantId:packet.scope.tenantId,conversionId:packet.scope.conversionId,scopeDigest:packet.scopeDigest,startsAt:new Date(at).toISOString(),expiresAt:new Date(at+900000).toISOString(),nativeReadGrant:false});
 const finalSource=observe(p);if(!p.reader||!p.writer||p.role!=='publisher'||p.epoch!==epoch||p.roleEpoch!==roleEpoch||!finalSource.readable||!same(before.frame,finalSource.frame)||p.publication!==record||p.pending||Date.now()>=Date.parse(grant.expiresAt))return fail('publication_read_denied');
 publishedBasisReaders.set(reader,{handle,record,issuerEpoch:epoch,grant,readAllowed:true,epoch:0,latest:null,confirmation:null});
 return {ok:true,reader,grant:copy(grant)};
}
function observePublishedBasis(reader){
 const g=publishedBasisReaders.get(reader),p=g&&owners.get(g.handle);if(!g||!p||!g.readAllowed||p.epoch!==g.issuerEpoch||Date.now()<Date.parse(g.grant.startsAt)||Date.now()>=Date.parse(g.grant.expiresAt))return fail('recipient_read_denied_or_expired');
 const before=observe(p),epoch=g.epoch;if(!before.readable||p.pending||p.publication!==g.record||!p.received.has(canonical([g.record.command,g.record.key])))return fail('publication_read_denied');
 let packet;try{packet=projectEngineeringPublishedBasis(g.record,p.bundle,before.source.record,g.grant.purpose);}catch{return fail('published_basis_integrity_mismatch');}
 const after=observe(p);if(!g.readAllowed||g.epoch!==epoch||p.epoch!==g.issuerEpoch||Date.now()>=Date.parse(g.grant.expiresAt)||p.pending||!after.readable||!same(before.frame,after.frame)||p.publication!==g.record||packet.scopeDigest!==g.grant.scopeDigest||packet.scope.conversionId!==g.grant.conversionId)return fail('publication_read_denied');
 return {ok:true,g,packet,currentSource:after.current,sourceFrameDigest:digest(after.frame),recipientEpoch:epoch};
}
// Planning inspection preserves the recipient's last explicit read observation.
export function inspectLocalEngineeringPublishedBasisForPlanning(reader){
 const observed=observePublishedBasis(reader);if(!observed.ok)return observed;
 const {g,packet,currentSource,sourceFrameDigest,recipientEpoch}=observed;
 if(g.grant.purpose!=='planning_basis')return fail('planning_purpose_required');
 const spec=owners.get(g.handle)?.bundle?.primaryDependencySnapshot?.productSpec;
 if(!spec||spec.id!==packet.content.spec?.revision?.spec_id||spec.tenant_id!==packet.scope.tenantId)return fail('planning_product_source_mismatch');
 return freeze(copy({ok:true,packet,productIdentity:{specId:spec.id,itemId:spec.item_id,customerId:spec.customer_id},grant:g.grant,currentSource,sourceFrameDigest,recipientEpoch,confirmation:g.confirmation,effectiveState:Date.now()<Date.parse(packet.scope.effectiveAt)?'not_yet_effective':'declared_time_reached'}));
}
export function readLocalEngineeringPublishedBasis(reader){
 const read=observePublishedBasis(reader);if(!read.ok)return read;
 const {g,packet}=read,observation=freeze({id:uid(),readAt:new Date().toISOString(),packetDigest:digest({scopeDigest:packet.scopeDigest,contentDigest:packet.contentDigest}),sourceFrameDigest:read.sourceFrameDigest,currentSource:read.currentSource});const p=owners.get(g.handle),after=observe(p);if(!g.readAllowed||g.epoch!==read.recipientEpoch||p.epoch!==g.issuerEpoch||!after.readable||digest(after.frame)!==read.sourceFrameDigest||p.publication!==g.record||p.pending||Date.now()>=Date.parse(g.grant.expiresAt))return fail('publication_read_denied');g.latest=observation;
 return freeze(copy({ok:true,packet,grant:g.grant,observation,confirmation:g.confirmation,effectiveState:Date.now()<Date.parse(packet.scope.effectiveAt)?'not_yet_effective':'declared_time_reached',scope:'actual LOCAL recipient read; not production/inspection creation, enterprise grant or release qualification'}));
}
export function confirmLocalEngineeringPublishedBasis(reader,observationId,reason){
 const read=observePublishedBasis(reader);if(!read.ok)return read;const {g,packet}=read;
 if(!g.latest||g.latest.id!==observationId||!read.currentSource||g.latest.sourceFrameDigest!==read.sourceFrameDigest||g.latest.packetDigest!==digest({scopeDigest:packet.scopeDigest,contentDigest:packet.contentDigest}))return fail('same_current_recipient_read_required');
 if(typeof reason!=='string'||!reason.trim()||reason.length>2000)return fail('recipient_confirmation_reason_required');
 if(g.confirmation)return {ok:true,replayed:true,confirmation:copy(g.confirmation)};
 const confirmation=freeze({id:uid(),command:'local.engineering.published-basis.confirmRead',recipientActorId:g.grant.recipientActorId,purpose:g.grant.purpose,grantId:g.grant.id,observationId,scope:packet.scope,scopeDigest:packet.scopeDigest,contentDigest:packet.contentDigest,confirmedAt:new Date().toISOString(),reason,productionDraftCreated:false,inspectionTaskCreated:false,enterpriseIssued:false,nativeReadGrant:false});
 const after=observePublishedBasis(reader);if(!after.ok||!after.currentSource||g.latest?.id!==observationId||after.sourceFrameDigest!==read.sourceFrameDigest||after.packet.contentDigest!==packet.contentDigest||after.packet.scopeDigest!==packet.scopeDigest||g.confirmation)return fail('recipient_confirmation_source_changed');
 g.confirmation=confirmation;return {ok:true,replayed:false,confirmation:copy(g.confirmation)};
}
// Design-tool-only read restriction. It cannot overcome source issuer epochs,
// expiry or the live publication owner's current reader fence.
export function setLocalEngineeringPublishedBasisReadAccess(reader,allowed){const g=publishedBasisReaders.get(reader);if(!g||typeof allowed!=='boolean')return fail('recipient_reader_required');g.readAllowed=allowed;g.epoch++;g.latest=null;return {ok:true,readAllowed:allowed};}
