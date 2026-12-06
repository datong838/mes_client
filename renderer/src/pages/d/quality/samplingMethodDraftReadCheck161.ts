// @ts-nocheck — 视觉稿移植（八十四节）
import {encodeSamplingMethodSourceRow161} from './samplingMethodSourceCodec161';
import {validateSamplingMethodJsonRoles161} from './samplingMethodJsonRoles161';
import {engineeringDigest as digest} from '../engineeringBundle/localEngineeringCodec.js';
const need=(value,message)=>{if(!value)throw Error(message);};
export function samplingMethodDraftReadFingerprint161(state){
 if(!state?.head||state.pending||!state.registry)return null;
 return digest({head:state.head,schemas:state.registry.schemas,bodyId:state.registry.body?.id,lineId:state.registry.line?.id});
}
/** Checks the saved draft just read by the actual task. Pure content evidence,
 * never an authority handle, a completeness assertion or a validation report. */
export function checkSavedSamplingMethodDraft161(state){
 const fingerprint=samplingMethodDraftReadFingerprint161(state);need(fingerprint,'须先取得当前已保存的方法草稿，待核保存结果不可代当前稿');
 const {draft,revision,instrumentSources:lines}=state.head,{registry}=state;
 const schemaWireRows=registry.schemas.map(row=>encodeSamplingMethodSourceRow161('contract_schema_revision',row));
 const draftWire=encodeSamplingMethodSourceRow161('domain_draft',draft);
 need(draftWire.state==='draft'&&draftWire.draft_kind==='quality_sampling_method_revision','当前不是方法编制草稿');
 need(draft.current_revision_id===revision.id&&revision.draft_id===draft.id&&draft.tenant_id===revision.tenant_id,'当前草稿与正文版本不一致');
 need(revision.schema_revision_id===registry.body.id,'方法正文没有沿本任务登记的原格式');
 const bodyCheck=validateSamplingMethodJsonRoles161({table:'domain_draft_revision',wireRows:[encodeSamplingMethodSourceRow161('domain_draft_revision',revision)],schemaWireRows});
 need(Array.isArray(lines)&&lines.length===revision.payload.instruments.length,'许可器具正文与保存行数量不一致');
 const keys=new Set(),instrumentIds=new Set(),orders=new Set();
 for(const line of lines){
  need(line.tenant_id===draft.tenant_id&&line.draft_revision_id===revision.id&&line.schema_revision_id===registry.line.id&&line.line_kind==='flat'&&line.parent_line_id===null&&line.parent_line_kind===null,'许可器具保存行不属于本稿或原格式');
  const item=revision.payload.instruments.find(item=>item.clientLineKey===line.client_line_key);
  need(item&&item.instrumentId===line.line_payload.instrumentId&&item.sortNo===line.line_payload.sortNo,'许可器具保存行与完整正文不一致');
  need(!keys.has(line.client_line_key)&&!instrumentIds.has(item.instrumentId)&&!orders.has(item.sortNo),'许可器具行键、器具或顺序重复');keys.add(line.client_line_key);instrumentIds.add(item.instrumentId);orders.add(item.sortNo);
 }
 const lineCheck=validateSamplingMethodJsonRoles161({table:'domain_draft_line',wireRows:lines.map(row=>encodeSamplingMethodSourceRow161('domain_draft_line',row)),schemaWireRows});
 return {profile:'quality.method-saved-draft-content-check.current161.local.1',fingerprint,draftId:draft.id,draftVersion:draft.version,revisionId:revision.id,methodName:revision.payload.methodName,instrumentCount:lines.length,checkedSchemas:[...bodyCheck.checks,...lineCheck.checks],contentValidated:true,sourceCompletenessAsserted:false,authorizationEstablished:false,checkerPassed:false,approvalCreated:false,publicationCreated:false};
}
