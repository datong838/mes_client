// @ts-nocheck — 视觉稿移植（八十九节）
import identities from './actions.json' with {type:'json'};
import pins from './wireSourcePins.json' with {type:'json'};
import {typedSources,typedRegister,caseUid,contentDigest} from './typedCaseSources';
const commands={create:'quality.case.createDraft',revise:'quality.case.reviseDraft',register:'qualityCase.register'};
export const isWireAction=action=>Object.hasOwn(commands,action);
export function logicalRequest(action,payload,reason,key){
 const code=commands[action],identity=identities.find(x=>x.code===code);
 if(!identity)throw Error('本动作没有本窄包完整编码合同');
 const business={businessDate:'2026-10-26',reason,payload};
 return {schemaVersion:'mes.logical-replay.design.428.1',actionVariantKey:identity.av,commandCode:code,business:action==='register'?{schemaVersion:'u21-core.1.native464.source139.487',...business}:{schemaVersion:'operations437-business.1',tenantId:typedSources.tenantId,actorId:typedSources.compiler.accountId,entryCode:code,profileCode:code+'--0476e345',wireVersion:'u22-operations437.0476e345.1',business,captureDependentProofsAllowed:false},idempotencyKey:key};
}
export function originalResponse(action,request,result,n,completedAt){
 const code=commands[action],av=request.actionVariantKey,uri='urn:mrpmes:envelope428:logical-'+av;
 const requestFields={requestSchemaVersion:request.schemaVersion,requestSchemaRevisionId:caseUid(action==='create'?70:action==='revise'?71:72),requestSchemaUri:uri,requestDigest:contentDigest(request)};
 const outerReceipt={receiptId:caseUid(1000+n),commandCode:code,idempotencyKey:request.idempotencyKey,...requestFields,completedAt,replayed:false,commandOutcome:'posted'};
 let domain;
 if(action==='register')domain={status:'completed',receipt:{receiptId:caseUid(2000+n),commandCode:code,idempotencyKey:request.idempotencyKey,resultKind:'recorded',completedAt,replayed:false,affectedObjects:[{objectType:'quality_case',objectKey:{tenant_id:typedSources.tenantId,id:result.caseId},versionKind:'physical_column',version:'1',versionColumn:'row_version'}],...requestFields},result};
 else{
  const sourceUsed={id:caseUid(80),contentSchemaRevisionId:caseUid(81),contentDigest:contentDigest(typedSources)};
  domain={schemaVersion:'mes.cohort137.design.451.1.native464.diagnostic470.source139.487.boundary509',profileCode:`cohort450/QLT-04/${code}/${action==='create'?'d45e446d8fa221cb':'a6c01c78a5fb185f'}`,entryCode:code,tenantId:typedSources.tenantId,actorId:typedSources.compiler.accountId,nativeResult:{schemaVersion:'u22-operations437.0476e345.1',commandCode:code,profileCode:code+'--0476e345',nativeResponse:{status:'completed',receipt:{receiptId:caseUid(2000+n),commandCode:code,idempotencyKey:request.idempotencyKey,resultKind:'draft',completedAt,replayed:false,affectedObjects:[{objectType:'domain_draft',objectId:result.draftId,version:result.draftVersion}]},result},sourceUsed,effectDecision:'allowed_domain_effect',diagnostic:null},sourceUsed,effectReceipt:{kind:'committed_domain_effect',actualReceiptId:caseUid(2000+n),actualResultSnapshotId:caseUid(3000+n)},native137RoleBindings:{id:caseUid(82),contentSchemaRevisionId:caseUid(83),contentDigest:contentDigest({compiler:typedSources.compiler,sourceSet:typedSources.label,request})}};
 }
 return {schemaVersion:'mes.command-response.design.428.1',actionVariantKey:av,status:'completed',receipt:outerReceipt,result:domain};
}
export function attemptOriginal(action,request,result,n,at,owner){return {action,owner,key:request.idempotencyKey,request,response:originalResponse(action,request,result,n,at),requestPin:pins['urn:mrpmes:envelope428:logical-'+request.actionVariantKey],responsePin:pins['urn:mrpmes:envelope428:response-'+request.actionVariantKey],sourceOriginals:{sourceSet:structuredClone(typedSources),approvedOriginal:action==='register'?structuredClone(typedRegister):null},boundary:'仅本owner业务资料原尝试；设计候选原B/R结构，非发行producer',sourceGuardAndBodyAdoptionComplete:false};}
// Opaque owner capabilities and original future results stay in module closure, not reducer state.
// This is a local prototype vault, not enterprise IAM or persistent server storage.
const ownerVault=new WeakMap();
export function createCaseOwner(){const owner={};ownerVault.set(owner,new Map());return owner;}
export function sealCaseAttempt(owner,attempt,completedState){const vault=ownerVault.get(owner);if(!vault)throw Error('OWNER_CAPABILITY_MISSING');if(vault.has(attempt.key)){const prior=vault.get(attempt.key).attempt;if(contentDigest(prior.request)!==contentDigest(attempt.request)||contentDigest(prior.response)!==contentDigest(attempt.response))throw Error('ORIGINAL_KEY_CONTENT_CONFLICT');return Object.freeze({key:prior.key,action:prior.action,requestDigest:contentDigest(prior.request),originalOwnerBound:true});}vault.set(attempt.key,{attempt:structuredClone(attempt),completedState});return Object.freeze({key:attempt.key,action:attempt.action,requestDigest:contentDigest(attempt.request),originalOwnerBound:true});}
export function readCaseAttempt(owner,key,{readAllowed,condition}={}){if(!readAllowed||condition==='revoked')return {status:'forbidden'};if(condition==='offline')return {status:'unreachable'};if(condition==='notfound')return {status:'unknown'};const entry=ownerVault.get(owner)?.get(key);return entry?{status:'found',original:structuredClone(entry.attempt)}:{status:'unknown'};}
export function confirmCaseAttempt(owner,key,observation){const read=readCaseAttempt(owner,key,observation);if(read.status!=='found')return read;const entry=ownerVault.get(owner).get(key);return {...read,completedState:entry.completedState};}
export const hasCaseOwner=owner=>ownerVault.has(owner);
