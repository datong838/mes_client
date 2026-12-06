// @ts-nocheck — 视觉稿移植
import {engineeringCanonical as canonical} from './localEngineeringCodec';
const same=(a,b)=>canonical(a)===canonical(b);
export function planLocalEngineeringReferences(role,body,materials){
 const references=[],issues=[];
 const select=(kind,test,path,allowSuspended=false)=>{const ds=materials.filter(d=>d.kind===kind&&d.state==='issued'&&(d.control?.state==='active'||allowSuspended&&d.control?.state==='suspended')&&test(d));if(ds.length!==1){issues.push({path,state:ds.length?'ambiguous_source':'source_missing',kind});return null;}return ds[0];};
 const doc=(path,value,kind,mode,material=null,targetRole=null)=>{references.push({path,original:structuredClone(value),targetKind:kind,mode,materialRevisionId:material?.revisionId||null,targetRole});};
 const native=(path,value,kind,materialKind,test,mode='content')=>{const m=select(materialKind,test,path);if(m)doc(path,value,kind,mode,m);};
 const parameter=(p,path)=>{
  native(path+'/definitionId',p.definitionId,'parameter_definition','native_parameter_definition',d=>d.body.scopeKind===role&&d.body.nativeDefinitionId===p.definitionId&&d.body.nativeRevisionId===p.definitionRevisionId,'immutable_identity');
  native(path+'/definitionRevisionId',p.definitionRevisionId,'parameter_definition_revision','native_parameter_definition',d=>d.body.scopeKind===role&&d.body.nativeDefinitionId===p.definitionId&&d.body.nativeRevisionId===p.definitionRevisionId);
  if(p.uomId)native(path+'/uomId',p.uomId,'uom','native_unit_observation',d=>d.body.nativeUnitId===p.uomId,'immutable_identity');
 };
 if(role==='spec'){
  doc('/spec',body.spec,'product_spec','cas',null,'productSpec');
  for(const[i,p]of body.parameters.entries())parameter(p,'/parameters/'+i);
  for(const[i,id]of body.drawingRevisionIds.entries())native('/drawingRevisionIds/'+i,id,'drawing_revision','native_drawing_observation',d=>d.body.nativeRevisionId===id);
  native('/draftPolicyRevisionId',body.draftPolicyRevisionId,'draft_policy','native_draft_policy',d=>d.body.domain==='spec'&&d.body.nativeRevisionId===body.draftPolicyRevisionId);
  native('/engineeringSpecPolicyRevisionId',body.engineeringSpecPolicyRevisionId,'engineering_spec_policy','native_spec_policy',d=>d.body.nativeRevisionId===body.engineeringSpecPolicyRevisionId);
 }else if(role==='route'){
  doc('/specDraft',body.specDraft,'domain_draft','cas',null,'spec');
  native('/draftPolicyRevisionId',body.draftPolicyRevisionId,'draft_policy','native_draft_policy',d=>d.body.domain==='route'&&d.body.nativeRevisionId===body.draftPolicyRevisionId);
  for(const[i,s]of body.steps.entries()){const path='/steps/'+i;native(path+'/operationType',s.operationType,'operation_type','native_operation_observation',d=>same(d.body.nativeOperationType,s.operationType),'cas');native(path+'/parameterProfileRevisionId',s.parameterProfileRevisionId,'parameter_profile_revision','native_parameter_profile',d=>d.body.nativeRevisionId===s.parameterProfileRevisionId&&same(d.body.nativeOperationType,s.operationType));for(const[j,p]of s.parameters.entries())parameter(p,path+'/parameters/'+j);}
 }else if(role==='bom'){
  doc('/routeDraft',body.routeDraft,'domain_draft','cas',null,'route');
  native('/quantityBasis/basisUom',body.quantityBasis.basisUom,'uom','native_unit_observation',d=>d.body.nativeUnitId===body.quantityBasis.basisUom.id,'cas');
  native('/draftPolicyRevisionId',body.draftPolicyRevisionId,'draft_policy','native_draft_policy',d=>d.body.domain==='bom'&&d.body.nativeRevisionId===body.draftPolicyRevisionId);
  native('/quantityPolicyRevisionId',body.quantityPolicyRevisionId,'quantity_policy','native_bom_quantity_policy',d=>d.body.nativeRevisionId===body.quantityPolicyRevisionId);
  for(const[i,l]of body.lines.entries()){const path='/lines/'+i;native(path+'/materialItem',l.materialItem,'item','native_material_observation',d=>same(d.body.nativeItem,l.materialItem)&&same(d.body.nativeUom,l.uom),'cas');native(path+'/uom',l.uom,'uom','native_unit_observation',d=>d.body.nativeUnitId===l.uom.id,'cas');if(l.quantityKind==='formula')issues.push({path,state:'complete_formula_program_sources_required'});if(l.componentResolution.kind==='terminal_input')native(path+'/componentResolution/terminalPolicyRevisionId',l.componentResolution.terminalPolicyRevisionId,'terminal_input_policy','native_terminal_input_policy',d=>d.body.nativeRevisionId===l.componentResolution.terminalPolicyRevisionId&&d.body.nativeItemIds.includes(l.materialItem.id));else issues.push({path,state:'complete_nested_child_sources_required'});}
 }else if(role==='quality'){
  doc('/specBinding/specDraft',body.specBinding.specDraft,'domain_draft','cas',null,'spec');doc('/routeBinding/routeDraft',body.routeBinding.routeDraft,'domain_draft','cas',null,'route');
  const fixed=(path,id,kind,targetKind=kind,allowSuspended=false)=>{const d=select(kind,x=>x.revisionId===id,path,allowSuspended);if(d)doc(path,id,targetKind,'content',d);return d;};
  fixed('/coveragePolicyRevisionId',body.coveragePolicyRevisionId,'coverage_policy');const policy=fixed('/draftPolicyRevisionId',body.draftPolicyRevisionId,'draft_policy');
  const cas=(path,ref,kind)=>{const d=select(kind,x=>x.issuance.subjectId===ref.id&&x.control.version===ref.expectedVersion,path);if(d)doc(path,ref,kind,'cas',d);};
  for(const[i,g]of body.groups.entries()){const path='/groups/'+i;native(path+'/operationType',g.operationType,'operation_type','native_operation_observation',d=>same(d.body.nativeOperationType,g.operationType),'cas');if(g.inspectionRequirement==='exempt'){fixed(path+'/exemptionPolicyRevisionId',g.exemptionPolicyRevisionId,'exemption_policy');continue;}cas(path+'/samplingPolicyRevision',g.samplingPolicyRevision,'sampling_policy');cas(path+'/criterionResolverPolicyRevision',g.criterionResolverPolicyRevision,'criterion_resolver_policy');for(const[j,r]of g.standards.entries()){const p=path+'/standards/'+j;cas(p+'/characteristic',r.characteristic,'characteristic');fixed(p+'/characteristicRevisionId',r.characteristicRevisionId,'characteristic','characteristic_revision');if(r.uom)cas(p+'/uom',r.uom,'unit');for(const[k,id]of r.evidenceRevisionIds.entries())fixed(p+'/evidenceRevisionIds/'+k,id,'standard_evidence');for(const[k,m]of r.samplingMethods.methods.entries())fixed(p+'/samplingMethods/methods/'+k+'/methodRevisionId',m.methodRevisionId,'sampling_method','sampling_method',policy?.body.allowSuspendedFixedMethods===true);if(r.evidencePolicyRevisionId)fixed(p+'/evidencePolicyRevisionId',r.evidencePolicyRevisionId,'evidence_policy');}}
 }
 const unique=new Set();for(const r of references){if(unique.has(r.path))issues.push({path:r.path,state:'duplicate_reference_path'});unique.add(r.path);}return {role,references,issues};
}
export function applyLocalEngineeringReferencePlan(body,plan,parents){const out=structuredClone(body),mappings=[];for(const ref of plan.references){let value=structuredClone(ref.original);if(ref.targetRole){const target=parents[ref.targetRole];if(!target)throw Error('Missing private parent '+ref.targetRole);const path=ref.path.split('/').slice(1),field=path.pop();let parent=out;for(const key of path)parent=parent[key];value={id:target.subjectId,expectedVersion:target.version};parent[field]=value;}mappings.push({...ref,replacement:value,referenceContract:ref.targetRole?'new_local_root':'local_observed_ref',changed:!same(ref.original,value)});}return {body:out,mappings};}
