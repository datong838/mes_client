// @ts-nocheck — 视觉稿移植（八十五节）
// Fixed synthetic engineering read -> local facts born in the same release transition.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function productionRouteErrors(route,body){
  if(!route||route.complete!==true||!route.snapshotId||!Array.isArray(route.nodes)||!route.nodes.length)return ['本稿完整生产路线与工序尚未取得，请交工程责任岗补齐后再发布。'];
  if(!same(route.site,body.site)||!same(route.item,body.item)||!same(route.routeRevision,body.routeRevision))return ['工序路线与本稿工厂、产品或路线原版本不一致，请交工程责任岗核清，不能套用其他路线。'];
  const seen=new Set();
  for(const node of route.nodes){
    if(typeof node.key!=='string'||!node.key||typeof node.name!=='string'||!node.name||seen.has(node.key)||!Array.isArray(node.predecessors)||new Set(node.predecessors).size!==node.predecessors.length||node.predecessors.some(x=>!seen.has(x)))return ['生产路线的工序身份或前后序不完整，请交工程责任岗核清后再发布。'];
    seen.add(node.key);
  }
  return [];
}
export function createProductionFacts(route,body,orderId,key,at){
  const errors=productionRouteErrors(route,body);if(errors.length)throw new Error(errors[0]);
  const idFor=nodeKey=>`${orderId}-OP-${nodeKey}`;
  return {localOnly:true,productionOrderId:orderId,releaseKey:key,createdAt:at,routeSnapshot:JSON.parse(JSON.stringify(route)),workOperations:route.nodes.map(node=>({id:idFor(node.key),version:'1',productionOrderId:orderId,nodeKey:node.key,name:node.name,routeRevision:{...route.routeRevision},plannedQuantity:{...body.plannedQuantity},predecessorOperationIds:node.predecessors.map(idFor),state:'created',scheduleAssignmentId:null}))};
}
export function readProductionOperations(facts,intake){
  const missing={complete:false,operations:[]};
  if(!facts||facts.localOnly!==true||facts.productionOrderId!==intake.productionOrderId||facts.releaseKey!==intake.releaseKey||!Array.isArray(facts.workOperations))return missing;
  const route=facts.routeSnapshot,body={site:intake.engineering.site,item:intake.engineering.item,routeRevision:intake.engineering.route};
  if(productionRouteErrors(route,body).length||facts.workOperations.length!==route.nodes.length)return missing;
  const quantities=intake.rows?.map(x=>x.quantity);
  if(!quantities?.length||new Set(quantities.map(x=>x.uomId)).size!==1)return missing;
  const amount=value=>{if(typeof value!=='string'||!/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(value))return null;const [a,b='']=value.split('.');return BigInt(a)*1000000n+BigInt(b.padEnd(6,'0'));};
  const total=quantities.reduce((n,x)=>n+amount(x.value),0n);
  const ids=new Set();
  for(let i=0;i<route.nodes.length;i++){
    const node=route.nodes[i],op=facts.workOperations[i];
    if(!op||!op.id||ids.has(op.id)||op.productionOrderId!==intake.productionOrderId||op.nodeKey!==node.key||op.name!==node.name||!same(op.routeRevision,route.routeRevision)||!op.plannedQuantity?.value||!op.plannedQuantity?.uomId||op.plannedQuantity.uomId!==quantities[0].uomId||amount(op.plannedQuantity.value)!==total||!same(op.predecessorOperationIds,node.predecessors.map(k=>facts.workOperations.find(x=>x.nodeKey===k)?.id)))return missing;
    ids.add(op.id);
  }
  return {complete:true,operations:facts.workOperations.map(x=>({...x,plannedQuantity:{...x.plannedQuantity},predecessorOperationIds:[...x.predecessorOperationIds]})),routeSnapshotId:route.snapshotId};
}
