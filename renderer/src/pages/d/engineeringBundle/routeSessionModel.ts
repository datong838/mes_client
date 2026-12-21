// @ts-nocheck — 视觉稿移植
import {stageNativeDraftRows} from './nativeDraftRowWriter';
import {readProfileRouteDesignSources,readProfilePublication,captureProfilePublicationFence} from '../parameterProfiles/profileModel';
import {readRouteProfileMembers} from './readRouteProfileMembers';
import {captureEngineeringSessionReadMask} from './localEngineeringPassiveStateFence';
import {captureEngineeringPassiveState} from './localEngineeringPassiveStateFence';
import {captureSpecEngineeringSourceFence} from '../productSpecification/specDraftSessionModel';
import {readSpecEngineeringSource} from '../productSpecification/specDraftSessionModel';
import {initialDrafts,routePayload,contentHash,stable,operations} from './draftModel';

// Independent, app-lifetime synthetic author. UUIDs identify explicit local source
// records, never approval, Scope, a production writer or another module's facts.
const clone=x=>structuredClone(x);
const uid=()=>crypto.randomUUID();
export const routeIdentities=freeze({
 create:{unit:'UNIT515-4aa8cc194af07a6ac2b45917',av:'AV458-3e016a2fc4176a72cddc',command:'engineering.route.createDraft'},
 revise:{unit:'UNIT515-0018ee87f77aae540287cecd',av:'AV458-8867ea25977c3c5a381c',command:'engineering.route.reviseDraft'},
});
function freeze(v){if(v&&typeof v==='object'){Object.freeze(v);Object.values(v).forEach(freeze);}return v;}
const owners=new Map();
function owner(s){return owners.get(s.owner);}
function denied(s,message){return {...s,error:message,notice:''};}
function observeAuthority(s){const o=owner(s);if(!o)return null;let changed=false;if((s.authorityRevision??0)===o.authority.revision)for(const key of ['reader','author'])if(s[key]===false&&o.authority[key]){o.authority[key]=false;changed=true;}if(changed)o.authority.revision++;return o.authority;}
export function routeAuthority(s){const a=observeAuthority(s),o=owner(s);return a?{...clone(a),reader:a.reader&&linkedSpecReadable(o)}:{reader:false,author:false,revision:null};}
export function setRouteAuthority(s,patch){const o=owner(s);if(!o)return denied(s,'原作者会话已结束。');for(const key of ['reader','author'])if(typeof patch[key]==='boolean')o.authority[key]=patch[key];o.authority.revision++;return {...s,reader:o.authority.reader,author:o.authority.author,authorityRevision:o.authority.revision,read:false,ack:false,error:'',notice:'当前合成权限观察已更新，旧界面快照不能恢复权限。'};}
function canRead(s){const a=observeAuthority(s);return !!(s.reader&&a?.reader&&linkedSpecReadable(owner(s)));}
function actionFrame(s){return stable(Object.fromEntries(['owner','bodyText','businessDate','reason','mode','delivery','draft','unknown','reader','author','source','read','ack','authorityRevision'].map(k=>[k,s[k]??null])));}
function assertOwner(s){const o=owner(s);if(!o)throw new Error('本地作者会话已结束，不能恢复或重放旧结果。');return o;}
export function initialRouteSession(seed){
 const aliases=new Map(),sources=[];
 const resolve=alias=>{if(!aliases.has(alias)){const id=uid();aliases.set(alias,id);sources.push({alias,id,origin:'本次本地源；未连接正式MES',state:'synthetic_reference'});}return aliases.get(alias);};
 const convert=v=>Array.isArray(v)?v.map(convert):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,convert(x)])):typeof v==='string'&&v.startsWith('DEMO-')?resolve(v):v;
 const base=seed||routePayload(initialDrafts());
 const body=convert(base),draftBody=convert(seed?{...base,specRevision:undefined,specDraft:{id:'DEMO-SPEC-DRAFT-T2',expectedVersion:'2'}}:routePayload({...initialDrafts(),specKind:'draft'})),id=uid();
 owners.set(id,{head:null,pending:null,originals:new Map(),locators:new Map(),authority:{reader:true,author:true,revision:0},delivered:new Set(),sequence:0,tenantId:uid(),actorId:uid(),requestRevisions:{create:uid(),revise:uid()},sources:freeze(clone(sources)),baseline:freeze(clone(body)),specs:freeze({formal:clone(body.specRevision),draft:clone(draftBody.specDraft)})});
 return {owner:id,bodyText:JSON.stringify(body,null,2),businessDate:'2026-10-27',reason:'按当前规格和完整工序图编制路线草稿',read:false,ack:false,reader:true,author:true,authorityRevision:0,source:'current',mode:'create',delivery:'known',draft:null,history:[],unknown:null,selected:null,error:'',notice:'',busy:false};
}
function linkedSpecReadable(o){if(o?.profileReader){const p=readProfilePublication(o.profileReader);if(p.state!=='fixed_received'||p.contentDigest!==o.profileBinding.contentDigest)return false;}return !o?.specReader||readSpecEngineeringSource(o.specReader,{revisionId:o.specBinding.revision}).state==='fixed_received';}
function linkedSpecCurrent(o){
 if(o?.profileReader){const p=readProfilePublication(o.profileReader);if(p.state!=='fixed_received'||p.contentDigest!==o.profileBinding.contentDigest)return {state:'linked_spec_changed_or_unavailable'};}
 if(!o?.specReader)return {state:'ordinary_independent_source'};
 const source=readSpecEngineeringSource(o.specReader);
 if(source.state!=='current_received'||source.head.revision!==o.specBinding.revision||source.tenantId!==o.tenantId||source.itemId!==o.cohort.itemId||source.customerId!==o.cohort.customerId)return {state:'linked_spec_changed_or_unavailable'};
 return {state:'linked_spec_current',observation:source.observation,head:{id:source.head.id,version:source.head.version,revision:source.head.revision,digest:source.head.digest}};
}
export function initialRouteSessionFromSpec(specReader,profileReader=null){
 const source=readSpecEngineeringSource(specReader);
 if(source.state!=='current_received')return {error:'规格原件尚未当前受权并收到，不能新建同父路线。'};
 if(profileReader){const profile=readProfilePublication(profileReader);if(profile.state!=='fixed_received'||profile.content.profile.tenant_id!==source.tenantId)return {error:'参数清单与实际规格不属于同一租户或原件不可读，不能拼接工程。'};}
 const s=profileReader?initialRouteSessionFromProfile(profileReader):initialRouteSession();if(s.error)return s;const o=owner(s),body=JSON.parse(s.bodyText);
 delete body.specRevision;body.specDraft={id:source.head.id,expectedVersion:source.head.version};
 o.specReader=specReader;o.specBinding=freeze(clone(source.head));
 o.tenantId=source.tenantId;o.actorId=source.actorId;
 o.cohort=freeze({specOwner:source.owner,specId:source.specId,itemId:source.itemId,customerId:source.customerId});
 o.baseline=freeze(clone(body));o.specs=freeze({draft:clone(body.specDraft)});
 o.sources=freeze([...o.sources.filter(x=>!x.alias.startsWith('DEMO-SPEC')), {alias:'实际已保存规格草稿',id:source.head.id,version:source.head.version,revision:source.head.revision,origin:'本应用规格私有reader所核原件；仍为合成草稿',state:'received_local_draft'}]);
 return {...s,bodyText:JSON.stringify(body,null,2),reason:'承接本应用实际已保存规格编制同父路线',notice:'已接实际规格固定稿，旧独立路线案例未重绑。'};
}
export function routeSessionAvailable(s){return !!owner(s);}
export function localRouteSources(s){return canRead(s)&&owner(s)?clone(owner(s).sources):[];}
export function routeSpecChoices(s){return canRead(s)&&owner(s)?clone(owner(s).specs):null;}
export function parseRouteBody(s){try{return {body:JSON.parse(s.bodyText),error:''};}catch{return {body:null,error:'完整路线正文不是有效JSON，输入已保留。'};}}
const allowedKeys=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.includes(k));
const positiveVersion=v=>typeof v==='string'&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=9223372036854775807n;
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const ref=v=>allowedKeys(v,['id','expectedVersion'])&&uuid(v.id)&&positiveVersion(v.expectedVersion);
const length=v=>typeof v==='string'?[...v].length:-1;
const exactDecimal=(v,signed=false,maxDigits=14)=>typeof v==='string'&&new RegExp('^'+(signed?'-?':'')+'(?:0|[1-9][0-9]{0,'+(maxDigits-1)+'})(?:\\.[0-9]{1,6})?$').test(v);
// Semantic guard is deliberately distinct from the unchanged source Schema.
export function routeBodyIssue(body,s){
 if(!allowedKeys(body,['schemaVersion','routeCode','specRevision','specDraft','draftPolicyRevisionId','steps']))return '正文只能含路线内容字段，版本及摘要由当前稿关联，不接受额外字段。';
 if(body.schemaVersion!=='engineering.route.profile.1'||length(body.routeCode)<1||length(body.routeCode)>64||!body.routeCode.trim())return '路线规范或编码不符，编码需要1至64个字符。';
 if(('specRevision'in body)===('specDraft'in body)||!ref(body.specRevision||body.specDraft))return '正式规格与规格草稿必须恰选一项，并带准确ID与字符串版本。';
 if(!uuid(body.draftPolicyRevisionId)||!Array.isArray(body.steps)||!body.steps.length||body.steps.length>500)return '缺草稿政策或完整1至500道工序。';
 const keys=body.steps.map(x=>x?.clientLineKey);if(keys.some(k=>length(k)<1||length(k)>128||!k.trim())||new Set(keys).size!==keys.length)return '工序稳定键须唯一，长度1至128个字符。';
 for(const x of body.steps){
  if(!allowedKeys(x,['clientLineKey','operationType','predecessorKeys','standardMinutes','yieldRatio','allowSubcontract','parameters','parameterProfileRevisionId'])||!ref(x.operationType)||!uuid(x.parameterProfileRevisionId))return '工序字段、工序类型版本或参数清单修订不完整。';
  if(!Array.isArray(x.predecessorKeys)||x.predecessorKeys.length>500||new Set(x.predecessorKeys).size!==x.predecessorKeys.length||x.predecessorKeys.some(k=>!keys.includes(k)||k===x.clientLineKey))return '前道须属于本路线，不能自指、重复或引用已删除工序。';
  if(!exactDecimal(x.standardMinutes)||!exactDecimal(x.yieldRatio,false,6)||Number(x.yieldRatio)>1||typeof x.allowSubcontract!=='boolean')return '工时须非负，良率在0至1之间，最多六位小数；委外须为布尔值。';
  if(!Array.isArray(x.parameters)||x.parameters.length>500)return '需要完整参数数组，不能以懒加载可见项代全部工序参数。';
  const definitions=new Set();
  for(const p of x.parameters){
   if(!allowedKeys(p,['definitionId','definitionRevisionId','valueKind','numberValue','uomId','textValue','booleanValue'])||!uuid(p.definitionId)||!uuid(p.definitionRevisionId)||definitions.has(p.definitionId))return '参数定义/修订须有效且每道工序不得重复。';definitions.add(p.definitionId);
   const keys=Object.keys(p).filter(k=>['numberValue','uomId','textValue','booleanValue'].includes(k)).sort().join(',');
   if(p.valueKind==='numeric'){if(keys!=='numberValue,uomId'||!exactDecimal(p.numberValue,true)||!uuid(p.uomId))return '数值参数须带单位，保留符号与六位精度，禁止混入文本或布尔值。';}
   else if(p.valueKind==='text'){if(keys!=='textValue'||length(p.textValue)<1||length(p.textValue)>2000)return '文本参数需要1至2000个字符，不能混入数值/单位/布尔字段。';}
   else if(p.valueKind==='boolean'){if(keys!=='booleanValue'||typeof p.booleanValue!=='boolean')return '布尔参数必须明确true或false，不能用文字或NULL替代。';}
   else return '参数类型不在numeric/text/boolean范围。';
  }
 }
 const pending=new Map(body.steps.map(x=>[x.clientLineKey,new Set(x.predecessorKeys)]));while(pending.size){const ready=[...pending].filter(([,p])=>!p.size).map(([k])=>k);if(!ready.length)return '工序图形成循环，请检查前后关系。';ready.forEach(k=>pending.delete(k));for(const p of pending.values())ready.forEach(k=>p.delete(k));}
 if(s){const src=localRouteSources({...s,reader:true}),known=new Set(src.map(x=>x.id));const refs=[];const collect=(v,k='')=>{if(Array.isArray(v))v.forEach(x=>collect(x));else if(v&&typeof v==='object')Object.entries(v).forEach(([key,x])=>collect(x,key));else if(typeof v==='string'&&(k==='id'||/Id$/.test(k)))refs.push(v);};collect(body);if(refs.some(id=>!known.has(id)))return '存在业务资料源目录以外的引用，先补准确原件，不能靠新UUID通过。';
  const baseline=owner(s).baseline;if(body.draftPolicyRevisionId!==baseline.draftPolicyRevisionId)return '草稿政策引用的来源角色不符，不能用规格或其他UUID代政策。';const baseSpec=owner(s).specs['specDraft'in body?'draft':'formal'],chosenSpec=body.specRevision||body.specDraft;
  if(stable(chosenSpec)!==stable(baseSpec))return '本会话尚无所选规格的完整原件或版本，不能只改版本或引用种类。';
  for(const x of body.steps){const sourceStep=baseline.steps.find(t=>t.operationType.id===x.operationType.id);if(!sourceStep||stable(x.operationType)!==stable(sourceStep.operationType)||x.parameterProfileRevisionId!==sourceStep.parameterProfileRevisionId)return '工序类型、真实版本与参数清单修订不匹配。';
   if(x.allowSubcontract&&!sourceStep.allowSubcontract)return '当前业务来源没有本工序可委外资格，不能靠勾选代资格。';
   if(!owner(s).profileReader&&x.parameters.length!==sourceStep.parameters.length)return '本源参数清单的必要集合不完整，先补齐每项定义。';
   if(owner(s).profileReader){const m=readRouteProfileMembers(owner(s).profileReader,{tenantId:owner(s).tenantId,step:x});if(m.state!=='fixed_received')return '本路线参数与实际发布清单成员不符，先核必填、固定定义修订和当前读取资格。';for(const value of x.parameters){const def=owner(s).profileDefinitions.find(d=>d.definitionId===value.definitionId);if(def?.allowedTextValues.length&&!def.allowedTextValues.includes(value.textValue))return '参数取值不在本清单定义的允许选项内。';}}
   for(const p of x.parameters){const def=sourceStep.parameters.find(t=>t.definitionId===p.definitionId);if(!def||p.definitionRevisionId!==def.definitionRevisionId||p.valueKind!==def.valueKind||p.uomId!==def.uomId)return '参数定义原版、类型或单位不符合当前工序清单。';}
  }
 }
 return '';
}
export function routeSessionIssue(s){
 const o=owner(s);if(!o)return '本地会话已结束，旧结果不能迁作新会话事实。';
 if(linkedSpecCurrent(o).state==='linked_spec_changed_or_unavailable')return '同父规格当前原件或范围已变化，原路线保留，请先核来源。';
 const authority=observeAuthority(s);if(!s.reader||!s.author||!authority.reader||!authority.author)return '当前读取或编制权限不足，保留输入与原尝试，恢复授权后重新核对。';
 if(o.pending||s.unknown)return '原保存结果未知，只能按原身份和原请求号查原结果。';
 if(s.source!=='current')return '来源已过期，请取得当前原件并重新核对，不能自动切换版本。';
 if(!s.read||!s.ack)return '请先查看全部原件，并确认本次完整内容。';
 const day=new Date(s.businessDate+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(s.businessDate)||!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==s.businessDate)return '业务日期无效。';
 if(length(s.reason)<1||length(s.reason)>2000||!s.reason.trim())return '本次原因需要1至2000个字符。';
 const p=parseRouteBody(s);if(p.error)return p.error;const issue=routeBodyIssue(p.body,s);if(issue)return issue;
 if(!['create','revise'].includes(s.mode))return '未知路线动作。';
 if(s.mode==='create'&&o.head)return '同一事项已有草稿，请保存完整修订。';
 if(s.mode==='revise'&&(!s.draft||!o.head||s.draft.id!==o.head.id||s.draft.version!==o.head.version||s.draft.digest!==o.head.digest))return '当前头已变化或无原稿，先读取当前头，不能覆盖旧版。';
 if(s.mode==='revise'&&(!positiveVersion(s.draft.version)||BigInt(s.draft.version)>=9223372036854775807n))return '草稿版本已到上限，不能回绕。';
 return '';
}
function buildRequest(frame,key,body,digest){
 const o=assertOwner(frame),identity=routeIdentities[frame.mode];
 const payload={...clone(body),...(frame.mode==='revise'?{draft:{id:frame.draft.id,expectedVersion:frame.draft.version},contentDigest:digest}:{})};
 const business={businessDate:frame.businessDate,reason:frame.reason,payload};
 const pureBusiness={schemaVersion:'chain436-business.1',tenantId:o.tenantId,actorId:o.actorId,entryCode:identity.command,wireVersion:'u22-sales-engineering-plan.design.1',business,captureDependentProofsAllowed:false};
 return {identity:clone(identity),pureBusiness,logicalBusiness509:{schemaVersion:'mes.logical-business.design.509.1',actionVariantKey:identity.av,commandCode:identity.command,business:pureBusiness},logical:{schemaVersion:'mes.logical-replay.design.428.1',actionVariantKey:identity.av,commandCode:identity.command,business:pureBusiness,idempotencyKey:key},nativeRequest:{schemaVersion:'u22-chain436-native.design.1.native464',idempotencyKey:key,...business}};
}
export async function routeRequest(s,key){const frame=freeze(clone(s)),body=parseRouteBody(frame).body,digest=await contentHash(body);return buildRequest(frame,key,body,digest);}
export async function submitRoute(s){
 const issue=routeSessionIssue(s);if(issue)return denied(s,issue);
 const o=assertOwner(s);if(o.inflight)return denied(s,'已有保存正在办理，请等原结果。');
 const frame=freeze(clone(s)),frameBefore=actionFrame(frame),priorHead=clone(o.head),authorityRevision=o.authority.revision,specBefore=stable(linkedSpecCurrent(o));
 const body=freeze(clone(parseRouteBody(frame).body)),key='ENG02-'+frame.owner+'-'+(o.sequence+1);o.inflight=true;
 try{
  const digest=await contentHash(body),input=freeze(buildRequest(frame,key,body,digest));
  const requestDigest=await contentHash({logical:input.logicalBusiness509,idempotencyKey:key});
  const again=routeSessionIssue(s);if(again)return denied(s,again);
  if(actionFrame(s)!==frameBefore||stable(o.head)!==stable(priorHead)||o.authority.revision!==authorityRevision||stable(linkedSpecCurrent(o))!==specBefore)return denied(s,'本次完整输入、当前头或权限观察在保存期间变化，未保存；请重新核对。');
  const version=frame.mode==='revise'?String(BigInt(priorHead.version)+1n):'1',id=priorHead?.id||uid(),revision=uid(),receiptId=uid();
  const result={draftId:id,draftVersion:version,state:'draft',draftRevisionId:revision,contentDigest:digest,maximumClientLineKeyLength:128,contentContractCode:'engineering.route.profile.1'};
  const response={schemaVersion:'u22-chain436-native.design.1.native464',status:'completed',receipt:{receiptId,commandCode:input.identity.command,idempotencyKey:key,resultKind:'draft',completedAt:new Date().toISOString(),replayed:false,affectedObjects:[{objectType:'domain_draft',objectId:id,version}]},result};
  const head={id,version,revision,digest,body:clone(body)},locator=freeze({key,identity:clone(input.identity),requestDigest});
  const stagedRows=stageNativeDraftRows({role:'route',input,head,priorHead,priorRows:o.rowRecord||null,completedAt:response.receipt.completedAt});if(!stagedRows.ok)return denied(s,'本次路线原行准备未完成，原稿未变：'+stagedRows.state);
  const record=freeze({physicalRows:stagedRows.rows,input:clone(input),nativeResponse:clone(response),priorHead,head:clone(head),sequence:++o.sequence});
  o.rowRecord=stagedRows.rows;o.originals.set(key,record);o.locators.set(key,locator);o.head=freeze(clone(head));
  if(frame.delivery==='unknown'){o.pending=key;return {...clone(frame),unknown:clone(locator),read:false,ack:false,error:'',notice:'保存已办理一次，投递结果未知。保留原请求号并查原结果，不能重复新建。'};}
  o.delivered.add(key);
  return {...clone(frame),draft:clone(head),mode:'revise',history:[...frame.history,clone(record)],selected:key,read:false,ack:false,error:'',notice:'路线草稿第'+version+'版已保存。后续整包校验、独立审查与发布尚未办理。'};
 }finally{o.inflight=false;}
}
export function pendingRouteAttempt(s){const o=owner(s);return o&&canRead(s)&&o.pending?clone(o.locators.get(o.pending)):null;}
export function readRouteOriginal(s){
 const o=owner(s);if(!o)return denied(s,'本地作者会话已结束，不能读取旧会话或重做原保存。');
 if(!canRead(s))return denied(s,'当前无读取权限，原请求号与原记录保留。');
 const key=s.unknown?.key,expected=o.locators.get(key);
 if(o.pending&&(key!==o.pending||stable(s.unknown)!==stable(o.locators.get(o.pending))))return {...denied(s,'未知定位与当前私有原尝试不符，保留当前待核原请求号。'),unknown:clone(o.locators.get(o.pending))};
 if(!key||!expected||stable(s.unknown)!==stable(expected)||(!o.pending&&!o.delivered.has(key)))return denied(s,'没有与本会话完整原输入匹配的待核原请求号。');
 const original=o.originals.get(key);if(!original)return denied(s,'原结果缺失，继续待核，不授权重做。');
 const sameHead=stable(o.head)===stable(original.head);
 if(o.pending===key)o.pending=null;o.delivered.add(key);
 return {...s,unknown:null,...(sameHead?{draft:clone(original.head),mode:'revise',bodyText:JSON.stringify(original.head.body,null,2)}:{}),history:[...o.delivered].map(k=>clone(o.originals.get(k))),selected:key,read:false,ack:false,error:'',notice:sameHead?'已读取原回执，未再次执行，原稿/版本/原结果完全保留。':'只登记原历史；当前头另有变化，未覆盖或重做。'};
}
export function receivedRouteHistory(s){const o=owner(s);if(!canRead(s)||!o)return [];return [...o.delivered].map(key=>clone(o.originals.get(key))).filter(Boolean);}
export function selectRouteHistory(s,key){const o=owner(s);if(!canRead(s)||!o)return denied(s,'当前无读取权限或原作者会话已结束。');if(!o.delivered.has(key))return denied(s,'没有本会话已读取的原记录，不能伪造历史。');return {...s,selected:key,error:'',notice:'查看固定历史，不切换当前稿，不创建新版本。'};}
export function currentRouteRecord(s){const o=owner(s);if(!canRead(s)||!o||!o.delivered.has(s.selected))return null;return clone(o.originals.get(s.selected)||null);}

