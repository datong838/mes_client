// @ts-nocheck — 视觉稿移植（八十六节）
import{inspectAuxReservationRaw}from './subcontractAuxReservationRaw';
import {directLocalDigest as digest} from './subcontractDirectCreditLedger';
import {auxNative,auxNativeText,auxUtc,encodeAuxSupplyCore} from './subcontractAuxSupplyCore';
import {isCalendarDate} from '../../../components/visualShared/calendarTime';

const copy=x=>structuredClone(x),MAX=9223372036854775807n;
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const hash=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
function need(x,message){if(!x)throw Error('辅料LOCAL实供：'+message);}
function version(x){need(typeof x==='string'&&/^[1-9][0-9]*$/.test(x)&&BigInt(x)<MAX,'实际版本须可推进的正BIGINT字符串');return String(BigInt(x)+1n);}
function ref(x){return x&&uuid(x.id)&&uuid(x.contentSchemaRevisionId)&&hash(x.contentDigest);}
function same(a,b,message){need(digest(a)===digest(b),message);}
function cleanJson(x){if(x===null||typeof x==='boolean')return;if(typeof x==='string'){need(!x.includes('\0')&&!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(x),'正文含非法Unicode');return;}if(typeof x==='number'){need(Number.isFinite(x)&&Number.isSafeInteger(x),'正文数值须安全整数，精确原量须字符串');return;}need(x&&typeof x==='object','正文须完整JSON，无undefined');for(const v of Object.values(x))cleanJson(v);}
function keys(x,expected,label){need(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===[...expected].sort().join(','),label+'字段不完整或含未知字段');}

