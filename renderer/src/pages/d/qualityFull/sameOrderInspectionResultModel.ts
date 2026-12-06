// @ts-nocheck — 视觉稿移植（八十九节）
import {readInspectionResultSource,initialInspectionRawValues} from './sameOrderInspectionResultSource';
import {lifecycleCanonical as canonical,lifecycleDigest as digest} from '../productionSourcesVisual/executionLifecycleState';
const clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>canonical(a)===canonical(b);
export const initialInspectionResult=()=>({canRead:true,canSubmit:true,values:initialInspectionRawValues(),read:null,ack:false,pending:null,receipts:[],error:''});
const permitted=(ctx,s)=>s.canRead&&['outcomeState','startState','measurementState','samplingState','taskState','reportState','issueState'].every(k=>ctx[k]?.canRead===true);
function derive(ctx,view){
 const source=view.source,f=source.current,p=view.business.payload,sample=ctx.samplingState.receipts[0],reserve=ctx.measurementState.receipts[0],outcome=ctx.outcomeState.receipts[0];
 const key='PLN14-'+p.inspection.id+'-RESULT-1',receiptId=key+'-RECEIPT',inputId=key+'-INPUT',setId=key+'-SET',createdAt=f.recordedAt,createdBy=f.actor.id;
 const input={id:inputId,receiptId,schemaRevisionId:'PLN14-LOCAL-271-NORMALIZED-INPUT-R1',sourceSystem:'local-lab-synthetic',sourceKey:'result-'+digest(receiptId).slice(0,32),contentDigest:digest(view.normalizedInput),actualInspectorId:p.actualInspectorId,frame:clone(view.normalizedInput),createdAt,createdBy};
 const resultSet={id:setId,inspectionId:p.inspection.id,revisionNo:1,submissionMode:'initial',previousSetId:null,impactSnapshotId:null,originInputRevisionId:inputId,actualInspectorId:p.actualInspectorId,inspectedAt:p.inspectedAt,reason:view.business.reason,createdAt,createdBy};
 const observations=[],measurements=[],links=[],choices=[];
 for(const m of p.measurements){
  const observationId=key+'-OBS-'+m.sampleNo,member=reserve.attemptPieces.find(x=>x.id===m.physicalOrigin.attemptPieceId),piece=sample.content.pieces.find(x=>x.id===member.pieceId),effect=outcome.outcomes.find(x=>x.id===m.physicalOrigin.pieceOutcomeId),rows=view.assessments.filter(x=>x.clientObservationKey===m.clientObservationKey);
  observations.push({id:observationId,resultSetRevisionId:setId,characteristicId:m.characteristicId,observationKind:'measured',scopeKind:'sample',sampleNo:m.sampleNo,measurementId:observationId,missingId:null,notApplicableId:null,samplingContractCode:'quality.sample-origin.1',samplingOriginKind:'linked',samplePieceId:piece.id,samplingCollectionId:sample.content.collectionId,samplingInspectionId:p.inspection.id,createdAt,createdBy});
  measurements.push({id:observationId,observationId,rowVersion:'1',inspectionId:p.inspection.id,characteristicId:m.characteristicId,sampleNo:m.sampleNo,numericValue:m.numericValue,textValue:null,boolValue:null,uomId:m.uomId,criterionSnapshot:rows.map(x=>({criterionSourceId:x.criterionSourceId,lower:x.lower,upper:x.upper})),result:rows.every(x=>x.result==='pass')?'pass':'fail',resultSetRevisionId:setId,valueKind:'numeric',measuredAt:m.measuredAt,measuredById:m.actualMeasurerId,instrumentId:m.instrumentId,calibrationRevisionId:m.calibrationRevisionId,originInputRevisionId:inputId,createdAt,createdBy});
  for(const row of rows){
   const use=sample.content.uses.find(x=>x.id===row.sampleUseId),req=sample.content.requirements.find(x=>x.id===use.requirementId),coverage=reserve.coverages.find(x=>x.sampleUseId===use.id),linkId=key+'-LINK-'+(links.length+1),choiceId=key+'-CHOICE-'+(choices.length+1);
   links.push({id:linkId,observationId,resultSetRevisionId:setId,inspectionId:p.inspection.id,collectionId:sample.content.collectionId,requirementId:req.id,sampleUseId:use.id,groupId:use.groupId,pieceId:piece.id,criterionSourceId:req.criterionSourceId,planRevisionId:p.planRevisionId,planItemId:req.planItemId,characteristicId:m.characteristicId,characteristicRevisionId:req.characteristicRevisionId,observationKind:'measured',observationScopeKind:'sample',observationSampleNo:m.sampleNo,requirementSampleNo:use.requirementSampleNo,originInputRevisionId:inputId,physicalContractCode:'quality.physical-effect-origin.1',attemptCoverageId:coverage.id,attemptPieceId:member.id,attemptId:reserve.attempt.id,pieceOutcomeId:effect.id,outcomeRevisionNo:effect.revisionNo,outcomePhysicalEffect:effect.physicalEffect,outcomeOperatorIdentityState:effect.operatorIdentityState,outcomeOperatorId:effect.actualOperatorId,outcomeStartedAt:effect.startedAt,outcomeFinishedAt:effect.finishedAt,measurementMeasuredAt:m.measuredAt,measuredById:m.actualMeasurerId,createdAt,createdBy});
   const selection=p.resultChoices.find(x=>x.sampleUseId===use.id);
   choices.push({id:choiceId,resultSetRevisionId:setId,inspectionId:p.inspection.id,observationId,observationKind:'measured',observationScopeKind:'sample',observationSampleNo:m.sampleNo,sampleUseId:use.id,requirementId:req.id,criterionSourceId:req.criterionSourceId,pieceId:piece.id,groupId:use.groupId,collectionId:sample.content.collectionId,originKind:'measured_link',measuredLinkId:linkId,measuredPhysicalContractCode:'quality.physical-effect-origin.1',unmeasuredOriginId:null,unmeasuredSamplingOriginKind:null,handlingPolicyRevisionId:f.selectionPolicy.handlingPolicyRevisionId,selectionAction:selection.selectionAction,selectionReason:selection.selectionReason,selectionApprovalBindingId:null,selectionSourceInputRevisionId:inputId,previousChoiceId:null,previousResultSetRevisionId:null,createdAt,createdBy});
  }
 }
 const inspectionAfter={...clone(sample.sourceBefore.inspection),version:(BigInt(p.inspection.expectedVersion)+1n).toString(),status:'submitted',decision:'pending',inspectedAt:p.inspectedAt,inspectorId:p.actualInspectorId,currentResultSetRevisionId:setId};
 const result={inspectionId:p.inspection.id,inspectionVersion:inspectionAfter.version,resultSetRevisionId:setId,submissionInputRevisionId:inputId,resultIds:observations.map(x=>x.id),observationMappings:p.measurements.map(m=>{const obs=observations.find(x=>x.sampleNo===m.sampleNo);return {clientObservationKey:m.clientObservationKey,observationId:obs.id,observationKind:'measured',origins:links.filter(x=>x.observationId===obs.id).map(x=>({kind:'measured',criterionSourceId:x.criterionSourceId,sampleUseId:x.sampleUseId,measuredLinkId:x.id}))};}),choiceMappings:choices.map(x=>({sampleUseId:x.sampleUseId,choiceId:x.id,clientObservationKey:p.resultChoices.find(y=>y.sampleUseId===x.sampleUseId).clientObservationKey,observationId:x.observationId})),sourceDeclarationState:'complete',measurementEligibility:'complete'};
 return {id:receiptId,key,commandCode:'inspection.submitResult',actionVariantKey:'AV458-89068fbf8cdd1fbf5671',business:clone(view.business),sourceBefore:clone(source),input,resultSet,observations,measurements,links,choices,inspectionAfter,sourceChecks:clone(view.sourceChecks),assessments:clone(view.assessments),result,createdAt,createdBy,effects:{qualityReleased:false,physicalStateChanged:false,stockChanged:false,measurementRepeated:false,parentRewritten:false},outbox:{id:key+'-OUTBOX',receiptId},localOnly:true};
}
export function readInspectionResultFacts(ctx,s){
 if(!s)return {status:'none'};
 if(!permitted(ctx,s))return {status:'restricted'};
 if(s.pending||['outcomeState','startState','measurementState','samplingState','taskState','reportState','issueState'].some(k=>ctx[k]?.pending))return {status:'pending'};
 if(!s.receipts?.length)return {status:'none'};
 try{if(s.receipts.length!==1)throw Error('multiple results');const r=s.receipts[0],view=readInspectionResultSource(ctx,r.business.payload.measurements.map(x=>x.numericValue),r.sourceBefore.current),{integrityDigest,...body}=r;if(view.status!=='ready'||digest(body)!==integrityDigest||!same(body,derive(ctx,view)))throw Error('original mapping');return {status:'known',receiptId:r.id,inspectionVersion:r.inspectionAfter.version,inspectionStatus:'submitted',decision:'pending',inspectorId:r.inspectionAfter.inspectorId,inspectorName:r.sourceBefore.current.inspectorDuty.name,inspectedAt:r.inspectionAfter.inspectedAt,measurementCount:r.measurements.length,useCount:r.choices.length,sourceChecks:r.sourceChecks,qualityReleased:false};}catch{return {status:'incomplete'};}
}
export function readInspectionResult(ctx,s){
 if(!permitted(ctx,s))return {status:'restricted',issues:['当前原值或前链读取受限，保原提交编号。']};
 if(s.pending)return {status:'pending',issues:['原检验提交结果尚未确定，只查原编号，不重复测量或提交。']};
 if(s.receipts.length){const facts=readInspectionResultFacts(ctx,s);return {status:facts.status==='known'?'recorded':facts.status,facts,issues:facts.status==='known'?[]:['原值结果与原前链待核，不另建结果集。']};}
 return readInspectionResultSource(ctx,s.values);
}
const frame=(ctx,s)=>canonical({view:readInspectionResult(ctx,s),canSubmit:s.canSubmit});
export function inspectionResultReducer(s,a){
 const ctx=a.ctx,fail=error=>({...s,error});
 if(a.type==='CURRENT'){if((s.pending||s.receipts.length)&&('values' in a))return fail('已提交原值保持原件；修改须另走更正，不改旧结果。');return {...s,...Object.fromEntries(['canRead','canSubmit','values'].filter(k=>k in a).map(k=>[k,clone(a[k])])),read:null,ack:false,error:''};}
 if(a.type==='ACK')return {...s,ack:!!a.value};
 if(a.type==='QUERY'){if(!permitted(ctx,s))return fail('当前读取受限，保原提交编号。');if(!s.pending)return s;if(readInspectionResultFacts(ctx,{...s,pending:null}).status!=='known')return fail('原结果集与完整前链尚未核齐，不清未知。');return a.completed?{...s,pending:null,error:''}:fail('原提交仍未确定，只查原编号，不重复提交。');}
 if(s.pending)return fail('提交结果未知，只查原编号。');
 const view=readInspectionResult(ctx,s);
 if(a.type==='READ')return view.status==='ready'?{...s,read:{frame:frame(ctx,s)},ack:false,error:''}:fail(view.issues.join(' '));
 if(a.type!=='SUBMIT')return s;
 if(s.receipts.length)return fail('已有本次原结果集，不重复提交。');
 if(!s.canSubmit||view.status!=='ready'||!s.read||!s.ack||s.read.frame!==frame(ctx,s))return fail(view.issues.join(' ')||'先核全部原值、逐用途选择和当前权限，再确认提交。');
 const receipt=derive(ctx,view);receipt.integrityDigest=digest(receipt);
 return {...s,receipts:[receipt],pending:a.unknown?{key:receipt.key,receiptId:receipt.id}:null,read:null,ack:false,error:''};
}
