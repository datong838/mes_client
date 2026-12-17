// @ts-nocheck — 视觉稿移植（八十九节）
// 2026-12-11 Q78：本单原件的合成 fixture（sameOrderInspectionResultReadFixture.json）已下线 —— 真库 quality_observation 0 条、
// quality_measurement_attempt 0 次、inspection（真单）0 张，没有本单采样/测量/检验原件可套。
// 读取入口在 ctx 无本会话待检任务时即返回「先取得本单任务与原报告」，不会读到这里；
// 这里只留最小空壳，避免任何路径再把合成值当原件。
const fixture: any = { actor: {}, outputItemPolicy: {}, productionOrderId: "", scheduledAt: "", workOperationId: "" };
export const sameOrderFixtureUnavailable = "现有数据没有本单的采样/测量/检验原件（对应表 0 行）；本页不套合成案例。";

import {readMeasurementOutcomeFacts} from './sameOrderMeasurementOutcomeModel';
import {lifecycleDigest as digest} from '../productionSourcesVisual/executionLifecycleState';
import {utc6,instant,inWindow} from '../inspectionVisual/physicalCodec';
const clone=x=>JSON.parse(JSON.stringify(x));
const requireFact=(ok,message)=>{if(!ok)throw Error(message);};
const sameSet=(a,b)=>Array.isArray(a)&&a.length===b.length&&new Set(a).size===a.length&&a.every(x=>b.includes(x));
// Keep the declared text; scaled integers are used only for comparisons, never binary floats.
export function wallDecimal(value){
 requireFact(typeof value==='string'&&/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(value),'壁厚须填写非负十进制原值，最多14位整数、6位小数；空白不能当0。');
 const [integer,fraction='']=value.split('.');return BigInt(integer)*1000000n+BigInt(fraction.padEnd(6,'0'));
}
export const initialInspectionRawValues=()=>['','','','',''];
export function readInspectionResultSource(ctx,values,current=fixture){
 try{
  const facts=readMeasurementOutcomeFacts(ctx,ctx.outcomeState);
  requireFact(facts.status==='known','先核同单确定的逐件物理效果与完整前链，未知或无权不能补原值。');
  requireFact(facts.attemptStatus==='completed'&&facts.measurementConsumability==='eligible_for_source_checks'&&facts.unknownEffectCount===0&&facts.unknownOperatorCount===0,'本次完整人工原值路线要求5件测量完成且效果、检测人确定；未知另按原执行对账。');
  const sample=ctx.samplingState.receipts[0],reserve=ctx.measurementState.receipts[0],outcome=ctx.outcomeState.receipts[0],f=clone(current),c=f.current,content=sample.content,plan=sample.sourceBefore.plan,bindings=sample.sourceBefore.current.publication.bindings;
  requireFact(c.complete&&c.periodOpen&&c.inspectionId===content.inspectionId&&c.inspectionVersion===sample.sourceBefore.inspection.version&&c.inspectionStatus==='draft'&&c.decision==='pending'&&c.currentResultSetRevisionId===null&&c.existingResultSets.length===0&&c.existingChoices.length===0,'本单当前检验版、期间、完整旧结果与选择未齐或已变，不冒首次提交。');
  requireFact(c.planRevisionId===plan.id&&c.collectionId===content.collectionId&&c.collectionControlId===sample.collectionControl.id&&c.collectionControlVersion===sample.collectionControl.version&&c.collectionStatus==='active','原固定标准或当前采样集合控制不符。');
  requireFact([f.capturedAt,f.recordedAt,f.validUntil,f.inspectedAt].every(utc6)&&instant(f.capturedAt)<=instant(f.recordedAt)&&instant(f.recordedAt)<=instant(f.validUntil)&&instant(f.inspectedAt)<=instant(f.recordedAt),'当前提交来源时点无效或已过期。');
  requireFact(f.actor.maySubmit===true&&f.actor.employeeId===f.inspectorDuty.employeeId&&f.inspectorDuty.state==='eligible'&&f.inspectorDuty.methodRevisionId===reserve.attempt.methodRevisionId&&inWindow(f.inspectedAt,f.inspectorDuty.validFrom,f.inspectorDuty.validTo)&&inWindow(f.recordedAt,f.inspectorDuty.validFrom,f.inspectorDuty.validTo),'实际检验员工、记录账号映射或职责时窗未齐。');
  requireFact(sameSet(c.candidateAttemptIds,[reserve.attempt.id])&&sameSet(c.candidateOutcomeIds,outcome.outcomes.map(x=>x.id))&&c.knownOutcomeReceiptId===outcome.id,'本用途完整候选尝试、逐件效果与原选择历史未齐，不按最新或合格值猜选。');
  const policy=f.selectionPolicy;
  requireFact(policy.state==='approved'&&policy.code==='first_valid_without_retest'&&policy.completeCandidateSet===true&&policy.id&&policy.originPublicationReceiptId&&policy.handlingPolicyRevisionId===sample.sourceBefore.current.handling.id&&reserve.attempt.attemptKind==='initial'&&reserve.attempt.retestOfAttemptId===null,'原固定选择政策或首次测量身份未核齐；复测须独立选择批准。');
  requireFact(Array.isArray(values)&&values.length===content.pieces.length&&values.length===5,'须逐件保留本单5个原值，不补0、不把7用途当7件实物。');
  requireFact(f.pieceStatements.length===5&&sameSet(f.pieceStatements.map(x=>x.pieceId),content.pieces.map(x=>x.id))&&new Set(f.pieceStatements.map(x=>x.clientObservationKey)).size===5,'逐件原值声明缺件、重复样件或重复观测键。');
  requireFact(plan.complete&&plan.status==='published'&&plan.items.length===1&&plan.items[0].kind==='numeric_nonnegative','本段只接准确原壁厚数值标准；不得降级套用其他指标。');
  const item=plan.items[0],instrument=f.instrument,measurements=[],assessments=[];
  const reservedInstrument=reserve.sourceBefore.current.instrument;
  requireFact(instrument.id===reservedInstrument.id&&instrument.calibrationRevisionId===reservedInstrument.calibrationRevisionId&&instrument.calibrationStatus==='valid'&&instrument.methodRevisionId===reserve.attempt.methodRevisionId&&instrument.measurementUomId===item.uomId,'原壁厚仪器、单位或当时校准来源未齐。');
  for(const [index,piece] of content.pieces.entries()){
   const statement=f.pieceStatements.find(x=>x.pieceId===piece.id),member=reserve.attemptPieces.find(x=>x.pieceId===piece.id),effect=outcome.outcomes.find(x=>x.pieceId===piece.id),coverage=reserve.coverages.filter(x=>x.pieceId===piece.id),uses=content.uses.filter(x=>x.pieceId===piece.id),value=values[index],scaled=wallDecimal(value);
   requireFact(member&&effect&&statement.attemptPieceId===member.id&&statement.pieceOutcomeId===effect.id&&effect.attemptPieceId===member.id&&effect.attemptId===reserve.attempt.id&&effect.operatorIdentityState==='confirmed'&&statement.actualMeasurerId===effect.actualOperatorId,'原值声明与真实样件、尝试或实际检测人错父。');
   requireFact(utc6(statement.measuredAt)&&utc6(effect.startedAt)&&utc6(effect.finishedAt)&&instant(statement.measuredAt)>=instant(effect.startedAt)&&instant(statement.measuredAt)<=instant(effect.finishedAt)&&instant(statement.measuredAt)<=instant(f.inspectedAt)&&inWindow(statement.measuredAt,instrument.validFrom,instrument.validTo),'原测量时点须在真实开始结束内且校准有效，不用登记时点代测量时点。');
   requireFact(sameSet(coverage.map(x=>x.sampleUseId),uses.map(x=>x.id))&&coverage.length>0,'本件逐用途覆盖须完整，不漏原标准用途。');
   const characteristics=[];
   for(const use of uses){
    const cov=coverage.find(x=>x.sampleUseId===use.id),req=content.requirements.find(x=>x.id===use.requirementId),source=item.sources.find(x=>x.id===req?.criterionSourceId),binding=bindings.find(x=>x.id===req?.methodBindingId);
    requireFact(req&&source&&binding&&cov.attemptPieceId===member.id&&cov.attemptId===reserve.attempt.id&&cov.requirementId===req.id&&cov.criterionSourceId===source.id&&cov.requirementSampleNo===use.requirementSampleNo&&cov.collectionId===content.collectionId&&cov.inspectionId===content.inspectionId&&binding.criterionSourceId===source.id&&binding.planItemId===item.id&&binding.planRevisionId===plan.id&&binding.methodRevisionId===reserve.attempt.methodRevisionId&&binding.characteristicRevisionId===req.characteristicRevisionId&&binding.measurementUomId===item.uomId&&inWindow(statement.measuredAt,req.windowStart,req.windowEnd),'逐用途原来源、指标绑定、方法、单位或采样时窗不符。');
    requireFact(req.minimumSampleSize===source.minimumSampleSize&&req.required===source.required,'原来源最低样本数与固定标准不符。');
    characteristics.push(binding.characteristicId);
    assessments.push({sampleUseId:use.id,pieceId:piece.id,criterionSourceId:source.id,sourceLabel:source.label,requirementSampleNo:use.requirementSampleNo,clientObservationKey:statement.clientObservationKey,numericValue:value,lower:source.lower,upper:source.upper,result:scaled>=wallDecimal(source.lower)&&scaled<=wallDecimal(source.upper)?'pass':'fail'});
   }
   requireFact(new Set(characteristics).size===1,'共享用途指标不同，不能把一条原值复用为不同指标。');
   measurements.push({characteristicId:characteristics[0],sampleNo:index+1,valueKind:'numeric',numericValue:value,uomId:item.uomId,instrumentId:instrument.id,calibrationRevisionId:instrument.calibrationRevisionId,measuredAt:statement.measuredAt,actualMeasurerId:statement.actualMeasurerId,clientObservationKey:statement.clientObservationKey,valueOrigin:{kind:'manual_entry'},physicalOrigin:{attemptPieceId:member.id,pieceOutcomeId:effect.id,attemptCoverageIds:coverage.map(x=>x.id)}});
  }
  requireFact(sameSet(assessments.map(x=>x.sampleUseId),content.uses.map(x=>x.id))&&item.sources.length===content.requirements.length&&sameSet(item.sources.map(x=>x.id),content.requirements.map(x=>x.criterionSourceId)),'本固定标准全部来源与用途必须完整声明。');
  const sourceChecks=item.sources.map(source=>{const rows=assessments.filter(x=>x.criterionSourceId===source.id),count=new Set(rows.map(x=>x.pieceId)).size;requireFact(count>=source.minimumSampleSize,'来源真实样件数不足，不能用观测条数冒样本数。');return {criterionSourceId:source.id,label:source.label,minimumSampleSize:source.minimumSampleSize,actualSampleSize:count,failedUses:rows.filter(x=>x.result==='fail').length,result:rows.every(x=>x.result==='pass')?'pass':'fail'};});
  const payload={inspection:{id:content.inspectionId,expectedVersion:c.inspectionVersion},planRevisionId:plan.id,inspectedAt:f.inspectedAt,measurements,missingItems:[],notApplicableItems:[],submissionMode:'initial',actualInspectorId:f.actor.employeeId,resultChoices:assessments.map(x=>({sampleUseId:x.sampleUseId,clientObservationKey:x.clientObservationKey,selectionAction:'initial',selectionReason:'按原首次有效且未复测政策选择本件原观测',previousChoice:null,selectionApprovalBinding:null}))};
  return {status:'ready',issues:[],business:{businessDate:'2026-11-02',reason:'登记本单人工实测原值并逐用途选择，来源判定不代独立质量放行',payload},normalizedInput:{schemaVersion:'quality.result-submission.input.1',requestSchemaVersion:'u21-physical-result.1',normalizedPayload:clone(payload),requestDigest:digest(payload),actualInspectorId:f.actor.employeeId},assessments,sourceChecks,source:{current:f,outcomeReceiptId:outcome.id,outcomeReceiptDigest:outcome.integrityDigest,samplingReceiptId:sample.id,samplingReceiptDigest:sample.integrityDigest},qualityReleased:false,inspectionDecision:'pending'};
 }catch(e){return {status:'incomplete',issues:[e.message]};}
}
