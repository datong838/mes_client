// @ts-nocheck — 视觉稿移植
import {engineeringCanonical as canonical,engineeringDigest as digest} from './localEngineeringCodec';
import {decodeEngineeringSourceArchive} from './localEngineeringSourceArchive';
import {engineeringRowErrors} from './localEngineeringRows';
import {digest as profileDigest} from '../parameterProfiles/profileHash';
import {localEngineeringMethodRowErrors} from './localEngineeringMethodRows';
import {localEngineeringPublicationRowErrors} from './localEngineeringPublicationRows';
import {localEngineeringSchemaErrors} from './localEngineeringSchema';

export const ENGINEERING_MAPPING_KINDS=Object.freeze(['spec_parameter','route_step','bom_line','bom_resolution','quality_group','quality_group_plan','quality_standard']);
const same=(a,b)=>canonical(a)===canonical(b),roles=['spec','route','bom','quality'];
const need=(value,code)=>{if(!value)throw Error(code);};
function decodeRow(envelope,table){
 need(envelope?.table===table,'expected_'+table+'_envelope');
 let row;try{row=JSON.parse(envelope.canonicalRowBytes);}catch{throw Error('source_row_json_invalid');}
 need(digest(row)===envelope.rowDigest&&!engineeringRowErrors(table,row).length,'source_row_digest_or_shape_invalid');return row;
}
function inspectPublishedProfile(doc,steps,tenantId){
 const projection=doc.sourceProjection;if(!projection)return false;
 need(projection.kind==='actual_received_route_profile_projection','known_profile_publication_projection_required');
 const p=projection.publication,root=p?.content?.profile,rows=p?.memberRows;
 need(p?.state==='fixed_received'&&root?.id===doc.body.nativeRevisionId&&root.tenant_id===tenantId&&root.operation_type_id===doc.body.nativeOperationType.id&&Array.isArray(rows)&&rows.length===p.content.members.length&&rows.length===p.result.memberCount&&profileDigest(p.content)===p.contentDigest&&p.contentDigest===p.result.profileContentDigest,'published_profile_content_mismatch');
 need(new Set(rows.map(r=>r.id)).size===rows.length&&new Set(rows.map(r=>r.definition_id)).size===rows.length,'duplicate_published_profile_members');
 for(const row of rows){const{created_at,created_by,...content}=row;need(!!created_at&&!!created_by&&row.tenant_id===tenantId&&row.profile_revision_id===root.id&&row.operation_type_id===root.operation_type_id&&row.scope_kind==='route_step'&&p.content.members.some(m=>same(m,content)),'published_profile_member_scope_mismatch');
  const origins=p.origins.filter(o=>o.member_id===row.id);need(origins.length===1&&origins[0].tenant_id===tenantId&&origins[0].profile_revision_id===root.id&&origins[0].conversion_id===p.result.conversionId&&origins[0].draft_revision_id===p.result.sourceDraftRevisionId&&origins[0].source_line_kind==='profile_member','published_profile_birth_missing');
 }
 need(same([...doc.body.members].sort((a,b)=>a.definitionRevisionId.localeCompare(b.definitionRevisionId)),rows.map(r=>({definitionRevisionId:r.definition_revision_id,required:r.required})).sort((a,b)=>a.definitionRevisionId.localeCompare(b.definitionRevisionId))),'published_profile_required_flags_mismatch');
 const used=steps.filter(s=>s.parameterProfileRevisionId===root.id);
 need(projection.stepMappings.length===used.length&&new Set(projection.stepMappings.map(x=>x.clientLineKey)).size===used.length,'complete_profile_step_mappings_required');
 for(const step of used){const mappings=projection.stepMappings.find(x=>x.clientLineKey===step.clientLineKey);need(mappings?.state==='fixed_received'&&mappings.profileRevisionId===root.id&&mappings.contentDigest===p.contentDigest&&mappings.mappings.length===step.parameters.length,'exact_profile_step_mapping_required');for(const value of step.parameters){const found=mappings.mappings.filter(m=>m.definitionId===value.definitionId&&m.definitionRevisionId===value.definitionRevisionId),row=rows.find(r=>r.definition_id===value.definitionId);need(found.length===1&&row&&found[0].profileMemberId===row.id&&found[0].required===row.required,'profile_parameter_member_identity_mismatch');}}
 return true;
}
function inspectPublishedMethod(doc,tenantId){
 const p=doc.sourceProjection;if(!p)return false;
 need(p.kind==='actual_received_fixed_method_projection','known_method_publication_projection_required');
 // Earlier projections retained only a method ID and digest. Keep those as
 // historical lineage; complete materialization needs the full real proof.
 if(!p.row||!p.samplePieceUnit||!p.birth)return false;
 const m=p.row,unit=p.samplePieceUnit,b=p.birth;
 need(!localEngineeringMethodRowErrors('quality_sampling_method_revision',m).length&&!localEngineeringMethodRowErrors('quality_sampling_method_control',p.control).length&&!localEngineeringPublicationRowErrors('uom',unit).length,'complete_typed_method_source_rows_required');
 need(m.id===doc.revisionId&&m.id===p.methodId&&m.tenant_id===tenantId&&p.control.method_revision_id===m.id&&p.control.tenant_id===tenantId&&p.control.status===doc.control.state&&p.control.lifecycle_version===doc.control.version&&['active','suspended'].includes(p.control.status)&&unit.id===m.sample_piece_uom_id&&unit.tenant_id===tenantId&&unit.dimension==='count','fixed_method_unit_control_scope_mismatch');
 need(m.content_digest===p.contentDigest&&digest(p.fixedContent)===m.content_digest&&same(p.formalSource.method,m)&&same(p.formalSource.instruments,p.instruments)&&same(p.formalSource.sopRef,p.fixedContent.sopRef)&&p.formalSource.sopRef.documentRevisionId===m.sop_document_revision_id&&p.sopRevisionId===m.sop_document_revision_id&&p.formalRegistry.row.id===m.source_schema_revision_id&&!localEngineeringSchemaErrors(p.formalRegistry.row.schema_document,p.formalSource).length,'method_fixed_content_or_registry_mismatch');
 need(new Set(p.instruments.map(x=>x.id)).size===p.instruments.length&&new Set(p.instruments.map(x=>x.instrument_id)).size===p.instruments.length&&p.instruments.every(x=>!localEngineeringMethodRowErrors('quality_sampling_method_instrument',x).length&&x.method_revision_id===m.id&&x.tenant_id===tenantId)&&(!m.requires_instrument||p.instruments.length>0),'complete_fixed_method_instruments_required');
 need(p.subject.id===m.formal_subject_id&&p.subject.object_id===m.id&&p.subject.subject_kind==='quality_sampling_method_revision'&&p.subject.tenant_id===tenantId&&m.applicable_value_kinds.includes(doc.body.valueKind)&&m.destructive===doc.body.destructive,'method_subject_or_value_kind_mismatch');
 need(b.conversion.id===m.conversion_id&&b.conversion.draft_id===m.source_draft_id&&b.conversion.draft_revision_id===m.source_draft_revision_id&&b.conversion.receipt_id===m.receipt_id&&b.conversion.formal_subject_id===m.formal_subject_id&&b.receipt.id===m.receipt_id&&b.claim.ordinary_conversion_id===m.conversion_id&&b.claim.formal_subject_id===m.formal_subject_id&&b.claim.draft_id===m.source_draft_id&&b.claim.draft_revision_id===m.source_draft_revision_id&&b.approval.id===m.approval_id&&b.approval.status==='approved'&&b.step.instance_id===b.approval.id&&b.step.decision==='approved'&&b.step.assignee_id!==b.approval.requester_id&&b.approvalBinding.id===m.approval_binding_id&&b.approvalBinding.approval_id===m.approval_id&&b.approvalBinding.state==='consumed','method_actual_publication_birth_mismatch');
 need(p.consumption.methodRowDigest===digest(m)&&p.consumption.memberSetDigest===digest(p.instruments)&&p.consumption.controlDigest===digest(p.control)&&p.consumption.fixedContentDigest===m.content_digest,'method_consumption_proof_mismatch');
 return true;
}
/** Complete source-to-result obligations, without allocating formal IDs or changing
 * any draft. JSON supplied here is historical data, never authority. A branded
 * lifecycle reader must fence the live source before exposing this plan. */
