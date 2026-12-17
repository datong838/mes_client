// @ts-nocheck — 视觉稿移植（八十五节）
import {planningPhysicalIssues} from './planningPhysicalSource';
// 2026-12-11 Q78：本单原件的合成 fixture（planningReleaseReadFixture.json）已下线 —— 真库对应表 0 行，没有真原件可套。
// 读取入口在缺少本批会话原件时即返回「未承接/受限」，不会读到这里；只留最小空壳防误用。
const fixture: any = { actor: {}, employee: {}, events: [], occurredAt: "", productionOrderId: "",
  businessDate: "", workOperationId: "", outputItemPolicy: {}, scheduledAt: "", capturedAt: "",
  measurement: {}, policy: {} };
export const sameOrderFixtureUnavailable = "现有数据没有本单原件（对应表 0 行）；本页不套合成案例。";
import {canonicalInput} from './productionPlanningInputs';
import {approvalValidity,reviewScope} from './productionCandidateReviewModel';
import {readProductionPlanIntake} from './productionPlanIntake';
const clone=x=>JSON.parse(JSON.stringify(x));
const q=x=>typeof x==='string'&&/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(x)?BigInt(x.split('.')[0])*1000000n+BigInt((x.split('.')[1]||'').padEnd(6,'0')):null;
export function releasePayload(intent){const {candidateRevision,simulationId,inputSnapshotId,inputDigest,candidateAssignmentIds,materialReservationPolicyRevisionId,startPolicyRevisionId,commitmentMode,cutoverAt}=intent;return clone({candidateRevision,simulationId,inputSnapshotId,inputDigest,candidateAssignmentIds,materialReservationPolicyRevisionId,startPolicyRevisionId,commitmentMode,cutoverAt});}
export function initialProductionRelease(){return {version:'0',epoch:'1',scenario:'normal',clock:'2026-10-26T10:25:00+08:00',canRead:true,canRelease:true,read:null,ack:false,releases:[],pending:null,error:''};}
export function releaseFrame(s,c){return canonicalInput({version:s.version,epoch:s.epoch,scenario:s.scenario,clock:s.clock,canRead:s.canRead,canRelease:s.canRelease,request:c.request,current:c.current,snapshot:c.snapshot,result:c.result,source:c.productionSource,sourceReadable:c.canRead});}
export function collectReleaseRead(s,c){
 const read=clone(fixture),issues=[],intake=readProductionPlanIntake(c.productionSource),intent=reviewScope(c.snapshot,c.result);
 if(s.scenario==='customer')read.customerEligibility.customerUnits[0].status='restricted';
 if(s.scenario==='scope')read.scopeComplete=false;
 if(s.scenario==='policy')read.commandRevisionId='PLN02-RELEASE-COMMAND-R2';
 if(s.scenario==='expired')read.capture.expiresAt='2026-10-26T10:24:00+08:00';
 if(!c.canRead||!s.canRead||!read.actor.read||!s.canRelease||!read.actor.release||read.actor.qualificationState!=='qualified'||Date.parse(s.clock)<Date.parse(read.actor.validFrom)||Date.parse(s.clock)>=Date.parse(read.actor.validUntil))issues.push('当前排程执行岗位无本次完整读取或释放资格。');
 if(s.pending)issues.push('原释放结果未知，先查原执行回执，不另办。');
 if(intake.status!=='confirmed'||!intake.production?.complete||intake.productionOrderId!==read.productionOrderId||intake.productionOrderId!==c.snapshot?.sources.productionOrderId||intake.receiptId!==c.current?.sourceReceiptId||intake.releaseKey!==c.current?.sourceReleaseKey)issues.push('本单当前生产来源、原回执或完整工序未准确取得。');
 if(!read.scopeComplete||!read.capture.complete||read.purpose!=='schedule.release')issues.push('本次释放的任务、资源或材料受权集合未完整取得。');
 if(!Number.isFinite(Date.parse(s.clock))||Date.parse(s.clock)<Date.parse(read.capture.observedAt)||Date.parse(s.clock)>=Date.parse(read.capture.expiresAt))issues.push('本次释放当前读取已过期或尚未生效，请取得有效依据。');
 const validity=approvalValidity(c.request,c.current,c.snapshot,c.result,s.clock);if(!validity.valid)issues.push(validity.message);
 if(c.reviewPending)issues.push('独立审核原决定尚未知，不能拿内部预测结果释放。');
 if(!intent||intent.commandRevisionId!==read.commandRevisionId||intent.materialReservationPolicyRevisionId!==read.materialReservationPolicyRevisionId||intent.startPolicyRevisionId!==read.startPolicyRevisionId)issues.push('当前排程命令或预留、开工政策与原批准范围不一致。');
 const eligibility=read.customerEligibility;
 if(!eligibility.complete||eligibility.purpose!=='schedule.release'||!Array.isArray(eligibility.customerUnits)||!intake.rows?.length)issues.push('排程用途客户准入来源尚未完整取得。');
 else{
  const orderTotals=new Map();let stock=0n;
  for(const row of intake.rows){const qty=q(row.quantity.value);if(qty===null){issues.push('原来源数量未知。');continue;}if(row.kind==='sales_order')orderTotals.set(row.orderLineId,(orderTotals.get(row.orderLineId)||0n)+qty);else stock+=qty;}
  if(eligibility.customerUnits.length!==orderTotals.size||[...orderTotals].some(([id,quantity])=>{const rows=eligibility.customerUnits.filter(x=>x.salesOrderLineId===id);return rows.length!==1||rows[0].status!=='eligible'||q(rows[0].quantity)!==quantity||!rows[0].applicationId;}))issues.push('本单订单当前排程用途受限或数量范围不符，请交销售责任岗核清。');
  if(stock>0n&&(eligibility.stockScope?.state!=='eligible'||eligibility.stockScope.purpose!=='inventory_buffer'||q(eligibility.stockScope.quantity)!==stock))issues.push('本单备库用途与当前排程准入未对应。');
 }
 if(!c.current?.complete||!Array.isArray(c.current.resources)||c.current.resources.some(r=>!r.predicatesComplete||!Array.isArray(r.bookings)||!Array.isArray(r.holds)))issues.push('当前资源、资格、材料或完整约束集合尚未就绪。');
 if(intent&&s.releases.some(r=>r.candidateAssignmentIds.some(id=>intent.candidateAssignmentIds.includes(id))||r.assignments.some(a=>intent.candidateDetails.some(x=>x.workOperationId===a.workOperationId))))issues.push('本单这些工序已整量安排，不能换候选或换键再派同一数量。');
 const m=c.current?.material;if(!m||q(m.quantity)===null||q(m.otherReserved)===null||q(m.recipe?.requiredQuantity)===null||q(m.quantity)-q(m.otherReserved)<q(m.recipe.requiredQuantity))issues.push('当前材料可用量不足或原数量未知，不能正式预留。');
 if(c.current?.material)issues.push(...planningPhysicalIssues(c.current.material.physical,c.current.material,c.current.productionOrderId,s.clock));
 return {...read,complete:issues.length===0,issues:[...new Set(issues)],current:clone(c.current??null),intent:clone(intent),approval:c.request?.approval?clone(c.request.approval):null,reviewRequestId:c.request?.id??null,clock:s.clock};
}
export function productionReleaseReducer(s,a){
 if(a.type==='ACK')return {...s,ack:!!a.value};
 if(a.type==='CURRENT'){if(s.pending&&Object.keys(a.value).some(k=>!['canRead','canRelease'].includes(k)))return {...s,error:'原释放结果未知，保原输入查回执。'};const value={};for(const k of ['canRead','canRelease','scenario'])if(k in a.value)value[k]=a.value[k];return {...s,...value,epoch:(BigInt(s.epoch)+1n).toString(),ack:false,error:''};}
 if(a.type==='READ'){if(s.pending)return {...s,error:'原释放未知，只查原回执。'};return {...s,read:{frame:releaseFrame(s,a.context),body:collectReleaseRead(s,a.context)},ack:false,error:''};}
 if(a.type==='QUERY'){if(!s.canRead||!a.canRead)return {...s,error:'当前无权读取原排程释放回执。'};if(!s.pending)return s;return a.completed?{...s,pending:null,error:''}:{...s,error:'原释放结果仍未确定；不得再次安排或预留。'};}
 if(a.type!=='COMMIT')return s;
 // The original key is resolved before current candidate/approval versions are checked.
 const prior=s.releases.find(r=>r.key===a.key);
 if(prior){if(!s.canRead||!a.context.canRead)return {...s,error:'当前无权读取原释放回执。'};if(a.intentCanonical!==prior.intentCanonical)return {...s,error:'同一原执行编号不能对应另一份释放内容。'};return {...s,error:s.pending?'原释放结果未知，须查原编号，不再执行。':'原执行编号已有确定回执，未新增安排或预留。'};}
 if(s.pending)return {...s,error:'原释放结果未知，不能换执行编号重办。'};
 const current=collectReleaseRead(s,a.context),frame=releaseFrame(s,a.context);
 if(!current.complete)return {...s,error:current.issues.join(' '),ack:false};
 if(!s.read||s.read.frame!==frame||a.frame!==frame||canonicalInput(current)!==canonicalInput(s.read.body))return {...s,error:'当前依据或批准在核对后变化，请重读后确认。',ack:false};
 if(!s.ack)return {...s,error:'请确认本次整单正式安排与资源材料承诺。'};
 if(a.key!==`${current.productionOrderId}-SCHEDULE-RELEASE-${s.releases.length+1}`||a.intentCanonical!==canonicalInput(current.intent))return {...s,error:'本次执行编号或释放范围与原确认不一致。'};
 const id=`${a.key}-RESULT`,revisionId=`${a.key}-REV-1`,assignments=[],bookings=[],assignmentResources=[],reservations=[],items=[];
 for(const [i,candidate] of current.intent.candidateDetails.entries()){
  const assignmentId=`${id}-ASSIGNMENT-${i+1}`,itemId=`${id}-ITEM-${i+1}`;
  assignments.push({id:assignmentId,version:'1',releaseId:id,releaseItemId:itemId,revisionId,candidateAssignmentId:candidate.id,workOperationId:candidate.workOperationId,name:candidate.name,quantity:clone(candidate.quantity),start:candidate.start,end:candidate.end,primaryResourceId:candidate.primaryResourceId,equipmentId:current.current.resources.find(r=>r.id===candidate.primaryResourceId)?.kind==='equipment'?candidate.primaryResourceId:null,state:'scheduled'});
  items.push({id:itemId,releaseId:id,candidateAssignmentId:candidate.id,assignmentId,workOperationId:candidate.workOperationId});
  for(const resourceId of candidate.resourceIds){const bookingId=`${assignmentId}-BOOK-${bookings.length+1}`;bookings.push({id:bookingId,resourceId,start:candidate.start,end:candidate.end,assignmentId,workOperationId:candidate.workOperationId,candidateAssignmentId:candidate.id,releaseItemId:itemId,state:'active'});assignmentResources.push({id:`${assignmentId}-RESOURCE-${assignmentResources.length+1}`,version:'1',resourceId,bookingId,assignmentId,workOperationId:candidate.workOperationId,candidateAssignmentId:candidate.id,releaseItemId:itemId});}
  if(candidate.material){const physical=current.current.material.physical,reservationId=`${assignmentId}-RESERVATION`,memberIds=[...physical.plannedMemberIds];reservations.push({id:reservationId,version:'1',assignmentId,workOperationId:candidate.workOperationId,candidateAssignmentId:candidate.id,releaseItemId:itemId,balanceId:candidate.material.balanceId,uom:candidate.material.uom,uomId:physical.uomId,reservedQuantity:candidate.material.quantity,fulfilledQuantity:'0',releasedQuantity:'0',initialPieceCount:String(memberIds.length),fulfilledPieceCount:'0',releasedPieceCount:'0',physicalMemberIds:memberIds,dimensionReservation:{id:`${reservationId}-DIMENSION`,version:'1',parentReservationId:reservationId,dimensionBalanceId:physical.dimensionBalance.id,dimensionGroupId:physical.dimensionGroup.id,initialPieceCount:String(memberIds.length),fulfilledPieceCount:'0',releasedPieceCount:'0',initialNativeQuantity:candidate.material.quantity,fulfilledNativeQuantity:'0',releasedNativeQuantity:'0',memberIds:[...memberIds],availabilityId:physical.availability.id,availabilityVersionBefore:physical.availability.version,availabilityVersionAfter:(BigInt(physical.availability.version)+1n).toString()},state:'active'});}
 }
 const consumedBinding={bindingId:current.approval.bindingId,expectedVersion:current.approval.bindingVersion,afterVersion:(BigInt(current.approval.bindingVersion)+1n).toString(),decisionId:current.approval.decisionId,reviewRequestId:current.reviewRequestId};
 const release={id,key:a.key,receiptId:`${a.key}-RECEIPT`,productionOrderId:current.productionOrderId,releasedRevisionId:revisionId,candidateAssignmentIds:clone(current.intent.candidateAssignmentIds),candidateRevision:clone(current.intent.candidateRevision),inputSnapshotId:current.intent.inputSnapshotId,inputDigest:current.intent.inputDigest,simulationId:current.intent.simulationId,intentCanonical:a.intentCanonical,request:{business:{businessDate:current.intent.businessDate,reason:current.intent.reason,payload:releasePayload(current.intent)}},executedBy:clone(current.actor),completedAt:s.clock,consumedBinding,items,assignments,bookings,assignmentResources,reservations,startConditions:[],customerEligibility:clone(current.customerEligibility),currentRead:clone(current),outbox:[{id:`${a.key}-EVENT`,type:'schedule.released',releaseId:id}],result:{releaseId:id,releasedRevisionId:revisionId,assignmentCount:assignments.length,bookingCount:bookings.length,reservationCount:reservations.length,conditionalAssignmentCount:0,customerEligibility:clone(current.customerEligibility)},localOnly:true};
 return {...s,version:(BigInt(s.version)+1n).toString(),releases:[...s.releases,release],pending:a.unknown?{key:a.key,releaseId:id}:null,ack:false,error:''};
}
