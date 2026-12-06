// @ts-nocheck — 视觉稿移植
import {contentHash,stable} from './draftModel';
import catalog from './operationTypeContractCatalog.json' with {type:'json'};

const clone=x=>structuredClone(x),uid=()=>crypto.randomUUID();
function freeze(x){if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;}
export const operationTypeIdentities=freeze(Object.fromEntries(Object.entries(catalog.identities).map(([k,v])=>[k,{unit:v.unit,av:v.av,command:v.command}])));
const owners=new Map(),categories=['extrusion','heat','surface','cut','machine','pack','other'];
const textLength=x=>typeof x==='string'?[...x].length:-1;
const exactKeys=(x,keys)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k));
const deny=(s,error)=>({...s,error,notice:''});
const nativeVersion='u21-core.1.native464.source139.487';
const frame=s=>stable(s);
function authority(s){const o=owners.get(s?.owner);return o?.authority;}
export function operationAuthority(s){const a=authority(s);return a?clone(a):{reader:false,author:false,revision:null};}
export function setOperationAuthority(s,patch){
 const o=owners.get(s?.owner);if(!o)return deny(s,'工序类型原作者会话已结束。');
 for(const k of ['reader','author'])if(typeof patch[k]==='boolean')o.authority[k]=patch[k];
 o.authority.revision++;
 return {...s,authorityRevision:o.authority.revision,read:false,ack:false,error:'',notice:'已更新当前合成权限观察；这不授正式业务权限。'};
}
export function setOperationSource(s,state){
 const o=owners.get(s?.owner);if(!o)return deny(s,'工序类型原作者会话已结束。');
 if(!['current','stale'].includes(state))return deny(s,'未知来源状态。');
 o.source={state,revision:o.source.revision+1};
 return {...s,sourceRevision:o.source.revision,read:false,ack:false,error:'',notice:state==='current'?'当前业务来源重新核到一致。':'来源已变化，旧输入保留，先核准确原件。'};
}
export function operationSource(s){return clone(owners.get(s?.owner)?.source||{state:'missing',revision:null});}
export function operationSessionAvailable(s){return owners.has(s?.owner);}
const readable=s=>!!authority(s)?.reader;

