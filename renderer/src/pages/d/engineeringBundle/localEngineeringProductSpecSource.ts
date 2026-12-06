// @ts-nocheck — 视觉稿移植
import {captureEngineeringPassiveState} from './localEngineeringPassiveStateFence';
import {captureSpecEngineeringSourceFence} from '../productSpecification/specDraftSessionModel';
import {readSpecEngineeringSource,captureSpecEngineeringAuthorSourceFence} from '../productSpecification/specDraftSessionModel';
import {engineeringCanonical as canonical,engineeringDigest as digest} from './localEngineeringCodec';
import {localEngineeringSchemaErrors} from './localEngineeringSchema';
import definition from './localEngineeringProductSpecSchema.json' with {type:'json'};
const owners=new WeakMap(),identities=new Map(),uid=()=>crypto.randomUUID(),copy=x=>structuredClone(x),same=(a,b)=>canonical(a)===canonical(b);
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
function source(p){const now=readSpecEngineeringSource(p.nativeReader),fixed=readSpecEngineeringSource(p.nativeReader,{revisionId:p.nativeRevisionId});return {now,fixed,readable:p.reader&&fixed.state==='fixed_received',current:p.reader&&now.state==='current_received'&&now.specId===p.native.specId&&now.specObservedVersion===p.native.specObservedVersion&&now.itemId===p.native.itemId&&now.customerId===p.native.customerId,frame:{now,fixed,epoch:p.epoch}};}
// This creates a NEW full-column LOCAL product_spec source. Its born CAS is 1.
// The native 9007199254740993 observation remains ancestry, never a fabricated
// full original row, nor an invented sequence of historical native updates.
export function createLocalEngineeringProductSpecSource(nativeReader,code,customerItemCode=null){
 const authorFence=captureSpecEngineeringAuthorSourceFence(nativeReader);if(!authorFence)return {ok:false,state:'current_spec_author_required'};
 const before=readSpecEngineeringSource(nativeReader);if(before.state!=='current_received')return {ok:false,state:'native_source_unavailable'};
 if(typeof code!=='string'||!code.trim()||[...code].length>64||!(customerItemCode===null||typeof customerItemCode==='string'&&[...customerItemCode].length<=200))return {ok:false,state:'invalid_source_input'};
 const at=new Date().toISOString(),row={id:uid(),tenant_id:before.tenantId,created_at:at,updated_at:at,row_version:'1',item_id:before.itemId,customer_id:before.customerId,code,customer_item_code:customerItemCode,status:'active'},issues=localEngineeringSchemaErrors(definition.schema,row);if(issues.length)return {ok:false,state:'row_schema_invalid',issues};
 const identity=canonical([row.tenant_id,row.customer_id,row.code]);if(identities.has(identity))return {ok:false,state:'local_product_spec_unique_conflict'};
 const after=readSpecEngineeringSource(nativeReader);if(!same(before,after)||!authorFence())return {ok:false,state:'native_source_changed'};
 const handle=Object.freeze({kind:'local_engineering_product_spec_source'}),origin={nativeOwner:before.owner,nativeSpecId:before.specId,nativeSpecObservedVersion:before.specObservedVersion,nativeDraftId:before.head.id,nativeDraftVersion:before.head.version,nativeDraftRevisionId:before.head.revision};
 const event=freeze({id:uid(),command:'local.engineering.productSpecSource.create',request:{code,customerItemCode},result:copy(row),origin,actorId:before.actorId,receiptId:uid(),createdAt:at});
 identities.set(identity,handle);owners.set(handle,{nativeReader,nativeRevisionId:before.head.revision,native:{specId:before.specId,specObservedVersion:before.specObservedVersion,itemId:before.itemId,customerId:before.customerId},reader:true,writer:true,epoch:0,row:freeze(row),origin:freeze(origin),history:[event],schema:{id:uid(),profile:definition.profile,document:definition.schema,digest:digest(definition.schema)}});return {ok:true,source:handle,id:row.id,rowVersion:'1'};
}
export function setLocalEngineeringProductSpecSourceAccess(handle,kind,allowed){const p=owners.get(handle);if(!p||!['reader','writer'].includes(kind)||typeof allowed!=='boolean')return {ok:false,state:'invalid_access'};p[kind]=allowed;p.epoch++;return {ok:true,epoch:p.epoch};}
export function changeLocalEngineeringProductSpecSourceStatus(handle,expectedVersion,status,reason){
 const p=owners.get(handle);if(!p)return {ok:false,state:'owner_ended'};const before=source(p);if(!before.current||!p.writer)return {ok:false,state:'source_or_author_denied'};
 const authorFence=captureSpecEngineeringAuthorSourceFence(p.nativeReader);if(!authorFence)return {ok:false,state:'current_spec_author_required'};
 if(typeof expectedVersion!=='string'||p.row.row_version!==expectedVersion||!['active','inactive'].includes(status)||typeof reason!=='string'||!reason.trim()||[...reason].length>2000||BigInt(expectedVersion)>=9223372036854775807n)return {ok:false,state:'invalid_cas_or_status'};
 const row=freeze({...p.row,status,row_version:String(BigInt(expectedVersion)+1n),updated_at:new Date().toISOString()}),after=source(p);if(!after.current||!same(before.frame,after.frame)||!authorFence())return {ok:false,state:'source_changed'};
 const event=freeze({id:uid(),command:'local.engineering.productSpecSource.changeStatus',request:{expectedVersion,status,reason},before:p.row,result:row,receiptId:uid(),actorId:before.now.actorId});p.row=row;p.history.push(event);return {ok:true,rowVersion:row.row_version,status};
}
export function readLocalEngineeringProductSpecSource(handle){const p=owners.get(handle);if(!p)return null;const before=source(p);if(!before.readable)return null;const row=copy(p.row),out={profile:definition.profile,row,schema:p.schema,canonicalRowBytes:canonical(row),rowDigest:digest(row),origin:p.origin,current:before.current&&row.status==='active',frame:{sourceId:row.id,rowVersion:row.row_version,sourceEpoch:p.epoch,nativeObservation:before.now.observation||null,nativeState:before.now.state},history:p.history,enterpriseIssued:false};const after=source(p);if(!after.readable||!same(before.frame,after.frame))return null;return freeze(copy(out));}

export function captureLocalEngineeringProductSpecFence(handle){const p=owners.get(handle);if(!p||!p.reader)return null;const native=captureSpecEngineeringSourceFence(p.nativeReader),local=captureEngineeringPassiveState(p);if(!native||!local)return null;return ()=>owners.get(handle)===p&&p.reader&&native()&&local();}
