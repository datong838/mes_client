// @ts-nocheck — 视觉稿移植
import {captureEngineeringProviderFence} from './localEngineeringProviderFence';
import {readLocalEngineeringIssuedMaterials,readLocalEngineeringMaterialSourceAuthority} from './localEngineeringMaterials';
import {readLocalEngineeringMethodRegistry} from './localEngineeringMethodRegistry';
import {engineeringCanonical as canonical,engineeringDigest as digest} from './localEngineeringCodec';
import {localEngineeringSchemaRow,encodeEngineeringRow} from './localEngineeringRows';
import {encodeLocalEngineeringMethodRow} from './localEngineeringMethodRows';
import {localEngineeringSchemaErrors as errors} from './localEngineeringSchema';
import rowCatalog from './localEngineeringMethodRowCatalog.json' with {type:'json'};

// Named LOCAL product policies, not enterprise profile/simulation adoption or SQL execution.
const owners=new WeakMap(),readers=new WeakMap(),namespaces=new Map();
const copy=x=>structuredClone(x),uid=()=>crypto.randomUUID(),same=(a,b)=>canonical(a)===canonical(b);
const frozen=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(frozen);Object.freeze(x);}return x;};
const obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const uuid={type:'string',format:'uuid'},hash={type:'string',pattern:'^[0-9a-f]{64}$'},version={type:'string',pattern:'^[1-9][0-9]*$'},ref=obj({id:uuid,expectedVersion:version});
const nullable=s=>({anyOf:[s,{type:'null'}]}),dateTime={type:'string',format:'date-time'};
const validText=s=>[...s].every(c=>c.length!==1||c.charCodeAt(0)<0xd800||c.charCodeAt(0)>0xdfff);
const roles={draft:'author',validate:'author',review:'reviewer',release:'issuer'};
const kinds={validation:'quality',workflow:'approval'};
function rowSchema(table){return obj(Object.fromEntries(rowCatalog.tables[table].columns.map(c=>{let s=c.type==='uuid'?uuid:c.type==='bigint'?{type:'string',pattern:'^[0-9]+$'}:c.type==='integer'?{type:'integer'}:c.type==='timestamptz'?dateTime:c.type==='jsonb'?true:{type:'string'};return [c.name,c.nullable?nullable(s):s];})));}
const reviewSchema=obj({id:uuid,reviewerId:uuid,at:dateTime,reason:{type:'string',minLength:1,maxLength:2000},revisionId:uuid,contentDigest:hash,validationId:uuid,sourceDigest:hash});
const validationSchema=obj({id:uuid,at:dateTime,actorId:uuid,revisionId:uuid,contentDigest:hash,parameterSchemaId:uuid,parameterDigest:hash,passed:{const:true},issues:{type:'array',maxItems:0,items:{type:'string'}},sourceDigest:hash});
function observe(p){const material=readLocalEngineeringIssuedMaterials(p.materialReader),authority=readLocalEngineeringMaterialSourceAuthority(p.authority,p.materialReader),registry=readLocalEngineeringMethodRegistry(p.registryReader);return {material,authority,registry,readable:!!material&&!!registry,current:!!material?.current&&!!registry?.current&&!!authority?.sourceCurrent};}
function sourceData(o){if(!o.material||!o.registry)return null;const m=copy(o.material);delete m.roleEpoch;if(m.frame)delete m.frame.roleEpoch;return {material:m,registry:o.registry.consumption};}
function identity(a){return {tenantId:a.tenantId,issuerId:a.issuerId,roles:a.roles,origin:a.origin};}
function fullFrame(p,o){return {observation:o,sequence:p.sequence,viewEpoch:p.viewEpoch};}
function bound(p,o){return o.authority&&same(identity(o.authority),p.identity);}
function resultState(p,kind){const s=p.slots[kind];return s?{definition:s.definition,revision:s.revision,validation:s.validation,review:s.review}:null;}
function tableCheck(definition,revision){encodeLocalEngineeringMethodRow('business_rule_definition',definition);encodeLocalEngineeringMethodRow('business_rule_revision',revision);}
function schemaRow(p,id){return p.registry.schemas.find(s=>s.id===id).schema_document;}
function visibleState(p){return [...p.received].map(k=>p.records.get(k)).sort((a,b)=>a.sequence-b.sequence);}
function fail(state,issues){return {ok:false,state,...(issues?{issues}:{} )};}

