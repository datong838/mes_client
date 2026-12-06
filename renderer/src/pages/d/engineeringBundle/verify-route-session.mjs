import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {initialRouteSession,submitRoute,readRouteOriginal,routeBodyIssue,routeSessionIssue,routeSpecChoices,currentRouteRecord,selectRouteHistory,setRouteAuthority} from './routeSessionModel.js';
import {stable} from './draftModel.js';
import {shapeIssues} from '../configurationGovernance/schemaCheck.js';
const catalog=JSON.parse(await readFile(new URL('./routeContractCatalog.json',import.meta.url)));
const checked=s=>({...s,read:true,ack:true});
const withBody=(s,fn)=>{const b=JSON.parse(s.bodyText);fn(b);return {...s,bodyText:JSON.stringify(b)};};
let s=initialRouteSession(),noAck=await submitRoute(s);assert.equal(noAck.history.length,0);assert.match(noAck.error,/全部原件/);
s=await submitRoute(checked(s));assert.equal(s.draft.version,'1');assert.equal(s.history.length,1);
const original=structuredClone(s.history[0]);
s=withBody(s,b=>{b.steps[0].standardMinutes='99999999999999.000001';b.steps[0].parameters[0].numberValue='-0.000001';b.steps[0].parameters[2].booleanValue=false;b.steps[1].parameters[1].textValue='复核🔧中文与false，保留完整输入';});
s=await submitRoute(checked(s));assert.equal(s.draft.version,'2');assert.equal(s.draft.id,original.head.id);assert.deepEqual(s.history[0],original);assert.equal(s.history[1].input.nativeRequest.payload.draft.expectedVersion,'1');
const hashes=s.history.map(x=>createHash('sha256').update(stable(x.head.body)).digest('hex'));assert.deepEqual(hashes,s.history.map(x=>x.nativeResponse.result.contentDigest));
let schemaChecks=0;
for(const record of s.history){const phase=record.sequence===1?'create':'revise',schemas=catalog.identities[phase].schemas;for(const [role,value] of Object.entries({currentLogical509:record.input.logicalBusiness509,pureBusiness:record.input.pureBusiness,logical:record.input.logical,nativeRequest:record.input.nativeRequest,nativeResponse:record.nativeResponse})){assert.deepEqual(shapeIssues(schemas[role],value),[],phase+' '+role);schemaChecks++;}}
const before=structuredClone(s);s.delivery='unknown';s=await submitRoute(checked(s));assert.ok(s.unknown);assert.equal(s.draft.version,'2');assert.equal(s.history.length,2);const frozen=structuredClone(s.unknown);
let again=await submitRoute(checked(s));assert.deepEqual(again.unknown,frozen);assert.equal(again.history.length,2);assert.match(again.error,/原保存结果未知/);
let revoked=readRouteOriginal({...s,reader:false});assert.deepEqual(revoked.unknown,frozen);assert.equal(currentRouteRecord(revoked),null);assert.match(revoked.error,/无读取权限/);
const readInput=setRouteAuthority(revoked,{reader:true});const strictFirst=readRouteOriginal(readInput),strictSecond=readRouteOriginal(readInput);assert.deepEqual(strictFirst,strictSecond);s=strictSecond;assert.equal(s.draft.version,'3');assert.equal(s.history.length,3);assert.equal(s.unknown,null);assert.equal(s.history[2].input.nativeRequest.idempotencyKey,frozen.key);assert.equal(s.history[2].nativeResponse.receipt.idempotencyKey,frozen.key);
const historyAgain=readRouteOriginal(s);assert.equal(historyAgain.history.length,3);assert.match(historyAgain.error,/没有.*待核/);
const view=selectRouteHistory(s,original.nativeResponse.receipt.idempotencyKey);assert.equal(currentRouteRecord(view).head.version,'1');assert.equal(view.draft.version,'3');assert.deepEqual(view.history[0],original);
for(const mutation of [b=>b.steps[0].predecessorKeys=['S2'],b=>b.steps[0].predecessorKeys=['missing'],b=>b.steps[0].parameters[2].booleanValue='false',b=>b.steps[0].parameters[0].textValue='extra',b=>b.steps[0].parameters[0].numberValue='1.0000001',b=>b.steps[0].yieldRatio='1.000001',b=>b.steps[0].operationType.expectedVersion='9223372036854775807',b=>b.steps[0].operationType.id=crypto.randomUUID(),b=>b.steps[0].parameters.pop(),b=>b.steps[0].allowSubcontract=true,b=>b.specDraft=b.specRevision,b=>b.steps[1].clientLineKey='S1',b=>b.approvalRef=crypto.randomUUID(),b=>b.steps[0].parameters[0].uomId=crypto.randomUUID()]){const x=withBody(initialRouteSession(),mutation);assert.ok(routeSessionIssue(checked(x)));assert.equal((await submitRoute(checked(x))).history.length,0);}
for(const patch of [{author:false},{reader:false},{source:'stale'},{businessDate:'2026-02-30'},{mode:'revise'},{reason:' '}]){const x={...initialRouteSession(),...patch};assert.ok(routeSessionIssue(checked(x)));assert.equal((await submitRoute(checked(x))).history.length,0);}
let draftSpec=initialRouteSession();draftSpec=withBody(draftSpec,b=>{delete b.specRevision;b.specDraft=routeSpecChoices(draftSpec).draft;});draftSpec=await submitRoute(checked(draftSpec));assert.equal(draftSpec.draft.version,'1');assert.equal('specRevision'in draftSpec.history[0].input.nativeRequest.payload,false);
const stale={...before,draft:{...before.draft,version:'1'}};assert.match(routeSessionIssue(checked(stale)),/当前头已变化/);
const tampered=structuredClone(s);tampered.history[0].nativeResponse.result.state='published';tampered.selected=original.nativeResponse.receipt.idempotencyKey;assert.equal(currentRouteRecord(tampered).nativeResponse.result.state,'draft');
const roleWrong=withBody(initialRouteSession(),b=>b.draftPolicyRevisionId=b.specRevision.id);assert.match(routeSessionIssue(checked(roleWrong)),/来源角色/);
const crossed={...s,owner:crypto.randomUUID()};assert.equal(currentRouteRecord(crossed),null);assert.match(routeSessionIssue(checked(crossed)),/本地会话已结束/);assert.equal(readRouteOriginal(crossed).history.length,3);
// A rejected or tampered reference cannot advance the authoritative head.
const next=await submitRoute(checked({...s,delivery:'known'}));assert.equal(next.draft.version,'4');
console.log(JSON.stringify({scope:'P08.02 route inner B/R local synthetic author; finite Schema shape checks, not full JSON Schema or five-role runtime acceptance',schemaChecks,versions:next.history.map(x=>x.head.version),unknownOriginalKey:frozen.key,negativeCases:21,historyAndRevocation:true},null,2));
