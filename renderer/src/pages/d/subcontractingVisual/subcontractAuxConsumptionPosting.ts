// @ts-nocheck — 视觉稿移植（八十六节）
import {auxNative,auxNativeText,auxUtc,encodeAuxSupplyCore,decodeAuxSupplyCore} from './subcontractAuxSupplyCore';
import {AUX_CONSUMPTION_CORE_FIELDS,encodeAuxConsumptionCore,decodeAuxConsumptionCore} from './subcontractAuxConsumptionCore';
import {directLocalDigest as digest} from './subcontractDirectCreditLedger';
import {sha256} from '../../../components/visualShared/localDigest';
import {isCalendarDate} from '../../../components/visualShared/calendarTime';

const copy=x=>structuredClone(x),MAX=9223372036854775807n;
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x),hash=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
function need(x,message){if(!x)throw Error('辅料耗用LOCAL posting：'+message);}
function keys(x,list,label){need(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...list].sort().join(','),label+'字段缺失或未知');}
function ref(x){return x&&uuid(x.id)&&uuid(x.contentSchemaRevisionId)&&hash(x.contentDigest)&&Object.keys(x).sort().join(',')==='contentDigest,contentSchemaRevisionId,id';}
function same(a,b,label){need(digest(a)===digest(b),label+'与当前私有原件不符');}
function next(value){need(typeof value==='string'&&/^[1-9][0-9]*$/.test(value)&&BigInt(value)<MAX,'根版本不能推进');return String(BigInt(value)+1n);}
function cleanJson(value){if(value===null||typeof value==='boolean')return;if(typeof value==='string'){need(!value.includes('\0')&&!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(value),'非法Unicode');return;}if(typeof value==='number'){need(Number.isSafeInteger(value),'非精确JSON数');return;}need(value&&typeof value==='object','非完整JSON');for(const part of Object.values(value))cleanJson(part);}
function readCore(record,row,decode,encode,label){need(record&&ref(record.reference)&&record.reference.id===row.id&&typeof record.bytes==='string'&&sha256(record.bytes)===record.reference.contentDigest,label+'完整实际原件欠缺');const body=decode(record.bytes);need(body.id===row.id&&digest(body)===digest(encode(row).body),label+'原字节与真实实体行不符');return body;}

