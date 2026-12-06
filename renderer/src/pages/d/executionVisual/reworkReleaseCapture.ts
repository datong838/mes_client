// @ts-nocheck — 视觉稿移植（八十八节）
import {digest,instant} from '../inspectionStandards/planCodec';
const need=(x,m)=>{if(!x)throw Error(m);},text=(x,m)=>need(typeof x==='string'&&x.trim(),m);
const at=x=>{const n=instant(x+'+08:00');return n===null?null:Number(n/1000000n);};
const qty=x=>{need(typeof x==='string'&&/^(0|[1-9]\d{0,13})(\.\d{1,6})?$/.test(x),'本次来源数量必须保严格原量');return BigInt(x.split('.')[0])*1000000n+BigInt((x.split('.')[1]||'').padEnd(6,'0'));};
export function validateReworkReleaseCapture(source,facts,now,{forRelease=false,candidate=null}={}){
 need(facts.captureRelease===true,'原输入未固定本次安排准入来源，先补完整来源并另做候选');text(facts.releasePolicyRevision,'补本次安排与现场观察适用政策');
 const conditions=[];
 for(const r of facts.resources){const original=source.body.fields.resources.find(x=>x.id===r.id);need(original,'资源不在本批完整范围');text(r.constraintsEpoch,`${r.code}约束水位未取得`);text(r.actualStateId,`${r.code}现场状态原编号未取得`);text(r.actualStateVersion,`${r.code}现场状态版本未取得`);text(r.observationId,`${r.code}观察原编号未取得`);text(r.observationPolicy,`${r.code}观察新鲜度准用政策未取得`);
  const observed=at(r.stateObservedAt),until=at(r.stateValidUntil);need(observed!==null&&until!==null&&observed<=now&&until>now,`${r.code}现场观察时点无效、未来或已过准用期限`);need(['unknown','idle','occupied'].includes(r.actualState),`${r.code}现场认知未取得`);
  need(r.actualState!=='idle'||r.holds.length===0,`${r.code}仍有实际占用，不能称空闲`);need(r.actualState!=='occupied'||r.holds.length>0,`${r.code}占用认知缺完整实际占用明细`);
  const holdAssignments=new Set();for(const h of r.holds){need(!holdAssignments.has(h.assignmentId),`${r.code}同一派工有多条活跃占用，先核同资源真实归并关系`);holdAssignments.add(h.assignmentId);need(at(h.start)!==null&&at(h.start)<=observed,`${r.code}实际占用开始不能晚于当前观察`);text(h.version,`${r.code}实际占用版本未取得`);text(h.bookingId,`${r.code}存在未归属实际占用，不能作可承诺空档`);const booking=r.bookings.find(x=>x.id===h.bookingId);need(booking,`${r.code}实际占用与原预约未对应`);text(booking.assignmentId,`${r.code}原预约所属派工未取得`);need(h.assignmentId===booking.assignmentId,`${r.code}占用与预约属于不同派工`);}
  if(forRelease){need(r.actualState!=='unknown',`${r.code}当前现场未知，不能登记安排`);if(r.holds.length){const simultaneous=original.mode==='shared'&&r.holds.reduce((n,h)=>n+qty(h.quantity),0n)+qty(original.quantity)<=qty(r.capacity);if(simultaneous)continue;need(facts.allowConditional===true,'当前实际占用未清，且本次政策未准条件承诺');for(const h of r.holds){const booking=r.bookings.find(x=>x.id===h.bookingId),clear=at(h.end);need(Date.parse(candidate.start)>=clear&&now<=clear&&now<=at(booking.end),`${r.code}实际占用预计清空晚于候选或原预约已超期，不能假定释放`);conditions.push({id:crypto.randomUUID(),kind:'actual_hold_clear',resourceCode:r.code,holdId:h.id,holdVersion:h.version,bookingId:booking.id,assignmentId:booking.assignmentId,expectedClearBy:new Date(clear).toISOString(),resolved:false});}}}
 }
 return conditions;
}
// In predicted capacity, a booking and its same-assignment actual hold share one group.
// Actual holds remain independent facts; this function never clears them or reports idle.
export function reworkDemandAt(resource,point){
 const groups=new Map();for(const w of resource.bookings){if(at(w.start)<=point&&at(w.end)>point)groups.set('booking:'+w.id,qty(w.quantity));}
 for(const h of resource.holds){if(at(h.start)<=point&&at(h.end)>point){const key=h.bookingId?'booking:'+h.bookingId:'hold:'+h.id,value=qty(h.quantity);groups.set(key,groups.has(key)&&groups.get(key)>value?groups.get(key):value);}}
 return [...groups.values()].reduce((n,x)=>n+x,0n);
}
export function appendReworkScheduleRelease(state,{source,facts,result,approval,actor,note},now){
 const snapshot=state.snapshots.find(x=>x.id===result.snapshotId);need(snapshot&&snapshot.source.binding===source.binding,'原准备或固定输入已变');need(digest(facts)===digest(snapshot.facts),'当前来源已编辑，不能采纳旧候选');need(snapshot.digest===digest({source:snapshot.source,facts:snapshot.facts}),'原固定输入被改变');
 need(result.resultDigest&&approval.candidateDigest,'原候选未固定本次安排所需核对信息，另取新输入与独立批准');const {resultDigest,...body}=result;need(resultDigest===digest(body),'原仿真内容已变化');need(approval.candidateDigest===digest(result.candidate)&&approval.inputDigest===snapshot.digest,'独立批准与本次候选原内容不符');need(approval.approvedBy!==result.createdBy,'原候选缺独立批准');need(!state.releases.some(x=>x.candidateId===result.candidate.id),'同一候选已有安排，换编号也不能重复采纳');need(Date.parse(result.candidate.start)>now,'候选开始已到或已过去，重新安排未来区间');text(note,'填写本次安排核对意见');
 const allocated=state.releases.filter(x=>x.assignment.qualityDecisionId===source.qualityDecisionId).reduce((n,x)=>n+qty(x.assignment.quantity),0n);need(allocated+qty(result.candidate.quantity)<=qty(source.qualityDecisionQuantity),'原返工决定已有安排，不能经新准备或新候选重复占量');
 const conditions=validateReworkReleaseCapture(source,facts,now,{forRelease:true,candidate:result.candidate});
 const id=crypto.randomUUID(),assignmentId=crypto.randomUUID(),candidate=result.candidate;
 const bookings=candidate.resources.map(r=>({id:crypto.randomUUID(),assignmentId,releaseId:id,resourceCode:r.code,mode:r.mode,quantity:r.quantity,unit:r.unit,start:candidate.start,end:candidate.end,candidateResourceId:r.id}));
 const reservations=candidate.materials.map(m=>{const current=facts.materials.find(x=>x.id===m.id);need(current&&current.balanceCode===m.balanceCode&&current.unit===m.unit&&current.eligible&&current.complete,'当前材料来源与候选不符');const used=current.reservations.reduce((n,x)=>n+qty(x.quantity),0n);need(qty(current.quantity)-used>=qty(m.quantity),'当前材料可预留量不足');return {id:crypto.randomUUID(),assignmentId,releaseId:id,balanceCode:m.balanceCode,quantity:m.quantity,unit:m.unit,fulfilled:'0',state:'active',candidateMaterialId:m.id};});
 const resourceBridges=bookings.map(b=>({id:crypto.randomUUID(),assignmentId,bookingId:b.id,resourceCode:b.resourceCode,candidateResourceId:b.candidateResourceId}));
 const release={id,candidateId:candidate.id,simulationId:result.id,snapshotId:snapshot.id,inputDigest:snapshot.digest,approvalId:approval.id,preparationApprovalId:source.approval.id,actor,note,at:new Date(now).toISOString(),assignment:{id:assignmentId,taskId:candidate.taskId,qualityDecisionId:source.qualityDecisionId,quantity:candidate.quantity,unit:candidate.unit,start:candidate.start,end:candidate.end},bookings,assignmentResources:resourceBridges,reservations,assignmentMaterials:reservations.map(m=>({id:crypto.randomUUID(),assignmentId,reservationId:m.id,balanceCode:m.balanceCode,candidateMaterialId:m.candidateMaterialId})),startConditions:conditions.map(c=>({...c,assignmentResourceId:resourceBridges.find(x=>x.resourceCode===c.resourceCode).id})),simulation:true,runtimeRegistered:false,businessFactsWritten:false,materialIssued:false,stockQuantityChanged:false,actualExecutionCreated:false,outputCreated:false,reinspectionCreated:false};
 return {...state,releases:[...state.releases,release]};
}
