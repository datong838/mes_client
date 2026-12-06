// @ts-nocheck — 视觉稿移植
import applicabilitySchema from './localEngineeringQualityApplicabilitySchema.json' with {type:'json'};
import {qualityApplicabilityMaterialIssues} from './localEngineeringQualityApplicability';
import {captureSpecEngineeringSourceFence} from '../productSpecification/specDraftSessionModel';
import {captureLocalRouteMaterialFence} from './routeSessionModel';
import {captureLocalBomMaterialFence} from './bomSessionModel';
import {readNestedRootSession,captureNestedRootSourceFence} from './nestedRootBomSessionModel';
import {engineeringCanonical,engineeringDigest} from './localEngineeringCodec';
export {engineeringCanonical,engineeringDigest} from './localEngineeringCodec';
import {localEngineeringSchemaRow} from './localEngineeringRows';
import {readSpecEngineeringSource} from '../productSpecification/specDraftSessionModel';
import {readRouteMaterial,localRouteSources,readRouteProfilePublicationSource} from './routeSessionModel';
import {readBomMaterial,bomSources} from './bomSessionModel';
import sourceCatalog from './localEngineeringSourceMaterialSchemas.json' with {type:'json'};
import {localEngineeringSourceMaterialIssues} from './localEngineeringSourceMaterialChecks';
import {localEngineeringNativeDependencyIssues} from './localEngineeringNativeDependencies';
import {localEngineeringSchemaErrors} from './localEngineeringSchema';
import catalog from './localEngineeringMaterialSchemas.json' with {type:'json'};