// Reflect actual projection capabilities before the irreversible local conversion attempt.
// This reports missing integration; it never mints formula or child-BOM authority.
export function publicationBomMaterialGaps(lines){
 const issues=[];for(const [index,line] of (lines||[]).entries()){
  const label=`第${index+1}项用料`,id=line.clientLineKey||`line-${index+1}`;
  if(line.quantityKind==='formula')issues.push({code:'actual_formula_program_producer_required',area:'用料公式',subjectLabel:label,sourceRevisionId:id,message:'本项为公式用量，当前发布尚未接入该固定公式与程序的完整实际来源，暂不能建立发布对应关系。',nextAction:'由公式及工程责任岗接入同版公式、程序和独立审签原件，再核对本项用料。'});
  else if(line.quantityKind!=='fixed')issues.push({code:'bom_quantity_kind_unresolved',area:'用料数量',subjectLabel:label,sourceRevisionId:id,message:'本项用量方式无法确认，暂不能建立发布对应关系。',nextAction:'由工程责任岗核对固定量或公式原稿。'});
  if(line.componentResolution?.kind==='fixed_child_bom')issues.push({code:'actual_child_bom_closure_producer_required',area:'子清单',subjectLabel:label,sourceRevisionId:id,message:'本项引用子清单，当前发布尚未接入该固定版本的完整递归来源，暂不能建立发布对应关系。',nextAction:'由工程责任岗核对固定子清单版本、完整层级及原依据，再接入本次发布。'});
  else if(line.componentResolution?.kind!=='terminal_input')issues.push({code:'bom_resolution_unresolved',area:'用料组成',subjectLabel:label,sourceRevisionId:id,message:'本项物料组成方式无法确认，暂不能建立发布对应关系。',nextAction:'由工程责任岗核对终端物料或固定子清单原稿。'});
 }return issues;
}
export function planLocalEngineeringPublicationSources(bundle,source){
 need(bundle?.content&&source?.members&&source.productSpecSource,'complete_bundle_and_adoption_required');
 need(digest(bundle.content)===bundle.bundleRow?.bundle_digest,'fixed_bundle_digest_mismatch');
 need(bundle.memberRows.length===4&&source.members.length===4&&new Set(bundle.memberRows.map(x=>x.role)).size===4&&new Set(source.members.map(x=>x.role)).size===4,'exact_four_source_members_required');
 const packets={},allSourceIds=new Set(),mappings=[],issues=[];
 for(const role of roles){
  const member=bundle.memberRows.find(x=>x.role===role),s=source.members.find(x=>x.role===role),body=bundle.content.members.find(x=>x.member.role===role);
  need(member&&s&&body,'all_four_roles_required');
  const draft=decodeRow(s.draft,'domain_draft'),revision=decodeRow(s.revision,'domain_draft_revision');
  need(member.bundle_revision_id===bundle.bundleRow.id&&member.tenant_id===bundle.bundleRow.tenant_id&&same(body.member,Object.fromEntries(Object.entries(member).filter(([key])=>!['created_at','created_by','observed_draft_version'].includes(key)))),'bundle_member_scope_mismatch');
  need(draft.id===member.draft_id&&revision.id===member.draft_revision_id&&revision.draft_id===draft.id&&draft.current_revision_id===revision.id&&revision.tenant_id===member.tenant_id&&revision.command_revision_id===member.source_command_revision_id&&revision.schema_revision_id===member.source_schema_id&&revision.content_digest===member.content_digest&&digest(revision.payload)===member.content_digest&&same(s.decodedBody,revision.payload)&&same(body.bodyPayload,revision.payload),'fixed_source_revision_mismatch');
  const lines=s.allLines.map(x=>decodeRow(x,'domain_draft_line'));
  const keys=new Set(),lineNumbers=new Set();for(const row of lines){
   need(!allSourceIds.has(row.id)&&!keys.has(canonical([row.parent_line_id,row.client_line_key])),'duplicate_source_line_identity');allSourceIds.add(row.id);keys.add(canonical([row.parent_line_id,row.client_line_key]));
   need(row.tenant_id===member.tenant_id&&row.draft_revision_id===revision.id&&row.line_digest===digest(row.line_payload),'source_line_scope_or_digest_mismatch');
   need(row.line_no>0&&!lineNumbers.has(row.line_no),'positive_unique_source_line_number_required');lineNumbers.add(row.line_no);
  }
  packets[role]={member,body:body.bodyPayload,lines};
 }
 const add=(role,line,kind,context={})=>{const member=packets[role].member;mappings.push({mappingKind:kind,sourceRole:role,bundleMemberId:member.id,sourceDraftRevisionId:member.draft_revision_id,sourceLineId:line.id,sourceLineKind:line.line_kind,sourceParentLineId:line.parent_line_id,...context});};
 const matchFlat=(packet,values,kind,keyOf)=>{
  need(packet.lines.length===values.length,'complete_'+kind+'_line_count_required');
  return values.map(value=>{const {clientLineKey,...withoutKey}=value,raw=clientLineKey===undefined?value:withoutKey;const matches=packet.lines.filter(l=>l.line_kind==='flat'&&l.parent_line_id===null&&l.parent_line_kind===null&&l.client_line_key===keyOf(value)&&same(l.line_payload,raw));need(matches.length===1,'exact_'+kind+'_line_required');return matches[0];});
 };
 const spec=packets.spec,route=packets.route,bom=packets.bom,quality=packets.quality;
 const specRows=matchFlat(spec,spec.body.parameters,'spec_parameter',x=>x.definitionId);
 specRows.forEach(line=>add('spec',line,'spec_parameter'));
 const routeRows=matchFlat(route,route.body.steps,'route_step',x=>x.clientLineKey),stepByKey=new Map(route.body.steps.map((s,i)=>[s.clientLineKey,{body:s,line:routeRows[i]}]));
 need(stepByKey.size===routeRows.length,'duplicate_route_step_key');
 routeRows.forEach(line=>add('route',line,'route_step'));
 const bomRows=matchFlat(bom,bom.body.lines,'bom_line',x=>x.clientLineKey);
 issues.push(...publicationBomMaterialGaps(bom.body.lines));
 bomRows.forEach((line,i)=>{const step=stepByKey.get(bom.body.lines[i].routeStepKey);need(step,'bom_route_source_missing');add('bom',line,'bom_line',{routeSourceLineId:step.line.id});add('bom',line,'bom_resolution',{bomSourceLineId:line.id,routeSourceLineId:step.line.id});});
 let standards=0;const groupKeys=new Set();
 for(const group of quality.body.groups){
  need(!groupKeys.has(group.clientGroupKey),'duplicate_quality_group_key');groupKeys.add(group.clientGroupKey);
  const candidates=quality.lines.filter(l=>l.line_kind==='quality_group'&&l.client_line_key===group.clientGroupKey&&l.parent_line_id===null&&l.parent_line_kind===null);
  need(candidates.length===1,'exact_quality_group_line_required');const line=candidates[0],{standards:children,clientGroupKey,...raw}=group;
  need(same(line.line_payload,raw),'quality_group_body_mismatch');
  const step=stepByKey.get(group.routeStepKey);need(step&&same(step.body.operationType,group.operationType),'quality_group_route_source_mismatch');
  add('quality',line,'quality_group',{routeSourceLineId:step.line.id});
  const actualChildren=quality.lines.filter(l=>l.parent_line_id===line.id);
  if(group.inspectionRequirement==='exempt'){need(children===undefined&&!actualChildren.length,'exempt_group_cannot_have_standard_sources');continue;}
  need(group.inspectionRequirement==='inspect'&&Array.isArray(children)&&children.length>0&&actualChildren.length===children.length,'complete_quality_standard_sources_required');
  add('quality',line,'quality_group_plan',{qualityGroupSourceLineId:line.id,routeSourceLineId:step.line.id});
  for(const standard of children){const {clientLineKey,...payload}=standard,matches=actualChildren.filter(l=>l.line_kind==='quality_standard'&&l.parent_line_kind==='quality_group'&&l.client_line_key===clientLineKey&&same(l.line_payload,payload));need(matches.length===1,'exact_quality_standard_parent_required');add('quality',matches[0],'quality_standard',{qualityGroupSourceLineId:line.id,routeSourceLineId:step.line.id});standards++;}
 }
 need(quality.lines.length===groupKeys.size+standards,'unmapped_quality_source_lines');
 const archive=decodeEngineeringSourceArchive(source.sourceArchive);need(archive.ok&&Array.isArray(archive.value.materialOriginals?.documents),'complete_original_material_archive_required');
 const documents=archive.value.materialOriginals.documents;
 // Observation-only legacy profiles and plan-method descriptions are valid draft
 // lineage. They do not prove the native member IDs or a released method root.
 const profileIds=[...new Set(route.body.steps.map(s=>s.parameterProfileRevisionId))];
 for(const id of profileIds){const doc=documents.find(d=>d.kind==='native_parameter_profile'&&d.body.nativeRevisionId===id);need(doc,'route_profile_original_missing');if(inspectPublishedProfile(doc,route.body.steps,bundle.bundleRow.tenant_id))continue;const usedBy=route.body.steps.flatMap((s,i)=>s.parameterProfileRevisionId===id?[`路线第${i+1}步（${s.clientLineKey}）`]:[]);issues.push({code:'profile_member_publication_proof_required',area:'工序参数',subjectLabel:usedBy.join('、'),sourceRevisionId:id,message:'工序参数配置缺少已发布成员的完整原记录，暂不能建立发布对应关系。',nextAction:'由工艺编制岗位接入该版参数配置的发布原件，再核对路线所用成员。'});}
 const methodIds=[...new Set(quality.body.groups.flatMap(g=>(g.standards||[]).flatMap(s=>s.samplingMethods.methods.map(m=>m.methodRevisionId))))];
 for(const id of methodIds){const doc=documents.find(d=>d.kind==='sampling_method'&&d.revisionId===id);need(doc,'fixed_sampling_method_original_missing');if(!inspectPublishedMethod(doc,bundle.bundleRow.tenant_id))issues.push({code:'fixed_method_publication_proof_required',area:'检验方法',subjectLabel:doc.body.label,sourceRevisionId:id,message:'本版检验方法缺少完整的已发布方法及样本计量单位原记录。',nextAction:'由检验方法编制岗位核对方法发布原件及样本单位，再将该固定版本交给检验标准使用。'});}
 const counts=Object.fromEntries(ENGINEERING_MAPPING_KINDS.map(k=>[k,mappings.filter(m=>m.mappingKind===k).length]));
 return {profile:'engineering.bundle.publication-source-plan.local.1',bundleRevisionId:bundle.bundleRow.id,bundleDigest:bundle.bundleRow.bundle_digest,sourceCount:allSourceIds.size,mappingCount:mappings.length,mappingCounts:counts,mappings,issues,outcome:issues.length?'incomplete':'source_plan_complete',formalMappingCreated:false,formalRootsCreated:false,publicationAuthorized:false,sourceQualified:false,scope:'complete source obligations only; final source/actor/report/approval, native allocations and atomic publication remain distinct'};
}
