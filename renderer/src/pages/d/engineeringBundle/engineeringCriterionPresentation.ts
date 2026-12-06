// @ts-nocheck — 视觉稿移植
// Display fixed original criteria only; no judgment or sampling decision is made here.
export function qualityOriginLabel(origin){return ({national:'国家标准',internal:'内部标准',customer:'客户标准',industry:'行业标准',enterprise:'企业标准',regulation:'法规标准'})[origin]||'标准来源待核';}
export function qualityCriterionLabel(s){
 switch(s.criterion_mode){
 case 'range':return `范围：${s.lower_limit??'待核'}～${s.upper_limit??'待核'}`;
 case 'lower_only':return `不低于 ${s.lower_limit??'待核'}`;
 case 'upper_only':return `不高于 ${s.upper_limit??'待核'}`;
 case 'record_only':return '只记录原值，不判合格';
 case 'exact':if(s.value_kind==='boolean')return typeof s.expected_boolean==='boolean'?`预期：${s.expected_boolean?'是':'否'}`:'布尔预期待核';if(s.value_kind==='text')return s.expected_text===null||s.expected_text===undefined?'文本预期待核':`预期：${s.expected_text===''?'（空文本）':s.expected_text}`;return '判据待核';
 case 'approved_set':return Array.isArray(s.accepted_text_values)?`允许值：${s.accepted_text_values.map(x=>x===''?'（空文本）':x).join('、')}`:'允许值待核';
 case 'evidence_policy':return s.evidence_policy_revision_id?'按本版证据政策核验':'证据政策待核';
 default:return '判据待核';
 }
}
export function qualityParticipationLabel(item,source){
 const matches=(item.selections||[]).filter(x=>x.source_id===source.id);if(matches.length!==1)return '适用决定待核';
 const s=matches[0];if(s.decision==='include')return '参与判定';if(s.decision==='record_only')return '只记录';
 if(!['exclude','waive'].includes(s.decision)||s.mandatory!==false||typeof s.reason!=='string'||!s.reason.trim())return '适用决定待核';
 if(s.decision==='exclude'&&s.exception_approval_id===null)return `本次排除；原理由：${s.reason}`;
 if(s.decision==='waive'&&typeof s.exception_approval_id==='string'&&s.exception_approval_id.trim())return `本次豁免（原例外批准已引用）；原理由：${s.reason}`;
 return '适用决定待核';
}
export function qualityMandatoryLabel(item,source){const matches=(item.selections||[]).filter(x=>x.source_id===source.id);if(matches.length!==1||typeof matches[0].mandatory!=='boolean')return '适用强制标记待核';return matches[0].mandatory?'适用政策标记强制':'适用政策未标强制';}
export function qualityRequiredLabel(source){return source.required===true?'原标准标记必采':source.required===false?'原标准未标必采；不等于免检':'原标准必采标记待核';}
export function qualityResolutionLabel(item){return item.resolution?.decision_mode==='conjunction'?'参与判定的来源共同满足；只记录的来源不参与合格判定。':'来源间判定关系待核。';}
export function qualitySamplingLabel(item,source){
 const rows=(item.resolution?.sample_plan?.requirements||[]).filter(x=>x.sourceId===source.id);
 const decision=qualityParticipationLabel(item,source);
 if(decision.startsWith('本次排除；')||decision.startsWith('本次豁免（'))return rows.length===0?'未列入本版参与来源抽样计划':'抽样方式待核';
 if(rows.length!==1||rows[0].sampleSize!==source.sample_size||!rows[0].samplingGroupKey)return '抽样方式待核';
 if(rows[0].sharingMode==='independent')return '本来源独立采样';
 if(rows[0].sharingMode==='compatible_shared')return '本来源计划允许相容共享；执行前核采样、批次、非破坏性方法、单位与窗口';
 return '抽样方式待核';
}

// Published route-step exemption is not lot-level authorization.
export function qualityGroupState(group){
 const m=group?.member;if(!m||!Array.isArray(group.items))return 'unknown';
 if(m.inspection_requirement==='exempt')return group.plan===null&&group.items.length===0&&m.plan_revision_id===null&&m.sampling_policy_revision_id===null&&typeof m.exemption_policy_revision_id==='string'&&m.exemption_policy_revision_id.trim()&&typeof m.exemption_reason==='string'&&m.exemption_reason.trim()?'exempt':'unknown';
 if(m.inspection_requirement==='inspect')return group.plan&&group.items.length>0&&m.plan_revision_id===group.plan.id&&m.sampling_policy_revision_id&&m.exemption_policy_revision_id===null&&m.exemption_reason===null?'inspect':'unknown';
 return 'unknown';
}
// Join the fixed member to exactly one fixed route step; group order is not route order.
export function qualityRouteStepLabel(member,steps){
 if(!member?.route_step_id||!member.operation_type_id||!Array.isArray(steps))return '路线步骤待核';
 const matches=steps.filter(x=>x.id===member.route_step_id);if(matches.length!==1)return '路线步骤待核';
 const step=matches[0];if(step.operation_type_id!==member.operation_type_id||!Number.isInteger(step.step_no)||step.step_no<1||steps.filter(x=>x.step_no===step.step_no).length!==1)return '路线步骤待核';
 return `路线第${step.step_no}道`;
}