// Actual private LOCAL author/reviewer/issuer. Nothing here accepts a caller's
// "approved", issued ID, digest, role identity, original receipt, or owner clone.
const owners=new WeakMap(), revisions=new WeakMap(), readers=new WeakMap(),domainWriters=new WeakMap();
const issuedReadCache=new WeakMap();
const clone=x=>structuredClone(x), uid=()=>crypto.randomUUID();
const equal=(a,b)=>engineeringCanonical(a)===engineeringCanonical(b);
const sameSource=(a,b)=>equal(a.spec,b.spec)&&equal(a.route,b.route)&&equal(a.bom,b.bom);
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const failure=(state,issues=[])=>({ok:false,state,issues});
function source(p){
 const spec=readSpecEngineeringSource(p.specReader),route=readRouteMaterial(p.routeSession),fixedSpec=p.fixedSpecRevision?readSpecEngineeringSource(p.specReader,{revisionId:p.fixedSpecRevision}):spec,fixedRoute=p.fixedRouteRevision?readRouteMaterial(p.routeSession,{revisionId:p.fixedRouteRevision}).fixed:route?.current,parentBom=p.bomSession?readBomMaterial(p.bomSession):null,root=p.rootSession?readNestedRootSession(p.rootSession):null;
 // The root record is read from its own live owner; the base BOM supplies only
 // its original descriptors and parent cohort, never the root head or receipt.
 const rootRecord=root?.head&&root.records.find(x=>x.head.revision===root.head.revision)||null;
 const rootFixed=p.fixedBomRevision&&root?.records.find(x=>x.head.revision===p.fixedBomRevision)||null;
 const rootAvailable=root?.state==='readable'&&root.sourceCurrent&&!!rootRecord&&root.sourceCohort?.baseBomOwner===p.bomSession?.owner&&root.sourceCohort?.routeOwner===p.routeSession?.owner;
 const bom=p.rootSession?{state:root?.state==='denied'||root?.state==='owner_ended'?root.state:root?.state==='pending_original'?'pending_original':rootAvailable?'current_received':'source_changed',current:rootAvailable?rootRecord:null,cohort:parentBom?.cohort||null,routeAccess:rootAvailable?parentBom?.routeAccess:'source_changed',rootObservation:root}:parentBom, fixedBom=p.rootSession?(p.fixedBomRevision?rootFixed:rootRecord):(p.fixedBomRevision?readBomMaterial(p.bomSession,{revisionId:p.fixedBomRevision}).fixed:bom?.current);
 const readable=spec?.state!=='denied'&&spec?.state!=='owner_ended'&&route?.state!=='denied'&&route?.state!=='owner_ended'&&!!fixedSpec?.head&&!!fixedRoute&&(!p.bomSession||!!fixedBom);
 const frame={spec:spec?{state:spec.state,head:spec.head,observation:spec.observation,tenantId:spec.tenantId}:null,route:route?{state:route.state,current:route.current,authority:route.authority,sourceObservation:route.sourceObservation,pending:route.pending}:null,fixedSpec,fixedRoute,bom,fixedBom:fixedBom||null,authorityEpoch:p.authorityEpoch,roleEpoch:p.roleEpoch};
 if(!readable||!p.reader)return {readable:false,current:false,frame};
 const r=route.current?.head.body;
 const cohort=route.cohort&&route.cohort.specOwner===spec.owner&&route.cohort.specId===spec.specId&&route.cohort.itemId===spec.itemId&&route.cohort.customerId===spec.customerId&&route.sourceObservation?.state==='linked_spec_current';
 const bomCurrent=!p.bomSession||bom?.state==='current_received'&&bom.routeAccess==='current_received'&&bom.current.head.body.routeDraft.id===route.current?.head.id&&bom.current.head.body.routeDraft.expectedVersion===route.current?.head.version&&bom.current.input.pureBusiness.tenantId===spec.tenantId&&equal(bom.cohort,route.cohort);
 const bound=!p.origin||!!spec.head&&!!route.current&&equal(p.origin.specDraft,{id:spec.head.id,expectedVersion:spec.head.version})&&equal(p.origin.routeDraft,{id:route.current.head.id,expectedVersion:route.current.head.version})&&(!p.bomSession||!!bom?.current&&equal(p.origin.bomDraft,{id:bom.current.head.id,expectedVersion:bom.current.head.version}));
 const current=!!bound&&!!cohort&&!!bomCurrent&&spec.state==='current_received'&&route.state==='current_received'&&route.authority?.author===true&&route.authority?.reader===true&&r?.specDraft?.id===spec.head.id&&r.specDraft.expectedVersion===spec.head.version&&route.tenantId===spec.tenantId;
 return {readable:true,current,frame,spec,route,bom,routeOriginals:localRouteSources(p.routeSession),bomOriginals:p.bomSession?bomSources(p.bomSession):null};
}
function ready(p,role){const s=source(p);return {s,ok:s.current&&p.writer&&p.role===role};}
function getMaterial(p,id,kind=null){const h=p.byRevision.get(id),r=h&&revisions.get(h);return r&&r.owner===p.handle&&r.state==='issued'&&r.control?.state==='active'&&(!kind||r.kind===kind)?r:null;}
function semanticIssues(p,kind,b,s){
 const errors=localEngineeringSchemaErrors(p.catalog.schemas[kind],b);if(errors.length)return errors;
 const dependency=(id,k)=>{const d=getMaterial(p,id,k);if(!d)errors.push('unissued_or_foreign_'+k+':'+id);return d;};
 if(kind==='characteristic'){
  if(b.valueKind==='numeric'){if(!['signed','nonnegative'].includes(b.numberDomain)||!b.unitRevisionId)errors.push('numeric_domain_and_unit_required');if(b.unitRevisionId)dependency(b.unitRevisionId,'unit');if(b.permittedCriterionModes.some(x=>!['range','lower_only','upper_only','record_only'].includes(x)))errors.push('numeric_criterion_mode');}
  else {if(b.numberDomain!==null||b.unitRevisionId!==null)errors.push('non_numeric_unit_and_domain_must_be_null');const allowed=b.valueKind==='evidence'?['evidence_policy']:['exact','approved_set','record_only'];if(b.valueKind==='boolean'&&b.permittedCriterionModes.includes('approved_set')||b.permittedCriterionModes.some(x=>!allowed.includes(x)))errors.push('criterion_mode_for_value_kind');}
 }
 if(kind==='standard_evidence')dependency(b.characteristicRevisionId,'characteristic');
 if(kind==='criterion_applicability_policy')errors.push(...qualityApplicabilityMaterialIssues(b,id=>getMaterial(p,id,'characteristic')));
 if(kind==='sampling_method'){
  for(const id of b.characteristicRevisionIds){const c=dependency(id,'characteristic');if(c&&c.body.valueKind!==b.valueKind)errors.push('method_characteristic_value_kind');}
  if(b.destructive!==(b.consumptionRule==='record_physical_consumption'))errors.push('physical_consumption_rule');
 }
 if(kind==='coverage_policy'){
  const actual=s.route.current.head.body.steps.map(x=>x.clientLineKey),chosen=b.steps.map(x=>x.routeStepKey);
  if(new Set(chosen).size!==chosen.length||!equal([...actual].sort(),[...chosen].sort()))errors.push('complete_same_route_step_coverage');
 }
 if(kind==='exemption_policy')for(const key of b.routeStepKeys)if(!s.route.current.head.body.steps.some(x=>x.clientLineKey===key))errors.push('foreign_route_step');
 if(kind==='sampling_policy'&&b.sampleSizeMinimum>b.sampleSizeMaximum)errors.push('sampling_bounds');
 return [...new Set([...errors,...localEngineeringSourceMaterialIssues(kind,b,s),...localEngineeringNativeDependencyIssues(kind,b,[...p.byRevision.values()].map(h=>revisions.get(h)),s)])];
}
export function createLocalEngineeringMaterialAuthor(specReader,routeSession,bomSession=null){return createMaterialAuthor(specReader,routeSession,bomSession,null);}
// Explicit distinct path; a base BOM owner cannot masquerade as the root.
export function createLocalEngineeringMaterialAuthorForRoot(specReader,routeSession,bomSession,rootSession){if(!bomSession||!rootSession)return failure('actual_root_and_parent_required');return createMaterialAuthor(specReader,routeSession,bomSession,rootSession);}
function createMaterialAuthor(specReader,routeSession,bomSession,rootSession){
 const handle=Object.freeze({kind:'local_engineering_material_author'}),p={handle,specReader,routeSession,bomSession,rootSession,catalog:bomSession?{profile:'engineering.materials.local.2',sourceObservationProfile:sourceCatalog.profile,schemas:{...catalog.schemas,...sourceCatalog.schemas,criterion_applicability_policy:applicabilitySchema}}:catalog,role:'author',roleEpoch:0,authorityEpoch:0,reader:true,writer:true,roles:{author:uid(),reviewer:uid(),issuer:uid()},registry:null,issuer:null,drafts:new Map(),byRevision:new Map(),history:[],sequence:0};
 const s=source(p);if(!s.current)return failure('same_parent_source_unavailable');
 p.fixedBomRevision=s.bom?.current?.head.revision||null;p.fixedSpecRevision=s.spec.head.revision;p.fixedRouteRevision=s.route.current.head.revision;p.tenantId=s.spec.tenantId;p.origin=freeze(clone({specDraft:{id:s.spec.head.id,expectedVersion:s.spec.head.version},routeDraft:{id:s.route.current.head.id,expectedVersion:s.route.current.head.version},specObservedVersion:s.spec.specObservedVersion,...(s.bom?{bomDraft:{id:s.bom.current.head.id,expectedVersion:s.bom.current.head.version}}:{})}));
 // The schema definition and each local role seat are born in this owner, with
 // complete bytes and digest. They are not enterprise IAM/contract rows.
 const registeredAt=new Date().toISOString();
 p.registry=freeze({id:uid(),profile:p.catalog.profile,definitionDigest:engineeringDigest(p.catalog),definition:clone(p.catalog),schemaRows:Object.entries(p.catalog.schemas).map(([kind,schema])=>{const id=uid();return {id,kind,content:clone(schema),contentDigest:engineeringDigest(schema),physicalRow:localEngineeringSchemaRow({id,tenantId:p.tenantId,actorId:p.roles.issuer,at:registeredAt,code:p.catalog.profile+'.'+kind+'@issuer:'+p.roles.issuer,schema,manifest:{profile:p.catalog.profile,issuerActorId:p.roles.issuer,sourceOrigin:p.origin,definitionDigest:engineeringDigest(p.catalog)}})};})});
 p.issuer=freeze({id:uid(),registryId:p.registry.id,tenantId:p.tenantId,roles:clone(p.roles),scope:clone(p.origin),enterpriseIssuer:false});owners.set(handle,p);return {ok:true,owner:handle};
}
export function selectLocalEngineeringMaterialRole(handle,role){const p=owners.get(handle);if(!p||!['author','reviewer','issuer'].includes(role))return failure('invalid_role_or_owner');p.role=role;p.roleEpoch++;return {ok:true,role,roleEpoch:p.roleEpoch};}
export function setLocalEngineeringMaterialAccess(handle,kind,allowed){const p=owners.get(handle);if(!p||!['reader','writer'].includes(kind)||typeof allowed!=='boolean')return failure('invalid_access');p[kind]=allowed;p.authorityEpoch++;return {ok:true,authorityEpoch:p.authorityEpoch};}
export function draftLocalEngineeringMaterial(handle,kind,bodyText,reason){
 const p=owners.get(handle);if(!p)return failure('owner_ended');const r=ready(p,'author');if(!r.ok)return failure('author_or_source_unavailable');
 if(typeof kind!=='string'||!Object.hasOwn(p.catalog.schemas,kind)||typeof bodyText!=='string'||typeof reason!=='string'||!reason.trim()||[...reason].length>2000)return failure('invalid_material_input');
 let body;try{body=JSON.parse(bodyText);}catch{return failure('invalid_json');}
 const issues=semanticIssues(p,kind,body,r.s);if(issues.length)return failure('material_invalid',issues);
 if(!equal(source(p).frame,r.s.frame))return failure('source_changed');
 const h=Object.freeze({kind:'local_engineering_material_revision'}),contentDigest=engineeringDigest(body),revisionId=uid(),draftId=uid(),key='LOCAL-ENG-MATERIAL-'+uid(),schemaRow=p.registry.schemaRows.find(x=>x.kind===kind),record=freeze({key,command:'local.engineering.material.draft',request:{profile:p.catalog.profile,kind,reason,body:clone(body)},response:{receiptId:uid(),result:{draftId,revisionId,state:'draft',contentDigest}},sourceFrame:clone(r.s.frame)});
 const v={owner:handle,handle:h,kind,draftId,revisionId,body:freeze(body),contentDigest,schemaRevisionId:schemaRow.id,state:'draft',authorId:p.roles.author,review:null,issuance:null,record,sourceFrame:freeze(clone(r.s.frame))};
 revisions.set(h,v);p.drafts.set(draftId,h);p.byRevision.set(revisionId,h);p.history.push(record);p.sequence++;return {ok:true,revision:h,revisionId,draftId,state:'draft',contentDigest};
}
export function reviewLocalEngineeringMaterial(handle,revision,decision,reason){
 const p=owners.get(handle),v=revisions.get(revision);if(!p||!v||v.owner!==handle)return failure('owner_ended_or_foreign_revision');const r=ready(p,'reviewer');if(!r.ok)return failure('reviewer_or_source_unavailable');
 if(v.state!=='draft'||!['approve','reject'].includes(decision)||typeof reason!=='string'||!reason.trim()||[...reason].length>2000||v.authorId===p.roles.reviewer)return failure('invalid_review');
 const issues=semanticIssues(p,v.kind,v.body,r.s);if(issues.length)return failure('material_invalid',issues);if(!sameSource(r.s.frame,v.sourceFrame))return failure('draft_source_changed');
 const proof=freeze({id:uid(),command:'local.engineering.material.review',revisionId:v.revisionId,contentDigest:v.contentDigest,reviewerId:p.roles.reviewer,authorId:v.authorId,decision,reason,receiptId:uid(),sourceFrame:clone(r.s.frame)});
 v.review=proof;v.state=decision==='approve'?'reviewed':'rejected';p.history.push(proof);p.sequence++;return {ok:true,state:v.state,review:clone(proof)};
}
export function issueLocalEngineeringMaterial(handle,revision){
 const p=owners.get(handle),v=revisions.get(revision);if(!p||!v||v.owner!==handle)return failure('owner_ended_or_foreign_revision');const r=ready(p,'issuer');if(!r.ok)return failure('issuer_or_source_unavailable');
 if(v.state!=='reviewed'||v.review?.decision!=='approve'||v.review.contentDigest!==v.contentDigest||v.review.reviewerId===v.authorId)return failure('independent_review_required');
 const issues=semanticIssues(p,v.kind,v.body,r.s);if(issues.length)return failure('material_invalid',issues);if(!sameSource(r.s.frame,v.sourceFrame))return failure('draft_source_changed');
 const issuance=freeze({id:uid(),subjectId:uid(),subjectVersion:'1',command:'local.engineering.material.issue',issuerId:p.issuer.id,registryId:p.registry.id,schemaRevisionId:v.schemaRevisionId,revisionId:v.revisionId,draftId:v.draftId,kind:v.kind,contentDigest:v.contentDigest,body:clone(v.body),reviewId:v.review.id,issuedBy:p.roles.issuer,receiptId:uid(),origin:clone(p.origin),enterpriseIssued:false});
 v.issuance=issuance;v.control=freeze({id:issuance.subjectId,version:'1',state:'active',revisionId:v.revisionId});v.state='issued';p.history.push(issuance);p.sequence++;return {ok:true,state:'issued',revisionId:v.revisionId,issuance:clone(issuance)};
}
export function readLocalEngineeringMaterial(handle,revision){
 const p=owners.get(handle),v=revisions.get(revision);if(!p||!v||v.owner!==handle)return null;
 const sequence=p.sequence,before=source(p);if(!before.readable)return null;
 const result={profile:p.catalog.profile,kind:v.kind,state:v.state,revisionId:v.revisionId,draftId:v.draftId,body:v.body,contentDigest:v.contentDigest,record:v.record,review:v.review,issuance:v.issuance,control:v.control||null,origin:p.origin,current:before.current&&sameSource(before.frame,v.sourceFrame),registry:p.registry,issuer:p.issuer};
 if(v.state==='issued'&&v.kind==='native_parameter_profile'){const projection=readRouteProfilePublicationSource(p.routeSession,v.body.nativeRevisionId);if(projection)result.sourceProjection=projection;}
 const snapshot=clone(result),after=source(p);if(!after.readable||p.sequence!==sequence||!equal(before.frame,after.frame))return null;return freeze(snapshot);
}
// Read-only product presentation. Full records, schemas and source frames remain
// available through the original reader. This snapshot cannot qualify a write.
const presentationCache=new WeakMap(),frameContentCache=new WeakMap();
function materialFrameContent(frame){if(!frameContentCache.has(frame))frameContentCache.set(frame,engineeringCanonical({spec:frame.spec,route:frame.route,bom:frame.bom}));return frameContentCache.get(frame);}
export function readLocalEngineeringMaterialPresentation(reader){
 const handle=readers.get(reader),p=handle&&owners.get(handle);if(!p||!p.reader)return freeze({state:p?'denied':'owner_ended',current:false,rows:[]});
 const previous=presentationCache.get(reader);if(previous?.fence())return previous.snapshot;
 const fence=captureLocalEngineeringMaterialFence(reader);if(!fence)return freeze({state:'source_unavailable',current:false,rows:[]});
 const before=source(p);if(!before.readable||!fence())return freeze({state:'denied',current:false,rows:[]});
 const currentContent=engineeringCanonical({spec:before.frame.spec,route:before.frame.route,bom:before.frame.bom});
 const rows=[...p.drafts.values()].map(h=>{const v=revisions.get(h);return {kind:v.kind,draftId:v.draftId,revisionId:v.revisionId,state:v.state,body:v.body,contentDigest:v.contentDigest,current:before.current&&currentContent===materialFrameContent(v.sourceFrame)};});
 const snapshot=freeze(clone({state:before.current?'current':'historical',current:before.current,role:p.role,writerAllowed:p.writer,origin:p.origin,authorityEpoch:p.authorityEpoch,roleEpoch:p.roleEpoch,rows,enterpriseIssued:false}));
 if(!fence())return freeze({state:'source_changed',current:false,rows:[]});presentationCache.set(reader,{snapshot,fence});return snapshot;
}
export function inspectLocalEngineeringMaterials(handle){const p=owners.get(handle);if(!p)return {state:'owner_ended'};const s=source(p);if(!s.readable)return {state:'denied'};return freeze(clone({state:s.current?'current':'historical',role:p.role,authorityEpoch:p.authorityEpoch,roleEpoch:p.roleEpoch,origin:p.origin,registry:p.registry,issuer:p.issuer,materials:[...p.drafts.values()].map(h=>{const v=revisions.get(h);return {draftId:v.draftId,revisionId:v.revisionId,kind:v.kind,state:v.state,contentDigest:v.contentDigest};}),history:p.history,sequence:p.sequence,enterpriseIssued:false}));}

