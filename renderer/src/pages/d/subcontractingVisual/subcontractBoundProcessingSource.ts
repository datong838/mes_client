// @ts-nocheck — 视觉稿移植（八十六节）
import {openBoundReceiptTask,saveBoundReceiptDraft,approveBoundReceipt,executeBoundReceipt,queryBoundReceipt,boundReceiptTaskView,boundReceiptPending,canReadBoundReceiptResult} from './subcontractBoundReceiptTask';
import {decimal,display} from '../materialConversionVisual/conversionLedgerModel';
import {sha256} from '../../../components/visualShared/localDigest';
import {isOffsetDateTime} from '../../../components/visualShared/calendarTime';

// Private local provenance, not an enterprise historical-input issuer.
const books=new WeakMap(),copy=x=>structuredClone(x),id=()=>crypto.randomUUID();
const canon=x=>Array.isArray(x)?'['+x.map(canon).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}':JSON.stringify(x);
const digest=x=>sha256(canon(x));
const same=(a,b)=>canon(a)===canon(b);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&same(Object.keys(x).sort(),[...keys].sort());
const positive=x=>typeof x==='string'&&decimal(x)!==null&&decimal(x)>0n;
const pieces=x=>typeof x==='string'&&/^[1-9][0-9]*$/.test(x)&&BigInt(x)<=9223372036854775807n;
const readable=c=>c.condition==='ready'&&['coordinator','reviewer','warehouse'].includes(c.role);

export function inspectProcessingLineage(f){
 const errors=[];
 if(!f||f.scope!=='private_local_historical_seed')return{errors:['历史源不是本私有指定原件'],availableNative:null,availablePieces:null};
 const n=f.negative,a=f.dimensionAllocation,t=f.transfer,p=f.priorAttributions;
 if(!n||!a||!t||!n.line||!f.originalDimension||!f.dispatchCustody||!positive(f.originalNative)||!pieces(f.originalPieces)||!Array.isArray(p)||!Array.isArray(f.reversals)||!Array.isArray(f.conversionAliases))return{errors:['历史链欠页'],availableNative:null,availablePieces:null};
 if(!same(n.line,f.originalInputLine)||!isOffsetDateTime(n.line?.createdAt)||n.processingReceiptId!==f.processingReceiptId||n.orderId!==f.orderId||n.dispatchLineId!==f.dispatchLineId)errors.push('原input全时间/processing receipt/订单/dispatch关联不符');
 if(!same(a.txnLine,n.line)||a.txnId!==n.txnId||a.parentBalanceId!==n.parentBalanceId||a.dimensionBalanceId!==f.originalDimension.id||a.dimensionGroupId!==f.originalGroupId||a.locationId!==f.processingLocationId||a.lotId!==f.rawLotId||a.uomId!==f.sourceUomId)errors.push('原负line→维度allocation→父子/group/位置/lot/unit关联不符');
 if(!positive(f.originalNative)||!pieces(f.originalPieces)||n.signedNative!=='-'+f.originalNative||a.signedPieces!=='-'+f.originalPieces)errors.push('原实际负投入双轴不符');
 if(t.sourceParentId!==f.dispatchCustody.id||t.orderId!==f.orderId||t.dispatchLineId!==f.dispatchLineId||t.lotId!==f.rawLotId||t.uomId!==f.sourceUomId||t.targetParentId!==n.parentBalanceId||t.targetLocationId!==f.processingLocationId||t.sourceLocationId===t.targetLocationId||t.nativeQuantity!==f.originalNative||t.pieceCount!==f.originalPieces)errors.push('原调位事实不能证明实际加工位置来源');
 if([t.sourceBeforeNative,t.sourceAfterNative,t.targetBeforeNative,t.targetAfterNative].some(x=>typeof x!=='string'||decimal(x)===null)||decimal(t.sourceBeforeNative)-decimal(t.sourceAfterNative)!==decimal(f.originalNative)||decimal(t.targetAfterNative)-decimal(t.targetBeforeNative)!==decimal(f.originalNative))errors.push('原调位两侧实际量不守恒');
 if(f.dimensionBeforeNative!==f.originalNative||f.dimensionBeforePieces!==f.originalPieces||f.dimensionAfterNative!=='0'||f.dimensionAfterPieces!=='0'||f.currentPhysicalNative!=='0')errors.push('原负投入前后物量不闭合，不能把待归属当现存');
 // This seed has a fully enumerated local history. Non-empty reversals/aliases require a distinct decoder.
 if(f.historyCoverage!=='complete_private_seed'||f.reversals.length||f.conversionAliases.length)errors.push('正反/转换别名尚未有本路径解码，不能按空历史授预算');
 let used=0n,usedPieces=0n;const keys=new Set();
 for(const row of p){
  if(!row||!positive(row.nativeQuantity)||!pieces(row.pieceCount)||!same(row.originalInputLine,f.originalInputLine)||row.processingReceiptId!==f.processingReceiptId||row.orderId!==f.orderId||row.dispatchLineId!==f.dispatchLineId||keys.has(row.id)){errors.push('既有归属重复或未指向同一原事实');continue;}
  keys.add(row.id);used+=decimal(row.nativeQuantity);usedPieces+=BigInt(row.pieceCount);
 }
 const roots=f.originalRootIds,seenRoots=new Set();
 if(!Array.isArray(roots)||roots.length!==Number(f.originalPieces)||new Set(roots).size!==roots.length||roots.some(x=>typeof x!=='string'||!x))return{errors:[...errors,'原加工逐根身份欠缺或重复'],availableNative:null,availablePieces:null};
 for(const row of p){if(!Array.isArray(row?.rootIds)||row.rootIds.length!==Number(row.pieceCount)||!positive(row.nativeQuantity)||decimal(row.nativeQuantity)!==BigInt(row.rootIds?.length??0)*decimal('2')){errors.push('已归属双轴与具体原根数身份不符');continue;}for(const root of row.rootIds){if(!roots?.includes(root)||seenRoots.has(root))errors.push('同一原加工根已被既有归属占用或根身份不符');seenRoots.add(root);}}
 const original=decimal(f.originalNative),originalPieces=pieces(f.originalPieces)?BigInt(f.originalPieces):null;
 if(original===null||originalPieces===null||used>original||usedPieces>originalPieces)errors.push('原归属合计超实际负投入');
 return{errors,availableNative:errors.length?null:display(original-used),availablePieces:errors.length?null:String(originalPieces-usedPieces)};
}

