// @ts-nocheck — 视觉稿移植
import {isCalendarDate} from '../../../components/visualShared/calendarTime.js';
import catalog from './partnerDraftContractCatalog.json' with {type:'json'};
import {canonicalDemand,hashDemand} from './demandDraftHash.js';
const contexts=new WeakMap(),owners=new WeakMap(),states=new WeakMap(),uid=()=>crypto.randomUUID(),copy=x=>structuredClone(x);
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const eq=(a,b)=>canonicalDemand(a)===canonicalDemand(b),len=s=>typeof s==='string'?[...s].length:-1;
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const keys=(x,allowed)=>obj(x)&&Object.keys(x).every(k=>allowed.includes(k));
const ref=r=>({id:r.id,expectedVersion:r.row_version}),MAX=9223372036854775807n;
export const PARTNER_LOCAL_CODEC='partner-draft.local-json.1';
function observation(c){return {epoch:c.epoch,reader:c.reader,state:c.state};}
const owner=s=>s?.ownerToken&&owners.get(s.ownerToken),readable=o=>!!o&&o.reader&&contexts.get(o.context)?.reader===true;
function invalidate(o){o.prep++;o.read=null;o.confirmed=false;}
function publish(o,error='',notice=''){const s=Object.freeze({ownerToken:o.token,inputRevision:o.rev,...(error?{error}:{}),...(notice?{notice}:{})});states.set(s,{owner:o,rev:o.rev,prep:o.prep,authority:o.authority,observedVersion:o.observedVersion});return s;}
function frame(s,o){const f=states.get(s);return !!f&&f.owner===o&&f.rev===o.rev&&f.prep===o.prep&&f.authority===o.authority&&f.observedVersion===o.observedVersion;}
function sourceView(c){return {...c.sources,partners:c.partners};}
// Actual private LOCAL schema artifacts retain full original schema documents,
// source URI/path/SHA and local content hashes. UUIDs identify these artifacts,
// never a claimed enterprise contract_schema_revision or issuer registration.
export async function initialPartnerDraftContext(){
 const tenantId=uid(),actorId=uid(),now=new Date().toISOString(),partner={id:uid(),tenant_id:tenantId,created_at:now,updated_at:now,row_version:'9007199254740993',code:'LOCAL-EXISTING',name:'本地已有业务伙伴',tax_no:null,customer_enabled:true,supplier_enabled:false,subcontractor_enabled:false,currency_code:'USD',payment_terms_days:0,status:'active'};
 const schemaArtifacts={};for(const mode of ['create','revise']){const r=catalog.identities[mode];schemaArtifacts[mode]={id:uid(),uri:r.roles.historicalLogical428.schema.$id,source:{path:r.roles.historicalLogical428.path,pointer:r.roles.historicalLogical428.pointer,sha256:r.roles.historicalLogical428.sha256},body:copy(r.roles.historicalLogical428.schema),localContentDigest:await hashDemand(r.roles.historicalLogical428.schema),registeredEnterpriseRevision:false};}
 const evidence={id:uid(),name:'本地伙伴申请原文',text:'合成申请：建立或修改业务伙伴主档；角色可并存，账期可为0。主档发布不授信用、客户授权、供方质量资格或员工任职。',origin:'本应用原文示例数据，非真实上传服务文件'};evidence.sha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(evidence.text))),n=>n.toString(16).padStart(2,'0')).join('');
 const sources=freeze({tenantId,actorId,evidence:[evidence],policy:{id:uid(),name:'本地伙伴草稿维护政策示例数据',currencies:['CNY','USD'],note:'币种由操作者明确选择，不按浏览器语言默认；草稿不授正式主档或业务资格'},schemaArtifacts,qualification:{trusted137:false,enterprisePolicy:false,uploadService:false,formalContentCodec:false,formalRequestDigestCodec:false,enterpriseSchemaRegistration:false,public428Writer:false}});
 const h=Object.freeze({kind:'local_partner_sources'});contexts.set(h,{sources,partners:[freeze(partner)],reader:true,state:'current',epoch:0,sequence:0,creations:new Map()});return h;
}
export function readPartnerDraftContext(h){const c=contexts.get(h);if(!c)return freeze({state:'owner_ended',sources:null});if(!c.reader)return freeze({state:'denied',sources:null});return freeze(copy({state:c.state,observation:observation(c),sources:sourceView(c)}));}
// Explicit local scene controls, not IAM or business master mutations.
export function setPartnerDraftSourceScene(h,patch){const c=contexts.get(h);if(!c)return false;if(typeof patch?.reader==='boolean')c.reader=patch.reader;if(['current','stale'].includes(patch?.state))c.state=patch.state;if(patch?.advanceTarget===true)c.partners=c.partners.map(p=>freeze({...p,row_version:(BigInt(p.row_version)+1n).toString(),updated_at:new Date().toISOString()}));c.epoch++;return true;}
export function initialPartnerDraftSession(h,{mode='create',createKey}={}){
 const c=contexts.get(h);if(!c||!c.reader||c.state!=='current'||!['create','amend'].includes(mode))return {error:'须先读取当前当前来源并明确新增或变更已有主档。'};
 const number=++c.sequence,target=mode==='amend'?ref(c.partners[0]):null,p=c.partners[0],fields=mode==='amend'?{code:p.code,name:p.name,customerEnabled:p.customer_enabled,supplierEnabled:p.supplier_enabled,subcontractorEnabled:p.subcontractor_enabled,currencyCode:p.currency_code,paymentTermsDays:p.payment_terms_days,...(p.tax_no!==null?{taxNo:p.tax_no}:{})}:{code:'LOCAL-NEW-'+number,name:'本地伙伴申请'+number,customerEnabled:true,supplierEnabled:false,subcontractorEnabled:false,currencyCode:'',paymentTermsDays:0};
 const token=Object.freeze({kind:'local_partner_draft_owner'}),body={fields,sourceEvidenceRevisionIds:[c.sources.evidence[0].id],policyRevisionId:c.sources.policy.id};
 if(target)body.target=target;
 const originKey=createKey===undefined?'local-partner-'+uid():createKey;if(typeof originKey!=='string'||len(originKey)<1||len(originKey)>128)return {error:'原创建键须为1至128完整字符。'};try{canonicalDemand(originKey);}catch{return {error:'原创建键须为完整Unicode文本。'};}
 const o={token,context:h,caseId:'伙伴事项'+number,changeKind:mode,target:copy(target),originKey,input:{bodyText:JSON.stringify(body,null,2),businessDate:'2026-10-28',reason:'核完整来源编制伙伴主档草稿',delivery:'known'},rev:0,prep:0,reader:true,author:true,authority:0,read:null,confirmed:false,head:null,observedVersion:null,records:new Map(),received:new Set(),pending:null,inflight:false,reuse:null};owners.set(token,o);return publish(o);
}
export function setPartnerDraftAuthority(s,patch){const o=owner(s);if(!o)return {error:'原拥有者已结束。'};for(const k of ['reader','author'])if(typeof patch?.[k]==='boolean')o[k]=patch[k];o.authority++;invalidate(o);return publish(o);}
export function refreshPartnerDraftSession(s){const o=owner(s);if(!readable(o))return {error:'原拥有者或读取权不足。'};invalidate(o);return publish(o);}
export function updatePartnerDraftInput(s,patch){const o=owner(s);if(!o)return {error:'原拥有者已结束。'};if(!frame(s,o)||!readable(o)||!o.author||o.pending||o.inflight||o.reuse)return publish(o,'当前帧、编制权或原办理未核，不能改输入。');if(!keys(patch,['bodyText','businessDate','reason','delivery'])||Object.values(patch).some(x=>typeof x!=='string')||Object.hasOwn(patch,'delivery')&&!['known','unknown'].includes(patch.delivery))return publish(o,'只接受完整正文、日期、原因与准确投递枚举。');const next={...o.input,...patch};if(eq(next,o.input))return s;o.input=next;o.rev++;invalidate(o);return publish(o);}
function parsed(o){try{const b=JSON.parse(o.input.bodyText);canonicalDemand(b);return {body:b,error:''};}catch(e){return {body:null,error:'完整JSON/Unicode无效：'+e.message};}}
function bodyIssue(b,o){
 const c=contexts.get(o.context),p=c.sources;
 if(!keys(b,['target','fields','sourceEvidenceRevisionIds','policyRevisionId'])||!['fields','sourceEvidenceRevisionIds','policyRevisionId'].every(k=>Object.hasOwn(b,k)))return '须保完整fields、来源证据与维护政策，不能混入合同外字段。';
 if(o.changeKind==='amend'){if(!Object.hasOwn(b,'target')||!eq(b.target,o.target))return '修改已有主档须保原目标ID与准确BIGINT字符串版本，不切换目标或改成新增。';const current=c.partners.find(x=>x.id===o.target.id);if(!current||!eq(ref(current),o.target))return '原目标已变化，保编辑副本另核新目标版本；不把旧草稿偷偷改签今天版本。';}
 else if(Object.hasOwn(b,'target'))return '新增草稿省略target，不能填NULL或未来正式ID。';
 const f=b.fields;if(!keys(f,['code','name','taxNo','customerEnabled','supplierEnabled','subcontractorEnabled','currencyCode','paymentTermsDays'])||!['code','name','customerEnabled','supplierEnabled','subcontractorEnabled','currencyCode','paymentTermsDays'].every(k=>Object.hasOwn(f,k)))return '伙伴fields必须完整且封闭，不用自由属性或JSON patch。';
 for(const [k,max]of [['code',64],['name',200],['taxNo',64]])if((k!=='taxNo'||Object.hasOwn(f,k))&&(len(f[k])<1||len(f[k])>max||!f[k].trim()))return k+'须为1至'+max+'完整字符；可省税号用省略，不填空或NULL。';
 if(['customerEnabled','supplierEnabled','subcontractorEnabled'].some(k=>typeof f[k]!=='boolean')||!['customerEnabled','supplierEnabled','subcontractorEnabled'].some(k=>f[k]===true))return '三种角色都须明确true/false，且至少启用一种；false不当未知或遗漏。';
 if(typeof f.currencyCode!=='string'||!/^[A-Z]{3}$/.test(f.currencyCode)||!p.policy.currencies.includes(f.currencyCode))return '请明确选择本政策允许的币种，不按地区或旧值猜默认。';
 if(typeof f.paymentTermsDays!=='number'||!Number.isInteger(f.paymentTermsDays)||f.paymentTermsDays<0||f.paymentTermsDays>2147483647)return '账期须为0至2147483647准确整数，0是明确即期，不当缺失。';
 if(!Array.isArray(b.sourceEvidenceRevisionIds)||b.sourceEvidenceRevisionIds.length<1||b.sourceEvidenceRevisionIds.length>500||b.sourceEvidenceRevisionIds.some(id=>!p.evidence.some(e=>e.id===id)))return '证据须为本组1至500份可读原文引用，不能虚填上传UUID。';
 if(b.policyRevisionId!==p.policy.id)return '维护政策必须是本组原件，不拿批准或其它政策替代。';return '';
}
function issue(o){const c=contexts.get(o.context);if(!readable(o))return '当前事项或来源读取权不足。';if(!o.author)return '当前编制权不足；已办原结果仍可按读取权核。';if(o.pending)return '原结果未知，只按原请求号查询，不换键再办。';if(o.reuse)return '原创建键已对应既有事项，只读固定原件。';if(c.state!=='current')return '来源已过期，保存输入另核，原历史仍可读。';if(!['known','unknown'].includes(o.input.delivery)||!isCalendarDate(o.input.businessDate)||len(o.input.reason)<1||len(o.input.reason)>2000||!o.input.reason.trim())return '投递枚举、业务日或办理原因无效。';try{canonicalDemand(o.input.reason);}catch(e){return e.message;}const b=parsed(o);return b.error||bodyIssue(b.body,o);}
function ready(o){const c=contexts.get(o.context);return !!o.read&&o.read.rev===o.rev&&o.read.authority===o.authority&&eq(o.read.observation,observation(c))&&o.confirmed;}
export function readPartnerDraftSources(s){const o=owner(s);if(!o)return {error:'原拥有者已结束。'};if(!frame(s,o))return publish(o,'当前准备帧已过期。');const error=issue(o);if(error)return publish(o,error);invalidate(o);o.read={rev:o.rev,authority:o.authority,observation:observation(contexts.get(o.context))};return publish(o);}
export function confirmPartnerDraftInput(s,on){const o=owner(s);if(!o)return {error:'原拥有者已结束。'};if(!frame(s,o)||!readable(o)||!o.author)return publish(o,'当前确认帧或权限不足。');o.prep++;o.confirmed=on===true&&!!o.read&&eq(o.read.observation,observation(contexts.get(o.context)));return publish(o);}
export async function savePartnerDraft(s){
 const o=owner(s);if(!o)return {error:'原拥有者已结束。'};const error=issue(o);if(!frame(s,o)||error||!ready(o)||o.inflight)return publish(o,error||'先阅读并确认本代次完整来源。');
 const c=contexts.get(o.context),b=copy(parsed(o).body),input=copy(o.input),mode=o.head?'revise':'create',entry=catalog.identities[mode],base=o.head?.version||null,start={rev:o.rev,prep:o.prep,authority:o.authority,observation:observation(c)};
 const valid=()=>frame(s,o)&&o.rev===start.rev&&o.prep===start.prep&&o.authority===start.authority&&eq(start.observation,observation(c))&&ready(o)&&!issue(o)&&(o.head?.version||null)===base;
 o.inflight=true;
 try{
  // Local codec preimage is explicit and retains the original create/amend
  // intent/target, full replacement fields and ALL source refs. No prior hash.
  const content={changeKind:o.changeKind,...(o.target?{target:o.target}:{}),fields:b.fields,sourceEvidenceRevisionIds:b.sourceEvidenceRevisionIds,policyRevisionId:b.policyRevisionId};
  const contentDigest=await hashDemand(content);if(!valid())return publish(o,'全文摘要期间状态已变化；未保存新草稿或回执。');
  const key=mode==='create'?o.originKey:'local-partner-revise-'+uid(),payload=mode==='create'?b:{draft:{id:o.head.id,expectedVersion:o.head.version},fields:b.fields,sourceEvidenceRevisionIds:b.sourceEvidenceRevisionIds,policyRevisionId:b.policyRevisionId,contentDigest};
  const pureBusiness={schemaVersion:entry.roles.nativeRequest.schema.properties.schemaVersion.const,businessDate:input.businessDate,reason:input.reason,payload},logicalRequest={schemaVersion:'mes.logical-business.design.509.1',actionVariantKey:entry.identity.actionVariantKey,commandCode:entry.identity.commandCode,business:pureBusiness},replay428={schemaVersion:'mes.logical-replay.design.428.1',actionVariantKey:entry.identity.actionVariantKey,commandCode:entry.identity.commandCode,business:pureBusiness,idempotencyKey:key},nativeRequest={...pureBusiness,idempotencyKey:key};
  const requestDigest=await hashDemand(replay428);if(!valid())return publish(o,'原请求摘要期间状态已变化；未保存新草稿或回执。');
  if(mode==='create'){
   const prior=c.creations.get(key);if(prior){if(!eq(prior.content,content))return publish(o,'原创建键已对应不同完整正文，不改写旧稿或换键重做。');if(!prior.owner.received.has(prior.record.key))return publish(o,'原创建键的办理尚未收到，只能原拥有者按原请求号核结果。');o.reuse=prior;invalidate(o);return publish(o,'','同一原创建键和完整正文只读复用原回执，没有新草稿或新R。');}
  }
  if(o.head&&BigInt(o.head.version)>=MAX)return publish(o,'草稿版本已达BIGINT上限。');
  const id=o.head?.id||uid(),version=o.head?(BigInt(o.head.version)+1n).toString():'1',revisionId=uid(),stamp=new Date().toISOString().replace(/(\.\d{3})Z$/,'$1000Z'),localSchema=c.sources.schemaArtifacts[mode],head=freeze({id,version,revisionId,revisionNo:o.head?o.head.revisionNo+1:1,createKey:o.originKey,content:copy(content),localContentDigest:contentDigest,state:'draft',previousRevisionId:o.head?.revisionId||null});
  const result=mode==='create'?{draftId:id,draftVersion:version,changeKind:o.changeKind}:{draftId:id,draftVersion:version};
  const nativeResponse=freeze({status:'completed',receipt:{receiptId:uid(),commandCode:entry.identity.commandCode,idempotencyKey:key,resultKind:'draft',completedAt:stamp,replayed:false,affectedObjects:[{objectType:'domain_draft',objectKey:{tenant_id:c.sources.tenantId,id},versionKind:'physical_column',version,versionColumn:'version'}],requestSchemaVersion:'mes.logical-replay.design.428.1',requestSchemaUri:localSchema.uri,requestSchemaRevisionId:localSchema.id,requestDigest},result});
  const record=freeze({key,input:{identity:{command:entry.identity.commandCode,unit:entry.identity.unitKey,av:entry.identity.actionVariantKey},pureBusiness,logicalRequest,replay428,nativeRequest},nativeResponse,head,local:{codec:PARTNER_LOCAL_CODEC,requestDigestPreimage:'input.replay428; local canonicalDemand encoding, not the509 projection or nativeRequest',contentDigestPreimage:content,requestSchemaArtifact:copy(localSchema),sourceEvidence:copy(c.sources.evidence),policy:copy(c.sources.policy),targetOriginal:o.target?copy(c.partners.find(p=>p.id===o.target.id)):null,qualification:copy(c.sources.qualification),scope:'私有业务资料草稿与回执原件；schemaArtifact为完整本地文档，不是正式registry/issuer。未产生business_partner根、正式发布、信用/客户授权/供方资格或批准。'}});
  o.records.set(key,record);o.head=head;if(mode==='create')c.creations.set(key,{owner:o,record,content:copy(content)});invalidate(o);
  if(input.delivery==='unknown'){o.pending=Object.freeze({key,requestDigest,command:entry.identity.commandCode,locatorId:uid()});return publish(o,'','本次草稿已在本地办理一次，原投递未知；只按原请求号读取。');}
  o.received.add(key);o.observedVersion=version;return publish(o,'','草稿原结果已收到，正式主档未发布。');
 }finally{o.inflight=false;}
}
export function getPartnerDraftPending(s){const o=owner(s);return readable(o)?o.pending:null;}
export function readPartnerDraftOriginal(s,locator){const o=owner(s);if(!o||!readable(o))return {error:'原拥有者或原结果读取权不足。'};if(!frame(s,o)||!o.pending||locator!==o.pending)return publish(o,'必须使用当前私有原请求号定位；复制、旧版及其它事项定位不可代用。');const r=o.records.get(locator.key);if(!r||r.nativeResponse.receipt.requestDigest!==locator.requestDigest)return publish(o,'原结果未核，不据此换键重做。');o.received.add(r.key);o.observedVersion=r.head.version;o.pending=null;invalidate(o);return publish(o,'','已按原请求号读回原R，没有新增回执。');}
export function readPartnerDraftFixed(s,key){const o=owner(s),r=o?.records.get(key);return readable(o)&&o.received.has(key)&&r?freeze(copy(r)):null;}
export function readPartnerDraftReuse(s){const o=owner(s),p=o?.reuse;return readable(o)&&p&&readable(p.owner)&&p.owner.received.has(p.record.key)?freeze(copy({caseId:p.owner.caseId,record:p.record})):null;}
export function readPartnerDraftSession(s){const o=owner(s);if(!o)return freeze({state:'owner_ended',input:null,records:[],reason:'原拥有者已结束；不从档重建。'});if(!readable(o))return freeze({state:'denied',input:null,records:[],authority:{reader:o.reader,author:o.author},reason:'当前读取权不足，原输入与历史也不显示。'});const c=contexts.get(o.context),rs=[...o.received].map(k=>o.records.get(k)),latest=rs.at(-1),p=parsed(o),fields=p.body?.fields,conflicts=typeof fields?.code==='string'?c.partners.filter(x=>x.code===fields.code&&x.id!==o.target?.id).map(x=>({code:x.code,name:x.name})):[];return freeze(copy({state:o.pending?'pending_original':o.reuse?'source_reused':'readable',caseId:o.caseId,changeKind:o.changeKind,input:o.input,authority:{reader:o.reader,author:o.author},source:readPartnerDraftContext(o.context),bodyIssue:p.error||(p.body?bodyIssue(p.body,o):'完整正文未核'),frameCurrent:frame(s,o),read:!!o.read&&eq(o.read.observation,observation(c))&&o.read.authority===o.authority,confirmed:o.confirmed,saveIssue:issue(o)||(!ready(o)?'须按当前完整输入、来源与权限阅读确认。':''),inflight:o.inflight,head:o.pending?null:o.head,latestReceived:latest?.head||null,pending:o.pending,records:rs.map(r=>({key:r.key,version:r.head.version,receiptId:r.nativeResponse.receipt.receiptId,command:r.input.identity.command})),codeConflicts:conflicts,formalPublishAllowed:false}));}
