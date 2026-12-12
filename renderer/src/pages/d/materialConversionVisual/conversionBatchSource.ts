// @ts-nocheck — 视觉稿移植（八十六节）
import {sha256} from '../../../components/visualShared/localDigest';
import {decimal,display} from './conversionLedgerModel';
import {isOffsetDateTime} from '../../../components/visualShared/calendarTime';

// A new local fixture edition. Private owner/issuer identities, registered role schemas and
// actual stored bytes are implemented here; none grants enterprise registration or admission.
export const BATCH_SOURCE_EDITION='ConversionBatchSource.local.2';
const owners=new WeakMap(),issuers=new WeakMap(),sourceFrames=new WeakMap();
const copy=x=>structuredClone(x);
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const closed=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...keys].sort().join(',');
const text=x=>typeof x==='string'&&x.trim().length>0&&[...x].length<=128;
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const id=()=>crypto.randomUUID();
const roleKeys={measurement:['sourceKey','physicalPortionKey','nativeQuantity','nativeUomId','balanceQuantity','balanceUomId'],batch_evidence:['sourceNamespace','sourceEventKey','supplierBatchReference','occurredAt','measurementDocumentIds'],supplier_material:['sourceNamespace','sourceEventKey','lotId','ownerPartnerId','nativeUomId','balanceUomId','availableNative','availableBalance']};
function schema(role){return{$schema:'https://json-schema.org/draft/2020-12/schema',$id:`urn:mrpmes:local-q4-conversion-batch-source.1:${role}`,type:'object',additionalProperties:false,required:roleKeys[role],properties:Object.fromEntries(roleKeys[role].map(k=>[k,k==='measurementDocumentIds'?{type:'array',items:{type:'string',format:'uuid'},minItems:1,maxItems:500}:{type:'string'}]))};}
function roleBody(role,body){if(!closed(body,roleKeys[role]))return false;if(role==='measurement')return text(body.sourceKey)&&text(body.physicalPortionKey)&&[body.nativeUomId,body.balanceUomId].every(uuid)&&[body.nativeQuantity,body.balanceQuantity].every(q=>decimal(q)!==null&&decimal(q)>0n);if(role==='batch_evidence')return [body.sourceNamespace,body.sourceEventKey,body.supplierBatchReference].every(text)&&isOffsetDateTime(body.occurredAt)&&Array.isArray(body.measurementDocumentIds)&&body.measurementDocumentIds.length>0&&body.measurementDocumentIds.length<=500&&body.measurementDocumentIds.every(uuid);return [body.sourceNamespace,body.sourceEventKey].every(text)&&[body.lotId,body.ownerPartnerId,body.nativeUomId,body.balanceUomId].every(uuid)&&[body.availableNative,body.availableBalance].every(q=>decimal(q)!==null&&decimal(q)>0n);}
function issue(o,role,body){const issuer=issuers.get(o.issuerToken),profile=o.profiles.get(role);if(!issuer||issuer.owner!==o.token||!profile||!roleBody(role,body))throw Error('local_source_issuer_or_fixed_role_invalid');const bytes=canonical(body),documentId=id(),ref={schemaRevisionId:profile.schemaRevisionId,documentRevisionId:documentId,sha256:sha256(bytes)};o.documents.set(documentId,freeze({ref,role,bytes,body:copy(body),issuerToken:o.issuerToken}));return copy(ref);}
function decode(o,ref,role){if(!closed(ref,['schemaRevisionId','documentRevisionId','sha256']))return null;const d=o.documents.get(ref.documentRevisionId),p=o.profiles.get(role);if(!d||!p||d.role!==role||!issuers.has(d.issuerToken)||d.ref.schemaRevisionId!==p.schemaRevisionId||canonical(d.ref)!==canonical(ref)||sha256(d.bytes)!==ref.sha256||!roleBody(role,d.body))return null;return d;}
function allowed(o){return Boolean(o&&o.condition==='ready'&&issuers.has(o.issuerToken));}
const sourceVector=row=>({native:decimal(row.allocatedNative,32)-decimal(row.releasedNative,32),balance:decimal(row.allocatedBalance,32)-decimal(row.releasedBalance,32)});
function budget(o,source){
  if(!allowed(o))return{state:'unknown',native:null,balance:null,reason:'当前来源/issuer/完整竞争集合不可核'};
  let native=decimal(source.capacityNative,32)-decimal(source.returnedNative,32),balance=decimal(source.capacityBalance,32)-decimal(source.returnedBalance,32);
  const seen=new Set();
  for(const row of o.reservations.filter(r=>r.sourceKey===source.key)){
    if(seen.has(row.id))return{state:'blocked',native:null,balance:null,reason:'原投入事实重复，不能按来源别名再扣'};seen.add(row.id);
    const values=['allocatedNative','releasedNative','physicalNative','attributedNative','lossNative','allocatedBalance','releasedBalance','physicalBalance','attributedBalance','lossBalance'].map(k=>decimal(row[k],32));
    if(values.some(v=>v===null))return{state:'unknown',native:null,balance:null,reason:'原量/释放/实际加工/归属/损耗缺量'};
    const [n,r,p,a,l,b,rb,pb,ab,lb]=values;
    if(n-r-p<0n||n-r-a-l<0n||p-a-l<0n||b-rb-pb<0n||b-rb-ab-lb<0n||pb-ab-lb<0n)return{state:'blocked',native:null,balance:null,reason:'原双预算关系矛盾，不裁零'};
    const used=sourceVector(row);native-=used.native;balance-=used.balance;
  }
  return{state:native<0n||balance<0n?'blocked':'observed',native:display(native),balance:display(balance),reason:'原投入净保留已含加工；不另扣attribution/sourceAllocation别名，也不以R当可再投量'};
}
export function openConversionBatchSource(caseKey='standard'){
  if(!['standard','qualification100'].includes(caseKey))throw Error('unknown_named_source_case');
  const token=Object.freeze({}),issuerToken=Object.freeze({}),tenantId=id(),conversionId=id(),subcontractId=id(),balanceUomId=id();
  const o={token,issuerToken,caseKey,ownerId:id(),tenantId,conversionId,subcontractId,balanceUomId,condition:'ready',epoch:1n,readViewId:id(),orderState:'open',orderVersion:'9007199254740993',profiles:new Map(),documents:new Map(),sources:[],measurements:[],furnaces:[],reservations:[],usedMeasurementIds:new Set(),events:[],competitionAdded:false,units:new Map()};
  o.units.set(balanceUomId,freeze({id:balanceUomId,code:'kg',dimension:'mass',scaleDigits:6,version:'1'}));
  issuers.set(issuerToken,{owner:token});
  for(const role of Object.keys(roleKeys)){const definition=schema(role),entry=freeze({role,schemaRevisionId:id(),definition,schemaDigest:sha256(canonical(definition))});o.profiles.set(role,entry);o.events.push({kind:'local_schema_registered',role,schemaRevisionId:entry.schemaRevisionId,schemaDigest:entry.schemaDigest});}
  const source=(key,label,kind,capacityNative,capacityBalance)=>({key,label,kind,conversionId,subcontractId,nativeUomId:key==='A'?id():balanceUomId,nativeUnit:key==='A'?'件':'kg',balanceUomId,capacityNative,capacityBalance,returnedNative:'0',returnedBalance:'0',dispatchId:kind==='dispatch'?id():null,dispatchLineId:kind==='dispatch'?id():null,lotId:id(),ownerPartnerId:kind==='dispatch'?null:id(),sourceNamespace:kind==='supplier_added'?'DRILL-SUPPLIER-WEIGH':null,sourceEventKey:kind==='supplier_added'?'DRILL-EXTERNAL-WEIGH-20':null});
  o.sources=[source('A','公司原派出A · 件/kg','dispatch',caseKey==='qualification100'?'200':'100',caseKey==='qualification100'?'500':'250'),source('B','公司原派出B · kg','dispatch','80','80'),source('E','外方原事件20kg · 无公司派出','supplier_added','20','20')];
  o.units.set(o.sources[0].nativeUomId,freeze({id:o.sources[0].nativeUomId,code:'piece',dimension:'count',scaleDigits:6,version:'1'}));
  const ext=o.sources[2];ext.physicalEvidence=issue(o,'supplier_material',{sourceNamespace:ext.sourceNamespace,sourceEventKey:ext.sourceEventKey,lotId:ext.lotId,ownerPartnerId:ext.ownerPartnerId,nativeUomId:ext.nativeUomId,balanceUomId,availableNative:ext.capacityNative,availableBalance:ext.capacityBalance});
  function reservation(sourceKey,allocatedNative,allocatedBalance,physicalNative,physicalBalance,attributedNative,attributedBalance,orderId=conversionId){return{id:id(),sourceKey,conversionId:orderId,batchId:id(),allocatedNative,releasedNative:'0',physicalNative,attributedNative,lossNative:'0',allocatedBalance,releasedBalance:'0',physicalBalance,attributedBalance,lossBalance:'0'};}
  o.reservations=[reservation('A','30','75','10','25','8','20'),reservation('B','10','10','10','10','8','8'),reservation('E','6','6','2','2','1','1',id())];
  function measured(key,furnace,sourceKey,nativeQuantity,balanceQuantity){const src=o.sources.find(s=>s.key===sourceKey),ref=issue(o,'measurement',{sourceKey,physicalPortionKey:key,nativeQuantity,nativeUomId:src.nativeUomId,balanceQuantity,balanceUomId});const m={key,label:`${key} · ${nativeQuantity}${src.nativeUnit}/${balanceQuantity}kg`,furnace,sourceKey,ref,nativeQuantity,balanceQuantity,nativeUomId:src.nativeUomId,balanceUomId};o.measurements.push(m);}
  measured(caseKey==='qualification100'?'F1-A100':'F1-A20','F1','A',caseKey==='qualification100'?'100':'20',caseKey==='qualification100'?'250':'50');measured('F1-B30','F1','B','30','30');measured('F1-E5','F1','E','5','5');measured('F2-A10','F2','A','10','25');measured('F2-E13','F2','E','13','13');
  for(const key of ['F1','F2']){const identity={sourceNamespace:'DRILL-REMELTER-REPORT',sourceEventKey:`DRILL-FURNACE-${key}`,supplierBatchReference:`DRILL-炉次-${key}`,occurredAt:key==='F1'?'2026-10-28T08:30:00.123456+08:00':'2026-10-28T09:30:00.123456+08:00'};o.furnaces.push({key,...identity,physicalEvidence:issue(o,'batch_evidence',{...identity,measurementDocumentIds:o.measurements.filter(m=>m.furnace===key).map(m=>m.ref.documentRevisionId)})});}
  owners.set(token,o);return token;
}
export const batchSourceConditions={ready:'本例完整来源可读',partial:'竞争来源缺页',denied:'当前无权读取',offline:'离线保留输入'};
export function setBatchSourceCondition(token,condition){const o=owners.get(token);if(!o||!Object.hasOwn(batchSourceConditions,condition))return false;if(o.condition!==condition){o.condition=condition;o.epoch++;o.readViewId=id();}return true;}
export function revokeBatchSourceIssuer(token){const o=owners.get(token);if(!o)return false;issuers.delete(o.issuerToken);o.epoch++;o.readViewId=id();o.events.push({kind:'local_issuer_revoked'});return true;}
export function observeAdditionalExternalCompetition(token){const o=owners.get(token);if(!o||o.competitionAdded)return false;o.competitionAdded=true;o.epoch++;o.readViewId=id();o.reservations.push({id:id(),sourceKey:'E',conversionId:id(),batchId:id(),allocatedNative:'2',releasedNative:'0',physicalNative:'0',attributedNative:'0',lossNative:'0',allocatedBalance:'2',releasedBalance:'0',physicalBalance:'0',attributedBalance:'0',lossBalance:'0'});o.events.push({kind:'new_external_competitor_observed',quantity:'2',uom:'kg'});return true;}
export function conversionBatchSourceView(token){const o=owners.get(token);if(!o)return{state:'unavailable',condition:'missing',sources:[],furnaces:[],measurements:[],reason:'私有本地owner不可验证；公开JSON不能重建'};const readable=allowed(o);return{edition:BATCH_SOURCE_EDITION,ownerId:o.ownerId,epoch:String(o.epoch),state:readable?'observed':'unknown',condition:o.condition,localOnly:true,
    sourceKind:'指定本地完整源观察，不是企业source.raw或正式collector',caseKey:o.caseKey,tenantId:o.tenantId,readViewId:o.readViewId,conversionState:o.orderState,conversionOrder:{id:o.conversionId,expectedVersion:o.orderVersion},subcontractOrder:{id:o.subcontractId,expectedVersion:'7'},balanceUomId:o.balanceUomId,unitDefinitions:readable?[...o.units.values()].map(copy):[],
    sources:o.sources.map(s=>readable?({...copy(s),budget:budget(o,s)}):({key:s.key,label:s.label,nativeUnit:s.nativeUnit,budget:budget(o,s)})),furnaces:readable?copy(o.furnaces):[],measurements:readable?copy(o.measurements):[],
    registry:readable?[...o.profiles.values()].map(p=>copy(p)):[],reservations:readable?copy(o.reservations):[],events:copy(o.events),
    qualificationMapping:'record-batch-quality-adapter.local.1已获根明订，整份公司保留作local prospective资格基数；与原467规则分列'};}
