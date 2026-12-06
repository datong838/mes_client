// @ts-nocheck — 视觉稿移植
import {engineeringDigest as digest} from './localEngineeringCodec';

export const engineeringPublicationMappingTargets=Object.freeze({
 spec_parameter:'engineering_parameter_value_id',route_step:'route_step_id',
 bom_line:'bom_line_id',bom_resolution:'bom_component_resolution_id',
 quality_group:'quality_plan_set_member_id',quality_group_plan:'quality_plan_revision_id',
 quality_standard:'quality_plan_item_id',
});
const kinds=Object.keys(engineeringPublicationMappingTargets),roles=['spec','route','bom','quality'];
const requireValue=(value)=>{if(!value)throw Error('published_mapping_integrity_mismatch');};

// Pure metadata projection. This function grants no read capability. The live
// lifecycle checks its own reader before and after calling it; archives cannot
// become an owner. No target body, parameter value, price or criterion escapes.
export function projectEngineeringPublicationRead(record,bundle,source){
 requireValue(record?.stage==='committed_private_local_design_publication'&&record.control.state==='published'&&record.binding.state==='consumed');
 const result=record.result,conversion=record.conversion,mappings=record.projection.mappings;
 requireValue(result.conversionId===conversion.id&&result.bundleRevisionId===bundle.bundleRow.id&&conversion.bundle_revision_id===bundle.bundleRow.id&&result.receiptId===conversion.receipt_id&&record.response.receipt.id===conversion.receipt_id);
 requireValue(result.formalRevisions.length===4&&new Set(result.formalRevisions.map(x=>x.role)).size===4);
 const rootColumns={spec:'spec_revision_id',route:'route_revision_id',bom:'bom_revision_id',quality:'quality_plan_set_revision_id'};
 requireValue(roles.every(role=>result.formalRevisions.find(x=>x.role===role)?.id===conversion[rootColumns[role]]));
 const counts=Object.fromEntries(kinds.map(k=>[k,0])),ids=new Set(),members=new Map(bundle.memberRows.map(m=>[m.id,m]));
 const lines=new Map(source.members.flatMap(member=>member.allLines.map(encoded=>{const row=JSON.parse(encoded.canonicalRowBytes);return [row.id,row];})));
 const plans=new Map(record.projection.mappingPlans.map(p=>[p.id,p]));
 const rows=mappings.map(m=>{
  const member=members.get(m.bundle_member_id),line=lines.get(m.source_line_id),field=engineeringPublicationMappingTargets[m.mapping_kind],plan=plans.get(m.id);
  requireValue(field&&!ids.has(m.id)&&m.conversion_id===conversion.id&&m.bundle_revision_id===bundle.bundleRow.id&&member?.role===m.source_role&&member.draft_revision_id===m.source_draft_revision_id&&line?.draft_revision_id===m.source_draft_revision_id&&Number.isInteger(line.line_no)&&line.line_no>0);
  requireValue(plan?.targetId===m[field]&&plan.source.mappingKind===m.mapping_kind&&plan.source.sourceLineId===m.source_line_id&&plan.source.sourceDraftRevisionId===m.source_draft_revision_id&&plan.source.sourceParentLineId===m.source_parent_line_id&&digest(m.target_content)===m.target_content_digest);
  requireValue(roles.every(role=>m[rootColumns[role]]===conversion[rootColumns[role]]));
  const parent=m.source_parent_line_id===null?null:lines.get(m.source_parent_line_id);
  requireValue(m.mapping_kind==='quality_standard'?parent?.id===line.parent_line_id&&parent.draft_revision_id===m.source_draft_revision_id:m.source_parent_line_id===null);
  ids.add(m.id);counts[m.mapping_kind]++;
  return {id:m.id,kind:m.mapping_kind,source:{role:m.source_role,draftRevisionId:m.source_draft_revision_id,lineId:m.source_line_id,lineNo:line.line_no,parentLineId:m.source_parent_line_id,parentLineNo:parent?.line_no??null},target:{kind:m.mapping_kind,id:m[field],contentSchemaRevisionId:m.target_content_schema_revision_id,contentDigest:m.target_content_digest},contexts:{routeStepId:m.context_route_step_id,bomLineId:m.context_bom_line_id,qualityGroupMemberId:m.context_quality_member_id,qualityPlanRevisionId:m.context_plan_revision_id,criterionSourceId:m.quality_criterion_source_id,criterionSourceContract:m.quality_source_contract_code}};
 });
 requireValue(rows.length===result.mappingCount&&rows.length===record.projection.sourcePlan.mappingCount&&kinds.every(k=>counts[k]===record.projection.sourcePlan.mappingCounts[k]));
 rows.sort((a,b)=>kinds.indexOf(a.kind)-kinds.indexOf(b.kind)||a.source.lineNo-b.source.lineNo||(a.id<b.id?-1:a.id>b.id?1:0));
 return {summary:{conversionId:conversion.id,bundleRevisionId:conversion.bundle_revision_id,receiptId:conversion.receipt_id,productCode:source.productSpecSource.row.code,effectiveAt:conversion.effective_at,convertedAt:conversion.converted_at,formalRevisions:result.formalRevisions,mappingCount:rows.length,mappingCounts:counts,mappingComplete:true,nativeModelCompatible:false,enterpriseIssued:false},rows};
}