export async function initialOperationSession(){
 const tenantId=uid(),actorId=uid();
 const sources={
  categoryRegistry:{name:'本案例工序类别目录',original:{id:uid(),contractCode:'synthetic.operation.categories.1',tenantId,codes:categories}},
  inventory:{name:'热处理工序 · 库存归一引用',original:{id:uid(),tenantId,row_version:'9007199254740993',code:'SYN-HEAT-ROOT',name:'热处理归一',category:'heat',status:'active',inventory_operation_type_id:null}},
  capabilityPolicy:{name:'本案例执行与库存关联政策',original:{id:uid(),tenantId,contractCode:'synthetic.operation.capability.1',allowedCategories:categories,allowInventoryNormalization:true,grantsResourceQualification:false}},
  sourcePolicy:{name:'本案例工序类型编制政策',original:{id:uid(),tenantId,contractCode:'synthetic.operation.draft.1',allowedCategories:categories,scope:'synthetic_only'}},
 };
 for(const value of Object.values(sources)){value.origin='指定原件，不是正式政策或批准';value.digest=await contentHash(value.original);}
 const id=uid(),body={code:'SYN-HEAT',name:'时效',categoryCode:'heat',capabilityPolicyRevisionId:sources.capabilityPolicy.original.id,sourcePolicyRevisionId:sources.sourcePolicy.original.id};
 owners.set(id,{tenantId,actorId,sources:freeze(clone(sources)),authority:{reader:true,author:true,revision:0},source:{state:'current',revision:0},head:null,pending:null,inflight:false,sequence:0,originals:new Map(),delivered:new Set(),explanations:new Map(),invalidatedExplanations:new Set(),explanationSequence:0,inputRevision:0});
 return {owner:id,bodyText:JSON.stringify(body,null,2),businessDate:'2026-10-27',reason:'按指定合成类别和政策编制工序类型草稿',mode:'create',draft:null,delivery:'known',read:false,ack:false,authorityRevision:0,sourceRevision:0,unknown:null,selected:null,error:'',notice:'',busy:false};
}
export function operationSources(s){return readable(s)?clone(owners.get(s.owner).sources):null;}
export function parseOperationBody(s){try{return {body:JSON.parse(s.bodyText),error:''};}catch{return {body:null,error:'工序类型完整内容不是有效JSON，原输入保留。'};}}
export function operationBodyIssue(body,s){
 if(!exactKeys(body,['code','name','categoryCode','inventoryOperationType','capabilityPolicyRevisionId','sourcePolicyRevisionId']))return '工序类型正文含未知字段或不是对象。';
 for(const k of ['code','name','categoryCode'])if(textLength(body[k])<1||textLength(body[k])>2000||!body[k].trim())return '编码、名称和类别均须1至2000个字符，不能只填空白。';
 const o=owners.get(s?.owner);if(!o||!readable(s))return '当前不能读取工序类型来源。';
 const p=o.sources;
 if(body.capabilityPolicyRevisionId!==p.capabilityPolicy.original.id||body.sourcePolicyRevisionId!==p.sourcePolicy.original.id)return '执行关联政策与编制政策必须分别对应准确原件，不能混用UUID。';
 if(!p.categoryRegistry.original.codes.includes(body.categoryCode))return '类别不在本案例已核目录内，不能靠自由文本注册。';
 if('inventoryOperationType'in body){
  const expected={id:p.inventory.original.id,expectedVersion:p.inventory.original.row_version};
  if(stable(body.inventoryOperationType)!==stable(expected))return '库存归一工序须引用同租户原件及准确字符串版本；不接受NULL或更换ID。';
  if(body.categoryCode!==p.inventory.original.category)return '本例库存归一工序属于热处理，当前类别不一致；请改类别或明确取消该引用。';
 }
 return '';
}
export function updateOperationInput(s,patch){
 const o=owners.get(s?.owner);
 if(!o||!readable(s)||!o.authority.author||o.pending||o.inflight)return deny(s,'当前不能修改工序类型输入，先核权限与原待办。');
 if(!exactKeys(patch,['bodyText','businessDate','reason','mode','delivery']))return deny(s,'输入编辑不能改作者、权限或当前头。');
 if(!Object.keys(patch).some(k=>patch[k]!==s[k]))return s;
 o.inputRevision++;
 return {...s,...patch,read:false,ack:false,error:'',notice:''};
}
export function selectOperationInventory(s,enabled){
 const o=owners.get(s?.owner),parsed=parseOperationBody(s);
 if(!o||!readable(s)||!o.authority.author||o.pending||o.inflight)return deny(s,'当前不能改变库存归一引用。');
 if(typeof enabled!=='boolean'||parsed.error||!exactKeys(parsed.body,['code','name','categoryCode','inventoryOperationType','capabilityPolicyRevisionId','sourcePolicyRevisionId']))return deny(s,'请先修复完整正文。');
 const body=parsed.body;
 if(enabled)body.inventoryOperationType={id:o.sources.inventory.original.id,expectedVersion:o.sources.inventory.original.row_version};else delete body.inventoryOperationType;
 return {...updateOperationInput(s,{bodyText:JSON.stringify(body,null,2)}),notice:'已明确选择库存归一引用分支，请重新核全部输入。'};
}
export function operationSessionIssue(s){
 const o=owners.get(s?.owner);if(!o)return '工序类型原作者会话已结束，不能借旧缓存继续。';
 if(!o.authority.reader||!o.authority.author)return '当前读取或字典编制权限不足。';
 if(o.pending||s.unknown)return '本次保存结果未知，只能按私有原身份和原请求号读取。';
 if(o.source.state!=='current')return '类别、库存归一工序或政策来源已变化，先重核原件。';
 if(s.authorityRevision!==o.authority.revision||s.sourceRevision!==o.source.revision)return '权限或来源观察已变化，请回当前界面重新核对。';
 if(s.read!==true||s.ack!==true)return '先查看全部原件，再确认完整输入；该确认不代独立审核。';
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s.businessDate)||!Number.isFinite(Date.parse(s.businessDate+'T00:00:00Z'))||new Date(s.businessDate+'T00:00:00Z').toISOString().slice(0,10)!==s.businessDate)return '业务日不是有效日历日期。';
 if(textLength(s.reason)<1||textLength(s.reason)>2000||!s.reason.trim())return '编制原因须1至2000个字符。';
 const parsed=parseOperationBody(s);if(parsed.error)return parsed.error;const issue=operationBodyIssue(parsed.body,s);if(issue)return issue;
 if(s.mode==='create'&&o.head)return '本事项已有工序类型稿，请保存同稿完整修订。';
 if(s.mode==='revise'&&(!o.head||stable(s.draft)!==stable(o.head)))return '草稿当前头已变化或没有原稿，先重新核对。';
 if(!['create','revise'].includes(s.mode))return '未知工序类型草稿动作。';
 if(!['known','unknown'].includes(s.delivery))return '未知结果投递场景。';
 if(o.head&&BigInt(o.head.version)>=9223372036854775807n)return '草稿版本已到上限。';
 return '';
}
export async function submitOperationDraft(s){
 const issue=operationSessionIssue(s);if(issue)return deny(s,issue);
 const o=owners.get(s.owner);if(o.inflight)return deny(s,'原保存正在办理，请等待原结果。');
 const snapshot=freeze(clone(s)),before=frame(snapshot),priorHead=clone(o.head),authorityRevision=o.authority.revision,sourceRevision=o.source.revision,inputRevision=o.inputRevision;
 const body=freeze(parseOperationBody(snapshot).body),identity=operationTypeIdentities[snapshot.mode],key='ENG02-OP-'+snapshot.owner+'-'+(o.sequence+1);
 o.inflight=true;
 try{
  const digest=await contentHash(body),payload={...clone(body),...(snapshot.mode==='revise'?{draft:{id:priorHead.id,expectedVersion:priorHead.version}}:{})};
  const business={schemaVersion:nativeVersion,businessDate:snapshot.businessDate,reason:snapshot.reason,payload};
  const logicalBusiness509={schemaVersion:'mes.logical-business.design.509.1',actionVariantKey:identity.av,commandCode:identity.command,business:clone(business)};
  const input=freeze({identity:clone(identity),pureBusiness:clone(business),logicalBusiness509,nativeRequest:{...clone(business),idempotencyKey:key}});
  const requestDigest=await contentHash({logical:logicalBusiness509,idempotencyKey:key});
  const again=operationSessionIssue(s);if(again)return deny(s,again);
  if(frame(s)!==before||stable(o.head)!==stable(priorHead)||o.authority.revision!==authorityRevision||o.source.revision!==sourceRevision||o.inputRevision!==inputRevision)return deny(s,'保存期间完整输入、当前头、来源或权限变化，未保存，请重新核对。');
  const id=priorHead?.id||uid(),version=priorHead?String(BigInt(priorHead.version)+1n):'1';
  const head=freeze({id,version,revision:uid(),digest,body:clone(body)});
  const nativeResponse=freeze({status:'completed',receipt:{receiptId:uid(),commandCode:identity.command,idempotencyKey:key,resultKind:'draft',completedAt:new Date().toISOString(),replayed:false,affectedObjects:[{objectType:'domain_draft',objectKey:{tenant_id:o.tenantId,id},versionKind:'physical_column',version,versionColumn:'version'}]},result:{draftId:id,draftVersion:version}});
  const locator=freeze({key,identity:clone(identity),requestDigest});
  const original=freeze({scope:'synthetic_local_inner_draft_only',input:clone(input),nativeResponse:clone(nativeResponse),sourceSnapshot:clone(o.sources),observedSource:{state:o.source.state,revision:o.source.revision},priorHead,head:clone(head),locator:clone(locator),sequence:o.sequence+1});
  o.head=head;o.sequence++;o.originals.set(key,original);
  if(snapshot.delivery==='unknown'){o.pending=locator;return {...clone(snapshot),unknown:clone(locator),read:false,ack:false,error:'',notice:'本地稿已保存一次，结果投递未知。保原请求号，只读原结果。'};}
  o.delivered.add(key);return {...clone(snapshot),draft:clone(head),mode:'revise',selected:key,read:false,ack:false,error:'',notice:'工序类型草稿第'+version+'版已保存；未生成正式工序或资源资格。'};
 }finally{o.inflight=false;}
}
export function pendingOperationAttempt(s){const o=owners.get(s?.owner);return readable(s)&&o?.pending?clone(o.pending):null;}
export function readOperationOriginal(s){
 const o=owners.get(s?.owner);if(!o||!readable(s))return deny(s,'当前不能读取工序类型原结果，原记录和原请求号保留。');
 const expected=o.pending||o.originals.get(s.unknown?.key)?.locator;
 if(!expected||stable(expected)!==stable(s.unknown))return {...deny(s,'原身份、原请求号或输入摘要不匹配，保真实待查定位。'),...(o.pending?{unknown:clone(o.pending)}:{})};
 const record=o.originals.get(expected.key);if(!record||(!o.pending&&!o.delivered.has(expected.key)))return deny(s,'没有可读取的本会话原结果，不能换键重做。');
 o.delivered.add(expected.key);if(o.pending?.key===expected.key)o.pending=null;
 const current=stable(record.head)===stable(o.head);
 return {...s,unknown:null,...(current?{draft:clone(record.head),mode:'revise',bodyText:JSON.stringify(record.head.body,null,2)}:{}),selected:expected.key,read:false,ack:false,error:'',notice:current?'已读取原保存结果，未再次保存或推进版本。':'只查看原历史结果，不覆盖当前草稿头。'};
}
export function operationHistory(s){const o=owners.get(s?.owner);return readable(s)?[...o.delivered].map(k=>clone(o.originals.get(k))):[];}
export function operationRecord(s){const o=owners.get(s?.owner);return readable(s)&&o.delivered.has(s.selected)?clone(o.originals.get(s.selected)):null;}
export function operationPublicationReadiness(s){
 const o=owners.get(s?.owner);if(!o||!readable(s))return {error:'当前不能读取工序类型发布材料。',ready:false,missing:[]};
 const missing=[];if(!o.head)missing.push('尚未保存本事项草稿');
 const parsed=parseOperationBody(s);
 if(parsed.error||operationBodyIssue(parsed.body,s))missing.push('完整定义或引用尚未核齐');
 if(o.head&&stable(parsed.body)!==stable(o.head.body))missing.push('当前正文尚有未保存修改');
 if(o.pending)missing.push('原保存结果尚待按原请求号读取');
 if(o.source.state!=='current')missing.push('当前类别、库存归一或政策来源须重核');
 if(o.head&&(textLength(o.head.body.code)>64||textLength(o.head.body.name)>200))missing.push('草稿编码或名称超出正式对象长度，需依法修订，不能静默截断');
 missing.push('尚未核到本稿固定修订及发布条件','尚无同稿完整当时依据的资料','尚无兼容性与引用影响报告','尚无独立批准及其受控绑定','正式发布服务和当前发布权限尚待核验');
 return {ready:false,missing,localDraft:o.head?{id:o.head.id,version:o.head.version,digest:o.head.digest}:null,note:'这是缺材料办理引导，未提交发布命令或生成发布回执。'};
}

