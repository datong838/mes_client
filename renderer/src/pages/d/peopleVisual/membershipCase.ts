// @ts-nocheck — 视觉稿移植（九十节）
// Complete local business/result projection. No native outer envelope, trusted collector or real MES write.
import fixture from './membershipSources';
import {instant,dateOnly} from './peopleModel.js';
export const membershipIdentity=Object.freeze({commandCode:'resource.resolveTeamMembership',unitKey:'UNIT515-6954413bf1a066fad6caa7fd',actionVariantKey:'AV460-b2af487efd084a86f7a9',callerMode:'interactive_subtask'});
export const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
export async function digest(v){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(v))))].map(x=>x.toString(16).padStart(2,'0')).join('');}
const clone=v=>structuredClone(v),uid=()=>crypto.randomUUID(),version='p1901-membership.1',vault=new Map();
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const positive=v=>typeof v==='string'&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=9223372036854775807n;
const inc=v=>{if(!positive(v)||v==='9223372036854775807')throw Error('真实BIGINT已到上限，不舍入或绕回');return String(BigInt(v)+1n);};
function store(s,v){const n=freeze(clone(s));v.head=canonical(n);v.current=n;return n;}
function frame(input){const s=freeze(clone(input)),v=vault.get(s?.caseId);if(!v||s.modelVersion!==version||v.head!==canonical(s))throw Error('成员私有完整当前头不符，不从归档结果补签');return {s,v};}
function available(v){if(v.inFlight)throw Error('成员原请求正在封存');}
function access(s){if(!s.online||!s.permissions.read)throw Error('当前无成员结果读取权或已离线');}
function ready(s){access(s);if(!s.permissions.write)throw Error('当前只有读取权，办理职责未恢复');if(!s.permissions.evidenceRead)throw Error('成员依据原文当前无读取权');if(!s.sourceComplete)throw Error('成员、完整事件或资格任职占用来源未齐，不补空集');if(!s.periodOpen)throw Error('本次成员处置期间已关闭');if(s.attempts.some(a=>a.status==='unknown'))throw Error('原成员处置结果未知，只沿原身份原键查回执');}
export function createMembershipCase(){const s={...clone(fixture),modelVersion:version,caseId:uid(),generation:'1',sourceReadViewId:uid(),permissions:{read:true,write:true,evidenceRead:true},sourceComplete:true,periodOpen:true,online:true,attempts:[],provenanceSummaries:[]};const v={preparations:new Map(),originals:new Map(),inFlight:false};vault.set(s.caseId,v);return store(s,v);}
export function ownsMembership(s){try{frame(s);return true;}catch{return false;}}
export function canReadMembership(s){try{access(frame(s).s);return true;}catch{return false;}}