// Source/ACL/read-frame/approval original registration belong to the owner. This
// internal kernel only appends the actual LOCAL fact and advances the two roots.
export function postAuxConsumptionRows({context:c,business:b,authority:a,ledger:l}){
 need(c&&b&&a&&l,'真实上下文/原B/批准/账本欠页');cleanJson(b);
 keys(b,['businessDate','reason','approvalRef','dependencySnapshotId','payload'],'准确467 B');
 const p=b.payload;keys(p,['sourceSupply','subcontractOrder','agreementRevision','kind','quantity','originalConsumption','originEventKey','effectiveAt','policyRevision','physicalProof','qualityScope'],'准确耗用payload');
 for(const name of ['supplies','orders','facts','returns','events'])need(l[name] instanceof Map,'完整私有'+name+' Map欠页');need(l.identities instanceof Set,'历史身份Set欠页');
 need(c.sourceComplete===true&&c.supplierScopeComplete===true&&c.factHistoryComplete===true&&c.returnHistoryComplete===true&&Array.isArray(c.supplierSupplyIds)&&c.factCores instanceof Map,'整供应商scope/事实/返还完整来源欠页');
 for(const value of [c.tenantId,c.actorId,c.supplierId,a.approvalId,a.commandReceiptId,a.commandRevisionId,a.evidenceRevisionId])need(uuid(value),'真实执行或登记身份欠缺');
 need(ref(a.approvalReference)&&typeof a.key==='string'&&[...a.key].length>0&&[...a.key].length<=64&&hash(a.businessDigest)&&a.businessDigest===digest(b),'LOCAL批准/防重/完整B绑定不符');
 need(typeof b.businessDate==='string'&&isCalendarDate(b.businessDate)&&typeof b.reason==='string'&&[...b.reason].length>0&&[...b.reason].length<=2000&&b.approvalRef===a.approvalId&&uuid(b.dependencySnapshotId),'经营日/原因/批准/依赖不符');
 keys(p.sourceSupply,['id','expectedVersion'],'supplyCAS');keys(p.subcontractOrder,['id','expectedVersion'],'委外CAS');keys(p.quantity,['value','uomId'],'真实原量');
 keys(p.physicalProof,['documentRevisionId','contentDigest'],'完整物证');need(ref(p.agreementRevision)&&ref(p.policyRevision)&&uuid(p.physicalProof.documentRevisionId)&&hash(p.physicalProof.contentDigest),'协议/政策/物证不完整');same(p.agreementRevision,c.agreementRevision,'协议');same(p.policyRevision,c.policyRevision,'政策');same(p.physicalProof,c.physicalProof,'物证');need(hash(c.sourceEvidenceDigest),'固定来源摘要欠页');
 need(typeof p.kind==='string'&&['consume','reverse'].includes(p.kind)&&typeof p.originEventKey==='string'&&[...p.originEventKey].length>0&&[...p.originEventKey].length<=128,'kind/完整事件键不符');const q=auxNative(p.quantity.value);need(q>0n&&uuid(p.quantity.uomId),'本次原量须正');
 const supply=copy(l.supplies.get(p.sourceSupply.id)),order=copy(l.orders.get(p.subcontractOrder.id));need(supply&&order,'真实供应/委外父缺行');
 keys(supply,['id','tenant_id','created_at','created_by','version','status','subcontract_order_id','item_id','lot_id','txn_line_id','quantity','uom_id','ownership_party_id','included_in_price','ownership_kind','agreement_revision_id','native_fact_kind','effective_at','command_receipt_id','origin_event_key'],'完整161 supply');
 keys(order,['id','tenant_id','created_at','updated_at','row_version','site_id','order_no','supplier_id','work_operation_id','quantity','uom_id','unit_price','due_on','status','job_kind','conversion_order_id','current_commercial_revision_id'],'完整161委外父');
 need(supply.id===p.sourceSupply.id&&order.id===p.subcontractOrder.id&&supply.tenant_id===c.tenantId&&order.tenant_id===c.tenantId&&order.supplier_id===c.supplierId&&supply.subcontract_order_id===order.id&&supply.agreement_revision_id===p.agreementRevision.id&&supply.uom_id===p.quantity.uomId&&supply.native_fact_kind==='supply','供应/协议/UOM/供应商强父不符');
 need(supply.version===p.sourceSupply.expectedVersion&&order.row_version===p.subcontractOrder.expectedVersion,'真实根CAS已变化');const supplyVersion=next(supply.version),orderVersion=next(order.row_version);
 readCore(c.supplyCore,supply,decodeAuxSupplyCore,encodeAuxSupplyCore,'原供应core');
 const scopeIds=[];for(const [key,s]of l.supplies){need(s&&key===s.id&&uuid(s.id),'供应完整集含未知身份');const parent=l.orders.get(s.subcontract_order_id);need(parent&&parent.tenant_id===s.tenant_id,'供应真实委外父欠页');if(s.tenant_id===c.tenantId&&parent.supplier_id===c.supplierId)scopeIds.push(s.id);}
 need(c.supplierSupplyIds.every(uuid)&&new Set(c.supplierSupplyIds).size===c.supplierSupplyIds.length,'supplier scope根集合身份重复/未知');same([...c.supplierSupplyIds].sort(),scopeIds.sort(),'supplier完整根集合');need(scopeIds.includes(supply.id),'选定supply不在真实supplier scope');
 let returned=0n;const returnEvents=new Set();
 for(const [key,r]of l.returns){need(r&&uuid(r.id)&&key===r.id&&uuid(r.source_supply_id),'真实返还集合缺行/父');const source=l.supplies.get(r.source_supply_id);need(source,'返还真实supply父欠页');if(!scopeIds.includes(source.id))continue;
  keys(r,['id','tenant_id','created_at','created_by','source_supply_id','return_txn_line_id','subcontract_order_id','agreement_revision_id','quantity','uom_id','included_in_price','receipt_id','origin_event_key','quality_return_status'],'完整161实返行');
  need(uuid(r.created_by)&&uuid(r.return_txn_line_id)&&uuid(r.receipt_id)&&typeof r.created_at==='string'&&auxUtc(r.created_at)&&r.included_in_price===source.included_in_price,'实返原库存行/回执/含价父欠页');
  need(r.tenant_id===c.tenantId&&r.subcontract_order_id===source.subcontract_order_id&&r.agreement_revision_id===source.agreement_revision_id&&r.uom_id===source.uom_id,'供应商scope返还强父不符');
  need(r.quality_return_status==='complete','supplier scope存在pending/unknown返还，整根否决consume/reverse');
  const amount=auxNative(r.quantity);need(amount>0n,'实返原量欠缺');if(source.id===supply.id){returned+=amount;if(r.origin_event_key!==null){need(typeof r.origin_event_key==='string'&&r.origin_event_key.length>0&&!returnEvents.has(r.origin_event_key),'原返还事件重复/未知');returnEvents.add(r.origin_event_key);}}
 }
 const facts=[],originals=new Map(),restoredByOriginal=new Map(),eventKeys=new Set();let gross=0n,restored=0n;
 for(const [key,f]of l.facts){need(f&&uuid(f.id)&&key===f.id&&uuid(f.source_supply_id),'实际耗用全历史身份/父欠页');const source=l.supplies.get(f.source_supply_id);need(source,'耗用事实真实supply父欠页');if(!scopeIds.includes(source.id))continue;
  keys(f,[...AUX_CONSUMPTION_CORE_FIELDS],'完整161耗用事实');need(f.tenant_id===c.tenantId&&f.subcontract_order_id===source.subcontract_order_id&&f.agreement_revision_id===source.agreement_revision_id&&f.uom_id===source.uom_id,'耗用事实强父不符');readCore(c.factCores.get(f.id),f,decodeAuxConsumptionCore,encodeAuxConsumptionCore,'历史耗用core');
  if(source.id!==supply.id)continue;need(!eventKeys.has(f.origin_event_key),'同根历史事件重复');eventKeys.add(f.origin_event_key);const amount=auxNative(f.quantity);facts.push(f);if(f.kind==='consume'){originals.set(f.id,f);gross+=amount;}else{restoredByOriginal.set(f.original_consumption_id,(restoredByOriginal.get(f.original_consumption_id)??0n)+amount);restored+=amount;}
 }
 for(const [originalId,amount]of restoredByOriginal){const original=originals.get(originalId);need(original&&amount<=auxNative(original.quantity),'历史反向未指原positive或累计超原量');}
 const originalSupply=auxNative(supply.quantity),unused=originalSupply-gross+restored-returned;need(unused>=0n&&unused<=originalSupply,'原供应/全耗用/真反向/全实返预算矛盾');
 const eventKey=supply.id+':'+p.originEventKey;need(!l.events.has(eventKey)&&!eventKeys.has(p.originEventKey)&&!returnEvents.has(p.originEventKey),'同真实根原事件已生效，换command key不能重复');
 let originalConsumptionId=null;
 if(p.kind==='consume'){need(p.originalConsumption===null&&c.wrongRecordEvidence===null,'正耗不得夹原反向依据');need(q<=unused,'正耗超真实未耗预算');}
 else{
  need(ref(p.originalConsumption),'反向须完整原positive core引用');const original=originals.get(p.originalConsumption.id);need(original,'原positive事实必须当前同supply原父');same(p.originalConsumption,c.factCores.get(original.id).reference,'原positive引用');originalConsumptionId=original.id;
  const w=c.wrongRecordEvidence;need(w&&ref(w.reference)&&w.originalConsumptionId===original.id&&w.sourceSupplyId===supply.id&&w.uomId===supply.uom_id&&w.reference.id===p.physicalProof.documentRevisionId&&w.reference.contentDigest===p.physicalProof.contentDigest,'反向须独立真实未耗误记物证，不能以审批取消恢复');const wrong=auxNative(w.notActuallyConsumedQuantity),previous=restoredByOriginal.get(original.id)??0n;need(wrong>0n&&wrong<=auxNative(original.quantity)&&previous+q<=wrong&&previous+q<=auxNative(original.quantity),'累计反向超原positive或真实未耗误记观察');
 }
 const quality=p.qualityScope;keys(quality,['purpose','scopeAllocations','otherEligibilityProofs','coveredQuantity'],'完整质量意图');need(quality.purpose==='aux_consume_or_record_reverse'&&Array.isArray(quality.scopeAllocations)&&quality.scopeAllocations.length===0&&Array.isArray(quality.otherEligibilityProofs)&&quality.otherEligibilityProofs.length<=1000,'LOCAL不冒正式scope耗用/恢复');keys(quality.coveredQuantity,['value','uomId'],'完整覆盖原量');need(quality.coveredQuantity.uomId===supply.uom_id&&auxNative(quality.coveredQuantity.value)===q,'完整资格覆盖量不符');
 let covered=0n;for(const proof of quality.otherEligibilityProofs){keys(proof,['quantity','validationReportId','dependencySetId','parameterSchemaId','policyRevision','inputDigest','scopeDigest','setDigest'],'完整动作资格');keys(proof.quantity,['value','uomId'],'资格原量');need(proof.quantity.uomId===supply.uom_id&&auxNative(proof.quantity.value)>0n&&uuid(proof.validationReportId)&&uuid(proof.dependencySetId)&&uuid(proof.parameterSchemaId)&&ref(proof.policyRevision)&&hash(proof.inputDigest)&&hash(proof.scopeDigest)&&hash(proof.setDigest),'其它动作资格真实引用欠页');covered+=auxNative(proof.quantity.value);}need(covered===q,'其它动作资格未完整覆盖');
 const identities=new Set();for(const value of l.identities){need(uuid(value),'历史身份Set含未知');identities.add(value.toLowerCase());}function protect(value){if(uuid(value))identities.add(value.toLowerCase());else if(value&&typeof value==='object')for(const part of Object.values(value))protect(part);}protect(c);protect(b);protect(a);for(const record of c.factCores.values())protect(record);for(const map of [l.supplies,l.orders,l.facts,l.returns])for(const row of map.values())protect(row);
 const factId=crypto.randomUUID();need(uuid(factId)&&!identities.has(factId.toLowerCase()),'新事实身份碰撞');identities.add(factId.toLowerCase());
 const now=auxUtc(a.now??new Date().toISOString()),fact={id:factId,tenant_id:c.tenantId,created_at:now,created_by:c.actorId,effective_at:auxUtc(p.effectiveAt),command_revision_id:a.commandRevisionId,receipt_id:a.commandReceiptId,policy_revision_id:p.policyRevision.id,approval_id:a.approvalId,evidence_revision_id:a.evidenceRevisionId,source_supply_id:supply.id,subcontract_order_id:order.id,agreement_revision_id:p.agreementRevision.id,kind:p.kind,quantity:auxNativeText(q),uom_id:supply.uom_id,physical_evidence_revision_id:p.physicalProof.documentRevisionId,original_consumption_id:originalConsumptionId,origin_event_key:p.originEventKey};
 const core=encodeAuxConsumptionCore(fact),supplyAfter={...supply,version:supplyVersion},orderAfter={...order,row_version:orderVersion,updated_at:now},physicalAfter=unused+(p.kind==='reverse'?q:-q);need(physicalAfter>=0n&&physicalAfter<=originalSupply,'本次后真实供应保管预算越界');
 const rows=[{objectType:'auxiliary_consumption_fact',row:copy(fact)},{objectType:'subcontract_aux_material',row:copy(supplyAfter)},{objectType:'subcontract_order',row:copy(orderAfter)}];
 const result={rows,fact:copy(fact),core,supplyBefore:copy(supply),supplyAfter:copy(supplyAfter),physicalBefore:auxNativeText(unused),physicalAfter:auxNativeText(physicalAfter),changedVersion:{sourceSupply:{id:supply.id,version:supplyVersion},subcontractOrder:{id:order.id,version:orderVersion}},outcome:{sourceSupply:{id:supply.id,version:supplyVersion},subcontractOrder:{id:order.id,version:orderVersion},quantity:copy(p.quantity),qualityMovements:[],physicalEvidence:copy(p.physicalProof),completedAt:now,factId,kind:p.kind,originalConsumptionId,originEventKey:p.originEventKey,inventoryTxnId:null,secondDomainEffect:false},nativeAdmission:false,nativeCodecVerified:false,formalQualityEffect:false};
 const publishedFact=copy(fact),publishedSupply=copy(supplyAfter),publishedOrder=copy(orderAfter),publishedIdentities=new Set(identities);
 l.facts.set(factId,publishedFact);l.supplies.set(supply.id,publishedSupply);l.orders.set(order.id,publishedOrder);l.events.set(eventKey,factId);l.identities=publishedIdentities;return result;
}
