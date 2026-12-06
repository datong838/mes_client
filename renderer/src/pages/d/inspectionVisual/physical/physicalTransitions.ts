// @ts-nocheck — 视觉稿移植（八十九节）
import {clone,digest,id,uuid,version,nextVersion,utc6,instant,same} from './physicalCodec';

// Pure, isolated semantic transition candidate. This does not grant admission or
// commit anything. The private owner layer must validate the independent source,
// whole frozen frame and current rights before adopting this returned candidate.
const fail=message=>{throw new Error(message);};
const requireThat=(condition,message)=>{if(!condition)fail(message);};
const unique=(rows,key,label)=>{
  requireThat(Array.isArray(rows),label+'不是完整列表。');
  const keys=rows.map(key);
  requireThat(keys.every(x=>typeof x==='string'&&x.length>0)&&new Set(keys).size===keys.length,label+'含重复或缺失真实身份。');
  return new Map(rows.map((r,i)=>[keys[i],r]));
};
const exactMembers=(left,right,label)=>requireThat(left.length===right.length&&new Set(left).size===left.length&&left.every(x=>right.includes(x)),label+'不是完整双射。');
const cas=(ref,control,label)=>{
  requireThat(ref&&control&&uuid(control.id)&&version(control.version),label+'当前控制不完整。');
  requireThat(ref.id===control.id&&version(ref.expectedVersion)&&ref.expectedVersion===control.version,label+'已变化，先重读原头。');
};
const affected=(type,control)=>({objectType:type,objectId:control.id,revisionRef:{kind:'cas',committedVersion:control.version}});
function currentPiece(piece,a){
  requireThat(piece&&piece.control&&uuid(piece.id)&&uuid(piece.control.id)&&version(piece.control.version),'缺真实样件控制。');
  requireThat(piece.collectionId===a.collection.id&&piece.inspectionId===a.inspection.id&&piece.lotId===a.inspection.lotId,'样件固定集合/检验/批次错父。');
  const e=piece.control.currentEvent;
  requireThat(e&&e.controlId===piece.control.id&&e.pieceId===piece.id&&e.collectionId===a.collection.id&&e.inspectionId===a.inspection.id,'样件当前事件与真实父不符。');
  requireThat(e.afterVersion===piece.control.version&&e.afterPhysicalStatus===piece.physicalStatus&&e.afterCustodyStatus===piece.custodyStatus,'样件当前头/版/双状态与事件不符。');
  requireThat(uuid(e.id),'样件当前事件身份无效。');
  const historical=a.history?.pieceEvents?.find(x=>x.id===e.id);
  requireThat(historical&&same(historical,e),'当前事件与原历史同身份原件不等。');
  if(e.beforeVersion==='0')requireThat(e.afterVersion==='1'&&e.previousId===null&&e.beforePhysicalStatus===null&&e.beforeCustodyStatus===null&&e.action==='created','created必须真实0→1及NULL前链/前状态。');
  else{
    requireThat(version(e.beforeVersion)&&nextVersion(e.beforeVersion)===e.afterVersion&&uuid(e.previousId)&&e.action!=='created','普通事件不得伪初生或跳版。');
    const previous=a.history.pieceEvents.find(x=>x.id===e.previousId);
    requireThat(previous&&previous.controlId===e.controlId&&previous.pieceId===e.pieceId&&previous.collectionId===e.collectionId&&previous.inspectionId===e.inspectionId&&previous.afterVersion===e.beforeVersion&&previous.afterPhysicalStatus===e.beforePhysicalStatus&&previous.afterCustodyStatus===e.beforeCustodyStatus,'当前事件前指针/版/双状态错父。');
  }
  requireThat(Number.isSafeInteger(piece.completedPhysicalAttempts)&&piece.completedPhysicalAttempts>=0,'真实物理尝试次数无效。');
  const happened=new Set((a.history?.outcomes||[]).filter(x=>x.pieceId===piece.id&&['none','consumed','damaged'].includes(x.physicalEffect)).map(x=>x.attemptId));
  requireThat(piece.completedPhysicalAttempts===happened.size,'物理次数与完整不同已发生attempt原件不符。');
  if(e.pieceOutcomeId!==null&&e.pieceOutcomeId!==undefined){
    const outcome=a.history?.outcomes?.find(x=>x.id===e.pieceOutcomeId);
    requireThat(outcome&&outcome.pieceId===piece.id&&outcome.attemptId===e.attemptId&&outcome.attemptPieceId===e.attemptPieceId&&outcome.collectionId===a.collection.id&&outcome.inspectionId===a.inspection.id,'当前样件事件所指原逐件效果缺失或错父。');
  }
  requireThat(['available','reserved','consumed','unusable','unknown'].includes(piece.physicalStatus)&&['in_storage','in_operation','transferred_out','disposed','unknown'].includes(piece.custodyStatus),'样件双轴状态无效。');
  if(piece.physicalStatus==='reserved')requireThat(uuid(piece.activeAttemptId),'reserved样件缺真实活动尝试。');
  if(['available','consumed','unusable'].includes(piece.physicalStatus))requireThat(piece.activeAttemptId===null,'终结/可用物理状态仍占活动尝试。');
  if(piece.custodyStatus==='disposed')requireThat(['consumed','unusable'].includes(piece.physicalStatus),'已销毁样件物理状态矛盾。');
  if(piece.custodyStatus==='in_storage')requireThat(uuid(piece.keeperId)&&uuid(piece.storageLocationId),'库内保管缺真实人或地点。');
}
function currentAttempt(a){
  const t=a.attempt,c=t?.control,r=c?.currentResolution;
  requireThat(t&&uuid(t.id)&&uuid(c?.id)&&version(c?.version)&&r,'缺真实原尝试与当前处置。');
  requireThat(t.collectionId===a.collection.id&&t.inspectionId===a.inspection.id,'尝试根与集合/检验不符。');
  requireThat(r.attemptId===t.id&&r.controlId===c.id&&r.afterVersion===c.version&&r.afterStatus===t.status,'尝试当前头/状态/版与原处置不符。');
  requireThat(c.status===t.status&&a.history.attemptResolutions.some(x=>x.id===r.id&&same(x,r)),'尝试当前控制或历史原处置不等。');
  if(r.beforeVersion==='0')requireThat(r.afterVersion==='1'&&r.beforeStatus===null&&r.previousId===null&&r.afterStatus==='reserved','尝试初生必须真实0→1预留与空前链。');
  else{const previous=a.history.attemptResolutions.find(x=>x.id===r.previousId);requireThat(version(r.beforeVersion)&&nextVersion(r.beforeVersion)===r.afterVersion&&previous&&previous.attemptId===t.id&&previous.controlId===c.id&&previous.afterVersion===r.beforeVersion&&previous.afterStatus===r.beforeStatus,'尝试普通前链/前状态/版本不符。');}
  requireThat(typeof t.executionKey==='string'&&t.executionKey.length>0&&[...t.executionKey].length<=128,'原执行定位缺失。');
}
function roots(a){
  requireThat(a&&uuid(a.tenantId)&&uuid(a.inspection?.id)&&version(a.inspection?.version)&&uuid(a.inspection?.lotId)&&uuid(a.inspection?.planRevisionId),'固定检验/批次/计划缺失。');
  const c=a.collection,cc=c?.control,r=cc?.currentResolution;
  requireThat(c&&uuid(c.id)&&c.inspectionId===a.inspection.id&&c.lotId===a.inspection.lotId&&c.planRevisionId===a.inspection.planRevisionId,'集合不属于本检验/批次/固定计划。');
  requireThat(cc&&uuid(cc.id)&&version(cc.version)&&r&&r.controlId===cc.id&&r.collectionId===c.id&&r.inspectionId===a.inspection.id&&r.afterVersion===cc.version&&r.afterStatus===cc.status,'集合当前控制与完整原决议不符。');
  requireThat(cc.status==='active','集合当前不可用于本次普通物理尝试记录。');
  unique(a.pieces,x=>x.id,'样件');unique(a.requirements,x=>x.id,'采样义务');unique(a.uses,x=>x.id,'用途');unique(a.groups,x=>x.id,'实际组');
  for(const p of a.pieces)currentPiece(p,a);
  requireThat(a.history&&['attempts','outcomes','pieceEvents','collectionResolutions','attemptResolutions'].every(k=>Array.isArray(a.history[k])),'原历史集合未完整提供。');
}
function groupMembers(a,groupId){
  const g=a.groups.find(x=>x.id===groupId);requireThat(g&&uuid(g.methodRevisionId),'原真实group/method缺失。');
  requireThat(g.collectionId===a.collection.id&&g.inspectionId===a.inspection.id&&g.lotId===a.inspection.lotId,'实际组跨原集合/检验/批次。');
  const pieces=a.pieces.filter(x=>x.groupId===groupId);requireThat(pieces.length>0&&pieces.length<=500,'本次完整样件预算不符。');
  exactMembers(g.pieceIds,pieces.map(x=>x.id),'组内样件');
  const req=a.requirements.filter(x=>x.groupId===groupId),uses=a.uses.filter(x=>x.groupId===groupId);
  requireThat(req.length>0&&uses.length>0&&uses.length<=50000,'本组真实义务/用途缺失或超预算。');
  requireThat(g.requiredPieceCount===pieces.length&&g.required===req.some(x=>x.required===true),'组实际件数或原required合成不符。');
  unique(pieces,x=>String(x.pieceNo),'组内实样编号');exactMembers(pieces.map(x=>String(x.pieceNo)),Array.from({length:pieces.length},(_,i)=>String(i+1)),'实际piece_no');
  if(g.sharingMode==='independent')requireThat(req.length===1,'独立采样组不能暗共享多源。');
  const keys=new Set();
  for(const u of uses){const r=req.find(x=>x.id===u.requirementId);requireThat(r&&u.collectionId===a.collection.id&&u.inspectionId===a.inspection.id&&u.criterionSourceId===r.criterionSourceId&&pieces.some(x=>x.id===u.pieceId),'用途跨实际组/来源/样件。');requireThat(Number.isSafeInteger(u.requirementSampleNo)&&u.requirementSampleNo>0,'用途编号无效。');const k=r.id+'/'+u.pieceId;requireThat(!keys.has(k),'同源同件用途重复。');keys.add(k);}
  for(const r of req){const rows=uses.filter(x=>x.requirementId===r.id);requireThat(Number.isSafeInteger(r.minimumSampleSize)&&r.minimumSampleSize>0&&typeof r.required==='boolean','原采样义务类型无效。');requireThat(rows.length===r.minimumSampleSize,'本组逐源用途数与固定义务不符。');exactMembers(rows.map(x=>String(x.requirementSampleNo)),Array.from({length:rows.length},(_,i)=>String(i+1)),'逐源用途编号');}
  return {g,pieces,req,uses};
}
const logicalFacts=e=>({physicalEffect:e.physicalEffect,startedAt:e.startedAt,finishedAt:e.finishedAt,observedAt:e.observedAt,actors:e.actors,originInputRevisionId:e.originInputRevisionId});
const storedFacts=e=>({physicalEffect:e.physicalEffect,startedAt:e.startedAt,finishedAt:e.finishedAt,observedAt:e.observedAt,actors:{actualOperatorId:e.actualOperatorId,actualReporterId:e.actualReporterId,operatorIdentityState:e.operatorIdentityState},originInputRevisionId:e.originInputRevisionId});
function archiveCurrent(a){
  if(!a.attempt)return;
  a.attemptArchive??={};
  a.attemptArchive[a.attempt.id]={attempt:clone(a.attempt),attemptPieces:clone(a.attemptPieces),coverages:clone(a.coverages),outcomes:clone(a.outcomes)};
}
export function selectPhysicalAttempt(original,attemptId){
  roots(original);
  const a=clone(original);archiveCurrent(a);
  const selected=a.attemptArchive?.[attemptId];requireThat(selected,'没有该本地真实尝试的完整当前快照。');
  a.attempt=clone(selected.attempt);a.attemptPieces=clone(selected.attemptPieces);a.coverages=clone(selected.coverages);a.outcomes=clone(selected.outcomes);a.selectedGroupId=a.attempt.groupId;
  currentAttempt(a);return a;
}
export function selectPhysicalGroup(original,groupId){
  roots(original);const a=clone(original);groupMembers(a,groupId);archiveCurrent(a);
  const candidates=Object.values(a.attemptArchive||{}).filter(x=>x.attempt.groupId===groupId);
  if(candidates.length){
    requireThat(candidates.every(x=>utc6(x.attempt.reservedAt)),'本组原尝试缺真实准备时点，不能猜最新。');
    candidates.sort((x,y)=>instant(x.attempt.reservedAt)<instant(y.attempt.reservedAt)?1:instant(x.attempt.reservedAt)>instant(y.attempt.reservedAt)?-1:0);
    requireThat(candidates.length<2||candidates[0].attempt.reservedAt!==candidates[1].attempt.reservedAt,'本组当前原尝试排序存在歧义。');
    return selectPhysicalAttempt(a,candidates[0].attempt.id);
  }
  a.selectedGroupId=groupId;a.attempt=null;a.attemptPieces=[];a.coverages=[];a.outcomes=[];
  return a;
}

