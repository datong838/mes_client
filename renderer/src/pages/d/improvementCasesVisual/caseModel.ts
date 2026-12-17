// @ts-nocheck — 视觉稿移植（九十一节）
import {CASE_IDENTITIES} from './caseIdentities';
import {initialCases,ACTORS,ORIGINAL,TRANSPORT_RESPONSE,OBSERVATIONS,NOW,PLAN_BODY} from './caseFixtures';
import {sha256} from './localDigest';
import {isOffsetDateTime} from '../../../components/visualShared/calendarTime';
export const clone=x=>JSON.parse(JSON.stringify(x));
export const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
export const digest=x=>sha256(canonical(x));
// Independent immutable synthetic evidence; session edits cannot redefine an original.
function freezeOriginal(value){if(value&&typeof value==='object'){Object.values(value).forEach(freezeOriginal);Object.freeze(value);}return value;}
const DOMAIN_ORIGINAL=freezeOriginal(clone(ORIGINAL)),DOMAIN_RESPONSE=freezeOriginal(clone(TRANSPORT_RESPONSE));
const originalResponseValid=DOMAIN_ORIGINAL.responseDigest===digest(DOMAIN_RESPONSE)&&DOMAIN_ORIGINAL.receipt===DOMAIN_RESPONSE.receiptId&&DOMAIN_ORIGINAL.snapshot===DOMAIN_RESPONSE.snapshotId&&DOMAIN_ORIGINAL.subResult===DOMAIN_RESPONSE.result.tripId;
const attemptSeals=new Map();let attemptSealSequence=0;
export const COMMANDS=['register','createPlanDraft','revisePlanDraft','publishPlan','offerResponsibility','acceptResponsibility','declineResponsibility','submitMeasureResult','linkDomainResult','recordMetricComparison','submitForVerification','verify','close','cancel','reopen'];
export const LABELS=['登记改进事项','保存完整计划草稿','修订完整草稿','发布已批准计划','提出责任邀约','本人接受责任','本人拒绝邀约','提交措施实际结果','关联已发生原结果','记录同口径对比','提交独立验证','记录独立验证','关闭改进事项','取消并移交义务','重开新周期'];
export const actionLabel=a=>LABELS[COMMANDS.indexOf(a)]||a;
const AUTH_WINDOW={from:'2026-10-26T09:00:00+08:00',to:'2026-10-26T12:00:00+08:00'};
// H3：不再保留 approvedOriginals（六案例下架后它是空对象，只会在下面被 undefined 解引用）。
const publishSignature=s=>({task:s.id,version:s.version,cycle:s.cycle,currentPlan:s.plan,currentAssignment:s.assignment,draft:s.draft,scope:s.source,window:AUTH_WINDOW,publishContract:'improvement.publishPlan',oldObligations:s.plans.flatMap(p=>p.measures.map(m=>m.id))});
const terminalSignature=(s,action,reason)=>({task:s.id,version:s.version,cycle:s.cycle,source:s.source,state:s.state,plan:s.plan,plans:s.plans,assignments:s.assignments,acceptedEmployees:s.acceptedEmployees,assignment:s.assignment,verification:s.verification,input:s.input,results:s.results,links:s.links,comparisons:s.comparisons,verifications:s.verifications,reviewRequired:s.reviewRequired,reason,action,obligations:s.plans.flatMap(p=>p.measures.map(m=>({measureId:m.id,disposition:action==='cancel'?'retain':'adopt',destination:action==='cancel'?'车次管理岗继续保管原域义务':'新周期计划逐项承接'}))),window:AUTH_WINDOW});
// H3（2026-12-12）：六个本地案例下架后，**一条本页可用的批准都不存在**。
// 原来 APPROVALS 是用本机 digest 给 CASE-P/T/C/X/R/S 现算的「独立批准」——
// 那是自己给自己签批，既不是治理服务签发的原件，也没有对应真实事项。
// 现在四类意图一律为空：publish/{} 表示没有任何事项拿到发布批准，close/cancel 为 null，
// reopen/{} 同理。真要办这四类终态动作，必须由公共治理按本事项/版本/周期/原输入签发原件，
// 本页不得再生成批准（perform 里 !reg 时的报错就是这条口径）。
export const APPROVALS=Object.freeze({publish:Object.freeze({}),close:null,cancel:null,reopen:Object.freeze({})});
export const initialState=()=>({cases:initialCases(),selected:'',actor:'coordinator',form:{title:'改进事项 · 待立案',problem:'交接记录有缺项，需要固定计划、责任及独立验证',objective:'消除车次结案资料缺项，保持原域责任不变',due:'',assignee:'owner',reason:'已核对该步骤的原资料和责任范围',claim:'claimed_complete',measure:'M1',sample:'standard',original:'exact',verdict:'pass'},view:'plan',environment:'effective',requestMode:'known',message:null});
function fail(message){throw new Error(message);}
function actor(s){return ACTORS[s.actor]||ACTORS.viewer;}
function allow(s,role){if(!actor(s).functions.includes(role))fail('当前查阅身份没有此项办理职责。请切换到指定责任人；切换仅是业务核对身份，不是真实授权。');}
function currentPlan(c){return c.plans.find(p=>p.id===c.plan);}
function completeBody(b){if(!b||!b.objective?.trim()||!b.boundary||!b.criteria||!b.metricProfile||!isOffsetDateTime(b.dueAt)||b.measures.length!==3||new Set(b.measures.map(m=>m.clientKey)).size!==3||b.measures.some(m=>!m.mandatory||!m.description||!['domain_result','manual_evidence','analysis'].includes(m.mode)||!isOffsetDateTime(m.dueAt)))fail('完整目标、边界、标准、固定指标、三项必需措施及带时区期限必须齐全；本案例不支持删除义务。');}
export function currentInput(c){const p=currentPlan(c);return {task:c.id,cycle:c.cycle,plan:c.plan,assignment:c.assignment,measureIds:p?.measures.map(m=>m.id)||[],results:p?.measures.map(m=>c.results.filter(r=>r.measure===m.id&&r.plan===c.plan).at(-1))||[],links:c.links.filter(l=>l.plan===c.plan),comparisons:c.comparisons.filter(m=>!m.plan||m.plan===c.plan)};}
const retainedId=id=>typeof id==='string'&&id.length>0&&id.trim()===id;
function validCurrentLink(c,p,l){
 if(!l||![l.id,l.plan,l.measure,l.result].every(retainedId)||l.plan!==p.id||l.validity!=='effective'||!originalResponseValid||canonical(l.original)!==canonical(DOMAIN_ORIGINAL))return false;
 const measures=p.measures.filter(m=>m.id===l.measure),results=c.results.filter(r=>r.id===l.result);
 if(measures.length!==1||results.length!==1)return false;
 const m=measures[0],r=results[0],latest=c.results.filter(x=>x.measure===m.id&&x.plan===p.id).at(-1);
 return m.mode==='domain_result'&&m.profile===DOMAIN_ORIGINAL.profile&&m.target===DOMAIN_ORIGINAL.targetSubject&&r.plan===p.id&&r.measure===m.id&&r.claim==='claimed_complete'&&latest?.id===r.id;
}
export function readiness(c,environment='effective'){
 const p=currentPlan(c),missing=[];if(!p)missing.push('尚无当前已发布计划');if(!c.assignment)missing.push('尚无本人实际接收的责任');
 // This is exactly the retained set consumed by currentInput. A valid row
 // cannot hide another damaged/duplicate row; other plans remain history.
 const links=c.links.filter(l=>l?.plan===c.plan);
 if(p){
  const ids=new Set(),atoms=new Set();
  for(const l of links){
   const atom=canonical([l.measure,l.original?.receipt,l.original?.resultKey]);
   if(!validCurrentLink(c,p,l)||ids.has(l.id)||atoms.has(atom))missing.push('当前计划纳入验证的关联原件不完整、适用关系不符或重复，须逐项核原结果');
   ids.add(l.id);atoms.add(atom);
  }
 }
 for(const m of p?.measures||[]){const r=c.results.filter(x=>x.measure===m.id&&x.plan===c.plan).at(-1);if(!r||r.claim!=='claimed_complete')missing.push(m.description+'：缺少完整实际申报');if(m.mode==='domain_result'&&(!r||![p.id,m.id,r.id].every(retainedId)||!links.some(l=>l.measure===m.id&&l.result===r.id&&validCurrentLink(c,p,l))||environment!=='effective'))missing.push(m.description+'：原结果当前未满足或未观察完整');}
 if(c.comparisons.filter(m=>!m.plan||m.plan===c.plan).at(-1)?.conclusion!=='comparable')missing.push('缺少当前计划同口径完整指标对比');if(c.reviewRequired)missing.push('受准原域证据已标记待复核');return missing;
}
function requirement(s,c){if(!['active','awaiting_verification','verified'].includes(c.state))fail('本事项未处于可实施/验证状态。');if(c.reviewRequired)fail('当前证据须复核，先按明确原因处理，不能沿旧验证继续。');if(s.environment!=='effective')fail('原域当前证据'+s.environment+'，不能用未知、受限或已反向代完整有效。');}
function ownerRequired(s,c){const a=c.assignments.find(a=>a.id===c.assignment);if(!a||a.status!=='accepted'||!a.employee||!actor(s).employee||actor(s).employee!==a.employee)fail('只有当前实际接收此计划的本人能提交本案例措施；本厂岗位主数据里该岗没有实际任命人员，未绑定员工身份时不代填、也不放行。');}
export function comparison(sample){const x=OBSERVATIONS[sample];if(!x)fail('未知指标原件。');if(!x.before.complete||!x.after.complete||x.after.denominator===null)return {...clone(x),conclusion:'incomplete',beforeValue:null,afterValue:null,percentagePointChange:null,relativeChange:null,causalityClaimed:false};if(x.before.scope!==x.after.scope)return {...clone(x),conclusion:'incomparable',beforeValue:null,afterValue:null,percentagePointChange:null,relativeChange:null,causalityClaimed:false}; // Fixed independently sourced observations, no arbitrary arithmetic or financial attribution.
 return {...clone(x),conclusion:'comparable',beforeValue:'0.02',afterValue:'0.01',percentagePointChange:'-1',relativeChange:'-0.5',causalityClaimed:false};}