export function createLocalEngineeringMethodPolicyOwner(authority,materialReader,registryReader){
 const p={authority,materialReader,registryReader,sequence:0,viewEpoch:0,slots:{},records:new Map(),received:new Set(),pending:null,inflight:false};
 const before=observe(p);if(!before.current||before.authority.role!=='issuer')return fail('actual_current_policy_issuer_required');
 const a=before.authority,rm=before.registry.registry.manifest;
 if(!same(identity(a),{tenantId:rm.tenantId,issuerId:rm.issuerId,roles:rm.roles,origin:rm.origin}))return fail('registry_source_identity_mismatch');
 if(new Set(Object.values(a.roles)).size!==3)return fail('independent_role_seats_required');
 p.identity=copy(identity(a));const ns=canonical([a.tenantId,a.issuerId,rm.profile]);if(namespaces.has(ns))return fail('policy_owner_already_exists');
 const at=new Date(Date.now()).toISOString(),actorId=a.roles.issuer,target=before.registry.registry.commands.publish;
 const manifest={profile:'engineering.method-policies.local.1',...p.identity,issuerActorId:actorId,targetCommandRevisionId:target.id,targetCommandCode:target.command_code,productEngine:'engineering.method-policy-engine.local.1',matchingDateBasis:'event_date',enterpriseProfileAdoption:false,enterpriseSimulationAdoption:false,sqlExecuted:false,scope:'Fixed LOCAL product contract; NULL adoption columns do not assert enterprise issuance or adoption.'};
 const schemas=[],commands={},products={};
 const add=(code,schema)=>{const row=localEngineeringSchemaRow({id:uid(),tenantId:a.tenantId,actorId,at,code:code+'@issuer:'+actorId,schema,manifest});schemas.push(row);return row;};
 for(const kind of Object.keys(kinds)){
  const parameters=kind==='validation'?{targetCommandRevisionId:target.id,reportWindowSeconds:900,requireSameTenant:true,requireCountSampleUom:true,requirePublishedSop:true,requireActualInstrumentsForNumeric:true,requireCompleteInstrumentSet:true}:{targetCommandRevisionId:target.id,approvalWindowSeconds:900,reviewerId:a.roles.reviewer,independentReview:true,unknownRecovery:'original_command_key',atomicConversion:true,permanentClaim:true};
  const parameterSchema=obj(Object.fromEntries(Object.entries(parameters).map(([k,v])=>[k,{const:v}])));
  const inputSchema=kind==='validation'?copy(before.registry.registry.methodInputSchema):obj({methodDraft:ref,validationReportId:uuid,contentDigest:hash,targetCommandRevisionId:{const:target.id}});
  const outputSchema=kind==='validation'?obj({passed:{type:'boolean'},issues:{type:'array',items:{type:'string'}}}):obj({approved:{type:'boolean'},reviewerId:{const:a.roles.reviewer},targetCommandRevisionId:{const:target.id}});
  const rows={input:add('method.policy.'+kind+'.input.local.1',inputSchema),output:add('method.policy.'+kind+'.output.local.1',outputSchema),parameter:add('method.policy.'+kind+'.parameter.local.1',parameterSchema)};
  products[kind]=frozen({parameters,inputSchema,outputSchema,parameterSchema,rows,contract:{profile:manifest.profile,ruleKind:kinds[kind],engineVersion:manifest.productEngine,inputSchema,outputSchema,parameterSchema,matchingDateBasis:manifest.matchingDateBasis,requiredReviewKinds:['independent_business_review'],schemaRevisionIds:Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,v.id])),targetCommandRevisionId:target.id,enterpriseProfileAdoption:false,enterpriseSimulationAdoption:false}});
 }
 const result=obj({kind:{enum:Object.keys(kinds)},definition:rowSchema('business_rule_definition'),revision:rowSchema('business_rule_revision'),validation:nullable(validationSchema),review:nullable(reviewSchema)});
 for(const [op,role]of Object.entries(roles)){
  const command='local.engineering.method.policy.'+op,fields={command:{const:command},tenantId:{const:a.tenantId},actorId:{const:a.roles[role]},kind:{enum:Object.keys(kinds)},key:{type:'string',minLength:1,maxLength:128},reason:{type:'string',minLength:1,maxLength:2000},businessDate:{type:'string',format:'date'}};
  if(op==='draft')fields.parameters={anyOf:Object.values(products).map(v=>v.parameterSchema)};else fields.revision=ref;
  const ids={};for(const [part,schema]of Object.entries({request:obj(fields),response:obj({receipt:obj({id:uuid,snapshotId:uuid}),result}),event:obj({id:uuid,command:{const:command},receiptId:uuid,result})}))ids[part]=add('method.policy.'+op+'.'+part+'.local.1',schema).id;
  const row={id:uid(),tenant_id:a.tenantId,created_at:at,created_by:actorId,command_code:command,request_schema_id:ids.request,response_schema_id:ids.response,event_schema_id:ids.event,manifest_digest:digest(manifest),request_digest:digest(schemas.find(s=>s.id===ids.request).schema_document),status:'active',lifecycle_version:'1',transport_schema_id:null,execution_schema_id:null};encodeEngineeringRow('contract_command_revision',row);commands[op]=row;
 }
 p.registry=frozen({manifest,schemas,commands,products});const out={ok:true,owner:Object.freeze({kind:'local_engineering_method_policy_owner'}),reader:Object.freeze({kind:'local_engineering_method_policy_reader'})};
 const after=observe(p);if(!after.current||!same(before,after)||namespaces.has(ns))return fail('source_or_actor_changed');
 namespaces.set(ns,p);owners.set(out.owner,p);readers.set(out.reader,p);return out;
}