// Read-only bridge inside Q2. It returns only this live writer's saved route,
// never a guessed future route, archived UI record or another owner's fixture.
export function routeForBom(s){
 const o=owner(s);if(!o)return {error:'路线原作者会话已结束，不能借旧界面缓存编用料。'};
 if(!canRead(s))return {error:'当前没有路线读取权限。'};
 if(s.source!=='current'||linkedSpecCurrent(o).state==='linked_spec_changed_or_unavailable')return {error:'路线引用来源已变化，请先补当前原件。'};
 if(o.pending||s.unknown)return {error:'路线原保存结果仍未知，请先查原请求号。'};
 if(!o.head||!s.draft)return {error:'请先实际保存路线草稿，再接用料。'};
 const p=parseRouteBody(s);if(p.error||stable(p.body)!==stable(o.head.body)||s.draft.id!==o.head.id||s.draft.version!==o.head.version)return {error:'路线有未保存修改或当前头已变化，请先保存并重核。'};
 return {error:'',owner:s.owner,tenantId:o.tenantId,actorId:o.actorId,head:clone(o.head),...(o.specReader?{cohort:clone(o.cohort),specSourceObservation:clone(linkedSpecCurrent(o))}:{})};
}


// Pure material observation. A pending save never reveals its unreceived head.
export function readRouteMaterial(s,{revisionId=null}={}){
 const o=owner(s);if(!o)return freeze({state:'owner_ended',current:null,fixed:null,records:[]});
 if(!canRead(s))return freeze({state:'denied',current:null,fixed:null,records:[]});
 const records=[...o.delivered].map(k=>clone(o.originals.get(k))),fixed=revisionId?records.find(r=>r.head.revision===revisionId)||null:null;
 const current=!o.pending&&o.head&&records.find(r=>r.head.revision===o.head.revision)||null;
 return freeze(clone({state:o.pending?'pending_original':current?'current_received':'unsaved',owner:s.owner,tenantId:o.tenantId,cohort:o.cohort||null,sourceObservation:linkedSpecCurrent(o),authority:routeAuthority(s),pending:o.pending?o.locators.get(o.pending):null,current,fixed,records,latestReceived:records.at(-1)||null,...(o.profileReader?{profilePublication:readRouteProfilePublicationSource(s,o.profileBinding.profileRevisionId)}:{})}));
}

