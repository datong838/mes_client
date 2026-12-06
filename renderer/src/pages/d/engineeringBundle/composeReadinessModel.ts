// @ts-nocheck — 视觉稿移植
import {readLocalEngineeringMethodTaskMaterials} from './localEngineeringMethodTask.ts';
import {readQualityMethodMaterials} from './qualityMethodMaterials';
import {planLocalEngineeringReferences} from './localEngineeringReferencePlan';
import {readLocalEngineeringProductSpecSource} from './localEngineeringProductSpecSource';
import {decodeNativeDraftRows} from './nativeDraftRowWriter';
import {inspectLocalEngineeringQuality,localEngineeringQualityUsesMaterialReader} from './localEngineeringQuality';
import {decodeLocalEngineeringQualityRows} from './localEngineeringQualityRows';
import {readQualityStandardParticipationInput} from './qualityStandardParticipation';
import catalog from './composeReadinessCatalog.json' with {type:'json'};
import {createSpecEngineeringReader,readSpecEngineeringSource} from '../productSpecification/specDraftSessionModel';
import {readRouteMaterial} from './routeSessionModel';
import {readBomMaterial} from './bomSessionModel';
import {readNestedRootSession} from './nestedRootBomSessionModel';
import {shapeIssues} from '../configurationGovernance/schemaCheck';
const clone=x=>structuredClone(x),freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
const head=h=>h?{id:h.id,version:h.version,revision:h.revision,digest:h.digest}:null;
const empty=(role,state,reason)=>({role,state,reason,currentHead:null,latestReceived:null,receivedCount:null,record:null});
function spec(s){
 if(!s)return empty('spec','missing','本入口没有规格原拥有者。');
 const v=readSpecEngineeringSource(createSpecEngineeringReader(s));
 return {...empty('spec',v.state,'规格当前读取与固定历史分开。'),currentHead:head(v.head),record:v.record||null,cohort:v.state==='current_received'?{specId:v.specId,tenantId:v.tenantId,itemId:v.itemId,customerId:v.customerId,owner:v.owner,specObservedVersion:v.specObservedVersion}:null};
}
function currentMember(role,s){
 if(!s)return empty(role,'missing','本入口没有该稿实际拥有者。');
 const v=role==='route'?readRouteMaterial(s):readBomMaterial(s);
 if(['denied','owner_ended'].includes(v.state))return empty(role,v.state,'当前原拥有者不可读；旧记录不补当前材料。');
 const changed=role==='route'&&v.sourceObservation?.state==='linked_spec_changed_or_unavailable';
 return {...empty(role,changed?'source_changed':v.state,changed?'路线的规格来源已变化，当前采用须另核。':'最近收到的历史不自动成为当前头。'),currentHead:changed?null:head(v.current?.head),latestReceived:head(v.latestReceived?.head),receivedCount:v.records?.length??null,record:changed?null:v.current||null};
}
function rootMember(s){
 const v=readNestedRootSession(s);
 if(['denied','owner_ended'].includes(v.state))return empty('bom',v.state,'根用料或上游今天读权不足，归档不能替原拥有者。');
 const r=v.head&&v.records.find(r=>r.head.revision===v.head.revision)||null;
 const current=v.sourceCurrent?r:null;
 return {...empty('bom',v.state==='pending_original'?'pending_original':!v.sourceCurrent?'source_changed':r?'current_received':'unsaved',v.sourceCurrent?'本角色明确选本事项独立根BOM。':'关联材料准备已变化；历史回执保留，新采用须另核。'),currentHead:head(current?.head),latestReceived:head(v.latestReceived),receivedCount:v.records.length,record:current,sourceCurrent:v.sourceCurrent};
}
function qualityMember(owner){
 if(!owner)return empty('quality','missing','尚未关联本工程检验标准原稿。');
 const v=inspectLocalEngineeringQuality(owner);
 if(!v.head||v.state!=='current_received'||!v.current)return empty('quality',v.state==='historical'?'source_changed':v.state,'当前检验标准或其来源需重新核对；历史原稿不能替代当前版本。');
 const r=v.head,decoded=decodeLocalEngineeringQualityRows(JSON.stringify(r));
 return {...empty('quality',v.state,'本工程检验标准原稿已读取；逐项来源资格另核。'),currentHead:{id:r.draft.id,version:r.draft.version,revision:r.revision.id,digest:r.revision.content_digest},receivedCount:v.received.length,record:r,decoded};
}
const physicalRequirements=['sourceCommandRevision','sourceSchemaRevision','draft','revision','allLines','allReferences'];
export function observeComposeReadiness({specSession,routeSession,bomSession,rootSession,qualityOwner,qualityParticipationOwner,productSpecSource,methodTask,qualityMaterialReader}={}){
 // Read actual owners on every call. No caller-supplied observation, raw record,
 // complete flag, four hashes or archived response is accepted as a source.
 const roles={spec:spec(specSession),route:currentMember('route',routeSession),bom:rootSession?rootMember(rootSession):currentMember('bom',bomSession),quality:qualityMember(qualityOwner)};
 const privateRecords=Object.fromEntries(Object.entries(roles).map(([k,v])=>[k,v.record]));
 const currentBodies=Object.fromEntries(Object.entries(privateRecords).map(([k,r])=>[k,k==='quality'?r?.revision.payload||null:r?.head.body||null]));
 const publicRoles=Object.values(roles).map(v=>{
  const r=v.record,grammar=catalog.memberRoles[v.role].bodySchema;
  const candidates=r?(v.role==='quality'?[['revision.payload',r.revision.payload]]:[['head.body',r.head.body],['input.nativeRequest.payload',r.input?.nativeRequest?.payload]]):[];
  const bodyCandidates=candidates.map(([path,value])=>({path,finiteShapeIssues:shapeIssues(grammar,value),note:'有限结构对照；未由真实source command/schema原行及codec确定decodedBody。'}));
  const {record,decoded,...metadata}=v;const nativeDecoded=v.role!=='quality'&&r?decodeNativeDraftRows(r,v.role):null,nativePhysical=nativeDecoded?.ok===true;const physical=v.role==='quality'&&r&&decoded?.ok&&physicalRequirements.every(key=>Object.hasOwn(r.member||{},key));
  return {...metadata,command:r?.command||r?.input?.identity?.command||null,tenantId:r?.draft?.tenant_id||r?.input?.pureBusiness?.tenantId||null,bodyCandidates,exactSourcePointer:catalog.memberRoles[v.role].sourcePointer,memberRequired:[...catalog.memberRoles[v.role].required],physicalSourceState:physical?'typed_LOCAL_rows_received':nativePhysical?'typed_LOCAL_rows_references_unresolved':'not_provided',missingPhysicalSlots:physical?[]:nativePhysical?nativeDecoded.missingPhysicalSlots:[...physicalRequirements],decodedBodyState:physical?'actual_owned_LOCAL_rows_decoded':nativePhysical?'actual_LOCAL_body_lines_decoded_references_unresolved':r?'candidate_only_not_physically_decoded':'not_available',remainingSourceQualifications:physical?clone(r.remainingSourceQualifications):nativePhysical?['reference targets are unresolved; no invented business_subject or content bytes','LOCAL persistRows contract does not establish shared native command registry admission']:null};
 });
 // New LOCAL master and original-native source admission remain separate.
 const product=productSpecSource?readLocalEngineeringProductSpecSource(productSpecSource):null,native=roles.spec.cohort;
 const sameMaster=!!product&&!!native&&product.row.tenant_id===native.tenantId&&product.row.item_id===native.itemId&&product.row.customer_id===native.customerId&&product.origin.nativeOwner===native.owner&&product.origin.nativeSpecId===native.specId&&product.origin.nativeSpecObservedVersion===native.specObservedVersion;
 const productObservation=sameMaster?{state:product.current?'current_received':product.row.status==='inactive'?'inactive':'source_changed',id:product.row.id,version:product.row.row_version,code:product.row.code,originKind:'new_LOCAL_master_not_native_original',nativeSpecId:native.specId,nativeObservedVersion:native.specObservedVersion,adoptionRequired:true}:{state:product?'different_parent':'not_received',adoptionRequired:true};
 // Source identification is separate from source admission. Preserve each
 // original producer's record; never synthesize missing reviews or registry rows.
 const nativeMaterials=methodTask?readLocalEngineeringMethodTaskMaterials(methodTask):null;
 const qualityMaterials=qualityMaterialReader?readQualityMethodMaterials(qualityMaterialReader):null;
 const sameOrigin=source=>!!source&&source.current&&!!roles.spec.currentHead&&!!roles.route.currentHead&&source.origin.specDraft?.id===roles.spec.currentHead.id&&source.origin.specDraft?.expectedVersion===roles.spec.currentHead.version&&source.origin.routeDraft?.id===roles.route.currentHead.id&&source.origin.routeDraft?.expectedVersion===roles.route.currentHead.version;
 const nativeCurrent=sameOrigin(nativeMaterials)&&!!roles.bom.currentHead&&nativeMaterials.origin.bomDraft?.id===roles.bom.currentHead.id&&nativeMaterials.origin.bomDraft?.expectedVersion===roles.bom.currentHead.version;
 const qualityCurrent=sameOrigin(qualityMaterials)&&!!privateRecords.quality&&localEngineeringQualityUsesMaterialReader(qualityOwner,qualityMaterialReader);
 const nativeDocuments=nativeCurrent?nativeMaterials.documents.filter(d=>d.kind.startsWith('native_')):[];
 const qualityDocuments=qualityCurrent?qualityMaterials.documents:[];
 const referenceAudit={scope:'actual_source_reference_identification_only',nativeSource:nativeCurrent?'current_received':nativeMaterials?'different_parent_or_changed':'not_received',qualitySource:qualityCurrent?'current_received':qualityMaterials?'different_parent_or_changed':'not_received',roles:[]};
 for(const role of ['spec','route','bom','quality']){
  const body=currentBodies[role];if(!body){referenceAudit.roles.push({role,state:'original_not_received',references:[],issues:[]});continue;}
  const plan=planLocalEngineeringReferences(role,body,role==='quality'?[...nativeDocuments,...qualityDocuments]:nativeDocuments);
  referenceAudit.roles.push({role,state:plan.issues.length?'sources_to_resolve':'references_identified_not_admitted',references:plan.references.map(ref=>({path:ref.path,kind:ref.targetKind,source:ref.targetRole?'new_parent_adoption_required':'actual_issued_document_identified',materialRevisionId:ref.materialRevisionId})),issues:plan.issues});
 }
 const relations=[],compare=(code,left,right,detail)=>relations.push({code,state:left===null||right===null?'incomplete':left===right?'matched':'mismatch',detail});
 const specBody=currentBodies.spec,routeBody=currentBodies.route,bomBody=currentBodies.bom;
 compare('spec_route_id',routeBody?.specDraft?.id??null,roles.spec.currentHead?.id??null,'路线specDraft必须指向这份实际当前规格草稿；旧历史不冒当前。');
 compare('spec_route_version',routeBody?.specDraft?.expectedVersion??null,roles.spec.currentHead?.version??null,'同父规格草稿准确CAS。');
 compare('route_bom_id',bomBody?.routeDraft?.id??null,roles.route.currentHead?.id??null,'明确所选根BOM的routeDraft，而非父BOM旁证。');
 compare('route_bom_version',bomBody?.routeDraft?.expectedVersion??null,roles.route.currentHead?.version??null,'根BOM与路线当前CAS逐项核。');
 const q=privateRecords.quality,qb=currentBodies.quality;
 {
  compare('quality_spec_id',qb?.specBinding?.specDraft?.id??null,roles.spec.currentHead?.id??null,'检验标准必须引用当前技术规格。');
  compare('quality_spec_version',qb?.specBinding?.specDraft?.expectedVersion??null,roles.spec.currentHead?.version??null,'检验标准引用的规格版本须一致。');
  compare('quality_route_id',qb?.routeBinding?.routeDraft?.id??null,roles.route.currentHead?.id??null,'检验标准必须引用当前工艺路线。');
  compare('quality_route_version',qb?.routeBinding?.routeDraft?.expectedVersion??null,roles.route.currentHead?.version??null,'检验标准引用的路线版本须一致。');
  compare('quality_tenant',q?.draft?.tenant_id??null,privateRecords.spec?.input.pureBusiness.tenantId??null,'检验标准与技术规格须属于同一企业。');
  relations.push({code:'quality_route_coverage',state:!qb||!routeBody?'incomplete':qb.groups.length===routeBody.steps.length&&new Set(qb.groups.map(g=>g.routeStepKey)).size===qb.groups.length&&qb.groups.every(g=>routeBody.steps.some(step=>step.clientLineKey===g.routeStepKey&&step.operationType.id===g.operationType.id&&step.operationType.expectedVersion===g.operationType.expectedVersion))?'matched':'mismatch',detail:'检验标准须逐道覆盖当前路线，工序类型和固定版本一致。'});
 }
 const r=privateRecords.route,b=privateRecords.bom,sp=privateRecords.spec;
 compare('spec_route_tenant',sp?.input.pureBusiness.tenantId??null,r?.input.pureBusiness.tenantId??null,'同名业务数据不能合并租户。');
 compare('route_bom_tenant',r?.input.pureBusiness.tenantId??null,b?.input.pureBusiness.tenantId??null,'路线和所选根稿租户必须一致。');
 const stepKeys=routeBody?.steps?.map(x=>x.clientLineKey);
 relations.push({code:'all_route_step_keys',state:!stepKeys||!bomBody?'incomplete':bomBody.lines.every(l=>stepKeys.includes(l.routeStepKey))?'matched':'mismatch',detail:'全部根用料routeStepKey须属于这份完整路线。'});
 const formulaLines=bomBody?.lines?.filter(l=>l.quantityKind==='formula').map(l=>l.clientLineKey)||null;
 let gaps=[{slot:'trustedContext.currentAuthorizationRows',state:'not_provided',owner:'公共授权来源',detail:'需本次编制人、组织范围及当前时点的实际授权依据；页面场景开关不代授权。'},{slot:'specOriginal + specObservation',state:'not_provided',owner:'规格源拥有者',detail:'需稳定规格的完整原件及当前版本独立读取；草稿观察不能替代。'},{slot:'primaryDependencyOriginal',state:'not_provided',owner:'依赖来源',detail:'需与主规格固定修订一致的原依赖依据。'},{slot:'engineeringPolicyOriginal',state:'not_provided',owner:'工程治理来源',detail:'指定草稿政策样张不替正式治理原件。'},{slot:'members/*/physical source',state:'not_provided',owner:'各稿来源拥有者',detail:'需每份稿的原命令、正文规范、全部原行及引用；已保存正文和稳定行键不能替代完整来源。'},{slot:'members/quality',state:'not_provided',owner:'质量工程成员',detail:'缺同父完整质量分组、规格/路线绑定及全部引用的原稿。'},{slot:'codecConformance',state:'unverified',owner:'公共codec与来源拥有者',detail:'需来源提供方与整包接收方核对同一正文、回执的格式与摘要口径，并保互认依据。'}];
 if(productObservation.state==='current_received'){const gap=gaps.find(g=>g.slot==='specOriginal + specObservation');gap.state='local_master_received_adoption_required';gap.detail='已核同父当前LOCAL产品规格主资料；须独立核准新主资料与原技术规格的采用关系，不能把新建原件冒原生历史主档。';}
 const qualityPhysical=publicRoles.find(r=>r.role==='quality').physicalSourceState==='typed_LOCAL_rows_received';
 if(qualityPhysical){gaps=gaps.filter(g=>g.slot!=='members/quality');const physical=gaps.find(g=>g.slot==='members/*/physical source');physical.detail='技术规格、工艺路线、用料清单仍需完整原命令、正文规范、原行及引用；检验标准已核真实LOCAL行，但其工序/参数等资格仍须补齐。';for(const [i,detail]of (q.remainingSourceQualifications||[]).entries())gaps.push({slot:'members/quality/sourceQualification/'+i,state:'not_provided',owner:'工程与质量来源',detail});}
 const participation=qualityParticipationOwner?readQualityStandardParticipationInput(qualityParticipationOwner):null;
 const participationCurrent=!!participation&&!!q&&participation.scope.qualityRevisionId===q.revision.id&&participation.scope.qualityDraftId===q.draft.id&&participation.scope.qualityDraftVersion===q.draft.version;
 if(qualityOwner)gaps.push(...(participationCurrent?[]:[{slot:'qualityApplicability',state:'not_provided',owner:'检验要求适用规则',detail:'需与当前检验标准同一版的已签发适用要求；旧版本规则不能借用。'}]));
 if(formulaLines?.length)gaps.push({slot:'programPremises',state:'not_provided',owner:'公式与治理来源',detail:'逐公式行完整程序/compile/治理/采纳/参数/Scope原件尚未取得。'});
 return freeze(clone({scope:'current_local_owners_to_frozen_compose_source_gap_planner',candidateAmendment:catalog.candidateAmendment,sourcePin:catalog.sourcePin,roles:publicRoles,relations,referenceAudit,productSpecSource:productObservation,qualityParticipation:{state:participationCurrent?'current_received':'not_received',qualityRevisionId:participationCurrent?participation.scope.qualityRevisionId:null,policyRevisionId:participationCurrent?participation.policy.revisionId:null,sourceCount:participationCurrent?Object.keys(participation.applicability.selections).length:null},formulaLines,programRequirement:formulaLines===null?'bom_current_unknown':formulaLines.length?'required_for_every_formula_line':'no_formula_lines_in_observed_current_body',gaps,topLevelRequired:catalog.topLevelRequired,canPrepareCompose:false,canCompose:false,effects:[]}));
}