export function createLocalEngineeringMaterialReader(handle){if(!owners.has(handle))return null;const reader=Object.freeze({kind:'local_engineering_material_reader'});readers.set(reader,handle);return reader;}
// Reuse only this producer's deeply frozen read result while its actual live
// upstream/owner fence still holds. JSON, caller hashes and archived approvals
// cannot enter the cache; permission/source/admission/role ABA invalidates it.
export function readLocalEngineeringIssuedMaterials(reader){
 const old=issuedReadCache.get(reader);if(old&&old.fence())return old.snapshot;
 const handle=readers.get(reader),p=handle&&owners.get(handle);if(!p)return null;
 const fence=captureLocalEngineeringMaterialFence(reader),sequence=p.sequence,before=source(p);if(!before.readable)return null;
 const documents=[...p.byRevision.values()].map(h=>revisions.get(h)).filter(v=>v.state==='issued').map(v=>readLocalEngineeringMaterial(handle,v.handle));if(documents.some(x=>!x))return null;
 const snapshot=clone({profile:p.catalog.profile,origin:p.origin,documents,current:before.current,frame:before.frame,authorityEpoch:p.authorityEpoch,roleEpoch:p.roleEpoch,registry:p.registry,issuer:p.issuer}),after=source(p);
 if(!after.readable||p.sequence!==sequence||!equal(before.frame,after.frame))return null;
 freeze(snapshot);if(fence&&fence())issuedReadCache.set(reader,{fence,snapshot});return snapshot;
}

