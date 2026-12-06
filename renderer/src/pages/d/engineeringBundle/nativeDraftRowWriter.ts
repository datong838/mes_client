// @ts-nocheck — 视觉稿移植
import {engineeringCanonical as canonical,engineeringDigest as digest} from './localEngineeringCodec';
import {encodeEngineeringRow,localEngineeringSchemaRow} from './localEngineeringRows';
import {localEngineeringSchemaErrors} from './localEngineeringSchema';
import catalog from './localEngineeringCohortSchemas.json' with {type:'json'};

const copy=x=>structuredClone(x),uid=()=>crypto.randomUUID(),same=(a,b)=>canonical(a)===canonical(b);
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};

// A pure stage, called inside the original draft writer after its last source
// fence and before any head/history/sequence mutation. It never reads an old
// saved JSON and fills historical audit fields. The caller commits this returned
// object together with the actual native original, including unknown delivery.
// External targets remain unresolved requirements: no fabricated subject IDs,
// target rows, content hashes or enterprise admission are produced here.
export function stageNativeDraftRows({role,input,head,priorHead,priorRows=null,completedAt}){
 try{
  if(!['spec','route','bom'].includes(role)||!input?.pureBusiness||!head?.body)return {ok:false,state:'native_rows_input_required'};
  const source=input.pureBusiness,actorId=source.actorId,tenantId=source.tenantId;
  const wantedCommand='engineering.'+role+'.'+(priorHead?'reviseDraft':'createDraft');
  if(input.identity.command!==wantedCommand||source.entryCode!==wantedCommand||digest(head.body)!==head.digest)return {ok:false,state:'native_rows_identity_or_digest_mismatch'};
  const errors=localEngineeringSchemaErrors(catalog.bodySchemas[role],head.body);
  if(errors.length)return {ok:false,state:'native_rows_body_schema',issues:errors};
  if(priorHead&&(!priorRows||priorRows.draft.id!==priorHead.id||priorRows.draft.version!==priorHead.version||priorRows.revision.id!==priorHead.revision||priorRows.revision.content_digest!==priorHead.digest))return {ok:false,state:'native_prior_rows_required'};
  if(priorHead&&(head.id!==priorHead.id||BigInt(head.version)!==BigInt(priorHead.version)+1n)||!priorHead&&head.version!=='1')return {ok:false,state:'native_rows_version_mismatch'};
  const at=completedAt,base={tenant_id:tenantId,created_at:at,created_by:actorId},manifest={profile:'engineering.native-draft.rows.local.1',role,tenantId,actorId,originalCommandFamily:'engineering.'+role,enterpriseIssued:false};
  let registry=priorRows?.registry;
  if(registry&&(registry.tenantId!==tenantId||registry.actorId!==actorId||registry.role!==role))return {ok:false,state:'native_registry_scope_changed'};
  if(!registry){
   const rows=[],commands={},bodySchemaId=uid(),lineSchemaId=uid();
   const schema=(id,code,document)=>rows.push(localEngineeringSchemaRow({id,tenantId,actorId,at,code,schema:document,manifest}));
   schema(bodySchemaId,'local.native-draft.'+role+'.body',catalog.bodySchemas[role]);schema(lineSchemaId,'local.native-draft.'+role+'.line',catalog.lineSchemas[role]);
   for(const mode of ['create','revise']){
    const requestSchema={type:'object',additionalProperties:false,properties:{body:catalog.bodySchemas[role],originalCommand:{const:'engineering.'+role+'.'+(mode==='create'?'createDraft':'reviseDraft')},originalKey:{type:'string',minLength:1,maxLength:128},originalInputDigest:{type:'string',pattern:'^[0-9a-f]{64}$'}},required:['body','originalCommand','originalKey','originalInputDigest']};
    const resultSchema={type:'object',additionalProperties:false,properties:{draftId:{type:'string',format:'uuid'},draftVersion:{type:'string',pattern:'^[1-9][0-9]{0,18}$'},draftRevisionId:{type:'string',format:'uuid'},contentDigest:{type:'string',pattern:'^[0-9a-f]{64}$'}},required:['draftId','draftVersion','draftRevisionId','contentDigest']};
    const ids={id:uid(),request:uid(),response:uid(),event:uid()};schema(ids.request,'local.native-draft.'+role+'.'+mode+'.request',requestSchema);schema(ids.response,'local.native-draft.'+role+'.'+mode+'.result',resultSchema);schema(ids.event,'local.native-draft.'+role+'.'+mode+'.event',{type:'object',additionalProperties:false,properties:{command:{const:'local.engineering.'+role+'.persistRows.'+mode},result:resultSchema},required:['command','result']});
    commands[mode]={id:ids.id,...base,command_code:'local.engineering.'+role+'.persistRows.'+mode,request_schema_id:ids.request,response_schema_id:ids.response,event_schema_id:ids.event,manifest_digest:digest(manifest),request_digest:digest(requestSchema),status:'active',lifecycle_version:'1',transport_schema_id:null,execution_schema_id:null};encodeEngineeringRow('contract_command_revision',commands[mode]);
   }
   registry=freeze({id:uid(),role,tenantId,actorId,createdAt:at,bodySchemaId,lineSchemaId,schemaRows:rows,commands,manifest});
  }
  const mode=priorHead?'revise':'create',command=registry.commands[mode],revisionNo=(priorRows?.revision.revision_no||0)+1;
  if(revisionNo>2147483647)return {ok:false,state:'native_revision_sequence_exhausted'};
  const draft={id:head.id,tenant_id:tenantId,created_at:priorRows?.draft.created_at||at,created_by:priorRows?.draft.created_by||actorId,draft_kind:'engineering_'+role+'_local',create_key:priorRows?.draft.create_key||input.nativeRequest.idempotencyKey,creator_id:priorRows?.draft.creator_id||actorId,current_revision_id:head.revision,version:head.version,state:'draft',converted_receipt_id:null};
  const revision={id:head.revision,...base,draft_id:head.id,revision_no:revisionNo,command_revision_id:command.id,schema_revision_id:registry.bodySchemaId,previous_revision_id:priorRows?.revision.id||null,payload:copy(head.body),content_digest:head.digest,legal_entity_id:null,business_date:source.business.businessDate};
  const entries=role==='spec'?head.body.parameters:role==='route'?head.body.steps:head.body.lines,keys=new Set(),lines=entries.map((entry,i)=>{
   const key=role==='spec'?entry.definitionId:entry.clientLineKey;if(typeof key!=='string'||!key||key.length>128||keys.has(key))throw Error('duplicate_or_invalid_native_line_key');keys.add(key);const payload=copy(entry);if(role!=='spec')delete payload.clientLineKey;
   const issues=localEngineeringSchemaErrors(catalog.lineSchemas[role],payload);if(issues.length)throw Error('native_line_schema:'+issues.join('|'));
   return {id:uid(),...base,draft_revision_id:head.revision,client_line_key:key,line_no:i+1,schema_revision_id:registry.lineSchemaId,line_payload:payload,line_digest:digest(payload),line_kind:'flat',parent_line_id:null,parent_line_kind:null};
  });
  const body=copy(head.body),arrayKey=role==='spec'?'parameters':role==='route'?'steps':'lines';body[arrayKey]=lines.map(line=>role==='spec'?copy(line.line_payload):{...copy(line.line_payload),clientLineKey:line.client_line_key});
  if(!same(body,head.body))return {ok:false,state:'native_line_body_bijection_failed'};
  const requirements=[],ref=(path,value,kind,mode='content')=>requirements.push({path,kind,requiredMode:mode,originalValue:copy(value),state:'target_not_admitted'}),b=head.body;
  const parameters=(ps,path)=>ps.forEach((p,i)=>{const q=path+'/'+i;ref(q+'/definitionId',p.definitionId,'parameter_definition','immutable_identity');ref(q+'/definitionRevisionId',p.definitionRevisionId,'parameter_definition_revision');if(p.uomId)ref(q+'/uomId',p.uomId,'uom','immutable_identity');});
  ref('/draftPolicyRevisionId',b.draftPolicyRevisionId,'draft_policy');
  if(role==='spec'){ref('/spec',b.spec,'product_spec','cas');ref('/engineeringSpecPolicyRevisionId',b.engineeringSpecPolicyRevisionId,'engineering_spec_policy');parameters(b.parameters,'/parameters');b.drawingRevisionIds.forEach((id,i)=>ref('/drawingRevisionIds/'+i,id,'drawing_revision'));}
  if(role==='route'){for(const k of ['specDraft','specRevision'])if(b[k])ref('/'+k,b[k],k==='specDraft'?'domain_draft':'product_spec_revision','cas');b.steps.forEach((step,i)=>{const p='/steps/'+i;ref(p+'/operationType',step.operationType,'operation_type','cas');ref(p+'/parameterProfileRevisionId',step.parameterProfileRevisionId,'parameter_profile_revision');parameters(step.parameters,p+'/parameters');});}
  if(role==='bom'){ref('/routeDraft',b.routeDraft,'domain_draft','cas');ref('/quantityBasis/basisUom',b.quantityBasis.basisUom,'uom','cas');ref('/quantityPolicyRevisionId',b.quantityPolicyRevisionId,'quantity_policy');b.lines.forEach((line,i)=>{const p='/lines/'+i;ref(p+'/materialItem',line.materialItem,'item','cas');ref(p+'/uom',line.uom,'uom','cas');for(const key of ['formulaRevision','formulaProgram'])if(line[key])ref(p+'/'+key,line[key],key==='formulaRevision'?'formula_revision':'formula_program','cas');ref(p+'/componentResolution',line.componentResolution,'bom_component_resolution');});}
  const request={body:head.body,originalCommand:input.identity.command,originalKey:input.nativeRequest.idempotencyKey,originalInputDigest:digest(input)},result={draftId:head.id,draftVersion:head.version,draftRevisionId:head.revision,contentDigest:head.digest};
  const requestSchema=registry.schemaRows.find(x=>x.id===command.request_schema_id),resultSchema=registry.schemaRows.find(x=>x.id===command.response_schema_id),issues=[...localEngineeringSchemaErrors(requestSchema.schema_document,request),...localEngineeringSchemaErrors(resultSchema.schema_document,result)];if(issues.length)return {ok:false,state:'native_local_row_wire_invalid',issues};
  const bodySchema=registry.schemaRows.find(x=>x.id===registry.bodySchemaId);
  const member={role,draftObservation:{id:head.id,expectedVersion:head.version},sourceCommandRevision:encodeEngineeringRow('contract_command_revision',command),sourceSchemaRevision:encodeEngineeringRow('contract_schema_revision',bodySchema),draft:encodeEngineeringRow('domain_draft',draft),revision:encodeEngineeringRow('domain_draft_revision',revision),allLines:lines.map(x=>encodeEngineeringRow('domain_draft_line',x)),allReferences:[],decodedBody:copy(body),sourceState:'incomplete'};
  return {ok:true,rows:freeze({profile:manifest.profile,registry,draft,revision,allLines:lines,allReferences:[],unresolvedReferences:requirements,member,request,result,receiptId:uid(),bornAt:at,sourceQualification:'actual_LOCAL_draft_and_line_rows_only_unresolved_native_targets',enterpriseIssued:false})};
 }catch(error){return {ok:false,state:'native_row_stage_failed',issues:[String(error.message)]};}
}