export function openBoundProcessingSource(ports,seed){
 const token=Object.freeze({}),processingLocationId=id(),originalTxnId=id();
 const f={scope:'private_local_historical_seed',historyCoverage:'complete_private_seed',orderId:seed.order.id,dispatchLineId:seed.dispatchLineId,rawLotId:seed.rawLotId,sourceUomId:seed.unit,dispatchCustody:copy(seed.custody),originalInputLine:copy(seed.input),processingReceiptId:seed.processingReceiptId,processingLocationId,originalDimension:copy(seed.dimension.balance),originalGroupId:seed.dimension.groupId,originalNative:'20',originalPieces:'10',dimensionBeforeNative:'20',dimensionBeforePieces:'10',dimensionAfterNative:'0',dimensionAfterPieces:'0',currentPhysicalNative:'0',transfer:{id:id(),txnId:id(),sourceParentId:seed.custody.id,sourceLocationId:id(),targetParentId:seed.dimension.parent.id,targetLocationId:processingLocationId,orderId:seed.order.id,dispatchLineId:seed.dispatchLineId,lotId:seed.rawLotId,uomId:seed.unit,nativeQuantity:'20',pieceCount:'10',sourceBeforeNative:'60',sourceAfterNative:'40',targetBeforeNative:'0',targetAfterNative:'20'},negative:{line:copy(seed.input),txnId:originalTxnId,processingReceiptId:seed.processingReceiptId,orderId:seed.order.id,dispatchLineId:seed.dispatchLineId,parentBalanceId:seed.dimension.parent.id,signedNative:'-20'},dimensionAllocation:{id:id(),txnLine:copy(seed.input),txnId:originalTxnId,parentBalanceId:seed.dimension.parent.id,dimensionBalanceId:seed.dimension.balance.id,dimensionGroupId:seed.dimension.groupId,locationId:processingLocationId,lotId:seed.rawLotId,uomId:seed.unit,signedPieces:'-10'},priorAttributions:[{id:id(),receiptId:id(),originalInputLine:copy(seed.input),processingReceiptId:seed.processingReceiptId,orderId:seed.order.id,dispatchLineId:seed.dispatchLineId,nativeQuantity:'12',pieceCount:'6'}],reversals:[],conversionAliases:[],meaning:'合成历史原调位20→实际负投入20/10根→已归属12/6根；余8/4根是责任可归属额度，原加工位置当前物量0；不是native已发行历史凭证'};
 f.originalRootIds=Array.from({length:10},()=>id());f.priorAttributions[0].rootIds=f.originalRootIds.slice(0,6);f.originalAvailability=copy(seed.dimension.availability);
 const checked=inspectProcessingLineage(f);if(checked.errors.length)throw Error(checked.errors.join('；'));
 const reference=ports.issue('bound_source',f),o={ports,lineage:f,lineageReference:reference,measurements:[],pieceUomId:id(),conversionRuleRevisionId:id(),policyId:id(),destinationId:id(),recognitionPolicyId:id(),outputs:[]};
 o.taskOwner=openBoundReceiptTask({current:()=>taskCurrent(o),issue:ports.issue,begin:()=>({main:ports.snapshot(),lineage:copy(o.lineage),lineageReference:copy(o.lineageReference),outputs:copy(o.outputs)}),rollback:saved=>{ports.rollback(saved.main);o.lineage=saved.lineage;o.lineageReference=saved.lineageReference;o.outputs=saved.outputs;},commit:saved=>ports.commit?.(saved.main),apply:(business,binding,key)=>applyBoundOutput(o,business,binding,key)});books.set(token,o);return token;
}

