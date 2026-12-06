// @ts-nocheck — 视觉稿移植（八十五节）
const clone=x=>JSON.parse(JSON.stringify(x));
const units=x=>{if(typeof x!=='string'||!/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(x))throw Error('原材料数量无效');return BigInt(x.split('.')[0])*1000000n+BigInt((x.split('.')[1]||'').padEnd(6,'0'));};
const decimal=x=>{const f=(x%1000000n).toString().padStart(6,'0').replace(/0+$/,'');return (x/1000000n).toString()+(f?'.'+f:'');};
export function applyProductionReleaseFacts(body,ledger){
 if(!body||!ledger?.releases?.length)return body;
 const x=clone(body),releases=ledger.releases.filter(r=>r.productionOrderId===body.productionOrderId);
 for(const release of releases){
  for(const assignment of release.assignments){const op=x.operations.find(o=>o.id===assignment.workOperationId);if(op){op.state='scheduled';op.scheduleAssignmentId=assignment.id;}}
  for(const booking of release.bookings){const resource=x.resources.find(r=>r.id===booking.resourceId);if(resource){resource.bookings.push(clone(booking));resource.constraintsEpoch=(BigInt(resource.constraintsEpoch)+1n).toString();}}
  for(const reservation of release.reservations){if(reservation.balanceId===x.material.balanceId){x.material.reservationPredicate.rows.push({id:reservation.id,quantity:reservation.reservedQuantity});x.material.otherReserved=decimal(units(x.material.otherReserved)+units(reservation.reservedQuantity));const p=x.material.physical;if(p&&reservation.dimensionReservation){for(const member of p.members)if(reservation.physicalMemberIds.includes(member.id))member.reservationId=reservation.id;p.availability.reservedPieceCount=(BigInt(p.availability.reservedPieceCount)+BigInt(reservation.initialPieceCount)).toString();p.availability.version=reservation.dimensionReservation.availabilityVersionAfter;p.otherReservations.push({id:reservation.id,nativeQuantity:reservation.reservedQuantity,memberIds:[...reservation.physicalMemberIds]});p.currentReleaseMemberIds=[...(p.currentReleaseMemberIds||[]),...reservation.physicalMemberIds];p.plannedMemberIds=[];}else if(p){p.sourceComplete=false;p.availability.complete=false;x.complete=false;x.issues=[...x.issues,'原排程预留未带实物子预约，保持原记录不补根数；请交计划和仓储岗按实际原件接续。'];}}}
 }
 x.material.available=decimal(units(x.material.quantity)-units(x.material.otherReserved));x.localReleaseVersion=ledger.version;if(units(x.material.available)<units(x.material.recipe.requiredQuantity)){x.complete=false;x.issues=[...x.issues,'本单已安排并预留材料，当前剩余量不足以再次按原整量冻结；请核原安排，不重新派工。'];}return x;
}

export function productionReleaseTotals(release){const m=release.currentRead.current.material,reserved=release.reservations.reduce((n,x)=>n+units(x.reservedQuantity),0n),total=units(m.otherReserved)+reserved;return {reserved:decimal(reserved),otherReserved:m.otherReserved,totalReserved:decimal(total),stock:m.quantity,available:decimal(units(m.quantity)-total)};}
