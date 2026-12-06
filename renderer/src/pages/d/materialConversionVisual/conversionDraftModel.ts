// @ts-nocheck — 视觉稿移植（八十六节）
import {sha256} from '../../../components/visualShared/localDigest';
import {isCalendarDate} from '../../../components/visualShared/calendarTime';
import {decimal} from './conversionLedgerModel';
import {conversionDraftSource} from './conversionDraftFixtures';
const copy=x=>structuredClone(x);
const stable=x=>Array.isArray(x)?'['+x.map(stable).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}':JSON.stringify(x);
export const conversionAuthorDigest=x=>sha256(stable(x));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const maxVersion=9223372036854775807n;
export const CONVERSION_BODY_FIELDS=['schemaVersion','legalEntityId','siteId','supplierId','orderNo','balanceUomId','plannedInputQuantity','dueOn','terms'];
export const conversionAuthorIdentities={create:{unit:'UNIT515-f9cbc83fd6c3b1bcf3778704',av:'AV458-0767402698c0ae1f8abe',code:'subcontract.order.createDraft'},revise:{unit:'UNIT515-68d49fd87d4c9290c6806835',av:'AV458-c097ad9f656035d0c24b',code:'subcontract.order.reviseDraft'}};
export const conversionAuthorConditions={ready:'当前原观察可读',lost:'保存回显丢失',missing:'必要来源欠缺',denied:'当前读取撤回',changed:'当前来源已变，待复核',offline:'离线 · 保留输入'};
export const conversionAuthorRoles={coordinator:'委外协调 · 编制中',reviewer:'条款复核 · 只读已保存正文',warehouse:'仓储接力 · 不读取条款正文'};
const owners=new Map(),calls=new WeakMap();
const descriptor=r=>({key:r.key,version:r.version,localRevisionId:r.localRevisionId,bodyDigest:r.bodyDigest});
function cursor(s,o){try{return Boolean(o&&s.caseKey===o.caseKey&&stable(s.history)===stable(o.history.map(descriptor))&&stable(s.pending)===(o.pending?stable(descriptor(o.pending)):stable(null)));}catch{return false;}}
const rejected=(s,notice)=>({...s,notice});
export function createConversionAuthor(caseKey='kg') {
  const source=conversionDraftSource(caseKey),ownerId='Q4-CONVERSION-OWNER-'+crypto.randomUUID();
  owners.set(ownerId,{caseKey,source,condition:'ready',generation:0,sequence:0n,history:[],pending:null,archive:new Map(),draftId:crypto.randomUUID()});
  return {ownerId,caseKey,role:'coordinator',body:copy(source.initialBody),history:[],pending:null,notice:'准备完整九字段独立转换正文；尚无修订稿。'};
}
export function conversionAuthorAccess(s){const o=owners.get(s.ownerId);return{hasOwner:Boolean(o),matches:cursor(s,o),condition:o?.condition||'missing'};}
export function setConversionAuthorCondition(s,condition){const o=owners.get(s.ownerId);if(!o||!cursor(s,o))return rejected(s,'当前私有原会话不可核，保原请求号/原记录，不从旧state重建。');if(!Object.hasOwn(conversionAuthorConditions,condition))return rejected(s,'未登记的读取条件。');if(o.condition!==condition){o.condition=condition;o.generation++;}return rejected(s,conversionAuthorConditions[condition]);}
export function conversionAuthorSource(s){const o=owners.get(s.ownerId);if(!o||!cursor(s,o)||!['coordinator','reviewer'].includes(s.role)||!['ready','lost'].includes(o.condition))return null;const original=o.pending||o.history.at(-1);return s.role==='reviewer'?(original?copy(original.material.sourceObservation):null):copy(o.source);}
export function conversionBodyErrors(body,source) {
  const errors=[];
  if(!exact(body,CONVERSION_BODY_FIELDS))return['正文必须保留准确九字段，不能夹工序、价格、经营日或原因。'];
  if(body.schemaVersion!=='u22-operations437-native.design.1')errors.push('正文Schema版本须保准确原值。');
  for(const key of ['legalEntityId','siteId','supplierId','balanceUomId'])if(!uuid(body[key]))errors.push(`${key}须为完整UUID定位。`);
  if(typeof body.orderNo!=='string'||!body.orderNo.trim()||[...body.orderNo].length>64)errors.push('转换单号须非空，最多64码点。');
  const quantity=decimal(body.plannedInputQuantity);if(quantity===null||quantity<=0n)errors.push('计划投入须正量、最多14位整数/六位小数，不舍入或按另一单位换数。');
  if(!isCalendarDate(body.dueOn))errors.push('交期须为真实日历日期。');
  const ref=body.terms;
  if(!exact(ref,['schemaRevisionId','documentRevisionId','sha256'])||!uuid(ref.schemaRevisionId)||!uuid(ref.documentRevisionId)||!/^[0-9a-f]{64}$/.test(ref.sha256))errors.push('terms须为准确Schema版/文档版/sha256三元引用，普通PDF及commandResult引用不能替代。');
  if(!source){errors.push('指定来源观察不可取得。');return errors;}
  for(const key of ['legalEntityId','siteId','supplierId','balanceUomId'])if(body[key]!==source.scope[key])errors.push(`${key}与本指定源关联不符，不能借另一法人/供方/单位。`);
  if(source.balanceUnit.dimension!=='mass')errors.push('本转换平衡单位缺固定质量量纲。');
  const terms=source.terms.find(t=>stable(t.reference)===stable(ref));
  if(!terms)errors.push('条款原三元引用未在本例来源中取得，不能凭UUID推定内容。');
  else {
    if(terms.role!=='local_structured_conversion_terms')errors.push('原件仅为普通文件角色，不能代结构化转换条款。');
    if(sha256(terms.bytes)!==ref.sha256)errors.push('条款实际本地字节与原摘要不符。');
    if(Object.keys(source.scope).some(k=>terms.scope[k]!==body[k]))errors.push('条款与本法人/场地/供方/平衡单位关联不符。');
  }
  return [...new Set(errors)];
}
function businessFor(s,o){const previous=o.history.at(-1),body=copy(s.body);return previous?{body,draft:{id:o.draftId,expectedVersion:previous.version},expectedRevisionId:previous.localRevisionId}:{body};}
export function conversionAuthorBusiness(s){const o=owners.get(s.ownerId);if(!o||!cursor(s,o)||!['coordinator','reviewer'].includes(s.role)||!['ready','lost'].includes(o.condition))return null;const original=o.pending||o.history.at(-1);return s.role==='reviewer'?(original?copy(original.material.business):null):businessFor(s,o);}
function cached(s,key,o){const entry=calls.get(s)?.get(key);return entry&&entry.generation===o.generation?copy(entry.result):null;}
function remember(s,key,o,result){let map=calls.get(s);if(!map){map=new Map();calls.set(s,map);}map.set(key,{generation:o.generation,result:copy(result)});return result;}
export function saveConversionAuthor(s,options={}) {
  const o=owners.get(s.ownerId);if(!o)return rejected(s,'私有原会话不可读，保旧记录与未知，不从公开state重建。');
  const call=stable({kind:'save',input:s,options}),priorCall=cached(s,call,o);if(priorCall)return priorCall;
  if(!cursor(s,o))return rejected(s,'当前头/历史/未决定位已变，保输入，不覆盖新版或重号。');
  if(s.role!=='coordinator')return rejected(s,'当前岗位不编制转换正文，也不代他岗保存。');
  if(o.pending)return rejected(s,'当前保存回显未知，只查当前原请求号，不新增修订。');
  if(!['ready','lost'].includes(o.condition))return rejected(s,'当前读取/保存条件不足，保留原输入。');
  const errors=conversionBodyErrors(s.body,o.source);if(errors.length)return rejected(s,errors.join('\n'));
  const previous=o.history.at(-1),bodyDigest=conversionAuthorDigest(s.body);
  if(previous&&bodyDigest===previous.bodyDigest)return rejected(s,'完整正文及固定条款未变，保原修订，不换键重复保存。');
  if(o.sequence>=maxVersion)return rejected(s,'修订稿序号到BIGINT上界，保原记录，不回绕或转换浮点数。');
  const key='Q4-CONVERSION-LOCAL-'+(options.nonce||crypto.randomUUID());if(o.archive.has(key))return rejected(s,'此原请求号已有原包，不覆盖或重签。');
  const business=businessFor(s,o),material={identity:copy(previous?conversionAuthorIdentities.revise:conversionAuthorIdentities.create),business,sourceObservation:copy(o.source)};
  const record={kind:'local-conversion-author-record-not-477-R',ownerId:s.ownerId,key,version:String(o.sequence+1n),localDraftId:o.draftId,localRevisionId:crypto.randomUUID(),bodyDigest,fullInputDigest:conversionAuthorDigest(material),material,
    savedAt:new Date().toISOString(),effects:{formalConversionOrder:false,inventory:false,qualityRelease:false,payment:false},representation:'sorted-key local UTF8 JSON; not issued T or native digest'};
  o.sequence++;o.archive.set(key,copy(record));o.generation++;
  let result;
  if(options.lost||o.condition==='lost'){o.pending=copy(record);result={...s,pending:descriptor(record),notice:'保存回显未知，冻结当前完整原包与原请求号；不是正式477命令状态。'};}
  else {o.history.push(copy(record));result={...s,history:o.history.map(descriptor),notice:`本地完整九字段v${record.version}已保存，尚无正式转换单或实物流转。`};}
  return remember(s,call,o,result);
}
export function readConversionAuthorOriginal(s){
  const o=owners.get(s.ownerId);if(!o)return rejected(s,'私有会话原包不可读，保未知；不能用公开旧记录重建。');
  if(o.condition!=='ready')return rejected(s,'当前读取条件不足，保原请求号与原输入，不换键重做。');
  if(!['coordinator','reviewer'].includes(s.role))return rejected(s,'当前岗位不读取转换条款原包。');
  const call=stable({kind:'read',input:s}),priorCall=cached(s,call,o);if(priorCall)return priorCall;
  if(!cursor(s,o))return rejected(s,'当前头/历史/未决定位不符，只保原尝试。');
  if(!o.pending)return rejected(s,'没有当前待核修订稿。');
  const original=o.archive.get(o.pending.key);
  if(!original||stable(original)!==stable(o.pending)||conversionAuthorDigest(original.material)!==original.fullInputDigest||stable(s.body)!==stable(original.material.business.body))return rejected(s,'原请求号/原包/冻结正文不符，保unknown，不清当前未决。');
  o.history.push(copy(original));o.pending=null;o.generation++;
  return remember(s,call,o,{...s,history:o.history.map(descriptor),pending:null,notice:'已只读回当前原请求号 '+original.key+'；没有重做保存或签发。'});
}
export function conversionAuthorView(s,selectedKey=null){
  const o=owners.get(s.ownerId),matches=cursor(s,o),condition=o?.condition||'missing';
  const knownRole=Object.hasOwn(conversionAuthorRoles,s.role),mayRead=knownRole&&s.role!=='warehouse';
  const current=o?.pending||o?.history.at(-1)||null;
  const selected=selectedKey?o?.history.find(r=>r.key===selectedKey)||(o?.pending?.key===selectedKey?o.pending:null):current;
  const historical=Boolean(selected&&current&&selected.key!==current.key);
  const readable=matches&&mayRead&&(s.role==='coordinator'||Boolean(selected))&&(!selectedKey||Boolean(selected))&&['ready','lost'].includes(condition);
  return {hasOwner:Boolean(o),matches,condition,historical,canReadBody:readable,
    editable:Boolean(readable&&s.role==='coordinator'&&!o.pending&&!historical&&!selectedKey),
    canQuery:Boolean(readable&&condition==='ready'&&o.pending&&!historical),
    record:readable&&selected?copy(selected):null,
    currentKey:matches?current?.key||null:null,
    dirty:Boolean(readable&&s.role==='coordinator'&&current&&conversionAuthorDigest(s.body)!==current.bodyDigest),
    display:'仅指定本地岗位裁剪，不是正式IAM或商业资料授权。'};
}
export function conversionAuthorReleaseGaps(s){
  const access=conversionAuthorAccess(s),o=owners.get(s.ownerId),r=access.matches?(o.pending||o.history.at(-1)):null;
  const gaps=[];
  if(!access.hasOwner||!access.matches)gaps.push('当前原会话定位不可核。');
  if(access.condition!=='ready')gaps.push('当前读取/来源仍待核。');
  if(o?.pending)gaps.push('先核当前未知保存原请求号。');
  if(!r)gaps.push('尚无完整修订稿。');else if(r.bodyDigest!==conversionAuthorDigest(s.body))gaps.push('正文/条款有未保存变化。');
  if(o?.source.supplierStatus!=='named_local_active_observation')gaps.push('供方当前转换用途未核清。');
  gaps.push('本地条款Schema/文档尚无真实角色解码登记、当前权限与发行依据。','修订稿不是正式domain_draft_revision T、完整477 R或validationReport。','发布还需准确冻结正文、报告/独立批准和467完整十四字段及最终writer；不自行生成这些引用。');
  return gaps;
}
