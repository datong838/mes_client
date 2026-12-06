// @ts-nocheck — 视觉稿移植（八十五节）
import {inspectLocalEngineeringPublishedBasisForPlanning} from '../engineeringBundle/localEngineeringPublishedBasisRead';

// This handle only keeps a live recipient reader, never an archive or write grant.
const handles=new WeakMap();
const fail=state=>({ok:false,state});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function observe(reader,expected){
 const r=inspectLocalEngineeringPublishedBasisForPlanning(reader);
 if(!r.ok)return fail(r.state==='planning_purpose_required'?'planning_purpose_required':'engineering_read_unavailable');
 const {packet,productIdentity,grant,currentSource,confirmation,effectiveState}=r;
 if(grant.purpose!=='planning_basis'||packet.scope.purpose!=='planning_basis')return fail('planning_purpose_required');
 if(!currentSource)return fail('engineering_source_changed');
 if(effectiveState!=='declared_time_reached')return fail('engineering_not_yet_effective');
 if(!confirmation||confirmation.grantId!==grant.id||confirmation.recipientActorId!==grant.recipientActorId||confirmation.purpose!==grant.purpose||confirmation.scopeDigest!==packet.scopeDigest||confirmation.contentDigest!==packet.contentDigest||!same(confirmation.scope,packet.scope))return fail('engineering_confirmation_required');
 const spec=packet.content.spec?.revision,route=packet.content.route?.revision,bom=packet.content.bom?.revision;
 if(!spec?.id||!route?.id||!bom?.id||route.spec_revision_id!==spec.id||bom.route_revision_id!==route.id||[spec,route,bom].some(x=>x.tenant_id!==packet.scope.tenantId||x.status!=='released'||typeof x.row_version!=='string'||!/^\d+$/.test(x.row_version)))return fail('engineering_roots_incomplete');
 const identity={grantId:grant.id,confirmationId:confirmation.id,tenantId:packet.scope.tenantId,conversionId:packet.scope.conversionId,productIdentity,scopeDigest:packet.scopeDigest,contentDigest:packet.contentDigest,roots:{spec:{id:spec.id,expectedVersion:spec.row_version},route:{id:route.id,expectedVersion:route.row_version},bom:{id:bom.id,expectedVersion:bom.row_version}}};
 if(expected&&!same(identity,expected))return fail('engineering_handoff_changed');
 return {ok:true,identity,productCode:packet.scope.productCode,effectiveAt:packet.scope.effectiveAt};
}
export function createPlanningEngineeringHandoff(reader){
 const result=observe(reader);if(!result.ok)return result;
 const handle=Object.freeze({kind:'local_planning_engineering_handoff'});handles.set(handle,{reader,identity:result.identity});
 return {ok:true,handle,identity:structuredClone(result.identity)};
}
export function readPlanningEngineeringHandoff(handle){
 const saved=handles.get(handle);if(!saved)return fail('actual_engineering_handoff_required');
 return observe(saved.reader,saved.identity);
}
