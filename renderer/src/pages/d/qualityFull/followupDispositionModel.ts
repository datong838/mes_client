// @ts-nocheck — 视觉稿移植（八十九节）
import {digest} from '../inspectionStandards/planCodec.js';

export const followupTypes = {
  rework: {label:'返工', purpose:'specified_operation', next:'生产与工程岗按原返工任务安排实际返工，返工后另行检验；本决定不启动设备或产生新合格量。'},
  scrap: {label:'报废处置', purpose:'scrap_disposal', next:'仓储及成本责任岗另办实际报废、库存扣减和费用；本决定不执行这些动作。'},
  return_supplier: {label:'退供应商', purpose:'supplier_return', next:'采购与仓储岗另核原采购关系、退供出库、运输及结算；本决定不生成退货或出库。'},
};
const need=(v,m)=>{if(!v)throw Error(m);};
const quantity=v=>{need(typeof v==='string'&&/^(0|[1-9]\d{0,8})$/.test(v),'本次按整支填写数量');return BigInt(v);};
const text=(v,label,max=500)=>{need(typeof v==='string'&&v.trim()&&v.length<=max,`请填写${label}，最多${max}字`);return v;};
export function unassignedDispositionQuantity(s){
  const first=s.approval?.state==='approved'?BigInt(s.disposition.quantity):0n;
  return BigInt(s.registered?.quantity||'0')-first-(s.followupDecisions||[]).reduce((n,d)=>n+BigInt(d.quantity),0n);
}
export function followupProgressLabel(s){
  if(s.followupDraft){
    if(s.followupDraft.binding.epoch!==s.epoch||s.followupDraft.binding.releaseCount!==s.releases.length)return '剩余处置来源已变化，待补正';
    if(s.followupApproval?.state==='pending')return '剩余处置待独立审核';
    if(s.followupApproval?.state==='returned')return '剩余处置已退回，待补正';
    return s.followupValidation?'剩余处置已核，待送审':'剩余处置意见已保存，待核对';
  }
  if(s.followupDecisions?.length)return unassignedDispositionQuantity(s)===0n?'缺陷已分配处置决定，实际执行分别待办':`另有${unassignedDispositionQuantity(s)}支缺陷待分配处置决定`;
  return null;
}
function currentBinding(s){return {epoch:s.epoch,releaseCount:s.releases.length,decisionsDigest:digest(s.followupDecisions||[]),sourceDigest:digest(s.source),resultId:s.resultId,nonconformanceId:s.registered.id};}

// Mutates only the private step copy. These are synthetic decisions, never stock execution.
export function applyFollowupDisposition(s,action,{fields:f,role,note,decision},now){
  need(s.registered&&s.approval?.state==='approved'&&['disposition_approved','partially_released','released'].includes(s.stage),'先取得本批不符合及原有界处置决定');
  const remaining=unassignedDispositionQuantity(s),current=currentBinding(s);
  if(action==='followup_save'){
    need(!s.followupApproval||s.followupApproval.state!=='pending','本稿已送审，先由独立审核岗退回');
    need(remaining>0n,'本批确认缺陷已全部分配处置决定，不能重复占用数量');
    need(Object.hasOwn(followupTypes,f.followupType),'选择返工、报废处置或退供应商');
    const n=quantity(f.followupQuantity),used=s.releases.reduce((n,r)=>n+quantity(r.quantity),0n),isolated=quantity(s.source.initialIsolatedQuantity)-used;
    need(n>0n&&n<=remaining&&n<=isolated,'本次处置不得超过缺陷未处置量或当前隔离量');
    need(quantity(f.followupIsolated)===isolated&&quantity(f.followupUnassigned)===remaining,'当前隔离或未处置量与既有原记录不符，请补完整后继，不在这里改账');
    text(f.followupEvidence,'本次当前来源及处置证据');text(f.followupConditions,'本次处置附加条件');text(f.followupReason,'本次处置原因');
    need(f.followupConfirmed===true,'请明确当前来源、完整后继与本次处置范围为业务核对');
    if(f.followupType==='rework')text(f.followupOperation,'指定返工工序任务编号',100);
    else need(!f.followupOperation,'报废或退供不得夹带返工工序任务');
    s.followupDraft={id:s.followupDraft?.id||crypto.randomUUID(),draftVersion:String(BigInt(s.followupDraft?.draftVersion||'0')+1n),type:f.followupType,purpose:followupTypes[f.followupType].purpose,quantity:String(n),unit:'支',operation:f.followupType==='rework'?f.followupOperation:null,conditions:f.followupConditions,reason:f.followupReason,evidence:f.followupEvidence,isolated:String(isolated),unassigned:String(remaining),binding:current,compilerId:s.actors[role],createdAt:new Date(now).toISOString(),simulation:true,nativeSourcesVerified:false,runtimeRegistered:false,businessFactsWritten:false};
    s.followupValidation=null;s.followupApproval=null;
  }else{
    const d=s.followupDraft;need(d,'先保存本次完整剩余处置意见');
    if(action==='followup_review'&&decision==='return'){
      need(s.followupApproval?.state==='pending'&&s.followupApproval.draftId===d.id,'没有对应本稿的待审批准');
      need(s.actors[role]!==d.compilerId,'剩余处置编制与批准须由不同人员办理');text(note,'本次剩余处置审核意见');
      s.followupApproval.state='returned';s.followupApproval.note=note;s.followupValidation=null;return;
    }
    need(digest(d.binding)===digest(current),'当前来源、已放行分量或其它决定有变化，请重新保存本次当前来源');
    need(quantity(d.quantity)>0n&&quantity(d.quantity)<=remaining,'本批剩余未处置量不足，不得重复分配');
    if(action==='followup_validate'){
      need(s.followupApproval?.state!=='pending','本稿已送审，不能覆盖待审依据');
      s.followupValidation={bodyDigest:digest(d),...current};
    }else if(action==='followup_submit'){
      need(s.followupApproval?.state!=='pending','本稿已在独立审核队列');
      const {bodyDigest,...validated}=s.followupValidation||{};
      need(bodyDigest===digest(d)&&digest(validated)===digest(current),'先核完整当前处置意见');
      s.followupApproval={id:crypto.randomUUID(),state:'pending',draftId:d.id,bodyDigest:digest(d),...current};
    }else if(action==='followup_review'){
      const a=s.followupApproval;need(a?.state==='pending'&&a.draftId===d.id&&a.bodyDigest===digest(d),'没有对应本稿的待审批准');
      need(s.actors[role]!==d.compilerId,'剩余处置编制与批准须由不同人员办理');
      text(note,'本次剩余处置审核意见');need(['approve','return'].includes(decision),'选择批准或退回');
      if(decision==='return'){a.state='returned';a.note=note;s.followupValidation=null;}
      else{
        const approved={...structuredClone(d),approvalId:a.id,approverId:s.actors[role],approvedAt:new Date(now).toISOString(),reviewNote:note,stockStateChanged:false,physicalExecutionCreated:false,qualityReleased:false,executionStatus:'awaiting_separate_execution'};
        s.followupDecisions=[...(s.followupDecisions||[]),approved];s.followupDraft=null;s.followupValidation=null;s.followupApproval=null;
      }
    }else need(false,'未知剩余处置动作');
  }
}
