// @ts-nocheck — 视觉稿移植
import applicabilitySchema from './localEngineeringQualityApplicabilitySchema.json' with {type:'json'};
import {localEngineeringSchemaErrors} from './localEngineeringSchema';
// LOCAL material semantics and deterministic projection only. Caller-held JSON
// never establishes an issuer, approval, current read authority or a published plan.
const key=(group,line)=>JSON.stringify([group,line]);
export function qualityApplicabilityMaterialIssues(body,characteristicByRevision){
 const issues=[],ruleKeys=new Set(),sourceKeys=new Set();
 for(const r of body.sourceRules){
  if(ruleKeys.has(r.ruleKey))issues.push('duplicate_applicability_rule_key');ruleKeys.add(r.ruleKey);
  const k=key(r.groupKey,r.sourceLineKey);if(sourceKeys.has(k))issues.push('duplicate_applicability_source_key');sourceKeys.add(k);
  if(!r.reason.trim())issues.push('applicability_reason_required');
  const c=characteristicByRevision(r.characteristicRevisionId);
  if(!c)issues.push('actual_owned_characteristic_required');
  else if(!c.body.permittedCriterionModes.includes(r.criterionMode))issues.push('applicability_characteristic_mode_mismatch');
  if((r.criterionMode==='record_only')!==(r.decision==='record_only'))issues.push('record_only_participation_must_match');
 }
 return [...new Set(issues)];
}
/** Match every actual frozen draft source by exact group/line/revision/origin/mode.
 * This does not authenticate the supplied policy; publication must read the actual
 * issued material and its current control from its opaque source owner. */
export function projectQualityApplicability(qualityBody,policy){
 if(policy?.kind!=='criterion_applicability_policy'||!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(policy.revisionId||'')||policy.body?.algorithmCode!=='all_applicable_v1'||!Array.isArray(policy.body.sourceRules))throw Error('explicit_applicability_material_required');
 if(localEngineeringSchemaErrors(applicabilitySchema,policy.body).length)throw Error('complete_applicability_policy_body_required');
 if(!Array.isArray(qualityBody?.groups)||!qualityBody.groups.length)throw Error('complete_quality_groups_required');
 const selections={},used=new Set(),ruleKeys=new Set();
 for(const r of policy.body.sourceRules){if(ruleKeys.has(r.ruleKey))throw Error('duplicate_applicability_rule_key');ruleKeys.add(r.ruleKey);if(typeof r.mandatory!=='boolean'||!(r.priority===null||Number.isInteger(r.priority)&&r.priority>=-2147483648&&r.priority<=2147483647)||typeof r.reason!=='string'||!r.reason.trim()||!['include','record_only'].includes(r.decision))throw Error('explicit_applicability_fields_required');}
 for(const g of qualityBody.groups){
  if(g.inspectionRequirement==='exempt'){if(Object.hasOwn(g,'standards'))throw Error('exempt_group_must_not_carry_standards');continue;}
  if(g.inspectionRequirement!=='inspect'||!Array.isArray(g.standards)||!g.standards.length)throw Error('complete_inspect_group_sources_required');
  for(const s of g.standards||[]){
   const rules=policy.body.sourceRules.filter(r=>r.groupKey===g.clientGroupKey&&r.sourceLineKey===s.clientLineKey);
   if(rules.length!==1)throw Error('exactly_one_policy_rule_per_source_required');
   const r=rules[0],k=key(g.clientGroupKey,s.clientLineKey);if(used.has(k))throw Error('duplicate_actual_standard_source');used.add(k);
   if(r.characteristicRevisionId!==s.characteristicRevisionId||r.standardOrigin!==s.standardOrigin||r.criterionMode!==s.criterionMode||(s.criterionMode==='record_only')!==(r.decision==='record_only'))throw Error('policy_rule_fixed_source_mismatch');
   selections[k]={applicabilityPolicyRevisionId:policy.revisionId,ruleKey:r.ruleKey,decision:r.decision,priority:r.priority,mandatory:r.mandatory,reason:r.reason,exceptionApprovalId:null};
  }
 }
 if(used.size!==policy.body.sourceRules.length)throw Error('policy_contains_unmatched_source_rules');
 return {selections,sourceCount:used.size,sourceQualified:false,publicationCreated:false,qualityReleased:false};
}
// Adapter for the existing publish-stage materializer. Refuse its legacy slash
// key ambiguity instead of replacing a different source's applicability rule.
export function qualityApplicabilityForMaterialization(qualityBody,policy){
 const projected=projectQualityApplicability(qualityBody,policy),selections={},keys=new Set();
 for(const g of qualityBody.groups)for(const s of g.standards||[]){const flat=g.clientGroupKey+'/'+s.clientLineKey;if(keys.has(flat))throw Error('ambiguous_materializer_source_key');keys.add(flat);const selected=projected.selections[key(g.clientGroupKey,s.clientLineKey)];selections[flat]={decision:selected.decision,priority:selected.priority,mandatory:selected.mandatory,reason:selected.reason,exceptionApprovalId:null};}
 return {applicabilityPolicyRevisionId:policy.revisionId,selections,sourceQualified:false,publicationCreated:false};
}
