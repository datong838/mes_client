// @ts-nocheck — 视觉稿移植
// Pure publish projection, not a source issuer or physical-sampling authority.
// 248 permits an engineering candidate group without an inspection/lot. Actual
// grouping must still check collection, lot, method, units and window at use.
const need=(ok,code)=>{if(!ok)throw Error(code);};
export function engineeringSamplingPlan({policy,groupLineId,sourceLineId,standard,methodRows}){
 need(policy?.state==='issued'&&policy.control?.state==='active'&&policy.revisionId&&groupLineId&&sourceLineId,'active_issued_sampling_policy_required');
 const b=policy.body,n=standard?.sampleSize;
 need(Number.isInteger(b?.sampleSizeMinimum)&&Number.isInteger(b.sampleSizeMaximum)&&b.sampleSizeMinimum>0&&b.sampleSizeMaximum>=b.sampleSizeMinimum,'valid_sampling_policy_bounds_required');
 need(Number.isInteger(n)&&n>=b.sampleSizeMinimum&&n<=b.sampleSizeMaximum,'standard_sample_size_outside_issued_policy');
 need(['independent','shared_group'].includes(b.sharingMode),'explicit_sampling_policy_mode_required');
 if(b.sharingMode==='independent')return {requirement:{sharingMode:'independent',samplingGroupKey:sourceLineId},sharingProof:null};
 const ids=standard.samplingMethods?.methods?.map(m=>m.methodRevisionId);
 need(ids?.length&&new Set(ids).size===ids.length&&Array.isArray(methodRows)&&methodRows.length===ids.length,'complete_shared_method_sources_required');
 for(const id of ids){const matches=methodRows.filter(m=>m.id===id);need(matches.length===1&&matches[0].admissionState==='active'&&matches[0].sharingAllowed===true&&matches[0].destructive===false,'actual_active_non_destructive_sharing_method_required');}
 return {requirement:{sharingMode:'compatible_shared',samplingGroupKey:policy.revisionId+':'+groupLineId},sharingProof:{sourceLineId,allowed:true,methodRevisionIds:[...ids]}};
}
