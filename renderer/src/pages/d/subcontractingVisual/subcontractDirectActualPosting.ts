// @ts-nocheck — 视觉稿移植（八十六节）
import {decimal,display} from '../materialConversionVisual/conversionLedgerModel';
import {directLocalDigest as digest} from './subcontractDirectCreditLedger';
import {inspectDirectActualSource} from './subcontractDirectActualSource';

const copy=x=>structuredClone(x),MAX=9223372036854775807n,MAX_NATIVE=99999999999999999999n;
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const hash=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
function need(value,message){if(!value)throw Error('直交实际posting：'+message);}
function native(value,label){need(typeof value==='string'&&/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(value),label+'须非负精确原量');return decimal(value);}
function integer(value,label){need(typeof value==='string'&&/^(?:0|[1-9][0-9]*)$/.test(value)&&BigInt(value)<=MAX,label+'须非负BIGINT字符串');return BigInt(value);}
function next(value,label){const n=integer(value,label);need(n>0n&&n<MAX,label+'无法推进真实正版本');return String(n+1n);}
function addNative(before,increment,label){const n=native(before,label)+increment;need(n<=MAX_NATIVE,label+'合计超numeric(20,6)');return display(n);}
function addPieces(before,increment,label){const n=integer(before,label)+increment;need(n<=MAX,label+'合计超BIGINT');return String(n);}
function rowAt(map,key,label){if(!map.has(key))return null;const row=map.get(key);need(row&&typeof row==='object'&&!Array.isArray(row),label+'存在键但原行未知');return copy(row);}
const cas=(row,column)=>row?{id:row.id,expectedVersion:row[column]}:null;
const pattern=(parent,child,availability)=>!parent?'parent_child_availability_create':!child?'child_availability_create':!availability?'availability_create':'all_existing';
function checkRef(actual,expected,label){need(digest(actual)===digest(expected),label+'须当前实际CAS或真实缺行，不能沿旧absence');}
function holdsAt(catalog,child,afterPieces){
 if(!child)return[];
 need(catalog.holds.has(child.id),'已有child完整预约集合欠页，不能补0');
 const holds=copy(catalog.holds.get(child.id));need(Array.isArray(holds),'已有child预约集合未知');
 const ids=new Set();let reserved=0n;
 for(const h of holds){need(h&&uuid(h.id)&&!ids.has(h.id),'预约hold身份欠缺或重复');ids.add(h.id);reserved+=integer(h.remainingPieces,'预约剩余根数');}
 need(reserved<=MAX&&reserved<=afterPieces,'完整预约合计超实际提交根数');
 return holds.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}

