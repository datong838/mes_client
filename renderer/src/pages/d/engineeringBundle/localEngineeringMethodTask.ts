// @ts-nocheck — 视觉稿移植
import {nativeEngineeringPresentationNames} from './nativeEngineeringMaterialPresentation';
import {routeEditingSources} from './routeSessionModel';
import {bomSources} from './bomSessionModel';
import {localEngineeringNativeMaterialCandidates,localEngineeringNativeMaterialCandidatesForRoot} from './localEngineeringNativeCandidates';
import * as exactMethod from '../quality/exactSamplingMethodDraft';
import {createSpecEngineeringReader} from '../productSpecification/specDraftSessionModel';
import * as material from './localEngineeringMaterials';
import * as units from './localEngineeringUnitRoots';
import * as characters from './localEngineeringCharacteristicRoots';
import * as adoption from './localEngineeringSourceAdoption';
import * as inventory from './localEngineeringInstrumentSources';
import * as policies from './localEngineeringMethodPolicies';
import * as method from './localEngineeringMethodLifecycle';
import {createLocalEngineeringMethodRegistry,LOCAL_METHOD_WINDOW_CODE} from './localEngineeringMethodRegistry';
import {createLocalEngineeringMethodSourceReader} from './localEngineeringMethodSources';
import {tasks} from './localEngineeringMethodTaskState';

