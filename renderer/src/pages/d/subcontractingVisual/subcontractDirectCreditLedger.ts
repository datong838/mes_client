// @ts-nocheck — 视觉稿移植（八十六节）
import {decimal,display} from '../materialConversionVisual/conversionLedgerModel';
import {sha256} from '../../../components/visualShared/localDigest';
import {isOffsetDateTime} from '../../../components/visualShared/calendarTime';
const copy=x=>structuredClone(x),canon=x=>Array.isArray(x)?'['+x.map(canon).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}':JSON.stringify(x);
export const directLocalDigest=x=>sha256(canon(x));
const quantity=x=>typeof x==='string'?decimal(x):null;
function intervals(rows,original){
 if(!Array.isArray(rows))return null;
 const result=[];
 for(const row of rows){if(!row||Object.keys(row).sort().join(',')!=='end,start')return null;const start=quantity(row.start),end=quantity(row.end);if(start===null||end===null||start<0n||end<=start||end>original)return null;result.push({start,end});}
 result.sort((a,b)=>a.start<b.start?-1:a.start>b.start?1:0);
 return result.some((x,i)=>i&&result[i-1].end>x.start)?null:result;
}
const total=rows=>rows.reduce((n,r)=>n+r.end-r.start,0n);
const intersection=(a,b)=>a.flatMap(x=>b.flatMap(y=>{const start=x.start>y.start?x.start:y.start,end=x.end<y.end?x.end:y.end;return end>start?[{start,end}]:[];}));
const minus=(a,b)=>b.reduce((rows,x)=>rows.flatMap(y=>x.end<=y.start||x.start>=y.end?[y]:[...(x.start>y.start?[{start:y.start,end:x.start}]:[]),...(x.end<y.end?[{start:x.end,end:y.end}]:[])]),a.map(x=>({...x})));
const text=rows=>rows.map(x=>({start:display(x.start),end:display(x.end)}));

// Physical stock is counted by its actual origin ledger. Order assignment is a relationship.
export function computeDirectCreditPresence({originalNative,present,claimed,ownBindings,nonDirectVendorNative,otherCreditNative}){
 const original=quantity(originalNative),base=quantity(nonDirectVendorNative),other=quantity(otherCreditNative),empty={state:'incomplete',physicalNative:null,eligibleNative:null,eligible:null,ownBoundStillPresent:null,orderVendorNative:null,allVendorNative:null};
 if(original===null||original<=0n||base===null||base<0n||other===null||other<0n)return empty;
 const p=intervals(present,original),c=intervals(claimed,original),own=intervals(ownBindings,original);if(!p||!c||!own)return empty;
 if(total(minus(own,c))!==0n)return empty; // A private current claim must be in the complete claim ledger.
 const physical=total(p),eligible=minus(p,c),ownedCurrent=total(intersection(p,own));
 return{state:'complete',physicalNative:display(physical),eligibleNative:display(total(eligible)),eligible:text(eligible),ownBoundStillPresent:display(ownedCurrent),orderVendorNative:display(base+ownedCurrent),allVendorNative:display(base+physical+other)};
}

