// @ts-nocheck — 视觉稿移植
import {engineeringCanonical as canonical,engineeringDigest as digest} from './localEngineeringCodec';
import {localEngineeringSchemaErrors} from './localEngineeringSchema';
import {engineeringRowErrors} from './localEngineeringRows';
import definitions from './localEngineeringQualityBodySchema.json' with {type:'json'};
// Typed historical decoding only. Public JSON cannot create an opaque owner,
// establish current authority, or qualify the decoded rows for composition.
export function decodeLocalEngineeringQualityRows(text){
 if(typeof text!=='string')return {ok:false,state:'expected_json_text'};let r;try{r=JSON.parse(text);}catch{return {ok:false,state:'invalid_json'};}
 if(r?.rowCodec!==definitions.rowCodec)return {ok:false,state:'unsupported_historical_row_codec'};
 const issues=[];if(!r.revision?.payload||!Array.isArray(r.allLines)||!r.schemaRows?.group||!r.schemaRows?.standard)return {ok:false,state:'incomplete_record'};
 const lines=r.allLines,byId=new Map();for(const l of lines){const structural=engineeringRowErrors('domain_draft_line',l);if(structural.length){issues.push(...structural);continue;}if(l.line_no<=0)issues.push('line_number_must_be_positive');if(byId.has(l.id))issues.push('duplicate_line_id');byId.set(l.id,l);if(l.draft_revision_id!==r.revision.id)issues.push('line_revision_mismatch');if(l.tenant_id!==r.revision.tenant_id)issues.push('line_revision_tenant_mismatch');if(l.line_digest!==digest(l.line_payload))issues.push('line_digest_mismatch');if(!['quality_group','quality_standard'].includes(l.line_kind))issues.push('unknown_line_kind');else issues.push(...localEngineeringSchemaErrors(l.line_kind==='quality_group'?definitions.groupRawSchema:definitions.standardRawSchema,l.line_payload));if(l.schema_revision_id!==r.schemaRows[l.line_kind==='quality_group'?'group':'standard'].id)issues.push('line_schema_parent_mismatch');}
 if(issues.length)return {ok:false,state:'row_decode_rejected',issues:[...new Set(issues)]};
 if(new Set(lines.map(x=>x.line_no)).size!==lines.length)issues.push('ambiguous_line_order');
 const groups=lines.filter(x=>x.line_kind==='quality_group').sort((a,b)=>a.line_no-b.line_no),standards=lines.filter(x=>x.line_kind==='quality_standard');
 for(const g of groups)if(g.parent_line_id!==null||g.parent_line_kind!==null)issues.push('group_not_root');
 for(const l of standards){const parent=byId.get(l.parent_line_id);if(!parent||parent.line_kind!=='quality_group'||l.parent_line_kind!=='quality_group'||parent.draft_revision_id!==l.draft_revision_id||parent.tenant_id!==l.tenant_id)issues.push('standard_true_parent_missing');}
 if(new Set(groups.map(x=>x.client_line_key)).size!==groups.length)issues.push('duplicate_group_key');
 const childrenByParent=new Map();for(const line of standards){if(!childrenByParent.has(line.parent_line_id))childrenByParent.set(line.parent_line_id,[]);childrenByParent.get(line.parent_line_id).push(line);}
 const body={...r.revision.payload,groups:groups.map(g=>{const children=(childrenByParent.get(g.id)||[]).sort((a,b)=>a.line_no-b.line_no);if(new Set(children.map(x=>x.client_line_key)).size!==children.length)issues.push('duplicate_standard_key');if(g.line_payload.inspectionRequirement==='exempt'&&children.length)issues.push('exempt_has_standard_rows');return {...g.line_payload,clientGroupKey:g.client_line_key,...(g.line_payload.inspectionRequirement==='inspect'?{standards:children.map(l=>({...l.line_payload,clientLineKey:l.client_line_key}))}:{})};})};
 issues.push(...engineeringRowErrors('domain_draft',r.draft),...engineeringRowErrors('domain_draft_revision',r.revision),...localEngineeringSchemaErrors(definitions.resultSchema,r.response?.result),...localEngineeringSchemaErrors(definitions.schema,body));
 if(r.draft?.tenant_id!==r.revision.tenant_id)issues.push('draft_revision_tenant_mismatch');
 if(r.draft?.current_revision_id!==r.revision.id||r.revision.draft_id!==r.draft?.id||r.response?.result?.draftId!==r.draft?.id||r.response?.result?.draftRevisionId!==r.revision.id||r.response?.result?.draftVersion!==r.draft?.version)issues.push('draft_revision_result_binding');
 if(r.response?.result?.groupCount!==groups.length||r.response?.result?.inspectGroupCount!==body.groups.filter(g=>g.inspectionRequirement==='inspect').length||r.response?.result?.exemptGroupCount!==body.groups.filter(g=>g.inspectionRequirement==='exempt').length)issues.push('result_group_counts_mismatch');
 if(r.member&&canonical(r.member.decodedBody)!==canonical(body))issues.push('member_body_mismatch');
if(canonical(body)!==canonical(r.revision.payload)||canonical(body)!==canonical(r.request?.payload))issues.push('body_row_bijection_mismatch');if(digest(body)!==r.revision.content_digest||digest(body)!==r.response?.result?.contentDigest)issues.push('body_digest_mismatch');
 if(issues.length)return {ok:false,state:'row_decode_rejected',issues:[...new Set(issues)]};return {ok:true,state:'typed_historical_rows_decoded',body,counts:{groups:groups.length,standards:standards.length},sourceQualified:false,currentAuthorityEstablished:false};
}
