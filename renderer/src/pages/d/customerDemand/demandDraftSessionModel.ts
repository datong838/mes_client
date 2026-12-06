// @ts-nocheck — 视觉稿原样移植
import {isCalendarDate,isOffsetDateTime} from '../../../components/visualShared/calendarTime.js';
import catalog from './demandDraftContractCatalog.json' with {type:'json'};
import {canonicalDemand,hashDemand,DEMAND_LOCAL_CODEC} from './demandDraftHash.js';
const contexts=new WeakMap(),owners=new WeakMap(),states=new WeakMap(),clone=x=>structuredClone(x),uid=()=>crypto.randomUUID();
const freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
const same=(a,b)=>{try{return canonicalDemand(a)===canonicalDemand(b);}catch{return false;}},object=x=>x&&typeof x==='object'&&!Array.isArray(x),keys=(x,allowed)=>object(x)&&Object.keys(x).every(k=>allowed.includes(k)),length=x=>typeof x==='string'?[...x].length:-1;
const MAX=9223372036854775807n;
export const demandDraftKinds=freeze({forecast:'预测需求',firm:'正式客户申请',stock_authorized:'授权备货申请',sample:'样品需求',customer_material:'客户来料',internal_replenishment:'内部补库'});
const ref=x=>({id:x.id,expectedVersion:x.version}),headRef=h=>h?{id:h.id,expectedVersion:h.version}:null;
const sourceKey=b=>canonicalDemand([b.source.sourceSystem,b.source.sourceKey]);
function observation(c){return {sourceRevision:c.sourceRevision,sourceState:c.sourceState,reader:c.reader,authorityRevision:c.authorityRevision};}
function owner(s){return s?.ownerToken&&owners.get(s.ownerToken);}
function canRead(o){return !!o&&o.authority.reader&&contexts.get(o.context)?.reader===true;}
function invalid(o){o.preparationRevision++;o.read=null;o.confirmed=null;}
function publish(o,{error='',notice=''}={}){
 const s=Object.freeze({ownerToken:o.token,inputRevision:o.inputRevision});
 states.set(s,{owner:o,inputRevision:o.inputRevision,preparationRevision:o.preparationRevision,authorityRevision:o.authority.revision,observedDraft:clone(headRef(o.observedHead)),pendingKey:o.pending?.key||null});
 return wrap(s,error,notice);
}
// Keep public states opaque and bind EACH returned object, including messages.
function wrap(s,error,notice){if(!error&&!notice)return s;const out=Object.freeze({...s,error,notice});states.set(out,states.get(s));return out;}
function result(o,error='',notice=''){const s=publish(o);return wrap(s,error,notice);}
function frameIssue(s,o){const f=states.get(s);return !f||f.owner!==o||f.inputRevision!==o.inputRevision||f.preparationRevision!==o.preparationRevision||f.authorityRevision!==o.authority.revision||!same(f.observedDraft,headRef(o.observedHead))?'当前准备状态已被后继替代，请显式重核本事项。':'';}
export async function initialDemandSourceContext(){
 const tenantId=uid(),actorId=uid(),piece={id:uid(),name:'支',dimension:'count'},kg={id:uid(),name:'千克',dimension:'mass'};
 const evidence={id:uid(),name:'本地独立需求来源示例数据',content:'业务资料需求：预测、客户申请、备货、样品、客户来料与内部补库分别办理。',localUploadState:'completed_local_example_only',origin:'本应用新建的合成原文件内容，不代表真实上传服务或企业业务文件'};
 evidence.contentDigest=await hashDemand({content:evidence.content});
 const sources=freeze({tenantId,actorId,uoms:[piece,kg],items:[{id:uid(),version:'9007199254740993',name:'合成型材',dimension:'count',uomId:piece.id},{id:uid(),version:'5',name:'客户铝料',dimension:'mass',uomId:kg.id}],partners:[{id:uid(),version:'7',name:'客户',role:'customer'}],specs:[{id:uid(),version:'9007199254740993',name:'合成固定规格'}],evidence:[evidence],namespaces:['customer_portal','internal_plan'],policy:{id:uid(),name:'本地需求草稿结构政策示例数据',allowedKinds:Object.keys(demandDraftKinds),optionalFields:['partner','specRevision','authorizedUntil'],origin:'本案例政策仅说明允许的草稿可缺项，不授正式需求/信用/备货/转单批准'},qualification:{trusted137:false,enterpriseApproved:false,uploadServiceVerified:false,formalCodecVerified:false}});
 const handle=Object.freeze({kind:'local_demand_sources'});contexts.set(handle,{sources,reader:true,authorityRevision:0,sourceState:'current',sourceRevision:0,caseSequence:0,sourceIndex:new Map()});return handle;
}
export function readDemandSourceContext(handle){const c=contexts.get(handle);if(!c)return freeze({state:'owner_ended',sources:null});if(!c.reader)return freeze({state:'denied',sources:null});return freeze(clone({state:c.sourceState,sources:c.sources,observation:observation(c)}));}
export function setDemandSourceObservation(handle,patch){const c=contexts.get(handle);if(!c)return false;if(typeof patch?.reader==='boolean'){c.reader=patch.reader;c.authorityRevision++;}if(['current','stale'].includes(patch?.sourceState)){c.sourceState=patch.sourceState;c.sourceRevision++;}return true;}
export function initialDemandDraftSession(context,{kind='forecast'}={}){
 const c=contexts.get(context);if(!c||!c.reader||c.sourceState!=='current'||!Object.hasOwn(demandDraftKinds,kind))return {error:'先取得当前可读的本地需求来源，再选准确需求用途。'};
 const p=c.sources,number=++c.caseSequence,item=p.items[kind==='customer_material'?1:0],body={kind,item:ref(item),quantity:{value:'300.000000',uomId:item.uomId},source:{sourceSystem:kind==='internal_replenishment'?'internal_plan':'customer_portal',sourceKey:'LOCAL-'+kind+'-'+number,sourceEvidenceRevisionIds:[p.evidence[0].id]},draftPolicyRevisionId:p.policy.id};
 if(['firm','stock_authorized','customer_material'].includes(kind)){body.partner=ref(p.partners[0]);body.specRevision=ref(p.specs[0]);}
 if(kind==='stock_authorized')body.authorizedUntil='2026-11-30T18:00:00+08:00';
 const token=Object.freeze({kind:'local_demand_draft_owner'}),o={token,context,localId:uid(),caseId:'需求案例'+number,authority:{reader:true,author:true,revision:0},input:{bodyText:JSON.stringify(body,null,2),businessDate:'2026-10-28',reason:'按本案例完整来源编制需求草稿',delivery:'known'},inputRevision:0,preparationRevision:0,read:null,confirmed:null,head:null,observedHead:null,records:new Map(),delivered:new Set(),pending:null,sequence:0,inflight:false,duplicate:null};
 owners.set(token,o);return result(o);
}
export function refreshDemandDraftSession(s){const o=owner(s);if(!o||!canRead(o))return {error:'当前原拥有者或读取权不足，不能从旧档恢复。'};invalid(o);return result(o,'','已核本事项当前私有状态，请重新阅读和确认。');}
export function setDemandDraftAuthority(s,patch){const o=owner(s);if(!o)return {error:'需求原拥有者已结束。'};for(const k of ['reader','author'])if(typeof patch?.[k]==='boolean')o.authority[k]=patch[k];o.authority.revision++;invalid(o);return result(o);}
export function updateDemandDraftInput(s,patch){
 const o=owner(s);if(!o)return {error:'需求原拥有者已结束。'};
 if(!canRead(o)||!o.authority.author||o.inflight||o.pending||o.duplicate)return result(o,'当前不可改此需求输入；先核权限、原保存或既有来源事项。');
 const issue=frameIssue(s,o);if(issue)return result(o,issue);
 if(!keys(patch,['bodyText','businessDate','reason','delivery'])||Object.entries(patch).some(([k,v])=>typeof v!=='string'||k==='delivery'&&!['known','unknown'].includes(v)))return result(o,'只接受完整正文、业务日、原因和明确投递原文本。');
 const next={...o.input,...patch};if(same(next,o.input))return s;
 o.input=freeze(next);o.inputRevision++;invalid(o);return result(o);
}
function parsed(o){try{const b=JSON.parse(o.input.bodyText);canonicalDemand(b);return {body:b,error:''};}catch(e){return {body:null,error:'完整需求JSON或Unicode无效：'+e.message};}}
export function demandDraftBodyIssue(body,s){
 const o=owner(s),c=o&&contexts.get(o.context);if(!canRead(o))return '当前来源或需求读取权不足。';try{canonicalDemand(body);}catch(e){return e.message;}const p=c.sources;
 if(!keys(body,['partner','kind','item','specRevision','quantity','authorizedUntil','source','draftPolicyRevisionId'])||!['kind','item','quantity','source','draftPolicyRevisionId'].every(k=>Object.hasOwn(body,k)))return '需求正文必需字段不齐或混入合同外字段。';
 if(!p.policy.allowedKinds.includes(body.kind))return '需求用途不在本案例政策与原六值枚举内。';
 const item=p.items.find(x=>same(ref(x),body.item));if(!item)return '物料须引用本源准确ID和十进制字符串版本。';
 if(!keys(body.quantity,['value','uomId'])||typeof body.quantity.value!=='string'||!/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(body.quantity.value)||BigInt(body.quantity.value.replace('.',''))<=0n)return '需求数量须严格正数，最多14整数位与6小数位；空白、未知和0不互代。';
 if(body.quantity.uomId!==item.uomId)return '数量单位与所选物料量纲不相容，本案例没有额外换算依据。';
 if('partner'in body&&!p.partners.some(x=>same(ref(x),body.partner)))return '可选客户须为本源准确引用，未知时省略，不填空或NULL。';
 if('specRevision'in body&&!p.specs.some(x=>same(ref(x),body.specRevision)))return '可选规格须为本源准确固定引用，不能拿标签或另一UUID替代。';
 if('authorizedUntil'in body&&(typeof body.authorizedUntil!=='string'||!isOffsetDateTime(body.authorizedUntil)))return '申请截止须为有效含时区时刻；可省，不等已获批准。';
 if(body.draftPolicyRevisionId!==p.policy.id)return '需求草稿政策须用本源原件，不能换批准或其它政策UUID。';
 const source=body.source;
 if(!keys(source,['sourceSystem','sourceKey','sourceEvidenceRevisionIds'])||!p.namespaces.includes(source.sourceSystem)||length(source.sourceKey)<1||length(source.sourceKey)>2000||!source.sourceKey.trim())return '来源命名域须受控，稳定键须为1至2000完整字符。';
 if(!Array.isArray(source.sourceEvidenceRevisionIds)||source.sourceEvidenceRevisionIds.length<1||source.sourceEvidenceRevisionIds.length>500||source.sourceEvidenceRevisionIds.some(id=>!p.evidence.some(e=>e.id===id)))return '须提供1至500份本案例可读固定证据，不能拿未知UUID或空集补源。';
 return '';
}
function inputIssue(o){if(!isCalendarDate(o.input.businessDate))return '业务日不是有效日历日期。';if(length(o.input.reason)<1||length(o.input.reason)>2000||!o.input.reason.trim())return '办理原因须为1至2000完整字符。';try{canonicalDemand(o.input.reason);}catch(e){return e.message;}return '';}
function currentPreparation(o){const c=contexts.get(o.context);return c&&c.reader&&c.sourceState==='current'&&o.read&&o.read.inputRevision===o.inputRevision&&o.read.authorityRevision===o.authority.revision&&same(o.read.sourceObservation,observation(c));}
export function markDemandDraftSourcesRead(s){const o=owner(s);if(!o)return {error:'原拥有者已结束。'};const issue=frameIssue(s,o);if(issue)return result(o,issue);const c=contexts.get(o.context);if(!canRead(o)||c.sourceState!=='current'||o.pending||o.duplicate)return result(o,'当前原件不可准备，先核来源、原请求号与既有事项。');o.preparationRevision++;o.read=freeze({inputRevision:o.inputRevision,authorityRevision:o.authority.revision,sourceObservation:observation(c)});o.confirmed=null;return result(o);}
export function confirmDemandDraftInput(s,value){const o=owner(s);if(!o)return {error:'原拥有者已结束。'};const issue=frameIssue(s,o);if(issue)return result(o,issue);if(value===false){o.preparationRevision++;o.confirmed=null;return result(o);}if(value!==true||!canRead(o)||!o.authority.author||!currentPreparation(o)||o.pending||o.duplicate)return result(o,'按本代次当前原件阅读后，才能确认完整输入。');o.preparationRevision++;o.confirmed=freeze(clone(o.read));return result(o);}
function saveIssue(s,o){
 if(!o)return '原拥有者已结束，归档或clone不能新建作者。';
 if(!canRead(o)||!o.authority.author)return '当前需求读取或编制权限不足。';
 const f=frameIssue(s,o);if(f)return f;
 if(o.pending)return '原保存待核，只按原身份、原请求号读取，不能换键重做。';
 if(o.duplicate)return '此来源已复用既有原事项；不另造草稿或回执。';
 if(!currentPreparation(o)||!o.confirmed||!same(o.confirmed,o.read))return '须按当前输入、来源与权限重新阅读并确认。';
 if(inputIssue(o))return inputIssue(o);
 const p=parsed(o);if(p.error)return p.error;const bodyIssue=demandDraftBodyIssue(p.body,s);if(bodyIssue)return bodyIssue;
 if(o.head&&BigInt(o.head.version)>=MAX)return '需求草稿CAS已到上界。';
 return '';
}
function duplicate(c,o,body,digest){const entry=c.sourceIndex.get(sourceKey(body));if(!entry||entry.owner===o)return null;if(entry.digest!==digest)return {error:'DRAFT_SOURCE_CONFLICT：同一来源键已有不同完整提交内容，未保存。'};if(!canRead(entry.owner))return {error:'既有来源事项当前不可读，不披露其原稿或回执。'};if(!entry.owner.delivered.has(entry.key))return {error:'同一来源已有原保存待核，先在原事项按原请求号读取；不能借复用泄漏未收到结果。'};return {entry};}
export async function submitDemandDraft(s){
 const o=owner(s),issue=saveIssue(s,o);if(issue)return o?result(o,issue):{error:issue};if(o.inflight)return result(o,'需求保存正在办理，请等原结果。');
 const c=contexts.get(o.context),mode=o.head?'revise':'create',identity=catalog.identities[mode],body=freeze(clone(parsed(o).body)),before=canonicalDemand({input:o.input,inputRevision:o.inputRevision,preparationRevision:o.preparationRevision,authority:o.authority,source:observation(c),head:headRef(o.head),read:o.read,confirmed:o.confirmed}),businessDate=o.input.businessDate,reason=o.input.reason,delivery=o.input.delivery,priorHead=clone(o.head),key='DEMAND-LOCAL-'+o.localId+'-'+(o.sequence+1);o.inflight=true;
 const unchanged=()=>before===canonicalDemand({input:o.input,inputRevision:o.inputRevision,preparationRevision:o.preparationRevision,authority:o.authority,source:observation(c),head:headRef(o.head),read:o.read,confirmed:o.confirmed});
 try{
  const contentDigest=await hashDemand(body);
  if(!unchanged()||saveIssue(s,o))return result(o,'等待期间输入、确认、权限或来源变化；没有保存。');
  const first=duplicate(c,o,body,contentDigest);if(first?.error)return result(o,first.error);if(first?.entry){o.duplicate={owner:first.entry.owner,key:first.entry.key};invalid(o);return result(o,'','同一来源完整提交内容相同，已只读复用原事项原记录；未产生新草稿或新回执。');}
  const payload={...clone(body),...(mode==='revise'?{draft:headRef(priorHead),contentDigest}:{})},business={businessDate,reason,payload},pureBusiness={schemaVersion:'chain436-business.1',tenantId:c.sources.tenantId,actorId:c.sources.actorId,entryCode:identity.command,wireVersion:'u22-sales-engineering-plan.design.1',business,captureDependentProofsAllowed:false};
  const input=freeze({identity:{unit:identity.unit,av:identity.av,command:identity.command},pureBusiness,currentLogical:{schemaVersion:'mes.logical-business.design.509.1',actionVariantKey:identity.av,commandCode:identity.command,business:pureBusiness},nativeRequest:{schemaVersion:'u22-chain436-native.design.1.native464',idempotencyKey:key,...business}});
  const requestDigest=await hashDemand({logical:input.currentLogical,idempotencyKey:key});
  if(!unchanged()||saveIssue(s,o))return result(o,'等待期间完整准备帧变化；没有保存。');
  const again=duplicate(c,o,body,contentDigest);if(again?.error)return result(o,again.error);if(again?.entry){o.duplicate={owner:again.entry.owner,key:again.entry.key};invalid(o);return result(o,'','同源相同提交内容先完成，已只读复用其原记录；未产生第二稿。');}
  const id=priorHead?.id||uid(),version=priorHead?String(BigInt(priorHead.version)+1n):'1',head=freeze({id,version,body,localContentDigest:contentDigest});
  const nativeResponse=freeze({status:'completed',receipt:{receiptId:uid(),commandCode:identity.command,idempotencyKey:key,resultKind:'draft',completedAt:new Date().toISOString(),replayed:false,affectedObjects:[{objectType:'domain_draft',objectId:id,version}]},result:{draftId:id,draftVersion:version,state:'draft'}});
  const locator=freeze({key,identity:clone(input.identity),requestDigest,nativeRequestSchema:identity.roles.nativeRequest.path+'#'+identity.roles.nativeRequest.pointer,nativeResponseSchema:identity.roles.nativeResponse.path+'#'+identity.roles.nativeResponse.pointer});
  const record=freeze({input,nativeResponse,head,priorHead,localCodec:{code:DEMAND_LOCAL_CODEC,meaning:'本地新完整业务正文解释摘要；不冒已注册需求codec或原签发前像算法',formalConformance:false},sourceOriginals:clone(c.sources),sequence:++o.sequence});
  o.head=head;o.records.set(key,record);c.sourceIndex.set(sourceKey(body),{owner:o,key,digest:contentDigest});invalid(o);
  if(delivery==='unknown')o.pending=locator;else{o.delivered.add(key);o.observedHead=head;}
  return result(o,'',delivery==='unknown'?'草稿已办理一次，结果投递未知；保原身份和原请求号。':'需求草稿第'+version+'版已收到；尚无正式需求、余额、批准或订单。');
 }finally{o.inflight=false;}
}
export function readDemandDraftOriginal(s,locator){
 const o=owner(s);if(!o||!canRead(o))return o?result(o,'当前不能读取原结果，保原定位。'):{error:'原拥有者已结束。'};
 const f=states.get(s);if(!o.pending||!f||f.owner!==o||f.pendingKey!==o.pending.key||!locator||!same(locator,o.pending))return result(o,'该原身份/原请求号不等本事项当前私有待核尝试；没有查询或清理后继。');
 const record=o.records.get(o.pending.key);if(!record)return result(o,'原结果尚未取得，保持未知，不重做。');
 o.delivered.add(o.pending.key);o.pending=null;o.observedHead=o.head;invalid(o);return result(o,'','已读原结果；没有重新保存、分配ID或推进版本。');
}
export function readDemandDraftFixed(s,key){const o=owner(s);return canRead(o)&&o.delivered.has(key)?freeze(clone(o.records.get(key))):null;}
export function readDemandDraftSession(s){
 const o=owner(s);if(!o)return freeze({state:'owner_ended',input:null,records:[],reason:'原需求拥有者已结束，归档或克隆不能恢复。'});
 const authority=clone(o.authority);if(!canRead(o))return freeze({state:'denied',authority,input:null,records:[],reason:'今天无需求或来源读取权，原输入、原文、回执与定位不显示。'});
 if(o.read&&!currentPreparation(o))invalid(o);
 const records=[...o.delivered].map(key=>o.records.get(key)),c=contexts.get(o.context),duplicate=o.duplicate;
 const reused=duplicate&&canRead(duplicate.owner)&&duplicate.owner.delivered.has(duplicate.key)?{caseId:duplicate.owner.caseId,record:duplicate.owner.records.get(duplicate.key),meaning:'原事项固定记录；不替它今天的当前头，不产生本事项新回执。'}:null;
 return freeze(clone({state:o.pending?'pending_original':duplicate?'source_reused':'readable',caseId:o.caseId,authority,sourceObservation:observation(c),input:o.input,inputRevision:o.inputRevision,preparationRevision:o.preparationRevision,read:!!o.read,confirmed:!!o.confirmed,head:o.pending?null:o.head,latestReceived:records.at(-1)?.head||null,records,pending:o.pending,sourceReuse:reused,sourceReuseState:duplicate?reused?'fixed_readable':'currently_denied':null,frameIssue:frameIssue(s,o),saveIssue:saveIssue(s,o),sources:c.sources,formalQualification:{trusted137:false,formalCodec:false,authorizedDemand:false,orderCreated:false},effects:[]}));
}
