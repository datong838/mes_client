// @ts-nocheck — 视觉稿移植（八十五节）
// 2026-12-11 Q78：本单原件的合成 fixture（sameOrderStartReadFixture.json）已下线 —— 真库对应表 0 行，没有真原件可套。
// 读取入口在缺少本批会话原件时即返回「未承接/受限」，不会读到这里；只留最小空壳防误用。
const fixture: any = { actor: {}, employee: {}, events: [], occurredAt: "", productionOrderId: "", businessDate: "" };
export const sameOrderFixtureUnavailable = "现有数据没有本单原件（对应表 0 行）；本页不套合成案例。";

import {canonicalInput} from './productionPlanningInputs';
import {releasedHandoffScope} from './productionReleasedHandoffModel';
import {readStagedIssueCurrent,issueUnits,issueDecimal} from './stagedIssueModel';
import {sha256} from '../../../components/visualShared/localDigest';
const clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>canonicalInput(a)===canonicalInput(b),hash=x=>sha256(canonicalInput(x));
const version=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
const time=x=>Number.isFinite(Date.parse(x))?Date.parse(x):null;
export function initialSameOrderStart(){return {canRead:true,canStart:true,scenario:'normal',clock:'2026-11-02T08:01:00+08:00',startedAt:'2026-11-02T08:00:00+08:00',reason:'按本单已安排挤压任务及当前现场原件登记准备开工',ack:false,read:null,receipts:[],pending:null,error:''};}
export function readSameOrderStart(context,s){
 try{
  const {released,handoff,issueState}=context;
  if(!s.canRead||released?.status==='restricted')return {status:'restricted',issues:['当前无权读取本单现场原件与原开工回执。']};
  if(s.pending)return {status:'pending',issues:['原开工结果未知，只查原编号，不展示内部执行与占用为已成功。']};
  if(released?.status!=='confirmed')throw Error('本批的原生产单与排程释放尚未确认，请先核原回执。');
  if(!released.assignmentResources?.length)throw Error('原释放未提供真实派工资源片；不能用预约编号补造资源片后开工。');
  const accepted=handoff?.receipts?.find(r=>r.scope.role==='shop'&&r.scope.releaseId===released.releaseId);
  if(handoff?.pending||handoff?.canRead!==true||!accepted||accepted.state!=='accepted'||!same(accepted.scope,releasedHandoffScope(released,'shop')))throw Error('现场班组尚未接收这份准确派工范围；仓储接单不能代替现场接单。');
  if(!issueState||issueState.pending||issueState.canRead!==true)throw Error('本单领料原结果或读取权限尚未核齐，不把在手量当零或默认到位。');
  const material=readStagedIssueCurrent(released,handoff,issueState);
  if(material.status!=='ready')throw Error(material.error||'本单真实领料与在手责任范围未核齐。');
  const f=clone(fixture),assignment=released.assignments.find(a=>a.workOperationId===material.current.operation.id),op=released.operations.find(x=>x.id===assignment?.workOperationId);
  if(!f.complete||f.purpose!=='production.startExecution'||f.productionOrderId!==released.productionOrderId||!assignment||!op||op.nodeKey!==f.nodeKey||op.predecessorOperationIds.length||!version(assignment.version))throw Error('本单首道挤压的原安排、工序或前序实际范围未核齐。后续工序另核前序交接。');
  const bridges=released.assignmentResources.filter(r=>r.assignmentId===assignment.id),bookings=released.bookings.filter(b=>b.assignmentId===assignment.id),required=f.policy.requiredResourceIds;
  if(!Array.isArray(required)||!required.length||new Set(required).size!==required.length||bridges.length!==required.length||new Set(bridges.map(x=>x.id)).size!==bridges.length||!same(bridges.map(x=>x.resourceId).sort(),[...required].sort())||bridges.some(r=>!version(r.version)||r.workOperationId!==op.id||!bookings.some(b=>b.id===r.bookingId&&b.resourceId===r.resourceId&&b.assignmentId===r.assignmentId))||bookings.length!==bridges.length)throw Error('设备、模具或实际员工的完整原派工资源片未准确对应，不能只开主机。');
  const existing=s.receipts.filter(r=>r.assignmentId===assignment.id);if(existing.some(r=>r.integrityDigest!==startReceiptDigest(r)||r.holds.length!==r.result.createdHoldCount||r.holds.some(h=>h.assignmentId!==assignment.id||h.executionId!==r.execution.id||h.phaseId!==r.phase.id)))throw Error('原开工、阶段或占用回执不对应，请核原件，不重建执行。');if(existing.length)return {status:'started',receipts:clone(existing),issues:[],assignment:clone(assignment)};
  if(s.scenario==='missing')f.complete=false;
  if(s.scenario==='qualification')f.employee.qualification.state='expired';
  if(s.scenario==='shift')f.employee.shift.state='unassigned';
  if(s.scenario==='mold')f.mold.state='not_arrived';
  if(s.scenario==='placement')f.materialPlacement.state='unknown';
  if(s.scenario==='quality')f.materialPlacement.qualityState='held';
  if(s.scenario==='customer')f.customerEligibility.customerState='restricted';
  if(s.scenario==='period')f.period.state='closed';
  if(s.scenario==='occupied')f.resources[0].liveHolds.push({id:'PLN04-OTHER-LIVE-HOLD',active:true,attributed:false});
  if(s.scenario==='unobserved')f.resources[0].actualState.state='unknown';
  if(s.scenario==='incompleteHolds')f.resources[0].holdsComplete=false;
  if(s.scenario==='stale')f.resources[0].actualState.observedAt='2026-11-02T07:00:00+08:00';
  if(!f.complete)throw Error('当前现场来源未完整返回，不能沿旧排程快照开工。');
  if(f.actor.read!==true||f.actor.recordStart!==true||f.actor.actorId!==accepted.acceptedBy.actorId||f.actor.employeeId!==accepted.acceptedBy.employeeId)throw Error('当前记录岗的读取、开工登记权限或原接单身份不对应。');
  if(f.period.state!=='open'||!version(f.period.version)||!f.customerEligibility.complete||f.customerEligibility.purpose!=='production.startExecution'||f.customerEligibility.customerState!=='eligible'||f.customerEligibility.stockScopeState!=='eligible')throw Error('当前期间或客户、备库开工用途受限，不能沿旧释放批准继续。');
  const at=time(s.startedAt),clock=time(s.clock),observed=time(f.observedAt),until=time(f.validUntil),freshness=Number(f.policy.observationMaxAgeSeconds)*1000;
  if(at===null||clock===null||observed===null||until===null||clock<observed||clock>=until||at>clock||at<time(assignment.start)||at>=time(assignment.end)||f.policy.startWindow!=='within_assignment'||!(freshness>0))throw Error('实际开始、当前来源有效窗或原计划时段不满足，不能倒写或登记未来事实。');
  const e=f.employee;
  if([e.employment.validFrom,e.employment.validUntil,e.shift.start,e.shift.end,e.qualification.validUntil,f.mold.observedAt,f.materialPlacement.observedAt].some(x=>time(x)===null))throw Error('现场时效、班次或资格原时点未知，不能补默认许可。');
  if(e.employment.state!=='eligible'||e.employment.purpose!=='production'||!version(e.employment.headVersion)||!version(e.employment.epoch)||time(e.employment.validFrom)>at||time(e.employment.validUntil)<=at||e.shift.state!=='assigned'||at<time(e.shift.start)||at>=time(e.shift.end)||e.qualification.state!=='qualified'||e.qualification.nodeKey!==op.nodeKey||time(e.qualification.validUntil)<=at||!bridges.some(r=>r.resourceId===e.resourceId))throw Error('实际作业员工的当前任职、班次或挤压资格不满足，请交班组与资格岗处理。');
  const mold=f.mold;
  if(mold.state!=='ready'||!mold.assetId||!mold.locationId||!mold.custodyReceiptId||!mold.evidenceRevisionId||!required.includes(mold.resourceId)||time(mold.observedAt)>clock||clock-time(mold.observedAt)>freshness)throw Error('实体模具尚未真实到位或受领证据过期；计划预约不能证明模具在机。');
  if(!f.custodyBudgetRead.complete||['uses','returns','transfers','reversals'].some(k=>!Array.isArray(f.custodyBudgetRead[k])||f.custodyBudgetRead[k].length))throw Error('材料在手的完整后继预算未齐或已有后续处置，请核实际剩余份额，不沿旧领料量。');
  const placement=f.materialPlacement,issued=material.current,actualMembers=issueState.receipts.flatMap(r=>r.selection);
  if(issueUnits(issued.custodyQuantity)!==issueUnits(f.policy.materialRequiredQuantity))throw Error('本工序需到位'+f.policy.materialRequiredQuantity+'千克，本单当前在手'+issued.custodyQuantity+'千克；请先交仓储补齐本单剩余原料，不能把预留当已到位。');
  if(placement.state!=='ready')throw Error('本单原料的现场到位尚未确认，请交受领员工核实际位置，不能只凭仓储领料回执开工。');
  if(placement.qualityState!=='eligible'||placement.qualityPurpose!=='production')throw Error('本单原料当前生产用途受限，请交质量岗核清后重新读取。');
  if(f.policy.materialAvailability!=='same_operation_confirmed_staging'||issued.productionUseQuantity!=='0'||placement.workOperationId!==op.id||placement.state!=='ready'||placement.qualityPurpose!=='production'||placement.qualityState!=='eligible'||!placement.locationId||!placement.id||!same([...placement.memberIds].sort(),[...actualMembers].sort())||issueState.receipts.some(r=>r.custody.toEmployeeId!==placement.holderEmployeeId||r.custody.toWorkOperationId!==op.id)||time(placement.observedAt)>clock||clock-time(placement.observedAt)>freshness)throw Error('本单材料真实在手、指定保管人、现场到位或当前质量用途未齐；不能只拿预留或领料量证明可开工。');
  if(f.resources.length!==required.length||new Set(f.resources.map(r=>r.id)).size!==required.length||!same(f.resources.map(r=>r.id).sort(),[...required].sort()))throw Error('当前资源现场集合不完整，不能省略模具或人员。');
  for(const r of f.resources){
   const a=r.actualState,rows=released.bookings.filter(b=>b.resourceId===r.id);
   if(r.mode!=='exclusive'||!r.holdsComplete||!r.bookingsComplete||!Array.isArray(r.liveHolds)||!Array.isArray(r.otherBookings)||r.liveHolds.some(h=>h.active)||r.otherBookings.some(b=>time(b.start)<time(assignment.end)&&time(b.end)>at)||rows.some(b=>b.assignmentId!==assignment.id&&time(b.start)<time(assignment.end)&&time(b.end)>at)||r.capabilityState!=='eligible'||time(r.calendar.start)===null||time(r.calendar.end)===null||time(r.calendar.start)>time(assignment.start)||time(r.calendar.end)<time(assignment.end)||a.state!=='idle'||!a.latestObservationId||!version(a.version)||!version(r.constraintsEpoch)||time(a.observedAt)===null||time(a.observedAt)>clock||clock-time(a.observedAt)>freshness)throw Error(r.name+'的当前认知、完整占用、预约、资格或日历不满足；未知不当空闲，旧占用不按预计结束自动清除。');
  }
  const evidence=f.startEvidence;if(!evidence?.complete||evidence.startedAt!==s.startedAt||evidence.workOperationId!==op.id||evidence.actualEmployeeId!==e.id||evidence.recordedBy!==f.actor.actorId||evidence.phaseKind!==f.policy.phaseKind||f.policy.phaseKind!=='setup'||!same([...evidence.observedResourceIds].sort(),[...required].sort()))throw Error('原现场开工证据的时点、员工、工序或资源范围不对应；不能预分配未来回执冒既有证据。');
  if(s.scenario==='changed')f.resources[0].actualState.version=(BigInt(f.resources[0].actualState.version)+1n).toString();
  const source={releaseId:released.releaseId,productionOrderId:released.productionOrderId,assignment:clone(assignment),operationId:op.id,handoffReceiptId:accepted.id,assignmentResources:clone(bridges),bookings:clone(bookings),resources:f.resources,policy:f.policy,startEvidence:clone(evidence),custodyBudgetRead:f.custodyBudgetRead,actor:f.actor,employee:f.employee,mold:f.mold,materialPlacement:f.materialPlacement,custodyReceiptIds:issueState.receipts.map(r=>r.id),custodyEventIds:issueState.receipts.map(r=>r.custody.id),custodyQuantity:issued.custodyQuantity,warehouseQuantity:issued.balance.quantity,customerEligibility:f.customerEligibility,period:f.period,sourceObservedAt:f.observedAt,validUntil:f.validUntil,startedAt:s.startedAt,clock:s.clock};

  return {status:'ready',source,issues:[],localOnly:true};
 }catch(e){return {status:'incomplete',issues:[e.message]};}
}
export function sameOrderStartFrame(context,s){return canonicalInput({read:readSameOrderStart(context,s),reason:s.reason,canRead:s.canRead,canStart:s.canStart});}
export function sameOrderStartReducer(s,a){
 const fail=error=>({...s,error});
 if(a.type==='CURRENT'){
  const change=Object.fromEntries(['canRead','canStart','scenario','clock','startedAt','reason'].filter(k=>k in a).map(k=>[k,a[k]]));
  if(s.pending&&Object.keys(change).some(k=>!['canRead','canStart'].includes(k)))return fail('原开工未知，只能查原编号；不能改时间或上下文重开。');
  return {...s,...change,read:null,ack:false,error:''};
 }
 if(a.type==='ACK')return {...s,ack:!!a.value};
 if(a.type==='QUERY'){
  if(!s.canRead||a.context?.released?.status!=='confirmed'||a.context?.handoff?.canRead!==true||a.context?.issueState?.canRead!==true)return fail('当前无权读取原开工回执或原释放尚未核齐。');
  if(!s.pending)return s;
  return a.completed?{...s,pending:null,read:null,ack:false,error:''}:fail('原开始仍未知，不增加执行或占用。');
 }
 if(s.pending)return fail('原开始结果未知，请只查原编号。');
 const current=readSameOrderStart(a.context,s);
 if(a.type==='READ')return current.status==='ready'?{...s,read:{frame:sameOrderStartFrame(a.context,s),body:clone(current.source)},ack:false,error:''}:fail(current.issues?.join(' ')||'原开始已存在，请核原执行，不重复开始。');
 if(a.type!=='START')return s;
 if(!s.canRead||!s.canStart)return fail('当前记录岗无本次开工读取或登记权限。');
 if(current.status!=='ready')return fail(current.issues?.join(' ')||'本安排已经有原执行，不换键重开。');
 if(!s.read||s.read.frame!==sameOrderStartFrame(a.context,s)||!same(s.read.body,current.source)||!s.ack||!s.reason.trim()||s.reason.length>2000)return fail('请先核本次完整当前原件并确认；版本、实物、权限或说明变化须重新读取。');
 const c=current.source,key='PLN04-START-'+c.assignment.id,executionId=key+'-EXECUTION',phaseId=key+'-PHASE-1';
 const business={businessDate:fixture.businessDate,reason:s.reason.trim(),payload:{assignmentRef:{id:c.assignment.id,expectedVersion:c.assignment.version},actualStates:c.resources.map(r=>({resourceId:r.id,actualStateRef:{id:r.actualState.id,expectedVersion:r.actualState.version}})),actualEmployeeId:c.employee.id,startedAt:s.startedAt,policyRevisionId:c.policy.id,evidenceRevisionId:c.startEvidence.id,initialAssignmentResourceIds:c.assignmentResources.map(r=>r.id),initialPhaseKind:c.policy.phaseKind}};
 const evidence=clone(c.startEvidence);
 const holds=c.resources.map((r,i)=>({id:key+'-HOLD-'+(i+1),version:'1',resourceId:r.id,assignmentId:c.assignment.id,executionId,phaseId,mode:r.mode,quantity:null,uomId:null,active:true,startedAt:s.startedAt,actualEnd:null,assignmentResourceIds:c.assignmentResources.filter(b=>b.resourceId===r.id).map(b=>b.id),bookingIds:c.bookings.filter(b=>b.resourceId===r.id).map(b=>b.id)}));
 const receipt={id:key+'-RECEIPT',key,productionOrderId:c.productionOrderId,releaseId:c.releaseId,assignmentId:c.assignment.id,business,evidence,sourceBefore:clone(c),sourceDigest:hash(c),recordedBy:clone(c.actor),execution:{id:executionId,version:'1',assignmentId:c.assignment.id,actualEmployeeId:c.employee.id,startedAt:s.startedAt,endedAt:null,currentPhaseId:phaseId},phase:{id:phaseId,executionId,kind:c.policy.phaseKind,number:'1',startedAt:s.startedAt,previousPhaseId:null},holds,phaseFacts:holds.map(h=>({id:h.id+'-FACT',kind:'acquire',phaseId,executionId,holdId:h.id,resourceId:h.resourceId,assignmentResourceIds:clone(h.assignmentResourceIds)})),currentResourceStates:c.resources.map(r=>({resourceId:r.id,id:r.actualState.id,beforeVersion:r.actualState.version,version:(BigInt(r.actualState.version)+1n).toString(),state:'occupied',observationId:key+'-OBS-'+r.id,observedAt:s.startedAt,constraintsEpoch:(BigInt(r.constraintsEpoch)+1n).toString()})),result:{executionId,executionVersion:'1',assignmentId:c.assignment.id,createdHoldCount:holds.length,phaseId,customerEligibility:clone(c.customerEligibility)},outbox:[{id:key+'-EVENT',type:'production.executionStarted',executionId,assignmentId:c.assignment.id}],stockTransactions:[],productionUses:[],productionReports:[],payrollFacts:[],localOnly:true};
 receipt.integrityDigest=hash(receipt);
 return {...s,receipts:[...s.receipts,receipt],pending:a.unknown?{key,receiptId:receipt.id,assignmentId:c.assignment.id}:null,read:null,ack:false,error:''};
}

export function startReceiptDigest(receipt){const {integrityDigest,...body}=receipt;return hash(body);}