// Physical member/event names are retained; intervals are derived read projections, never row patches.
export function reduceMember(member,events){
 const start=instant(member.effective_from),end=instant(member.valid_until);if(start===null||end===null||start>=end)throw Error('原成员有效窗不完整');
 let segments=[{from:member.effective_from,until:member.valid_until}],previous=null,lastAt=null,cancelled=false;
 for(const e of events.filter(e=>e.member_id===member.id)){
  if(e.team_resource_id!==member.team_resource_id||e.employee_id!==member.employee_id||e.tenant_id!==member.tenant_id)throw Error('事件与原成员资源、员工或租户不同父');
  if(e.sequence_no!==(previous?inc(previous.sequence_no):'1')||e.previous_sequence_no!==(previous?.sequence_no??null)||e.previous_resolution_id!==(previous?.id??null))throw Error('同成员完整事件链断裂、分叉或首条NULL不符');
  const at=instant(e.effective_at);if(at===null||at<start||at>=end||lastAt!==null&&at<lastAt||cancelled)throw Error('处置越出原成员窗、时序倒退或取消后复活');
  if(e.action==='cancel_before_start'){if(previous||at!==start)throw Error('开始前取消须原开始且无既有处置');segments=[];cancelled=true;}
  else if(e.action==='close'){
   if(!segments.some(x=>instant(x.from)<=at&&at<instant(x.until)))throw Error('所选时刻成员已退出，不重复关闭');
   segments=segments.flatMap(x=>instant(x.from)>=at?[]:instant(x.until)<=at?[x]:[{from:x.from,until:e.effective_at}]);
  }else if(e.action==='restore'){
   if(!previous||previous.action!=='close'||segments.some(x=>instant(x.from)<=at&&at<instant(x.until)))throw Error('复归须对应真实退出，不覆盖已有效成员');
   const last=segments.at(-1);if(last&&instant(last.until)===at)last.until=member.valid_until;else segments.push({from:e.effective_at,until:member.valid_until});
  }else throw Error('未知成员处置动作');
  previous=e;lastAt=at;
 }
 return freeze({memberId:member.id,employeeId:member.employee_id,segments,cancelled,lastResolutionId:previous?.id??null,lastSequenceNo:previous?.sequence_no??null});
}
function allMembers(s){
 if(new Set(s.resolutions.map(e=>e.id)).size!==s.resolutions.length||s.resolutions.some(e=>!s.members.some(m=>m.id===e.member_id)))throw Error('完整事件存在重复身份或缺原成员');
 return s.members.map(m=>{if(m.tenant_id!==s.tenantId||m.team_resource_id!==s.resource.id)throw Error('成员不属当前真实team资源');return reduceMember(m,s.resolutions);});
}
export function membershipCurrent(s){const {s:f}=frame(s);access(f);if(f.attempts.some(a=>a.status==='unknown'))return freeze({kind:'unknown',resource:null,members:null,resolutions:null,segments:null});if(!f.sourceComplete)return freeze({kind:'incomplete',resource:null,members:null,resolutions:null,segments:null});return freeze({kind:'known',resource:clone(f.resource),members:clone(f.members),resolutions:clone(f.resolutions),segments:allMembers(f),bookings:clone(f.bookings),liveHolds:clone(f.liveHolds),provenanceSummaries:clone(f.provenanceSummaries),grantsStart:false});}
export function membershipScenario(s,name){const {s:f}=frame(s);access(f);const x=f.scenarios.find(x=>x.name===name);if(!x)throw Error('无对应具名原件');return freeze(clone(x.business));}
const keys=(v,names,label)=>{if(!v||typeof v!=='object'||Array.isArray(v)||canonical(Object.keys(v).sort())!==canonical([...names].sort()))throw Error(label+'字段须逐值保留，不删批准或添加未来字段');};
function validate(s,b){
 keys(b,['businessDate','reason','approvalRef','payload'],'业务输入');keys(b.payload,['resource','memberId','action','effectiveAt','impactSnapshotId','policyRevisionId','evidenceRevisionId'],'成员输入');keys(b.payload.resource,['id','expectedVersion'],'资源引用');
 if(!dateOnly(b.businessDate)||typeof b.reason!=='string'||!b.reason.trim()||[...b.reason].length>2000)throw Error('业务日或完整原因不合法');
 const p=b.payload,r=s.resource;if(r.kind!=='team'||r.tenant_id!==s.tenantId||p.resource.id!==r.id)throw Error('须同租户真实team类型production_resource，不用行政班组代替');
 if(!positive(p.resource.expectedVersion)||p.resource.expectedVersion!==r.version||!positive(r.constraints_epoch))throw Error('父资源CAS不符，须重读实际BIGINT字符串');
 allMembers(s);const member=s.members.find(m=>m.id===p.memberId);if(!member)throw Error('缺同资源真实原成员');
 const at=instant(p.effectiveAt),start=instant(member.effective_from),end=instant(member.valid_until);if(at===null||at<start||at>=end)throw Error('作用时刻须在原成员半开窗内，保留时区和微秒');
 if(!['close','restore','cancel_before_start'].includes(p.action))throw Error('未知成员处置');if(p.action==='cancel_before_start'&&(instant(s.observedAt)>=start||at!==start))throw Error('只允许未开始成员在原开始时刻取消');
 if(p.policyRevisionId!==s.policy.id||!s.policy.allowRetrospectiveWithinOriginal||!s.policy.requireIncreasingEffectiveAt||!s.policy.retainBookingAndHold)throw Error('缺本例受准成员处置规则，不能猜企业政策');
 const scenario=s.scenarios.find(x=>x.evidence.id===p.evidenceRevisionId),impact=scenario?.impact,evidence=scenario?.evidence;
 if(!evidence||evidence.rootId===p.evidenceRevisionId||evidence.body.resourceId!==r.id||evidence.body.memberId!==p.memberId||evidence.body.action!==p.action||evidence.body.effectiveAt!==p.effectiveAt||evidence.body.reason!==b.reason)throw Error('成员原修订与本次完整意图不符，文件根不代修订');
 if(!impact||impact.id!==p.impactSnapshotId||!impact.complete||impact.resourceId!==r.id||impact.resourceVersion!==r.version||impact.constraintsEpoch!==r.constraints_epoch||impact.memberId!==member.id||impact.action!==p.action||impact.effectiveAt!==p.effectiveAt)throw Error('缺当前父资源版与约束版的完整影响原件');
 for(const [field,rows] of [['bookings',s.bookings],['liveHolds',s.liveHolds],['assignmentFrames',s.assignmentFrames],['qualifications',s.qualifications]])if(canonical([...impact[field]].sort())!==canonical(rows.map(x=>x.id).sort()))throw Error('完整影响集合漏项，不以第一页代全部'+field);
 const prev=s.resolutions.filter(e=>e.member_id===member.id).at(-1),event={id:uid(),tenant_id:s.tenantId,member_id:member.id,team_resource_id:r.id,employee_id:member.employee_id,sequence_no:prev?inc(prev.sequence_no):'1',previous_sequence_no:prev?.sequence_no??null,previous_resolution_id:prev?.id??null,action:p.action,effective_at:p.effectiveAt,policy_revision_id:p.policyRevisionId,approval_id:b.approvalRef,evidence_revision_id:p.evidenceRevisionId,impact_snapshot_id:p.impactSnapshotId,receipt_id:null};
 const projected=reduceMember(member,[...s.resolutions,event]);inc(r.version);inc(r.constraints_epoch);return {member,event,projected,impact,evidence};
}
export async function prepareMembership(s,business){
 const f=freeze(clone({s,business})),{v}=frame(f.s);available(v);ready(f.s);const c=validate(f.s,f.business),{approvalRef,...intent}=f.business,approval=f.s.scenarios.map(x=>x.approval).find(a=>a.id===approvalRef);
 if(!approval||!approval.current||approval.state!=='accepted_local_scenario'||approval.commandCode!==membershipIdentity.commandCode||approval.actionVariantKey!==membershipIdentity.actionVariantKey||approval.intentDigest!==await digest(intent))throw Error('缺对应完整意图的既有独立批准，勾选不补批准');
 const actor=f.s.accounts.find(a=>a.id===f.s.actorAccountId),approver=f.s.accounts.find(a=>a.id===approval.approverAccountId);if(!actor||!approver||actor.personId===approver.personId)throw Error('独立批准须真实自然人不同，同人多账号不算独立');if(await digest(c.evidence.body)!==c.evidence.contentDigest)throw Error('成员依据正文与原摘要不符');
 const documents={source:{scope:'local_synthetic_membership_projection',trustedIssuer:false,sourceReadViewId:f.s.sourceReadViewId,tenantId:f.s.tenantId,resource:f.s.resource,allMembers:f.s.members,allResolutions:f.s.resolutions,allBookings:f.s.bookings,allLiveHolds:f.s.liveHolds,assignmentFrames:f.s.assignmentFrames,qualifications:f.s.qualifications,historicalLabor:f.s.historicalLabor,historicalPayroll:f.s.historicalPayroll,policy:f.s.policy,accounts:f.s.accounts,actorAccountId:f.s.actorAccountId,observedAt:f.s.observedAt,complete:f.s.sourceComplete},impact:c.impact,evidence:c.evidence,approval};
 const p=freeze({caseId:f.s.caseId,generation:f.s.generation,identity:membershipIdentity,business:f.business,requestDigest:await digest(f.business),pureIntentDigest:await digest(intent),documents,documentDigests:Object.fromEntries(await Promise.all(Object.entries(documents).map(async([k,v])=>[k,await digest(v)]))),preview:{memberId:c.member.id,segments:c.projected.segments,cancelled:c.projected.cancelled,newResolutionId:null,resourceVersionAfter:inc(f.s.resource.version),constraintsEpochAfter:inc(f.s.resource.constraints_epoch),sequenceNoAfter:c.event.sequence_no,bookingsWillChange:false,liveHoldsWillChange:false,grantsStart:false},nativeWireIssued:false,executionAuthorized:false});if(v.head!==canonical(f.s))throw Error('准备期间完整来源已变，须重读');v.preparations.set(p.requestDigest,canonical(p));return p;
}
function apply(s,e){s.resolutions.push(clone(e.event));s.resource.version=e.result.resourceVersion;s.resource.constraints_epoch=e.result.constraintsEpoch;s.provenanceSummaries.push(clone(e.provenance));s.generation=inc(s.generation);s.sourceReadViewId=uid();}
export async function executeMembership(s,p,options={}){
 const f=freeze(clone({s,p,options})),{v}=frame(f.s);available(v);ready(f.s);if(f.p.caseId!==f.s.caseId||f.p.generation!==f.s.generation||v.preparations.get(f.p.requestDigest)!==canonical(f.p))throw Error('原成员准备不属当前完整头或已失效');const {loseResponse=false,commit=true}=f.options;if(typeof loseResponse!=='boolean'||typeof commit!=='boolean')throw Error('响应分支须明确布尔值');
 v.inFlight=true;try{const key=uid().replaceAll('-',''),receiptId=uid(),checked=validate(f.s,f.p.business),event={...checked.event,receipt_id:receiptId},result={resolutionId:event.id,memberId:event.member_id,parentResourceId:event.team_resource_id,resourceVersion:inc(f.s.resource.version),constraintsEpoch:inc(f.s.resource.constraints_epoch),sequenceNo:event.sequence_no},effect=commit?freeze({event,result,receiptId,provenance:{resolutionId:event.id,receiptId,requestDigest:f.p.requestDigest,sourceDigest:f.p.documentDigests.source,impactSnapshotId:f.p.business.payload.impactSnapshotId,evidenceRevisionId:f.p.business.payload.evidenceRevisionId,approvalRef:f.p.business.approvalRef,originalDocumentsInPrivateAttempt:true}}):null;
 const o=freeze({business:f.p.business,documents:f.p.documents,requestDigest:f.p.requestDigest,result:effect?.result??null,resultDigest:effect?await digest(result):null,effect});v.originals.set(key,o);v.preparations.clear();const n=clone(f.s);n.attempts.push({key,...membershipIdentity,business:clone(o.business),requestDigest:o.requestDigest,status:loseResponse||!effect?'unknown':'recorded',receiptId:loseResponse?null:effect?.receiptId??null,result:loseResponse?null:effect?.result??null,resultDigest:loseResponse?null:o.resultDigest});if(effect&&!loseResponse)apply(n,effect);return store(n,v);}finally{v.inFlight=false;}
}
export function lookupMembership(s,key){const {s:f,v}=frame(s);available(v);access(f);const a=f.attempts.find(a=>a.key===key),o=v.originals.get(key);if(!a||!o||canonical(a.business)!==canonical(o.business)||a.requestDigest!==o.requestDigest)throw Error('须准确原身份、原键及完整输入');if(a.status==='recorded'){if(canonical(a.result)!==canonical(o.result)||a.resultDigest!==o.resultDigest)throw Error('原成员结果不符');return v.current;}if(!o.effect)return v.current;const n=clone(f),next=n.attempts.find(a=>a.key===key);next.status='recorded';next.receiptId=o.effect.receiptId;next.result=clone(o.result);next.resultDigest=o.resultDigest;apply(n,o.effect);return store(n,v);}
export function membershipOriginal(s,key){const {s:f,v}=frame(s);access(f);const a=f.attempts.find(a=>a.key===key),o=v.originals.get(key);if(!a||!o)throw Error('缺原尝试');return freeze({...clone(a),documents:f.permissions.evidenceRead?clone(o.documents):null,restrictedOriginals:!f.permissions.evidenceRead});}
export function transitionMembership(s,action){const {s:f,v}=frame(s);available(v);const n=clone(f);switch(action){case 'revoke_all':n.permissions={read:false,write:false,evidenceRead:false};break;case 'restore_read':n.permissions.read=true;break;case 'restore_write':n.permissions.write=true;break;case 'restore_evidence':n.permissions.evidenceRead=true;break;case 'revoke_evidence':n.permissions.evidenceRead=false;break;case 'offline':n.online=false;break;case 'online':n.online=true;break;case 'incomplete':n.sourceComplete=false;break;case 'complete':n.sourceComplete=true;break;case 'close_period':n.periodOpen=false;break;case 'open_period':n.periodOpen=true;break;default:throw Error('未知权限或源状态操作');}n.generation=inc(n.generation);n.sourceReadViewId=uid();v.preparations.clear();return store(n,v);}