function perform(s,action,input,requestKey){const c=s.cases[s.selected],f=input||s.form,a=actor(s);if(!c)fail('当前没有选中的改进事项：现有数据 improvement_* 九张表 0 行、transport_trip 0 行，本页不再预置案例；请先在「改进计划与发布」登记一条来自真实异常的改进事项。');if(!COMMANDS.includes(action))fail('没有此原动作。');if(s.actor==='revoked'||s.actor==='viewer')fail('当前身份仅摘要读取或已撤权，没有此办理权限。');
 const stamp=kind=>c.id+'-NEW-'+kind+'-'+(c.history.length+1),created=[];const add=(kind,id,clientKey=null)=>created.push({kind,id,clientKey});
 // H3：登记后的本地标识就用所选槽位键，不再 mint 一个 'CASE-N' 假事项号；
 // 真事项号须由后端建单返回后替换，本页不编造编号。
 if(action==='register'){allow(s,'plan');if(c.state!==null)fail('已登记，不重复创建新任务。');if(!f.title?.trim()||!f.problem?.trim()||f.title.length>4000||f.problem.length>4000)fail('请填写完整题目和实际问题，最多4000字。');c.id=s.selected;c.title=f.title;c.problem=f.problem;c.state='registered';c.version=1;add('task',c.id);add('task_subject',c.id+'-SUBJECT');}
 else {if(c.state===null)fail('先登记已有来源的改进事项。');
 if(['createPlanDraft','revisePlanDraft'].includes(action)){allow(s,'plan');if(['closed','cancelled'].includes(c.state))fail('已关闭或取消；需有据新周期，不在原周期改写。');if(action==='createPlanDraft'&&c.draft&&!c.draft.published)fail('已有可编辑草稿，请修订该稿。');if(action==='revisePlanDraft'&&(!c.draft||c.draft.published))fail('没有可修订草稿，先另建完整草稿。');const body=clone(c.draft?.body||currentPlan(c)?.body||PLAN_BODY);body.objective=f.objective;body.dueAt=f.due;body.measures.forEach(m=>m.dueAt=f.due);body.oldObligationDisposition=(currentPlan(c)?.measures||[]).map(m=>({oldMeasureId:m.id,disposition:'adopt',successorClientKey:m.clientKey,reason:'完整承接，不删除原措施'}));completeBody(body);const n=(c.draft?.version||0)+1;c.draft={id:c.draft?.published?stamp('DRAFT'):c.draft?.id||stamp('DRAFT'),version:n,revision:stamp('DRAFT-R')+'-'+n,body,proposer:a.employee,report:null,dependency:null};add('draft_revision',c.draft.revision);}
 if(action==='publishPlan'){allow(s,'plan');completeBody(c.draft?.body);const reg=APPROVALS.publish[c.id];if(!reg||digest(publishSignature(c))!==reg.signature)fail('没有绑定本任务版本、完整草稿修订/报告/依赖/范围/时窗的独立批准。新稿或实改稿须另走公共治理，不能套用既存批准。');if(c.draft.published)fail('此稿已发布，查看原发布结果。');const p={id:stamp('PLAN'),cycle:c.cycle,body:clone(c.draft.body),proposer:c.draft.proposer,measures:c.draft.body.measures.map(m=>({...clone(m),id:stamp(m.clientKey)}))};c.plans.push(p);c.draft.published=p.id;if(!c.plan)c.plan=p.id;add('plan_revision',p.id);p.measures.forEach(m=>add('measure',m.id,m.clientKey));}
 if(action==='offerResponsibility'){allow(s,'offer');const p=c.plans.filter(p=>p.cycle===c.cycle).at(-1);if(!p)fail('先发布受准完整计划。');if(['closed','cancelled','verified','awaiting_verification'].includes(c.state))fail('先处理当前独立验证或有据重开，不能覆盖当前责任。');if(c.assignments.some(x=>x.status==='offered'))fail('已有未处理邀约，先由本人接受或拒绝。');const assignee=ACTORS[f.assignee];if(!['owner','successor'].includes(f.assignee))fail('受派人必须是本案例实际员工。');if(!assignee.employee)fail('本厂岗位主数据没有该岗位的实际任命人员，不能凭空提出责任人邀约；先由组织任命或另立协同专题定人。');const id=stamp('ASSIGN');c.assignments.push({id,plan:p.id,employee:assignee.employee,status:'offered',offeredAt:NOW,acceptBefore:'2026-10-27T17:00:00+08:00',dueAt:p.body.dueAt,replaces:c.assignment,scopeDigest:digest({plan:p.id,body:p.body})});if(!c.assignment)c.state='assigned';add('assignment',id);}
 if(['acceptResponsibility','declineResponsibility'].includes(action)){if(!a.employee)fail('当前身份未绑定实际员工，不能代本人接受或拒绝邀约。');const offer=c.assignments.find(x=>x.status==='offered'&&x.employee===a.employee);if(!offer)fail('没有向本人提出、尚未处理的真实邀约；不能代另一员工接责。');if(Date.parse(NOW)>=Date.parse(offer.acceptBefore))fail('邀约已过接受期限。');const p=c.plans.find(p=>p.id===offer.plan);if(offer.scopeDigest!==digest({plan:p.id,body:p.body}))fail('邀约范围已变化，重新取得原计划与责任邀约。');if(!f.reason?.trim())fail('请记录本人实际决定与理由。');if(action==='declineResponsibility'){offer.status='declined';if(!c.assignment)c.state='registered';}else{const old=c.assignments.find(x=>x.id===c.assignment);if(old)old.status='released';offer.status='accepted';c.assignment=offer.id;c.plan=p.id;c.state='active';c.verification=null;c.input=null;c.acceptedEmployees=[...new Set([...c.acceptedEmployees,a.employee])];}}
 if(action==='submitMeasureResult'){allow(s,'result');requirement(s,c);ownerRequired(s,c);const p=currentPlan(c),m=p.measures.find(m=>m.clientKey===f.measure);if(!m)fail('未知当前计划措施。');if(m.mode==='domain_result'&&c.links.some(l=>l.measure===m.id))fail('本代表案例该措施的原申报和原子关联已冻结；不能重复挂同一原子结果。本例未覆盖新增申报后的关联继承，交完整原件评估，禁止重做车次业务。');if(!['claimed_complete','partial','blocked','unknown'].includes(f.claim)||!f.reason?.trim())fail('请填实际结果状态和说明。');const previous=c.results.filter(r=>r.measure===m.id).at(-1);const id=stamp('RESULT');c.results.push({id,measure:m.id,plan:p.id,assignment:c.assignment,claim:f.claim,performer:a.employee,explanation:f.reason,evidence:'指定合成现场记录/'+id,actualAt:NOW,previous:previous?.id||null});c.verification=null;c.input=null;c.state='active';add('measure_result',id);}
 if(action==='linkDomainResult'){allow(s,'result');requirement(s,c);ownerRequired(s,c);const p=currentPlan(c),m=p.measures.find(m=>m.clientKey==='M1'),r=c.results.filter(r=>r.measure===m.id&&r.plan===p.id).at(-1);if(!r)fail('先提交该领域措施的实际申报，再关联既有原结果。');if(m.mode!=='domain_result'||m.profile!==DOMAIN_ORIGINAL.profile||m.target!==DOMAIN_ORIGINAL.targetSubject)fail('冻结措施的profile或目标与该原件不一致。');if(f.original!=='exact')fail('所选原件属于同code另一命令修订/子结果，或只有历史资格，未匹配冻结profile与准确目标。不能按名称或数组序号替换。');if(c.links.some(l=>l.measure===m.id&&l.original?.resultKey===DOMAIN_ORIGINAL.resultKey))fail('同一措施已关联该原子结果，查看原关联，不重复计数。');const id=stamp('LINK');c.links.push({id,plan:p.id,measure:m.id,result:r.id,original:clone(DOMAIN_ORIGINAL),validity:'effective'});c.verification=null;c.input=null;c.state='active';add('domain_link',id);}
 if(action==='recordMetricComparison'){allow(s,'metric');requirement(s,c);ownerRequired(s,c);if(c.comparisons.some(m=>m.plan===c.plan&&m.sample===f.sample))fail('同计划、同指标及前后原件的比较已登记，查看原比较，不重复新增。');const x=comparison(f.sample),id=stamp('METRIC');c.comparisons.push({...x,id,plan:c.plan,sample:f.sample});c.verification=null;c.input=null;c.state='active';add('metric_comparison',id);}
 if(action==='submitForVerification'){allow(s,'submit');requirement(s,c);ownerRequired(s,c);const missing=readiness(c,s.environment);if(missing.length)fail(missing.join('；'));if(c.state!=='active')fail('仅实施中可以提交新的完整验证输入。');c.input=digest(currentInput(c));c.state='awaiting_verification';}
 if(action==='verify'){allow(s,'verify');requirement(s,c);if(!a.employee)fail('当前身份未绑定实际员工，不能出具独立验证结论。');if(c.state!=='awaiting_verification'||!c.input)fail('尚无待验证的完整冻结输入。');if(c.input!==digest(currentInput(c)))fail('冻结验证输入已变化，先重新完整送验。');const excluded=[...c.acceptedEmployees,...c.plans.filter(p=>p.cycle===c.cycle).map(p=>p.proposer),...currentInput(c).results.map(r=>r?.performer)].filter(Boolean);if(excluded.includes(a.employee))fail('同周期曾接受责任、提出计划或实际完成措施的人不能独立验证，换账号无效。');if(readiness(c,s.environment).length)fail('当前完整输入或来源不再满足。');if(!['pass','fail','inconclusive'].includes(f.verdict)||!f.reason?.trim())fail('请给出真实结论及理由。');const id=stamp('VERIFY');c.verifications.push({id,verdict:f.verdict,employee:a.employee,input:c.input,cycle:c.cycle,plan:c.plan,reason:f.reason});c.verification=f.verdict==='pass'?id:null;c.state=f.verdict==='pass'?'verified':f.verdict==='fail'?'active':'awaiting_verification';add('verification',id);}
 if(['close','cancel','reopen'].includes(action)){allow(s,action);if(!f.reason?.trim())fail('请说明本次关闭、取消或新周期理由。');if(action==='close'){if(c.state!=='verified'||!c.verification||readiness(c,s.environment).length)fail('需要当前真实pass、完整来源、全部义务齐全且无待复核。');const v=c.verifications.find(v=>v.id===c.verification);if(!v||v.verdict!=='pass'||v.input!==c.input)fail('当前验证原件不匹配。');}
 if(action==='cancel'&&['closed','cancelled'].includes(c.state))fail('当前已经结束，不能重复取消。');if(action==='reopen'&&!['closed','cancelled'].includes(c.state))fail('当前不是可按有据批准重开的结束状态。');const reg=action==='reopen'?APPROVALS.reopen[c.id]:APPROVALS[action];if(!reg||digest(terminalSignature(c,action,f.reason))!==reg.signature)fail('没有精确绑定本事项/版本/周期/原输入、原验证、完整义务处置和本次理由的独立批准。请取得本意图批准；不能以勾选生成。');if(s.environment!=='effective')fail('本次来源未知或受限，不能完整准入。');if(action==='reopen'){c.cycle++;c.state='registered';c.plan=null;c.assignment=null;c.verification=null;c.input=null;c.draft=null;c.reviewRequired=false;c.acceptedEmployees=[];}else c.state=action==='close'?'closed':'cancelled';}
 }
 if(action!=='register')c.version++;const record={key:requestKey,command:'improvement.'+action,at:NOW,employee:a.employee,cycle:c.cycle,version:c.version,state:c.state,created,domainCommandsExecuted:false,domainFactsReversed:false};c.history.push(record);c.receipts.push(record);return s;}