export function captureLocalRouteMaterialFence(session,expectedDraftId=null){const mask=captureEngineeringSessionReadMask(session);if(!mask)return null;const id=session.owner,o=owners.get(id);if(!o||!o.authority.reader||expectedDraftId&&!([...o.originals.values()].some(r=>r.head.id===expectedDraftId)))return null;const local=captureEngineeringPassiveState(o),spec=o.specReader?captureSpecEngineeringSourceFence(o.specReader):()=>true,profile=o.profileReader?captureProfilePublicationFence(o.profileReader):()=>true;if(!spec||!profile)return null;return ()=>mask()&&owners.get(id)===o&&local()&&spec()&&profile();}

// Only the route's original branded profile reader can supply these rows. A
// caller cannot attach a copied publication or rebind an existing route owner.
export function readRouteProfilePublicationSource(session,profileRevisionId){
 const o=owner(session);if(!o?.profileReader||!canRead(session)||o.pending||!o.head||!o.delivered.size)return null;
 const gate=captureProfilePublicationFence(o.profileReader),source=readProfileRouteDesignSources(o.profileReader);
 if(!gate||source.state!=='fixed_received'||source.publication.content.profile.id!==profileRevisionId||source.publication.content.profile.tenant_id!==o.tenantId)return null;
 const steps=o.head.body.steps.filter(s=>s.parameterProfileRevisionId===profileRevisionId);if(!steps.length)return null;
 const stepMappings=steps.map(step=>({clientLineKey:step.clientLineKey,...readRouteProfileMembers(o.profileReader,{tenantId:o.tenantId,step})}));
 if(stepMappings.some(x=>x.state!=='fixed_received')||!gate()||!canRead(session))return null;
 return freeze(clone({kind:'actual_received_route_profile_projection',publication:source.publication,definitionInputs:source.definitions,stepMappings,sourceQualifiedFor:'actual fixed local profile members only; not enterprise IAM or SQL'}));
}