// Structural decoding never creates an owner, grants current access, or fills
// missing targets. The composition reader must obtain `original` from the actual
// live domain reader before using this observation.
export function decodeNativeDraftRows(original,role){
 try{
  const p=original?.physicalRows;if(!p)return {ok:false,state:'native_rows_not_recorded'};
  if(p.profile!=='engineering.native-draft.rows.local.1'||p.registry.role!==role||p.draft.id!==original.head.id||p.draft.version!==original.head.version||p.revision.id!==original.head.revision||p.revision.draft_id!==p.draft.id||p.draft.current_revision_id!==p.revision.id||p.revision.content_digest!==original.head.digest||!same(p.revision.payload,original.head.body)||p.draft.tenant_id!==original.input.pureBusiness.tenantId||p.draft.creator_id!==original.input.pureBusiness.actorId)return {ok:false,state:'native_rows_original_mismatch'};
  if(p.revision.created_at!==original.nativeResponse.receipt.completedAt||p.revision.created_by!==original.input.pureBusiness.actorId||p.revision.business_date!==original.input.pureBusiness.business.businessDate||p.revision.revision_no!==original.sequence||p.request.originalInputDigest!==digest(original.input)||p.request.originalKey!==original.nativeResponse.receipt.idempotencyKey||!same(p.request.body,p.revision.payload))return {ok:false,state:'native_rows_source_audit_mismatch'};
  for(const row of [p.member.sourceCommandRevision,p.member.sourceSchemaRevision,p.member.draft,p.member.revision,...p.member.allLines]){const decoded=JSON.parse(row.canonicalRowBytes),encoded=encodeEngineeringRow(row.table,decoded);if(!same(encoded,row))return {ok:false,state:'native_row_encoding_changed'};}
  if(!same(p.member.decodedBody,p.revision.payload)||p.member.sourceCommandRevision.rowDigest!==encodeEngineeringRow('contract_command_revision',p.registry.commands[p.revision.previous_revision_id?'revise':'create']).rowDigest)return {ok:false,state:'native_row_member_changed'};
  if(!same(JSON.parse(p.member.draft.canonicalRowBytes),p.draft)||!same(JSON.parse(p.member.revision.canonicalRowBytes),p.revision)||!same(p.member.allLines.map(e=>JSON.parse(e.canonicalRowBytes)),p.allLines))return {ok:false,state:'native_row_arrays_changed'};
  const key=role==='spec'?'parameters':role==='route'?'steps':'lines',body=copy(p.revision.payload),keys=new Set();
  body[key]=p.allLines.map((line,i)=>{if(line.draft_revision_id!==p.revision.id||line.tenant_id!==p.draft.tenant_id||line.line_no!==i+1||line.line_kind!=='flat'||line.parent_line_id!==null||line.parent_line_kind!==null||line.line_digest!==digest(line.line_payload)||keys.has(line.client_line_key))throw Error('native_line_binding');keys.add(line.client_line_key);if(role==='spec'&&line.client_line_key!==line.line_payload.definitionId)throw Error('spec_definition_key');return role==='spec'?copy(line.line_payload):{...copy(line.line_payload),clientLineKey:line.client_line_key};});
  if(!same(body,p.revision.payload)||digest(body)!==p.revision.content_digest||!Array.isArray(p.unresolvedReferences)||!p.unresolvedReferences.length||p.allReferences.length||p.member.allReferences.length||p.member.sourceState!=='incomplete')return {ok:false,state:'native_row_qualification_or_bijection_changed'};
  return {ok:true,state:'native_LOCAL_body_and_lines_decoded_references_unresolved',body,missingPhysicalSlots:['allReferences'],sourceQualified:false,currentAuthorityEstablished:false};
 }catch{return {ok:false,state:'native_row_decode_rejected'};}
}
