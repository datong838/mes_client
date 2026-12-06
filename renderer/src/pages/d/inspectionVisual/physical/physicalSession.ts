// @ts-nocheck — 视觉稿移植（八十九节）
import {clone,freeze,digest,same,uuid,utc6,id} from './physicalCodec';
import {physicalActionAt} from './physicalClock';
import {physicalSources as S,makeExistingAggregate,observePhysicalSource,physicalSourceIssues,defaultPhysicalContext} from './来源/physicalSources';
import {physicalRequest,physicalResponse,physicalWireBoundary} from './编码/physicalWire';
import {assertPhysical} from './编码/physicalSchema';
import {buildPhysicalWireArtifacts} from './来源/physicalWireArtifacts';
import {applyPhysicalTransition,selectPhysicalAttempt,selectPhysicalGroup} from './physicalTransitions';

// Candidate owner authority is private and local to this module instance.
// No archived JSON, clone or new owner can bootstrap another owner's originals.
const owners=new WeakMap(),immediate=async()=>{};
const sourceKind={record:'record',reserve:'reserve',start:'recordStarted',cancel:'cancelBeforeStart',outcome:'recordOutcome',reconcile:'reconcileUnknown'};
const ends=['desktop','web','touch','mobile','management','deviceSync'];
const modes=['normal','lost','notfound','offline','revoked','noWrite','stale','expired'];
const value=v=>({generation:v.generation,kind:v.kind,scenario:v.scenario,actorKey:v.actorKey,end:v.end,mode:v.mode,reason:v.reason,payload:v.payload,at:v.at,readAllowed:v.readAllowed,executeAllowed:v.executeAllowed});
const frame=v=>digest({input:value(v),source:v.source,actualAggregate:v.actualAggregate,sourceCohortDigest:digest(S),permissionEpoch:v.permissionEpoch,confirmationEpoch:v.confirmationEpoch});
const equal=(a,b)=>{try{return same(a,b);}catch{return false;}};
const canRead=v=>{
  const actor=S.actors[v?.actorKey],grant=S.readGrant;
  return Boolean(v&&v.readAllowed===true&&v.mode!=='revoked'&&actor&&uuid(actor.accountId)&&uuid(actor.employeeId)&&uuid(actor.personId)&&grant.state==='effective'&&grant.accounts.includes(actor.accountId)&&grant.purposes.includes('local.quality.physical.'+sourceKind[v.kind])&&['tenantId','legalEntityId','siteId'].every(k=>actor[k]===S[k]&&grant[k]===S[k]));
};
const canReadRaw=v=>canRead(v)&&!['management','deviceSync'].includes(v.end)&&['source.body','source.originals','source.provenance','aggregate','SOP'].every(k=>S.readGrant.fields.includes(k));
const feedback=(v,message)=>{v.error=message;return project(v);};
function context(v){const a=S.actors[v.actorKey];if(!a)throw Error('当前本人身份未在具名来源中。');return defaultPhysicalContext(sourceKind[v.kind],{actorKey:v.actorKey,actorId:a.accountId,end:v.end,readAllowed:v.readAllowed,executeAllowed:v.executeAllowed,observedAt:v.at});}
function prepare(v){
  try{
    if(!['record','reserve'].includes(v.kind)&&!v.confirmedAggregate?.attempt)throw Error('本组尚无原尝试；先选择“准备测量尝试”。');
    const at=physicalActionAt(sourceKind[v.kind],v.confirmedAggregate,v.scenario,S.observedAt);
    const source=clone(observePhysicalSource(sourceKind[v.kind],v.confirmedAggregate,v.scenario,at));
    const payload=clone(source.body);v.at=at;v.source=source;v.payload=payload;
  }catch(error){
    // A newly selected group must never label another group's old draft as its
    // current source. Confirmed facts and immutable originals remain private.
    v.at=null;v.source=null;v.payload=null;throw error;
  }
}
function heads(a){if(!a)return null;return {inspection:clone(a.inspection),collection:{id:a.collection.id,control:clone(a.collection.control)},pieces:a.pieces.map(p=>({id:p.id,control:clone(p.control),physicalStatus:p.physicalStatus,custodyStatus:p.custodyStatus})),attempt:a.attempt?clone(a.attempt):null};}
function project(v){
  if(!canRead(v))return {owner:v.owner,generation:v.generation,readable:false,pending:v.active?{key:v.active.key}:null,error:'当前读取权已撤回，完整原件与对象明细受限。'};
  const raw=canReadRaw(v),p={owner:v.owner,...clone(value(v)),readable:true,rawReadable:raw,confirmation:Boolean(v.confirmedFrame&&v.confirmedFrame===frame(v)),pending:v.active?clone(v.active):null,history:v.history.map(x=>clone(x)),error:v.error,notice:v.notice,boundary:clone(physicalWireBoundary)};
  if(raw){p.aggregate=clone(v.confirmedAggregate);p.observedHeads=clone(v.observedHeads);p.source=clone(v.source);}
  else{delete p.payload;p.summary={attemptStatus:v.confirmedAggregate?.attempt?.status||'none',pending:Boolean(v.active),scope:'有权摘要，非完整raw/SOP/回执读取'};}
  return p;
}
export function initialPhysicalSession({origin='existing',scenario='shared'}={}){
  if(!['existing','new'].includes(origin))throw Error('未知独立业务数据。');
  const owner={},aggregate=origin==='existing'?makeExistingAggregate(scenario):null;
  const v={owner,nonce:crypto.randomUUID(),generation:0,permissionEpoch:0,confirmationEpoch:0,confirmedFrame:null,kind:origin==='existing'?'reserve':'record',scenario,actorKey:origin==='existing'?'operator':'collector',end:'desktop',mode:'normal',reason:'记录本独立业务数据的完整实际来源；不发设备指令，不代检验放行。',readAllowed:true,executeAllowed:true,payload:null,source:null,at:S.observedAt,actualAggregate:clone(aggregate),confirmedAggregate:clone(aggregate),observedHeads:heads(aggregate),active:null,activeRecord:null,originals:new Map(),history:[],events:new Map(),transitions:new WeakMap(),inFlight:null,sequence:0,error:'',notice:''};
  prepare(v);owners.set(owner,v);return project(v);
}
export function physicalView(s){const v=owners.get(s?.owner);return v?project(v):{owner:null,readable:false,error:'原owner不可读；新owner或归档不能自签恢复。',pending:null};}
export function physicalReadable(s){return canRead(owners.get(s?.owner))===true;}
export function readPhysicalOriginal(s,key){
  const v=owners.get(s?.owner);if(!v)return {status:'owner_unavailable'};
  if(!canReadRaw(v))return {status:canRead(v)?'restricted':'forbidden'};
  const record=v.originals.get(key);if(!record||!v.history.some(x=>x.key===key))return {status:v.active?.key===key?'unknown':'not_found'};
  return {status:'completed',record:clone(record)};
}
function issues(v){
  if(!canReadRaw(v))return ['当前读取用途不允许完整办理原件。'];
  if(v.active)return ['本次记录结果待核，只查当前原键。'];
  if(v.inFlight)return ['本次原尝试正在处理。'];
  if(v.executeAllowed!==true||v.mode==='noWrite')return ['当前动作写资格不足；有权时仍可查原记录。'];
  if(['offline','stale','expired','notfound'].includes(v.mode))return [{offline:'离线仅保草稿，不能新增事实。',stale:'来源或当前头已变，保编辑并重读完整来源。',expired:'原政策/批准观察已过期，不能沿旧确认。',notfound:'原键暂未查到不授权新提交。'}[v.mode]];
  if(v.source===null||v.payload===null)return ['本组尚无当前动作的完整准备。先准备本组尝试，或选择对应动作后重读来源。'];
  try{assertPhysical(v.kind,'payload',v.payload);return physicalSourceIssues(sourceKind[v.kind],v.payload,v.actualAggregate,v.source,context(v));}catch(e){return [e.message];}
}
export function physicalIssues(s){const v=owners.get(s?.owner);return v?issues(v):['原owner不可读。'];}
function changed(v){v.generation++;v.confirmationEpoch++;v.confirmedFrame=null;v.error='';v.notice='';}
function confirmOriginal(v,record){
  if(!v.history.some(x=>x.key===record.key))v.history.push({key:record.key,kind:record.kind,receiptId:record.response.receipt.receiptId,at:record.event.at});
  v.confirmedAggregate=clone(v.actualAggregate);v.observedHeads=heads(v.actualAggregate);
  v.active=null;v.activeRecord=null;changed(v);v.notice='同一原包已确认；原Schema/B/R与实际来源保留。';
}
export function physicalReducer(s,e){
  const v=owners.get(s?.owner);if(!v)return physicalView(s);
  if(!e||typeof e!=='object'||Array.isArray(e))return feedback(v,'观察事件格式不成立。');
  let signature;try{signature=digest({generation:s.generation,pending:s.pending??null,kind:s.kind??null,payload:s.payload??null,event:e});}catch{return feedback(v,'观察事件不可编码。');}
  const old=v.transitions.get(e);if(old?.signature===signature&&old.outputGeneration===v.generation)return project(v);
  const done=()=>{v.transitions.set(e,{signature,outputGeneration:v.generation});return project(v);};
  if(e.type==='restoreRead'){
    v.readAllowed=true;v.mode='normal';v.permissionEpoch++;changed(v);v.notice='观察到同owner当前读权恢复；尚未确认的原键仍需查原结果。';return done();
  }
  if(!canRead(v))return feedback(v,'当前读取权不足。');
  if(e.type==='query'){
    if(!v.active)return done();
    if(!equal(s.pending,v.active)){v.error='当前描述符不等，保私有真实原键待核。';return done();}
    if(['offline','notfound'].includes(v.mode)){v.notice='原键仍未知；未查到不构成失败或重提许可。';return done();}
    if(!canReadRaw(v))return feedback(v,'当前字段用途不可读取完整原结果。');
    confirmOriginal(v,v.activeRecord);return done();
  }
  if(e.type==='ack'){
    if(typeof e.value!=='boolean')return feedback(v,'确认观察必须是真布尔值。');
    if(s.generation!==v.generation)return feedback(v,'旧界面不能确认新帧。');
    if(e.value===false){v.confirmationEpoch++;v.confirmedFrame=null;return done();}
    const errors=issues(v);if(errors.length)return feedback(v,errors.join(' '));
    if(!v.confirmedFrame){v.confirmationEpoch++;v.confirmedFrame=frame(v);}return done();
  }
  if(s.generation!==v.generation)return feedback(v,'旧界面不能覆盖私有当前头。');
  if(e.type==='set'){
    if(!['kind','scenario','actorKey','end','mode','reason','readAllowed','executeAllowed'].includes(e.key))return feedback(v,'未知本地观察字段。');
    if(['readAllowed','executeAllowed'].includes(e.key)&&typeof e.value!=='boolean')return feedback(v,'权限观察必须是真布尔值。');
    if(e.key==='kind'&&!Object.hasOwn(sourceKind,e.value)||e.key==='end'&&!ends.includes(e.value)||e.key==='mode'&&!modes.includes(e.value)||e.key==='actorKey'&&!Object.hasOwn(S.actors,e.value))return feedback(v,'本地枚举/身份不合法。');
    if(e.key==='scenario'&&!['shared','independent','unknownCustody','normal','mixedUnknown','failedDamaged','native','retest'].includes(e.value))return feedback(v,'未知具名来源场景。');
    if(e.key==='reason'&&(typeof e.value!=='string'||![...e.value].length||[...e.value].length>2000))return feedback(v,'原因须为完整原字符串。');
    v[e.key]=e.value;
    if(e.key==='mode'&&e.value==='revoked')v.readAllowed=false;
    if(['mode','actorKey','end','readAllowed','executeAllowed'].includes(e.key))v.permissionEpoch++;
    changed(v);
    if(['kind','scenario'].includes(e.key)){try{prepare(v);}catch(error){v.error=error.message;}}
    return done();
  }
  if(e.type==='editPayload'){
    if(!canReadRaw(v)||v.active)return feedback(v,'当前原键待核或字段受限，不能另编输入。');
    try{assertPhysical(v.kind,'payload',e.payload);v.payload=clone(e.payload);changed(v);return done();}catch(error){return feedback(v,error.message);}
  }
  if(e.type==='prepare'){
    if(v.active)return feedback(v,'先查当前原键，不换准备覆盖未知。');
    changed(v);try{prepare(v);return done();}catch(error){v.error=error.message;return done();}
  }
  if(e.type==='selectAttempt'||e.type==='selectGroup'){
    if(v.active)return feedback(v,'当前记录待核，不能切其它写目标。');
    try{const selected=e.type==='selectGroup'?selectPhysicalGroup(v.actualAggregate,e.groupId):selectPhysicalAttempt(v.actualAggregate,e.attemptId);v.actualAggregate=selected;v.confirmedAggregate=clone(selected);v.observedHeads=heads(selected);changed(v);prepare(v);return done();}catch(error){v.error=error.message;return done();}
  }
  return feedback(v,'未定义的本地观察事件。');
}