export function runAction(state,action,{unknown=false}={}){
 const s=clone(state),c=s.cases[s.selected];
 if(!c){s.message='当前没有选中的改进事项：现有九张改进表 0 行，本页不预置案例。';return s;}
 try{
  if(c.pending)fail('原尝试结果尚未知，先按原请求号查原回执，不发新请求。');
  if(s.actor==='revoked')fail('当前权限已撤回，拒绝办理及原件读取。');
  const identity=CASE_IDENTITIES[action];if(!identity)fail('没有此准确原动作。');
  const intended=clone(s.form),requestKey='MGT-2026-'+c.id+'-'+(c.history.length+1),validated=perform(clone(s),action,intended,requestKey);
  if(unknown){
   const request={...identity,key:requestKey,action,actor:s.actor,employee:actor(s).employee,caseSlot:s.selected,taskId:c.id,taskVersion:c.version,taskCycle:c.cycle,input:intended};
   const record=clone(validated.cases[s.selected].history.at(-1));
   const packet={request:clone(request),before:clone(c),after:clone(validated.cases[s.selected]),record};
   const seal='MGT02-SYNTHETIC-ATTEMPT-'+(++attemptSealSequence)+'-'+digest(packet);
   const pending={...identity,key:requestKey,action,actor:s.actor,employee:request.employee,form:intended,taskVersion:c.version,taskId:c.id,taskCycle:c.cycle,fingerprint:digest(request),packet,seal};
   // Held outside session state: a re-hashed damaged packet cannot issue its own seal.
   attemptSeals.set(seal,freezeOriginal(clone(pending)));c.pending=pending;
   s.message='提交后回执暂未知：原业务未在本地推定成功。请保存原请求号查回执，禁止换键重做。';return s;
  }
  validated.message=actionLabel(action)+'：合成结果已记录。原领域未执行、未反向。';return validated;
 }catch(e){s.message=e.message;return s;}
}
export function resolveOriginal(state){
 const s=clone(state),c=s.cases[s.selected],p=c.pending;
 if(!p){s.message='没有待查的未知原尝试。';return s;}
 if(s.actor==='revoked'){s.message='当前已撤权，不能读取原结果；原请求号保留，交有权岗位查原回执。';return s;}
 if(s.actor!==p.actor||s.actor==='viewer'){s.message='本案例仅原提交人可查其完整回执；其他岗位只看摘要。';return s;}
 const sealed=attemptSeals.get(p.seal);
 if(!sealed||canonical(p)!==canonical(sealed)||sealed.packet.request.caseSlot!==s.selected||actor(s).employee!==sealed.employee||![sealed.taskId,sealed.packet.after.id].includes(c.id)){
  s.message='原请求号与冻结完整意图不一致，或原结果包/独立封存记录缺失；原尝试保留待核，不能重新执行。';return s;
 }
 const {before,after,record}=sealed.packet;
 if(!Array.isArray(c.history)||!Array.isArray(c.receipts)||[...c.history,...c.receipts].some(r=>r.key===sealed.key&&canonical(r)!==canonical(record))){
  s.message='原请求号对应的历史或回执关联冲突，保留未知原尝试，交有权岗位核原件。';return s;
 }
 // Reading an immutable result needs today's read authority, not today's write
 // prerequisites. A later real head is preserved; only its original receipt is added.
 const current=clone(c);current.pending=null;
 const unchanged=canonical(current)===canonical(before);
 if(unchanged)s.cases[s.selected]=clone(after);
 else{
  if(!c.history.some(r=>r.key===sealed.key))c.history.push(clone(record));
  if(!c.receipts.some(r=>r.key===sealed.key))c.receipts.push(clone(record));
 }
 const target=s.cases[s.selected];target.pending=null;target.resolvedOriginalKey=sealed.key;
 s.message=unchanged?'已按同一原请求号读回指定合成原结果，只应用一次；没有另发领域请求。':'已读回同一原请求号的当次原回执；当前任务已有后来变化，仅登记原结果，保留今天的头、标题及待复核状态。';
 return s;
}
export function visibleCase(state){if(state.actor==='revoked')return null;const c=state.cases[state.selected];if(!c)return null;if(state.actor==='viewer')return {id:c.id,title:c.title,state:c.state,cycle:c.cycle,reviewRequired:c.reviewRequired,sourceLabel:c.sourceLabel};return c;}
export function nextStep(c){if(!c)return '现有数据暂无改进事项（improvement_* 九表 0 行 / transport_trip 0 行）；本页不预置对象，须由后端在有真实异常来源时建单返回事项号，之后才有计划、接责与验证。';if(c.pending)return '先查原请求号回执，核清原尝试后再继续。';if(c.reviewRequired)return '保留原关闭历史，按失效原因取得新周期批准；不继续引用旧pass。';if(c.state===null)return '先核已有来源和异常范围，再登记。';if(c.state==='closed')return '本周期已关闭；原领域事项仍各自负责。复发须有据批准后重开新周期。';if(c.state==='cancelled')return '保留未完义务和移交去向；不计成功。新周期须另有真实批准。';if(c.state==='verified')return '独立验证已通过。核原输入与当前源，再取得本次独立关闭批准。';if(c.state==='awaiting_verification')return '由未参与本周期责任/提出/实施的独立人员核完整输入并给出结论。';if(c.state==='active')return '本人逐项提交措施，关联准确已发生原结果并记录同口径比较，再完整送验。';if(c.state==='assigned')return '被邀约本人核固定范围和期限，实际接受或拒绝；已读不算接责。';return c.plan?'先由协调人提出指定责任邀约，再由本人决定。':'起草完整计划；取得准确原稿独立批准后发布。';}
