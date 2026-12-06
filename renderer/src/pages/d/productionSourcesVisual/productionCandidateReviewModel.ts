// @ts-nocheck — 视觉稿移植（八十五节）
import policy from './planningReviewFixture.json';
import {canonicalInput} from './productionPlanningInputs';
const clone=x=>JSON.parse(JSON.stringify(x));
export const reviewActors=policy.actors;
export function initialCandidateReview(){return {actor:'planner',clock:policy.clock,reason:'申请对本单完整候选进行独立审核',opinion:'',requests:[],pending:null,error:''};}
export function reviewScope(snapshot,result){
 if(!snapshot||!result||result.state!=='feasible'||!result.candidateRevision?.id||result.candidateRevision.state!=='draft'||result.candidateRevision.inputDigest!==snapshot.inputDigest||result.inputSnapshotId!==snapshot.id||result.inputDigest!==snapshot.inputDigest)return null;
 if(typeof snapshot.sources?.capture?.readClock!=='string'||!(/^[1-9][0-9]*$/).test(result.candidateRevision.version||'')||result.candidateRevision.simulationId!==result.id||result.candidateRevision.inputSnapshotId!==snapshot.id)return null;
 if(!result.createdBy?.employeeId||!result.createdBy?.actorId||result.candidateRevision.createdByCanonical!==canonicalInput(result.createdBy))return null;
 if(!Array.isArray(result.assignments)||result.candidateRevision.contentCanonical!==canonicalInput(result.assignments.map(({id,inputSnapshotId,simulationId,...details})=>details)))return null;
 const ids=result.assignments?.map(x=>x.id);
 if(result.candidateCount!==ids?.length||result.blockerCount!==0||result.blockers?.length!==0||result.assignments.length!==snapshot.sources.operations.length||new Set(result.assignments.map(x=>x.workOperationId)).size!==result.assignments.length||result.assignments.some(x=>!snapshot.sources.operations.some(op=>op.id===x.workOperationId)))return null;
 if(!ids?.length||new Set(ids).size!==ids.length||canonicalInput(ids)!==canonicalInput(result.candidateRevision.candidateAssignmentIds)||result.assignments.some(x=>x.inputSnapshotId!==snapshot.id||x.simulationId!==result.id))return null;
 return {businessDate:snapshot.sources.capture.readClock.slice(0,10),reason:policy.workflow.releaseReason,commandCode:policy.workflow.commandCode,commandRevisionId:policy.workflow.commandRevisionId,productionOrderId:snapshot.sources.productionOrderId,candidateRevision:{id:result.candidateRevision.id,expectedVersion:result.candidateRevision.version},simulationId:result.id,inputSnapshotId:snapshot.id,inputDigest:snapshot.inputDigest,candidateAssignmentIds:[...ids],candidateDetails:clone(result.assignments),materialReservationPolicyRevisionId:policy.workflow.materialReservationPolicyRevisionId,startPolicyRevisionId:policy.workflow.startPolicyRevisionId,commitmentMode:'confirmed',cutoverAt:null};
}
export function reviewCurrentSource(current){if(!current)return null;const x=clone(current);if(x.capture){delete x.capture.currentEpoch;delete x.capture.readClock;}return x;}
export function preparationIssues(snapshot,result,current){
 const errors=[];if(!reviewScope(snapshot,result))errors.push('本候选的实际编制身份、修订或完整明细尚未取得；不能补作者、借别的候选申请批准。');
 if(!current?.complete)errors.push('本单当前完整依据尚未取得，请回读取与冻结区重新读取并核清阻断。');
 else if(canonicalInput(reviewCurrentSource(current))!==canonicalInput(reviewCurrentSource(snapshot?.sources)))errors.push('当前资源、材料、工程或政策与本候选原输入不同，请重新冻结和仿真后再申请审核。');
 return errors;
}
export function currentCandidateRequest(state,result){return state.requests.filter(x=>x.intent.candidateRevision.id===result?.candidateRevision?.id&&x.intent.simulationId===result?.id).at(-1);}
export function approvalValidity(request,current,snapshot,result,clock){
 if(!request?.approval)return {valid:false,message:'尚无本候选的确定独立批准。'};
 if(request.approval.status!=='approved'||!request.approval.active)return {valid:false,message:'原独立批准已撤销或不是有效通过决定。'};
 if(!Number.isFinite(Date.parse(clock))||Date.parse(clock)<Date.parse(request.approval.validFrom)||Date.parse(clock)>=Date.parse(request.approval.validUntil))return {valid:false,message:'当前业务时点已不在原批准有效窗内。'};
 if(result?.createdBy?.employeeId!==request.candidateAuthor?.employeeId||result?.createdBy?.actorId!==request.candidateAuthor?.actorId||preparationIssues(snapshot,result,current).length||canonicalInput(reviewScope(snapshot,result))!==request.intentCanonical||canonicalInput(reviewCurrentSource(current))!==request.sourceCanonical)return {valid:false,message:'当前候选或必要依据已变化，原批准不能直接用于执行。'};
 return {valid:true,message:'独立批准在本候选范围与有效窗内；尚未正式释放，执行前仍须重核当前条件。'};
}
export function candidateReviewReducer(s,a){
 if(a.type==='ERROR')return {...s,error:a.value};
 if(a.type==='ACTOR')return reviewActors[a.value]?{...s,actor:a.value,opinion:'',error:''}:{...s,error:'未取得该岗位身份依据。'};
 if(a.type==='CLOCK')return Number.isFinite(Date.parse(a.value))?{...s,clock:a.value,error:''}:{...s,error:'业务时点无效。'};
 if(a.type==='TEXT')return ['reason','opinion'].includes(a.key)?{...s,[a.key]:a.value,error:''}:s;
 const actor=reviewActors[s.actor],actorCurrent=actor&&actor.qualificationState==='qualified'&&Date.parse(s.clock)>=Date.parse(actor.validFrom)&&Date.parse(s.clock)<Date.parse(actor.validUntil)&&actor.productionOrderId===a.snapshot?.sources?.productionOrderId;
 if(a.type==='PREPARE'){
  if(s.pending)return {...s,error:'原审核结果未知，请先核原回执。'};
  if(!a.canRead||!actor?.read||!actor.prepare||!actorCurrent)return {...s,error:'当前岗位不能准备本单审核申请。'};
  const errors=preparationIssues(a.snapshot,a.result,a.current);if(errors.length)return {...s,error:errors.join(' ')};
  const intent=reviewScope(a.snapshot,a.result),source=reviewCurrentSource(a.current),old=currentCandidateRequest(s,a.result);
  if(old&&(old.status==='pending'||old.status==='approved'&&old.approval?.active&&Date.parse(s.clock)<Date.parse(old.approval.validUntil)))return {...s,error:'本候选已有待审申请或原批准，请查看原件，不重复申请。'};
  if(!s.reason.trim())return {...s,error:'请填写申请原因。'};
  if(a.intentCanonical!==canonicalInput(intent)||a.sourceCanonical!==canonicalInput(source)||!/^[a-f0-9]{64}$/.test(a.intentDigest||'')||!/^[a-f0-9]{64}$/.test(a.sourceDigest||''))return {...s,error:'申请内容或当前依据在准备中变化，未建立申请，请重核。'};
  const until=a.current.capture?.expiresAt,seen=[a.current.capture?.observedAt,a.current.capture?.readClock,a.snapshot.createdAt].map(Date.parse);if(seen.some(x=>!Number.isFinite(x))||Date.parse(s.clock)<Math.max(...seen)||!Number.isFinite(Date.parse(until))||Date.parse(s.clock)>=Date.parse(until))return {...s,error:'当前来源已到期，不能建立待审申请。'};
  const n=s.requests.length+1,request={id:`${a.result.id}-REVIEW-${n}`,version:'1',status:'pending',intent:clone(intent),intentCanonical:a.intentCanonical,intentDigest:a.intentDigest,sourceCanonical:a.sourceCanonical,sourceDigest:a.sourceDigest,preparedBy:clone(actor),candidateAuthor:clone(a.result.createdBy),preparedAt:s.clock,validUntil:until,reason:s.reason,workflow:clone(policy.workflow),decisions:[],approval:null,localOnly:true};
  return {...s,error:'',opinion:'',requests:[...s.requests,request]};
 }
 if(a.type==='DECIDE'){
  if(s.pending)return {...s,error:'原审核结果未知，不能再次办理。'};
  const request=currentCandidateRequest(s,a.result);if(!request||request.status!=='pending')return {...s,error:'本候选没有待审申请；已退回或已处理的原决定不能改写。'};
  if(!a.canRead||!actor?.read||!actor.review||!actorCurrent)return {...s,error:'当前岗位没有本次独立审核资格。'};
  if(actor.employeeId===request.preparedBy.employeeId||actor.employeeId===request.candidateAuthor.employeeId)return {...s,error:'同一实际员工不能独立审核自己编制或申请的候选；换显示名或别名账号仍不允许。'};
  if(!s.opinion.trim())return {...s,error:'请填写独立审核意见。'};
  if(Date.parse(s.clock)<Date.parse(request.preparedAt)||Date.parse(s.clock)>=Date.parse(request.validUntil)||!Number.isFinite(Date.parse(s.clock)))return {...s,error:'审核时点不在本申请来源有效窗内，请重新准备。'};
  if(a.result?.createdBy?.employeeId!==request.candidateAuthor?.employeeId||a.result?.createdBy?.actorId!==request.candidateAuthor?.actorId||preparationIssues(a.snapshot,a.result,a.current).length||canonicalInput(reviewScope(a.snapshot,a.result))!==request.intentCanonical||canonicalInput(reviewCurrentSource(a.current))!==request.sourceCanonical)return {...s,error:'申请范围或当前必要依据已变化，本次不予批准，请回计划岗重评。'};
  const status=a.approved?'approved':'rejected',decision={id:`${request.id}-DECISION-1`,status,reviewer:clone(actor),opinion:s.opinion,decidedAt:s.clock,workflowNodeId:request.workflow.nodeId};
  const approval=a.approved?{id:`${request.id}-APPROVAL`,bindingId:`${request.id}-BINDING`,bindingVersion:'1',status:'approved',active:true,validFrom:s.clock,validUntil:request.validUntil,intentDigest:request.intentDigest,sourceDigest:request.sourceDigest,commandRevisionId:request.workflow.commandRevisionId,decisionId:decision.id}:null;
  const requests=s.requests.map(x=>x.id===request.id?{...x,status,decisions:[...x.decisions,decision],approval}:x);
  return {...s,error:'',requests,pending:a.unknown?{requestId:request.id,key:`${request.id}-DECISION-KEY`}:null};
 }
 if(a.type==='REVOKE'){
  const request=currentCandidateRequest(s,a.result);if(!a.canRead||!actor?.revoke||!actorCurrent)return {...s,error:'当前岗位无权撤销本批准。'};
  if(s.pending||!request?.approval?.active)return {...s,error:'无可撤销的确定有效批准。'};
  return {...s,error:'',requests:s.requests.map(x=>x.id===request.id?{...x,approval:{...x.approval,active:false,bindingVersion:(BigInt(x.approval.bindingVersion)+1n).toString(),revokedAt:s.clock,revokedBy:clone(actor)}}:x)};
 }
 if(a.type==='QUERY'){if(!a.canRead||!actor?.read||!actorCurrent)return {...s,error:'当前无权读取原审核回执。'};if(!s.pending)return s;return a.completed?{...s,pending:null,error:''}:{...s,error:'原审核结果仍未取得确定回执，请保原请求号核对，不能再批准一次。'};}
 return s;
}
