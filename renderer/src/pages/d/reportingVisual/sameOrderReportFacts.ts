// @ts-nocheck — 视觉稿移植（八十八节）
import {lifecycleDigest as digest} from '../productionSourcesVisual/executionLifecycleState';
import {qty,show} from './reportModel';
// Read-only downstream projection. Original issue/custody receipts are never rewritten.
export function readReportMaterialFacts(state,issues,warehouseQuantity){
 if(!state)return {status:'none'};
 if(!state.canRead)return {status:'restricted'};
 if(state.pending)return {status:'pending'};
 if(!state.receipts?.length)return {status:'none'};
 try{if(state.receipts.length!==1)throw Error('count');const r=state.receipts[0],{integrityDigest,...body}=r;if(digest(body)!==integrityDigest||r.stockIssueTransactions.length||r.after.rawWarehouseQuantity!==warehouseQuantity)throw Error('digest');let used=0n;const seen=new Set();
 for(const u of r.productionUses){const issue=issues.find(x=>x.custody.id===u.custodyId&&x.custody.issueLineId===u.issueLine.id&&x.occurredAt===u.issueLine.createdAt);if(!issue||issue.productionOrderId!==r.productionOrderId||u.reportId!==r.report.id||qty(u.nativeQuantity.value)<=0n||qty(u.nativeQuantity.value)>qty(issue.custody.nativeQuantity)||seen.has(u.custodyId))throw Error('parent');seen.add(u.custodyId);used+=qty(u.nativeQuantity.value);}
 const received=issues.reduce((n,x)=>n+qty(x.custody.nativeQuantity),0n);if(used!==qty(r.after.actualUseQuantity)||received-used!==qty(r.after.custodyQuantity))throw Error('conservation');return {status:'known',reportId:r.report.id,actualUseQuantity:show(used),custodyQuantity:show(received-used),asOf:r.report.recordedAt};
 }catch{return {status:'incomplete'};}
}