// Read-only presentation catalog from this owner's fixed originals. It neither
// changes source admission nor lets UI-generated identities become references.
export function routeEditingSources(s){
 const o=owner(s);if(o?.profileCatalogue)return canRead(s)?clone(o.profileCatalogue):[];if(!o||!canRead(s))return [];
 const aliases=new Map(o.sources.map(x=>[x.id,x.alias]));
 const localNames={'DEMO-OP-EXTRUSION':'挤压','DEMO-OP-AGING':'时效'};
 const opName=id=>{const alias=aliases.get(id);if(localNames[alias])return localNames[alias];if(operations[alias]?.name)return operations[alias].name;if(operations[id]?.name)return operations[id].name;const real=Object.values(operations).find(o=>o.id===id);return real?.name||'工序名称待核';};
 const names={'DEMO-PARAM-TEMPERATURE':'温度（摄氏度）','DEMO-PARAM-INSTRUCTION':'作业说明','DEMO-PARAM-INSPECTION':'是否要求检查'};
 const seen=new Set();return o.baseline.steps.filter(x=>{if(seen.has(x.operationType.id))return false;seen.add(x.operationType.id);return true;}).map(x=>({name:opName(x.operationType.id),template:clone(x),parameters:x.parameters.map(p=>({definitionId:p.definitionId,definitionRevisionId:p.definitionRevisionId,label:names[aliases.get(p.definitionId)]||'参数业务名称待核'}))}));
}


