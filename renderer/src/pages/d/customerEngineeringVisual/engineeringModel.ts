// @ts-nocheck — 视觉稿移植（九十三节）
import{tasks,fixture,business,dependencies,clone,canonical,commands,labels,NOW,archive}from './engineeringFixtures';
import{approvalDocuments}from './engineeringApprovals';
import{isCalendarDate,isOffsetDateTime}from '../../../components/visualShared/calendarTime';
export{tasks,business,dependencies,canonical,commands,labels,approvalDocuments};
export const current=s=>s.cases[s.selected];export const taskOf=c=>tasks.find(t=>t.id===c.taskId);
export const initialEngineeringState=()=>({selected:'apply',role:'acceptor',cases:Object.fromEntries(tasks.map(t=>[t.id,fixture(t)]))});
export const chineseState=x=>({awaiting_response:'待客户回复',verification_pending:'待独立核验',confirmed:'已登记客户决定',condition_pending:'客户条件待齐',rejected:'已拒绝',suspended:'有未解除限制',revoked:'已撤销',superseded:'已由新版本替代',expired:'已到期',pending:'待核验与独立接受',active:'限定范围已启用',passed:'核验通过',failed:'不满足',incomplete:'依据不完整',satisfied:'条件满足',accepted:'同意',conditional:'附条件同意',unknown:'尚未确定',unresolved:'含义待澄清'})[x]||x;
export function approvalIssue(c,t){
 const d=approvalDocuments[c.approvalKey];if(!d)return'本次没有对应的独立批准。新登记的原话或新报告不能自动成为批准，请交独立接受岗审查。';
 if(d.status!=='approved')return'原批准已撤销，不能继续采用。请联系独立审查岗重新处理。';
 if(canonical(d.intent)!==canonical(business(c,t)))return'当前对象版本或办理内容与原批准不一致。请核对差异并重新独立审查，不能沿用旧批准。';
 if(canonical(d.dependency)!==canonical(dependencies(c)))return'当前报告、条件或限制依据已变化，原批准不适用。请重新读取完整来源并审查。';
 if(!d.reviewReportId||!d.sourceCapture||d.approver===t.role)return'独立审查原件不完整，暂不能继续。';return'';
}
const microTime=x=>isOffsetDateTime(x)&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(x);
function before(a,b){return microTime(a)&&microTime(b)&&a<b;}
export function validate(s){const c=current(s),t=taskOf(c),f=c.form;
 if(c.unknown)return'上次提交结果尚未确定。只可查询原提交记录，不能换键或再次采用。';
 if(c.completed)return'本任务已经办理，原结果保存在历史中。不会重复生成第二笔事实。';
 if(s.role!==t.role)return'当前核对岗位没有本步办理职责。请由任务列明的责任岗办理；核对切换不授予真实权限。';
 if(!c.read)return'请先查阅本任务的原件、当前版本和条件。查阅确认只表示本轮已看，不产生业务批准。';
 if(!isCalendarDate(f.businessDate)||!f.reason.trim()||f.reason.length>4000)return'请填写合法业务日期和本步办理原因。';
 if(['freeze','claim'].includes(t.action)){
  if(f.validityMode==='finite'&&(!microTime(f.validUntil)||!before(NOW,f.validUntil)))return'截止时刻必须是有效的带时区时刻，且晚于本次固定起点。精确格式见输入下方说明。';
  if(t.action==='freeze'&&f.validityMode==='until_revoked')return'本任务原件和已准政策未证明资料包可持续至撤销。请按明确截止或保留未知办理，不能自动延长原范围。';
  if(t.action==='freeze'&&f.attachmentSet!=='complete')return'本次客户审核要求两份附件完整提供。缺少包装附件时不能冻结完整资料包。';
  if(t.action==='claim'&&!f.authorityCode.trim())return'请填写原授权声明编号，不能用联系人姓名代替。';
 }
 if(t.action==='response'){
  if(!f.originalEventKey.trim()||f.originalEventKey.length>4096)return'请填写受控渠道原事件编号，用于识别同一原回复。';
  if(f.claimedRespondedAt&&!microTime(f.claimedRespondedAt))return'原声称响应时刻无效。不能确定时留空，不用接收时刻补齐。';
 }
 if(t.action==='verify'&&!c.observation)return'尚无原回复观察，请由跟单先登记原件；不能直接造核验报告。';
 if(t.action==='evaluate'&&f.targetChoice!=='current')return'所选正式目标与本条件的固定规格不符。请核对目标，不能把另一版本的满足结果套用。';
 if(['apply','activate','caseControl','authorityControl'].includes(t.action)){
  if(!c.source.complete)return'当前客户、授权、条件和限制的完整来源尚未读齐。请补齐后重新核对，不能把缺记录当没有限制。';
  if(!['expire'].includes(f.action)||!['caseControl','authorityControl'].includes(t.action)){const issue=approvalIssue(c,t);if(issue)return issue;}
 }
 if(t.action==='apply'){
  if(c.report?.result!=='passed')return'原核验并未通过，不可采用为客户正式决定。';
  if(c.holds.some(h=>h.open&&h.reasonKind==='verified_adverse'))return'尚有另一条已核实不利信号未处置，请先逐条核对，不能用旧同意覆盖。';
  if(!before(NOW,c.report.expiresAt))return'报告已不适用于新的接受，请重新核验。原报告和历史决定保留。';
 }
 if(t.action==='activate'&&(c.source.authorityPurpose!=='grant_binding'||c.report?.result!=='passed'))return'这份报告不是已通过的授权绑定核验，不能用撤销或替代报告启用授权。';
 if(['caseControl','authorityControl'].includes(t.action)){
  if(f.action==='expire'&&!(!before(NOW,c.source.expiresAt)&&microTime(c.source.expiresAt)))return'原明确期限尚未到达，不能提前登记到期；未知期限不能按到期处理。';
  if(f.action==='release_hold'&&!c.holds.find(h=>h.open&&h.reasonKind==='management'&&h.id===business(c,t).payload.holdId))return'只能解除批准所指的管理冻结，不可用它消除客户已证不利信号。';
  if(f.action==='discharge_all_conditions'&&(f.evaluationSet!=='all'||c.conditions.some(x=>x.result!=='satisfied')||c.holds.some(h=>h.open)))return'原条件或限制尚未全部有据处理，不能重算为可用。请逐项核对完整评价。';
  if(t.action==='authorityControl'&&f.action==='revoke'&&c.source.authorityPurpose!=='authority_revocation')return'撤销须采用明确的授权撤销核验报告。';
  if(t.action==='authorityControl'&&f.action==='supersede'&&c.source.authorityPurpose!=='authority_replacement')return'替代须采用明确的授权替代核验及真实后继。';
 }
 return'';
}
export function submittedBusiness(c,t){const intent=business(c,t),d=approvalDocuments[c.approvalKey];const proof=d?{instance:{id:d.id,expectedVersion:d.approvalVersion},inputDigest:d.intentDigest,dependencyDigest:d.dependencyDigest}:null;if(t.action==='activate')intent.payload.acceptanceApproval=proof;if(['caseControl','authorityControl'].includes(t.action)&&c.form.action!=='expire')intent.payload.governingApproval=proof;return intent;}
function snapshotCase(c){return clone(c.case);}
function bump(c,state,resolution){c.case={...c.case,version:(BigInt(c.case.version)+1n).toString(),state,lastResolutionId:resolution};}
function controlBump(c,state,resolution){c.control={...c.control,version:(BigInt(c.control.version)+1n).toString(),state,lastResolutionId:resolution};}
function resultFor(c,t){const k=t.id,f=c.form,s=c.source,res='DEMO-RESOLUTION-NEW-'+k;let r;
 switch(t.action){
 case'freeze':c.package={id:'DEMO-NEW-PACKAGE-'+k,customerReviewDigest:s.projectionDigest};c.case={...c.case,packageId:c.package.id,version:'1',state:'awaiting_response',lastResolutionId:null};r={packageId:c.package.id,reviewArchive:archive('REVIEW-'+k),customerReviewDigest:s.projectionDigest,documentCount:s.attachments.length,case:snapshotCase(c)};break;
 case'response':{const initial=c.case.state==='awaiting_response';if(initial)bump(c,'verification_pending',res);c.observation={id:'DEMO-NEW-OBSERVATION-'+k,claimedDecision:f.claimedDecision,respondedAt:f.claimedRespondedAt||null,receivedAt:NOW,rawMessage:business(c,t).payload.rawMessage,rawText:s.originalMessage};r={observationId:c.observation.id,capture:archive('OBSERVATION-'+k),receivedAt:NOW,caseMutation:initial?'initial_waiting':'unchanged',case:snapshotCase(c),resolutionId:initial?res:null};break;}
 case'verify':case'qualify':{const result=f.rawEvidence==='other'||(t.action==='qualify'&&f.authorityPurpose!==s.authorityPurpose)?'incomplete':s.verificationResult;const kind=t.action==='qualify'?'authority_qualification':'response_binding';c.report={id:'DEMO-NEW-REPORT-'+k,kind,result,archive:archive('VERIFICATION-'+k),comparisonDigest:s.projectionDigest,expiresAt:s.reportExpiresAt};if(t.action==='qualify'){r={authorityRevisionId:s.authorityRevisionId,report:clone(c.report)};break;}const decision=result==='passed'?s.qualifiedDecision:null,adverse=result==='passed'&&['rejected','revoked','conditional'].includes(decision);let openedHold=null;if(adverse){openedHold={id:'DEMO-HOLD-NEW-'+k,reasonKind:'verified_adverse',openedResolutionId:res};c.holds.push({...openedHold,title:'已核实的客户不利信号待独立处置',verificationId:c.report.id,open:true});c.case.pendingAdverseSummary=true;bump(c,'suspended',res);}r={report:clone(c.report),caseMutation:adverse?'adverse_hold_opened':'unchanged',case:snapshotCase(c),openedHold,resolutionId:adverse?res:null,qualifiedDecision:decision,verifiedConditionCount:decision==='conditional'?s.conditions.length:decision?0:null};break;}
 case'evaluate':{const result=f.conditionIndex==='1'&&f.followupChoice!=='verified'?'incomplete':s.verificationResult==='failed'?'failed':s.verificationResult==='incomplete'?'incomplete':'satisfied';const condition=c.conditions[Number(f.conditionIndex)];r={evaluationId:'DEMO-NEW-EVALUATION-'+k,result,capture:archive('CONDITION-'+k),comparisonDigest:s.projectionDigest,expiresAt:s.reportExpiresAt};c.evaluations.push({conditionId:condition.id,targetSpecRevisionId:s.formalSpecRevisionId,...clone(r)});condition.result=result;break;}
 case'apply':{const decision=s.qualifiedDecision,sequence=(c.case.currentSequenceNo||0)+1,factId='DEMO-FACT-NEW-'+k;c.facts.push({id:factId,decision,sequenceNo:sequence,verificationId:c.report.id});c.case.currentFactId=factId;c.case.currentSequenceNo=sequence;c.case.currentDecision=decision;bump(c,c.holds.some(h=>h.open)?'suspended':decision==='conditional'?'condition_pending':decision==='accepted'?'confirmed':decision==='rejected'?'rejected':'revoked',res);r={factId,sequenceNo:sequence,decision,conditionCount:decision==='conditional'?s.conditions.length:0,case:snapshotCase(c),closedHold:null,resolutionId:res};break;}
 case'activate':controlBump(c,'active',res);r={control:clone(c.control),resolutionId:res};break;
 case'claim':c.authorityClaim=business(c,t).payload.claim;c.control={...c.control,authorityRevisionId:'DEMO-NEW-AUTHORITY-'+k,version:'1',state:'pending',lastResolutionId:null};r={authorityRevisionId:c.control.authorityRevisionId,capture:archive('CLAIM-'+k),control:clone(c.control)};break;
 case'caseControl':case'authorityControl':{const a=f.action;let openedHold=null,closedHold=null;const authority=t.action==='authorityControl';let state=authority?c.control.state:c.case.state;
 if(a==='suspend'){openedHold={id:'DEMO-HOLD-NEW-'+k,reasonKind:'management',openedResolutionId:res};c.holds.push({...openedHold,title:'本次管理冻结',open:true});state='suspended';}
 if(['release_hold','invalidate_verification'].includes(a)){const hold=c.holds.find(h=>h.id===business(c,t).payload.holdId);hold.open=false;closedHold={id:hold.id,disposition:a==='release_hold'?'management_released':'verification_invalidated',closedResolutionId:res};if(!authority)c.case.pendingAdverseSummary=c.holds.some(h=>h.open&&h.reasonKind==='verified_adverse');state=c.holds.some(h=>h.open)?'suspended':authority?'active':c.case.currentDecision==='conditional'?'condition_pending':'confirmed';}
 if(['revoke','supersede','expire','reject'].includes(a))state=({revoke:'revoked',supersede:'superseded',expire:'expired',reject:'rejected'})[a];if(a==='discharge_all_conditions')state='confirmed';
 if(authority){controlBump(c,state,res);r={control:clone(c.control),resolutionId:res,openedHold,closedHold,action:a};}else{bump(c,state,res);r={case:snapshotCase(c),resolutionId:res,openedHold,closedHold,action:a};}break;}
 }
 return r;
}
export function engineeringReducer(state,event){if(event.type==='mount'){return{...state,cases:Object.fromEntries(Object.entries(state.cases).map(([id,c])=>[id,{...c,read:false,ack:false}]))};}if(event.type==='select')return{...state,selected:event.id,cases:{...state.cases,[event.id]:{...state.cases[event.id],read:false,ack:false,error:'',notice:''}}};if(event.type==='role')return{...state,role:event.role,cases:Object.fromEntries(Object.entries(state.cases).map(([id,c])=>[id,{...c,read:false,ack:false}]))};let next=clone(state),c=current(next),t=taskOf(c);
 if(event.type==='edit'){if(!c.completed&&!c.unknown){Object.assign(c.form,event.patch);c.read=false;c.ack=false;c.error='';}return next;}
 if(event.type==='read'){c.read=true;c.ack=false;return next;}if(event.type==='ack'){c.ack=!!event.value;return next;}
 if(event.type==='query'){if(c.unknown)c.notice='已按原提交编号查询：结果仍未确定。原意图和原编号保留，继续交恢复责任岗核对。';return next;}
 if(event.type==='submit'){const issue=validate(next);if(issue||!c.ack){c.error=issue||'请确认本步实际职责及原件范围；该确认不会产生独立批准。';return next;}const input=submittedBusiness(c,t),original={case:clone(c.case),control:clone(c.control),observation:clone(c.observation),report:clone(c.report),holds:clone(c.holds)},r=resultFor(c,t);c.history.push({command:commands[t.action],input,result:clone(r),original,approval:clone(approvalDocuments[c.approvalKey]||null),idempotencyKey:'DEMO-SAL05-'+t.id+'-01'});c.completed=true;c.read=false;c.ack=false;c.error='';c.notice=labels[t.action]+'已记录，后续业务仍由对应责任岗办理。';return next;}
 return state;
}
export function status(c){if(c.unknown)return'原结果待核对';if(c.completed)return'本步已记录';const t=taskOf(c);if(t.action==='qualify'||t.action==='verify')return c.report?chineseState(c.report.result):'待独立核验';if(t.action==='evaluate')return'待条件评价';return t.action==='claim'?'待登记原声明':t.action==='activate'||t.action==='authorityControl'?chineseState(c.control.state):chineseState(c.case.state);}