export function changeLocalEngineeringMaterialAdmission(handle,revision,expectedVersion,nextState,reason){const p=owners.get(handle),v=revisions.get(revision);if(!p||!v||v.owner!==handle)return failure('owner_ended_or_foreign_revision');const r=ready(p,'issuer');if(!r.ok)return failure('issuer_or_source_unavailable');if(v.state!=='issued'||!['active','suspended','retired','revoked'].includes(nextState)||typeof expectedVersion!=='string'||v.control.version!==expectedVersion||v.control.state==='revoked'||v.control.state==='retired'&&nextState!=='revoked'||typeof reason!=='string'||!reason.trim()||[...reason].length>2000)return failure('invalid_admission_transition');const before=clone(v.control),after=freeze({...before,version:String(BigInt(before.version)+1n),state:nextState}),event=freeze({id:uid(),command:'local.engineering.material.changeAdmission',revisionId:v.revisionId,before,after,reason,issuerId:p.issuer.id,actorId:p.roles.issuer,receiptId:uid()});v.control=after;p.history.push(event);p.sequence++;return {ok:true,event:clone(event)};}

// Delegation to actual LOCAL domain-root producers. A read handle or copied
// material R cannot mint this capability. It conveys no enterprise IAM rights.
export function createLocalEngineeringMaterialDomainWriter(handle,reader){const p=owners.get(handle);if(!p||readers.get(reader)!==handle||!ready(p,'issuer').ok)return null;const writer=Object.freeze({kind:'local_engineering_material_domain_writer'});domainWriters.set(writer,{handle,reader,authorityEpoch:p.authorityEpoch});return writer;}
export function readLocalEngineeringMaterialDomainWriter(writer,reader){const w=domainWriters.get(writer),p=w&&owners.get(w.handle);if(!p||w.reader!==reader||readers.get(reader)!==w.handle||w.authorityEpoch!==p.authorityEpoch)return null;const sequence=p.sequence,before=ready(p,'issuer');if(!before.ok)return null;const snapshot=clone({tenantId:p.tenantId,roles:p.roles,issuerId:p.issuer.id,origin:p.origin,authorityEpoch:p.authorityEpoch,roleEpoch:p.roleEpoch,materialSequence:p.sequence,sourceFrameDigest:engineeringDigest(before.s.frame),enterpriseIssued:false}),after=ready(p,'issuer');if(!after.ok||w.authorityEpoch!==p.authorityEpoch||p.sequence!==sequence||!equal(before.s.frame,after.s.frame))return null;return freeze(snapshot);}

