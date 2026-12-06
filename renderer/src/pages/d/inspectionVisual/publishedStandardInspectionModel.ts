// @ts-nocheck — 视觉稿移植（八十九节）
import {digest} from '../inspectionStandards/planCodec.js';
const copy=x=>structuredClone(x),need=(v,m)=>{if(!v)throw Error(m);};
export const preparationScenes={ready:'本批合成条件齐备',lot:'批次适用范围未核齐',qualification:'计划检验员资格未核齐',duplicate:'本批已有同用途任务',period:'任务业务期间关闭',method:'固定方法当前暂停',denied:'本次开立权限撤回',read_denied:'本次任务读取撤回'};
export const preparationStages={editing:'待填写批次安排',draft:'完整草稿已保存',validated:'准备核对通过',approved:'独立批准，待开立',opened:'检验任务已开立'};
export function readPublishedStandard(offer,producer,source){
 need(offer?.profile==='quality.standard-inspection.offer.1'&&offer.simulation,'尚未接到本次固定标准');
 const s=producer?.case,p=s?.publication;
 need(s?.id===offer.caseId&&p?.planSetRevisionId===offer.publicationId&&s.stage==='published'&&!s.pending,'原标准尚未发布、结果待核或已换版');
 need(s.scene!=='read_denied'&&source?.fingerprint===s.sourceFingerprint,'当前标准或固定方法来源不可读取');
 need(s.simulation&&!s.runtimeRegistered&&p.simulation&&p.methodRevisionId===s.methodId,'本入口只接明示合成标准及同一固定方法');
 need(['ready','suspended'].includes(s.scene)&&['active','suspended'].includes(s.methodStatus),'当前固定方法或来源已变化，先回标准页核对');
 need(p.body?.samplingMethods?.selectionPolicyCode==='default_only'&&p.body.samplingMethods.methods.length===1&&p.body.samplingMethods.methods[0].methodRevisionId===p.methodRevisionId,'本次固定默认方法与标准不一致');
 return {caseId:s.id,publicationId:p.planSetRevisionId,publicationDigest:digest(p),standard:copy(p.body),methodId:p.methodRevisionId,methodStatus:s.methodStatus,method:copy(s.methodSource?.body||null),sourceEpoch:s.epoch,unitLabel:s.unitLabel,sourceFingerprint:s.sourceFingerprint};
}
export const createStandardPreparation=()=>({profile:'quality.published-standard.preparation.visual.1',simulation:true,runtimeRegistered:false,businessFactsWritten:false,id:crypto.randomUUID(),stage:'editing',scene:'ready',epoch:0,version:'0',body:null,validation:null,approval:null,task:null,pending:null,records:[],actors:{compiler:crypto.randomUUID(),reviewer:crypto.randomUUID(),executor:crypto.randomUUID()}});
export function choosePreparationScene(state,scene){need(Object.hasOwn(preparationScenes,scene),'未知准备情境');return {...copy(state),scene,epoch:state.epoch+(scene!==state.scene?1:0)};}
function bodyFor(f){need(f&&typeof f.batch==='string'&&f.batch.trim()&&f.batch.length<=64,'请填写1至64字待检批次号');need(typeof f.product==='string'&&f.product.trim()&&f.product.length<=200,'请填写本批产品与工序');need(/^[1-9]\d{0,8}$/.test(f.quantity),'本例批次数量须为正整数');need(['支','件','千克'].includes(f.quantityUnit),'请选择本批数量单位');need(f.inspector?.trim()&&f.inspector.length<=100,'请填写计划检验员');need(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(f.scheduledAt)&&Number.isFinite(Date.parse(f.scheduledAt+'+08:00')),'请填写有效的北京时间计划检验时刻');need(f.reason?.trim()&&f.reason.length<=500,'请填写本次检验原因');return copy(f);}
export function stepStandardPreparation(state,action,{fields,current,role,endpoint='desktop',delivery='known',key,expectedVersion}={}){
 try{const s=copy(state);need(s.simulation&&!s.runtimeRegistered&&!s.businessFactsWritten,'只办理合成检验准备');need(s.scene!=='read_denied'&&current,'先恢复本次任务及标准读取');
 if(action==='recover'){need(s.pending,'没有待核原结果');const r=s.records.find(x=>x.key===s.pending.key);need(r,'本次原结果不存在');s.pending=null;return {ok:true,state:s,recovered:true};}
 need(!s.pending,'本次结果待核，只能查询原结果');need(expectedVersion===s.version,'本次准备稿已变化，请重读');need(typeof key==='string'&&key&&!s.records.some(x=>x.key===key),'本次办理编号重复或缺失');need(['known','unknown'].includes(delivery),'结果接收情境无效');
 need(role===({save:'compiler',validate:'compiler',approve:'reviewer',open:'executor'}[action]),'请由本步骤责任岗办理');need(endpoint==='desktop'||action==='approve'&&['web','mobile'].includes(endpoint)||action==='open'&&endpoint==='web','本端不办理该步骤');
 if(action==='save'){need(['editing','draft','validated','approved'].includes(s.stage),'已开立任务不能覆盖原准备稿');s.body=bodyFor(fields);s.validation=null;s.approval=null;s.stage='draft';}
 else{need(s.body,'先保存完整批次安排');need(s.scene==='ready','当前批次、人员、期间或权限条件未齐；保留草稿并处理提示');need(current.methodStatus==='active','固定方法暂停，只可等待恢复，不能开立本例现场检验任务');
 const binding={publicationId:current.publicationId,publicationDigest:current.publicationDigest,sourceFingerprint:current.sourceFingerprint,sourceEpoch:current.sourceEpoch,bodyDigest:digest(s.body),epoch:s.epoch};
 if(action==='validate'){need(['draft','validated','approved'].includes(s.stage),'先保存本批完整草稿');s.validation=binding;s.approval=null;s.stage='validated';}
 else if(action==='approve'){need(s.stage==='validated'&&digest(s.validation)===digest(binding),'来源或条件已变化，重新核本批准备');need(s.actors.reviewer!==s.actors.compiler,'编制与审核人必须独立');s.approval={...binding,reviewerId:s.actors.reviewer,id:crypto.randomUUID()};s.stage='approved';}
 else if(action==='open'){need(s.stage==='approved'&&s.approval&&digest(s.validation)===digest(binding),'须先取得本批、同标准与同安排的有效独立批准');need(s.approval.bodyDigest===binding.bodyDigest&&s.approval.epoch===s.epoch&&s.approval.publicationDigest===binding.publicationDigest,'原批准不覆盖本次安排');s.task={id:crypto.randomUUID(),simulation:true,runtimeRegistered:false,businessFactsWritten:false,batch:copy(s.body),fixedStandard:copy(current),requiredSampleCount:current.standard.sampleSize,samples:[],measurements:[],qualityReleased:false,status:'awaiting_sampling',openedBy:s.actors.executor};s.stage='opened';}
 else need(false,'未知准备步骤');}
 s.version=String(BigInt(s.version)+1n);s.records.push({key,action,actorId:s.actors[role],stage:s.stage,version:s.version,at:new Date().toISOString(),simulation:true});if(delivery==='unknown')s.pending={key,action};return {ok:true,state:s,unknown:delivery==='unknown'};
 }catch(e){return {ok:false,state:copy(state),message:e.message};}
}
