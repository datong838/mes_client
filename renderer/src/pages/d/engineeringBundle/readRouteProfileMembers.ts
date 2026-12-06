// @ts-nocheck — 视觉稿移植
import {readProfilePublication} from '../parameterProfiles/profileModel';
import {canonical,digest} from '../parameterProfiles/profileHash';

// Resolves existing member identities; allocates nothing and grants no publish
// authority. The future atomic publisher must still hold its own current leases.
export function readRouteProfileMembers(reader,{tenantId,step}={}){
 const first=readProfilePublication(reader);
 if(first.state!=='fixed_received')return {state:first.state,mappings:[]};
 const fail=issue=>({state:'profile_mismatch',issue,mappings:[]});
 const {content,memberRows,origins,result}=first,p=content.profile;
 if(!step||p.tenant_id!==tenantId||p.id!==step.parameterProfileRevisionId||p.operation_type_id!==step.operationType?.id)return fail('路线工序、租户或固定配置修订与实际发布原件不符。');
 if(result.profileContentDigest!==digest(content)||result.memberCount!==content.members.length||memberRows.length!==content.members.length||origins.length!==memberRows.length)return fail('配置完整内容、摘要或成员数不符。');
 const ids=new Set(),definitions=new Set(),mappings=[];
 for(const row of memberRows){
  if(ids.has(row.id)||definitions.has(row.definition_id)||row.tenant_id!==tenantId||row.profile_revision_id!==p.id||row.operation_type_id!==p.operation_type_id||row.scope_kind!=='route_step')return fail('配置成员重复或父范围不符。');
  ids.add(row.id);definitions.add(row.definition_id);
  const {created_at,created_by,...projected}=row;
  if(!created_at||!created_by||!content.members.some(m=>canonical(m)===canonical(projected)))return fail('完整成员源行与发布内容不符。');
  const origin=origins.filter(o=>o.member_id===row.id);
  if(origin.length!==1||origin[0].tenant_id!==tenantId||origin[0].profile_revision_id!==p.id||origin[0].conversion_id!==result.conversionId||origin[0].draft_revision_id!==result.sourceDraftRevisionId||origin[0].source_line_kind!=='profile_member')return fail('成员出生来源缺失或不属于本次发布。');
  const values=(step.parameters||[]).filter(v=>v.definitionId===row.definition_id);
  if(values.length>1||row.required&&values.length!==1)return fail('路线缺必填成员或重复参数。');
  if(values.length){if(values[0].definitionRevisionId!==row.definition_revision_id)return fail('路线参数定义修订不等配置原版。');mappings.push({definitionId:row.definition_id,definitionRevisionId:row.definition_revision_id,profileMemberId:row.id,required:row.required});}
 }
 if(!Array.isArray(step.parameters)||step.parameters.some(v=>!definitions.has(v.definitionId)))return fail('路线包含配置集合外参数。');
 const last=readProfilePublication(reader);
 if(last.state!=='fixed_received'||last.contentDigest!==first.contentDigest||last.scope!==first.scope||canonical(last.result)!==canonical(first.result))return {state:'source_changed',mappings:[]};
 return {state:'fixed_received',profileRevisionId:p.id,contentDigest:first.contentDigest,mappings,localOnly:true,publicationAuthorized:false};
}
