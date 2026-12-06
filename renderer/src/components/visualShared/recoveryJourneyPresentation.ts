// @ts-nocheck — 视觉稿通用件移植（八十五节）
import {taskHref} from './taskRoute';
// Presentation only: no commands, writes, permission grants or receipt recovery.
export function recoveryJourneyPresentation(handoff,planning){
 const p=planning,readable=p?.current?.access!==false,onsiteReadable=p?.onsite?.access!==false;
 if(!readable)return {readable:false,homeState:'本次任务读取受限',scope:'任务范围暂不可读',homeAction:'查看任务读取提示',homeHref:taskHref(),steps:[],currentStep:null};
 const assignments=p?.release?.assignments||[],knownStart=onsiteReadable&&!p?.onsite?.unknown?assignments.filter(a=>p?.onsite?.executions?.[a.id]?.assignmentId===a.id&&p.onsite.executions[a.id].id):[];
 const adoptionUnknown=!!p?.unknown,startUnknown=onsiteReadable&&!!p?.onsite?.unknown;
 const state=adoptionUnknown?'原采纳结果待核':!onsiteReadable?'现场结果读取受限':startUnknown?'原开始结果待核':knownStart.length?`已登记${knownStart.length}项准备开始${knownStart.length<assignments.length?'，其余安排未开始':''}`:p?.assignmentsRead?'已读取本次新安排':p?.release?'已采纳，待读取新安排':p?.simulation?'仿真已记录，待审核采纳':p?.freeze?'已冻结，待仿真':handoff?'恢复结果已读取':'尚未接收本次恢复结果';
 const scope=adoptionUnknown?'5支意图 · 采纳量待核':p?.release?'5支 · 已采纳'+assignments.map(a=>a.quantity).join('＋')+'支':'目标恢复5支 · 拟拆分3＋2支';
 const currentStep=adoptionUnknown?2:!handoff?0:!p?.simulation?1:!p?.release?2:!p?.assignmentsRead?3:4;
 const steps=[
 {state:handoff?'已读取同一恢复结果':'尚未接收本次恢复结果',done:!!handoff,href:taskHref('production-remainder'),action:handoff?'回看原恢复任务及结果':'进入原关闭恢复任务',wait:''},
 {state:p?.simulation?'本次仿真已记录':p?.freeze?'已冻结，待仿真':'尚未产生本步结果',done:!!p?.simulation,href:handoff?taskHref('recovery-scheduling'):null,action:p?.simulation?'回看本次冻结与仿真':'进入本次冻结与仿真',wait:'先在原关闭恢复任务核对本次状态。已有恢复记录时，读取并交接本次新意图。'},
 {state:adoptionUnknown?'原采纳结果待核':p?.release?'本次候选已采纳':p?.simulation?'候选已记录，待独立审核采纳':'尚未产生本步结果',done:!!p?.release&&!adoptionUnknown,href:p?.simulation||adoptionUnknown?taskHref('recovery-scheduling'):null,action:adoptionUnknown?'查询原采纳结果':p?.release?'回看本次原采纳记录':'核对批准并采纳本次候选',wait:'先完成本次冻结与固定仿真，再核对同一候选范围的独立批准。'},
 {state:adoptionUnknown?'等待原采纳结果核定':p?.assignmentsRead?'已读取本次实际新安排':p?.release?'新安排已产生，待有权读取':'尚未产生本次新安排',done:!!p?.assignmentsRead&&!adoptionUnknown,href:p?.release&&!adoptionUnknown?taskHref('recovery-scheduling'):null,action:p?.assignmentsRead?'回看本次实际新安排':'读取本次实际新安排',wait:adoptionUnknown?'先查回原采纳结果；不能按内部计数推断新安排已确认。':'先由排程执行岗独立核批并实际采纳，再交派工接力岗读取新安排。'},
 {state:!onsiteReadable?'现场结果读取受限':adoptionUnknown?'等待原采纳结果核定':startUnknown?'原开始结果待核':knownStart.length?`已登记${knownStart.length}项准备开始${knownStart.length<assignments.length?'，其余安排未开始':''}`:'尚未实际开始',done:!!knownStart.length&&!startUnknown&&onsiteReadable,href:p?.assignmentsRead&&!adoptionUnknown?taskHref('recovery-execution'):null,action:!onsiteReadable?'查看现场读取提示':startUnknown?'查询原实际开始结果':knownStart.length?'查看现场原开始与后续责任':'进入本案现场核对与实际开始',wait:adoptionUnknown?'先查回原采纳结果，再读取本次实际新安排。':'先由派工接力岗有权读取本次实际新安排，再交现场重核当时完整条件。'}
 ];
 return {readable:true,homeState:state,scope,homeAction:adoptionUnknown?'查询原采纳结果':startUnknown?'查询原实际开始结果':'继续余量恢复与排程',homeHref:adoptionUnknown?taskHref('recovery-scheduling'):startUnknown?taskHref('recovery-execution'):taskHref(),currentStep,steps};
}
