// @ts-nocheck — 视觉稿移植（九十四节）
import { readActualRecoveryAssignments, canonical, digest } from './recoveryPlanningModel';
import { isCalendarDate, isOffsetDateTime } from '../../../components/visualShared/calendarTime';
const copy=x=>structuredClone(x), employeeId='DEMO-EMPLOYEE-LIN', actorId='DEMO-USER-SHOP-RECORDER';
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const version=v=>typeof v==='string'&&/^[1-9]\d*$/.test(v)&&BigInt(v)<=9223372036854775807n;
export async function initialRecoveryExecution(planning) {
  const assignments=readActualRecoveryAssignments(planning),a=assignments[0];
  assert(assignments.length===2&&a.quantity==='3'&&assignments[1].quantity==='2','本案新安排集合不完整。');
  assert(a.resources.length===3&&a.resources.every(r=>r.purpose==='setup'&&r.mode==='exclusive')&&new Set(a.resources.map(r=>r.role)).size===3,'本指定原件仅对应三个完整独占准备片；其它资源模式或首次阶段须其真实原件。');
  const sources={
    id:'DEMO-RECOVERY5-SHOP-CURRENT-SOURCE-R2',assignmentId:a.id,assignmentVersion:a.version,
    clock:'2026-10-27T00:05:00Z',observedAt:'2026-10-26T23:59:00Z',
    actor:{id:actorId,employeeId:null,authorityId:'DEMO-RECOVERY5-RECORD-AUTH-R1',purpose:'record_actual_start',allowed:true,validFrom:'2026-10-26T23:30:00Z',validTo:'2026-10-27T01:30:00Z'},
    legalScope:{id:'DEMO-RECOVERY5-ORDER-LEGAL-SCOPE-R1',productionOrderId:planning.freeze.inputTask.production_order_id,legalEntityId:'DEMO-RECOVERY5-LEGAL-ENTITY',siteId:'DEMO-SITE-A',workOperationId:a.workOperationId,source:'explicit_order_and_work_scope_not_inferred_from_site'},
    personResource:{id:a.resources.find(r=>r.role==='person')?.resource_id,resourceVersion:'4',kind:'person',employee_id:employeeId,sourceRecordId:'DEMO-RECOVERY5-PERSON-RESOURCE-R3'},
    resourceHeaders:a.resources.map((r,i)=>({id:r.resource_id,version:'4',kind:r.role==='person'?'person':r.role==='mold'?'mold':'equipment',employee_id:r.role==='person'?employeeId:null,mode:'exclusive',calendarRevisionId:'DEMO-RECOVERY5-SHOP-CURRENT-CALENDAR-'+(i+1),calendarComplete:true,onShift:true,workOperationId:a.workOperationId,observedAt:'2026-10-26T23:59:00Z'})),
    employment:{id:'DEMO-RECOVERY5-LIN-EMPLOYMENT-R4',employeeId,legalEntityId:'DEMO-RECOVERY5-LEGAL-ENTITY',siteId:'DEMO-SITE-A',workOperationId:a.workOperationId,validFrom:'2026-10-26T23:30:00Z',validTo:'2026-10-27T01:30:00Z',complete:true,qualificationId:'DEMO-RECOVERY5-LIN-CG60-QUAL-R6',qualified:true},
    resourceQualifications:a.resources.map((r,i)=>({id:'DEMO-RECOVERY5-CURRENT-RESOURCE-QUAL-'+(i+1),resourceId:r.resource_id,workOperationId:a.workOperationId,validFrom:'2026-10-26T23:30:00Z',validTo:'2026-10-27T01:30:00Z',qualified:true,complete:true})),
    bookingSet:{id:'DEMO-RECOVERY5-ALL-CURRENT-BOOKINGS',complete:true,items:assignments.flatMap(x=>x.resources.map(r=>({bookingId:r.bookingId,version:r.bookingVersion,state:r.bookingState,resourceId:r.resource_id,assignmentId:x.id,assignmentResourceId:r.assignmentResourceId,startsAt:x.startsAt,endsAt:x.endsAt})))},
    policy:{id:'DEMO-RECOVERY5-START-POLICY-R5',phase:'setup',freshnessSeconds:600,scope:'only_this_named_synthetic_case',materialAdmission:'reserved_for_setup_only',startWindowRequired:true},
    evidence:{id:'DEMO-RECOVERY5-ACTUAL-START-EVIDENCE-1',assignmentId:a.id,actualEmployeeId:employeeId,startedAt:'2026-10-27T00:00:00Z',initialAssignmentResourceIds:a.resources.map(r=>r.assignmentResourceId),witnessId:'DEMO-RECOVERY5-INDEPENDENT-SHIFT-RECORD',recordedAt:'2026-10-27T00:02:00Z'},
    customer:{id:'DEMO-RECOVERY5-CURRENT-CUSTOMER-USE-R4',applicationId:'DEMO-RECOVERY5-CURRENT-CUSTOMER-APPLICATION',eligible:true,complete:true,workOperationId:a.workOperationId,observedAt:'2026-10-26T23:59:00Z'},
    material:{id:'DEMO-RECOVERY5-SETUP-MATERIAL-CHECK-R1',assignmentId:a.id,reservationId:a.material.reservationId,reserved:a.material.quantity,fulfilled:'0',stock:'100',otherReserved:'20',currentReservationTotal:'10',uomId:a.material.uom_id,policyRevisionId:'DEMO-RECOVERY5-START-POLICY-R5',admission:'reserved_for_setup_only',complete:true},
  };
  const states=a.resources.map((r,i)=>({resourceId:r.resource_id,assignmentResourceId:r.assignmentResourceId,bookingId:r.bookingId,bookingVersion:r.bookingVersion,
    id:'DEMO-RECOVERY5-SHOP-ACTUAL-STATE-'+(i+1),version:'9',state:'idle',observationId:'DEMO-RECOVERY5-SHOP-IDLE-OBS-'+(i+1),observedAt:sources.observedAt,
    complete:true,holds:[],holdSetId:'DEMO-RECOVERY5-SHOP-HOLD-SET-'+(i+1),constraintsEpoch:'20'}));
  const value={assignmentId:a.id,sources,states};
  return {selected:a.id,role:'recorder',access:true,clock:sources.clock,sourceArchive:copy(value),sourceDigest:await digest(value),sources,states,
    form:{businessDate:'2026-10-27',reason:'据本案实际准备开始证据登记首3支换模准备',startedAt:sources.evidence.startedAt,actualEmployeeId:employeeId,initialPhaseKind:'setup',initialAssignmentResourceIds:a.resources.map(r=>r.assignmentResourceId)},
    executions:{},events:[],unknown:null,error:''};
}
export function startRecoveryBusiness(planning,site) {
  const a=readActualRecoveryAssignments(planning).find(x=>x.id===site.selected);
  assert(a,'本次实际新安排不存在或当前不可读取。');
  return {businessDate:site.form.businessDate,reason:site.form.reason,payload:{assignmentRef:{id:a.id,expectedVersion:a.version},
    actualStates:site.states.map(x=>({resourceId:x.resourceId,actualStateRef:{id:x.id,expectedVersion:x.version}})),actualEmployeeId:site.form.actualEmployeeId,startedAt:site.form.startedAt,
    policyRevisionId:site.sources.policy.id,evidenceRevisionId:site.sources.evidence.id,initialAssignmentResourceIds:site.form.initialAssignmentResourceIds,initialPhaseKind:site.form.initialPhaseKind}};
}
export async function recoveryExecutionCommand(planning,command) {
  const p=copy(planning),s=p.onsite;
  try{
    assert(s&&s.access&&p.current.access,'当前用途不可读取或办理；保原记录，不展示原件。');
    const assignments=readActualRecoveryAssignments(p),a=assignments.find(x=>x.id===s.selected);
    assert(a,'本任务实际新安排定位不成立，不读取其它DEMO任务。');
    if(command==='query'){
      assert(s.unknown,'没有可核的原未知开始提交。');
      const pending=s.unknown,e=s.events.find(x=>x.key===pending.key);
      assert(e&&e.command==='production.startExecution'&&pending.command===e.command&&e.assignmentId===pending.assignmentId&&await digest(e.input)===pending.inputDigest&&await digest({input:e.input,result:e.result,postReadProjection:e.postReadProjection,sourceUsed:e.sourceUsed})===pending.receiptDigest,'原开始编号、输入或冻结回执档案不一致，保unknown，不换键重做。');
      s.unknown=null;s.error='';return p;
    }
    assert(command==='start'||command==='startUnknown','未知本地步骤。');
    assert(!s.unknown,'原开始结果未知，仅查原提交，不换键开始。');
    assert(s.role==='recorder','本步由当前有权现场记录岗登记，实际作业人与记录账号分别核。');
    assert(!s.executions[a.id],'该安排已有实际执行，原结果保留，不再次开始。');
    assert(version(a.version),'实际安排版本未齐或不符合正数CAS范围。');
    assert(isCalendarDate(s.form.businessDate)&&s.form.businessDate==='2026-10-27'&&s.form.reason.trim()&&s.form.reason.length<=2000,'请填写本例合法业务日期和2000字以内原因。');
    assert(isOffsetDateTime(s.form.startedAt)&&isOffsetDateTime(s.clock)&&Date.parse(s.form.startedAt)<=Date.parse(s.clock),'实际开始不得是未来或无效时刻。');
    assert(Date.parse(s.form.startedAt)>=Date.parse(a.startsAt)&&Date.parse(s.form.startedAt)<Date.parse(a.endsAt),'实际开始不在本案政策准用的本项计划片范围。');
    assert(s.sources.actor.id===actorId&&s.sources.actor.allowed&&s.sources.actor.purpose==='record_actual_start'&&Date.parse(s.sources.actor.validFrom)<=Date.parse(s.clock)&&Date.parse(s.clock)<Date.parse(s.sources.actor.validTo),'当前记录人用途授权未齐或已到期。');
    assert(s.sources.legalScope.productionOrderId===p.freeze.inputTask.production_order_id&&s.sources.legalScope.workOperationId===a.workOperationId,'法人/订单/工序范围缺源，不能从site自由推法人。');
    assert(s.sources.employment.employeeId===s.form.actualEmployeeId&&s.sources.personResource.employee_id===s.form.actualEmployeeId&&s.sources.personResource.id===a.resources.find(r=>r.role==='person')?.resource_id&&s.sources.personResource.kind==='person','实际员工与本案人员资源/任职原件不同，不用记录账号或资源ID代员工ID。');
    const emp=s.sources.employment,t=Date.parse(s.form.startedAt);
    assert(emp.complete&&emp.qualified&&emp.qualificationId&&emp.legalEntityId===s.sources.legalScope.legalEntityId&&emp.siteId===s.sources.legalScope.siteId&&emp.workOperationId===a.workOperationId&&Date.parse(emp.validFrom)<=t&&Date.parse(a.endsAt)<=Date.parse(emp.validTo),'本次实际人的任职/资格/法人/工序/首次有限资源窗口不齐，不能开始新工作。');
    assert(s.sources.bookingSet.complete&&s.sources.bookingSet.items.length===assignments.reduce((n,x)=>n+x.resources.length,0),'当前全部预约范围不完整，不能按局部列表判空闲。');
    const bookings=s.sources.bookingSet.items;
    assert(new Set(bookings.map(x=>x.bookingId)).size===bookings.length,'当前预约集合含重复身份，不能以同数量替代漏读项。');
    for(const task of assignments)for(const r of task.resources){const b=bookings.find(x=>x.bookingId===r.bookingId);
      assert(b&&b.version===r.bookingVersion&&b.state==='confirmed'&&b.assignmentId===task.id&&b.assignmentResourceId===r.assignmentResourceId&&b.resourceId===r.resource_id&&b.startsAt===task.startsAt&&b.endsAt===task.endsAt,'当前预约的任务、资源桥、版本、状态或原时段已变化，不能借原计划片开始。');}
    assert(s.states.length===a.resources.length&&new Set(s.states.map(x=>x.resourceId)).size===a.resources.length,'本项首次应占用的全部资源未完整读取。');
    assert(canonical([...s.form.initialAssignmentResourceIds].sort())===canonical(a.resources.map(r=>r.assignmentResourceId).sort()),'首次资源片集合不完整或含另一安排，不能删模具或人员继续。');
    for(const r of a.resources){const x=s.states.find(x=>x.resourceId===r.resource_id);assert(x&&x.complete&&version(x.version)&&version(x.constraintsEpoch)&&version(x.bookingVersion)&&x.assignmentResourceId===r.assignmentResourceId&&x.bookingId===r.bookingId&&x.bookingVersion===r.bookingVersion,'当前资源、正式桥、有效版本和预约源不匹配。');
      const head=s.sources.resourceHeaders.find(h=>h.id===r.resource_id);assert(head&&version(head.version)&&head.mode===r.mode&&r.mode==='exclusive'&&r.purpose==='setup'&&head.calendarComplete&&head.onShift&&head.workOperationId===a.workOperationId&&head.kind===(r.role==='person'?'person':r.role==='mold'?'mold':'equipment'),'当前资源头、模式、日历班次或工序范围未齐，不能把旧冻结能力当今天许可。');
      if(r.role==='person')assert(head.version===s.sources.personResource.resourceVersion&&head.employee_id===s.form.actualEmployeeId,'人员资源当前真实头版本或employee映射不同，不能沿独立别名继续。');
      const qualification=s.sources.resourceQualifications.find(q=>q.resourceId===r.resource_id);assert(qualification?.complete&&qualification.qualified&&qualification.workOperationId===a.workOperationId&&Date.parse(qualification.validFrom)<=t&&Date.parse(a.endsAt)<=Date.parse(qualification.validTo),'本项机台、模具或人员资源资格未覆盖实际首次范围。');
      assert(x.state==='idle'&&x.holds.length===0,'本案当前资源未知或已有实际占用；预约或预计结束不证明空闲。');
      assert(isOffsetDateTime(x.observedAt)&&Date.parse(x.observedAt)<=t&&Date.parse(s.clock)-Date.parse(x.observedAt)<=s.sources.policy.freshnessSeconds*1000,'当前独立观察已过期/未来或晚于实际开始，不能借旧冻结idle。');}
    assert(s.sources.customer.complete&&s.sources.customer.eligible&&s.sources.customer.workOperationId===a.workOperationId,'今日客户用途未齐，原release归档不代当前许可。');
    assert(s.sources.material.complete&&s.sources.material.assignmentId===a.id&&s.sources.material.reservationId===a.material.reservationId&&s.sources.material.reserved===a.material.quantity&&s.sources.material.fulfilled===a.material.fulfilled&&s.sources.material.uomId===a.material.uom_id&&s.sources.material.policyRevisionId===s.sources.policy.id&&s.sources.material.admission==='reserved_for_setup_only'&&BigInt(s.sources.material.stock)>=BigInt(s.sources.material.currentReservationTotal)+BigInt(s.sources.material.otherReserved),'本案准备阶段材料政策/实际预留及当前完整预算来源不齐，不伪领料或耗用。');
    assert(s.form.initialPhaseKind==='setup'&&s.sources.policy.phase==='setup'&&s.sources.policy.id===p.freeze.sources.policies.start&&s.sources.policy.freshnessSeconds===600&&s.sources.policy.materialAdmission==='reserved_for_setup_only'&&s.sources.policy.startWindowRequired===true,'本例仅准本案固定政策的首次准备阶段，不能改同ID规则或直接借它开生产。');
    const proof=s.sources.evidence;
    assert(proof.id==='DEMO-RECOVERY5-ACTUAL-START-EVIDENCE-1'&&proof.witnessId==='DEMO-RECOVERY5-INDEPENDENT-SHIFT-RECORD'&&isOffsetDateTime(proof.recordedAt)&&Date.parse(proof.recordedAt)>=t&&Date.parse(proof.recordedAt)<=Date.parse(s.clock)&&proof.assignmentId===a.id&&proof.actualEmployeeId===s.form.actualEmployeeId&&Date.parse(proof.startedAt)===t&&canonical(proof.initialAssignmentResourceIds)===canonical(s.form.initialAssignmentResourceIds),'原开始事实证据与实际安排/人/时刻/完整集合不符，勾选不生成证据。');
    assert(await digest(s.sourceArchive)===s.sourceDigest&&canonical(s.sourceArchive.sources)===canonical(s.sources)&&canonical(s.sourceArchive.states)===canonical(s.states),'本案独立当前来源或完整范围已变化，须取得新的真实原件，不沿原档案直接开始。');
    const input=startRecoveryBusiness(p,s),n=s.events.length+1,executionId='DEMO-RECOVERY5-ACTUAL-EXECUTION-'+n,phaseId='DEMO-RECOVERY5-ACTUAL-PHASE-'+n;
    const holds=a.resources.map((r,i)=>({id:`DEMO-RECOVERY5-ACTUAL-HOLD-${n}-${i+1}`,resourceId:r.resource_id,assignmentId:a.id,assignmentResourceId:r.assignmentResourceId,bookingId:r.bookingId,executionId,phaseId,status:'active',purpose:'setup',mode:'exclusive',quantity:null,uomId:null,startedAt:s.form.startedAt}));
    const observations=s.states.map((x,i)=>({id:`DEMO-RECOVERY5-ACTUAL-START-OBS-${n}-${i+1}`,resourceId:x.resourceId,state:'occupied',observedAt:s.form.startedAt,executionId,holdId:holds.find(h=>h.resourceId===x.resourceId).id}));
    const currentStates=s.states.map(x=>({...x,version:(BigInt(x.version)+1n).toString(),state:'occupied',observationId:observations.find(o=>o.resourceId===x.resourceId).id,observedAt:s.form.startedAt,holds:[holds.find(h=>h.resourceId===x.resourceId).id],constraintsEpoch:(BigInt(x.constraintsEpoch)+1n).toString()}));
    const customerEligibility={complete:true,eligibility:'eligible',unitCount:1,archive:{id:'DEMO-RECOVERY5-START-CUSTOMER-ARCHIVE',schemaRevisionId:'DEMO-CUSTOMER-ARCHIVE-SCHEMA',sha256:await digest(s.sources.customer)},applicationIds:[s.sources.customer.applicationId]};
    const result={executionId,executionVersion:'1',assignmentId:a.id,createdHoldCount:holds.length,phaseId,customerEligibility};
    const execution={id:executionId,version:'1',assignmentId:a.id,actualEmployeeId:s.form.actualEmployeeId,recordingActorId:actorId,phaseId,phaseKind:'setup',startedAt:s.form.startedAt};
    const postReadProjection={execution,holds,observations,currentStates,holdBookings:holds.map(h=>({holdId:h.id,assignmentResourceId:h.assignmentResourceId,bookingId:h.bookingId,assignmentId:h.assignmentId})),reportCreated:false,materialMovementCreated:false,wagesCreated:false};
    const event={command:'production.startExecution',key:'DEMO-RECOVERY5-ACTUAL-START-FIRST-KEY',assignmentId:a.id,input,result,postReadProjection,sourceUsed:copy(s.sourceArchive)};
    s.events.push(event);s.executions[a.id]=execution;s.states=currentStates;s.error='';
    if(command==='startUnknown')s.unknown={command:event.command,key:event.key,assignmentId:a.id,inputDigest:await digest(input),receiptDigest:await digest({input,result,postReadProjection,sourceUsed:event.sourceUsed})};
    return p;
  }catch(e){const unchanged=copy(planning);if(unchanged.onsite)unchanged.onsite.error=e instanceof TypeError||e instanceof RangeError?'本案完整现场来源结构未齐，请回原任务核查；未生成新事实。':e.message;return unchanged;}
}