// Separate source-adoption authority, born under the actual issuer seat. Reads
// expose the current private role; callers cannot supply an actor or approval.
const sourceAuthorities=new WeakMap();
export function createLocalEngineeringMaterialSourceAuthority(handle,reader){const p=owners.get(handle);if(!p||readers.get(reader)!==handle||p.role!=='issuer'||!p.writer||!source(p).readable)return null;const authority=Object.freeze({kind:'local_engineering_material_source_authority'});sourceAuthorities.set(authority,{handle,reader,authorityEpoch:p.authorityEpoch});return authority;}
export function readLocalEngineeringMaterialSourceAuthority(authority,reader){const w=sourceAuthorities.get(authority),p=w&&owners.get(w.handle);if(!p||w.reader!==reader||readers.get(reader)!==w.handle||w.authorityEpoch!==p.authorityEpoch||!['author','reviewer','issuer'].includes(p.role))return null;const sequence=p.sequence,before=source(p);if(!before.readable||!p.writer)return null;const snapshot=clone({sourceCurrent:before.current,tenantId:p.tenantId,roles:p.roles,role:p.role,actorId:p.roles[p.role],issuerId:p.issuer.id,origin:p.origin,authorityEpoch:p.authorityEpoch,roleEpoch:p.roleEpoch,materialSequence:p.sequence,sourceFrameDigest:engineeringDigest(before.frame),enterpriseIssued:false}),after=source(p);if(!after.readable||!p.writer||w.authorityEpoch!==p.authorityEpoch||p.sequence!==sequence||!equal(before.frame,after.frame))return null;return freeze(snapshot);}

// Pure provider-local commit fence. It does not replace fresh upstream reads.
// Captured from the actual reader WeakMap; no caller epoch or JSON owner accepted.
export function captureLocalEngineeringMaterialFence(reader){const handle=readers.get(reader),p=handle&&owners.get(handle);if(!p||!p.reader)return null;const upstream=[captureSpecEngineeringSourceFence(p.specReader),captureLocalRouteMaterialFence(p.routeSession,p.origin.routeDraft.id),p.rootSession?captureLocalBomMaterialFence(p.bomSession):p.bomSession?captureLocalBomMaterialFence(p.bomSession,p.origin.bomDraft.id):()=>true,...(p.rootSession?[captureNestedRootSourceFence(p.rootSession,p.origin.bomDraft.id)]:[])];if(upstream.some(f=>typeof f!=='function'))return null;const sequence=p.sequence,authorityEpoch=p.authorityEpoch,roleEpoch=p.roleEpoch,role=p.role,writer=p.writer;return ()=>upstream.every(f=>f())&&readers.get(reader)===handle&&owners.get(handle)===p&&p.reader&&p.writer===writer&&p.sequence===sequence&&p.authorityEpoch===authorityEpoch&&p.roleEpoch===roleEpoch&&p.role===role;}