export function inspectDirectCreditLineage(f){
 const errors=[];
 if(!f||f.scope!=='private_local_complete_credit_history'||!f.credit||!f.goodsReceiptLine||!f.receiptSourceBinding||!f.originalReceipt||!f.purchaseOrderLine||!f.vendorLocation||!f.parent||!f.originalDeliveryIdentity||!Array.isArray(f.otherCredits)||!Array.isArray(f.history))return{state:'incomplete',errors:['原实收、来源分量、credit或真实库存父链欠页'],presence:null};
 const cr=f.credit,g=f.goodsReceiptLine,s=f.receiptSourceBinding,r=f.originalReceipt,positive=f.history.find(x=>x?.kind==='original_credit');
 const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
 if(![cr.id,cr.lotId,cr.uomId,g.id,g.receiptId,g.destinationLocationId,s.id,s.receiptId,s.receiptLineId,s.purchaseOrderLineId,f.purchaseOrderLine.id,r.id,r.inventoryTxnId,f.parent.id,f.vendorLocation.id,f.supplierId].every(uuid)||typeof f.purchaseOrderLine.expectedVersion!=='string'||!(/^[1-9][0-9]{0,18}$/).test(f.purchaseOrderLine.expectedVersion)||BigInt(f.purchaseOrderLine.expectedVersion)>9223372036854775807n)return{state:'incomplete',errors:['原实收/来源/采购/credit/位置的完整UUID或采购CAS欠缺'],presence:null};
 if(f.history.filter(x=>x?.kind==='original_credit').length!==1)errors.push('实际原credit必须是完整历史中唯一正初生');
 if(!isOffsetDateTime(cr.createdAt)||!positive?.line||positive.line.id!==cr.id||positive.line.createdAt!==cr.createdAt||positive.txnId!==r.inventoryTxnId||positive.lotId!==g.lotId||positive.uomId!==g.uomId||positive.parentBalanceId!==f.parent.id||quantity(positive.quantity)!==quantity(cr.originalNative))errors.push('原credit全时间→实际txn/库存父/lot/UOM关联不符');
 if(g.receiptId!==r.id||s.receiptId!==r.id||s.receiptLineId!==g.id||s.purchaseOrderLineId!==f.purchaseOrderLine.id||s.uomId!==g.uomId||quantity(s.quantity)===null||quantity(s.quantity)<=0n||quantity(s.quantity)>quantity(g.receivedNative)||quantity(cr.originalNative)!==quantity(g.receivedNative))errors.push('原goods receipt/source binding/采购分量不一致');
 if(g.sourceDigest!==directLocalDigest(f.originalDeliveryIdentity)||g.lotId!==cr.lotId||g.uomId!==cr.uomId||g.destinationLocationId!==f.vendorLocation.id||f.parent.locationId!==f.vendorLocation.id||f.parent.lotId!==cr.lotId||f.parent.uomId!==cr.uomId||f.vendorLocation.custodyPartnerId!==f.supplierId)errors.push('原送货稳定摘要/真实供应商位置/lot/UOM不一致');
 const events=new Set(),removed=[];let present=quantity(cr.originalNative);
 if(present===null||present<=0n)errors.push('原credit量不准确');
 for(const row of f.history){
  if(!row||typeof row!=='object'){errors.push('实际原历史子对象欠页');continue;}
  if(row.kind==='original_credit')continue;
  const q=quantity(row.quantity),span=intervals(row.sourceInterval?[row.sourceInterval]:null,quantity(cr.originalNative)??0n);if(!span||!uuid(row.line?.id)||!uuid(row.txnId)||row.parentBalanceId!==f.parent.id||row.lotId!==cr.lotId||row.uomId!==cr.uomId||q===null||q<=0n||!['consumed_elsewhere','transferred_out'].includes(row.kind)||row.originalCredit?.id!==cr.id||row.originalCredit?.createdAt!==cr.createdAt||!isOffsetDateTime(row.line?.createdAt)||events.has(row.line?.id)){errors.push('原credit正反/转出链有缺页、重复或错父');continue;}
  if(total(span)!==q){errors.push('原耗用/转出真实片段不配实际负量');continue;}removed.push(...span);events.add(row.line.id);if(present!==null)present-=q;
 }
 const actualPresent=intervals(f.present,quantity(cr.originalNative)??0n),allRemoved=intervals(text(removed),quantity(cr.originalNative)??0n);if(!actualPresent||!allRemoved||canon(text(minus([{start:0n,end:quantity(cr.originalNative)??0n}],allRemoved)))!==canon(text(actualPresent)))errors.push('当前在量片段须精确等于原credit减全部实际耗用/转出片段；同合计不能替换');
 const view=computeDirectCreditPresence({originalNative:cr.originalNative,present:f.present,claimed:f.claimed,ownBindings:f.ownBindings,nonDirectVendorNative:f.nonDirectVendorNative,otherCreditNative:f.otherCreditNative});
 const bindingSlices=intervals(f.sourceCreditIntervals,quantity(cr.originalNative)??0n);if(!bindingSlices||quantity(s.quantity)===null||total(bindingSlices)!==quantity(s.quantity))errors.push('采购来源分量须有准确credit区间且量相等，不能借原实收整行或整credit量');
 if(view.state!=='complete'||present===null||present<0n||display(present)!==view.physicalNative)errors.push('原实际正负/转出与当前仍在片段不闭合；不能借同lot其它credit');
 let others=0n;const ids=new Set([cr.id]);
 for(const other of f.otherCredits){const q=quantity(other?.currentNative);if(q===null||!uuid(other.id)||ids.has(other.id)||other.lotId!==cr.lotId||other.uomId!==cr.uomId||other.parentBalanceId!==f.parent.id){errors.push('同父其它credit重复或错lot/UOM/父');continue;}ids.add(other.id);others+=q;}
 if(display(others)!==f.otherCreditNative||view.physicalNative===null||quantity(f.parent.physicalNative)!==quantity(view.physicalNative)+others)errors.push('完整同父来源集合与真实parent当前物量不符');
 const sourceEligible=bindingSlices&&view.state==='complete'?intersection(intervals(view.eligible,quantity(cr.originalNative)),bindingSlices):null;
 return{state:errors.length?'incomplete':'complete',errors,presence:errors.length?null:{...view,sourceEligible:text(sourceEligible),sourceBindableNative:display(total(sourceEligible))}};
}

