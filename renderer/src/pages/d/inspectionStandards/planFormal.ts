// @ts-nocheck — 视觉稿移植
/** Pure publish-stage projection. The caller owns authorization, frozen source proofs,
 * transaction-local allocation and commit; never invoke for validation or draft saves.
 * digest is the caller's named local codec, not an asserted production byte standard.
 */
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HEX=/^[0-9a-f]{64}$/;
const fail=(code,message)=>{throw Object.assign(new Error(message),{code});};
const need=(condition,code,message)=>{if(!condition)fail(code,message);};
const id=(v,label)=>{need(typeof v==='string'&&UUID.test(v),'FORMAL_ID',label+' requires a source UUID');return v;};
const bool=(v,label)=>{need(typeof v==='boolean','FORMAL_BOOLEAN',label+' must retain a real boolean');return v;};
const integer=(v,min,max,label)=>{need(Number.isInteger(v)&&v>=min&&v<=max,'FORMAL_INTEGER',label+' is outside its exact integer range');return v;};
const copy=v=>structuredClone(v);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const unique=(xs,label)=>need(new Set(xs).size===xs.length,'FORMAL_DUPLICATE',label+' contains duplicate identities');
const ordered=xs=>xs.slice().sort((a,b)=>a<b?-1:a>b?1:0);
function number(value){
 need(typeof value==='string'&&/^-?(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(value),'FORMAL_DECIMAL','Invalid exact decimal');
 const negative=value.startsWith('-'),[whole,fraction='']=(negative?value.slice(1):value).split('.');
 return (negative?-1n:1n)*(BigInt(whole)*1000000n+BigInt(fraction.padEnd(6,'0')));
}
function decimal(value){const n=number(value),positive=n<0n?-n:n;return (n<0n?'-':'')+(positive/1000000n)+'.'+String(positive%1000000n).padStart(6,'0');}
function criterion(s){
 const modes={numeric:['range','lower_only','upper_only','record_only'],text:['exact','approved_set','record_only'],boolean:['exact','record_only'],evidence:['evidence_policy']};
 need(modes[s.valueKind]?.includes(s.criterionMode),'FORMAL_CRITERION','Incompatible typed criterion');
 const v={characteristic_revision_id:id(s.characteristicRevisionId,'characteristic revision'),value_kind:s.valueKind,number_domain:null,criterion_mode:s.criterionMode,lower_limit:null,upper_limit:null,expected_text:null,expected_boolean:null,accepted_text_values:null,evidence_policy_revision_id:null,uom_id:null};
 const allowed=new Set();
 if(s.valueKind==='numeric'){
  need(['signed','nonnegative'].includes(s.numberDomain),'FORMAL_NUMBER_DOMAIN','Numeric domain is required');v.number_domain=s.numberDomain;v.uom_id=id(s.uom?.id,'numeric UOM');allowed.add('numberDomain');allowed.add('uom');
  if(['range','lower_only'].includes(s.criterionMode)){v.lower_limit=decimal(s.lowerLimit);allowed.add('lowerLimit');}
  if(['range','upper_only'].includes(s.criterionMode)){v.upper_limit=decimal(s.upperLimit);allowed.add('upperLimit');}
  for(const x of [v.lower_limit,v.upper_limit])if(x!==null&&s.numberDomain==='nonnegative')need(number(x)>=0n,'FORMAL_NUMBER_DOMAIN','Nonnegative criterion cannot contain a negative bound');
  if(v.lower_limit!==null&&v.upper_limit!==null)need(number(v.lower_limit)<=number(v.upper_limit),'FORMAL_RANGE','Lower bound exceeds upper bound');
 }else if(s.valueKind==='text'){
  if(s.criterionMode==='exact'){need(typeof s.expectedText==='string','FORMAL_TEXT','Exact text must be present');v.expected_text=s.expectedText;allowed.add('expectedText');}
  if(s.criterionMode==='approved_set'){need(Array.isArray(s.acceptedTextValues)&&s.acceptedTextValues.length>0&&s.acceptedTextValues.every(x=>typeof x==='string'),'FORMAL_TEXT_SET','Approved set must retain all text members');unique(s.acceptedTextValues,'approved text set');v.accepted_text_values=copy(s.acceptedTextValues);allowed.add('acceptedTextValues');}
 }else if(s.valueKind==='boolean'&&s.criterionMode==='exact'){v.expected_boolean=bool(s.expectedBoolean,'expectedBoolean');allowed.add('expectedBoolean');}
 else if(s.valueKind==='evidence'){v.evidence_policy_revision_id=id(s.evidencePolicyRevisionId,'evidence policy');allowed.add('evidencePolicyRevisionId');}
 for(const k of ['numberDomain','uom','lowerLimit','upperLimit','expectedText','expectedBoolean','acceptedTextValues','evidencePolicyRevisionId'])need(!own(s,k)||allowed.has(k),'FORMAL_MIXED_CRITERION','Extraneous typed field '+k);
 return v;
}
function compatible(sources){
 const first=sources[0];
 for(const s of sources)for(const k of ['characteristic_id','characteristic_revision_id','value_kind','number_domain','uom_id'])need(s[k]===first[k],'FORMAL_SOURCE_INCOMPATIBLE','Same-characteristic sources differ in '+k+'; no implicit equivalence conversion');
}
function rejectConflict(sources){
 const numeric=sources.filter(x=>x.value_kind==='numeric'&&x.criterion_mode!=='record_only');
 let lower=null,upper=null;
 for(const s of numeric){if(s.lower_limit!==null){const n=number(s.lower_limit);if(lower===null||n>lower)lower=n;}if(s.upper_limit!==null){const n=number(s.upper_limit);if(upper===null||n<upper)upper=n;}}
 need(lower===null||upper===null||lower<=upper,'FORMAL_RESOLUTION_CONFLICT','Applicable numeric conjunction has an empty range');
 let texts=null;
 for(const s of sources.filter(x=>x.value_kind==='text'&&x.criterion_mode!=='record_only')){const xs=s.criterion_mode==='exact'?[s.expected_text]:s.accepted_text_values;texts=texts===null?xs:texts.filter(x=>xs.includes(x));}
 need(texts===null||texts.length>0,'FORMAL_RESOLUTION_CONFLICT','Applicable text conjunction has an empty set');
 const booleans=sources.filter(x=>x.value_kind==='boolean'&&x.criterion_mode==='exact').map(x=>x.expected_boolean);
 need(new Set(booleans).size<=1,'FORMAL_RESOLUTION_CONFLICT','Applicable boolean conjunction contradicts itself');
}
const criterionKeys=['characteristic_revision_id','value_kind','number_domain','criterion_mode','lower_limit','upper_limit','expected_text','expected_boolean','accepted_text_values','evidence_policy_revision_id','uom_id'];
/**
 * env additionally requires planRevisionNos[groupKey], selections[groupKey/lineKey],
 * samplingRequirements[sameKey], resolver (single or keyed by group), methods metadata.
 * Each selection supplies explicit decision/priority/mandatory/reason/exceptionApprovalId.
 * compatible_shared additionally needs a same-source-key sharingProof with matching method IDs.
 */
export async function materializePlan(body,env){
 need(body?.schemaVersion==='engineering.quality.workflow-set.4','FORMAL_BODY_VERSION','Only the exact workflow-set.4 body may be materialized');
 need(typeof env?.allocate==='function'&&typeof env?.digest==='function','FORMAL_WRITER_CONTEXT','Publish transaction allocation and named digest codec are required');
 const tenant=id(env.tenantId,'tenant'),setId=id(env.setId,'set'),spec=id(env.specRevisionId,'published spec'),route=id(env.routeRevisionId,'published route'),draft=id(env.draftRevisionId,'source draft revision');
 id(env.contentSchemaRevisionId,'set content schema');id(env.applicabilityPolicyRevisionId,'applicability policy');
 need(body.specBinding?.kind==='published_spec'&&body.specBinding.specRevision.id===spec,'FORMAL_SPEC_PARENT','Independent materialization requires the exact published spec parent');
 need(body.routeBinding?.kind==='published_route'&&body.routeBinding.routeRevision.id===route,'FORMAL_ROUTE_PARENT','Independent materialization requires the exact published route parent');
 need(Array.isArray(body.groups)&&body.groups.length>0&&body.groups.length<=500,'FORMAL_GROUPS','Complete nonempty bounded groups are required');
 unique(body.groups.map(g=>g.clientGroupKey),'group keys');unique(body.groups.map(g=>g.routeStepKey),'route step groups');
 const existingIds=new Set();
 const collectIds=value=>{if(typeof value==='string'&&UUID.test(value))existingIds.add(value.toLowerCase());else if(value&&typeof value==='object')for(const child of Object.values(value))collectIds(child);};
 collectIds(body);collectIds(env);
 const allocated=new Set([setId.toLowerCase()]),lineIds=new Set(),lineKeys=new Set(),inputContents=[],resolutionContents=[],methodBirthMappings=[];
 const alloc=(kind,key)=>{const value=id(env.allocate(kind,key),kind);need(!allocated.has(value.toLowerCase())&&!existingIds.has(value.toLowerCase()),'FORMAL_ALLOCATION_COLLISION','Tentative allocation reused a new or source identity');allocated.add(value.toLowerCase());return value;};
 const digest=async value=>{const hash=await env.digest(copy(value));need(typeof hash==='string'&&HEX.test(hash),'FORMAL_DIGEST','Named digest codec must return exact SHA-256 hex');return hash;};
 const counts={groupCount:body.groups.length,inspectGroupCount:0,exemptGroupCount:0,sourceCount:0,itemCount:0,methodBindingCount:0};
 const content={schemaVersion:'quality.plan-set.content.3',qualitySet:{id:setId,tenant_id:tenant,spec_revision_id:spec,route_revision_id:route,coverage_policy_revision_id:id(body.coveragePolicyRevisionId,'coverage policy'),content_schema_revision_id:env.contentSchemaRevisionId},members:[]};
 for(const g of body.groups){
  const gkey=g.clientGroupKey,step=env.routeSteps?.[g.routeStepKey],groupLine=id(env.groupLineIds?.[gkey],'source group line');need(!lineIds.has(groupLine),'FORMAL_LINE_COLLISION','Source group line reused');lineIds.add(groupLine);
  need(step&&step.operationTypeId===g.operationType?.id,'FORMAL_ROUTE_STEP','Group must match the actual route step and operation type');id(step.id,'route step');
  const member={id:alloc('member',gkey),tenant_id:tenant,set_revision_id:setId,spec_revision_id:spec,route_revision_id:route,route_step_id:step.id,operation_type_id:id(step.operationTypeId,'operation type'),inspection_requirement:g.inspectionRequirement,plan_revision_id:null,sampling_policy_revision_id:null,exemption_policy_revision_id:null,exemption_reason:null};
  if(g.inspectionRequirement==='exempt'){
   need(!own(g,'standards')&&!own(g,'samplingPolicyRevision')&&!own(g,'criterionResolverPolicyRevision'),'FORMAL_EXEMPT','Exempt group cannot contain inspect standards, methods or resolver');
   member.exemption_policy_revision_id=id(g.exemptionPolicyRevisionId,'exemption policy');need(typeof g.exemptionReason==='string'&&g.exemptionReason.length>0,'FORMAL_EXEMPT','Exemption requires its real reason');member.exemption_reason=g.exemptionReason;content.members.push({member,plan:null,items:[]});counts.exemptGroupCount++;continue;
  }
  need(g.inspectionRequirement==='inspect'&&Array.isArray(g.standards)&&g.standards.length>0&&g.standards.length<=500,'FORMAL_INSPECT','Inspect group requires all standards');
  need(!own(g,'exemptionPolicyRevisionId')&&!own(g,'exemptionReason'),'FORMAL_INSPECT','Inspect group cannot carry exemption fields');
  unique(g.standards.map(s=>s.clientLineKey),'standard keys within group');const planId=alloc('plan',gkey);member.plan_revision_id=planId;member.sampling_policy_revision_id=id(g.samplingPolicyRevision?.id,'sampling policy');
  const resolver=env.resolver?.[gkey]||env.resolver;need(resolver?.algorithmCode==='all_applicable_v1'&&resolver.id===g.criterionResolverPolicyRevision?.id,'FORMAL_RESOLVER','Exact all_applicable resolver binding is required');id(resolver.schemaRevisionId,'resolver schema');
  const plan={id:planId,tenant_id:tenant,spec_revision_id:spec,operation_type_id:member.operation_type_id,revision_no:integer(env.planRevisionNos?.[gkey],1,2147483647,'allocated plan revision number')},groups=new Map(),items=[];
  for(const s of g.standards){const characteristic=id(s.characteristic?.id,'characteristic');if(!groups.has(characteristic))groups.set(characteristic,[]);groups.get(characteristic).push(s);}
  for(const characteristic of ordered([...groups.keys()])){
   const standards=groups.get(characteristic),itemId=alloc('item',gkey+'/'+characteristic),resolutionId=alloc('resolution',gkey+'/'+characteristic),sources=[],selections=[],requirements=[];
   for(const s of standards){
    const key=gkey+'/'+s.clientLineKey;need(!lineKeys.has(key),'FORMAL_AMBIGUOUS_KEY','Delimited group/line key is ambiguous');lineKeys.add(key);const sourceLine=id(env.standardLineIds?.[key],'source standard line');need(!lineIds.has(sourceLine),'FORMAL_LINE_COLLISION','Source standard line reused');lineIds.add(sourceLine);
    const c=criterion(s),sourceId=alloc('source',key);integer(s.sampleSize,1,2147483647,'sample size');bool(s.required,'required');need(['national','internal','customer','industry','enterprise','regulation'].includes(s.standardOrigin),'FORMAL_ORIGIN','Original standard origin is required');
    need(Array.isArray(s.evidenceRevisionIds)&&s.evidenceRevisionIds.length>0&&s.evidenceRevisionIds.length<=500,'FORMAL_EVIDENCE','Definition evidence revisions are required');s.evidenceRevisionIds.forEach(v=>id(v,'definition evidence'));unique(s.evidenceRevisionIds,'definition evidence');
    const sm=s.samplingMethods;need(['default_only','listed_alternative'].includes(sm?.selectionPolicyCode)&&Array.isArray(sm.methods)&&sm.methods.length>0&&sm.methods.length<=64,'FORMAL_METHODS','Complete allowed methods are required');unique(sm.methods.map(m=>m.methodRevisionId),'standard methods');unique(sm.methods.map(m=>m.sortNo),'method sort numbers');need(sm.methods.filter(m=>m.isDefault===true).length===1,'FORMAL_METHOD_DEFAULT','Exactly one default method is required');
    const methodBindings=sm.methods.map(m=>{const meta=env.methods?.[m.methodRevisionId];id(m.methodRevisionId,'fixed method');bool(m.isDefault,'method default');integer(m.sortNo,1,2147483647,'method order');need(meta&&meta.valueKind===s.valueKind&&['active','suspended'].includes(meta.admissionState),'FORMAL_METHOD_ADMISSION','Fixed method lacks matching value kind or admissible reference state');need(typeof meta.contentDigest==='string'&&HEX.test(meta.contentDigest),'FORMAL_METHOD_CONTENT','Fixed method content digest is required');return {id:alloc('methodBinding',key+'/'+m.methodRevisionId),tenant_id:tenant,criterion_source_id:sourceId,plan_item_id:itemId,plan_revision_id:planId,characteristic_id:characteristic,characteristic_revision_id:c.characteristic_revision_id,value_kind:s.valueKind,method_revision_id:m.methodRevisionId,sample_piece_uom_id:id(meta.samplePieceUomId,'sample piece UOM'),destructive:bool(meta.destructive,'method destructive'),is_default:m.isDefault,sort_no:m.sortNo,selection_policy_code:sm.selectionPolicyCode};}).sort((a,b)=>a.method_revision_id.localeCompare(b.method_revision_id)||a.id.localeCompare(b.id));
    const source={id:sourceId,tenant_id:tenant,plan_item_id:itemId,plan_revision_id:planId,characteristic_id:characteristic,...c,source_draft_revision_id:draft,source_line_id:sourceLine,source_parent_line_id:groupLine,source_line_kind:'quality_standard',source_parent_line_kind:'quality_group',sample_size:s.sampleSize,required:s.required,standard_origin:s.standardOrigin,criterion_contract_code:'quality.criterion-set.1',methodBindings};sources.push(source);
    const selection=env.selections?.[key];need(selection&&['include','record_only','exclude','waive'].includes(selection.decision),'FORMAL_SELECTION','Explicit applicability observation is required for every source');bool(selection.mandatory,'mandatory');need(selection.priority===null||(Number.isInteger(selection.priority)&&selection.priority>=-2147483648&&selection.priority<=2147483647),'FORMAL_SELECTION','Applicability priority must be an explicit integer or null');need(selection.reason===null||typeof selection.reason==='string','FORMAL_SELECTION','Selection reason must be explicit text or null');
    need(selection.exceptionApprovalId===null||UUID.test(selection.exceptionApprovalId||''),'FORMAL_SELECTION','Exception approval must be explicit UUID or null');
    if(['include','record_only'].includes(selection.decision)){need(selection.exceptionApprovalId===null,'FORMAL_SELECTION','Included sources do not consume exception approval');need((s.criterionMode==='record_only')===(selection.decision==='record_only'),'FORMAL_SELECTION','Record-only sources must remain record-only in applicability selection');}
    else {need(!selection.mandatory&&typeof selection.reason==='string'&&selection.reason.length>0,'FORMAL_SELECTION','Mandatory source cannot be excluded/waived; explicit reason required');if(selection.decision==='exclude')need(selection.exceptionApprovalId===null,'FORMAL_SELECTION','Excluded source cannot carry a waiver approval');else {const approval=env.exceptionApprovals?.[selection.exceptionApprovalId];need(approval&&approval.sourceLineId===sourceLine&&approval.allowed===true,'FORMAL_WAIVER','Waiver needs its exact approved source-line evidence');}}
    selections.push({id:alloc('selection',key),tenant_id:tenant,plan_item_id:itemId,plan_revision_id:planId,characteristic_id:characteristic,characteristic_revision_id:c.characteristic_revision_id,resolution_id:resolutionId,source_id:sourceId,applicability_policy_revision_id:env.applicabilityPolicyRevisionId,decision:selection.decision,priority:selection.priority,mandatory:selection.mandatory,reason:selection.reason,exception_approval_id:selection.exceptionApprovalId});
    methodBirthMappings.push({schemaVersion:'quality.method-bindings.birth-mapping.1',sourceDraftRevisionId:draft,sourceDraftLineId:sourceLine,criterionSourceId:sourceId,methodBindings:methodBindings.map(m=>({methodRevisionId:m.method_revision_id,methodBindingId:m.id}))});
    if(['include','record_only'].includes(selection.decision)){
     const sample=env.samplingRequirements?.[key];need(sample&&['independent','compatible_shared'].includes(sample.sharingMode)&&typeof sample.samplingGroupKey==='string'&&sample.samplingGroupKey.length>0&&sample.samplingGroupKey.length<=128,'FORMAL_SAMPLING','Each participating source needs its explicit sampling/sharing policy observation');
     if(sample.sharingMode==='compatible_shared'){const proof=env.sharingProofs?.[key];need(proof&&proof.sourceLineId===sourceLine&&proof.allowed===true&&JSON.stringify(ordered(proof.methodRevisionIds||[]))===JSON.stringify(ordered(sm.methods.map(m=>m.methodRevisionId))),'FORMAL_SAMPLING_PROOF','Compatible sharing requires exact method/source-line proof');}
     requirements.push({sourceId,samplingPolicyRevisionId:member.sampling_policy_revision_id,samplingGroupKey:sample.samplingGroupKey,sampleSize:s.sampleSize,required:s.required,sharingMode:sample.sharingMode,samplingMethods:{selectionPolicyCode:sm.selectionPolicyCode,methodBindingIds:ordered(methodBindings.map(m=>m.id)),defaultMethodBindingId:methodBindings.find(m=>m.is_default).id}});
    }
    counts.methodBindingCount+=methodBindings.length;
   }
   compatible(sources);sources.sort((a,b)=>a.source_line_id.localeCompare(b.source_line_id));selections.sort((a,b)=>a.source_id.localeCompare(b.source_id));requirements.sort((a,b)=>a.sourceId.localeCompare(b.sourceId));
   const participating=sources.filter(s=>selections.some(x=>x.source_id===s.id&&['include','record_only'].includes(x.decision)));need(participating.length>0,'FORMAL_NO_PARTICIPATING_SOURCE','This bounded materializer cannot publish an item with every source excluded/waived');rejectConflict(participating);
   const first=sources[0],origins=new Set(sources.map(s=>s.standard_origin));
   const item={id:itemId,tenant_id:tenant,plan_revision_id:planId,characteristic_id:characteristic,characteristic_revision_id:first.characteristic_revision_id,value_kind:first.value_kind,number_domain:first.number_domain,lower_limit:null,upper_limit:null,expected_text:null,sample_size:Math.max(...participating.map(s=>s.sample_size)),required:participating.some(s=>s.required),standard_origin:origins.size===1?[...origins][0]:'multiple',criterion_mode:'criterion_set',expected_boolean:null,accepted_text_values:null,evidence_policy_revision_id:null,criterion_contract_code:'quality.criterion-set.1',criterion_resolution_id:resolutionId};
   const input={schemaVersion:'quality.resolution-input.2',planItemId:itemId,planRevisionId:planId,characteristicRevisionId:first.characteristic_revision_id,resolverPolicyRevisionId:resolver.id,resolverSchemaRevisionId:resolver.schemaRevisionId,sources:copy(sources),selections:copy(selections)};
   const resolution={id:resolutionId,tenant_id:tenant,plan_item_id:itemId,plan_revision_id:planId,characteristic_id:characteristic,characteristic_revision_id:first.characteristic_revision_id,resolver_policy_revision_id:resolver.id,resolver_schema_revision_id:resolver.schemaRevisionId,input_digest:await digest(input),algorithm_code:'all_applicable_v1',decision_mode:'conjunction',compiled_predicate:{schemaVersion:'quality.compiled-predicate.1',planItemId:itemId,characteristicRevisionId:first.characteristic_revision_id,operator:'and',predicates:participating.filter(s=>s.criterion_mode!=='record_only').sort((a,b)=>a.id.localeCompare(b.id)).map(s=>({sourceId:s.id,criterion:Object.fromEntries(criterionKeys.map(k=>[k,copy(s[k])]))})),recordOnlySourceIds:ordered(participating.filter(s=>s.criterion_mode==='record_only').map(s=>s.id)),outcomeWhenNoPredicate:'recorded'},sample_plan:{schemaVersion:'quality.sample-plan.2',planItemId:itemId,requirements},source_count:sources.length,participating_count:participating.length,criterion_contract_code:'quality.criterion-set.1'};
   const resolutionContent={schemaVersion:'quality.resolution.content.2',resolution:copy(resolution)};
   inputContents.push(input);resolutionContents.push({content:resolutionContent,resolvedDigest:await digest(resolutionContent)});items.push({item,sources,resolution,selections});counts.sourceCount+=sources.length;counts.itemCount++;
  }
  content.members.push({member,plan,items});counts.inspectGroupCount++;
 }
 return {content,inputContents,resolutionContents,methodBirthMappings,counts};
}