// Internal LOCAL kernel. Authority, source/event admission and transaction rollback
// belong to the owner. This function stages every row before changing the catalogs.
// beforeTarget/afterTarget contain full SQL-shaped rows, never future CAS flags.
export function postDirectActualRows({c,business,binding,authority,catalog}){
 need(c&&c.facts&&business&&binding&&authority,'当前来源/完整B/批准欠页');
 for(const name of ['parents','children','availability','groups','recognized','holds'])need(catalog?.[name] instanceof Map,'私有catalog '+name+'欠页');
 need(uuid(c.tenantId)&&uuid(c.actorId)&&uuid(c.siteId)&&uuid(authority.approvalId)&&uuid(authority.commandReceiptId),'实际租户/执行人/站点/本地批准/命令回执欠页');
 need(typeof authority.key==='string'&&authority.key.length>0&&[...authority.key].length<=64,'实际防重key须1—64字符');
 need(authority.approvalReference&&uuid(authority.approvalReference.id),'本地独立批准原件欠页');
 const f=c.facts,prepared=inspectDirectActualSource(f,{businessDate:business.request?.businessDate,reason:business.request?.reason});
 need(prepared.state==='prepared','当前完整来源未准备：'+prepared.errors.join('；'));
 need(digest(prepared.business)===digest(business)&&digest(binding.business)===digest(business),'完整业务B与当前来源/固定意图不符');
 need(binding.sourceDigest===prepared.sourceDigest,'实收固定来源摘要不符');
 const p=business.request.payload,mode=p.handoverStockMode.dimension,isGrouped=mode.dimensionMode==='group_managed';
 need(p.handoverStockMode.kind==='create_actual','只接受本次真实新实收');
 need(mode.dimensionMode==='native_only'||isGrouped&&Array.isArray(mode.groupTargets)&&mode.groupTargets.length>=1&&mode.groupTargets.length<=500,'须明确native或1—500指定群组目标');
 const quantity=p.quantity.value,q=native(quantity,'本次原量');need(q>0n,'本次原量须正');
 const entries=isGrouped?mode.groupTargets.map(groupTarget=>{const source=Array.isArray(f.targetParts)?f.targetParts.find(x=>x.clientTargetKey===groupTarget.clientTargetKey):{clientTargetKey:groupTarget.clientTargetKey,target:f.target,group:f.group,measurement:f.measurement,measurementReference:c.measurementReference};need(source&&source.target,'原分量稳定键未定位真实目标来源');return{groupTarget,source};}):[];
 let pc=isGrouped?0n:null,totalNative=0n;const targetKeys=new Set();
 for(const {groupTarget}of entries){need(!targetKeys.has(groupTarget.clientTargetKey),'目标稳定键重复');targetKeys.add(groupTarget.clientTargetKey);const n=integer(groupTarget.pieceCount,'本次分量根数'),v=native(groupTarget.nativeQuantity.value,'本次分量原量');need(n>0n&&v>0n&&groupTarget.nativeQuantity.uomId===p.quantity.uomId,'分量原量/根数/单位不符');pc+=n;totalNative+=v;}
 if(isGrouped)need(pc<=MAX&&totalNative===q,'全部群组分量须恰等完整原量且根数合计不溢出');
 const pieces=pc===null?null:String(pc),physicalReceipt=p.handoverStockMode.physicalReceiptEvidence;
 const lotId=p.lotId,locationId=p.handoverStockMode.externalLocationId,ownerRaw=c.ownershipMapping?.rawOwnerPartnerId;
 need(ownerRaw===null||uuid(ownerRaw),'真实raw货权须UUID或明确自有NULL');
 need(uuid(c.ownershipMapping?.legalEntityId)&&uuid(f.lot?.itemId),'真实法人/物料父欠页');
 need(f.lot.specRevisionId===null||uuid(f.lot.specRevisionId),'规格原值须UUID或明确NULL');
 const oldParent=rowAt(catalog.parents,lotId,'目标parent');
 if(oldParent){
  need(uuid(oldParent.id)&&oldParent.tenant_id===c.tenantId&&oldParent.location_id===locationId&&oldParent.lot_id===lotId&&oldParent.uom_id===p.quantity.uomId&&oldParent.owner_partner_id===ownerRaw&&oldParent.legal_entity_id===c.ownershipMapping.legalEntityId&&oldParent.stock_status==='hold'&&oldParent.operation_type_id===null,'实际parent不属于当前自然bucket');
  next(oldParent.row_version,'parent版本');native(oldParent.quantity,'parent原量');
  if(oldParent.piece_count!==null)integer(oldParent.piece_count,'parent根数');
  if(oldParent.weight_kg!==null)native(oldParent.weight_kg,'parent重量');
 }
 for(const {state,sourceTarget}of isGrouped?entries.map(x=>({state:x.groupTarget.targetState,sourceTarget:x.source.target})):[{state:mode.nativeTarget,sourceTarget:f.target}]){
  checkRef(state.parentBalance??null,cas(oldParent,'row_version'),'目标parent');
  need(state.destinationLocationId===locationId&&state.bucketIdentityDigest===sourceTarget.bucketIdentityDigest,'目标位置/bucket原证不符');
 }
 const now=new Date().toISOString(),tenant_id=c.tenantId,created_by=c.actorId,base={tenant_id,created_at:now},auth={...base,created_by},mutable={...base,updated_at:now,row_version:'1'};
 need(catalog.identities===undefined||catalog.identities instanceof Set,'私有历史身份全集必须是Set');
 const allocated=new Set(catalog.identities??[]);for(const value of allocated)need(uuid(value),'私有历史身份全集含未知身份');
 for(const map of [catalog.parents,catalog.children,catalog.availability,catalog.groups])for(const row of map.values())if(row?.id)allocated.add(row.id);
 function id(){const value=crypto.randomUUID();need(uuid(value)&&!allocated.has(value),'新身份与已存在或本次身份冲突');allocated.add(value);return value;}
 const receiptId=id(),receiptLineId=id(),sourceBindingId=id(),txnId=id(),lineId=id(),dispatchId=id(),dispatchLineId=id(),handoverId=id(),evidenceId=id();
 let newGroupCount=0;const plans=[],seenGroups=new Set(),recognitionKeys=new Set();
 for(const {groupTarget,source}of entries){
  let group=null,oldGroup=null,recognitionKey=null,oldChild=null,oldAvailability=null;
  const targetState=groupTarget.targetState,partPieces=integer(groupTarget.pieceCount,'分量根数');
  const choice=groupTarget.groupChoice;
  if(choice.kind==='existing_group'){
   oldGroup=rowAt(catalog.groups,choice.group.id,'原认可group');
   need(oldGroup&&oldGroup.tenant_id===c.tenantId&&oldGroup.lot_id===lotId&&oldGroup.source_evidence_digest===choice.group.sourceEvidenceDigest,'原group/lot/完整原证不符');group=copy(oldGroup);
  }else{
   need(choice.kind==='new_measured_group'&&uuid(c.millimeterUomId),'新群组认可来源或毫米单位欠页');
   const measurementReference=source.measurementReference;
   need(measurementReference&&uuid(measurementReference.id)&&uuid(measurementReference.contentSchemaRevisionId)&&hash(measurementReference.contentDigest)&&choice.measurementEvidence.documentRevisionId===measurementReference.id&&choice.measurementEvidence.contentDigest===measurementReference.contentDigest&&source.measurement?.id===measurementReference.id&&source.measurement?.digest===measurementReference.contentDigest,'每个新group须本分量完整真实量测DocRef，不能借另一分量原件');
   recognitionKey=physicalReceipt.id+':'+choice.clientGroupKey;
   need(!catalog.recognized.has(recognitionKey)&&!recognitionKeys.has(recognitionKey),'原指定量测group已认可或键重复，须按原group重新准备，不能再出生');recognitionKeys.add(recognitionKey);
   const groupId=id(),sourceBody={measurementReference:copy(measurementReference),measurement:copy(source.measurement),physicalReceiptReference:copy(physicalReceipt),approvalReference:copy(authority.approvalReference),clientTargetKey:groupTarget.clientTargetKey,localRecognitionOnly:true};
   group={...auth,id:groupId,lot_id:lotId,group_no:'LOCAL-DIRECT-'+groupId,length_mm:choice.lengthMm,source_kind:'approved_attestation',recognition_policy_revision_id:choice.recognitionPolicyRevisionId,source_report_line_id:null,source_report_line_created_at:null,source_inspection_id:null,source_result_set_revision_id:null,source_measurement_id:null,source_document_revision_id:measurementReference.id,approval_id:authority.approvalId,source_numeric_value:choice.lengthMm,source_uom_id:c.millimeterUomId,conversion_id:null,conversion_observed_version:null,conversion_factor:null,source_evidence_body:sourceBody,source_evidence_digest:digest(sourceBody),receipt_id:authority.commandReceiptId};newGroupCount++;
  }
  need(!seenGroups.has(group.id),'本原件不可对同一group重复推进child版本');seenGroups.add(group.id);
  if(oldParent)oldChild=rowAt(catalog.children,oldParent.id+':'+group.id,'目标child');
  if(oldChild){
   need(uuid(oldChild.id)&&oldChild.tenant_id===c.tenantId&&oldChild.parent_balance_id===oldParent.id&&oldChild.lot_id===lotId&&oldChild.dimension_group_id===group.id,'真实child与parent/lot/group不符');
   next(oldChild.lifecycle_version,'child版本');integer(oldChild.piece_count,'child原根数');
   oldAvailability=rowAt(catalog.availability,oldChild.id,'目标availability');
  }
  if(oldAvailability){
   need(uuid(oldAvailability.id)&&oldAvailability.tenant_id===c.tenantId&&oldAvailability.parent_balance_id===oldParent.id&&oldAvailability.dimension_balance_id===oldChild.id,'availability真实父子归属不符');
   next(oldAvailability.lifecycle_version,'availability版本');
   need(['complete','incomplete'].includes(oldAvailability.completeness)&&hash(oldAvailability.source_set_digest),'原availability完整性/来源摘要未知');
   need(oldAvailability.completeness==='incomplete'?oldAvailability.reserved_piece_count===null:oldAvailability.reserved_piece_count!==null,'原availability NULL语义不符');
   if(oldAvailability.reserved_piece_count!==null)integer(oldAvailability.reserved_piece_count,'原availability预约根数');
   const pointers=[oldAvailability.last_resolution_id,oldAvailability.last_availability_resolution_id];need(pointers.every(x=>x===null||uuid(x))&&pointers.filter(x=>x!==null).length===1,'原availability须恰一真实前处置指针');
  }
  need(targetState.targetPattern===pattern(oldParent,oldChild,oldAvailability),'真实目标存在态已变，不重复用absence');
  checkRef(targetState.dimensionBalance??null,cas(oldChild,'lifecycle_version'),'目标child');checkRef(targetState.availability??null,cas(oldAvailability,'lifecycle_version'),'目标availability');
  const afterPieces=oldChild?integer(oldChild.piece_count,'child根数')+partPieces:partPieces;need(afterPieces<=MAX,'child提交根数超BIGINT');
  const holds=holdsAt(catalog,oldChild,oldChild?integer(oldChild.piece_count,'原child根数'):0n);
  if(oldChild){need(source.target.holdSetCoverage==='complete'&&Array.isArray(source.target.reservationHolds),'当前源未完整冻结真实child预约集合');const observed=copy(source.target.reservationHolds).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);need(digest(observed)===digest(holds),'当前源与真实catalog预约集合已变化');}
  plans.push({groupTarget,group,oldGroup,recognitionKey,oldChild,oldAvailability,afterPieces,holds});
 }
 if(!isGrouped)need(mode.nativeTarget.targetPattern===(oldParent?'parent_existing':'parent_create'),'native真实目标存在态已变');
 const beforeParts=plans.map(x=>({clientTargetKey:x.groupTarget.clientTargetKey,pattern:pattern(oldParent,x.oldChild,x.oldAvailability),parent:copy(oldParent),child:copy(x.oldChild),availability:copy(x.oldAvailability),group:copy(x.oldGroup),holds:copy(x.holds)}));
 const beforeTarget=beforeParts.length===1?(({clientTargetKey,...snapshot})=>snapshot)(beforeParts[0]):{pattern:isGrouped?'multi_group_targets':oldParent?'parent_existing':'parent_create',parent:copy(oldParent),child:null,availability:null,group:null,holds:null,...(isGrouped?{targets:beforeParts}:{})};
 // Weight is independent evidence. Missing weight stays NULL, including native-only
 // receipts; an original kg quantity alone is not a platform-wide weight conversion.
 const partWeights=entries.map(x=>x.source.measurement?.weightKg??null);
 const measuredWeight=isGrouped&&Array.isArray(f.targetParts)?partWeights.every(x=>x!==null)?display(partWeights.reduce((n,x)=>n+native(x,'分量独立重量'),0n)):null:f.measurement?.weightKg??null;
 const weight=f.receivedWeightKg??measuredWeight;
 if(weight!==null)native(weight,'实际独立重量');
 const parent=oldParent?{...oldParent,updated_at:now,row_version:next(oldParent.row_version,'parent版本'),quantity:addNative(oldParent.quantity,q,'parent原量'),piece_count:pc===null||oldParent.piece_count===null?null:addPieces(oldParent.piece_count,pc,'parent根数'),weight_kg:weight===null||oldParent.weight_kg===null?null:addNative(oldParent.weight_kg,native(weight,'本次重量'),'parent重量'),last_txn_line_id:lineId}:{...mutable,id:id(),location_id:locationId,lot_id:lotId,owner_partner_id:ownerRaw,operation_type_id:null,stock_status:'hold',uom_id:p.quantity.uomId,quantity,piece_count:pieces,weight_kg:weight,last_txn_line_id:lineId,legal_entity_id:c.ownershipMapping.legalEntityId};
 const receipt={...mutable,id:receiptId,site_id:c.siteId,receipt_no:'LOCAL-GR-'+receiptId,supplier_id:f.purchase.supplierId,received_at:p.handoverAt,inventory_txn_id:txnId,status:'posted',legal_entity_id:c.ownershipMapping.legalEntityId,receipt_mode:'planned',command_receipt_id:authority.commandReceiptId,exception_permission_id:null};
 const receiptLine={...mutable,id:receiptLineId,receipt_id:receiptId,line_no:1,purchase_order_line_id:p.purchaseOrderLine.id,lot_id:lotId,received_qty:quantity,uom_id:p.quantity.uomId,received_weight_kg:weight,destination_location_id:locationId,item_id:f.lot.itemId,spec_revision_id:f.lot.specRevisionId,owner_partner_id:ownerRaw,supplier_delivery_ref:p.sourceDeliveryKey,source_digest:binding.sourceDigest,price_state:'pending',confirmation_state:'temporary',current_commercial_revision_id:null};
 const sourceBinding={...auth,id:sourceBindingId,receipt_id:receiptId,receipt_line_id:receiptLineId,purchase_order_line_id:p.purchaseOrderLine.id,quantity,uom_id:p.quantity.uomId,binding_kind:'planned',exception_permission_id:null,impact_snapshot_id:null,command_receipt_id:authority.commandReceiptId};
 const receiptEvidence={...auth,id:evidenceId,receipt_id:receiptId,document_revision_id:physicalReceipt.id,receipt_line_id:receiptLineId};
 const txn={...mutable,id:txnId,site_id:c.siteId,txn_no:'LOCAL-RCV-'+txnId,txn_kind:'receipt',business_date:business.request.businessDate,occurred_at:p.handoverAt,idempotency_key:authority.key,status:'posted',posted_at:now,posted_by:c.actorId,reversal_of_id:null,legal_entity_id:c.ownershipMapping.legalEntityId};
 const line={...base,id:lineId,txn_id:txnId,line_no:1},data={...mutable,id:lineId,txn_id:txnId,line_no:1,location_id:locationId,lot_id:lotId,owner_partner_id:ownerRaw,operation_type_id:null,stock_status:'hold',quantity_delta:quantity,uom_id:p.quantity.uomId,piece_delta:pieces,weight_delta_kg:weight,line_effect_kind:'native_change',consumption_route:null};
 const postedPlans=[];
 for(const plan of plans){
  const {groupTarget,group,oldChild,oldAvailability,afterPieces,holds}=plan,pieces=groupTarget.pieceCount;
  const allocationId=id(),resolutionId=id(),childId=oldChild?.id??id(),availabilityId=oldAvailability?.id??id();
  const child=oldChild?{...oldChild,piece_count:String(afterPieces),lifecycle_version:next(oldChild.lifecycle_version,'child版本'),last_allocation_id:allocationId}:{...auth,id:childId,parent_balance_id:parent.id,lot_id:lotId,dimension_group_id:group.id,piece_count:pieces,lifecycle_version:'1',last_allocation_id:allocationId};
  const allocation={...auth,id:allocationId,inventory_txn_line_id:lineId,inventory_txn_line_created_at:now,parent_balance_id:parent.id,dimension_group_id:group.id,dimension_balance_id:child.id,piece_delta:pieces,change_kind:oldChild?'updated':'created',before_version:oldChild?.lifecycle_version??null,after_version:child.lifecycle_version,before_piece_count:oldChild?.piece_count??null,after_piece_count:child.piece_count,parent_observed_version:oldParent?.row_version??parent.row_version,receipt_id:authority.commandReceiptId};
  const reserved=holds.reduce((n,h)=>n+integer(h.remainingPieces,'完整hold根数'),0n),sourceSetBody={scope:'private-complete-reservation-holds',parentBalanceId:parent.id,dimensionBalanceId:child.id,reservationHolds:copy(holds),knownComplete:true},sourceSetDigest=digest(sourceSetBody);
  const availability=oldAvailability?{...oldAvailability,reserved_piece_count:String(reserved),completeness:'complete',lifecycle_version:next(oldAvailability.lifecycle_version,'availability版本'),source_set_digest:sourceSetDigest,last_resolution_id:null,last_availability_resolution_id:resolutionId}:{...auth,id:availabilityId,parent_balance_id:parent.id,dimension_balance_id:child.id,reserved_piece_count:String(reserved),completeness:'complete',lifecycle_version:'1',source_set_digest:sourceSetDigest,last_resolution_id:null,last_availability_resolution_id:resolutionId};
  const resolution={...auth,id:resolutionId,parent_balance_id:parent.id,dimension_balance_id:child.id,availability_state_id:availability.id,operation:'composite',change_kind:oldAvailability?'updated':'created',before_version:oldAvailability?.lifecycle_version??null,after_version:availability.lifecycle_version,before_completeness:oldAvailability?.completeness??null,after_completeness:'complete',before_reserved_piece_count:oldAvailability?.reserved_piece_count??null,after_reserved_piece_count:String(reserved),previous_legacy_resolution_id:oldAvailability?.last_resolution_id??null,previous_availability_resolution_id:oldAvailability?.last_availability_resolution_id??null,source_set_body:sourceSetBody,source_set_digest:sourceSetDigest,policy_revision_id:f.policy.id,receipt_id:authority.commandReceiptId,resolved_at:now};
  postedPlans.push({...plan,child,availability,allocation,resolution});
 }
 const dispatch={...mutable,id:dispatchId,subcontract_order_id:p.subcontractOrder.id,inventory_txn_id:txnId,dispatched_at:p.handoverAt,carrier_id:null,dispatch_kind:'direct_handover',supplier_id:c.supplierId,agreement_revision_id:p.agreementRevisionId,direct_handover_id:handoverId};
 const dispatchLine={...base,id:dispatchLineId,row_version:'1',dispatch_id:dispatchId,line_no:1,inventory_txn_line_id:lineId,lot_id:lotId,quantity,uom_id:p.quantity.uomId};
 const handover={...auth,id:handoverId,subcontract_order_id:p.subcontractOrder.id,dispatch_id:dispatchId,dispatch_line_id:dispatchLineId,dispatch_kind:'direct_handover',supplier_id:c.supplierId,agreement_revision_id:p.agreementRevisionId,purchase_order_line_id:p.purchaseOrderLine.id,goods_receipt_id:receiptId,goods_receipt_line_id:receiptLineId,goods_receipt_source_digest:binding.sourceDigest,inventory_txn_id:txnId,inventory_txn_kind:'receipt',inventory_txn_line_id:lineId,inventory_txn_line_created_at:now,location_id:locationId,lot_id:lotId,quantity,uom_id:p.quantity.uomId,ownership_kind:ownerRaw===null?'self':'partner',owner_partner_id:ownerRaw,stock_effect_mode:'create_actual',origin_namespace:p.originNamespace,origin_event_key:p.originEventKey,source_delivery_key:p.sourceDeliveryKey,source_line_key:p.sourceLineKey,handover_at:p.handoverAt,evidence_schema_revision_id:physicalReceipt.contentSchemaRevisionId,evidence_document_revision_id:physicalReceipt.id,evidence_digest:physicalReceipt.contentDigest,policy_revision_id:f.policy.id,approval_id:authority.approvalId,command_receipt_id:authority.commandReceiptId,receipt_source_binding_id:sourceBindingId};
 const pairs=[['goods_receipt',receipt],['goods_receipt_line',receiptLine],['receipt_source_binding',sourceBinding],['receipt_source_evidence',receiptEvidence],['inventory_txn',txn],['inventory_txn_line',line],['inventory_txn_line_data',data],['inventory_balance',parent],...postedPlans.filter(x=>x.recognitionKey!==null).map(x=>['material_dimension_group',x.group]),...postedPlans.flatMap(x=>[['inventory_dimension_balance',x.child],['inventory_dimension_txn_allocation',x.allocation],['inventory_dimension_availability_state',x.availability],['inventory_dimension_availability_resolution',x.resolution]]),['subcontract_dispatch',dispatch],['subcontract_dispatch_line',dispatchLine],['subcontract_direct_handover',handover]];
 const rows=pairs.map(([objectType,row])=>({objectType,row:copy(row)}));
 const outcome={handoverId,dispatchLineId,inventoryTxnId:txnId,dimensionAllocations:postedPlans.map(x=>({allocationId:x.allocation.id,txnLine:{id:lineId,createdAt:now},parentBalanceId:parent.id,dimensionBalanceId:x.child.id,dimensionGroupId:x.group.id,signedPieceDelta:x.groupTarget.pieceCount})),createdGroupMappings:postedPlans.filter(x=>x.recognitionKey!==null).map(x=>({clientGroupKey:x.groupTarget.groupChoice.clientGroupKey,dimensionGroupId:x.group.id})),stockEffectMode:'create_actual',createdInventoryTxnId:txnId,createdGoodsReceiptLineId:receiptLineId,actualGoodsReceiptLineId:receiptLineId,actualCreditLine:{id:lineId,createdAt:now}};
 const afterParts=postedPlans.map(x=>({clientTargetKey:x.groupTarget.clientTargetKey,pattern:'all_existing',parent:copy(parent),child:copy(x.child),availability:copy(x.availability),group:copy(x.group),holds:copy(x.holds)}));
 const afterTarget=afterParts.length===1?(({clientTargetKey,...snapshot})=>snapshot)(afterParts[0]):{pattern:isGrouped?'multi_group_targets':'parent_existing',parent:copy(parent),child:null,availability:null,group:null,holds:null,...(isGrouped?{targets:afterParts}:{})};
 const parentPublication=copy(parent),partPublications=postedPlans.map(x=>({recognitionKey:x.recognitionKey,group:copy(x.group),child:copy(x.child),availability:copy(x.availability),newChild:!x.oldChild})),identitiesPublication=new Set(allocated);
 const identityProperty=Object.getOwnPropertyDescriptor(catalog,'identities');need(identityProperty?identityProperty.writable===true:Object.isExtensible(catalog),'私有catalog身份全集不能发布');
 // All validation, allocation and byte-copying precede plain private Map publication.
 catalog.parents.set(lotId,parentPublication);
 for(const x of partPublications){if(x.recognitionKey!==null){catalog.groups.set(x.group.id,x.group);catalog.recognized.set(x.recognitionKey,x.group.id);}catalog.children.set(parent.id+':'+x.group.id,x.child);catalog.availability.set(x.child.id,x.availability);if(x.newChild)catalog.holds.set(x.child.id,[]);}
 catalog.identities=identitiesPublication;
 return{rows,outcome,beforeTarget,afterTarget,beforeTargets:beforeParts,afterTargets:afterParts,newGroupCount};
}
