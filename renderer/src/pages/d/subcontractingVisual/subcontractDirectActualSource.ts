// @ts-nocheck — 视觉稿移植（八十六节）
import {decimal,display} from '../materialConversionVisual/conversionLedgerModel';
import {sha256} from '../../../components/visualShared/localDigest';
import {isCalendarDate,isOffsetDateTime} from '../../../components/visualShared/calendarTime';
import {directLocalDigest} from './subcontractDirectCreditLedger';

const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const digest=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...keys].sort().join(',');
const qty=x=>typeof x==='string'&&/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(x)?decimal(x):null;
const positive=x=>qty(x)!==null&&qty(x)>0n;
const key=x=>typeof x==='string'&&[...x].length>0&&[...x].length<=128;
const cas=x=>exact(x,['id','expectedVersion'])&&uuid(x.id)&&typeof x.expectedVersion==='string'&&/^[1-9][0-9]{0,18}$/.test(x.expectedVersion)&&BigInt(x.expectedVersion)<=9223372036854775807n;
const ref=x=>exact(x,['id','contentSchemaRevisionId','contentDigest'])&&uuid(x.id)&&uuid(x.contentSchemaRevisionId)&&digest(x.contentDigest);
const copy=x=>structuredClone(x);

// Preparation only. The future private owner must resolve these records from its own
// sources and recheck the same originals inside the write transaction.
export function inspectDirectActualSource(f,input){
 const errors=[],fail=message=>errors.push(message);
 const blocked=()=>({state:'incomplete',errors,business:null,stockProjection:null,writeAdmission:false});
 if(!f||!f.receipt||!f.purchase||!f.order||!f.location||(!f.target&&!Array.isArray(f.targetParts))||!f.stock||!Array.isArray(f.registeredEvents)){
  fail('实际交接、采购、委外、目标或完整原事件集合欠页');return blocked();
 }
 if(!exact(input,['businessDate','reason'])||typeof input.businessDate!=='string'||!isCalendarDate(input.businessDate)||typeof input.reason!=='string'||[...input.reason].length<1||[...input.reason].length>2000){fail('完整经营日和原因不符');return blocked();}
 const r=f.receipt,p=f.purchase,o=f.order;
 if(r.currentReadState!=='ready'){fail('此指定原交接当前撤回或不可用，历史原件不授新实收资格');return blocked();}
 if(!uuid(f.tenantId)||!uuid(f.supplierId)||!uuid(f.ownerPartnerId)||!uuid(f.uomId)||!uuid(f.lotId)||!cas(o.identity)||!cas(p.identity)||!uuid(p.supplierId))fail('原父身份、货权、单位或实际CAS不完整');
 if(!f.lot||f.lot.id!==f.lotId||f.lot.uomId!==f.uomId||!['native_only','group_managed'].includes(f.lot.dimensionMode))fail('真实lot单位/维度管理方式欠页');
 if(p.uomId!==f.uomId)fail('采购累计和实际实收单位不一致或欠页，异单位须另有固定换算依据');
 if(!ref(r.reference)||typeof r.bytes!=='string'||sha256(r.bytes)!==r.reference.contentDigest){fail('真实交接原字节及DocRef不符');return blocked();}
 let e;try{e=JSON.parse(r.bytes);}catch{fail('交接原件不是可解码结构');return blocked();}
 if(!exact(e,['schemaVersion','tenantId','supplierId','purchaseSupplierId','purchaseOrderLineId','externalLocationId','lotId','uomId','originNamespace','originEventKey','sourceDeliveryKey','sourceLineKey','handoverAt','nativeQuantity','dimension'])||!['direct-actual-receipt-observation.local.1','direct-actual-receipt-observation.local.2'].includes(e.schemaVersion)){fail('固定实际交接结构不符');return blocked();}
 for(const [k,v] of Object.entries({tenantId:f.tenantId,supplierId:f.supplierId,purchaseSupplierId:p.supplierId,purchaseOrderLineId:p.identity?.id,externalLocationId:f.location.id,lotId:f.lotId,uomId:f.uomId}))if(e[k]!==v)fail('原交接父链不符:'+k);
 if(typeof e.handoverAt!=='string'||!isOffsetDateTime(e.handoverAt)||!positive(e.nativeQuantity)||!['originNamespace','originEventKey','sourceDeliveryKey','sourceLineKey'].every(k=>key(e[k])))fail('交接时间/正量/四个物理源键不完整；超128不得截断');
 if(f.location.kind!=='supplier'||f.location.custodyPartnerId!==f.supplierId||f.location.ownershipPartnerId!==f.ownerPartnerId||!uuid(f.location.id))fail('实际供应商位置/保管/货权不符');
 if(f.registeredEvents.some(x=>!x||!['tenantId','supplierId','originNamespace','originEventKey'].every(k=>typeof x[k]==='string')))fail('跨所有订单的完整事件索引欠字段');
 if(f.registeredEvents.some(x=>x?.tenantId===e.tenantId&&x.supplierId===e.supplierId&&x.originNamespace===e.originNamespace&&x.originEventKey===e.originEventKey))fail('同供应商原事件已在另一单或原命令使用，改源行/命令键不能再收');
 if(qty(p.orderedNative)===null||qty(p.receivedNative)===null||qty(p.orderedNative)<qty(p.receivedNative)||qty(o.remainingNative)===null||!positive(e.nativeQuantity)||qty(e.nativeQuantity)>qty(p.orderedNative)-qty(p.receivedNative)||qty(e.nativeQuantity)>qty(o.remainingNative))fail('原采购实收累计或本单剩余额度不足/未知，不切小原事件');
 if(!f.agreement||f.agreement.status!=='published'||f.agreement.jobKind!=='process'||f.agreement.supplierId!==f.supplierId||f.agreement.uomId!==f.uomId||!uuid(f.agreement.id)||typeof f.agreement.validFrom!=='string'||typeof f.agreement.validTo!=='string'||!isCalendarDate(f.agreement.validFrom)||!isCalendarDate(f.agreement.validTo)||input.businessDate<f.agreement.validFrom||input.businessDate>=f.agreement.validTo)fail('当前固定协议/经营有效窗不符');
 if(!f.policy||!uuid(f.policy.id)||f.policy.allowNewReceipt!==true||f.policy.allowProcessing!==false||f.policy.outputQuality!=='hold'||!uuid(f.qualityScopeRevisionId))fail('本次实际实收政策/hold范围欠证，不继承旧只绑定政策');
 const multi=e.schemaVersion==='direct-actual-receipt-observation.local.2';
 let parts;
 if(multi){
  if(!exact(e.dimension,['dimensionMode','groupTargets'])||e.dimension.dimensionMode!=='group_managed'||!Array.isArray(e.dimension.groupTargets)||e.dimension.groupTargets.length<1||e.dimension.groupTargets.length>500||!Array.isArray(f.targetParts)){fail('多群组原件须1—500真实分量及完整目标来源');return blocked();}
  if(f.targetParts.length!==e.dimension.groupTargets.length||f.targetParts.some(x=>!exact(x,['clientTargetKey','target','group','measurement','measurementReference','measurementBytes']))){fail('多群组目标来源全集欠页或多余');return blocked();}
  const seen=new Set(),sourceKeys=new Set(),groups=new Set();let total=0n;
  for(const x of f.targetParts){if(!key(x.clientTargetKey)||sourceKeys.has(x.clientTargetKey)||!x.target){fail('目标来源稳定键重复或欠页');return blocked();}sourceKeys.add(x.clientTargetKey);}
  parts=[];
  for(const g of e.dimension.groupTargets){
   if(!exact(g,['clientTargetKey','nativeQuantity','pieceCount','groupChoice'])||!key(g.clientTargetKey)||seen.has(g.clientTargetKey)||!positive(g.nativeQuantity)){fail('原分量键重复、数量不完整或未知');return blocked();}
   seen.add(g.clientTargetKey);total+=qty(g.nativeQuantity);
   const original=f.targetParts.find(x=>x.clientTargetKey===g.clientTargetKey);
   if(!original){fail('原目标分量没有当前指定目标来源');return blocked();}
   if(!ref(original.measurementReference)||!original.measurement||original.measurementReference.id!==original.measurement.id||original.measurementReference.contentDigest!==original.measurement.digest){fail('每个原目标须有独立量测DocRef与当前量测相符');return blocked();}
   const m=original.measurement;
   if(typeof original.measurementBytes!=='string'||sha256(original.measurementBytes)!==original.measurementReference.contentDigest){fail('分量量测原字节与DocRef摘要不符');return blocked();}
   let mb;try{mb=JSON.parse(original.measurementBytes);}catch{fail('分量量测原字节不可解码');return blocked();}
   if(!exact(mb,['edition','lotId','uomId','nativeQuantity','pieceCount','lengthMm','lengthUomId','recognitionPolicyRevisionId','scope'])||mb.edition!=='direct-actual-measurement.local.1'||!uuid(mb.lengthUomId)||!uuid(mb.recognitionPolicyRevisionId)||typeof mb.scope!=='string'||!mb.scope.length||mb.lotId!==f.lotId||mb.uomId!==f.uomId||m.lotId!==mb.lotId||m.uomId!==mb.uomId||qty(mb.nativeQuantity)!==qty(g.nativeQuantity)||m.nativeQuantity!==mb.nativeQuantity||mb.pieceCount!==g.pieceCount||m.pieceCount!==mb.pieceCount||!positive(mb.lengthMm)||m.lengthMm!==mb.lengthMm||m.recognitionPolicyRevisionId!==mb.recognitionPolicyRevisionId){fail('每个原分量的真实量测lot/单位/原量/根数/长度元数据不符');return blocked();}
   if(g.groupChoice?.kind==='existing_group'){
    const group=original.target.group;
    if(!group||group.id!==g.groupChoice.group?.id||group.lot_id!==f.lotId||group.source_evidence_digest!==g.groupChoice.group?.sourceEvidenceDigest||qty(group.length_mm)!==qty(mb.lengthMm)){fail('本分量量测长度不属于该既有认可群组原件');return blocked();}
   }

   const groupKey=g.groupChoice?.kind==='existing_group'?'existing:'+g.groupChoice.group?.id:g.groupChoice?.kind==='new_measured_group'?'new:'+g.groupChoice.clientGroupKey:null;
   if(!groupKey||groups.has(groupKey)){fail('同一原群组或新群组稳定键重复，须核真实分量而非重复目标');return blocked();}groups.add(groupKey);
   parts.push({target:original.target,actualGroup:original.group,actualMeasurement:original.measurement,observation:{dimensionMode:'group_managed',...g},originalPartNative:g.nativeQuantity});
  }
  if(total!==qty(e.nativeQuantity)){fail('各真实分量之和不等完整交接原量，不切小/放大原事件');return blocked();}
  const parents=parts.map(x=>directLocalDigest({parent:x.target.parent,parentRecord:x.target.parentRecord,locationId:x.target.locationId,lotId:x.target.lotId,bucketIdentityDigest:x.target.bucketIdentityDigest}));
  if(new Set(parents).size!==1){fail('同一原位bucket的父原行/CAS/缺行观察不一致');return blocked();}
 }else parts=[{target:f.target,actualGroup:f.group,actualMeasurement:f.measurement,observation:e.dimension,originalPartNative:e.nativeQuantity}];
 let dimension=null;
 for(const {target:t,actualGroup,actualMeasurement,observation,originalPartNative} of parts){
  if(!t){fail('实际目标来源欠页');return blocked();}
 // NULL means absent; it is different from a real zero balance with a live CAS.
 if(t.coverage!=='complete'||t.locationId!==f.location.id||t.lotId!==f.lotId||t.uomId!==f.uomId||t.ownerPartnerId!==f.ownerPartnerId||t.custodyPartnerId!==f.supplierId||t.quality!=='hold'||!digest(t.bucketIdentityDigest))fail('实际目标全集、批次、质量和bucket不符');
 if(t.parent!==null&&!cas(t.parent))fail('原parent必须是真实CAS或明确不存在NULL');
 if(t.parent===null){if(t.parentRecord!==null)fail('缺parent必须有明确缺行观察，不把未知当出生');}
 else if(!t.parentRecord||t.parentRecord.id!==t.parent?.id||t.parentRecord.expectedVersion!==t.parent?.expectedVersion||t.parentRecord.locationId!==f.location.id||t.parentRecord.lotId!==f.lotId||t.parentRecord.uomId!==f.uomId||t.parentRecord.ownerPartnerId!==f.ownerPartnerId||t.parentRecord.custodyPartnerId!==f.supplierId||t.parentRecord.quality!=='hold')fail('实际parent原行不属于该库位/批次/物权bucket');
 if(t.child===null){if(t.childRecord!==null)fail('缺child原行观察不完整');}
 else if(!t.childRecord||t.childRecord.id!==t.child?.id||t.childRecord.expectedVersion!==t.child?.expectedVersion||t.childRecord.parentBalanceId!==t.parent?.id||t.childRecord.dimensionGroupId!==t.dimensionGroupId||t.childRecord.lotId!==f.lotId)fail('实际child原行与parent/group关系不符');
 if(t.availability===null){if(t.availabilityRecord!==null)fail('缺availability原行观察不完整');}
 else if(!t.availabilityRecord||t.availabilityRecord.id!==t.availability?.id||t.availabilityRecord.expectedVersion!==t.availability?.expectedVersion||t.availabilityRecord.dimensionBalanceId!==t.child?.id)fail('实际availability不属于该child');
 if(t.child!==null){
  if(t.holdSetCoverage!=='complete'||!Array.isArray(t.reservationHolds))fail('当前child完整预约来源欠页，不能把未知当0');
  else{const seen=new Set();let held=0n;for(const h of t.reservationHolds){if(!h||!uuid(h.id)||seen.has(h.id)||typeof h.remainingPieces!=='string'||!/^(?:0|[1-9][0-9]{0,18})$/.test(h.remainingPieces)||BigInt(h.remainingPieces)>9223372036854775807n){fail('预约原行/根数或集合排重不完整');continue;}seen.add(h.id);held+=BigInt(h.remainingPieces);}if(t.childRecord?.pieceCount!==undefined&&(typeof t.childRecord.pieceCount!=='string'||/^(?:0|[1-9][0-9]{0,18})$/.test(t.childRecord.pieceCount)===false||held>BigInt(t.childRecord.pieceCount)))fail('已有预约超出实际原根数，不借新入量补旧超额');}
 }
 let targetDimension=null;
 if(observation?.dimensionMode==='native_only'){
  if(!exact(observation,['dimensionMode'])||t.child!==null||t.availability!==null)fail('native-only不可夹带group子账');
  targetDimension={dimensionMode:'native_only',nativeTarget:{targetPattern:t.parent===null?'parent_create':'parent_existing',destinationLocationId:f.location.id,bucketIdentityDigest:t.bucketIdentityDigest,...(t.parent===null?{}:{parentBalance:copy(t.parent)})}};
 }else if(observation?.dimensionMode==='group_managed'){
  const g=observation;
  if(!exact(g,['dimensionMode','clientTargetKey','nativeQuantity','pieceCount','groupChoice'])||!key(g.clientTargetKey)||!positive(g.nativeQuantity)||qty(g.nativeQuantity)!==qty(originalPartNative)||typeof g.pieceCount!=='string'||! /^[1-9][0-9]{0,18}$/.test(g.pieceCount)||BigInt(g.pieceCount)>9223372036854775807n)fail('原独立量测native/根数/稳定目标键不完整，不按根数比例猜量');
  const c=g.groupChoice;
  if(c?.kind==='existing_group'){
   if(!exact(c,['kind','group'])||!exact(c.group,['id','sourceEvidenceDigest'])||!uuid(c.group.id)||!digest(c.group.sourceEvidenceDigest)||!actualGroup||actualGroup.id!==c.group.id||actualGroup.sourceEvidenceDigest!==c.group.sourceEvidenceDigest||actualGroup.lotId!==f.lotId)fail('既有群组完整原证不符');
  }else if(c?.kind==='new_measured_group'){
   if(!exact(c,['kind','clientGroupKey','lengthMm','measurementEvidence','recognitionPolicyRevisionId'])||!key(c.clientGroupKey)||!positive(c.lengthMm)||!exact(c.measurementEvidence,['documentRevisionId','contentDigest'])||!uuid(c.measurementEvidence.documentRevisionId)||!digest(c.measurementEvidence.contentDigest)||!uuid(c.recognitionPolicyRevisionId)||!actualMeasurement||actualMeasurement.lotId!==f.lotId||actualMeasurement.uomId!==f.uomId||c.measurementEvidence.documentRevisionId!==actualMeasurement.id||c.measurementEvidence.contentDigest!==actualMeasurement.digest||c.lengthMm!==actualMeasurement.lengthMm||g.pieceCount!==actualMeasurement.pieceCount||qty(g.nativeQuantity)!==qty(actualMeasurement.nativeQuantity)||c.recognitionPolicyRevisionId!==actualMeasurement.recognitionPolicyRevisionId)fail('新群组须独立真实批次/单位/长度/根数/native量测和识别政策，不由订单量自动生组');
  }else fail('真实群组来源选择缺失');
  if(t.child!==null&&!cas(t.child)||t.availability!==null&&!cas(t.availability)||t.parent===null&&(t.child!==null||t.availability!==null)||t.child===null&&t.availability!==null)fail('实际parent/child/availability存在链不完整');
  if(c?.kind==='new_measured_group'&&(t.child!==null||t.availability!==null))fail('尚未出生的新群组不能借既有child');
  const targetState={clientTargetKey:g.clientTargetKey,destinationLocationId:f.location.id,bucketIdentityDigest:t.bucketIdentityDigest,targetPattern:t.parent===null?'parent_child_availability_create':t.child===null?'child_availability_create':t.availability===null?'availability_create':'all_existing',...(t.parent===null?{}:{parentBalance:copy(t.parent)}),...(t.child===null?{}:{dimensionBalance:copy(t.child)}),...(t.availability===null?{}:{availability:copy(t.availability)})};
  if(t.child!==null&&t.dimensionGroupId!==c?.group?.id)fail('真实child不属于原所选群组');
  targetDimension={dimensionMode:'group_managed',groupTargets:[{clientTargetKey:g.clientTargetKey,targetState,groupChoice:copy(c),nativeQuantity:{value:g.nativeQuantity,uomId:f.uomId},pieceCount:g.pieceCount}]};
 }else fail('交接原件须明确native/group量纲');
  if(targetDimension?.dimensionMode==='group_managed'){
   if(!dimension)dimension={dimensionMode:'group_managed',groupTargets:[]};
   dimension.groupTargets.push(...targetDimension.groupTargets);
  }else dimension=targetDimension;
 }
 if(e.dimension?.dimensionMode!==f.lot?.dimensionMode)fail('不能用原件声明native-only绕过实际lot的群组量测');
 for(const k of ['warehouseNative','allVendorNative','orderVendorNative','responsibilityNative'])if(qty(f.stock[k])===null)fail('当前物理/责任账未知，不补0:'+k);
 if(errors.length)return blocked();
 const n=qty(e.nativeQuantity),business={schemaVersion:'subcontract-business.design.465.1',request:{schemaVersion:'subcontract-business.design.450.1',businessDate:input.businessDate,reason:input.reason,payload:{subcontractOrder:copy(o.identity),purchaseOrderLine:copy(p.identity),agreementRevisionId:f.agreement.id,handoverAt:e.handoverAt,sourceDeliveryKey:e.sourceDeliveryKey,lotId:f.lotId,quantity:{value:e.nativeQuantity,uomId:f.uomId},custodyPartnerId:f.supplierId,ownershipPartnerId:f.ownerPartnerId,qualityScopeRevisionId:f.qualityScopeRevisionId,evidenceRevisionIds:[r.reference.id],handoverStockMode:{kind:'create_actual',externalLocationId:f.location.id,physicalReceiptEvidence:copy(r.reference),dimension},originNamespace:e.originNamespace,originEventKey:e.originEventKey,sourceLineKey:e.sourceLineKey}},qualityIntent:{purpose:'prospective',policyRevisionId:f.policy.id,scopeSelections:[],normalSelections:[],historicalFactEvidence:null}};
 return{state:'prepared',errors:[],business,sourceDigest:directLocalDigest({namespace:e.originNamespace,sourceDeliveryKey:e.sourceDeliveryKey,sourceLineKey:e.sourceLineKey}),stockProjection:{warehouseNative:f.stock.warehouseNative,allVendorNative:display(qty(f.stock.allVendorNative)+n),orderVendorNative:display(qty(f.stock.orderVendorNative)+n),responsibilityNative:display(qty(f.stock.responsibilityNative)+n),purchaseReceivedNative:display(qty(p.receivedNative)+n)},writeAdmission:false};
}
