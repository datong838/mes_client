// @ts-nocheck — 视觉稿移植（八十五节）
// Current read projection only. Original release reservations and frozen inputs remain immutable.
const clone=x=>JSON.parse(JSON.stringify(x));
const units=x=>BigInt(x.split('.')[0])*1000000n+BigInt((x.split('.')[1]||'').padEnd(6,'0'));
const decimal=x=>{const f=(x%1000000n).toString().padStart(6,'0').replace(/0+$/,'');return (x/1000000n).toString()+(f?'.'+f:'');};
export function applyStagedIssueFacts(body,issueLedger,releaseLedger){
 if(!issueLedger)return body;
 if(issueLedger.canRead!==true||issueLedger.pending)return {complete:false,issues:[issueLedger.pending?'原领料结果未知，先查原编号；当前库存与预约不展示为确定结果。':'当前无权读取本单领料后的库存依据。']};
 if(!issueLedger.receipts?.length||!body.material)return body;
 const x=clone(body),m=x.material,p=m.physical;
 try{
  for(const r of issueLedger.receipts){
   const release=releaseLedger?.releases?.find(v=>v.id===r.releaseId&&v.productionOrderId===x.productionOrderId),parent=release?.reservations.find(v=>v.id===r.reservationFulfillment.parentReservationId),row=m.reservationPredicate.rows.find(v=>v.id===parent?.id),physicalRow=p?.otherReservations.find(v=>v.id===parent?.id);
   if(!parent||!row||!physicalRow||r.sourceBefore.balance.id!==m.balanceId||r.before.balance!==m.version||r.before.dimensionBalance!==p.dimensionBalance.version||r.before.availability!==p.availability.version||r.stockTransaction.quantity!=='-'+r.quantity||r.dimensionAllocation.memberIds.length!==Number(r.pieceCount)||r.selection.some(id=>!physicalRow.memberIds.includes(id)))throw Error('source');
   m.quantity=decimal(units(m.quantity)-units(r.quantity));m.version=r.after.balance;
   m.otherReserved=decimal(units(m.otherReserved)-units(r.quantity));row.quantity=decimal(units(row.quantity)-units(r.quantity));
   p.members=p.members.filter(v=>!r.selection.includes(v.id));p.pieceCount=String(p.members.length);p.balanceVersion=m.version;p.dimensionBalance.version=r.after.dimensionBalance;p.dimensionBalance.pieceCount=p.pieceCount;p.availability.version=r.after.availability;p.availability.reservedPieceCount=String(p.members.filter(v=>v.reservationId!==null).length);
   physicalRow.memberIds=physicalRow.memberIds.filter(id=>!r.selection.includes(id));physicalRow.nativeQuantity=row.quantity;p.currentReleaseMemberIds=p.currentReleaseMemberIds.filter(id=>!r.selection.includes(id));
   if(row.quantity==='0'){m.reservationPredicate.rows=m.reservationPredicate.rows.filter(v=>v!==row);p.otherReservations=p.otherReservations.filter(v=>v!==physicalRow);}
  }
  const latest=issueLedger.receipts.at(-1).occurredAt;if(x.capture&&Date.parse(latest)>Date.parse(x.capture.readClock)){x.capture.readClock=latest;x.capture.currentEffectThrough=latest;}
  m.available=decimal(units(m.quantity)-units(m.otherReserved));x.localIssueReceiptIds=issueLedger.receipts.map(r=>r.id);return x;
 }catch{return {complete:false,issues:['本单原领料与当前库存/预约未准确对应，先核原回执，不按旧余额继续。']};}
}
