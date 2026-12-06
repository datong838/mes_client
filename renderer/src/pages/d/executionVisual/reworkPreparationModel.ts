// @ts-nocheck — 视觉稿移植（八十八节）
import {digest,instant} from '../inspectionStandards/planCodec';
const clone=x=>structuredClone(x),need=(x,m)=>{if(!x)throw Error(m);};
const text=(v,label,max=500)=>need(typeof v==='string'&&v.trim()&&v.length<=max,`填写${label}，最多${max}字`);
const positive=v=>typeof v==='string'&&/^(0|[1-9]\d{0,13})(\.\d{1,6})?$/.test(v)&&/[1-9]/.test(v);
const employee=v=>typeof v==='string'?v.trim().toUpperCase():'';
export const preparationKinds={equipment:'设备',mold:'模具/工装',person:'人员资源',pool:'能力池'};
export const preparationStages={editing:'返工准备待编制',saved:'准备稿已保存，待核对',validated:'准备稿已核，待送审',submitted:'返工准备待独立复核',approved:'准备稿已批准；安排进度见下方'};
export function emptyReworkPreparation(){return {version:'0',draftVersion:'0',stage:'editing',body:null,validation:null,approval:null,approvedRevisions:[],records:[],pending:null,simulation:true,runtimeRegistered:false};}
export function emptyPreparationFields(){return {quantity:'',routeRevision:'',parameterRevision:'',sopRevision:'',bomRevision:'',plannedEmployee:'',qualificationEvidence:'',startsAt:'',endsAt:'',resourceMode:'',resourcePolicy:'',resources:[],materialMode:'',noMaterialPolicy:'',materials:[],sourceCustodyEvidence:'',reinspectionPlan:'',reason:'',confirmed:false,confirmationBinding:''};}
export function preparationBinding(current,receipt){
  need(receipt?.simulation&&!receipt.actualExecutionCreated&&!receipt.stockStateChanged&&receipt.decisionId===current?.decision?.id&&receipt.taskId===current.task.id&&receipt.resultId===current.result.id,'先核本批原返工接收记录，不借其它任务');
  return digest({decision:current.decision,taskId:current.task.id,resultId:current.result.id,qualityCaseId:current.qualityCaseId,qualityVersion:current.qualityVersion,qualityEpoch:current.qualityEpoch,sourceDigest:current.sourceDigest,currentIsolated:current.currentIsolated,receiptId:receipt.id});
}
function validateBody(b,current){
  const f=b.fields;need(/^[1-9]\d{0,8}$/.test(f.quantity)&&BigInt(f.quantity)<=BigInt(current.decision.quantity)&&BigInt(f.quantity)<=BigInt(current.currentIsolated),'准备支数必须为正整支，且不超过本次原返工批准量和当前隔离量');
  for(const [k,l] of [['routeRevision','返工工艺路线修订'],['parameterRevision','返工参数修订'],['sopRevision','返工作业指导修订'],['bomRevision','返工BOM修订'],['plannedEmployee','计划实际作业员工编号'],['qualificationEvidence','计划区间任职、岗位及资格依据'],['sourceCustodyEvidence','原返工批材料位置、货权与可用于返工的依据'],['reinspectionPlan','返工后复检安排'],['reason','本次准备原因']])text(f[k],l);
  const start=instant(f.startsAt+'+08:00'),end=instant(f.endsAt+'+08:00');need(start!==null&&end!==null&&end>start,'计划起止须为有效北京时间且结束晚于开始');
  need(['required','none'].includes(f.resourceMode),'明确本工序是否需要占用资源');
  text(f.resourcePolicy,'本次完整资源范围与适用政策');
  if(f.resourceMode==='none')need(f.resources.length===0,'无资源政策不得夹带资源行');
  else{
    need(f.resources.length>0,'逐项填写完整设备、模具、人员或能力池范围');const seen=new Set();
    for(const row of f.resources){need(Object.hasOwn(preparationKinds,row.kind),'选择实际资源类型');text(row.code,'资源编号',100);const key=row.kind+'|'+row.code.trim();need(!seen.has(key),'相同资源不能重复占用编入本次范围');seen.add(key);need(['exclusive','shared'].includes(row.mode),'明确独占或共享');if(row.mode==='shared'){need(positive(row.quantity),'共享占用量须为严格正数，保留原精度');text(row.unit,'共享占用原单位',30);}else need(!row.quantity&&!row.unit,'独占资源不夹带参考共享量或单位');text(row.evidence,'本资源当前能力、完整占用与计划适用依据');}
    need(f.resources.some(row=>row.kind==='person'&&employee(row.code)===employee(f.plannedEmployee)),'资源范围须包含本次计划实际作业员工，不能只列主机或换成他人');
  }
  need(['required','none'].includes(f.materialMode),'明确是否另需投入材料，空白不等无耗用');
  if(f.materialMode==='none'){need(f.materials.length===0,'无额外材料不能夹带投入行');text(f.noMaterialPolicy,'BOM及无额外材料适用政策');}
  else{need(f.materials.length>0,'逐行列出本次额外投入材料');const seen=new Set();for(const row of f.materials){text(row.code,'投入材料批次',100);text(row.balanceCode,'投入材料来源余额编号',100);const balanceKey=row.balanceCode.trim();need(!seen.has(balanceKey),'同一材料余额合并到一行，不能重复申请');seen.add(balanceKey);need(positive(row.quantity),'额外材料数量须为严格正数，不能舍入成零');text(row.unit,'投入材料原单位',30);text(row.evidence,'投入材料货权、用途及当前可用依据');}}
  need(f.confirmed===true&&f.confirmationBinding===b.binding,'重新核本轮完整业务来源；旧确认不覆盖新来源，准备批准不代正式派工或领料');
}
export function stepReworkPreparation(state,action,{current,receipt,fields,person,employeeCode,role,endpoint='desktop',note,key,expectedVersion,delivery='known',canWrite=true}={},now=Date.now()){
  try{
    const s=clone(state),binding=preparationBinding(current,receipt);
    if(action==='recover'){need(s.pending&&s.records.some(x=>x.key===s.pending.key),'没有待核的原准备办理');s.pending=null;return {ok:true,state:s,recovered:true};}
    need(!s.pending,'原准备办理待核，只查同次结果，不换编号重提');need(canWrite,'本次返工准备写入权限不足，保留原稿与原批准');
    need(expectedVersion===s.version&&key&&!s.records.some(x=>x.key===key),'准备稿版本已变化或办理编号重复');need(['known','unknown'].includes(delivery),'选择本次结果接收情境');
    need((role==='compiler'&&endpoint==='desktop')||(role==='reviewer'&&['desktop','web','mobile'].includes(endpoint)),'编制在专业桌面，独立复核在桌面、Web或移动办理');
    text(person,'本次实际合成人员姓名',100);text(employeeCode,'本次合成员工编号',100);
    const actor={person,employeeCode:employee(employeeCode)};
    if(action==='save'){
      need(role==='compiler'&&!['submitted','approved'].includes(s.stage),'本稿已送审或已批准，先退回或另开修订');
      need(fields&&Array.isArray(fields.resources)&&Array.isArray(fields.materials)&&fields.resources.length<=64&&fields.materials.length<=64,'本稿每类最多64行，保完整范围而非截断');
      s.draftVersion=String(BigInt(s.draftVersion)+1n);s.body={id:s.body?.id||crypto.randomUUID(),draftVersion:s.draftVersion,decisionId:current.decision.id,operation:current.decision.operation,receiptId:receipt.id,taskId:current.task.id,compiledBy:actor,binding,fields:clone(fields),simulation:true,nativeSourcesVerified:false};s.validation=null;s.approval=null;s.stage='saved';
    }else if(action==='revise'){
      need(role==='compiler'&&s.stage==='approved','仅原已批准准备稿另开修订');text(note,'另开返工准备修订原因');s.draftVersion=String(BigInt(s.draftVersion)+1n);s.body={...clone(s.body),id:crypto.randomUUID(),draftVersion:s.draftVersion,compiledBy:actor,binding,fields:{...clone(s.body.fields),confirmed:false,confirmationBinding:''},revisionReason:note};s.validation=null;s.approval=null;s.stage='saved';
    }else{
      need(s.body,'先保存本次返工准备稿');
      if(action==='return'){
        need(role==='reviewer'&&s.stage==='submitted'&&actor.employeeCode!==s.body.compiledBy.employeeCode,'没有可独立退回的准备稿');text(note,'本次独立复核意见');s.approval={...s.approval,state:'returned',reviewer:actor,note};s.validation=null;s.stage='saved';
      }else{
        need(s.body.binding===binding,'本次来源或质量后继已变化，请重新保存完整当前准备稿');
        if(action==='validate'){need(role==='compiler'&&['saved','validated'].includes(s.stage),'先由编制岗核完整准备稿');validateBody(s.body,current);s.validation={binding,bodyDigest:digest(s.body)};s.approval=null;s.stage='validated';}
        else if(action==='submit'){need(role==='compiler'&&s.stage==='validated'&&s.validation?.bodyDigest===digest(s.body),'先核同版完整准备稿');s.approval={id:crypto.randomUUID(),state:'pending',bodyDigest:digest(s.body),binding};s.stage='submitted';}
        else if(action==='approve'){
          need(role==='reviewer'&&s.stage==='submitted'&&s.approval?.state==='pending'&&s.approval.bodyDigest===digest(s.body),'没有对应本版的待独立复核稿');need(actor.employeeCode!==s.body.compiledBy.employeeCode,'编制与独立复核不能是同一合成员工或其别名');text(note,'本次独立复核意见');validateBody(s.body,current);
          s.approval={...s.approval,state:'approved',reviewer:actor,note,approvedAt:new Date(now).toISOString()};s.approvedRevisions.push({body:clone(s.body),approval:clone(s.approval),simulation:true,runtimeRegistered:false,dispatchCreated:false,reservationCreated:false,materialIssued:false,executionCreated:false,stockStateChanged:false});s.stage='approved';
        }else need(false,'未知返工准备动作');
      }
    }
    s.version=String(BigInt(s.version)+1n);s.records.push({id:crypto.randomUUID(),key,action,actor,note:note||null,version:s.version,stage:s.stage,at:new Date(now).toISOString(),bodySnapshot:clone(s.body),approvalSnapshot:clone(s.approval)});if(delivery==='unknown')s.pending={key,action};return {ok:true,state:s,unknown:delivery==='unknown'};
  }catch(e){return {ok:false,state:clone(state),message:e.message};}
}
