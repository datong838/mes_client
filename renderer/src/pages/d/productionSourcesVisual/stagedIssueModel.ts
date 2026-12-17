// @ts-nocheck — 视觉稿移植（八十五节）
// 2026-12-11 Q78：本单原件的合成 fixture（stagedIssueReadFixture.json）已下线 —— 真库对应表 0 行，没有真原件可套。
// 读取入口在缺少本批会话原件时即返回「未承接/受限」，不会读到这里；只留最小空壳防误用。
const fixture: any = { actor: {}, employee: {}, events: [], occurredAt: "", productionOrderId: "", businessDate: "" };
export const sameOrderFixtureUnavailable = "现有数据没有本单原件（对应表 0 行）；本页不套合成案例。";

import {canonicalInput} from './productionPlanningInputs';
import {planningPhysicalIssues} from './planningPhysicalSource';
import {releasedHandoffScope} from './productionReleasedHandoffModel';
import {sha256} from '../../../components/visualShared/localDigest';

const clone=x=>JSON.parse(JSON.stringify(x));
const same=(a,b)=>canonicalInput(a)===canonicalInput(b);
const hash=x=>sha256(canonicalInput(x));
const version=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
const inc=x=>(BigInt(x)+1n).toString();
export const issueUnits=x=>typeof x==='string'&&/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(x)?BigInt(x.split('.')[0])*1000000n+BigInt((x.split('.')[1]||'').padEnd(6,'0')):null;
export const issueDecimal=x=>{const n=x/1000000n,f=(x%1000000n).toString().padStart(6,'0').replace(/0+$/,'');return n.toString()+(f?'.'+f:'');};
const total=rows=>rows.reduce((n,x)=>n+issueUnits(x.observedNativeQuantity),0n);
export function initialStagedIssue(){return {role:'warehouse',canRead:true,canIssue:true,canAccept:true,scenario:'normal',clock:'2026-10-26T10:35:00+08:00',selectedIds:[],note:'',read:null,acceptance:null,acceptances:[],receipts:[],pending:null,error:''};}

