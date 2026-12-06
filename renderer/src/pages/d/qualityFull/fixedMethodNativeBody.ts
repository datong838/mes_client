// @ts-nocheck — 视觉稿移植（八十九节）
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import commandSchema from '../../../../../../docs/system/新MES系统设计/全波次设计附件/U21完整契约/operations437/contracts/business.quality.samplingMethod.createDraft--de0577f7.schema.json';
import {engineeringCanonical as canonical,engineeringDigest as digest} from '../engineeringBundle/localEngineeringCodec';
const ajv=new Ajv({strict:false,allErrors:true});addFormats(ajv);
const bodySchema=commandSchema.properties.business.properties.payload.properties.body,validate=ajv.compile(bodySchema);
const same=(a,b)=>canonical(a)===canonical(b),copy=x=>structuredClone(x),need=(ok,why)=>{if(!ok)throw Error(why);};
/** Content preparation from a received LOCAL birth, not a native command,
 * contract adoption, approval or publication. The private handoff owns access. */
export function prepareFixedMethodNativeBody(proof){
 need(proof?.profile==='engineering.method-root-proof.local.1'&&proof.current===true&&!proof.pending,'须当前可读的原方法；待核状态不能准备新用途');
 const row=proof.row,birth=proof.birth,formal=birth?.head?.formal,input=birth?.head?.revision?.payload;
 need(row&&formal&&input&&proof.methodId===row.id&&same(row,formal.method)&&same(proof.fixedContent,formal.fixedContent),'原方法、固定内容与实际出生原件不一致');
 need(row.content_digest===digest(proof.fixedContent)&&proof.fixedContent.method.id===row.id&&proof.fixedContent.method.tenant_id===row.tenant_id,'原方法固定内容摘要或主体不一致');
 need(Object.entries(proof.fixedContent.method).every(([key,value])=>same(row[key],value)),'方法语义行与固定内容字段不一致');
 need(birth.request.command===birth.registry.commands.publish.command_code&&birth.receiptRow.id===row.receipt_id&&birth.receiptRow.tenant_id===row.tenant_id&&birth.receiptRow.actor_id===row.created_by&&birth.response.receipt.id===row.receipt_id&&birth.response.result.methodRevisionId===row.id,'签发命令、实际回执与固定方法不是同次结果');
 need(formal.conversion.id===row.conversion_id&&formal.conversion.receipt_id===row.receipt_id&&formal.conversion.draft_revision_id===row.source_draft_revision_id&&formal.conversion.draft_id===row.source_draft_id&&birth.head.revision.id===row.source_draft_revision_id,'原转换、草稿修订及固定方法不是同源');
 const members=proof.instruments,mappings=formal.instrumentMappings,lines=birth.head.instrumentSources;
 need(Array.isArray(members)&&Array.isArray(mappings)&&Array.isArray(lines)&&same(members,formal.instruments)&&members.length===mappings.length&&lines.length===members.length&&input.instruments.length===members.length,'器具实际成员、草稿源行与完整映射数量不等');
 need(same(proof.fixedContent.instruments,members.map(x=>({id:x.id,tenant_id:x.tenant_id,method_revision_id:x.method_revision_id,instrument_id:x.instrument_id,sort_no:x.sort_no}))), '固定器具内容与实际成员全集不一致');
 need(new Set(members.map(x=>x.id)).size===members.length&&new Set(members.map(x=>x.instrument_id)).size===members.length&&new Set(members.map(x=>x.sort_no)).size===members.length,'固定器具成员身份、器具或排序重复');
 need(new Set(mappings.map(x=>x.clientLineKey)).size===members.length&&new Set(mappings.map(x=>x.draftLineId)).size===members.length&&new Set(mappings.map(x=>x.instrumentMemberId)).size===members.length,'器具映射原请求号、草稿行或固定成员重复');
 const instruments=mappings.map(m=>{
  const member=members.find(x=>x.id===m.instrumentMemberId),line=lines.find(x=>x.id===m.draftLineId),original=input.instruments.find(x=>x.clientLineKey===m.clientLineKey);
  need(member&&line&&original&&member.tenant_id===row.tenant_id&&member.method_revision_id===row.id&&member.instrument_id===m.instrumentId&&member.sort_no===m.sortNo&&line.tenant_id===row.tenant_id&&line.draft_revision_id===row.source_draft_revision_id&&line.line_digest===digest(line.line_payload)&&line.line_kind==='flat'&&line.parent_line_id===null&&line.parent_line_kind===null&&line.client_line_key===m.clientLineKey&&line.line_payload.instrumentId===m.instrumentId&&line.line_payload.sortNo===m.sortNo&&original.id===m.instrumentId&&original.sortNo===m.sortNo,'原器具、源行与正式成员映射不是全双射');
  return {clientLineKey:m.clientLineKey,instrumentId:m.instrumentId,sortNo:m.sortNo};
 });
 need(input.code===row.method_code&&input.name===row.method_name&&input.previousRevisionId===row.previous_revision_id&&input.destructive===row.destructive&&input.sharingAllowed===row.sharing_allowed&&input.samplePieceUom.id===row.sample_piece_uom_id&&same([...input.applicableValueKinds].sort(),[...row.applicable_value_kinds].sort())&&input.windowPolicyCode===row.window_policy_code&&input.requiresInstrument===row.requires_instrument&&input.sop.id===row.sop_document_revision_id,'原方法正文与固定内容字段不一致');
 need(proof.fixedContent.sopRef.documentRevisionId===row.sop_document_revision_id&&proof.fixedContent.sopRef.sha256===input.sop.sha256,'原SOP身份及字节摘要不一致');
 const body={schemaVersion:'quality.sampling-method-draft.1',methodCode:row.method_code,methodName:row.method_name,baseMethodRevisionId:row.previous_revision_id,destructive:row.destructive,sharingAllowed:row.sharing_allowed,samplePieceUomId:row.sample_piece_uom_id,applicableValueKinds:copy(input.applicableValueKinds),windowPolicyCode:row.window_policy_code,requiresInstrument:row.requires_instrument,sopDocumentRevisionId:row.sop_document_revision_id,instruments};
 need(validate(body),'准确采样方法正文Schema不通过：'+ajv.errorsText(validate.errors));
 return {status:'body_prepared_only',body,bodyContractCode:body.schemaVersion,sourceMethodRevisionId:row.id,sourceContentDigest:row.content_digest,sourceReceiptId:row.receipt_id,sourceMappings:copy(mappings),sourceObservations:{samplePieceUom:copy(input.samplePieceUom),sop:copy(input.sop),instruments:copy(input.instruments)},nativeContractAdopted:false,nativeOriginComplete:false,publicationCreated:false,remaining:['在准确命令契约下另建并校验真实草稿，不能改写旧LOCAL出生','绑定准确方法专用checker、原时窗算法参数、来源与独立批准，再实际签发','标准发布仍须八Schema、五checker及独立T和当前consumer；正文形状不授新用途许可']};
}