export async function executePhysical(s,e,{beforeCommit=immediate}={}){
  const v=owners.get(s?.owner);if(!v)return physicalView(s);
  if(!canReadRaw(v))return project(v);
  if(!e||typeof e!=='object'||Array.isArray(e)||!uuid(e.id)||!utc6(e.at)||Object.keys(e).some(k=>!['id','at'].includes(k))||typeof beforeCommit!=='function')return feedback(v,'提交事件缺稳定身份/合法UTC6或带未知字段。');
  const event=Object.freeze({id:e.id,at:e.at});
  let signature;try{signature=digest({input:{generation:s.generation,kind:s.kind,scenario:s.scenario,actorKey:s.actorKey,end:s.end,mode:s.mode,reason:s.reason,payload:s.payload,at:s.at,readAllowed:s.readAllowed,executeAllowed:s.executeAllowed},event});}catch{return feedback(v,'原输入不可编码。');}
  const prior=v.events.get(event.id);
  if(prior){if(prior.signature!==signature||prior.beforeCommit!==beforeCommit)return feedback(v,'同事件不同帧/提交选项，不能借旧结果执行。');return prior.promise.then(()=>project(v));}
  if(v.inFlight)return feedback(v,'已有原尝试处理中。');
  if(s.generation!==v.generation||!same({generation:s.generation,kind:s.kind,scenario:s.scenario,actorKey:s.actorKey,end:s.end,mode:s.mode,reason:s.reason,payload:s.payload,at:s.at,readAllowed:s.readAllowed,executeAllowed:s.executeAllowed},value(v)))return feedback(v,'公开旧输入与私有当前帧不等。');
  if(event.at!==v.at)return feedback(v,'提交时点不等当前具名合成动作时钟；不能改事件时间重用确认。');
  const errors=issues(v);if(errors.length)return feedback(v,errors.join(' '));
  if(!v.confirmedFrame||v.confirmedFrame!==frame(v))return feedback(v,'完整当前帧尚未确认。');
  const seq=++v.sequence,key='SYN-Q3-PHYSICAL-'+v.nonce+'-'+seq;
  const actor=context(v),B=physicalRequest(v.kind,v.payload,{tenantId:S.tenantId,actorId:actor.actorId,businessDate:event.at.slice(0,10),reason:v.reason,key});
  const captured=freeze({event,kind:v.kind,mode:v.mode,payload:clone(v.payload),source:clone(v.source),aggregate:clone(v.actualAggregate),context:clone(actor),B:clone(B),frame:frame(v),generation:v.generation,confirmationEpoch:v.confirmationEpoch,permissionEpoch:v.permissionEpoch,key});
  const finish=()=>{if(v.inFlight?.eventId===event.id)v.inFlight=null;};
  // Install the owner before invoking a caller hook: it may throw synchronously
  // while the async function is still evaluating its first await operand.
  v.inFlight={eventId:event.id,key,promise:null};
  const promise=(async()=>{
    try{
      await beforeCommit(clone(captured));
      if(!canReadRaw(v)||v.executeAllowed!==true||captured.frame!==frame(v)||captured.generation!==v.generation||captured.confirmationEpoch!==v.confirmationEpoch||captured.permissionEpoch!==v.permissionEpoch||v.confirmedFrame!==captured.frame){finish();return feedback(v,'等待期间完整帧已变化，原确认不能提交；当前编辑保留。');}
      const postIssues=physicalSourceIssues(sourceKind[captured.kind],captured.payload,v.actualAggregate,captured.source,context(v));if(postIssues.length){finish();return feedback(v,postIssues.join(' '));}
      const receiptId=id(v.nonce,'command_receipt',String(seq)),resultSnapshotId=id(v.nonce,'result_snapshot',String(seq));
      const tx=applyPhysicalTransition(captured.kind,captured.payload,captured.aggregate,{nonce:v.nonce,key,at:captured.event.at,tenantId:S.tenantId,actorId:captured.context.actorId,receiptId,source:captured.source});
      const artifacts=buildPhysicalWireArtifacts(captured.kind,captured.B,captured.source,{before:captured.aggregate,after:tx.aggregate},{at:captured.event.at,actorId:captured.context.actorId,receiptId,resultSnapshotId,nonce:v.nonce});
      const R=physicalResponse(captured.kind,captured.B,tx.result,{...artifacts.wireContext,affectedObjects:tx.affectedObjects,requestDigest:digest(captured.B),digestRequest:digest});
      const record=freeze({key,kind:captured.kind,event:captured.event,request:captured.B,response:R,sourceObservation:captured.source,wireOriginals:artifacts,previousAggregate:captured.aggregate,afterAggregate:tx.aggregate,written:tx.written,boundary:{...clone(physicalWireBoundary),semanticProjectionOnly:true,fullRawNativeCommit:false}});
      v.originals.set(key,record);v.actualAggregate=clone(tx.aggregate);finish();v.confirmedFrame=null;
      if(captured.mode==='lost'){v.active={key,kind:captured.kind,requestDigest:digest(captured.B)};v.activeRecord=record;v.generation++;v.confirmationEpoch++;v.notice='本地候选已写但响应丢失，当前原键待核；未公开未来R或新头。';return project(v);}
      confirmOriginal(v,record);return project(v);
    }catch(error){finish();return feedback(v,error.message);}
  })();
  v.events.set(event.id,{signature,beforeCommit,promise});if(v.inFlight?.eventId===event.id)v.inFlight.promise=promise;return promise;
}