// A page coordinator retains only actual opaque capabilities. WorkspaceSession
// preserves this token during this app lifetime; JSON cannot restore it.
const copy=x=>structuredClone(x),uid=()=>crypto.randomUUID();
const fail=state=>({ok:false,state});
export const methodTaskMaterialNames={measure:'测量单位定义',count:'样件计数单位定义',characteristic:'检验特性定义',sop:'方法与SOP原文'};
export function createLocalEngineeringMethodTask({specSession,routeSession,bomSession}){return createTask({specSession,routeSession,bomSession,rootSession:null});}
export function createLocalEngineeringRootMaterialsTask({specSession,routeSession,bomSession,rootSession}){if(!rootSession)return fail('actual_root_required');return createTask({specSession,routeSession,bomSession,rootSession});}
function createTask({specSession,routeSession,bomSession,rootSession}){
 if(!specSession||!routeSession||!bomSession)return fail('same_parent_sessions_required');
 const specReader=createSpecEngineeringReader(specSession);if(!specReader)return fail('actual_saved_spec_reader_required');
 const made=rootSession?material.createLocalEngineeringMaterialAuthorForRoot(specReader,routeSession,bomSession,rootSession):material.createLocalEngineeringMaterialAuthor(specReader,routeSession,bomSession);if(!made.ok)return made;
 const nativeCandidates=rootSession?localEngineeringNativeMaterialCandidatesForRoot(specReader,routeSession,bomSession,rootSession):localEngineeringNativeMaterialCandidates(specReader,routeSession,bomSession);if(!nativeCandidates.ok)return nativeCandidates;
 const token=Object.freeze({kind:'local_engineering_method_task'}),p={rootOnly:!!rootSession,presentationSources:{routeSession,bomSession},nativeCandidates:copy(nativeCandidates),nativeMaterials:{},nativeHistory:[],materialOwner:made.owner,materialReader:material.createLocalEngineeringMaterialReader(made.owner),role:'author',materials:{},unitOwners:{},unitReaders:{},unitRows:{},adoptionDrafts:{},ledger:[],pending:null,inflight:false,notice:'',error:null};tasks.set(token,p);return {ok:true,task:token};
}
function actual(p){return material.readLocalEngineeringMaterialPresentation(p.materialReader);}
function demand(p){const state=actual(p);if(state.state==='denied'||state.state==='owner_ended')throw Error('actual_source_read_required');return state;}
function ref(row,field='version'){return {id:row.id,expectedVersion:row[field]};}
function authority(p){const value=material.createLocalEngineeringMaterialSourceAuthority(p.materialOwner,p.materialReader);if(!value)throw Error('actual_current_issuer_required');return value;}
function known(p,system,r,label){
 const receiptId=r.receiptRow?.id||r.response?.receipt?.id;if(!receiptId)throw Error('actual_original_receipt_required');
 if(!p.ledger.some(x=>x.system===system&&x.command===r.command&&x.key===r.key))p.ledger.push({system,command:r.command,key:r.key,requestDigest:r.requestDigest,receiptId,receiptKind:r.receiptRow?'native221':'local_contract_receipt',label});
 if(system.startsWith('unit:'))p.unitRows[system.slice(5)]=r.row;
 if(system==='characteristic')p.characteristicRow=r.row;
 if(system.startsWith('adoption:'))p.adoptionDrafts[system.slice(9)]=r.head.draft.id;
 if(system==='method'&&r.command.endsWith('.draft')){p.methodDraftId=r.head.draft.id;p.nextBody=null;}
}
function accept(p,system,result,label){if(!result?.ok)return result||fail('operation_returned_no_result');if(result.state==='unknown'){p.pending={system,...result.pending,label};return result;}known(p,system,result.record,label);return result;}
function unitRoot(p,key){if(p.unitRows[key])return {ok:true,state:'already_received'};if(!p.unitOwners[key]){const writer=material.createLocalEngineeringMaterialDomainWriter(p.materialOwner,p.materialReader),created=units.createLocalEngineeringUnitRootOwner(writer,p.materialReader);if(!created.ok)return created;p.unitOwners[key]=created.owner;p.unitReaders[key]=units.createLocalEngineeringUnitRootReader(created.owner);}return accept(p,'unit:'+key,units.publishLocalEngineeringUnitRoot(p.unitOwners[key],p.materials[key].revisionId,uid(),'按已签发定义建立实际单位'),'建立'+methodTaskMaterialNames[key]);}
function adopted(p,target){return p.adoptionReader&&p.adoptionDrafts[target]?adoption.readLocalEngineeringSourceAdoptions(p.adoptionReader)?.values.find(x=>x.draft.id===p.adoptionDrafts[target]):null;}
function currentMethod(p){return p.methodReader?method.readLocalEngineeringMethods(p.methodReader)?.values.find(x=>x.head.draft.id===p.methodDraftId):null;}
export function localEngineeringMethodMaterialTemplate(task,key){const p=tasks.get(task);if(!p)return null;demand(p);
 if(key==='measure')return {code:'LOCAL-METHOD-UM',label:'微米',dimension:'length',scale:6};
 if(key==='count')return {code:'LOCAL-METHOD-PIECE',label:'样件',dimension:'count',scale:0};
 if(key==='characteristic'&&p.materials.measure)return {code:'LOCAL-METHOD-THICKNESS',label:'受控厚度',valueKind:'numeric',numberDomain:'nonnegative',unitRevisionId:p.materials.measure.revisionId,definition:'在规定位置测量厚度，固定方法不产生已经测量的事实。',permittedCriterionModes:['range','record_only']};
 if(key==='sop'&&p.materials.characteristic)return {code:'LOCAL-METHOD-SOP',label:'厚度测量SOP',valueKind:'numeric',characteristicRevisionIds:[p.materials.characteristic.revisionId],sopBody:'执行时先核器具许可和有效校准，在规定位置测量并如实记录。',windowProtocol:'实际样件、批次、厂区和起止窗口在执行时核对，不从文件登记时间推断。',destructive:false,consumptionRule:'no_physical_consumption',alternativeUse:'只列明确固定方法，替代须另行审查。'};
 return null;
}
export function selectLocalEngineeringMethodTaskRole(task,role){const p=tasks.get(task);if(!p||p.inflight)return fail('task_unavailable');const result=material.selectLocalEngineeringMaterialRole(p.materialOwner,role);if(result.ok)p.role=role;return result;}
export function setLocalEngineeringMethodTaskRead(task,allowed){const p=tasks.get(task);return p&&!p.inflight?material.setLocalEngineeringMaterialAccess(p.materialOwner,'reader',allowed):fail('task_unavailable');}
export async function runLocalEngineeringMethodTask(task,action,input={}){if(tasks.get(task)?.rootOnly)return fail('root_native_materials_only');
 const p=tasks.get(task);if(!p||p.inflight)return fail('task_unavailable');if(p.pending)return fail('original_result_pending');p.inflight=true;
 try{demand(p);const {reason,businessDate,delivery='known'}=input;if(!reason?.trim()||!businessDate)return fail('reason_and_business_date_required');let result;
  if(action==='exact.register'){if(p.exactMethodOwner)return {ok:true,state:'already_registered'};const fixed=currentMethod(p)?.head.formal?.method;if(!fixed)return fail('actual_fixed_method_required');const created=exactMethod.createExactSamplingMethodDraftOwner({authority:authority(p),materialReader:p.materialReader,methodReader:p.methodReader,methodId:fixed.id});if(created.ok)p.exactMethodOwner=created.owner;return created.ok?{ok:true,state:'exact_draft_contracts_registered'}:created;}
  if(action==='exact.renew'){return p.exactMethodOwner?exactMethod.renewExactSamplingMethodDraftAuthority(p.exactMethodOwner,authority(p)):fail('actual_exact_draft_registry_required');}
  if(action==='exact.save'){if(!p.exactMethodOwner)return fail('actual_exact_draft_registry_required');return exactMethod.saveExactSamplingMethodDraft(p.exactMethodOwner,{kind:input.kind,body:JSON.parse(input.bodyText),draft:input.draft,key:input.key,reason,businessDate,delivery});}
  if(action==='exact.recover'){if(!p.exactMethodOwner)return fail('actual_exact_draft_registry_required');const pending=exactMethod.readExactSamplingMethodDraft(p.exactMethodOwner)?.pending;if(!pending)return fail('actual_exact_pending_required');const record=exactMethod.readExactSamplingMethodDraftOriginal(p.exactMethodOwner,pending.command,pending.key,pending.requestDigest);return record?{ok:true,state:'received',record}:fail('original_result_not_readable');}
  if(action==='material.draft'){const template=typeof input.bodyText==='string'?JSON.parse(input.bodyText):localEngineeringMethodMaterialTemplate(task,input.item);if(!template)return fail('issued_dependency_required');result=material.draftLocalEngineeringMaterial(p.materialOwner,input.item==='sop'?'sampling_method':input.item==='characteristic'?'characteristic':'unit',JSON.stringify(template),reason);if(result.ok)p.materials[input.item]=result;}
  else if(action==='material.review'||action==='material.issue'){const entry=p.materials[input.item];if(!entry)return fail('actual_definition_draft_required');result=action==='material.review'?material.reviewLocalEngineeringMaterial(p.materialOwner,entry.revision,'approve',reason):material.issueLocalEngineeringMaterial(p.materialOwner,entry.revision);}
  else if(action==='roots'){for(const item of ['measure','count']){if(!p.materials[item])return fail('issued_unit_definitions_required');result=unitRoot(p,item);if(!result.ok||p.pending)return result;}if(!p.characteristicOwner){const writer=material.createLocalEngineeringMaterialDomainWriter(p.materialOwner,p.materialReader),created=characters.createLocalEngineeringCharacteristicRootOwner(writer,p.materialReader,p.unitReaders.measure);if(!created.ok)return created;p.characteristicOwner=created.owner;p.characteristicReader=characters.createLocalEngineeringCharacteristicRootReader(created.owner);}if(!p.characteristicRow)result=accept(p,'characteristic',characters.createLocalEngineeringCharacteristicRoot(p.characteristicOwner,p.materials.characteristic?.revisionId,uid(),reason,delivery),'建立实际检验特性');else result={ok:true,state:'already_received'};}
  else if(action==='adoption.create'){if(p.adoptionOwner)return {ok:true,state:'already_created'};if(!p.characteristicRow)return fail('actual_characteristic_root_required');const created=adoption.createLocalEngineeringSourceAdoptionOwner(authority(p),p.materialReader,p.characteristicReader);if(!created.ok)return created;p.adoptionOwner=created.owner;p.adoptionReader=adoption.createLocalEngineeringSourceAdoptionReader(created.owner);result={ok:true};}
  else if(action.startsWith('adoption.')){const target=input.target;if(!p.adoptionOwner)return fail('issuer_registered_adoption_owner_required');const value=adopted(p,target),system='adoption:'+target,op=action.slice(9);if(op==='draft')result=adoption.draftLocalEngineeringSourceAdoption(p.adoptionOwner,target,p.materials[target==='sop_document'?'sop':'characteristic']?.revisionId,target==='characteristic_revision'?p.characteristicRow?.id:null,businessDate,reason,uid(),delivery);else if(!value)return fail('actual_adoption_draft_required');else if(op==='submit')result=adoption.submitLocalEngineeringSourceAdoption(p.adoptionOwner,ref(value.draft),reason,uid(),delivery);else if(op==='review')result=adoption.reviewLocalEngineeringSourceAdoption(p.adoptionOwner,ref(value.draft),ref(value.approval,'row_version'),ref(value.step,'row_version'),input.decision??'approve',reason,uid(),delivery);else if(op==='adopt'){const original=p.ledger.find(x=>x.system===system&&x.command.endsWith('.draft')),r=original&&adoption.readLocalEngineeringSourceAdoptionOriginal(p.adoptionOwner,original.command,original.key,original.requestDigest);if(!r)return fail('actual_original_adoption_intent_required');result=adoption.adoptLocalEngineeringSource(p.adoptionOwner,ref(value.draft),ref(value.approval,'row_version'),r.request.businessDate,value.revision.content_digest,r.request.reason,uid(),delivery);}result=accept(p,system,result,'采用'+(target==='sop_document'?'SOP':'特性修订')+' · '+(op==='review'?(input.decision==='return'?'退回重审':input.decision==='reject'?'拒绝申请':'独审批准'):op));}
  else if(action==='inventory.create'){if(p.inventoryOwner)return {ok:true,state:'already_created'};const created=inventory.createLocalEngineeringInstrumentSourceOwner(authority(p),p.materialReader);if(!created.ok)return created;p.inventoryOwner=created.owner;p.inventoryReader=inventory.createLocalEngineeringInstrumentSourceReader(created.owner);result={ok:true};}
  else if(action.startsWith('inventory.')){if(!p.inventoryOwner)return fail('inventory_owner_required');const op=action.slice(10),view=inventory.readLocalEngineeringInstrumentSources(p.inventoryReader),head=view?.draft;if(op==='draft')result=inventory.draftLocalEngineeringInstrumentSources(p.inventoryOwner,input.inventory,reason,uid(),delivery);else if(!head)return fail('actual_inventory_draft_required');else if(op==='review')result=inventory.reviewLocalEngineeringInstrumentSources(p.inventoryOwner,ref(head),'approve',reason,uid(),delivery);else if(op==='publish')result=inventory.publishLocalEngineeringInstrumentSources(p.inventoryOwner,ref(head),reason,uid(),delivery);result=accept(p,'inventory',result,'器具来源 · '+op);}
  else if(action==='registry'){if(p.registryReader&&p.policyOwner)return {ok:true,state:'already_created'};const a=authority(p);if(!p.registryReader){const registered=createLocalEngineeringMethodRegistry(a,p.materialReader);if(!registered.ok)return registered;p.registryReader=registered.reader;}const created=policies.createLocalEngineeringMethodPolicyOwner(a,p.materialReader,p.registryReader);if(!created.ok)return created;p.policyOwner=created.owner;p.policyReader=created.reader;result={ok:true};}
  else if(action.startsWith('policy.')){if(!p.policyOwner)return fail('actual_method_registry_required');const op=action.slice(7),view=policies.readLocalEngineeringMethodPolicies(p.policyReader),latest=view?.history.filter(r=>r.response.result.kind===input.policy).at(-1),body={kind:input.policy,key:uid(),reason,businessDate,delivery};if(op!=='draft'){if(!latest)return fail('actual_policy_revision_required');body.revision=ref(latest.response.result.revision,'row_version');}const call={draft:policies.draftLocalEngineeringMethodPolicy,validate:policies.validateLocalEngineeringMethodPolicy,review:policies.reviewLocalEngineeringMethodPolicy,release:policies.releaseLocalEngineeringMethodPolicy}[op];result=accept(p,'policy',call?.(p.policyOwner,body),'方法规则 · '+op);}
  else if(action==='method.create'){if(p.methodOwner)return {ok:true,state:'already_created'};const sourceReader=createLocalEngineeringMethodSourceReader({registryReader:p.registryReader,policyReader:p.policyReader,unitReader:p.unitReaders.count,sopReader:p.adoptionReader,instrumentReader:p.inventoryReader});if(!sourceReader)return fail('complete_actual_method_sources_required');const created=await method.createLocalEngineeringMethodOwner(authority(p),p.materialReader,p.registryReader,sourceReader);if(!created.ok)return created;p.methodOwner=created.owner;p.methodReader=created.reader;result={ok:true};}
  else if(action==='method.renewAuthority'){if(!p.methodOwner)return fail('actual_method_owner_required');result=method.renewLocalEngineeringMethodAuthority(p.methodOwner,authority(p));}
  else if(action==='unit.requalify'){const key=input.item,definition=material.readLocalEngineeringMaterial(p.materialOwner,p.materials[key]?.revision);if(!p.unitRows[key]||!definition?.control)return fail('actual_received_unit_and_definition_required');const writer=material.createLocalEngineeringMaterialDomainWriter(p.materialOwner,p.materialReader);result=accept(p,'unit:'+key,units.requalifyLocalEngineeringUnitRoot(p.unitOwners[key],writer,p.unitRows[key].id,definition.control.version,uid(),reason,delivery),'重新核定'+methodTaskMaterialNames[key]);}
  else if(action==='method.nextRevision'){if(!p.methodOwner)return fail('actual_method_owner_required');const value=currentMethod(p),root=value?.head.formal?.method;if(!root)return fail('actual_received_fixed_method_required');const proof=method.readLocalEngineeringMethodProof(p.methodReader,root.id);if(!proof?.current||!proof.latestForCode)return fail('actual_readable_latest_fixed_method_required');const bound=method.bindLocalEngineeringMethodPreviousReader(p.methodOwner,p.methodReader);if(!bound.ok)return bound;p.nextBody={...copy(value.head.revision.payload),previousRevisionId:root.id};p.methodDraftId=null;result={ok:true,state:'actual_previous_reader_bound_for_new_draft'};}
  else if(action.startsWith('method.')){if(!p.methodOwner)return fail('actual_method_owner_required');const op=action.slice(7),value=currentMethod(p),head=value?.head,body={businessDate,reason,key:uid(),delivery};if(op==='draft'||op==='revise')body.input=JSON.parse(input.bodyText);if(op!=='draft'){if(!head)return fail('actual_method_draft_required');body.draft=ref(head.draft);}if(['submit','review','publish'].includes(op))body.validationReportId=head.validation?.report.id;if(op==='review')Object.assign(body,{approval:ref(head.approval,'row_version'),step:ref(head.step,'row_version'),decision:input.decision});if(op==='publish'){const intent=head.publishIntent?.business;if(!intent)return fail('actual_approved_intent_required');Object.assign(body,intent,{key:body.key,delivery,approval:ref(head.approval,'row_version'),binding:ref(head.approvalBinding,'lifecycle_version')});}const call={draft:method.draftLocalEngineeringMethod,revise:method.reviseLocalEngineeringMethod,validate:method.validateLocalEngineeringMethod,submit:method.submitLocalEngineeringMethod,review:method.reviewLocalEngineeringMethod,publish:method.publishLocalEngineeringMethod}[op];result=accept(p,'method',call?.(p.methodOwner,body),'固定方法 · '+op);}
  else return fail('unknown_task_action');
  if(result?.ok){p.error=null;p.notice=result.state==='unknown'?'结果投递中断，请保留原请求号读取。':'本次操作已收到结果，请按下一岗位接续。';}else p.error=result;return result;
 }catch(error){const result=fail(String(error.message));p.error=result;return result;}finally{p.inflight=false;}
}
function readOriginal(p,item){if(item.system.startsWith('unit:'))return units.readLocalEngineeringUnitRootOriginal(p.unitOwners[item.system.slice(5)],item.command,item.key,item.requestDigest);if(item.system==='characteristic')return characters.readLocalEngineeringCharacteristicRootOriginal(p.characteristicOwner,item.command,item.key,item.requestDigest);if(item.system.startsWith('adoption:'))return adoption.readLocalEngineeringSourceAdoptionOriginal(p.adoptionOwner,item.command,item.key,item.requestDigest);if(item.system==='inventory')return inventory.readLocalEngineeringInstrumentSourceOriginal(p.inventoryOwner,item.command,item.key,item.requestDigest);if(item.system==='policy')return policies.readLocalEngineeringMethodPolicyOriginal(p.policyReader,item.command,item.key,item.requestDigest);if(item.system==='method')return method.readLocalEngineeringMethodOriginal(p.methodReader,item.command,item.key,item.requestDigest);return null;}
export function recoverLocalEngineeringMethodTask(task){const p=tasks.get(task);if(!p||p.inflight||!p.pending)return fail('actual_pending_original_required');try{demand(p);const item=p.pending,r=readOriginal(p,item);if(!r)return fail('original_result_not_readable');known(p,item.system,r,item.label);p.pending=null;p.error=null;p.notice='已按原身份、原请求号收到原结果，没有重做办理。';return {ok:true,record:r};}catch(error){return fail(String(error.message));}}
export function readLocalEngineeringMethodTaskOriginal(task,index){const p=tasks.get(task);if(!p||!p.ledger[index])return null;try{demand(p);return readOriginal(p,p.ledger[index]);}catch{return null;}}
export function localEngineeringMethodTaskDefaultBody(task){const p=tasks.get(task);if(!p)return null;try{demand(p);if(p.nextBody)return copy(p.nextBody);const existing=currentMethod(p);if(existing)return copy(existing.head.revision.payload);const sop=adopted(p,'sop_document')?.formal,rows=p.inventoryReader?inventory.readLocalEngineeringInstrumentSources(p.inventoryReader)?.instruments:[];if(!p.unitRows.count||!sop||!rows?.length)return null;return {code:'LOCAL-THICKNESS-METHOD',name:'厚度检验固定方法',destructive:false,sharingAllowed:false,samplePieceUom:{id:p.unitRows.count.id,expectedVersion:p.unitRows.count.row_version},applicableValueKinds:['numeric'],windowPolicyCode:LOCAL_METHOD_WINDOW_CODE,requiresInstrument:true,sop:{id:sop.revision.id,sha256:sop.revision.sha256},instruments:rows.map((x,i)=>({id:x.row.id,expectedVersion:x.row.lifecycle_version,clientLineKey:'仪器-'+(i+1),sortNo:i+1})),previousRevisionId:null};}catch{return null;}}
export function readLocalEngineeringMethodTask(task){const p=tasks.get(task);if(!p)return {state:'owner_ended'};const state=actual(p);if(state.state==='denied'||state.state==='owner_ended')return {state:state.state,role:p.role,readAllowed:false};const definitions=Object.fromEntries(Object.entries(p.materials).map(([key,x])=>[key,material.readLocalEngineeringMaterial(p.materialOwner,x.revision)])),inventoryView=p.inventoryReader?inventory.readLocalEngineeringInstrumentSources(p.inventoryReader):null,policyView=p.policyReader?policies.readLocalEngineeringMethodPolicies(p.policyReader):null,value=currentMethod(p);return {state:state.state,role:p.role,readAllowed:true,origin:state.origin,definitions,units:copy(p.unitRows),characteristic:p.characteristicRow?copy(p.characteristicRow):null,adoptionReady:!!p.adoptionOwner,inventoryReady:!!p.inventoryOwner,adoptions:Object.fromEntries(['characteristic_revision','sop_document'].map(target=>[target,adopted(p,target)])),inventory:inventoryView,registryReady:!!p.registryReader,policies:policyView,methodReady:!!p.methodOwner,method:value,pending:p.pending?copy(p.pending):null,ledger:copy(p.ledger),notice:p.notice,error:p.error};}

