// @ts-nocheck — 视觉稿移植（八十五节）
import {lifecycleDigest as digest} from '../productionSourcesVisual/executionLifecycleState';
import {qty,show} from '../reporting/reportModel';
const clone=x=>JSON.parse(JSON.stringify(x));
// Issue producer includes an explicit undefined digest key in its canonical input.
const validIssue=r=>r&&digest({...r,integrityDigest:undefined})===r.integrityDigest;
const validReceipt=r=>{if(!r)return false;const {integrityDigest,...body}=r;return digest(body)===integrityDigest;};
// Read-only preflight. No return, stock, report or quality account is written here.
// `current` is an explicit local current-read witness; it is not a server clearance.
export function readSameOrderReturnSource({reportState,issueState,current}){
 if(reportState?.canRead===false||issueState?.canRead===false||current?.canRead===false)return {status:'restricted',issues:['当前无权读取原报工、受领或余料依据。']};
 if(reportState?.pending||issueState?.pending)return {status:'pending',issues:['原报工或领料效力未知，先查询原编号，不退同一余料。']};
 try{
  if(!reportState||!issueState||!current||reportState.canRead!==true||issueState.canRead!==true||current.canRead!==true)throw Error('本单原报工、原受领和当前余料来源未齐。');
  if(reportState.receipts?.length!==1||!issueState.receipts?.length)throw Error('先取得本单唯一首次人工报工和原受领记录。');
  const r=reportState.receipts[0];if(!validReceipt(r)||r.commandCode!=='production.submitReport'||r.stockIssueTransactions.length)throw Error('原报工内容或耗用路径未核齐。');
  const c=current;if(c.productionOrderId!==r.productionOrderId||c.reportId!==r.report.id||c.reportDigest!==r.integrityDigest)throw Error('当前余料来源不属于本单原报工。');
  if(!Number.isFinite(Date.parse(c.capturedAt))||!Number.isFinite(Date.parse(c.validUntil))||Date.parse(c.capturedAt)>Date.parse(c.validUntil)||Date.parse(c.capturedAt)<Date.parse(r.report.recordedAt))throw Error('当前余料来源时点无效或已过期。');
  if(!c.complete||!c.budget||c.budget.complete!==true)throw Error('当前余料全部后继预算未读齐，未知不能当零。');
  for(const k of ['otherUses','returns','transfers','reversals','shipments','maintenanceInstallations','maintenanceLosses','recoveries','otherExits'])if(!Array.isArray(c.budget[k])||c.budget[k].length)throw Error('本例当前余料存在未适配的真实后继，须核新的完整预算。');
  if(!c.actor?.mayReturn||c.period?.state!=='open'||!c.target?.current||c.target.qualityStatus!=='quarantine'||!c.target.warehouseId||!c.target.locationId)throw Error('当前退料权限、期间或隔离收货位置未齐。');
  if(!['eligible','restricted'].includes(c.qualityState))throw Error('当前余料质量状态未知，不能冒已准退料依据。');
  const observation=c.observation;if(observation?.state!=='confirmed'||!observation.id||!observation.measuredAt||Date.parse(observation.measuredAt)>Date.parse(c.capturedAt)||Date.parse(observation.measuredAt)<Date.parse(r.report.recordedAt)||!Number.isFinite(Date.parse(observation.measuredAt))||!Array.isArray(observation.memberIds)||new Set(observation.memberIds).size!==observation.memberIds.length)throw Error('本次退料实物与独立称量证据未齐。');
  const allIssues=issueState.receipts;if(new Set(allIssues.map(x=>x.id)).size!==allIssues.length||allIssues.some(x=>!validIssue(x)||x.productionOrderId!==r.productionOrderId))throw Error('原领料记录重复、不完整或属于其它生产单。');
  const seen=new Set(),parts=[];let received=0n,used=0n,remaining=0n;const remainingMembers=[];
  if(new Set(r.productionUses.map(x=>x.id)).size!==r.productionUses.length||new Set(r.qualityScopeMovements.map(x=>x.positiveUseId)).size!==r.qualityScopeMovements.length)throw Error('原耗用或质量足迹重复。');
  for(const issue of allIssues){
   const node=issue.custody,account=issue.qualityTargetAccount;
   if(!node||node.kind!=='receive_at_issue'||!account||account.custodyId!==node.id||account.id!==issue.qualityMovement.targetAccountId||digest([...account.memberIds].sort())!==digest([...issue.selection].sort())||account.originId!==issue.qualityMovement.originId||node.toWorkOperationId!==r.report.workOperationId)throw Error('原受领、工序与真实质量账户不对应。');
   const raw=issue.sourceBefore.members.filter(x=>issue.selection.includes(x.id));if(raw.length!==issue.selection.length||new Set(issue.selection).size!==issue.selection.length||raw.some(x=>seen.has(x.id)))throw Error('原受领实物成员缺失或重复。');raw.forEach(x=>seen.add(x.id));
   if(raw.reduce((n,x)=>n+qty(x.observedNativeQuantity),0n)!==qty(node.nativeQuantity))throw Error('原受领实物与原量不守恒。');
   const uses=r.productionUses.filter(x=>x.custodyId===node.id);if(uses.length>1)throw Error('本首次报工路径需要核完整逐次耗用足迹。');
   let consumed=0n;const usedIds=new Set();let currentVersion=account.version;
   for(const use of uses){
    const movements=r.qualityScopeMovements.filter(x=>x.positiveUseId===use.id),p=use.sourcePart;
    if(movements.length!==1||!p||p.issueReceiptId!==issue.id||digest(p.custody)!==digest(node)||digest(p.account)!==digest(account)||use.issueLine.id!==node.issueLineId||use.issueLine.createdAt!==issue.occurredAt||use.reportId!==r.report.id||use.nativeQuantity.uomId!==node.uomId)throw Error('原耗用与受领全时间键、质量账户未对应。');
    const m=movements[0];if(m.sourceAccountId!==account.id||m.sourceExpectedVersion!==account.version||m.sourceAfterVersion!==String(BigInt(account.version)+1n)||qty(m.quantity.value)!==qty(use.nativeQuantity.value)||m.quantity.uomId!==node.uomId||digest([...m.memberIds].sort())!==digest([...p.memberIds].sort())||new Set(m.memberIds).size!==m.memberIds.length)throw Error('原耗用质量足迹与实物范围不对应。');
    const selected=raw.filter(x=>m.memberIds.includes(x.id));if(selected.length!==m.memberIds.length||selected.reduce((n,x)=>n+qty(x.observedNativeQuantity),0n)!==qty(use.nativeQuantity.value)||qty(use.nativeQuantity.value)<=0n)throw Error('原耗用实物与正耗用量不守恒。');
    m.memberIds.forEach(id=>usedIds.add(id));consumed+=qty(use.nativeQuantity.value);currentVersion=m.sourceAfterVersion;if(qty(m.remainingQuantity)!==qty(account.nativeQuantity)-consumed)throw Error('原耗用后的质量余量不符。');
   }
   const left=raw.filter(x=>!usedIds.has(x.id)),leftQty=left.reduce((n,x)=>n+qty(x.observedNativeQuantity),0n);if(leftQty!==qty(node.nativeQuantity)-consumed||qty(account.nativeQuantity)!==qty(node.nativeQuantity))throw Error('在手余量、质量份额与实际成员不守恒。');
   const observations=c.accounts?.filter(x=>x.id===account.id);if(observations?.length!==1||observations[0].version!==currentVersion||qty(observations[0].quantity)!==leftQty||observations[0].custodyId!==node.id||observations[0].uomId!==node.uomId||digest([...observations[0].memberIds].sort())!==digest(left.map(x=>x.id).sort()))throw Error('当前保管质量账户版本、余额或成员已变化。');
   received+=qty(node.nativeQuantity);used+=consumed;remaining+=leftQty;remainingMembers.push(...left.map(x=>x.id));
   if(leftQty>0n&&c.target.warehouseId!==issue.sourceBefore.warehouseId)throw Error('本例余料仅办理退回原仓隔离位，跨仓退料须另核完整目标依据。');
   if(leftQty>0n)parts.push({issueReceiptId:issue.id,issueReceiptDigest:issue.integrityDigest,issueLine:{id:node.issueLineId,createdAt:issue.occurredAt},custody:{id:node.id,sourceDigest:digest(node)},holderEmployeeId:node.toEmployeeId,quantity:{value:show(leftQty),uomId:node.uomId},memberIds:left.map(x=>x.id),sourceScopeAccount:{id:account.id,expectedVersion:currentVersion},originId:account.originId});
  }
  if(r.productionUses.some(x=>!allIssues.some(i=>i.custody.id===x.custodyId))||r.qualityScopeMovements.length!==r.productionUses.length||qty(r.after.actualUseQuantity)!==used||qty(r.after.custodyQuantity)!==remaining||received-used!==remaining)throw Error('原报工与全部受领守恒未成立。');
  if(remaining<=0n||digest([...remainingMembers].sort())!==digest([...observation.memberIds].sort())||qty(observation.quantity)!==remaining||String(observation.memberIds.length)!==observation.pieceCount||parts.some(x=>x.quantity.uomId!==observation.uomId))throw Error('本次实测退料量或成员与实际在手余量不符，不能退已耗材料。');
  const source={productionOrderId:r.productionOrderId,reportId:r.report.id,reportDigest:r.integrityDigest,current:clone(c),parts,quantity:show(remaining),pieceCount:String(remainingMembers.length),memberIds:remainingMembers,actualUseQuantity:show(used),receivedQuantity:show(received),target:clone(c.target),qualityAdmission:c.qualityState==='restricted'?'restriction_preserving_return':'isolation_return',effects:{writesStock:false,writesCustody:false,writesQuality:false,changesReport:false,changesLabor:false,restoresOldGrant:false}};
  return {status:'ready',issues:[],source,sourceDigest:digest(source),localOnly:true};
 }catch(e){return {status:'incomplete',issues:[e.message]};}
}