export function readBatchSourceDocument(token,ref,role){const o=owners.get(token);if(!allowed(o))return null;const d=decode(o,ref,role);return d?{role,ref:copy(d.ref),bytes:d.bytes,body:copy(d.body),edition:BATCH_SOURCE_EDITION}:null;}
export function batchInputsForFurnace(token,furnaceKey){const o=owners.get(token);if(!allowed(o))return[];return o.measurements.filter(m=>m.furnace===furnaceKey).map(m=>{const s=o.sources.find(s=>s.key===m.sourceKey);return{clientInputKey:m.key,source:s.kind==='dispatch'?{kind:'dispatch',dispatchLineId:s.dispatchLineId,dispatchId:s.dispatchId,lotId:s.lotId,ownerPartnerId:s.ownerPartnerId}:{kind:'supplier_added',lotId:s.lotId,ownerPartnerId:s.ownerPartnerId,sourceNamespace:s.sourceNamespace,sourceEventKey:s.sourceEventKey,physicalEvidence:copy(s.physicalEvidence)},quantity:{nativeQuantity:m.nativeQuantity,nativeUomId:m.nativeUomId,balanceQuantity:m.balanceQuantity,balanceUomId:m.balanceUomId,measurement:copy(m.ref)}};});}
export function inspectBatchInputs(token,{conversionOrder,subcontractOrder,sourceNamespace,sourceEventKey,supplierBatchReference,occurredAt,physicalEvidence,inputs}){
  const o=owners.get(token),errors=[],groups=new Map();
  if(!o||!allowed(o))return{state:'unknown',errors:['当前owner/完整来源/issuer不可核，保留原输入'],groups:[],numericAndOriginChecked:false};
  if(o.orderState!=='open')errors.push('当前转换单非open，不沿旧观察继续保留');
  if(!closed(conversionOrder,['id','expectedVersion'])||conversionOrder.id!==o.conversionId||conversionOrder.expectedVersion!==o.orderVersion||!closed(subcontractOrder,['id','expectedVersion'])||subcontractOrder.id!==o.subcontractId||subcontractOrder.expectedVersion!=='7')errors.push('转换/委外真实父与所观察版本不符；不可变输入不造CAS');
  const batchDoc=decode(o,physicalEvidence,'batch_evidence');
  if(!batchDoc||['sourceNamespace','sourceEventKey','supplierBatchReference','occurredAt'].some(k=>batchDoc.body[k]!==({sourceNamespace,sourceEventKey,supplierBatchReference,occurredAt})[k]))errors.push('炉次原事件/批号/实际时刻与固定原证不符，不能换key重领');
  if(!isOffsetDateTime(occurredAt))errors.push('实际时刻须有效、含时区，保原微秒，不补服务器时间');
  if(!Array.isArray(inputs)||inputs.length<1||inputs.length>500)return{state:'blocked',errors:[...errors,'实际投入须1—500行'],groups:[],numericAndOriginChecked:false};
  const keys=new Set(),measurementIds=new Set();
  for(const input of inputs){
    if(!closed(input,['clientInputKey','source','quantity'])||!text(input.clientInputKey)||keys.has(input.clientInputKey)){errors.push('投入须准确三字段及唯一稳定clientInputKey');continue;}keys.add(input.clientInputKey);
    const s=input.source,q=input.quantity;
    if(!closed(q,['nativeQuantity','nativeUomId','balanceQuantity','balanceUomId','measurement'])){errors.push(`${input.clientInputKey}：双量纲五字段不全`);continue;}
    const n=decimal(q.nativeQuantity),b=decimal(q.balanceQuantity);if(n===null||b===null||n<=0n||b<=0n){errors.push(`${input.clientInputKey}：原生/平衡实测量须精确正量`);continue;}
    const doc=decode(o,q.measurement,'measurement');
    if(!doc||!batchDoc?.body.measurementDocumentIds.includes(q.measurement.documentRevisionId)||['nativeQuantity','balanceQuantity'].some(k=>decimal(doc.body[k])!==decimal(q[k]))||['nativeUomId','balanceUomId'].some(k=>doc.body[k]!==q[k])){errors.push(`${input.clientInputKey}：逐份量测未绑定本炉原证/原量，不从平均件重猜`);continue;}
    if(measurementIds.has(q.measurement.documentRevisionId)||o.usedMeasurementIds.has(q.measurement.documentRevisionId))errors.push(`${input.clientInputKey}：同实际物理份额重复保留，不换client key重领`);measurementIds.add(q.measurement.documentRevisionId);
    const source=o.sources.find(x=>x.key===doc.body.sourceKey);
    if(!source){errors.push('原测量真实来源不可取得');continue;}
    const expected=source.kind==='dispatch'?{kind:'dispatch',dispatchLineId:source.dispatchLineId,dispatchId:source.dispatchId,lotId:source.lotId,ownerPartnerId:source.ownerPartnerId}:{kind:'supplier_added',lotId:source.lotId,ownerPartnerId:source.ownerPartnerId,sourceNamespace:source.sourceNamespace,sourceEventKey:source.sourceEventKey,physicalEvidence:source.physicalEvidence};
    if(canonical(s)!==canonical(expected)||source.nativeUomId!==q.nativeUomId||q.balanceUomId!==o.balanceUomId)errors.push(`${input.clientInputKey}：原派出/委外/批/物权/单位或外方事件父链不符`);
    if(source.kind==='supplier_added'&&!decode(o,s?.physicalEvidence,'supplier_material'))errors.push('外方原证/物权当前不可核，不造本方采购或库存');
    let g=groups.get(source.key);if(!g){g={sourceKey:source.key,requestedNative:0n,requestedBalance:0n};groups.set(source.key,g);}g.requestedNative+=n;g.requestedBalance+=b;
  }
  if(batchDoc&&(batchDoc.body.measurementDocumentIds.length!==measurementIds.size||batchDoc.body.measurementDocumentIds.some(k=>!measurementIds.has(k))))errors.push('本指定炉次原证列明的完整实测份额未齐，不能删除一行冒整炉完整');
  const rows=[...groups.values()].map(g=>{const source=o.sources.find(s=>s.key===g.sourceKey),remaining=budget(o,source);if(remaining.state!=='observed'||g.requestedNative>decimal(remaining.native,32)||g.requestedBalance>decimal(remaining.balance,32))errors.push(`${source.label}：跨炉/跨单原生或平衡净保留预算不足/欠证`);return{sourceKey:g.sourceKey,requestedNative:display(g.requestedNative),requestedBalance:display(g.requestedBalance),remaining};});
  return{state:errors.length?'blocked':'origin_and_quantity_checked',errors,groups:rows,numericAndOriginChecked:errors.length===0,
    writeAdmission:false,reason:'原量/来源核对不替公司质量用途adapter、独立批准或最终writer；recordBatch不写库存/qualityUse'};
}
export function captureBatchSourceFrame(token,business){
  const o=owners.get(token);if(!allowed(o)||!business||typeof business!=='object')return{status:'unavailable',reason:'owner_or_source_not_readable'};
  const check=inspectBatchInputs(token,business);if(!check.numericAndOriginChecked)return{status:'incomplete',reason:'origin_or_budget_not_checked',errors:check.errors};
  const frameToken=Object.freeze({}),frame=freeze({frameId:id(),ownerId:o.ownerId,tenantId:o.tenantId,readViewId:o.readViewId,sourceEpoch:String(o.epoch),businessDigest:sha256(canonical(business)),sourceEdition:BATCH_SOURCE_EDITION,conversionOrder:copy(business.conversionOrder),subcontractOrder:copy(business.subcontractOrder)});
  sourceFrames.set(frameToken,{ownerToken:token,epoch:o.epoch,frame,business:copy(business),sources:copy(o.sources),measurements:copy(o.measurements),units:[...o.units.values()].map(copy),reservations:copy(o.reservations)});
  return Object.freeze({status:'captured',token:frameToken,frame:copy(frame)});
}
export function readCapturedBatchSourceFrame(token,frameToken,business){const o=owners.get(token),f=sourceFrames.get(frameToken);if(!allowed(o)||!f||f.ownerToken!==token||f.epoch!==o.epoch||sha256(canonical(business))!==f.frame.businessDigest)return null;return{frame:copy(f.frame),business:copy(f.business),sources:copy(f.sources),measurements:copy(f.measurements),units:copy(f.units),reservations:copy(f.reservations)};}
export function advanceBatchSourceOrder(token){const o=owners.get(token);if(!allowed(o)||BigInt(o.orderVersion)>=9223372036854775807n)return false;o.orderVersion=String(BigInt(o.orderVersion)+1n);o.epoch++;o.readViewId=id();return true;}
export function advanceBatchSourceUnitVersion(token,unitId){const o=owners.get(token),u=o?.units.get(unitId);if(!allowed(o)||!u)return false;o.units.set(unitId,freeze({...copy(u),version:String(BigInt(u.version)+1n)}));o.epoch++;o.readViewId=id();return true;}