// Quality source admission needs definitions and adopted originals, not the
// complete method/instrument/policy history. Read the same real providers once,
// guarded before and after; this projection creates no owner or writer.
export function readLocalEngineeringMethodTaskQualityInputs(task){
 const p=tasks.get(task);if(!p)return {state:'owner_ended',readAllowed:false};
 if(p.inflight||p.pending)return {state:'original_result_pending',readAllowed:false};
 const fence=captureLocalEngineeringMethodTaskMaterialFence(task),state=actual(p);
 if(!fence||state.state==='denied'||state.state==='owner_ended')return {state:state.state,role:p.role,readAllowed:false};
 const definitions=Object.fromEntries(Object.entries(p.materials).map(([key,x])=>[key,material.readLocalEngineeringMaterial(p.materialOwner,x.revision)]));
 const values=p.adoptionReader?adoption.readLocalEngineeringSourceAdoptions(p.adoptionReader)?.values:null;
 const adoptions=Object.fromEntries(['characteristic_revision','sop_document'].map(target=>[target,p.adoptionReader&&p.adoptionDrafts[target]?values?.find(x=>x.draft.id===p.adoptionDrafts[target]):null]));
 const result={state:state.state,role:p.role,readAllowed:true,origin:state.origin,definitions,units:copy(p.unitRows),characteristic:p.characteristicRow?copy(p.characteristicRow):null,adoptions};
 if(!fence())return {state:'source_changed',readAllowed:false};
 return result;
}