export function makeBoundMeasurement(token){const o=books.get(token),c=o?.ports.current();return o&&readable(c)?{observedAt:'2026-10-28T11:00:00.123456+08:00',sourceNative:'6',sourcePieces:'3',outputNative:'3',outputPieces:'3',outputWeightKg:'6',lengthMm:'2000',observedLossKg:'0',reason:'原加工三根保持形态，独立点数/称重/测长后回收；本次不再加工'}:null;}

export function registerBoundMeasurement(token,input){
 const o=books.get(token),c=o?.ports.current();if(!o||!readable(c)||c.role!=='warehouse'||c.pending||boundReceiptPending(o.taskOwner))return{status:'unavailable'};
 const errors=[],checked=inspectProcessingLineage(o.lineage);
 if(!exact(input,['observedAt','sourceNative','sourcePieces','outputNative','outputPieces','outputWeightKg','lengthMm','observedLossKg','reason']))return{status:'blocked',errors:['量测字段须完整且无夹带']};
 if(typeof input.observedAt!=='string'||!isOffsetDateTime(input.observedAt))errors.push('量测时刻须完整时区与有效日期');
 if(typeof input.reason!=='string'||[...input.reason].length<1||[...input.reason].length>2000)errors.push('量测原因须1—2000字符');
 if(!positive(input.sourceNative)||!pieces(input.sourcePieces)||!positive(input.outputNative)||!pieces(input.outputPieces)||!positive(input.outputWeightKg)||!positive(input.lengthMm))errors.push('来源、产出、根数、重量与长度须各自准确正量');
 errors.push(...checked.errors);
 if(!errors.length){
  if(decimal(input.sourceNative)>decimal(checked.availableNative)||BigInt(input.sourcePieces)>BigInt(checked.availablePieces))errors.push('超同一原负投入尚未归属双轴额度');
  if(decimal(input.sourceNative)!==BigInt(input.sourcePieces)*decimal('2'))errors.push('来源选量须匹配原实际负投入量测2kg/根');
  // A narrowly named no-further-processing observation, explicitly not an industry conversion formula.
  if(decimal(input.outputNative)!==BigInt(input.outputPieces)*decimal('1')||input.outputPieces!==input.sourcePieces||decimal(input.outputWeightKg)!==decimal(input.sourceNative)||decimal(input.lengthMm)!==decimal('2000')||typeof input.observedLossKg!=='string'||decimal(input.observedLossKg)!==0n)errors.push('本指定保持原根形态路径须独立量测吻合；其它变化/损耗须另取实际来源及批准，不能自动换算或填损耗');
 }
 if(errors.length)return{status:'blocked',errors};
 const before=o.ports.snapshot();
 try{
  const sequence=String(o.measurements.length+1),body={edition:'subcontract-bound-measurement.local.1',sequence,sourceFrame:c.epoch,order:copy(c.order),custody:copy(c.custody),actorId:c.actorId,sourceLineage:copy(o.lineageReference),sourceLineageDigest:digest(o.lineage),originalInputLine:copy(o.lineage.originalInputLine),originalProcessingReceiptId:o.lineage.processingReceiptId,sourceUomId:o.lineage.sourceUomId,outputUomId:o.pieceUomId,outputLotId:id(),selectedRootIds:availableRoots(o.lineage).slice(0,Number(input.sourcePieces)),input:copy(input),localConversion:{revisionId:o.conversionRuleRevisionId,sourceSelectionRule:'original_negative_measurement_2kg_per_piece',outputRule:'independent_count_weight_length_no_further_processing',scope:'仅本私有指定量测，不授native或其它规格行业公式'},nativeAdmission:false};
  const reference=o.ports.issue('bound_measurement',body);o.ports.advance();o.ports.commit?.(before);o.measurements.push({reference,body});return{status:'registered',reference:copy(reference),sequence};
 }catch(error){o.ports.rollback(before);return{status:'failed',message:'量测登记原子回滚：'+error.message};}
}