// A local, revocable reading view for field explanations. This is not an AI
// invocation, approved article, business command, receipt or source permission.
function explanationStamp(s,o){return stable({bodyText:s.bodyText,businessDate:s.businessDate,reason:s.reason,mode:s.mode,delivery:s.delivery,draft:s.draft,authorityRevision:o.authority.revision,sourceRevision:o.source.revision,sequence:o.sequence,inputRevision:o.inputRevision});}
export function prepareOperationExplanation(s,purpose='explain_draft'){
 const o=owners.get(s?.owner);
 if(!o||!o.authority.reader)return {error:'当前不能准备工序类型解释。',token:null};
 if(purpose!=='explain_draft')return {error:'本入口只解释工序类型草稿；正式适用、切割试算和发布须走各自任务。',token:null};
 if(o.inflight||o.pending)return {error:'原保存正在办理或结果未知，先按原请求号核原结果。',token:null};
 if(o.source.state!=='current')return {error:'来源已变化，先核当前原件，再准备解释。',token:null};
 if(s.authorityRevision!==o.authority.revision||s.sourceRevision!==o.source.revision)return {error:'读取或来源观察已变化，先回当前界面重核。',token:null};
 if(o.head&&stable(s.draft)!==stable(o.head))return {error:'当前草稿头已变化，先核原结果。',token:null};
 const parsed=parseOperationBody(s);if(parsed.error)return {error:parsed.error,token:null};
 const issue=operationBodyIssue(parsed.body,s);if(issue)return {error:issue,token:null};
 const b=parsed.body,context=freeze({
  purpose:'explain_draft',dataOrigin:'synthetic_input',
  draft:{version:o.head?.version||null,hasUnsavedChanges:!o.head||stable(b)!==stable(o.head.body),state:'draft'},
  definition:{code:b.code,name:b.name,categoryCode:b.categoryCode,inventoryNormalization:'inventoryOperationType'in b?{selected:true,expectedVersion:b.inventoryOperationType.expectedVersion}:{selected:false}},
  sourceState:'synthetic_current',publication:'not_proven',knowledgeRetrieval:'not_connected',aiService:'not_connected',
 });
 const token='OP-EXPLAIN-'+s.owner+'-'+(++o.explanationSequence);
 o.explanations.set(token,freeze({stamp:explanationStamp(s,o),context:clone(context)}));
 return {error:'',token};
}
export function readOperationExplanation(s,token){
 const o=owners.get(s?.owner);
 if(!o||!o.authority.reader)return {state:'denied',message:'当前不能读取这份解释。'};
 const issued=o.explanations.get(token);
 if(!issued)return {state:'unavailable',message:'没有本会话可读取的解释，请重新准备。'};
 if(o.invalidatedExplanations.has(token)||o.inflight||o.pending||issued.stamp!==explanationStamp(s,o)||o.source.state!=='current'){
  o.invalidatedExplanations.add(token);
  return {state:'stale',message:'输入、草稿头、来源或权限已变化，旧解释已停用，请重新准备。'};
 }
 const context=clone(issued.context),b=context.definition;
 return {state:'available',context,paragraphs:[
  '本稿定义“'+b.name+'”（'+b.code+'）的基本工序类别；具体路线、资源资格和现场执行仍各有依据。',
  b.inventoryNormalization.selected?'当前明确引用库存归一工序，保留准确版本 '+b.inventoryNormalization.expectedVersion+'；该关联本身不授库存作业权限。':'当前没有选择库存归一工序，保存正文会省略该字段。',
  context.draft.version?'本事项已保存至第'+context.draft.version+'版，'+(context.draft.hasUnsavedChanges?'当前还有未保存的完整输入。':'当前输入与已保存稿一致。'):'当前尚未保存本事项草稿。',
  '独立批准、正式发布及现场适用尚未由这份草稿证明；下一步按本稿发布材料区补齐准确依据。',
 ],note:'本地固定规则解释；没有调用AI、读取企业文章或产生正式输出。'};
}