// Read-only bridge: preserve one actual received fixed revision; no owner or write capability leaves this task.
export function readLocalEngineeringMethodTaskFixedProof(task,methodId=null){
 const p=tasks.get(task);if(!p||p.inflight)return null;
 try{demand(p);const id=methodId||currentMethod(p)?.head.formal?.method.id;if(!id||!p.methodReader)return null;return method.readLocalEngineeringMethodProof(p.methodReader,id);}catch{return null;}
}

export function readLocalEngineeringExactMethodDraft(task){const p=tasks.get(task);if(!p)return null;try{demand(p);return p.exactMethodOwner?exactMethod.readExactSamplingMethodDraft(p.exactMethodOwner):null;}catch{return null;}}
export function defaultLocalEngineeringExactMethodDraftBody(task){const p=tasks.get(task);if(!p)return null;try{demand(p);return p.exactMethodOwner?exactMethod.defaultExactSamplingMethodDraftBody(p.exactMethodOwner):null;}catch{return null;}}

// Uses this actual task's existing material writer, so issued reference sources
// and later method/quality sources share one author lineage. No archive owner.
export function readNativeEngineeringMaterialTask(task){
 const p=tasks.get(task);if(!p)return {state:'owner_ended',current:false,rows:[]};const before=actual(p);if(before.state==='denied'||before.state==='owner_ended')return {state:before.state,current:false,rows:[]};
 const rows=p.nativeCandidates.candidates.map((candidate,index)=>{const saved=p.nativeMaterials[index],original=saved?material.readLocalEngineeringMaterial(p.materialOwner,saved.revision):null;return {index,kind:candidate.kind,proposedBody:copy(candidate.body),original};});
 return {state:before.state,current:before.state==='current',role:p.role,rows,history:copy(p.nativeHistory),enterpriseIssued:false};
}
// Branded task projection for everyday form/list rendering; it grants no writer.
export function readNativeEngineeringMaterialPresentation(task){
 const p=tasks.get(task);if(!p||p.inflight)return {state:p?'busy':'owner_ended',current:false,rows:[]};
 const view=material.readLocalEngineeringMaterialPresentation(p.materialReader);if(!view.current&&['denied','owner_ended','source_unavailable','source_changed'].includes(view.state))return {...view,rows:[]};
 const rows=p.nativeCandidates.candidates.map((candidate,index)=>{const saved=p.nativeMaterials[index],original=saved?view.rows.find(row=>row.revisionId===saved.revisionId)||null:null;return {index,kind:candidate.kind,proposedBody:copy(candidate.body),original};});
 const displayNames=view.current?nativeEngineeringPresentationNames(rows,routeEditingSources(p.presentationSources.routeSession),Object.values(bomSources(p.presentationSources.bomSession)||{})):[];
 return {state:view.state,current:view.current,role:view.role,writerAllowed:view.writerAllowed,rows:rows.map((row,index)=>({...row,displayName:displayNames[index]||null})),history:copy(p.nativeHistory),enterpriseIssued:false};
}
export function readNativeEngineeringMaterialOriginal(task,index){
 const p=tasks.get(task);if(!p||p.inflight||!Number.isInteger(index))return null;const saved=p.nativeMaterials[index];return saved?material.readLocalEngineeringMaterial(p.materialOwner,saved.revision):null;
}
export function runNativeEngineeringMaterialTask(task,action,{index,body,reason}={}){
 const p=tasks.get(task);if(!p||p.inflight)return fail('task_unavailable');if(p.pending)return fail('original_result_pending');
 if(!Number.isInteger(index)||index<0||index>=p.nativeCandidates.candidates.length)return fail('unknown_native_material');
 if(typeof reason!=='string'||!reason.trim()||[...reason].length>2000)return fail('reason_required');
 p.inflight=true;try{
  const state=actual(p);if(state.state!=='current')return fail('actual_current_native_sources_required');const candidate=p.nativeCandidates.candidates[index],saved=p.nativeMaterials[index],original=saved?material.readLocalEngineeringMaterial(p.materialOwner,saved.revision):null;let result;
  if(action==='draft'){
   if(original&&original.state!=='rejected')return fail('native_material_already_drafted');
   if(!body||typeof body!=='object'||Array.isArray(body))return fail('complete_native_material_body_required');
   result=material.draftLocalEngineeringMaterial(p.materialOwner,candidate.kind,JSON.stringify(body),reason);if(result.ok)p.nativeMaterials[index]=result;
  }else if(!saved)return fail('actual_native_material_draft_required');
  else if(action==='review'||action==='reject')result=material.reviewLocalEngineeringMaterial(p.materialOwner,saved.revision,action==='review'?'approve':'reject',reason);
  else if(action==='issue')result=material.issueLocalEngineeringMaterial(p.materialOwner,saved.revision);
  else return fail('unknown_native_material_action');
  if(result.ok)p.nativeHistory.push({index,kind:candidate.kind,action,state:result.state,revisionId:p.nativeMaterials[index].revisionId});
  return result;
 }catch(error){return {ok:false,state:'native_material_action_failed',issues:[String(error.message)]};}finally{p.inflight=false;}
}

// 两项只读移交（读本任务已签发用料、其有效性证明）在 localEngineeringMethodTaskReads.js，
// 拆出去是为让材料校验链不必加载方法生命周期与校验器实现；此处只做转出，调用方无需改动。
export {readLocalEngineeringMethodTaskMaterials,captureLocalEngineeringMethodTaskMaterialFence} from './localEngineeringMethodTaskReads';

export function captureLocalEngineeringMethodTaskFixedProofFence(task){
 const p=tasks.get(task);if(!p||p.inflight||!p.methodReader)return null;const fence=method.captureLocalEngineeringMethodProofFence(p.methodReader),draft=p.methodDraftId,pending=p.pending;
 return fence?()=>tasks.get(task)===p&&!p.inflight&&p.pending===pending&&p.methodDraftId===draft&&fence():null;
}
