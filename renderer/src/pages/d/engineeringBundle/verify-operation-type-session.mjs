import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initialOperationSession,operationSources,operationAuthority,setOperationAuthority,operationSource,setOperationSource,operationHistory,operationRecord,operationPublicationReadiness,operationSessionIssue,operationBodyIssue,selectOperationInventory,submitOperationDraft,pendingOperationAttempt,readOperationOriginal} from './operationTypeSessionModel.js';
import {contentHash,stable} from './draftModel.js';
import {shapeIssues} from '../configurationGovernance/schemaCheck.js';
const catalog=JSON.parse(fs.readFileSync(new URL('./operationTypeContractCatalog.json',import.meta.url)));
const shared=JSON.parse(fs.readFileSync(new URL('../../../../执行/任务队列/Q2/P08.02/工序类型三身份准确合同.json',import.meta.url))).sharedReferenceSchemas[0].schema;
const checked=s=>({...s,read:true,ack:true});
const edit=(s,fn)=>{const body=JSON.parse(s.bodyText);fn(body);return {...s,bodyText:JSON.stringify(body),read:false,ack:false};};
let assertions=0;const check=(condition,label)=>{assert.ok(condition,label);assertions++;};
let s=await initialOperationSession();
for(const p of Object.values(operationSources(s)))check(await contentHash(p.original)===p.digest,'synthetic original hash');
check(!!operationSessionIssue(s),'ack required');
s=await submitOperationDraft(checked(s));check(s.draft.version==='1','create version');const first=operationHistory(s)[0];
s=selectOperationInventory(s,true);check(JSON.parse(s.bodyText).inventoryOperationType.expectedVersion==='9007199254740993','exact BIGINT source');
s=await submitOperationDraft(checked(s));check(s.draft.version==='2','same draft revise');check(s.draft.id===first.head.id,'same stable draft');
const second=operationHistory(s)[1];check(!('contentDigest'in second.input.nativeRequest.payload),'revise has no invented digest');check(second.input.nativeRequest.payload.draft.expectedVersion==='1','CAS old version');
s=edit(s,b=>{b.name='热处理候选修订';});s={...s,delivery:'unknown'};s=await submitOperationDraft(checked(s));
check(!!s.unknown&&s.draft.version==='2','unknown preserves delivered head');check(operationHistory(s).length===2,'unknown not delivered');
const pending=structuredClone(pendingOperationAttempt(s));check(!!(await submitOperationDraft(checked({...s,unknown:null}))).error,'private pending blocks forged public clear');
const forged=readOperationOriginal({...s,unknown:{...pending,key:first.locator.key}});check(forged.unknown.key===pending.key,'old P1 cannot consume P3');
s=setOperationAuthority(s,{author:false});s=readOperationOriginal({...s,unknown:pending});check(s.draft.version==='3','read recovery after author revoke');check(operationHistory(s).length===3,'once delivery');
const duplicate=readOperationOriginal({...s,unknown:pending});check(operationHistory(duplicate).length===3&&duplicate.draft.version==='3','idempotent original read');
const oldRead=readOperationOriginal({...s,unknown:first.locator});check(oldRead.draft.version==='3'&&oldRead.selected===first.locator.key,'history no current overwrite');
const readable=structuredClone(s);s=setOperationAuthority(s,{reader:false});check(operationHistory(readable).length===0&&operationRecord(readable)===null&&operationSources(readable)===null,'stale snapshot no read');
s=setOperationAuthority(s,{reader:true});check(!operationAuthority(s).author&&operationHistory(s).length===3,'reader restore no writer restore');
check(operationPublicationReadiness(s).ready===false&&operationPublicationReadiness(s).missing.some(x=>x.includes('独立批准')),'no fake publish readiness');
s=setOperationAuthority(s,{author:true});
for(const change of [b=>b.inventoryOperationType=null,b=>b.inventoryOperationType.expectedVersion=9007199254740992,b=>b.inventoryOperationType.expectedVersion='9007199254740992',b=>b.categoryCode='cut',b=>b.capabilityPolicyRevisionId=b.sourcePolicyRevisionId,b=>b.contentDigest='a'.repeat(64),b=>b.name='',b=>b.categoryCode='unregistered'])check(!!operationSessionIssue(checked(edit(s,change))),'invalid complete/source input rejected');
const stale=structuredClone(s);s=setOperationSource(s,'stale');check(!!operationSessionIssue(checked(stale)),'stale source snapshot blocks');s=setOperationSource(s,'current');check(operationSource(s).state==='current','source explicit restoration');
check(!operationBodyIssue({...JSON.parse(s.bodyText),name:'工'.repeat(2000)},s),'codepoint 2000 accepted');check(!!operationBodyIssue({...JSON.parse(s.bodyText),name:'工'.repeat(2001)},s),'codepoint 2001 rejected');
const long=edit(s,b=>{b.name='名'.repeat(201);});const longSaved=await submitOperationDraft(checked({...long,delivery:'known'}));check(longSaved.draft.version==='4'&&operationPublicationReadiness(longSaved).missing.some(x=>x.includes('长度')),'long valid draft retained, no silent truncate/publish');
let shapeChecks=0;
for(const record of operationHistory(longSaved)){
 const roles=catalog.identities[record.sequence===1?'create':'revise'].roles;
 for(const [role,value]of Object.entries({logicalRequest:record.input.logicalBusiness509,nativeRequest:record.input.nativeRequest,response:record.nativeResponse})){
  assert.deepEqual(shapeIssues(roles[role].schema,value),[],role);shapeChecks++;
 }
 for(const affected of record.nativeResponse.receipt.affectedObjects)assert.deepEqual(shapeIssues(shared.$defs[affected.objectType],affected),[],'exact shared committed-object branch');
 check(await contentHash(record.head.body)===record.head.digest,'head digest matches immutable body');
 check(await contentHash({logical:record.input.logicalBusiness509,idempotencyKey:record.locator.key})===record.locator.requestDigest,'request digest matches original');
}
check(stable(operationHistory(longSaved)[0])===stable(first),'first original unchanged');
// Hold the real SHA boundary, mutate the original caller frame or private
// observation, then prove no partial head/receipt/version was committed.
for(const mutation of ['body','authority','source']){
 const a=checked(await initialOperationSession());const originalDigest=crypto.subtle.digest.bind(crypto.subtle);let release,entered;
 const gate=new Promise(r=>release=r),started=new Promise(r=>entered=r);let calls=0;
 crypto.subtle.digest=async(...args)=>{if(++calls===1){entered();await gate;}return originalDigest(...args);};
 try{
  const running=submitOperationDraft(a);await started;
  if(mutation==='body')a.bodyText=JSON.stringify({...JSON.parse(a.bodyText),name:'await期间变更'});
  if(mutation==='authority'){setOperationAuthority(a,{author:false});setOperationAuthority(a,{author:true});}
  if(mutation==='source'){setOperationSource(a,'stale');setOperationSource(a,'current');}
  release();const result=await running;check(!!result.error&&operationHistory(a).length===0,'await '+mutation+' no commit');
 }finally{release();crypto.subtle.digest=originalDigest;}
}
console.log(JSON.stringify({scope:'local synthetic operation-type draft invariants; finite shape checks, no writer/six-client acceptance',assertions,shapeChecks,passed:true},null,2));