function inputRequest(p,op,input,o){const i=copy(input);if(!i||typeof i!=='object'||Array.isArray(i))throw Error('input_object_required');const allowed=new Set(['kind','parameters','revision','key','reason','businessDate','delivery']);if(Object.keys(i).some(k=>!allowed.has(k)))throw Error('unexpected_input_field');const {delivery='known',...data}=i;if(!['known','unknown'].includes(delivery))throw Error('delivery_required');if(!Object.hasOwn(kinds,data.kind))throw Error('policy_kind_required');if(op==='draft'&&!Object.hasOwn(data,'parameters'))data.parameters=copy(p.registry.products[data.kind].parameters);return {request:{command:p.registry.commands[op].command_code,tenantId:p.identity.tenantId,actorId:o.authority.actorId,...data},delivery};}
function execute(handle,op,input){const p=owners.get(handle);if(!p)return fail('owner_ended');if(p.inflight)return fail('operation_inflight');p.inflight=true;
 try{
  // Capture caller data before any branded/source observations, and never freeze caller data.
  const safeInput=copy(input),before=observe(p);if(!before.current||!bound(p,before)||before.authority.role!==roles[op])return fail('actual_current_'+roles[op]+'_required');
  const frame=fullFrame(p,before),{request,delivery}=inputRequest(p,op,safeInput,before),command=p.registry.commands[op],issues=errors(schemaRow(p,command.request_schema_id),request);if(issues.length)return fail('request_schema_invalid',issues);
  if(!validText(request.key)||!validText(request.reason))return fail('invalid_unicode_scalar');
  const key=canonical([request.command,request.key]),requestDigest=digest(request),old=p.records.get(key);
  if(old){if(old.requestDigest!==requestDigest)return fail('original_key_payload_conflict');const out=copy({ok:true,reused:true,record:old});const after=observe(p);if(!after.current||!same(frame,fullFrame(p,after)))return fail('source_or_actor_changed');if(!p.received.has(key)){p.received.add(key);p.viewEpoch++;}if(p.pending?.key===key){p.pending=null;p.viewEpoch++;}return frozen(out);}
  if(p.pending)return fail('original_result_pending');const kind=request.kind,product=p.registry.products[kind],slot=p.slots[kind];
  if(op==='draft'&&slot&&slot.revision.status!=='released')return fail('unfinished_policy_revision');
  if(op!=='draft'&&(!slot||request.revision.id!==slot.revision.id||request.revision.expectedVersion!==slot.revision.row_version))return fail('policy_revision_cas_conflict');
  const expected={validate:'draft',review:'validated',release:'approved'};if(op!=='draft'&&slot.revision.status!==expected[op])return fail('policy_state_conflict');
  const now=new Date(Date.now()).toISOString(),sourceDigest=digest(sourceData(before));let next;
  if(op==='draft'){
   const parameterIssues=errors(product.parameterSchema,request.parameters);if(parameterIssues.length)return fail('product_parameter_schema_invalid',parameterIssues);
   const definition=slot?copy(slot.definition):{id:uid(),tenant_id:p.identity.tenantId,created_at:now,updated_at:now,row_version:'1',code:'method.'+kinds[kind]+'.'+p.identity.roles.issuer,name:'LOCAL sampling method '+kind+' policy',rule_kind:kinds[kind],engine_version:p.registry.manifest.productEngine,input_schema:copy(product.inputSchema),output_schema:copy(product.outputSchema),parameter_schema:copy(product.parameterSchema),matching_date_basis:'event_date',required_review_kinds:['independent_business_review'],status:'active',current_profile_adoption_id:null,current_simulation_adoption_id:null};
   const revision={id:uid(),tenant_id:p.identity.tenantId,created_at:now,updated_at:now,row_version:'1',definition_id:definition.id,revision_no:(slot?.revision.revision_no||0)+1,engine_version:definition.engine_version,contract_snapshot:copy(product.contract),baseline_revision_id:slot?.revision.id||null,parameter_payload:copy(request.parameters),change_reason:request.reason,status:'draft',validated_at:null,approved_by:null,approved_at:null,released_at:null,content_digest:null,profile_adoption_id:null,simulation_adoption_id:null};
   next={definition,revision,validation:null,review:null,sourceDigest};
  }else{
   next=copy(slot);if(slot.sourceDigest!==sourceDigest)return fail('policy_source_changed');next.revision.row_version=String(BigInt(next.revision.row_version)+1n);next.revision.updated_at=now;
   const contentDigest=digest({definitionId:next.definition.id,engineVersion:next.revision.engine_version,contractSnapshot:next.revision.contract_snapshot,parameters:next.revision.parameter_payload});
   if(op==='validate'){
    const e=errors(product.parameterSchema,next.revision.parameter_payload);if(e.length||!same(next.revision.contract_snapshot,product.contract))return fail('product_contract_or_parameters_invalid',e);
    next.revision.status='validated';next.revision.validated_at=now;next.revision.content_digest=contentDigest;
    next.validation={id:uid(),at:now,actorId:before.authority.actorId,revisionId:next.revision.id,contentDigest,parameterSchemaId:product.rows.parameter.id,parameterDigest:digest(next.revision.parameter_payload),passed:true,issues:[],sourceDigest};
   }else{
    if(!next.validation||next.validation.contentDigest!==contentDigest||next.validation.sourceDigest!==sourceDigest)return fail('actual_current_validation_required');
    if(Date.now()-Date.parse(next.validation.at)>=900000||Date.now()<Date.parse(next.validation.at))return fail('policy_validation_expired');
    if(op==='review'){
     if(before.authority.actorId===next.validation.actorId)return fail('independent_reviewer_required');
     next.review={id:uid(),reviewerId:before.authority.actorId,at:now,reason:request.reason,revisionId:next.revision.id,contentDigest,validationId:next.validation.id,sourceDigest};next.revision.status='approved';next.revision.approved_by=next.review.reviewerId;next.revision.approved_at=now;
    }else{
     if(!next.review||next.review.reviewerId!==p.identity.roles.reviewer||next.review.contentDigest!==contentDigest||next.review.validationId!==next.validation.id||next.review.sourceDigest!==sourceDigest)return fail('actual_independent_review_required');
     if(Date.now()-Date.parse(next.review.at)>=900000||Date.now()<Date.parse(next.review.at))return fail('policy_review_expired');next.revision.status='released';next.revision.released_at=now;
    }
   }
  }
  tableCheck(next.definition,next.revision);const result={kind,...resultState({slots:{[kind]:next}},kind)},receipt={id:uid(),snapshotId:uid()},response={receipt,result},event={id:uid(),command:request.command,receiptId:receipt.id,result};
  for(const [part,value]of Object.entries({request,response,event})){const e=errors(schemaRow(p,command[part+'_schema_id']),value);if(e.length)return fail('registered_'+part+'_invalid',e);}
  const record=frozen(copy({profile:p.registry.manifest.profile,sequence:p.sequence+1,command:request.command,key:request.key,requestDigest,request,response,event,snapshot:{id:receipt.snapshotId,profile:'engineering.method-policy-snapshot.local.1',commandRevisionId:command.id,requestDigest,request,sourceDigest,actorId:request.actorId},sourceDigest,commandRevisionId:command.id,schemas:{request:command.request_schema_id,response:command.response_schema_id,event:command.event_schema_id},rowImages:{definition:encodeLocalEngineeringMethodRow('business_rule_definition',next.definition),revision:encodeLocalEngineeringMethodRow('business_rule_revision',next.revision)}}));
  const out=delivery==='unknown'?{ok:true,state:'unknown',pending:{command:request.command,key:request.key,requestDigest}}:{ok:true,state:'received',record:copy(record)};
  const after=observe(p);if(!after.current||!same(frame,fullFrame(p,after)))return fail('source_or_actor_changed');
  // Final clock is sampled after the final dependency read; no source/caller observations follow.
  if(['review','release'].includes(op)&&(Date.now()-Date.parse(next.validation.at)>=900000||Date.now()<Date.parse(next.validation.at)))return fail('policy_validation_expired');
  if(op==='release'&&(Date.now()-Date.parse(next.review.at)>=900000||Date.now()<Date.parse(next.review.at)))return fail('policy_review_expired');
  p.slots[kind]=frozen(next);p.records.set(key,record);p.sequence++;if(delivery==='known')p.received.add(key);else p.pending={key,command:request.command,rawKey:request.key,requestDigest};p.viewEpoch++;return out;
 }catch(e){return fail('invalid_policy_input',[String(e.message)]);}finally{p.inflight=false;}
}
export const draftLocalEngineeringMethodPolicy=(owner,input)=>execute(owner,'draft',input);
export const validateLocalEngineeringMethodPolicy=(owner,input)=>execute(owner,'validate',input);
export const reviewLocalEngineeringMethodPolicy=(owner,input)=>execute(owner,'review',input);
export const releaseLocalEngineeringMethodPolicy=(owner,input)=>execute(owner,'release',input);

