// @ts-nocheck — 视觉稿移植（八十五节）
// 2026-12-11 Q78：本单原件的合成 fixture（executionLifecycleReadFixture.json）已下线 —— 真库对应表 0 行，没有真原件可套。
// 读取入口在缺少本批会话原件时即返回「未承接/受限」，不会读到这里；只留最小空壳防误用。
const fixture: any = { actor: {}, employee: {}, events: [], occurredAt: "", productionOrderId: "", businessDate: "" };
export const sameOrderFixtureUnavailable = "现有数据没有本单原件（对应表 0 行）；本页不套合成案例。";

import {projectExecutionLifecycle,lifecycleCanonical as canonical,lifecycleDigest as digest} from './executionLifecycleState';
const clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>canonical(a)===canonical(b),inc=x=>(BigInt(x)+1n).toString();
const time=x=>Number.isFinite(Date.parse(x))?Date.parse(x):null,positive=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
export const lifecycleEvents=Object.entries(fixture.events).map(([key,e])=>({key,label:e.label,kind:e.kind}));
export function initialExecutionLifecycle(){return {eventKey:'production',canRead:true,canWrite:true,scenario:'normal',reason:fixture.events?.production?.reason||'',read:null,ack:false,operations:[],pending:null,error:''};}
export function readExecutionLifecycle(start,s){
 const projected=projectExecutionLifecycle(start,s);if(projected.status!=='ready')return projected;
 try{
  const c=projected.current,f=clone(fixture),event=f.events[s.eventKey];
  if(!event||f.productionOrderId!==c.productionOrderId||f.workOperationId!==start.sourceBefore.operationId||f.actor.actorId!==start.recordedBy.actorId||f.employee.id!==c.execution.actualEmployeeId)throw Error('本单现场职责、实际员工或工序与原执行不对应。');
  if(s.operations.some(r=>r.eventKey===s.eventKey))throw Error('这项原现场事实已经登记，请核原回执，不换编号再做。');
  if(s.scenario==='missing')f.complete=false;
  if(s.scenario==='permission')f.actor.recordFacts=false;
  if(s.scenario==='inactive'){f.employee.state='inactive';f.employee.qualification='expired';}
  if(s.scenario==='quality')f.qualityPurpose.state='held';
  if(s.scenario==='period')f.period.state='closed';
  if(s.scenario==='otherHold')f.predicates.otherHolds.push({resourceId:f.employee.resourceId,id:'PLN05-OTHER-HOLD',active:true});
  if(s.scenario==='incomplete')f.predicates.otherHoldsComplete=false;
  if(s.scenario==='evidence')event.evidence.complete=false;
  if(s.scenario==='clearEvidence'&&event.clearEvidence)event.clearEvidence.complete=false;
  if(!f.complete||!f.predicates.otherHoldsComplete||!Array.isArray(f.predicates.otherHolds)||!f.predicates.otherBookingsComplete||!Array.isArray(f.predicates.otherBookings))throw Error('完整现场占用或来源未齐，不能把缺读按空集办理。');
  if(!f.actor.recordFacts||!s.canWrite||f.period.state!=='open'||!positive(f.period.version))throw Error('当前记录权限或业务期间不满足，请交现场授权或期间责任岗处理。');
  const at=time(event.occurredAt),clock=time(event.recordedAt),valid=time(event.validUntil),last=time(c.execution.endedAt||c.phase.startedAt);
  if(at===null||clock===null||valid===null||at>clock||clock>=valid||at<=last||s.scenario==='expired')throw Error('真实发生时点、先后关系或来源有效窗不满足，不能倒写原阶段。');
  if(!event.evidence?.complete||event.evidence.occurredAt!==event.occurredAt||event.evidence.workOperationId!==f.workOperationId||event.evidence.actualEmployeeId!==c.execution.actualEmployeeId||event.evidence.actorId!==f.actor.actorId||event.evidence.kind!==event.kind)throw Error('本次现场原证据不覆盖实际员工、工序、时点和动作；不预造未来回执作证。');
  const active=c.holds.filter(h=>h.active),required=event.phaseKind==='hold'?f.policy.holdResources:f.policy.productionResources;
  let continued=[],cleared=[],acquired=[],targetHold=null,targetResource=null;
  if(event.kind==='phase'){
   if(c.execution.endedAt)throw Error('原执行已经实际结束，不能再切阶段。');
   if(event.phaseKind===c.phase.kind)throw Error('与原当前阶段相同，不制造一笔空阶段。');
   if((s.eventKey==='production'&&c.phase.kind!=='setup')||(s.eventKey==='pause'&&c.phase.kind!=='production')||(s.eventKey==='resume'&&c.phase.kind!=='hold'))throw Error('本次阶段原证据不对应当前阶段，先核原阶段与先后事实。');
   if(!Array.isArray(required)||new Set(required).size!==required.length)throw Error('新阶段的完整应占用政策未齐。');
   for(const h of active){if(required.includes(h.resourceId))continued.push(h);else cleared.push(h);}
   if(cleared.length&&(!f.actor.clear||f.policy.clearApproval!=='not_required_for_this_witnessed_same_site_scope'))throw Error('本次实际清空权限或审批政策未满足，不能随阶段切换释放员工。');
   if(cleared.length&&(s.eventKey!=='pause'||cleared.some(h=>h.resourceId!==f.employee.resourceId)||!event.clearEvidence?.complete||event.clearEvidence.resourceId!==f.employee.resourceId||event.clearEvidence.occurredAt!==event.occurredAt))throw Error('员工离开需真实清空证据；不能因新阶段不用人员就自动释放。');
   acquired=start.sourceBefore.assignmentResources.filter(r=>required.includes(r.resourceId)&&!continued.some(h=>h.resourceId===r.resourceId));
   if(!same([...new Set([...continued.map(h=>h.resourceId),...acquired.map(r=>r.resourceId)])].sort(),[...required].sort()))throw Error('新阶段设备、模具与人员原资源片未完整覆盖。');
   if(event.phaseKind==='production'){
    if(!f.actor.admitProduction||f.employee.state!=='eligible'||f.employee.qualification!=='qualified'||time(f.employee.shiftStart)===null||time(f.employee.shiftEnd)===null||time(f.employee.shiftStart)>at||time(f.employee.shiftEnd)<=at||!f.qualityPurpose.complete||f.qualityPurpose.state!=='eligible'||f.qualityPurpose.purpose!=='production')throw Error('进入新生产阶段需当前员工、班次及材料用途许可；记录暂停、结束和清空另按真实事实办理。');
    if(!f.predicates.custodyBudgetComplete||['useEvents','returnEvents','transfers'].some(k=>!Array.isArray(f.predicates[k])||f.predicates[k].length))throw Error('材料在手后继预算未齐或已变化，不能沿旧320千克直接准入新作业。');
    for(const id of required){const state=c.resourceStates.find(r=>r.resourceId===id),master=f.resourceMasters.find(r=>r.id===id),own=continued.some(h=>h.resourceId===id);if(!state||!positive(state.version)||!master?.currentEligible||master.mode!=='exclusive'||f.predicates.otherHolds.some(h=>h.active&&h.resourceId===id)||f.predicates.otherBookings.some(b=>b.resourceId===id&&time(b.start)<=at&&time(b.end)>at))throw Error('新生产所需资源被占用、资格或完整容量不满足。');if(!own&&(state.state!=='idle'||clock-time(state.observedAt)>Number(f.policy.observationMaxAgeSeconds)*1000))throw Error('员工原占用清空后认知仍未知；先记录实际返回后的完整空闲观察，再重新取得占用。');}
   }
  }else if(event.kind==='finish'){
   if(c.execution.endedAt)throw Error('原执行已有实际结束，不能重复结束。');
  }else if(event.kind==='clear'){
   if(!c.execution.endedAt)throw Error('本例逐项清空按实际结束后的原证据办理；运行中清空须核另一份阶段/清空政策，不能删掉正在使用的设备。');
   if(!f.actor.clear||f.policy.clearApproval!=='not_required_for_this_witnessed_same_site_scope')throw Error('当前无原占用清空权限。');
   targetHold=active.find(h=>h.resourceId===event.resourceId);targetResource=c.resourceStates.find(r=>r.resourceId===event.resourceId);
   if(!targetHold||event.evidence.resourceId!==targetHold.resourceId||!targetResource||at<=time(targetHold.startedAt)||!positive(targetHold.version)||!f.resourceMasters.some(r=>r.id===event.resourceId&&positive(r.version)))throw Error('本项真实原占用、当前资源版本或实际清空证据不对应。');
  }else if(event.kind==='observe'){
   targetResource=c.resourceStates.find(r=>r.resourceId===event.resourceId);
   if(c.execution.endedAt||!f.actor.observe||!targetResource||event.resourceId!==f.employee.resourceId||event.evidence.observedState!=='idle'||c.phase.kind!=='hold'||active.some(h=>h.resourceId===event.resourceId)||f.predicates.otherHolds.some(h=>h.active&&h.resourceId===event.resourceId)||at<=time(targetResource.observedAt))throw Error('员工空闲观察必须晚于原清空，完整集合无活跃占用；不能覆盖仍在用的资源。');
  }else throw Error('本次实际动作未识别。');
  if(s.scenario==='omitHold')continued=continued.slice(1);
  if(s.scenario==='wrongBridge'&&acquired.length)acquired[0]={...acquired[0],assignmentId:'OTHER'};
  if(event.kind==='phase'&&(new Set([...continued,...cleared].map(h=>h.id)).size!==active.length||continued.length+cleared.length!==active.length||acquired.some(r=>r.assignmentId!==c.assignmentId)))throw Error('全部原活跃占用必须继续或有据清空恰一；不能漏模具、员工或串别单资源片。');
  const source={baseStartReceiptId:start.id,baseStartDigest:start.integrityDigest,current:clone(c),event,actor:f.actor,employee:f.employee,resourceMasters:f.resourceMasters,predicates:f.predicates,policy:f.policy,period:f.period,qualityPurpose:f.qualityPurpose,continued:clone(continued),cleared:clone(cleared),acquired:clone(acquired),targetHold:clone(targetHold),targetResource:clone(targetResource)};
  if(s.scenario==='changed')throw Error('原执行当前版本已变化，请核准确原件后重读，不能借旧阶段继续。');
  return {status:'ready',source,issues:[],current:c,lastReceiptDigest:projected.lastReceiptDigest};
 }catch(e){return {status:'incomplete',issues:[e.message],current:projected.current};}
}
export function lifecycleFrame(start,s){return canonical({read:readExecutionLifecycle(start,s),reason:s.reason,canRead:s.canRead,canWrite:s.canWrite});}
function stateFact(c,resourceId,key,at,state){const r=c.resourceStates.find(x=>x.resourceId===resourceId);r.version=inc(r.version);r.constraintsEpoch=inc(r.constraintsEpoch);r.state=state;r.observationId=key+'-OBS-'+resourceId;r.observedAt=at;return clone(r);}
function clearHold(c,h,key,at,evidenceId){h.active=false;h.phaseId=c.phase.id;h.version=inc(h.version);h.actualEnd=at;const resolution={id:key+'-CLEAR-'+h.id,holdId:h.id,clearedAt:at,evidenceRevisionId:evidenceId};c.resolutions.push(resolution);const fact={id:key+'-FACT-'+h.id,kind:'clear',executionId:c.execution.id,phaseId:c.phase.id,holdId:h.id,resourceId:h.resourceId,mode:h.mode,quantity:h.quantity,uomId:h.uomId,resolutionId:resolution.id,occurredAt:at,assignmentResourceIds:clone(h.assignmentResourceIds)};c.facts.push(fact);h.currentPhaseFactId=fact.id;stateFact(c,h.resourceId,key,at,'unknown');return {resolution,fact};}
export function suggestNextLifecycle(s,start){
 if(s.pending)return s;const view=projectExecutionLifecycle(start,s);if(view.status!=='ready')return s;const c=view.current,active=c.holds.filter(h=>h.active);let key=s.eventKey;
 if(c.execution.endedAt){key=Object.entries(fixture.events).find(([,e])=>e.kind==='clear'&&active.some(h=>h.resourceId===e.resourceId))?.[0]||key;}
 else if(c.phase.kind==='setup')key='production';
 else if(c.phase.kind==='hold')key=c.resourceStates.find(r=>r.resourceId===fixture.employee.resourceId)?.state==='idle'?'resume':'observeWorker';
 else key=s.operations.some(r=>r.eventKey==='resume')?'finish':'pause';
 return {...s,eventKey:key,reason:fixture.events?.[key]?.reason||'',read:null,ack:false};
}
export function executionLifecycleReducer(s,a){
 const fail=error=>({...s,error});
 if(a.type==='CURRENT'){if(s.pending&&Object.keys(a).some(k=>!['type','canRead','canWrite','start'].includes(k)))return fail('原阶段或清空结果未知，不能换动作、时点或条件重办。');return {...s,...Object.fromEntries(['canRead','canWrite','scenario','reason'].filter(k=>k in a).map(k=>[k,a[k]])),read:null,ack:false,error:''};}
 if(a.type==='SELECT'){if(s.pending)return fail('先核原未知结果，不切换动作另做。');const e=fixture.events[a.key];return e?{...s,eventKey:a.key,reason:e.reason,read:null,ack:false,error:''}:s;}
 if(a.type==='ACK')return {...s,ack:!!a.value};
 if(a.type==='QUERY'){if(!s.canRead||!a.start)return fail('当前无权读取本单原办理回执。');if(!s.pending)return s;if(a.start.id!==s.pending.baseStartReceiptId)return fail('原查询编号不属于当前这份执行，不清除原未知状态。');return a.completed?suggestNextLifecycle({...s,pending:null,read:null,ack:false,error:''},a.start):fail('原结果仍未知，保留原编号，不再登记同一事实。');}
 if(s.pending)return fail('原结果未知，只查原编号。');
 const read=readExecutionLifecycle(a.start,s);
 if(a.type==='READ')return read.status==='ready'?{...s,read:{frame:lifecycleFrame(a.start,s),source:clone(read.source)},ack:false,error:''}:fail(read.issues?.join(' ')||'原件未齐。');
 if(a.type!=='COMMIT')return s;
 if(read.status!=='ready'||!s.read||s.read.frame!==lifecycleFrame(a.start,s)||!same(s.read.source,read.source)||!s.ack||!s.reason.trim()||s.reason.length>2000)return fail(read.issues?.join(' ')||'本次范围、原版本、权限或说明已变化，请重核完整原件并确认。');
 const src=read.source,c=clone(src.current),e=src.event,key='PLN05-'+c.execution.id+'-'+s.eventKey,beforeDigest=digest(read.current),ref=x=>({id:x.id,expectedVersion:x.version}),base={policyRevisionId:src.policy.phaseRevisionId,evidenceRevisionId:e.evidence.id};let payload,result,effects={};
 if(e.kind==='phase'){
  payload={executionRef:ref(c.execution),currentPhaseId:c.phase.id,phaseKind:e.phaseKind,occurredAt:e.occurredAt,continueHolds:src.continued.map(h=>({holdRef:ref(h),mode:h.mode,purpose:e.phaseKind,assignmentResourceIds:clone(h.assignmentResourceIds)})),clearHolds:src.cleared.map(h=>({holdRef:ref(h),evidenceRevisionId:e.clearEvidence.id})),acquireAssignmentResourceIds:src.acquired.map(r=>r.id),actualStates:c.resourceStates.map(r=>({resourceId:r.resourceId,actualStateRef:ref(r)})),...base};
  const old=c.phase,newPhase={id:key+'-PHASE',executionId:c.execution.id,kind:e.phaseKind,number:inc(old.number),startedAt:e.occurredAt,previousPhaseId:old.id};c.phaseEnds.push({id:key+'-PHASE-END',phaseId:old.id,executionId:c.execution.id,endKind:'transition',endedAt:e.occurredAt,nextPhaseId:newPhase.id});c.phase=newPhase;c.phases.push(clone(newPhase));c.execution.version=inc(c.execution.version);c.execution.currentPhaseId=newPhase.id;
  for(const oldHold of src.cleared){const h=c.holds.find(x=>x.id===oldHold.id);clearHold(c,h,key,e.occurredAt,e.clearEvidence.id);}
  for(const oldHold of src.continued){const h=c.holds.find(x=>x.id===oldHold.id),fact={id:key+'-RETAIN-'+h.id,kind:'retain',executionId:c.execution.id,phaseId:newPhase.id,holdId:h.id,resourceId:h.resourceId,mode:h.mode,quantity:h.quantity,uomId:h.uomId,purpose:e.phaseKind,assignmentResourceIds:clone(h.assignmentResourceIds),occurredAt:e.occurredAt};h.version=inc(h.version);h.phaseId=newPhase.id;h.purpose=e.phaseKind;h.currentPhaseFactId=fact.id;c.facts.push(fact);stateFact(c,h.resourceId,key,e.occurredAt,'occupied');}
  for(const bridge of src.acquired){const h={id:key+'-HOLD-'+bridge.resourceId,version:'1',resourceId:bridge.resourceId,assignmentId:c.assignmentId,executionId:c.execution.id,phaseId:newPhase.id,mode:'exclusive',quantity:null,uomId:null,active:true,startedAt:e.occurredAt,actualEnd:null,purpose:e.phaseKind,assignmentResourceIds:[bridge.id],bookingIds:[bridge.bookingId]},fact={id:key+'-ACQUIRE-'+bridge.resourceId,kind:'acquire',phaseId:newPhase.id,executionId:c.execution.id,resourceId:bridge.resourceId,holdId:h.id,assignmentResourceIds:[bridge.id],occurredAt:e.occurredAt};h.currentPhaseFactId=fact.id;c.holds.push(h);c.facts.push(fact);stateFact(c,h.resourceId,key,e.occurredAt,'occupied');}
  result={executionId:c.execution.id,executionVersion:c.execution.version,previousPhaseId:old.id,phaseId:newPhase.id,continuedHoldCount:src.continued.length,clearedHoldCount:src.cleared.length,acquiredHoldCount:src.acquired.length};
 }else if(e.kind==='finish'){
  payload={executionRef:ref(c.execution),endKind:'finished',endedAt:e.occurredAt,policyRevisionId:src.policy.finishRevisionId,evidenceRevisionId:e.evidence.id,currentPhaseId:c.phase.id};const end={id:key+'-END',executionId:c.execution.id,endedAt:e.occurredAt,kind:'finished',actualEmployeeId:c.execution.actualEmployeeId};c.executionEnd=end;c.execution.endedAt=e.occurredAt;c.execution.version=inc(c.execution.version);c.phaseEnds.push({id:key+'-PHASE-END',phaseId:c.phase.id,executionId:c.execution.id,endKind:'execution_end',executionEndId:end.id,endedAt:e.occurredAt});result={executionId:c.execution.id,executionVersion:c.execution.version,executionEndId:end.id,phaseEndId:key+'-PHASE-END',activeHoldCount:c.holds.filter(h=>h.active).length};
 }else if(e.kind==='clear'){
  const h=c.holds.find(x=>x.id===src.targetHold.id),r=c.resourceStates.find(x=>x.resourceId===h.resourceId),master=src.resourceMasters.find(x=>x.id===h.resourceId);payload={holdRef:ref(h),resourceRef:ref(master),actualStateRef:ref(r),clearedAt:e.occurredAt,policyRevisionId:src.policy.clearRevisionId,evidenceRevisionId:e.evidence.id};effects=clearHold(c,h,key,e.occurredAt,e.evidence.id);result={holdId:h.id,resolutionId:effects.resolution.id,resourceId:h.resourceId,actualState:'unknown',activeHoldCount:c.holds.filter(x=>x.active).length};
 }else{
  const r=c.resourceStates.find(x=>x.resourceId===e.resourceId),master=src.resourceMasters.find(x=>x.id===e.resourceId);payload={resourceRef:ref(master),actualStateRef:ref(r),observedState:'idle',observedAt:e.occurredAt,evidenceRevisionId:e.evidence.id,policyRevisionId:src.policy.observeRevisionId,liveHolds:[],unattributedHolds:[]};const after=stateFact(c,r.resourceId,key,e.occurredAt,'idle');result={resourceId:r.resourceId,observationId:after.observationId,actualState:'idle',actualStateVersion:after.version,createdHoldCount:0};
 }
 const commandCode={phase:'production.changeExecutionPhase',finish:'production.finishExecution',clear:'resource.clearActualHold',observe:'resource.recordActualObservation'}[e.kind],receipt={id:key+'-RECEIPT',key,eventKey:s.eventKey,commandCode,baseStartReceiptId:a.start.id,baseStartDigest:a.start.integrityDigest,previousReceiptDigest:read.lastReceiptDigest,beforeDigest,business:{businessDate:'2026-11-02',reason:s.reason.trim(),payload},sourceBefore:clone(src),after:clone(c),result,effects,outbox:[{id:key+'-EVENT',type:commandCode,executionId:c.execution.id}],stockTransactions:[],productionUses:[],productionReports:[],payrollFacts:[],localOnly:true};receipt.integrityDigest=digest(receipt);
 return suggestNextLifecycle({...s,operations:[...s.operations,receipt],pending:a.unknown?{key,receiptId:receipt.id,baseStartReceiptId:a.start.id}:null,read:null,ack:false,error:''},a.start);
}