// Internal kernel only. The owner supplies the private complete source and approved
// LOCAL task binding. No normal qualification, formal quality ledger, sourceUsed,
// native receipt or governance permission is manufactured here.
export function postAuxSupplyRows({context:c,business:b,authority:a,ledger:l}){
 need(c&&b&&a&&l,'上下文/业务/批准/私有账本欠页');need(typeof c.currentOwnerGuard==='function','缺实际owner当前读取代次纯守卫');need(c.currentOwnerGuard()===true,'实际owner当前读取代次已失效');
 cleanJson(b);keys(b,['businessDate','reason','approvalRef','dependencySnapshotId','payload'],'完整467 B');
 const p=b.payload;keys(p,['subcontractOrder','agreementRevision','lotId','quantity','occurredAt','custodyPartnerId','ownershipKind','ownershipPartnerId','includedInPrice','originEventKey','physicalProof','sourceBalance','stockSelection','qualityScope'],'实供payload');
 for(const name of ['parents','orders','supplies','events'])need(l[name] instanceof Map,'完整私有 '+name+' Map欠页');
 need(l.identities instanceof Set,'完整历史身份Set欠页');
 need(c.sourceComplete===true&&c.reservationsComplete===true&&c.dimensionGroupCount===0,'源/预约/群组完整性欠页');
 for(const value of [c.tenantId,c.actorId,c.siteId,c.legalEntityId,c.itemId,c.supplierId,c.sourceParentId,c.orderId,a.approvalId,a.commandReceiptId])need(uuid(value),'实际父或执行身份欠缺');
 need(typeof a.key==='string'&&[...a.key].length>=1&&[...a.key].length<=64,'LOCAL物理幂等键须1—64字符');
 need(ref(a.approvalReference)&&ref(c.statusPolicyReference)&&typeof c.supplyStatus==='string'&&c.supplyStatus.length>0,'本地批准/状态政策及真实LOCAL状态欠页');
 need(hash(a.businessDigest)&&a.businessDigest===digest(b),'批准未绑定完整B');
 need(typeof b.businessDate==='string'&&isCalendarDate(b.businessDate)&&typeof b.reason==='string'&&[...b.reason].length>=1&&[...b.reason].length<=2000,'经营日/原因不符');
 need((b.approvalRef===null||uuid(b.approvalRef))&&uuid(b.dependencySnapshotId),'批准/依赖必须保准确字段');
 need(b.approvalRef===a.approvalId,'本LOCAL实供须绑定实际独立批准');
 keys(p.subcontractOrder,['id','expectedVersion'],'委外CAS');keys(p.sourceBalance,['id','expectedVersion'],'库存CAS');keys(p.quantity,['value','uomId'],'原量');
 need(uuid(p.lotId)&&uuid(p.quantity.uomId)&&typeof p.includedInPrice==='boolean','lot/单位/含价不符');
 need(ref(p.agreementRevision)&&p.physicalProof&&uuid(p.physicalProof.documentRevisionId)&&hash(p.physicalProof.contentDigest),'协议/实物原件引用欠页');
 same(p.agreementRevision,c.agreementRevision,'当前协议原件与B不符');same(p.physicalProof,c.physicalProof,'当前实物原件与B不符');
 need(hash(c.sourceEvidenceDigest),'实际源观察摘要欠页');
 need(p.custodyPartnerId===c.supplierId&&p.subcontractOrder.id===c.orderId&&p.sourceBalance.id===c.sourceParentId,'供应商/委外/源库存错父');
 need(['self','partner'].includes(p.ownershipKind)&&(p.ownershipKind==='self'?p.ownershipPartnerId===null:uuid(p.ownershipPartnerId)),'物权条件不符');
 need(typeof p.originEventKey==='string'&&[...p.originEventKey].length>=1&&[...p.originEventKey].length<=128,'原事件键须完整1—128字符');
 keys(p.stockSelection,['kind','selectionEvidence'],'native选择');
 need(p.stockSelection.kind==='native_only'&&p.stockSelection.selectionEvidence&&uuid(p.stockSelection.selectionEvidence.documentRevisionId)&&hash(p.stockSelection.selectionEvidence.contentDigest),'本kernel仅处理有真实选择原件的native_only');
 same(p.stockSelection.selectionEvidence,c.selectionEvidence,'当前物理选择原件不符');
 const q=auxNative(p.quantity.value);need(q>0n,'实际供应量须正');
 const quality=p.qualityScope;keys(quality,['purpose','scopeAllocations','otherEligibilityProofs','coveredQuantity'],'完整质量意图');need(quality.purpose==='aux_supply'&&Array.isArray(quality.scopeAllocations)&&Array.isArray(quality.otherEligibilityProofs)&&quality.otherEligibilityProofs.length<=1000&&quality.scopeAllocations.length===0,'本LOCAL层不办理正式scope转移');
 need(quality.coveredQuantity?.uomId===p.quantity.uomId&&auxNative(quality.coveredQuantity.value)===q,'来源资格覆盖总量不符');
 let covered=0n;for(const proof of quality.otherEligibilityProofs){need(proof?.quantity?.uomId===p.quantity.uomId&&auxNative(proof.quantity.value)>0n&&uuid(proof.validationReportId)&&uuid(proof.dependencySetId)&&uuid(proof.parameterSchemaId)&&ref(proof.policyRevision)&&hash(proof.inputDigest)&&hash(proof.scopeDigest)&&hash(proof.setDigest),'本地其它用途资格引用不完整');covered+=auxNative(proof.quantity.value);}need(covered===q,'其它用途资格须完整覆盖本次量');
 const parent=copy(l.parents.get(c.sourceParentId)),order=copy(l.orders.get(c.orderId));
 need(parent&&order,'真实库存或委外父缺行，不能补0');
 keys(parent,['id','tenant_id','created_at','updated_at','row_version','location_id','lot_id','owner_partner_id','operation_type_id','stock_status','uom_id','quantity','piece_count','weight_kg','last_txn_line_id','legal_entity_id'],'完整161源库存行');
 keys(order,['id','tenant_id','created_at','updated_at','row_version','site_id','order_no','supplier_id','work_operation_id','quantity','uom_id','unit_price','due_on','status','job_kind','conversion_order_id','current_commercial_revision_id'],'完整161委外父行');
 need(parent.id===c.sourceParentId&&uuid(parent.location_id)&&parent.tenant_id===c.tenantId&&parent.legal_entity_id===c.legalEntityId&&parent.lot_id===p.lotId&&parent.uom_id===p.quantity.uomId&&parent.owner_partner_id===p.ownershipPartnerId,'源库存真实自然桶不符');
 need(parent.stock_status==='available'&&parent.operation_type_id===null&&parent.piece_count===null,'本LOCAL实供仅明确available非工序native桶，不推导根数');
 need(parent.row_version===p.sourceBalance.expectedVersion&&order.row_version===p.subcontractOrder.expectedVersion,'当前父CAS已变化');
 need(order.id===c.orderId&&order.tenant_id===c.tenantId&&order.site_id===c.siteId&&order.supplier_id===c.supplierId&&['approved','sent','part_received'].includes(order.status),'委外真实父/供应商/当前办理状态不符');
 const parentNext=version(parent.row_version),orderNext=version(order.row_version),before=auxNative(parent.quantity);
 let reserved=0n;need(Array.isArray(c.reservations),'真实预约完整集欠页');const reservationIds=new Set();
 for(const r of c.reservations){const nativeRaw=inspectAuxReservationRaw(r,parent);need(nativeRaw.state==='valid_raw_bridge'&&r.reservation_basis==='native','当前native-only预约原行不符161或不在本任务桥:'+nativeRaw.errors.join(','));need(r&&uuid(r.id)&&!reservationIds.has(r.id)&&r.tenant_id===c.tenantId&&r.balance_id===parent.id&&r.uom_id===parent.uom_id,'真实预约父链/单位/身份不符');reservationIds.add(r.id);}
 if(c.reservations.length||typeof c.currentReservationBudget==='function'){need(typeof c.currentReservationBudget==='function','缺实际native预算当前读口');const actual=c.currentReservationBudget();need(actual?.state==='complete_local_reservation_set'&&actual.universeCoverage==='complete'&&typeof actual.qualifiedHeldNative==='string'&&Array.isArray(actual.rawRows),'实际native预算/全当前仓储集合仍欠件');same([...actual.rawRows].sort((a,b)=>a.id.localeCompare(b.id)),[...c.reservations].sort((a,b)=>a.id.localeCompare(b.id)),'实际native预算原行全集不符');reserved=auxNative(actual.qualifiedHeldNative);need(auxNative(actual.heldNative)===reserved,'当前native预算与原用途资格不符');}
 need(reserved<=before&&q<=before-reserved,'实供超完整库存扣预约可用量');
 let weightDelta=null,afterWeight=null;
 if(parent.weight_kg!==null){const w=auxNative(parent.weight_kg),dw=auxNative(c.weightDebitKg);need(dw<=w,'独立实际重量出账超余额');weightDelta='-'+auxNativeText(dw);afterWeight=auxNativeText(w-dw);}else need(c.weightDebitKg===undefined||c.weightDebitKg===null,'未知库存重量不得假出重量');
 const eventKey=c.orderId+':'+p.originEventKey;need(!l.events.has(eventKey),'同委外原事件已供应，换command key不能重复');
 for(const s of l.supplies.values())need(!(s.tenant_id===c.tenantId&&s.subcontract_order_id===c.orderId&&s.origin_event_key===p.originEventKey),'供应历史中同根事件已存在');
 const allocated=new Set();for(const value of l.identities){need(uuid(value),'历史身份集合未知');allocated.add(value.toLowerCase());}
 for(const map of [l.parents,l.orders,l.supplies])for(const row of map.values()){need(row&&uuid(row.id),'私有实际行身份欠页');allocated.add(row.id.toLowerCase());}
 function protectReferences(value){if(uuid(value))allocated.add(value.toLowerCase());else if(value&&typeof value==='object')for(const part of Object.values(value))protectReferences(part);}
 protectReferences(c);protectReferences(b);protectReferences(a);
 function id(){const value=crypto.randomUUID();need(uuid(value)&&!allocated.has(value.toLowerCase()),'新身份碰撞');allocated.add(value.toLowerCase());return value;}
 const txnId=id(),lineId=id(),supplyId=id(),now=auxUtc(a.now??new Date().toISOString()),occurredAt=auxUtc(p.occurredAt),base={tenant_id:c.tenantId,created_at:now},mutable={...base,updated_at:now,row_version:'1'};
 const txn={...mutable,id:txnId,site_id:c.siteId,txn_no:'LOCAL-AUX-'+txnId,txn_kind:'issue',business_date:b.businessDate,occurred_at:occurredAt,idempotency_key:a.key,status:'posted',posted_at:now,posted_by:c.actorId,reversal_of_id:null,legal_entity_id:c.legalEntityId};
 const line={...base,id:lineId,txn_id:txnId,line_no:1};
 const data={...mutable,id:lineId,txn_id:txnId,line_no:1,location_id:parent.location_id,lot_id:p.lotId,owner_partner_id:parent.owner_partner_id,operation_type_id:null,stock_status:parent.stock_status,quantity_delta:'-'+auxNativeText(q),uom_id:p.quantity.uomId,piece_delta:null,weight_delta_kg:weightDelta,line_effect_kind:'native_change',consumption_route:null};
 const sourceAfter={...parent,quantity:auxNativeText(before-q),weight_kg:afterWeight,row_version:parentNext,updated_at:now,last_txn_line_id:lineId},orderAfter={...order,row_version:orderNext,updated_at:now};
 const supply={...base,id:supplyId,created_by:c.actorId,version:'1',status:c.supplyStatus,subcontract_order_id:c.orderId,item_id:c.itemId,lot_id:p.lotId,txn_line_id:lineId,quantity:auxNativeText(q),uom_id:p.quantity.uomId,ownership_party_id:p.ownershipPartnerId,included_in_price:p.includedInPrice,ownership_kind:p.ownershipKind,agreement_revision_id:p.agreementRevision.id,native_fact_kind:'supply',effective_at:occurredAt,command_receipt_id:a.commandReceiptId,origin_event_key:p.originEventKey};
 const core=encodeAuxSupplyCore(supply),rows=[['inventory_txn',txn],['inventory_txn_line',line],['inventory_txn_line_data',data],['inventory_balance',sourceAfter],['subcontract_order',orderAfter],['subcontract_aux_material',supply]].map(([objectType,row])=>({objectType,row}));
 const result={rows:copy(rows),sourceBefore:copy(parent),sourceAfter:copy(sourceAfter),supply:copy(supply),core,changedVersion:{sourceBalance:{id:parent.id,version:parentNext},subcontractOrder:{id:order.id,version:orderNext},sourceSupply:{id:supplyId,version:'1'}},outcome:{sourceSupply:{id:supplyId,version:'1'},subcontractOrder:{id:order.id,version:orderNext},quantity:copy(p.quantity),qualityMovements:[],physicalEvidence:copy(p.physicalProof),completedAt:now,auxMaterialRecordId:supplyId,inventoryTxnId:txnId,nativeFactKind:'supply',agreementRevisionId:p.agreementRevision.id,originEventKey:p.originEventKey,secondDomainEffect:false},nativeAdmission:false,nativeCodecVerified:false,formalQualityEffect:false};
 // Every allocation, validation, clone and core encoding above can fail without
 // touching a Map/Set. Owner-level checkpoint covers failures after publication.
 const publishedParent=copy(sourceAfter),publishedOrder=copy(orderAfter),publishedSupply=copy(supply),publishedIdentities=new Set(allocated);
 need(c.currentOwnerGuard()===true,'最终纯安装前owner/批准/权限/来源已失效');
 l.parents.set(parent.id,publishedParent);l.orders.set(order.id,publishedOrder);l.supplies.set(supplyId,publishedSupply);l.events.set(eventKey,supplyId);l.identities=publishedIdentities;
 return result;
}