function readerOwner(handle){return readers.get(handle)||owners.get(handle);}
function readFrame(p,o){return {material:o.material,registry:o.registry,sequence:p.sequence,viewEpoch:p.viewEpoch};}
// No caller getters or proxy values are read. Reflection side effects are followed by the read fence.
function locatorData(value){if(!value||typeof value!=='object')return null;const proto=Object.getPrototypeOf(value);if(proto!==Object.prototype&&proto!==null)return null;const keys=Reflect.ownKeys(value);if(keys.some(k=>typeof k!=='string'||!['command','key','requestDigest'].includes(k)))return null;const data={};for(const k of keys){const d=Object.getOwnPropertyDescriptor(value,k);if(!d?.enumerable||!Object.hasOwn(d,'value')||typeof d.value!=='string')return null;data[k]=d.value;}return typeof data.command==='string'&&typeof data.key==='string'?data:null;}
export function readLocalEngineeringMethodPolicyOriginal(handle,locator,keyInput,requestDigest=null){if(typeof locator==='string')locator={command:locator,key:keyInput,...(requestDigest===null?{}:{requestDigest})};const p=readerOwner(handle);if(!p)return null;const before=observe(p),frame=readFrame(p,before);if(!before.readable)return null;let l;try{l=locatorData(locator);}catch{return null;}const reflected=observe(p);if(!reflected.readable||!same(frame,readFrame(p,reflected))||!l)return null;const key=canonical([l.command,l.key]),record=p.records.get(key);if(!record||record.command!==l.command||record.key!==l.key||Object.hasOwn(l,'requestDigest')&&l.requestDigest!==record.requestDigest)return null;const out=copy(record),after=observe(p);if(!after.readable||!same(frame,readFrame(p,after)))return null;if(!p.received.has(key)){p.received.add(key);p.viewEpoch++;}if(p.pending?.key===key&&p.pending.requestDigest===record.requestDigest){p.pending=null;p.viewEpoch++;}return frozen(out);}
export function readLocalEngineeringMethodPolicies(reader){const p=readers.get(reader);if(!p)return null;const before=observe(p),frame=readFrame(p,before);if(!before.readable)return null;const history=visibleState(p),released={};for(const r of history)if(r.response.result.revision.status==='released')released[r.response.result.kind]=r;
 const consumption={profile:'engineering.method-policies-consumption.local.1',sourceDigest:digest(sourceData(before)),sequence:p.sequence,viewEpoch:p.viewEpoch,registryDigest:digest(p.registry),releasedDigests:Object.fromEntries(Object.entries(released).map(([k,r])=>[k,r.response.result.revision.content_digest]))};consumption.digest=digest(consumption);
 const out=copy({profile:p.registry.manifest.profile,registry:p.registry,policies:Object.fromEntries(Object.keys(kinds).map(k=>[k,released[k]?{...released[k].response.result,record:released[k]}:null])),history,pending:p.pending?{command:p.pending.command,key:p.pending.rawKey,requestDigest:p.pending.requestDigest}:null,current:before.material.current&&before.registry.current&&!p.pending&&Object.keys(released).length===2&&Object.values(released).every(r=>r.sourceDigest===consumption.sourceDigest&&p.slots[r.response.result.kind]?.revision.id===r.response.result.revision.id&&p.slots[r.response.result.kind]?.revision.status==='released'),consumption,enterpriseIssued:false,sqlExecuted:false}),after=observe(p);if(!after.readable||!same(frame,readFrame(p,after)))return null;return frozen(out);}
export function renewLocalEngineeringMethodPolicyAuthority(owner,authority){const p=owners.get(owner);if(!p||p.inflight)return fail('owner_ended_or_inflight');const before=observe({...p,authority});if(!before.readable||!before.authority||before.authority.role!=='issuer'||!bound(p,before))return fail('actual_matching_issuer_authority_required');const after=observe({...p,authority});if(!same(before,after))return fail('source_or_actor_changed');if(p.authority!==authority){p.authority=authority;p.viewEpoch++;}return {ok:true};}

export function captureLocalEngineeringMethodPoliciesFence(reader){const p=readers.get(reader);return captureEngineeringProviderFence(p,[]);}
