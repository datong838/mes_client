// @ts-nocheck — 视觉稿移植
import {engineeringCanonical as canonical} from './localEngineeringCodec';
const same=(a,b)=>canonical(a)===canonical(b);
// The caller is the private author. This function does not issue qualifications
// from public documents; it only verifies the complete same-owner issued set.
export function localEngineeringNativeDependencyIssues(kind,body,issued,s){
 if(!kind.startsWith('native_'))return [];
 const errors=[],need=(k,test)=>{const d=issued.find(d=>d.kind===k&&d.state==='issued'&&d.control?.state==='active'&&test(d.body));if(!d)errors.push('issued_native_dependency_missing:'+k);else errors.push(...localEngineeringNativeDependencyIssues(d.kind,d.body,issued,s));};
 if(kind==='native_parameter_definition'&&body.valueKind==='numeric')need('native_unit_observation',b=>b.nativeUnitId===body.nativeUnitId);
 if(kind==='native_parameter_profile'){
  need('native_operation_observation',b=>same(b.nativeOperationType,body.nativeOperationType));
  for(const member of body.members)need('native_parameter_definition',b=>b.scopeKind==='route'&&b.nativeRevisionId===member.definitionRevisionId);
 }
 if(kind==='native_spec_policy'){
  need('native_draft_policy',b=>b.domain==='spec'&&b.nativeRevisionId===s.spec.head.body.draftPolicyRevisionId);
  for(const id of [...body.requiredDefinitionRevisionIds,...body.optionalDefinitionRevisionIds])need('native_parameter_definition',b=>b.scopeKind==='spec'&&b.nativeRevisionId===id);
  if(body.requireDrawing)for(const id of s.spec.head.body.drawingRevisionIds)need('native_drawing_observation',b=>b.nativeRevisionId===id);
 }
 if(kind==='native_material_observation')need('native_unit_observation',b=>b.nativeUnitId===body.nativeUom.id);
 if(kind==='native_terminal_input_policy')for(const id of body.nativeItemIds)need('native_material_observation',b=>b.nativeItem.id===id&&b.classification==='terminal_input');
 return [...new Set(errors)];
}
