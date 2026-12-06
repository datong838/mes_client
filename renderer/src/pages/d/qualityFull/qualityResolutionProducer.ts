// @ts-nocheck — 视觉稿移植（八十九节）
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import inputSchema from '../../../../../../docs/system/新MES系统设计/全波次设计附件/U21完整契约/engineering-nested-design/quality_resolution_input.v2.schema.json';
import contentSchema from '../../../../../../docs/system/新MES系统设计/全波次设计附件/U21完整契约/engineering-nested-design/quality_resolution.v2.content.schema.json';
import {lifecycleDigest as digest,lifecycleCanonical as canonical} from '../productionSourcesVisual/executionLifecycleState';
const ajv=new Ajv({strict:false,allErrors:true});addFormats(ajv);
const validateInput=ajv.compile(inputSchema),validateContent=ajv.compile(contentSchema);
const clone=x=>JSON.parse(JSON.stringify(x)),need=(ok,message)=>{if(!ok)throw Error(message);},same=(a,b)=>canonical(a)===canonical(b);
const criterionKeys=['characteristic_revision_id','value_kind','number_domain','criterion_mode','lower_limit','upper_limit','expected_text','expected_boolean','accepted_text_values','evidence_policy_revision_id','uom_id'];
const decimal=x=>{need(typeof x==='string'&&/^-?(?:0|[1-9][0-9]*)(?:\.[0-9]{1,6})?$/.test(x),'标准数值须保十进制原文，最多6位小数');const sign=x.startsWith('-')?-1n:1n,[i,f='']=(sign<0n?x.slice(1):x).split('.');return sign*(BigInt(i)*1000000n+BigInt(f.padEnd(6,'0')));};
function checkConjunction(sources){
 if(!sources.length)return;
 const first=sources[0];need(sources.every(x=>x.value_kind===first.value_kind&&x.number_domain===first.number_domain&&x.uom_id===first.uom_id),'来源值类型、数值域或单位不同，不能无批准换算静默合并');
 if(first.value_kind==='numeric'){
  const lowers=[],uppers=[];for(const x of sources){if(x.lower_limit!==null)lowers.push(decimal(x.lower_limit));if(x.upper_limit!==null)uppers.push(decimal(x.upper_limit));}
  const lower=lowers.reduce((a,b)=>a===null||b>a?b:a,null),upper=uppers.reduce((a,b)=>a===null||b<a?b:a,null);need(lower===null||upper===null||lower<=upper,'全部参与数值标准范围无交集，须返回原编制冲突，不能发布空条件');
 }else if(first.value_kind==='boolean')need(new Set(sources.map(x=>x.expected_boolean)).size===1,'原布尔条件冲突，false不能当缺值');
 else if(first.value_kind==='text'){
  let allowed=null;for(const x of sources){const values=x.criterion_mode==='exact'?[x.expected_text]:x.accepted_text_values;need(Array.isArray(values)&&values.length>0,'原文本标准集合未齐');allowed=allowed===null?values:allowed.filter(v=>values.includes(v));}need(allowed.length>0,'全部参与文本标准无公共取值，不能发布');
 }
}
/** Deterministic content builder only. Does not approve, publish, grant permission or create runtime facts. */
export function compileQualityResolution(input,config){
 need(validateInput(input),'原标准解析输入不符合准确input2 Schema：'+ajv.errorsText(validateInput.errors));
 need(input?.schemaVersion==='quality.resolution-input.2','须完整resolution-input2，不能用聚合项目摘要代来源');
 need(config?.algorithmCode==='all_applicable_v1','本编译器当前未接其他算法，不自动退为全部适用');
 const data=clone(input),sources=data.sources,selections=data.selections;
 need(Array.isArray(sources)&&sources.length>0&&Array.isArray(selections),'原来源与逐源选择必须完整');
 need(new Set(sources.map(x=>x.id)).size===sources.length&&new Set(sources.map(x=>x.source_line_id)).size===sources.length,'原来源或原标准行重复');
 need(selections.length===sources.length&&new Set(selections.map(x=>x.source_id)).size===sources.length&&new Set(selections.map(x=>x.id)).size===sources.length,'每个原来源须恰一真实选择，不能遗漏或重复');
 const parent={tenant_id:config.tenantId,plan_item_id:data.planItemId,plan_revision_id:data.planRevisionId,characteristic_id:config.characteristicId,characteristic_revision_id:data.characteristicRevisionId};
 const bindingIds=[],selectionIds=[];
 for(const source of sources){
  need(Object.entries(parent).every(([k,v])=>v&&source[k]===v)&&source.criterion_contract_code==='quality.criterion-set.1'&&source.source_line_kind==='quality_standard'&&source.source_parent_line_kind==='quality_group'&&source.source_draft_revision_id&&source.source_parent_line_id,'原source父计划、指标修订、草稿或原标准行关系未齐');
  need(Number.isInteger(source.sample_size)&&source.sample_size>0&&typeof source.required==='boolean','原来源采样数与required须明确，false不能缺省');
  need(criterionKeys.every(k=>Object.hasOwn(source,k)),'十模式原标准typed字段必须完整，空值也须保留');
  const selection=selections.find(x=>x.source_id===source.id);need(selection&&Object.entries(parent).every(([k,v])=>selection[k]===v)&&selection.resolution_id===config.resolutionId&&selection.applicability_policy_revision_id&&typeof selection.mandatory==='boolean','原适用选择与同父解析、规则修订未齐');
  need(['include','record_only','exclude','waive'].includes(selection.decision),'未知来源选择不能默认参与');
  if(['exclude','waive'].includes(selection.decision))need(!selection.mandatory&&typeof selection.reason==='string'&&selection.reason.trim(),'强制来源不能排除/豁免；非强制排除仍须原理由');
  if(selection.decision==='waive')need(selection.exception_approval_id,'豁免须原独立例外批准引用，编译器不生成批准');
  if(selection.decision==='record_only')need(source.criterion_mode==='record_only','只有原仅记录标准可选仅记录');
  if(selection.decision==='include')need(source.criterion_mode!=='record_only','仅记录标准不能参与通过谓词');
  const bindings=source.methodBindings;need(Array.isArray(bindings)&&bindings.length>0&&bindings.filter(x=>x.is_default===true).length===1,'每源完整方法绑定与唯一默认未齐');
  need(new Set(bindings.map(x=>x.sort_no)).size===bindings.length&&bindings.every(x=>Number.isInteger(x.sort_no)&&x.sort_no>0),'方法排序重复或无效');
  for(const binding of bindings){need(Object.entries(parent).every(([k,v])=>binding[k]===v)&&binding.criterion_source_id===source.id&&binding.value_kind===source.value_kind&&binding.method_revision_id&&typeof binding.destructive==='boolean'&&typeof binding.is_default==='boolean','方法绑定错源、错指标或缺原方法');bindingIds.push(binding.id);}
  const policy=bindings[0].selection_policy_code;need(bindings.every(x=>x.selection_policy_code===policy)&&['default_only','listed_alternative'].includes(policy),'方法选择政策与完整绑定列表不符');
  selectionIds.push(selection.id);
 }
 need(new Set(bindingIds).size===bindingIds.length,'方法绑定身份跨原来源重复');
 sources.sort((a,b)=>a.source_line_id.localeCompare(b.source_line_id));for(const source of sources)source.methodBindings.sort((a,b)=>a.sort_no-b.sort_no||a.id.localeCompare(b.id));selections.sort((a,b)=>a.source_id.localeCompare(b.source_id));
 const included=sources.filter(s=>selections.find(x=>x.source_id===s.id).decision==='include').sort((a,b)=>a.id.localeCompare(b.id)),recorded=sources.filter(s=>selections.find(x=>x.source_id===s.id).decision==='record_only').sort((a,b)=>a.id.localeCompare(b.id));checkConjunction(included);
 const participating=[...included,...recorded].sort((a,b)=>a.id.localeCompare(b.id)),sampling=config.sampling;
 need(Array.isArray(sampling)&&sampling.length===participating.length&&new Set(sampling.map(x=>x.sourceId)).size===sampling.length,'每参与来源须恰一原采样政策，无额外或漏项');
 const requirements=participating.map(source=>{const info=sampling.find(x=>x.sourceId===source.id);need(info&&info.samplingPolicyRevisionId&&info.samplingGroupKey&&['independent','compatible_shared'].includes(info.sharingMode),'参与来源采样原政策或共享模式未齐');const bindings=source.methodBindings;return {sourceId:source.id,samplingPolicyRevisionId:info.samplingPolicyRevisionId,samplingGroupKey:info.samplingGroupKey,sampleSize:source.sample_size,required:source.required,sharingMode:info.sharingMode,samplingMethods:{selectionPolicyCode:bindings[0].selection_policy_code,methodBindingIds:bindings.map(x=>x.id),defaultMethodBindingId:bindings.find(x=>x.is_default).id}};});
 const resolution={id:config.resolutionId,...parent,resolver_policy_revision_id:data.resolverPolicyRevisionId,resolver_schema_revision_id:data.resolverSchemaRevisionId,input_digest:digest(data),algorithm_code:config.algorithmCode,decision_mode:'conjunction',compiled_predicate:{schemaVersion:'quality.compiled-predicate.1',planItemId:data.planItemId,characteristicRevisionId:data.characteristicRevisionId,operator:'and',predicates:included.map(s=>({sourceId:s.id,criterion:Object.fromEntries(criterionKeys.map(k=>[k,clone(s[k])]))})),recordOnlySourceIds:recorded.map(x=>x.id),outcomeWhenNoPredicate:'recorded'},sample_plan:{schemaVersion:'quality.sample-plan.2',planItemId:data.planItemId,requirements},source_count:sources.length,participating_count:participating.length,criterion_contract_code:'quality.criterion-set.1'};
 need(config.resolutionId&&data.resolverPolicyRevisionId&&data.resolverSchemaRevisionId,'原解析身份与政策/Schema身份未齐');
 const content={schemaVersion:'quality.resolution.content.2',resolution};need(validateContent(content),'编译内容不符合准确resolution2 Schema：'+ajv.errorsText(validateContent.errors));return {input:data,resolutionContent:content,resolvedDigest:digest(content),sourceIds:sources.map(x=>x.id),methodBindingIds:bindingIds.sort(),selectionIds:selectionIds.sort(),publicationCreated:false};
}
export function verifyQualityResolution(input,config,content){try{return same(compileQualityResolution(input,config).resolutionContent,content);}catch{return false;}}
