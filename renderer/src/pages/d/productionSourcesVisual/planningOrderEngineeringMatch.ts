// @ts-nocheck — 视觉稿移植（八十五节）
import {inspectLocalOrderLifecycle} from '../salesOrders/localOrderLifecycle';
import {readPlanningEngineeringHandoff} from './planningEngineeringHandoff';

// Inspection only: a confirmed order is not evidence of remaining quantity,
// production-purpose customer eligibility, author permission or approval.
export function assessPlanningOrderEngineering(handoff,orderOwner,lineId){
 const engineering=readPlanningEngineeringHandoff(handoff);
 if(!engineering.ok)return {state:'engineering_unavailable'};
 const order=inspectLocalOrderLifecycle(orderOwner);
 if(order.state!=='readable'||!order.reader||order.pending||order.inflight||order.order?.state!=='confirmed'||!Array.isArray(order.lines)||!Array.isArray(order.records))return {state:'confirmed_order_unavailable'};
 if(order.principals?.author?.tenantId!==engineering.identity.tenantId)return {state:'different_tenant'};
 const confirmed=order.records.filter(r=>r.command==='confirm'&&r.response?.command==='order.confirm'&&r.response?.result?.orderId===order.order.id&&r.response.result.orderVersion===order.order.version);
 // The producer's confirmed order and original result must both be available.
 if(confirmed.length!==1)return {state:'confirmation_original_unavailable'};
 const lines=order.lines.filter(line=>line.id===lineId);
 if(lines.length!==1)return {state:'order_line_unavailable'};
 const line=lines[0],spec=engineering.identity.roots.spec;
 if(!confirmed[0].response.result.confirmedLineIds?.includes(line.id))return {state:'confirmation_original_unavailable'};
 if(line.specRevision?.id!==spec.id||line.specRevision?.expectedVersion!==spec.expectedVersion)return {state:'different_engineering_spec'};
 const product=engineering.identity.productIdentity;if(!product?.itemId||!product?.customerId)return {state:'product_customer_identity_unavailable'};
 if(line.item?.id!==product.itemId)return {state:'different_product_item'};
 if(order.order.customer?.id!==product.customerId)return {state:'different_product_customer'};
 return {state:'same_spec_observed',orderId:order.order.id,orderLineId:line.id,orderLineVersion:line.version,engineeringConversionId:engineering.identity.conversionId,unresolved:['current_remaining_allocation','production_customer_eligibility','site_item_scope','material_availability','production_authority','validation_report','independent_approval'],productionDraftCreated:false,releaseAuthorized:false};
}
