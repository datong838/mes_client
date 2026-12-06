// @ts-nocheck — 视觉稿移植
import {engineeringCanonical as canonical} from './localEngineeringCodec';
const same=(a,b)=>canonical(a)===canonical(b);
const decimal=x=>{if(typeof x!=='string'||! /^-?(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(x))return null;const neg=x.startsWith('-'),[a,b='']=x.replace(/^-/,'').split('.'),n=BigInt(a)*1000000n+BigInt(b.padEnd(6,'0'));return neg?-n:n;};
// A new LOCAL assertion is bound to exact occurrences read from private native
// owners. Its own subject/control IDs remain distinct from native observations.
// These checks never manufacture the native reference's historical lifecycle.
export function localEngineeringSourceMaterialIssues(kind,b,s){
 if(!kind.startsWith('native_'))return [];
 if(!s.bom?.current)return ['same_parent_bom_source_required'];
 const spec=s.spec.head.body,route=s.route.current.head.body,bom=s.bom.current.head.body,errors=[];
 const params=[...(spec.parameters||[]).map(x=>({...x,scopeKind:'spec'})),...route.steps.flatMap(step=>step.parameters.map(x=>({...x,scopeKind:'route'})))];
 const units=new Set([...(s.spec.sources.units.original||[]).map(x=>x.id),...params.map(x=>x.uomId).filter(Boolean),bom.quantityBasis.basisUom.id,...bom.lines.map(x=>x.uom.id)]);
 if(kind==='native_unit_observation'){
  if(!units.has(b.nativeUnitId))errors.push('native_unit_not_observed');
  const known=s.spec.sources.units.original.find(x=>x.id===b.nativeUnitId)||Object.values(s.bomOriginals||{}).find(x=>x.kind==='uom'&&x.id===b.nativeUnitId);
  if(known&&(b.dimension!==known.dimension||known.code&&b.code!==known.code))errors.push('known_native_unit_original_conflict');
  const routeUnit=s.routeOriginals?.find(x=>x.id===b.nativeUnitId);if(routeUnit?.alias?.includes('CELSIUS')&&b.dimension!=='temperature')errors.push('known_native_temperature_unit_conflict');
  if(routeUnit?.kind==='uom'&&routeUnit.dimension&&(b.dimension!==routeUnit.dimension||routeUnit.code&&b.code!==routeUnit.code))errors.push('known_route_unit_original_conflict');
 }

 if(kind==='native_parameter_definition'){
  const found=params.filter(x=>x.scopeKind===b.scopeKind&&x.definitionId===b.nativeDefinitionId&&x.definitionRevisionId===b.nativeRevisionId);
  const original=b.scopeKind==='spec'?s.spec.sources.definitions.original.find(x=>x.id===b.nativeDefinitionId&&x.revisionId===b.nativeRevisionId):null;
  const profileDefinition=b.scopeKind==='route'?s.route.profilePublication?.definitionInputs.find(x=>x.definitionId===b.nativeDefinitionId&&x.definitionRevisionId===b.nativeRevisionId):null;
  if(!found.length&&!original&&!profileDefinition||found.some(x=>x.valueKind!==b.valueKind))errors.push('native_definition_occurrence_mismatch');
  if(profileDefinition&&(b.valueKind!==profileDefinition.valueKind||b.nativeUnitId!==(profileDefinition.unit?.id||null)||!same(b.allowedTextValues,profileDefinition.allowedTextValues)))errors.push('published_profile_definition_mismatch');
  if(original&&(b.code!==original.code||b.label!==original.name||b.valueKind!==original.storageValueKind||(b.nativeUnitId??null)!==(original.uomId??null)||(b.minimum??null)!==(original.min??null)||(b.maximum??null)!==(original.max??null)||!same(b.allowedTextValues,original.allowedValues||[])))errors.push('known_native_definition_original_mismatch');
  if(b.valueKind==='numeric'){
   const min=b.minimum===null?null:decimal(b.minimum),max=b.maximum===null?null:decimal(b.maximum);
   if(!['signed','nonnegative'].includes(b.numberDomain)||!b.nativeUnitId||!units.has(b.nativeUnitId)||min!==null&&max!==null&&min>max||b.numberDomain==='nonnegative'&&(min!==null&&min<0n||max!==null&&max<0n))errors.push('numeric_definition_domain_unit_bounds');
   for(const value of found){const n=decimal(value.numberValue);if(n===null||value.uomId!==b.nativeUnitId||b.numberDomain==='nonnegative'&&n<0n||min!==null&&n<min||max!==null&&n>max)errors.push('actual_native_parameter_outside_definition');}
  }else{
   if(b.numberDomain!==null||b.nativeUnitId!==null||b.minimum!==null||b.maximum!==null)errors.push('non_numeric_definition_null_fields');
   if(b.valueKind==='boolean'&&b.allowedTextValues.length)errors.push('boolean_no_text_values');
   for(const value of found)if(b.valueKind==='text'&&([...value.textValue].length>b.textMaximumCodepoints||b.allowedTextValues.length&&!b.allowedTextValues.includes(value.textValue)))errors.push('native_text_outside_definition');
  }
 }
 if(kind==='native_operation_observation'){
  const found=route.steps.filter(x=>same(x.operationType,b.nativeOperationType)),minimum=decimal(b.minimumStandardMinutes),maximum=decimal(b.maximumYieldRatio);
  if(!found.length||minimum===null||minimum<0n||maximum===null||maximum<=0n||maximum>1000000n)errors.push('operation_observation_limits');
  if(found.some(x=>x.allowSubcontract&&!b.allowSubcontract||decimal(x.standardMinutes)<minimum||decimal(x.yieldRatio)>maximum))errors.push('native_operation_outside_local_definition');
 }
 if(kind==='native_parameter_profile'){
  const found=route.steps.filter(x=>x.parameterProfileRevisionId===b.nativeRevisionId&&same(x.operationType,b.nativeOperationType));
  const members=b.members.map(x=>x.definitionRevisionId),published=s.route.profilePublication;
  if(published?.publication.content.profile.id===b.nativeRevisionId){const fixed=published.publication.memberRows.map(x=>({definitionRevisionId:x.definition_revision_id,required:x.required}));if(!same([...b.members].sort((a,b)=>a.definitionRevisionId.localeCompare(b.definitionRevisionId)),fixed.sort((a,b)=>a.definitionRevisionId.localeCompare(b.definitionRevisionId)))||!found.length||found.some(step=>step.parameters.some(p=>!members.includes(p.definitionRevisionId))||b.members.some(m=>m.required&&!step.parameters.some(p=>p.definitionRevisionId===m.definitionRevisionId))))errors.push('complete_published_profile_members');}
  else if(!found.length||new Set(members).size!==members.length||found.some(x=>!same([...x.parameters.map(p=>p.definitionRevisionId)].sort(),[...members].sort())))errors.push('complete_native_profile_members');
 }
 if(kind==='native_drawing_observation'){
  const original=s.spec.sources.drawings.original.find(x=>x.id===b.nativeRevisionId);let body;try{body=JSON.parse(b.bodyText);}catch{errors.push('local_drawing_invalid_json');}if(!original||!same(body??null,original.content))errors.push('native_drawing_original_bytes');
 }
 if(kind==='native_draft_policy'){
  const body={spec,route,bom}[b.domain],n=b.domain==='spec'?spec.parameters.length:b.domain==='route'?route.steps.length:bom.lines.length;
  if(body.draftPolicyRevisionId!==b.nativeRevisionId||n>b.maximumLines)errors.push('native_domain_draft_policy_occurrence');
 }
 if(kind==='native_spec_policy'){
  const o=s.spec.sources.specPolicy.original;
  if(b.nativeRevisionId!==spec.engineeringSpecPolicyRevisionId||!same(b.nativeSpec,spec.spec)||!same(b.requiredBuiltinFields,o.parameters.requiredBuiltinFieldCodes)||!same(b.requiredDefinitionRevisionIds,o.parameters.requiredDefinitionRevisionIds)||!same(b.optionalDefinitionRevisionIds,o.parameters.optionalDefinitionRevisionIds)||b.requireDrawing!==o.parameters.requireDrawing||b.customerRequirement!==(o.parameters.requireCustomerConfirmation?'required':'not_required')||!same(b.alloyGrades,o.dictionaries.alloyGrades)||!same(b.tempers,o.dictionaries.tempers)||!same(b.surfaceCodes,o.dictionaries.surfaceCodes)||!same(b.colorCodes,o.dictionaries.colorCodes))errors.push('native_spec_policy_full_original');
 }
 if(kind==='native_material_observation'&&!bom.lines.some(x=>same(x.materialItem,b.nativeItem)&&same(x.uom,b.nativeUom)&&(b.classification==='terminal_input')===(x.componentResolution.kind==='terminal_input')))errors.push('native_material_and_uom_occurrence');
 if(kind==='native_bom_quantity_policy'&&bom.quantityPolicyRevisionId!==b.nativeRevisionId)errors.push('native_quantity_policy_occurrence');
 if(kind==='native_terminal_input_policy'){
  const found=bom.lines.filter(x=>x.componentResolution.kind==='terminal_input'&&x.componentResolution.terminalPolicyRevisionId===b.nativeRevisionId);
  if(!found.length||!same([...new Set(found.map(x=>x.materialItem.id))].sort(),[...b.nativeItemIds].sort()))errors.push('native_terminal_policy_complete_items');
 }
 return [...new Set(errors)];
}
