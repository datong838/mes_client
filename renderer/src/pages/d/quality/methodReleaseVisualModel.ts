// @ts-nocheck — 视觉稿移植（八十四节）
import {engineeringDigest as digest} from '../engineeringBundle/localEngineeringCodec';
const uid=()=>crypto.randomUUID(),copy=x=>structuredClone(x),need=(ok,message)=>{if(!ok)throw Error(message);};
export const methodVisualGuards=Object.freeze({authorization:'本岗办理权限',source_completeness:'完整来源资料',draft_identity:'本稿身份与版本',body_source_equivalence:'正文与保存源行',contract_roles:'动作与资料格式',method_semantics:'破坏性、共享与结果类型',sop_origin:'规程原文与发布来源',instrument_members:'全部许可器具及原行',window_protocol:'固定检验窗口规则',series_and_birth:'同编码修订与原出生链',control_transition:'签发与当前控制',canonical_plan:'本次完整签发计划',budgets:'资料大小与完整读取预算'});
export const methodVisualScenes=Object.freeze({ready:'业务资料齐备',incomplete:'来源资料不全',instrument:'器具来源不符',window:'窗口规则缺固定版本',changed:'批准后来源变化',expired:'独立批准已过期',denied:'签发权限不足'});
export const methodVisualStages=Object.freeze({prepared:'待业务校验',blocked:'校验未通过',validated:'校验通过，待送审',submitted:'待独立审核',returned:'已退回补正',rejected:'已拒绝',approved:'已批准，待签发',published:'合成固定方法已签发',received:'后岗固定引用已核'});
export function createMethodReleaseVisual(seed,sop,now=Date.now()){
 need(seed?.head?.revision?.payload&&seed.fingerprint,'须先核当前已保存完整方法');need(sop?.stage==='received'&&sop.simulation&&!sop.runtimeRegistered&&sop.handoff,'须先核合成规程固定引用');const body=seed.head.revision.payload;
 need(seed.head.instrumentSources?.length===body.instruments.length&&body.instruments.every(x=>seed.head.instrumentSources.some(y=>y.id&&y.client_line_key===x.clientLineKey&&y.line_payload?.instrumentId===x.instrumentId&&y.line_payload?.sortNo===x.sortNo)),'完整方法与原器具保存行不一致');
 need(body.sopDocumentRevisionId===sop.handoff.documentRevisionId,'方法所选规程与已核固定版不同');
 return {profile:'quality.method-release.visual.1',simulation:true,nativeCheckerPassed:false,runtimeRegistered:false,businessFactsWritten:false,id:uid(),sourceFingerprint:seed.fingerprint,sourceDraftId:seed.head.draft.id,sourceDraftVersion:seed.head.draft.version,sourceRevisionId:seed.head.revision.id,body:copy(body),sourceLines:copy(seed.head.instrumentSources),sop:{scenarioId:sop.id,publicationId:sop.handoff.publicationId,revisionId:sop.handoff.documentRevisionId,sha256:sop.handoff.sha256},actors:{author:uid(),reviewer:uid(),issuer:uid()},scene:'ready',epoch:0,version:'0',stage:'prepared',checks:[],plan:null,approval:null,expiredApprovalIds:[],publication:null,handoff:null,pending:null,records:[],createdAt:new Date(now).toISOString()};
}
export function selectMethodReleaseVisualScene(state,scene){need(Object.hasOwn(methodVisualScenes,scene),'未知方法合成情境');const s=copy(state);if(scene==='changed'&&s.scene!==scene)s.epoch++;if(scene==='expired'&&s.approval&&!s.expiredApprovalIds.includes(s.approval.id))s.expiredApprovalIds.push(s.approval.id);s.scene=scene;return s;}
function check(s,now){
 const rows=Object.entries(methodVisualGuards).map(([code,label])=>({code,label,outcome:'passed',simulation:true,detail:'业务来源假设成立；不证明真实来源集合或原生检查器已运行。'}));
 const set=(code,outcome,detail)=>Object.assign(rows.find(x=>x.code===code),{outcome,detail});
 if(s.scene==='incomplete')set('source_completeness','incomplete','完整来源尚未齐，补齐后重新核本稿；不生成签发计划。');
 if(s.scene==='instrument')set('instrument_members','failed','器具源行与本稿许可器具不符，修正原资料后重新校验。');
 if(s.scene==='window')set('window_protocol','incomplete','窗口码尚未固定算法、输入输出格式及版本摘要，不能仅按同名规则使用。');
 if(s.scene==='changed')set('body_source_equivalence','failed','原批准后来源已变化，须重新校验、送独立审核。');
 const b=s.body,items=b.instruments,unique=key=>new Set(items.map(x=>x[key])).size===items.length;
 if(b.destructive&&b.sharingAllowed||b.applicableValueKinds.includes('numeric')&&!b.requiresInstrument||b.requiresInstrument&&!items.length)set('method_semantics','failed','破坏样不共享，数值测量须有许可器具。');
 if(!unique('clientLineKey')||!unique('instrumentId')||!unique('sortNo'))set('instrument_members','failed','器具、原行键或顺序重复。');
 if(rows.some(x=>x.outcome!=='passed'))set('canonical_plan','incomplete','完整签发计划尚未形成，请先解决前述来源或业务问题。');
 const outcome=rows.some(x=>x.outcome==='failed')?'failed':rows.some(x=>x.outcome==='incomplete')?'incomplete':'passed';
 const plan=outcome==='passed'?{simulation:true,sourceFingerprint:s.sourceFingerprint,epoch:s.epoch,bodyDigest:digest(b),methodCode:b.methodCode,baseMethodRevisionId:b.baseMethodRevisionId,sop:s.sop,instrumentSources:items.map(x=>({...x,sourceLineId:s.sourceLines.find(y=>y.client_line_key===x.clientLineKey)?.id})),window:{code:b.windowPolicyCode,algorithmRevisionId:uid(),inputSchemaRevisionId:uid(),outputSchemaRevisionId:uid(),implementationDigest:digest({scenario:s.id,window:b.windowPolicyCode}),syntheticFixture:true},expiresAt:now+600000}:null;
 return {rows,outcome,plan};
}
export function stepMethodReleaseVisual(state,action,input={},now=Date.now()){
 const s=copy(state);try{
 need(s.simulation&&!s.runtimeRegistered,'仅办理明示业务数据');
 if(action==='recover'){need(s.pending,'当前没有待核结果');const r=s.records.find(r=>r.key===s.pending.key);need(r,'本次原结果未找到');s.pending=null;return {ok:true,state:s,record:copy(r),recovered:true};}
 need(!s.pending,'本次结果待核，不能换键继续办理');const {role,endpoint='desktop',key,expectedVersion,delivery='known',decision}=input;
 need(key&&typeof key==='string'&&['known','unknown'].includes(delivery),'交互键或投递情境无效');const intent=digest({action,role,endpoint,expectedVersion,decision:decision||null});const old=s.records.find(r=>r.key===key);if(old){need(old.intentDigest===intent,'同键不能换办理内容');return {ok:true,state:s,record:old,replayed:true};}
 need(input.currentFingerprint===s.sourceFingerprint,'原方法草稿已经变化，请保留本案并重新核当前完整稿');
 need(role===({validate:'author',submit:'author',review:'reviewer',withdraw:'author',publish:'issuer',receive:'author'}[action]),'请切换本步骤责任岗');need(endpoint==='desktop'||action==='review'&&endpoint==='mobile','当前终端仅可阅读本步骤');need(expectedVersion===s.version,'合成申请版本已变化，请重读本次原件');
 const before=s.version;
 if(action==='validate'){
 need(['prepared','blocked','returned','approved','validated'].includes(s.stage),'当前阶段不能重新校验');const result=check(s,now);s.checks=result.rows;s.plan=result.plan;s.approval=null;s.stage=result.outcome==='passed'?'validated':'blocked';
 }else if(action==='submit'){
 need(s.stage==='validated'&&s.plan&&s.plan.expiresAt>now&&s.plan.epoch===s.epoch,'先取得同稿当前完整校验计划');need(s.scene==='ready','业务来源或窗口已变化，重新校验后再送审');s.approval={id:uid(),authorId:s.actors.author,reviewerId:s.actors.reviewer,planDigest:digest(s.plan),epoch:s.epoch,state:'pending',expiresAt:now+600000};s.stage='submitted';
 }else if(action==='review'){
 need(s.stage==='submitted'&&s.approval?.state==='pending','当前无待独立审核的方法');need(s.actors.author!==s.actors.reviewer,'编制人与审核人必须分离');need(['approve','return','reject'].includes(decision),'请明确批准、退回或拒绝');if(decision==='approve'){need(s.scene==='ready'&&s.plan.epoch===s.epoch&&s.approval.expiresAt>now,'来源或批准窗口已变化，不能批准');s.approval.state='approved';s.stage='approved';}else{s.approval.state=decision==='return'?'returned':'rejected';s.stage=decision==='return'?'returned':'rejected';s.plan=null;}
 }else if(action==='withdraw'){
 need(['submitted','approved'].includes(s.stage),'当前没有可撤回的独立审核申请');s.approval.state='withdrawn';s.plan=null;s.stage='returned';
 }else if(action==='publish'){
 need(s.stage==='approved'&&s.plan&&s.approval?.state==='approved','须先取得同一完整计划的独立批准');need(s.scene!=='denied','当前签发权限不足，批准不授签发权');need(s.scene==='ready'&&s.approval.expiresAt>now&&!s.expiredApprovalIds.includes(s.approval.id),'批准或当前来源已失效，重新校验、送审后办理');need(s.plan.epoch===s.epoch&&s.approval.epoch===s.epoch&&s.approval.planDigest===digest(s.plan),'原批准不覆盖本次来源变化');
 s.publication={simulation:true,methodRevisionId:uid(),subjectId:uid(),controlId:uid(),controlVersion:'1',status:'active',sourceDraftId:s.sourceDraftId,sourceRevisionId:s.sourceRevisionId,bodyDigest:digest(s.body),instrumentMapping:s.plan.instrumentSources.map(x=>({...x,instrumentMemberId:uid()})),window:copy(s.plan.window),sop:copy(s.sop),at:new Date(now).toISOString()};s.approval.state='consumed';s.stage='published';
 }else if(action==='receive'){
 need(s.stage==='published'&&s.publication,'先收到合成固定方法原结果');need(s.scene==='ready'&&s.publication.bodyDigest===digest(s.body)&&s.plan.epoch===s.epoch,'当前控制或来源变化，后岗不能直接采用');s.handoff={methodRevisionId:s.publication.methodRevisionId,controlId:s.publication.controlId,controlVersion:s.publication.controlVersion,nextRole:'质量标准编制岗',samplingAuthorized:false,calibrationAsserted:false,simulation:true};s.stage='received';
 }else need(false,'未知方法办理动作');
 s.version=String(BigInt(s.version)+1n);const record={id:uid(),key,intentDigest:intent,action,decision:decision||null,actorId:s.actors[role],beforeVersion:before,afterVersion:s.version,stage:s.stage,simulation:true,at:new Date(now).toISOString()};s.records.push(record);if(delivery==='unknown')s.pending={key,action};return {ok:true,state:s,record:delivery==='unknown'?null:copy(record),unknown:delivery==='unknown'};
 }catch(e){return {ok:false,state:copy(state),message:e.message};}
}