export function applyPhysicalTransition(kind,payload,original,ctx){
  requireThat(['record','reserve','start','cancel','outcome','reconcile'].includes(kind),'未知物理动作。');
  requireThat(ctx&&typeof ctx.nonce==='string'&&ctx.nonce.length>0&&typeof ctx.key==='string'&&ctx.key.length>0&&utc6(ctx.at)&&uuid(ctx.receiptId)&&uuid(ctx.actorId),'本次候选writer上下文缺完整原身份/时点。');
  if(kind==='record')fail('QLT02-COLLECTION-CREATED-ORIGIN-01：普通集合完整出生仍incomplete，待根裁定原impact/批准职责。');
  roots(original);
  requireThat(ctx.tenantId===original.tenantId,'本次writer与原聚合跨租户。');
  if(original.lastTransitionAt!==undefined)requireThat(utc6(original.lastTransitionAt)&&instant(ctx.at)>=instant(original.lastTransitionAt),'本次记录完成时点不能倒退到已提交前。');
  const a=clone(original),p=clone(payload),source=ctx.source;
  requireThat(source&&source.resolved&&source.input&&uuid(source.input.id),'缺独立原输入/服务解析事实。');
  requireThat(p.sourceInputRevisionId===source.input.id,'本动作没有引用同一原输入。');
  const written={attempts:[],resolutions:[],pieceEvents:[],outcomes:[]},objects=[];
  const allocate=(type,key)=>id(ctx.nonce,type,ctx.key+'/'+key);
  const eventFor=(piece,action,afterPhysicalStatus,activeAttemptId,details,attemptPieceId=null,pieceOutcomeId=null)=>{
    const previous=piece.control.currentEvent,beforeVersion=piece.control.version,afterVersion=nextVersion(beforeVersion);
    const e={id:allocate('piece_event',piece.id),controlId:piece.control.id,pieceId:piece.id,collectionId:a.collection.id,inspectionId:a.inspection.id,beforeVersion,afterVersion,beforePhysicalStatus:piece.physicalStatus,afterPhysicalStatus,beforeCustodyStatus:piece.custodyStatus,afterCustodyStatus:piece.custodyStatus,previousId:previous.id,action,attemptId:a.attempt.id,attemptPieceId,pieceOutcomeId,sourceInputRevisionId:p.sourceInputRevisionId,actualStateOperatorId:p.actualStateOperatorId||p.responsibleOperatorId,occurredAt:ctx.at,receiptId:ctx.receiptId,details:clone(details)};
    e.localContentDigest=digest(e);piece.physicalStatus=afterPhysicalStatus;piece.activeAttemptId=activeAttemptId;piece.control.version=afterVersion;piece.control.currentEvent=clone(e);written.pieceEvents.push(e);a.history.pieceEvents.push(clone(e));objects.push(affected('quality_sample_piece_control',piece.control));
  };
  const resolutionFor=(status,details,birth=false)=>{
    const t=a.attempt,c=t.control,previous=c.currentResolution||null;
    const beforeVersion=birth?'0':c.version,afterVersion=birth?'1':nextVersion(c.version);
    requireThat(birth?!previous:!!previous,'尝试前链不完整。');
    const r={id:allocate('attempt_resolution',t.id),controlId:c.id,attemptId:t.id,beforeVersion,afterVersion,beforeStatus:birth?null:t.status,afterStatus:status,previousId:previous?.id||null,sourceInputRevisionId:p.sourceInputRevisionId,actualStateOperatorId:p.actualStateOperatorId||p.responsibleOperatorId,receiptId:ctx.receiptId,occurredAt:ctx.at,details:clone(details)};
    r.localContentDigest=digest(r);c.version=afterVersion;c.status=status;c.currentResolution=clone(r);t.status=status;written.resolutions.push(r);a.history.attemptResolutions.push(clone(r));objects.push(affected('quality_measurement_attempt_control',c));return r;
  };
  const pieceState=x=>({pieceId:x.id,controlId:x.control.id,version:x.control.version,physicalStatus:x.physicalStatus,custodyStatus:x.custodyStatus});
  const attemptResult=()=>({attemptId:a.attempt.id,controlId:a.attempt.control.id,version:a.attempt.control.version,status:a.attempt.status});
  let result;
  if(kind==='reserve'){
    cas(p.inspection,{id:a.inspection.id,version:a.inspection.version},'检验');cas(p.collectionControl,a.collection.control,'集合');
    const {g,pieces,uses}=groupMembers(a,p.groupId);
    unique(p.pieceControls,x=>x.id,'来稿样件控制');exactMembers(p.pieceControls.map(x=>x.id),pieces.map(x=>x.control.id),'准备样件');
    exactMembers(p.sampleUseIds,uses.map(x=>x.id),'准备用途');
    for(const piece of pieces){cas(p.pieceControls.find(x=>x.id===piece.control.id),piece.control,'样件');requireThat(piece.physicalStatus==='available'&&piece.custodyStatus==='in_storage'&&piece.activeAttemptId===null,'样件尚不可用于新物理尝试。');requireThat(utc6(piece.retentionUntil)&&instant(ctx.at)<instant(piece.retentionUntil),'留样已过期，不能普通新尝试。');for(const old of a.history.outcomes.filter(x=>x.pieceId===piece.id&&x.finishedAt!==null))requireThat(utc6(old.finishedAt)&&instant(old.finishedAt)<=instant(ctx.at),'新准备不得早于该实样原实际完成。');}
    requireThat(uuid(p.responsibleOperatorId)&&['initial','retest'].includes(p.attemptKind),'原责任人/尝试种类缺失。');
    if(pieces.some(x=>x.completedPhysicalAttempts>0))requireThat(p.attemptKind==='retest','已实际发生的样件必须真复测，不能再initial/NULL批准。');
    if(p.attemptKind==='initial')requireThat(p.retestOfAttemptId===null&&p.retestApproval===null,'initial必须保真NULL复测字段。');
    if(p.attemptKind==='retest'){const previous=a.attempt?.id===p.retestOfAttemptId?a.attempt:a.attemptArchive?.[p.retestOfAttemptId]?.attempt;requireThat(previous&&previous.groupId===g.id&&previous.methodRevisionId===g.methodRevisionId&&['completed','failed'].includes(previous.status),'复测原尝试不同根、方法或未终结。');requireThat(source.resolved.retestAdmitted===true,'复测完整政策/原批准尚未独立准入。');}
    requireThat(!a.attempt||a.attempt.groupId!==g.id||!['reserved','started','unknown'].includes(a.attempt.status),'同组仍有未终结原尝试。');
    requireThat(typeof source.resolved.executionKey==='string'&&source.resolved.executionKey.length>0&&[...source.resolved.executionKey].length<=128,'缺独立原执行定位，不从command key猜补。');
    if(a.attempt){archiveCurrent(a);if(!a.history.attempts.some(x=>x.id===a.attempt.id&&x.control.version===a.attempt.control.version))a.history.attempts.push(clone(a.attempt));}
    const attemptId=allocate('attempt','root'),controlId=allocate('attempt_control','root');
    a.attempt={id:attemptId,executionKey:source.resolved.executionKey,kind:p.attemptKind,retestOfAttemptId:p.retestOfAttemptId,status:'reserved',inspectionId:a.inspection.id,collectionId:a.collection.id,groupId:g.id,methodRevisionId:g.methodRevisionId,responsibleOperatorId:p.responsibleOperatorId,sourceInputRevisionId:p.sourceInputRevisionId,reservedAt:ctx.at,reservationReceiptId:ctx.receiptId,control:{id:controlId,version:'1',status:'reserved',formalSubjectKind:'quality_measurement_attempt_control',currentResolution:null}};
    a.attemptPieces=pieces.map(x=>({id:allocate('attempt_piece',x.id),attemptId,pieceId:x.id,groupId:g.id,collectionId:a.collection.id,inspectionId:a.inspection.id,observedPieceVersion:x.control.version}));
    a.coverages=uses.map(x=>({id:allocate('attempt_coverage',x.id),attemptId,attemptPieceId:a.attemptPieces.find(y=>y.pieceId===x.pieceId).id,pieceId:x.pieceId,sampleUseId:x.id,requirementId:x.requirementId,criterionSourceId:x.criterionSourceId}));
    a.outcomes=[];written.attempts.push(clone(a.attempt));resolutionFor('reserved',{physicalEffect:'not_started',startedAt:null,finishedAt:null},true);
    for(const piece of pieces)eventFor(piece,'reserved','reserved',attemptId,{physicalEffect:'not_started'},a.attemptPieces.find(x=>x.pieceId===piece.id).id);
    result={attempt:attemptResult(),pieces:pieces.map(x=>({piece:pieceState(x),attemptPieceId:a.attemptPieces.find(y=>y.pieceId===x.id).id})),coverages:a.coverages.map(x=>({sampleUseId:x.sampleUseId,attemptCoverageId:x.id,attemptPieceId:x.attemptPieceId}))};
  }else{
    currentAttempt(a);cas(p.attemptControl,a.attempt.control,'原尝试');
    unique(a.attemptPieces,x=>x.id,'原尝试成员');requireThat(a.attemptPieces.length>0&&a.attemptPieces.length<=500,'原尝试完整成员预算不符。');
    const {pieces}=groupMembers(a,a.attempt.groupId);exactMembers(a.attemptPieces.map(x=>x.pieceId),pieces.map(x=>x.id),'原尝试样件');
    for(const m of a.attemptPieces)requireThat(m.attemptId===a.attempt.id&&pieces.some(x=>x.id===m.pieceId),'原尝试成员错父。');
    requireThat(uuid(p.actualStateOperatorId),'状态处置实际员工缺失。');
    if(kind==='start'){
      requireThat(a.attempt.status==='reserved','仅原reserved尝试可记录实际开始。');
      exactMembers(p.startedAttemptPieceIds,a.attemptPieces.map(x=>x.id),'实际开始成员');requireThat(utc6(p.startedAt)&&instant(p.startedAt)<=instant(ctx.at),'实际开始时点无效或晚于记录。');
      requireThat(utc6(a.attempt.reservedAt)&&instant(p.startedAt)>=instant(a.attempt.reservedAt),'实际开始早于本次普通新准备；须独立历史重建路径，不能伪新准备。');
      const authority=p.startAuthority;requireThat(authority&&((authority.kind==='native'&&uuid(authority.nativeExecutionId)&&Object.keys(authority).length===2)||(authority.kind==='controlled_manual'&&uuid(authority.manualAssignmentInputRevisionId)&&Object.keys(authority).length===2)),'真实启动依据分支不完整。');
      const r=resolutionFor('started',{physicalEffect:'unknown',startedAt:p.startedAt,finishedAt:null,startAuthority:authority});a.attempt.startedAt=p.startedAt;
      for(const piece of pieces){requireThat(piece.activeAttemptId===a.attempt.id&&piece.physicalStatus==='reserved','开始前原排他占用已变。');eventFor(piece,'started','reserved',a.attempt.id,{startedAt:p.startedAt},a.attemptPieces.find(x=>x.pieceId===piece.id).id);}
      result={attempt:attemptResult(),resolutionId:r.id,pieceStates:pieces.map(pieceState)};
    }else if(kind==='cancel'){
      requireThat(a.attempt.status==='reserved','开始/unknown不能确证未开始取消。');
      requireThat(uuid(p.notStartedInputRevisionId)&&uuid(p.dispatchFenceProofInputRevisionId)&&source.resolved.notStarted===true&&source.resolved.dispatchFenceClosed===true&&source.resolved.executionKey===a.attempt.executionKey,'缺原执行同根未开始与封派发两证据。');
      const proof=source.resolved.notStartedOriginal?.body;
      requireThat(proof&&proof.attemptId===a.attempt.id&&proof.executionKey===a.attempt.executionKey&&proof.notStarted===true&&proof.notStartedInputRevisionId===p.notStartedInputRevisionId&&uuid(proof.actualEmployeeId)&&utc6(proof.observedAt)&&instant(proof.observedAt)>=instant(a.attempt.reservedAt)&&instant(proof.observedAt)<=instant(ctx.at),'未开始原证据缺准确报告员工/实际观察时点/同尝试关系。');
      exactMembers(proof.attemptPieceIds,a.attemptPieces.map(x=>x.id),'未开始原证据成员');
      requireThat(a.outcomes.length===0&&!a.history.outcomes.some(x=>x.attemptId===a.attempt.id),'原尝试已有逐件效果，不可假初版未开始取消。');
      const members=pieces.map(piece=>({attemptPieceId:a.attemptPieces.find(m=>m.pieceId===piece.id).id,pieceId:piece.id,physicalEffect:'not_started',startedAt:null,finishedAt:null,observedAt:proof.observedAt,actualReporterId:proof.actualEmployeeId,actualOperatorId:null,operatorIdentityState:'not_started',notStartedInputRevisionId:p.notStartedInputRevisionId,dispatchFenceProofInputRevisionId:p.dispatchFenceProofInputRevisionId,reportInputRevisionId:p.sourceInputRevisionId}));
      const r=resolutionFor('cancelled',{physicalEffect:'not_started',startedAt:null,finishedAt:null,notStartedInputRevisionId:p.notStartedInputRevisionId,dispatchFenceProofInputRevisionId:p.dispatchFenceProofInputRevisionId,originalExecutionKey:a.attempt.executionKey,members});
      a.outcomes=[];
      for(const piece of pieces){
        requireThat(piece.activeAttemptId===a.attempt.id&&piece.physicalStatus==='reserved','取消前原占用已变。');
        const member=a.attemptPieces.find(x=>x.pieceId===piece.id);
        requireThat(!a.history.pieceEvents.some(x=>x.attemptId===a.attempt.id&&x.attemptPieceId===member.id&&x.action==='started'),'原件已记开始，不能倒写未开始效果。');
        eventFor(piece,'outcome_recorded','available',null,{physicalEffect:'not_started',reason:'cancelBeforeStart',notStartedInputRevisionId:p.notStartedInputRevisionId,dispatchFenceProofInputRevisionId:p.dispatchFenceProofInputRevisionId,observedAt:proof.observedAt,actualReporterId:proof.actualEmployeeId,actualOperatorId:null,operatorIdentityState:'not_started',startedAt:null,finishedAt:null},member.id,null);
      }
      result={attempt:attemptResult(),resolutionId:r.id,pieceStates:pieces.map(pieceState)};
    }else{
      requireThat(kind==='outcome'||kind==='reconcile','未知结果动作。');
      requireThat(['reserved','started','unknown'].includes(a.attempt.status),'原终态不得当新物理结果重做。');
      if(kind==='reconcile')requireThat(a.attempt.status==='unknown'&&p.originalExecutionKey===a.attempt.executionKey&&source.resolved.executionKey===a.attempt.executionKey&&source.resolved.reconciliationAdmitted===true,'原unknown执行或独立归约批准/依赖未齐。');
      requireThat(typeof source.resolved.measurementFailed==='boolean','原测量结果状态来源缺失，不能默认成功。');
      unique(p.pieceEffects,x=>x.attemptPieceId,'来稿逐件效果');exactMembers(p.pieceEffects.map(x=>x.attemptPieceId),a.attemptPieces.map(x=>x.id),'完整逐件效果');
      unique(a.outcomes,x=>x.attemptPieceId,'当前逐件效果');
      const changed=[],next=[];
      for(const e of p.pieceEffects){
        const member=a.attemptPieces.find(x=>x.id===e.attemptPieceId),piece=pieces.find(x=>x.id===e.pieceId),old=a.outcomes.find(x=>x.attemptPieceId===e.attemptPieceId);
        requireThat(member&&piece&&member.pieceId===piece.id,'逐件效果跨原样件/尝试。');
        requireThat(old?same(e.previousOutcome,{id:old.id,revisionNo:old.revisionNo}):e.previousOutcome===null,'逐件效果前版不是确切原头。');
        requireThat(['not_started','none','consumed','damaged','unknown'].includes(e.physicalEffect)&&utc6(e.observedAt)&&instant(e.observedAt)<=instant(ctx.at)&&uuid(e.originInputRevisionId),'逐件效果/观察时点/原输入无效。');
        const actors=e.actors;requireThat(actors&&uuid(actors.actualReporterId)&&['confirmed','unknown','not_started'].includes(actors.operatorIdentityState),'实际报告/检测身份分支不完整。');
        requireThat(actors.operatorIdentityState==='confirmed'?uuid(actors.actualOperatorId):actors.actualOperatorId===null,'未知/未发生实际人必须NULL，确认人必须真实身份。');
        for(const t of [e.startedAt,e.finishedAt])requireThat(t===null||utc6(t),'原效果时点不可截断或补假值。');
        if(e.startedAt!==null&&e.finishedAt!==null)requireThat(instant(e.startedAt)<=instant(e.finishedAt),'原开始/完成时点倒置。');
        if(e.startedAt!==null)requireThat(instant(e.startedAt)<=instant(e.observedAt),'原开始晚于观察。');
        if(e.startedAt!==null)requireThat(utc6(a.attempt.reservedAt)&&instant(e.startedAt)>=instant(a.attempt.reservedAt),'逐件实际区间早于本次新准备。');
        const startedEvidence=a.history.pieceEvents.filter(x=>x.attemptId===a.attempt.id&&x.attemptPieceId===e.attemptPieceId&&x.action==='started');
        if(startedEvidence.length)requireThat(startedEvidence.every(x=>e.startedAt===x.details?.startedAt),'逐件结果不能抹掉或改写已记原开始时点。');
        if(e.finishedAt!==null)requireThat(instant(e.finishedAt)<=instant(e.observedAt),'原完成晚于观察。');
        if(e.physicalEffect==='not_started'){
          requireThat(actors.operatorIdentityState==='not_started'&&e.startedAt===null&&e.finishedAt===null,'确证未发生不能有实际人或时间。');
          requireThat(!a.history.pieceEvents.some(x=>x.attemptId===a.attempt.id&&x.attemptPieceId===e.attemptPieceId&&x.action==='started'),'原件已经记录该件实际开始，不能倒改未发生。');
          requireThat(source.resolved.notStarted===true&&source.resolved.dispatchFenceClosed===true&&source.resolved.executionKey===a.attempt.executionKey,'未发生效果缺同原执行/fence证明。');
        }
        else requireThat(actors.operatorIdentityState!=='not_started','已发生/未知效果不能冒未发生身份。');
        if(kind==='reconcile'&&old&&old.physicalEffect!=='unknown'){
          requireThat(e.physicalEffect===old.physicalEffect&&e.startedAt===old.startedAt&&e.finishedAt===old.finishedAt&&e.observedAt===old.observedAt,'归约不得改已知物理效果和原时点。');
          if(old.operatorIdentityState==='confirmed')requireThat(same(storedFacts(old),logicalFacts(e)),'已确认成员须保原人/时点/输入，不重写邻件归约。');
        }
        if(old&&old.physicalEffect==='consumed')requireThat(e.physicalEffect==='consumed','已确认消耗不能由归约复活。');
        if(old&&old.physicalEffect==='damaged')requireThat(e.physicalEffect==='damaged','已确认损坏不能由归约复活。');
        if(old&&same(storedFacts(old),logicalFacts(e))){next.push(clone(old));continue;}
        requireThat(!old||old.revisionNo<2147483647,'原逐件效果修订已达上限。');
        const row={id:allocate('piece_outcome',e.attemptPieceId),resolutionId:allocate('attempt_resolution',a.attempt.id),attemptPieceId:e.attemptPieceId,attemptId:a.attempt.id,pieceId:e.pieceId,collectionId:a.collection.id,inspectionId:a.inspection.id,revisionNo:old?old.revisionNo+1:1,previousOutcomeId:old?.id||null,previousRevisionNo:old?.revisionNo||null,physicalEffect:e.physicalEffect,startedAt:e.startedAt,finishedAt:e.finishedAt,observedAt:e.observedAt,...actors,originInputRevisionId:e.originInputRevisionId,sourceInputRevisionId:p.sourceInputRevisionId,receiptId:ctx.receiptId};
        row.localContentDigest=digest(row);changed.push({row,piece,old});next.push(row);
      }
      requireThat(changed.length>0,'同一原物理事实已登记，按原键/原来源查原记录。');
      const unknown=next.some(x=>x.physicalEffect==='unknown'||x.operatorIdentityState==='unknown'||(x.physicalEffect!=='not_started'&&(x.startedAt===null||x.finishedAt===null)));
      const allNotStarted=next.every(x=>x.physicalEffect==='not_started');
      const status=unknown?'unknown':allNotStarted?'cancelled':source.resolved.measurementFailed?'failed':'completed';
      const r=resolutionFor(status,{physicalEffect:unknown?'unknown':allNotStarted?'not_started':next.some(x=>x.physicalEffect==='consumed')?'consumed':next.some(x=>x.physicalEffect==='damaged')?'damaged':'none',outcomes:next.map(x=>({id:x.id,revisionNo:x.revisionNo})),measurementFailed:source.resolved.measurementFailed});
      for(const {row,piece,old} of changed){
        requireThat(row.resolutionId===r.id,'逐件效果与本次处置错父。'); // Full raw/content materialization remains separate.
        const happened=['none','consumed','damaged'].includes(row.physicalEffect),counted=old&&['none','consumed','damaged'].includes(old.physicalEffect);
        if(happened&&!counted)piece.completedPhysicalAttempts++;
        const physical=row.physicalEffect==='unknown'?'unknown':row.physicalEffect==='consumed'?'consumed':row.physicalEffect==='damaged'?'unusable':'available';
        eventFor(piece,kind==='reconcile'?'reconciled':'outcome_recorded',physical,physical==='unknown'?a.attempt.id:null,{physicalEffect:row.physicalEffect,operatorIdentityState:row.operatorIdentityState},row.attemptPieceId,row.id);
        written.outcomes.push(clone(row));a.history.outcomes.push(clone(row));
      }
      a.outcomes=next;
      result={attempt:attemptResult(),resolutionId:r.id,outcomes:next.map(x=>({attemptPieceId:x.attemptPieceId,pieceId:x.pieceId,pieceOutcomeId:x.id,revisionNo:x.revisionNo,physicalEffect:x.physicalEffect,operatorIdentityState:x.operatorIdentityState,actualOperatorId:x.actualOperatorId,actualReporterId:x.actualReporterId})),pieceStates:pieces.map(pieceState),measurementConsumability:unknown||allNotStarted||next.some(x=>x.physicalEffect==='not_started')?'incomplete_identity_or_effect':'eligible_for_source_checks'};
    }
  }
  for(const piece of a.pieces)currentPiece(piece,a);currentAttempt(a);
  unique(objects,x=>x.objectType+'/'+x.objectId,'实际affectedObjects');
  archiveCurrent(a);
  a.lastTransitionAt=ctx.at;
  return {aggregate:a,result,affectedObjects:objects,written,scope:'offline_semantic_projection_not_full_raw_native_commit'};
}
