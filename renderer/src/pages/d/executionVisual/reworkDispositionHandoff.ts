// @ts-nocheck — 视觉稿移植（八十八节）
import {digest} from '../inspectionStandards/planCodec';

const need=(v,m)=>{if(!v)throw Error(m);};
function decisionFor(q,decisionId,source){
  need(q?.simulation&&!q.runtimeRegistered&&!q.pending&&q.scene==='ready','本批质量来源待核或当前不可交接，先回原决定核对');
  need(source?.result?.id===q.resultId&&source.task.id===q.taskId&&source.result.resultState==='rejected','原不通过结果与返工来源批不对应');
  const d=q.followupDecisions?.find(x=>x.id===decisionId);
  need(d?.type==='rework'&&d.purpose==='specified_operation'&&d.operation&&d.approvalId&&d.approverId&&d.compilerId!==d.approverId,'没有同批获准且独立审核的指定工序返工决定');
  need(d.binding?.resultId===q.resultId&&d.binding.nonconformanceId===q.registered?.id&&d.binding.sourceDigest===digest(q.source),'返工决定不对应本批原不符合或固定来源');
  need(d.simulation&&!d.runtimeRegistered&&!d.businessFactsWritten&&d.physicalExecutionCreated===false&&d.stockStateChanged===false&&d.qualityReleased===false,'本入口只接尚未实际执行的合成返工决定');
  need(/^[1-9]\d{0,8}$/.test(d.quantity)&&d.unit==='支','返工原批准量或单位不可识别');
  return d;
}
export function createReworkHandoff(q,qualityOffer,decisionId,source){
  const d=decisionFor(q,decisionId,source);
  need(qualityOffer?.resultId===q.resultId&&qualityOffer.taskId===q.taskId,'本批质量交接入口不对应原结果');
  return {profile:'quality.rework.production-handoff.1',simulation:true,nativeSourcesVerified:false,qualityCaseKey:'quality.same-result.disposition.case:'+q.resultId,qualityCaseId:q.id,qualityVersion:q.version,qualityEpoch:q.epoch,decisionId:d.id,decisionDigest:digest(d),resultId:q.resultId,taskId:q.taskId,qualityOffer,createdAt:new Date().toISOString()};
}
export function readReworkHandoff(offer,q,source){
  need(offer?.simulation&&offer.profile==='quality.rework.production-handoff.1','尚无本批返工决定交接，请先在质量页按原决定交接');
  need(q?.id===offer.qualityCaseId&&q.resultId===offer.resultId&&q.taskId===offer.taskId,'当前质量案例与原交接不是同一批');
  const d=decisionFor(q,offer.decisionId,source);
  need(q.version===offer.qualityVersion&&q.epoch===offer.qualityEpoch&&digest(d)===offer.decisionDigest,'本批质量来源或交接后继已变化，请质量岗重新核原决定再交接');
  return {task:source.task,result:source.result,decision:structuredClone(d),nonconformance:structuredClone(q.registered),qualityCaseId:q.id,qualityVersion:q.version,qualityEpoch:q.epoch,sourceDigest:digest(q.source),currentIsolated:String(BigInt(q.source.initialIsolatedQuantity)-q.releases.reduce((n,r)=>n+BigInt(r.quantity),0n))};
}
export function receiveReworkHandoff(current,{person,role,endpoint,confirmed,existing},now=Date.now()){
  need(!existing,'本决定已有本会话接收原记录，请查看原交接，不重复接收');
  need(['engineer','production'].includes(role)&&['desktop','web'].includes(endpoint),'请由生产或工程接手岗在桌面或Web核对办理');
  need(typeof person==='string'&&person.trim()&&person.length<=100,'填写本次实际合成接手人，最多100字');
  need(confirmed===true,'先核同批、同决定、返工工序、原数量及未完成责任');
  need(current?.decision?.type==='rework','先读取当前本批返工决定');
  return {id:crypto.randomUUID(),decisionId:current.decision.id,approvalId:current.decision.approvalId,taskId:current.task.id,resultId:current.result.id,qualityCaseId:current.qualityCaseId,quantity:current.decision.quantity,unit:current.decision.unit,operation:current.decision.operation,conditions:current.decision.conditions,person,role,endpoint,receivedAt:new Date(now).toISOString(),status:'received_awaiting_rework_preparation',qualityVersion:current.qualityVersion,qualityEpoch:current.qualityEpoch,sourceDigest:current.sourceDigest,simulation:true,nativeSourcesVerified:false,runtimeRegistered:false,businessFactsWritten:false,actualExecutionCreated:false,stockStateChanged:false,outputCreated:false,reinspectionCreated:false};
}