// This reader projects this prototype's actual release and actual issue ledger. It is not a protected service capture.
export function readStagedIssueCurrent(released,handoff,s){
 try{
  if(!s.canRead||released?.status==='restricted')return {status:'restricted'};
  if(released?.status!=='confirmed')return {status:'missing',error:'先取得本单原排程释放，不套用独立仓储案例。'};
  if(s.pending)return {status:'pending'};
  const accepted=handoff?.receipts?.find(x=>x.scope.role==='warehouse'&&x.scope.releaseId===released.releaseId);
  if(handoff?.canRead!==true||handoff?.pending||!accepted||accepted.state!=='accepted'||!same(accepted.scope,releasedHandoffScope(released,'warehouse')))throw Error('先核本岗原待办接单，不拿现场接单替代仓储接单。');
  const f=clone(fixture),m=clone(released.materialAtRelease),p=m.physical,parent=clone(released.reservations[0]),d=parent?.dimensionReservation;
  if(released.reservations.length!==1||!d||!version(parent.version)||!version(d.version)||!p||planningPhysicalIssues(p,m,released.productionOrderId,s.clock).length)throw Error('原库存、实物群组或父子预约未齐，旧记录不能补造根数后领料。');
  const operation=released.operations.find(x=>x.id===parent.workOperationId);
  if(!operation||!version(operation.version))throw Error('原工序当前版本未取得；不能从安排版本或常量回填旧工序。');
  if(!same(parent.physicalMemberIds,p.plannedMemberIds)||!same(d.memberIds,p.plannedMemberIds)||d.parentReservationId!==parent.id||d.dimensionBalanceId!==p.dimensionBalance.id||d.dimensionGroupId!==p.dimensionGroup.id||d.initialNativeQuantity!==parent.reservedQuantity||parent.initialPieceCount!==String(p.plannedMemberIds.length)||d.initialPieceCount!==parent.initialPieceCount||d.availabilityId!==p.availability.id||d.availabilityVersionBefore!==p.availability.version||d.availabilityVersionAfter!==inc(p.availability.version))throw Error('本次预约与原群组或准确成员不一致，请交计划与仓储岗核清。');
  const quality=f.quality,{originTraceDigest,...qualityBody}=quality;
  if(!f.localOnly||f.purpose!=='inventory.issueReserved'||f.productionOrderId!==released.productionOrderId||!f.complete||!quality.complete||originTraceDigest!==hash(qualityBody)||!same([...quality.memberIds].sort(),p.members.map(x=>x.id).sort())||issueUnits(quality.quantity)!==issueUnits(m.quantity))throw Error('本单领用用途、质量原点或完整实物范围未核齐。');
  if(s.scenario==='missing')f.complete=false;
  if(s.scenario==='quality')quality.state='held';
  if(s.scenario==='period')f.period.state='closed';
  if(s.scenario==='recipient')f.recipient.accept=false;
  if(!f.complete)throw Error('当前库存、完整预约和质量来源未齐，不能按首屏或未知量办理。');
  if(f.period.state!=='open'||!version(f.period.version))throw Error('本次业务期间已关闭，请交期间责任岗处理。');
  if(quality.state!=='eligible'||quality.purpose!=='production'||m.quality.state!=='eligible')throw Error('这些原料的生产用途受限，请先交质量岗处理。');
  if(f.warehouseActor.read!==true||f.warehouseActor.issue!==true||f.warehouseActor.actorId!==accepted.acceptedBy.actorId||f.warehouseActor.employeeId!==accepted.acceptedBy.employeeId)throw Error('仓储当前来源权限或实际办理身份不对应原接单岗。');
  if(f.recipient.nodeKey!==operation.nodeKey||!f.recipient.accept||f.recipient.employmentState!=='eligible'||f.recipient.purpose!=='production'||!f.recipient.authorityRevisionId)throw Error('当前受领员工或代理受领权限不满足，不能由仓管代填签收。');
  if(!Number.isFinite(Date.parse(s.clock))||Date.parse(s.clock)<Date.parse(f.observedAt)||Date.parse(s.clock)>=Date.parse(f.validUntil))throw Error('本次领料来源已过期或办理时点无效，请重取当前依据。');
  const current={productionOrderId:released.productionOrderId,releaseId:released.releaseId,releaseReceiptId:released.releaseReceiptId,handoffReceiptId:accepted.id,operation:{id:operation.id,version:operation.version,name:operation.name},balance:{id:m.balanceId,version:m.version,quantity:m.quantity},dimensionBalance:clone(p.dimensionBalance),availability:{id:p.availability.id,version:d.availabilityVersionAfter},parent,child:d,members:p.members.map(x=>({...x,reservationId:parent.physicalMemberIds.includes(x.id)?parent.id:x.reservationId})),otherReservations:clone(p.otherReservations),warehouseId:p.warehouseId,locationId:p.locationId,ownershipId:p.ownershipId,lotId:p.lotId,uomId:p.uomId,groupId:p.dimensionGroup.id,quality:clone(quality),period:clone(f.period),recipient:clone(f.recipient),warehouseActor:clone(f.warehouseActor),policyRevisionId:f.policyRevisionId,sourceValidUntil:f.validUntil,clock:s.clock,issuedQuantity:'0',issuedPieceCount:'0',custodyQuantity:'0',productionUseQuantity:'0'};
  const used=new Set();
  for(const receipt of s.receipts){
   if(receipt.releaseId!==current.releaseId||!same(receipt.before,issueVersions(current))||receipt.selection.some(id=>used.has(id)||!current.members.some(x=>x.id===id&&x.reservationId===parent.id))||receipt.selection.length!==Number(receipt.pieceCount)||!receipt.selection.length||issueUnits(receipt.quantity)!==total(current.members.filter(x=>receipt.selection.includes(x.id)))||receipt.custody.kind!=='receive_at_issue'||receipt.custody.nativeQuantity!==receipt.quantity||receipt.custody.toEmployeeId!==f.recipient.employeeId||receipt.productionUse!==null||receipt.integrityDigest!==hash({...receipt,integrityDigest:undefined}))throw Error('本单原领料回执或逐根履行关系不完整，请核原件，不重放扣库。');
   receipt.selection.forEach(id=>used.add(id));applyIssue(current,receipt);
  }
  if(s.scenario==='changed')throw Error('原库存版本已变化，请取得新的完整来源；不能沿旧版本出库。');
  const held=current.members.filter(x=>x.reservationId!==null),own=current.members.filter(x=>x.reservationId===parent.id);
  if(issueUnits(current.balance.quantity)!==total(current.members)||String(current.members.length)!==current.dimensionBalance.pieceCount||total(own)!==issueUnits(parent.reservedQuantity)-issueUnits(parent.fulfilledQuantity)||own.length!==Number(parent.initialPieceCount)-Number(parent.fulfilledPieceCount)||issueUnits(current.quality.quantity)!==issueUnits(current.balance.quantity)||held.length!==current.members.length)throw Error('当前重量、逐根库存或父子预约余额不守恒，不能继续领料。');
  return {status:'ready',current,availableMemberIds:own.map(x=>x.id),heldQuantity:issueDecimal(total(held)),freeQuantity:issueDecimal(total(current.members)-total(held)),localOnly:true};
 }catch(e){return {status:'incomplete',error:e.message};}
}
export function issueVersions(c){return {balance:c.balance.version,dimensionBalance:c.dimensionBalance.version,parent:c.parent.version,child:c.child.version,availability:c.availability.version,quality:c.quality.accountVersion,operation:c.operation.version};}
function applyIssue(c,r){
 c.balance.quantity=issueDecimal(issueUnits(c.balance.quantity)-issueUnits(r.quantity));c.balance.version=inc(c.balance.version);
 c.dimensionBalance.pieceCount=(BigInt(c.dimensionBalance.pieceCount)-BigInt(r.pieceCount)).toString();c.dimensionBalance.version=inc(c.dimensionBalance.version);
 c.parent.fulfilledQuantity=issueDecimal(issueUnits(c.parent.fulfilledQuantity)+issueUnits(r.quantity));c.parent.fulfilledPieceCount=(BigInt(c.parent.fulfilledPieceCount)+BigInt(r.pieceCount)).toString();c.parent.version=inc(c.parent.version);
 c.child.fulfilledNativeQuantity=c.parent.fulfilledQuantity;c.child.fulfilledPieceCount=c.parent.fulfilledPieceCount;c.child.version=inc(c.child.version);c.availability.version=inc(c.availability.version);
 c.members=c.members.filter(x=>!r.selection.includes(x.id));c.quality.quantity=c.balance.quantity;c.quality.accountVersion=inc(c.quality.accountVersion);c.quality.memberIds=c.members.map(x=>x.id);
 c.parent.state=c.parent.fulfilledQuantity===c.parent.reservedQuantity?'fulfilled':'active';c.issuedQuantity=c.parent.fulfilledQuantity;c.issuedPieceCount=c.parent.fulfilledPieceCount;c.custodyQuantity=c.parent.fulfilledQuantity;
}
export function stagedSelection(s,read){
 if(read.status!=='ready')return null;
 const c=read.current,ids=s.selectedIds,rows=c.members.filter(x=>ids.includes(x.id));
 if(!ids.length||new Set(ids).size!==ids.length||rows.length!==ids.length||rows.some(x=>x.reservationId!==c.parent.id)||rows.some(x=>issueUnits(x.observedNativeQuantity)===null||issueUnits(x.observedNativeQuantity)<=0n))return null;
 return {memberIds:[...ids].sort(),quantity:issueDecimal(total(rows)),pieceCount:String(ids.length)};
}
export function stagedIssueFrame(s,read){return canonicalInput({read,selection:stagedSelection(s,read),note:s.note,canRead:s.canRead,canIssue:s.canIssue,canAccept:s.canAccept});}
function acceptanceBody(s,read){return {frame:stagedIssueFrame(s,read),productionOrderId:read.current.productionOrderId,workOperationId:read.current.operation.id,balanceId:read.current.balance.id,lotId:read.current.lotId,uomId:read.current.uomId,selection:stagedSelection(s,read),acceptedBy:read.current.recipient.actorId,toEmployeeId:read.current.recipient.employeeId,authorityRevisionId:read.current.recipient.authorityRevisionId,acceptedAt:s.clock,statement:'逐根核对本次实物并同意在领出时受领此份材料责任'};}
export function stagedIssueBusiness(s,read,acceptance){
 const c=read.current,sel=stagedSelection(s,read),clientLineKey='this-order-extrude',quantity={value:sel.quantity,uomId:c.uomId},ref=(id,v)=>({id,expectedVersion:v});
 return {schemaVersion:'warehouse-business-review.design.461.1',businessDate:fixture.businessDate,reason:s.note.trim(),payload:{warehouseId:c.warehouseId,policyRevisionId:c.policyRevisionId,occurredAt:s.clock,quantityBasis:'native',lines:[{clientLineKey,parentBalance:ref(c.balance.id,c.balance.version),parentReservation:ref(c.parent.id,c.parent.version),dimensionBalance:ref(c.dimensionBalance.id,c.dimensionBalance.version),dimensionReservation:ref(c.child.id,c.child.version),availability:ref(c.availability.id,c.availability.version),dimensionGroupId:c.groupId,inputLotId:c.lotId,workOperation:ref(c.operation.id,c.operation.version),quantity,pieceCount:sel.pieceCount,consumptionRoute:'staged',productionUse:null,custodyAcceptance:{toEmployeeId:c.recipient.employeeId,acceptedBy:c.recipient.actorId,acceptedAt:acceptance.body.acceptedAt,acceptanceEvidenceRef:{id:acceptance.id,contentSchemaRevisionId:'PLN03-ACCEPTANCE-SCHEMA-R1',contentDigest:acceptance.digest}}}],qualityScope:{scopeAllocations:[{clientSelectionKey:'this-order-selected-bars',consumerClientKey:clientLineKey,originId:c.quality.originId,sourceScopeAccount:ref(c.quality.accountId,c.quality.accountVersion),quantity,selection:{schemaVersion:'quality.scope.selection.1',originId:c.quality.originId,originTraceDigest:c.quality.originTraceDigest,sourceInputRevisionId:c.quality.sourceInputRevisionId,selectedNativeQuantity:quantity,physicalSelection:{kind:'identity_selection',units:sel.memberIds.map(id=>{const row=c.members.find(x=>x.id===id);return {tagNamespace:'demo-raw-bars',tagCode:id,selection:{kind:'full_unit'},selectedNativeQuantity:{value:row.observedNativeQuantity,uomId:c.uomId},observationDocumentRevisionId:row.measurementId};})}}}],normalSelections:[]}}};
}
export function stagedIssueReducer(s,a){
 const fail=error=>({...s,error});
 if(a.type==='CURRENT'){
  if(s.pending&&('role'in a||'scenario'in a||'clock'in a))return fail('原领料结果未知，先查原编号；不能切换原办理上下文。');
  if(a.role)return ['warehouse','recipient'].includes(a.role)?{...s,role:a.role,error:''}:s;
  return {...s,...Object.fromEntries(['canRead','canIssue','canAccept','scenario','clock'].filter(k=>k in a).map(k=>[k,a[k]])),read:null,acceptance:null,error:''};
 }
 if(a.type==='SELECT'){if(s.pending)return s;const ids=s.selectedIds.includes(a.id)?s.selectedIds.filter(x=>x!==a.id):[...s.selectedIds,a.id];return {...s,selectedIds:ids,read:null,acceptance:null,error:''};}
 if(a.type==='SELECT_SET')return s.pending?s:{...s,selectedIds:[...a.ids],read:null,acceptance:null,error:''};
 if(a.type==='NOTE')return s.pending?s:{...s,note:a.value,read:null,acceptance:null,error:''};
 const read=readStagedIssueCurrent(a.released,a.handoff,s);
 if(a.type==='QUERY'){
  if(!s.canRead||a.released?.status!=='confirmed')return fail('当前无权读取原领料回执或原释放尚未核齐。');
  if(!s.pending)return s;
  return a.completed?{...s,pending:null,read:null,acceptance:null,selectedIds:[],error:''}:fail('原领料仍未确定，只保留原编号查询，未再扣一次。');
 }
 if(s.pending)return fail('原领料结果未知，只能查原回执。');
 if(a.type==='READ')return read.status==='ready'&&stagedSelection(s,read)&&s.note.trim()&&s.note.length<=2000?{...s,read:{frame:stagedIssueFrame(s,read),body:clone(read)},acceptance:null,error:''}:fail(read.error||'请选择本单准确待领原料并填写用途说明，再核当前库存与责任。');
 if(a.type!=='ACCEPT'&&a.type!=='COMMIT')return s;
 if(read.status!=='ready'||!s.read||s.read.frame!==stagedIssueFrame(s,read))return fail(read.error||'实物选择、当前版本、权限或说明已变化，请重新核对并受领。');
 if(a.type==='ACCEPT'){
  if(s.role!=='recipient'||!s.canAccept)return fail('仅本次指定受领员工在有效权限下确认，仓储接单不能代替实物受领。');
  const body=acceptanceBody(s,read),digest=hash(body),existing=s.acceptances.find(x=>x.digest===digest),acceptance=existing||{id:'PLN03-ACCEPT-'+(s.acceptances.length+1),body,digest,localOnly:true};
  return {...s,acceptance,acceptances:existing?s.acceptances:[...s.acceptances,acceptance],error:''};
 }
 if(s.role!=='warehouse'||!s.canIssue||!s.canRead)return fail('仅仓储办理岗在有效读取和领料权限下登记本次出库。');
 if(!s.acceptance||!same(s.acceptance.body,acceptanceBody(s,read))||s.acceptance.digest!==hash(s.acceptance.body)||!s.acceptances.some(x=>same(x,s.acceptance)))return fail('尚未取得这批准确实物的原受领确认；不能由仓管代签或复用其它选择。');
 const sel=stagedSelection(s,read),c=read.current,key='PLN03-ISSUE-'+c.releaseId+'-'+(s.receipts.length+1),business=stagedIssueBusiness(s,read,s.acceptance),before=issueVersions(c),after={...before,balance:inc(before.balance),dimensionBalance:inc(before.dimensionBalance),parent:inc(before.parent),child:inc(before.child),availability:inc(before.availability),quality:inc(before.quality)};
 const receipt={id:key+'-RECEIPT',key,releaseId:c.releaseId,productionOrderId:c.productionOrderId,workOperationId:c.operation.id,selection:sel.memberIds,quantity:sel.quantity,pieceCount:sel.pieceCount,before,after,business,acceptedEvidence:clone(s.acceptance),sourceBefore:clone(c),occurredAt:s.clock,reservationFulfillment:{parentReservationId:c.parent.id,dimensionReservationId:c.child.id,nativeQuantity:sel.quantity,pieceCount:sel.pieceCount,memberIds:sel.memberIds},stockTransaction:{id:key+'-TXN',lineId:key+'-LINE',balanceId:c.balance.id,lotId:c.lotId,uomId:c.uomId,quantity:'-'+sel.quantity,pieceCount:'-'+sel.pieceCount},dimensionAllocation:{id:key+'-ALLOCATION',dimensionBalanceId:c.dimensionBalance.id,dimensionReservationId:c.child.id,memberIds:sel.memberIds},custody:{id:key+'-CUSTODY',kind:'receive_at_issue',issueLineId:key+'-LINE',fromCustodyEventId:null,fromEmployeeId:null,toEmployeeId:c.recipient.employeeId,toWorkOperationId:c.operation.id,acceptedBy:c.recipient.actorId,acceptedAt:s.acceptance.body.acceptedAt,acceptanceEvidenceId:s.acceptance.id,nativeQuantity:sel.quantity,pieceCount:sel.pieceCount,uomId:c.uomId,lotId:c.lotId},qualityMovement:{id:key+'-QUALITY',originId:c.quality.originId,sourceAccountId:c.quality.accountId,targetAccountId:key+'-CUSTODY-QUALITY',quantity:sel.quantity,memberIds:sel.memberIds},productionUse:null,productionReport:null,startReceipt:null,outbox:[{id:key+'-EVENT',type:'inventory.issued',issueLineId:key+'-LINE',custodyId:key+'-CUSTODY'}],localOnly:true};
 receipt.qualityTargetAccount={id:receipt.qualityMovement.targetAccountId,version:'1',originId:c.quality.originId,custodyId:receipt.custody.id,nativeQuantity:sel.quantity,uomId:c.uomId,memberIds:[...sel.memberIds],state:'eligible',purpose:'production'};
 receipt.logical={schemaVersion:'warehouse-logical.design.462.1',actionVariantKey:'AV458-eb749a84f56d52a5b56d',commandCode:'inventory.issueReserved',idempotencyKey:key,business};
 receipt.integrityDigest=hash({...receipt,integrityDigest:undefined});
 return {...s,receipts:[...s.receipts,receipt],pending:a.unknown?{key,receiptId:receipt.id}:null,read:null,acceptance:null,selectedIds:[],error:''};
}
