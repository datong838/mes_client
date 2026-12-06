// @ts-nocheck — 视觉稿移植
import createContract from '../../../../../../docs/system/新MES系统设计/全波次设计附件/U21完整契约/operations437/contracts/business.quality.plan.createDraft--c165bb84.schema.json';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import setSchema from '../../../../../../docs/system/新MES系统设计/全波次设计附件/U21完整契约/engineering-nested-design/quality_set_formal.v3.content.schema.json';
import mappingSchema from '../../../../../../docs/system/新MES系统设计/全波次设计附件/U21完整契约/engineering-nested-design/quality_method_bindings.birth_mapping.schema.json';
import {materializePlan} from './planFormal';
import {compileQualityResolution} from '../qualityFull/qualityResolutionProducer';
const ajv=new Ajv({strict:false,allErrors:true});addFormats(ajv);
const validBody=ajv.compile(createContract.properties.business.properties.payload),validSet=ajv.compile(setSchema),validMapping=ajv.compile(mappingSchema),clone=x=>structuredClone(x),need=(x,s)=>{if(!x)throw Error(s);};
/** Publish-stage local content projection. The caller must already own source checks,
 * independent approval, transaction allocation and commit; this function grants none. */
export async function materializePlanStrict(body,env){
 need(validBody(body),'完整冻结草稿正文不符合准确workflow-set4：'+ajv.errorsText(validBody.errors));
 const projected=await materializePlan(body,env),result=clone(projected),inputs=[],resolutions=[];
 for(const member of result.content.members)for(const packet of member.items){
  const input=projected.inputContents.find(x=>x.planItemId===packet.item.id),r=packet.resolution;
  need(input,'本正式项目缺完整来源解析输入，不补空列表');
  const compiled=compileQualityResolution(input,{resolutionId:r.id,tenantId:r.tenant_id,characteristicId:r.characteristic_id,algorithmCode:r.algorithm_code,sampling:r.sample_plan.requirements.map(x=>({sourceId:x.sourceId,samplingPolicyRevisionId:x.samplingPolicyRevisionId,samplingGroupKey:x.samplingGroupKey,sharingMode:x.sharingMode}))});
  need(await env.digest(clone(compiled.input))===compiled.resolutionContent.resolution.input_digest,'本地命名codec与完整解析input的规范摘要不一致，不能混用');
  need(await env.digest(clone(compiled.resolutionContent))===compiled.resolvedDigest,'本地命名codec与完整解析结果摘要不一致，不能混用');
  packet.sources=clone(compiled.input.sources);packet.selections=clone(compiled.input.selections);packet.resolution=clone(compiled.resolutionContent.resolution);
  inputs.push(compiled.input);resolutions.push({content:compiled.resolutionContent,resolvedDigest:compiled.resolvedDigest});
 }
 result.inputContents=inputs;result.resolutionContents=resolutions;
 need(validSet(result.content),'完整正式标准集不符合formal3：'+ajv.errorsText(validSet.errors));
 const counts={groupCount:result.content.members.length,inspectGroupCount:0,exemptGroupCount:0,sourceCount:0,itemCount:0,methodBindingCount:0};
 const sources=[];
 for(const member of result.content.members){
  if(member.member.inspection_requirement==='exempt'){counts.exemptGroupCount++;need(member.plan===null&&member.items.length===0,'免检组必须保真实NULL/空项目');continue;}
  counts.inspectGroupCount++;counts.itemCount+=member.items.length;
  for(const packet of member.items){counts.sourceCount+=packet.sources.length;for(const source of packet.sources){counts.methodBindingCount+=source.methodBindings.length;sources.push(source);}}
 }
 need(Object.keys(counts).every(k=>counts[k]===projected.counts[k]),'组、原来源、指标或逐源方法实际计数不符');
 need(result.methodBirthMappings.length===sources.length,'每原来源必须有完整方法出生映射');
 const mapped=new Set();
 for(const mapping of result.methodBirthMappings){
  need(validMapping(mapping),'方法出生映射不符合原Schema：'+ajv.errorsText(validMapping.errors));
  const source=sources.find(x=>x.id===mapping.criterionSourceId);
  need(source&&!mapped.has(source.id)&&mapping.sourceDraftRevisionId===source.source_draft_revision_id&&mapping.sourceDraftLineId===source.source_line_id,'方法映射错原来源/草稿父或重复');mapped.add(source.id);
  need(mapping.methodBindings.length===source.methodBindings.length&&new Set(mapping.methodBindings.map(x=>x.methodBindingId)).size===mapping.methodBindings.length&&mapping.methodBindings.every(x=>source.methodBindings.some(b=>b.id===x.methodBindingId&&b.method_revision_id===x.methodRevisionId)),'每源所有实际方法与新绑定映射必须完整，不漏替代方法');
 }
 return {...result,contentDigest:await env.digest(clone(result.content)),publicationCreated:false};
}