export function boundProcessingSourceView(token){
 const o=books.get(token),c=o?.ports.current();if(!o||!readable(c))return{state:'unavailable',lineage:null,measurements:[],currentMeasurement:null};
 const checked=inspectProcessingLineage(o.lineage),latest=o.measurements.at(-1);
 return{state:'readable',lineage:copy(o.lineageReference),availableNative:checked.availableNative,availablePieces:checked.availablePieces,sourceUomId:o.lineage.sourceUomId,outputUomId:o.pieceUomId,currentPhysicalNative:'0',measurements:o.measurements.map(x=>({reference:copy(x.reference),sequence:x.body.sequence})),currentMeasurement:latest?{reference:copy(latest.reference),sequence:latest.body.sequence,stale:latest.body.sourceFrame!==String(BigInt(c.epoch)-1n)||!same(latest.body.order,c.order)||!same(latest.body.custody,c.custody),outputLotId:latest.body.outputLotId,input:copy(latest.body.input)}:null,nativeAdmission:false};
}

function availableRoots(f){const used=new Set(f.priorAttributions.flatMap(a=>a.rootIds??[]));return(f.originalRootIds??[]).filter(x=>!used.has(x));}
function taskCurrent(o){const c=o.ports.current(),m=o.measurements.at(-1),available=availableRoots(o.lineage),claimAvailable=Boolean(m&&m.body.selectedRootIds.length===Number(m.body.input.sourcePieces)&&m.body.selectedRootIds.every(x=>available.includes(x)));return{...c,lineage:copy(o.lineage),lineageReference:copy(o.lineageReference),measurement:m?{...copy(m),stale:m.body.sourceFrame!==String(BigInt(c.epoch)-1n)||!same(m.body.order,c.order)||!same(m.body.custody,c.custody)}:null,claimAvailable,policyId:o.policyId,destinationId:o.destinationId,recognitionPolicyId:o.recognitionPolicyId,bucketDigest:digest(['LOCAL-new-measured-output',o.destinationId,m?.body.outputLotId,m?.body.outputUomId,'hold'])};}
function applyBoundOutput(o,business,binding,key){
 const c=taskCurrent(o),m=c.measurement,mi=m?.body.input,f=o.lineage;
 if(!c.claimAvailable||m.stale||!same(binding.selectedRootIds,m.body.selectedRootIds)||!same(binding.measurement,m.reference))return{status:'blocked',message:'当前具体旧根份额已占用或量测已变'};
 const checked=inspectProcessingLineage(f);if(checked.errors.length)return{status:'blocked',message:checked.errors.join('；')};
 const receiptId=id(),allocationId=id(),txnId=id(),line={id:id(),createdAt:new Date().toISOString()},dimensionAllocationId=id(),parentId=id(),childId=id(),availabilityId=id(),groupId=id(),availabilityResolutionId=id(),subjectId=id();
 const before=o.ports.current(),after=o.ports.attribute(mi.sourceNative,mi.sourcePieces);if(!after)return{status:'blocked',message:'当前主账/维度可归属份额不符'};
 const claim={id:allocationId,receiptId,originalInputLine:copy(f.originalInputLine),processingReceiptId:f.processingReceiptId,orderId:f.orderId,dispatchLineId:f.dispatchLineId,nativeQuantity:mi.sourceNative,pieceCount:mi.sourcePieces,rootIds:copy(m.body.selectedRootIds),key};f.priorAttributions.push(claim);
 o.lineageReference=o.ports.issue('bound_source',copy(f));
 const subjectBirth={id:subjectId,tenant_id:c.tenantId,created_at:line.createdAt,row_version:'1',subject_kind:'material_lot',object_id:m.body.outputLotId};
 const output={subjectBirth,receiptId,allocationId,inventoryTxnId:txnId,line,lotId:m.body.outputLotId,uomId:m.body.outputUomId,nativeQuantity:mi.outputNative,pieceCount:mi.outputPieces,weightKg:mi.outputWeightKg,lengthMm:mi.lengthMm,parent:{id:parentId,expectedVersion:'1'},child:{id:childId,expectedVersion:'1'},availability:{id:availabilityId,expectedVersion:'1'},groupId,qualityState:'hold',sourceRootIds:copy(m.body.selectedRootIds)};o.outputs.push(copy(output));
 const immutable=(objectType,value)=>({objectType,objectKey:{tenant_id:c.tenantId,id:value},versionKind:'no_independent_version'}),mutable=(objectType,value,version='1',column='row_version')=>({objectType,objectKey:{tenant_id:c.tenantId,id:value},versionKind:'physical_column',version,versionColumn:column});
 const committedObjects=[mutable('subcontract_order',after.order.id,after.order.expectedVersion),mutable('subcontract_receipt',receiptId),immutable('subcontract_source_allocation',allocationId),immutable('inventory_txn',txnId),immutable('inventory_txn_line',line.id),immutable('inventory_dimension_txn_allocation',dimensionAllocationId),mutable('material_lot',output.lotId),mutable('business_subject',subjectId),immutable('material_dimension_group',groupId),mutable('inventory_balance',parentId),mutable('inventory_dimension_balance',childId,'1','lifecycle_version'),mutable('inventory_dimension_availability_state',availabilityId,'1','lifecycle_version'),immutable('inventory_dimension_availability_resolution',availabilityResolutionId)];
 const outcome={receiptId,allocationIds:[allocationId],inventoryTxnId:txnId,remainingOutsideQuantity:{value:after.responsibility,uomId:f.sourceUomId},dimensionAllocations:[{allocationId:dimensionAllocationId,txnLine:line,parentBalanceId:parentId,dimensionBalanceId:childId,dimensionGroupId:groupId,signedPieceDelta:mi.outputPieces}],createdGroupMappings:[{clientGroupKey:'bound-measured-group',dimensionGroupId:groupId}],outputLotId:output.lotId,outputQualityState:'hold',actualProcessingInputLines:[],inputQualityMovementIds:[]};
 return{status:'applied',outcome,committedObjects,ledgerMutation:{kind:'bind_processed_receive_actual_output',claim,output,availabilityResolutionId,lines:[{...line,signedNative:mi.outputNative,signedPieces:mi.outputPieces,uomId:output.uomId,kind:'warehouse_processed_output_in'}],newProcessingInputCount:0,newInputQualityMovementCount:0,newOutputCount:1,rawPhysicalBefore:before.unprocessed,rawPhysicalAfter:after.unprocessed,processedUnattributedBefore:before.processedUnattributed,processedUnattributedAfter:after.processedUnattributed,responsibilityBefore:before.responsibility,responsibilityAfter:after.responsibility,localSubjectBirth:copy(subjectBirth),subjectBirthScope:'六字段沿当前161；本地固定kind→本输出repo映射，不冒正式kind注册/旧source兼容'}};
}
export function boundSourceTaskView(token){const o=books.get(token);return o?boundReceiptTaskView(o.taskOwner):{state:'unavailable',drafts:[],results:[],pending:null};}
export function saveBoundSourceDraft(token,input){const o=books.get(token);return o?saveBoundReceiptDraft(o.taskOwner,input):{status:'unavailable'};}
export function approveBoundSource(token){const o=books.get(token);return o?approveBoundReceipt(o.taskOwner):{status:'unavailable'};}
export function executeBoundSource(token,approval,options){const o=books.get(token);return o?executeBoundReceipt(o.taskOwner,approval,options):{status:'unavailable'};}
export function queryBoundSource(token,operation){const o=books.get(token);return o?queryBoundReceipt(o.taskOwner,operation):{status:'unavailable'};}
export function boundSourcePending(token){const o=books.get(token);return Boolean(o&&boundReceiptPending(o.taskOwner));}
export function boundResultReadable(token,key){const o=books.get(token);return Boolean(o&&canReadBoundReceiptResult(o.taskOwner,key));}