// New independent route source, explicitly bound to an actually received profile.
// Existing routes/spec cohorts are never relabelled. Blank parameter values must
// be entered and validated; source identities come from the private producer.
export function initialRouteSessionFromProfile(profileReader){
 const source=readProfileRouteDesignSources(profileReader);
 if(source.state!=='fixed_received')return {error:'请先实际发布并接收本清单原结果，再建立路线。'};
 if(!source.definitions.length)return {error:'当前清单没有工序参数成员；本路线编制需另核空清单适用条件。'};
 const s=initialRouteSession(),o=owner(s),body=JSON.parse(s.bodyText),publication=source.publication;
 const template={clientLineKey:'S1',operationType:{id:source.operation.id,expectedVersion:source.operation.version},parameterProfileRevisionId:publication.content.profile.id,predecessorKeys:[],standardMinutes:'0',yieldRatio:'1',allowSubcontract:false,parameters:source.definitions.map(d=>({definitionId:d.definitionId,definitionRevisionId:d.definitionRevisionId,valueKind:d.valueKind,...(d.valueKind==='numeric'?{numberValue:'',uomId:d.unit.id}:{textValue:''})}))};
 body.routeCode=publication.content.profile.profile_code+'-路线';body.steps=[template];
 o.tenantId=publication.content.profile.tenant_id;o.profileReader=profileReader;o.profileBinding=freeze({profileRevisionId:publication.content.profile.id,contentDigest:publication.contentDigest});o.profileDefinitions=freeze(clone(source.definitions));
 o.baseline=freeze(clone(body));o.profileCatalogue=freeze([{name:source.operation.name,template:clone(template),parameters:source.definitions.map(d=>({definitionId:d.definitionId,definitionRevisionId:d.definitionRevisionId,label:d.label+(d.unit?'（'+d.unit.label+'）':'')}))}]);
 const references=[{alias:'本稿实际发布参数清单',id:publication.content.profile.id},{alias:'本清单原工序类型',id:source.operation.id},...source.definitions.flatMap(d=>[{alias:d.label+'定义',id:d.definitionId},{alias:d.label+'固定修订',id:d.definitionRevisionId},...(d.unit?[{alias:d.unit.label+'独立本地单位观察',id:d.unit.id,...(d.unit.dimension?{kind:'uom',name:d.unit.label,code:d.unit.code,dimension:d.unit.dimension,precision:d.unit.precision}:{})}]:[])])];
 o.sources=freeze([...o.sources,...references.map(x=>({...x,origin:'本清单私有发布reader及明确本地定义/单位观察；不是正式MES来源资格',state:'received_local_profile_source'}))]);
 return {...s,profileRevisionId:publication.content.profile.id,bodyText:JSON.stringify(body,null,2),reason:'依据本稿已发布参数清单编制新的独立路线',notice:'已采用本稿实际清单及完整成员；请填写各项作业参数。旧路线和其它规格来源未改变。'};
}
