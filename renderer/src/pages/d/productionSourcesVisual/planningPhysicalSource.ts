// @ts-nocheck — 视觉稿移植（八十五节）
// 2026-12-11 Q78：本单原件的合成 fixture（planningPhysicalReadFixture.json）已下线 —— 真库对应表 0 行，没有真原件可套。
// 读取入口在缺少本批会话原件时即返回「未承接/受限」，不会读到这里；只留最小空壳防误用。
const fixture: any = { actor: {}, employee: {}, events: [], occurredAt: "", productionOrderId: "",
  businessDate: "", workOperationId: "", outputItemPolicy: {}, scheduledAt: "", capturedAt: "",
  measurement: {}, policy: {} };
export const sameOrderFixtureUnavailable = "现有数据没有本单原件（对应表 0 行）；本页不套合成案例。";
const clone=x=>JSON.parse(JSON.stringify(x));
const q=x=>typeof x==='string'&&/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(x)?BigInt(x.split('.')[0])*1000000n+BigInt((x.split('.')[1]||'').padEnd(6,'0')):null;
export const planningPhysicalFixture=fixture;
export function planningPhysicalIssues(p,material,productionOrderId,clock){
 const error='本单原料实物群组、逐根实测、完整预约或本次选择尚未准确核齐；不能从千克预算推根数或补子预约。';
 try{
 if(!p?.sourceComplete||!p.availability?.complete||p.productionOrderId!==productionOrderId||p.balanceId!==material.balanceId||p.balanceVersion!==material.version||p.lotId!==material.lotId||p.uom!==material.uom||!p.uomId||!p.warehouseId||!p.locationId||!p.ownershipId||!p.dimensionBalance?.id||!p.availability?.id||!(/^[1-9][0-9]*$/).test(p.dimensionBalance?.version)||!(/^[1-9][0-9]*$/).test(p.availability?.version))return [error];
 if(clock&&(!Number.isFinite(Date.parse(clock))||!Number.isFinite(Date.parse(p.capturedAt))||!Number.isFinite(Date.parse(p.validUntil))||Date.parse(clock)<Date.parse(p.capturedAt)||Date.parse(clock)>=Date.parse(p.validUntil)))return [error];
 const g=p.dimensionGroup,rows=p.members;if(!g?.id||q(g.lengthMm)===null||q(g.lengthMm)<=0n||g.sourceKind!=='approved_attestation'||!g.documentRevisionId||!g.independentApprovalId||!Array.isArray(rows)||!rows.length||new Set(rows.map(x=>x.id)).size!==rows.length||rows.some(x=>!x.id||!(x.reservationId===null||typeof x.reservationId==='string'&&x.reservationId.length)||x.dimensionGroupId!==g.id||!x.measurementId||x.uom!==material.uom||q(x.observedNativeQuantity)===null||q(x.observedNativeQuantity)<=0n)||String(rows.length)!==p.pieceCount||p.dimensionBalance.pieceCount!==p.pieceCount||g.coveredMemberIds.length!==rows.length||new Set(g.coveredMemberIds).size!==rows.length||rows.some(x=>!g.coveredMemberIds.includes(x.id))||rows.reduce((n,x)=>n+q(x.observedNativeQuantity),0n)!==q(material.quantity))return [error];
 if(!Array.isArray(p.otherReservations)||!Array.isArray(p.plannedMemberIds)||!p.plannedMemberIds.length||new Set(p.plannedMemberIds).size!==p.plannedMemberIds.length)return [error];
 const otherIds=p.otherReservations.flatMap(x=>x.memberIds);if(new Set(otherIds).size!==otherIds.length||String(otherIds.length)!==p.availability.reservedPieceCount||p.otherReservations.length!==material.reservationPredicate.rows.length||p.otherReservations.reduce((n,r)=>{if(!material.reservationPredicate.rows.some(x=>x.id===r.id&&q(x.quantity)===q(r.nativeQuantity)))throw Error('parent');if(!Array.isArray(r.memberIds)||!r.memberIds.length||r.memberIds.some(id=>!rows.some(x=>x.id===id&&x.reservationId===r.id)))throw Error('member');const sum=r.memberIds.reduce((n,id)=>n+q(rows.find(x=>x.id===id).observedNativeQuantity),0n);if(sum!==q(r.nativeQuantity))throw Error('amount');return n+sum;},0n)!==q(material.otherReserved)||rows.some(x=>x.reservationId&&!otherIds.includes(x.id)))return [error];
 if(p.plannedMemberIds.some(id=>!rows.some(x=>x.id===id&&x.reservationId===null))||p.plannedMemberIds.reduce((n,id)=>n+q(rows.find(x=>x.id===id).observedNativeQuantity),0n)!==q(material.recipe.requiredQuantity))return [error];
 return [];
 }catch{return [error];}
}
export function readPlanningPhysicalSource(material,order,{missing=false,clock}={}){const physical=missing?null:clone(fixture);return {physical,issues:planningPhysicalIssues(physical,material,order,clock)};}