export function inspectDirectHandoverEvent(event,{tenantId,supplierId,credit,eligible,registeredEvents,orderRemaining}){
 const errors=[];if(!event||!event.credit||!credit||!Array.isArray(eligible)||!Array.isArray(registeredEvents))return{errors:['实际handover事件或全租户加工方事件登记欠页'],selection:null};
 const fields=['tenantId','supplierId','originNamespace','originEventKey','sourceDeliveryKey','sourceLineKey','credit','nativeQuantity','selection','observedAt'];
 let original;try{original=JSON.parse(event.evidenceBytes);}catch{}
 if(!original||original.schemaVersion!=='direct-handover-observation.local.1'||Object.keys(original).sort().join(',')!==['schemaVersion',...fields].sort().join(',')||fields.some(key=>canon(original[key])!==canon(event[key])))errors.push('固定结构原件须逐字段吻合真实完整事件份额，不能重算摘要切原事件');
 for(const key of ['originNamespace','originEventKey','sourceLineKey','sourceDeliveryKey'])if(typeof event[key]!=='string'||[...event[key]].length<1||[...event[key]].length>128)errors.push(`${key}须原件中的1—128字符物理身份；原B sourceDeliveryKey可2000，超161物理列不得截断`);
 if(event.tenantId!==tenantId||event.supplierId!==supplierId||event.credit.id!==credit.id||event.credit.createdAt!==credit.createdAt||!isOffsetDateTime(event.observedAt))errors.push('原事件租户/实际加工方/原credit全时间或观察时间不符');
 if(registeredEvents.some(x=>x?.tenantId===tenantId&&x.supplierId===supplierId&&x.originNamespace===event.originNamespace&&x.originEventKey===event.originEventKey))errors.push('同供应商namespace/event已正式本地登记，换order/line/delivery/command键不能重领');
 const q=quantity(event.nativeQuantity),a=quantity(event.selection?.start),b=quantity(event.selection?.end),remaining=quantity(orderRemaining);
 if(q===null||q<=0n||a===null||b===null||b-a!==q||remaining===null||q>remaining||!eligible.some(x=>x&&quantity(x.start)!==null&&quantity(x.end)!==null&&quantity(x.start)<=a&&quantity(x.end)>=b))errors.push('原件所证完整份额不在当前原credit自由仍在片段或订单余量内；不能改量切原事件');
 if(typeof event.evidenceBytes!=='string'||!event.evidenceBytes||event.evidenceDigest!==sha256(event.evidenceBytes)||event.originEvidenceDigest!==directLocalDigest({tenantId:event.tenantId,supplierId:event.supplierId,originNamespace:event.originNamespace,originEventKey:event.originEventKey,sourceDeliveryKey:event.sourceDeliveryKey,sourceLineKey:event.sourceLineKey,credit:event.credit,nativeQuantity:event.nativeQuantity,selection:event.selection,observedAt:event.observedAt}))errors.push('实际事件原字节或固定份额身份摘要不符');
 return{errors,selection:errors.length?null:copy(event.selection)};
}
