// @ts-nocheck — 视觉稿移植（八十六节）
import {createAuxNativeSelectionSource,AUX_NATIVE_SELECTION_URIS} from './subcontractAuxNativeSelectionSource';
import {createAuxNativeReservationSource,AUX_NATIVE_RESERVATION_URIS} from './subcontractAuxNativeReservationSource';
import {createAuxNativePhysicalSource,AUX_NATIVE_PHYSICAL_URIS} from './subcontractAuxNativePhysicalSource';
import {inspectAuxReservationRaw} from './subcontractAuxReservationRaw';
import {directLocalDigest as digest} from './subcontractDirectCreditLedger';

export const AUX_RESERVATION_OWNER_SCENARIOS=Object.freeze({canonical:'canonical20_unknown_m1',localEmpty:'local_empty_complete_universe'});
const ownerInstances=new WeakSet();
export const isActualAuxReservationOwner=value=>ownerInstances.has(value);
const copy=x=>structuredClone(x);
// Private owner composition only. This factory is not an ingress for caller
// rows, a supplied qualified/pass flag, M1 fixtures or historical receipts.
// It runs once while the NEW owner is being built. Older live owners/packets
// are not rewritten, repaired in-place or imported into this namespace.
export function createAuxReservationOwner({owner,allocate,allowed,readPostedMovement,readPhysicalDelivery,scenario=AUX_RESERVATION_OWNER_SCENARIOS.canonical}){
 if(!Object.values(AUX_RESERVATION_OWNER_SCENARIOS).includes(scenario))throw Error('未知private预约场景，禁止passed/预算替代');const o=owner(),localEmpty=scenario===AUX_RESERVATION_OWNER_SCENARIOS.localEmpty;if(localEmpty&&(o.reservationOwner!=null||!Array.isArray(o.reservations)||o.reservations.length!==0||o.reservationCoverage!=='complete'||!['supplies','facts','returns'].every(k=>o.ledger[k] instanceof Map&&o.ledger[k].size===0)))throw Error('受控LOCAL空全集只允许本来为空的新owner，不清除或借用旧行');let cached=null,cachedContext=null;
 // The enclosing consumer task also owns rollback of this shared source. Its
 // private checkpoint permission is separate from the public Supply read route,
 // which remains gated by allowed() below and in SupplyModel.
 const privateSourceReadable=()=>o.condition==='ready'&&['coordinator','reviewer','warehouse','consumer'].includes(o.role);
 const environment=()=>({ownerId:o.nativeSourceOwnerId,tenantId:o.tenantId,actorId:o.actors[o.role],epoch:o.readEpoch,readAllowed:privateSourceReadable()&&!o.pending&&!o.consumption?.pending()&&!o.returnsTask?.pending()});
 const physical=createAuxNativePhysicalSource({ownerId:o.nativeSourceOwnerId,tenantId:o.tenantId,allocate,readEnvironment:environment,readInitialParent:()=>copy(o.ledger.parents.get(o.sourceParentId)),readCurrentParent:balanceId=>copy(o.ledger.parents.get(balanceId)),readPostedMovement});
 const native=createAuxNativeReservationSource({ownerId:o.nativeSourceOwnerId,tenantId:o.tenantId,allocate,readEnvironment:environment,readPhysicalOrigins:balanceId=>physical.readPhysicalOrigins(balanceId),readSourceParent:()=>null,readReservationUniverse:balanceId=>({complete:o.reservationCoverage==='complete',tenantId:o.tenantId,balanceId,uomId:o.ledger.parents.get(balanceId)?.uom_id,epoch:o.frame,rows:o.reservations.filter(r=>r.balance_id===balanceId).map(copy)})});
 // An unresolved foreign identifier is a reference needing a real M1 reader,
 // never an entity created by this module. Its FK is explicitly unqualified.
 const genesis=localEmpty?null:native.reserve({key:'LOCAL-AUX-INITIAL-NATIVE-RESERVATION',balanceId:o.sourceParentId,uomId:o.uomId,sourceKind:'sales_order_line',sourceId:o.pendingReservationSalesLineId,quantity:'20.000000',allocations:[{origin:physical.readPhysicalOrigins(o.sourceParentId).slices[0].origin,start:'0.000000',end:'20.000000'}]});
 if(genesis)o.reservations.push(native.currentRaw(genesis.reservationId));
 function contextKey(){return{role:o.role,readEpoch:o.readEpoch,purposeEpoch:o.purposeEpoch,frame:o.frame,nativeEpoch:native.currentEpoch()};}
 function observeBudget(){const ids=new Set(o.ledger.identities),saved=native.snapshot(),previous=cached,previousContext=cachedContext,wasMutating=o.mutationInProgress;o.mutationInProgress=true;try{cached=native.observeBalance(o.sourceParentId,o.uomId);cachedContext=contextKey();return cached;}catch(error){native.restore(saved);o.ledger.identities=ids;cached=previous;cachedContext=previousContext;throw error;}finally{o.mutationInProgress=wasMutating;}}
 function budget(){try{if(!cached)return{state:'incomplete',errors:['尚未显式核当前预算'],heldNative:null,qualifiedHeldNative:null,reference:null};return{...native.inspectBalance(cached.reference),reference:copy(cached.reference)};}catch(error){return{state:'incomplete',errors:[error.message],heldNative:null,qualifiedHeldNative:null,reference:cached?copy(cached.reference):null};}}
 function refreshForReader(){const context=contextKey();if(!o.mutationInProgress&&cached&&cachedContext.frame===context.frame&&cachedContext.purposeEpoch===context.purposeEpoch&&cachedContext.nativeEpoch===context.nativeEpoch&&digest(cachedContext)!==digest(context)){try{observeBudget();}catch{return false;}}return true;}
 function refresh(){observeBudget();return read();}
 function read(){
  const errors=[],rawReservations=o.reservations.map(copy);
  for(const row of rawReservations){const v=inspectAuxReservationRaw(row,o.ledger.parents.get(row.balance_id));if(v.state!=='valid_raw_bridge'||row.reservation_basis!=='native')errors.push(row.id+':'+(v.errors.join(',')||'本任务仅接native全NULL桥'));
  }
  const report=budget(),budgets=[];
  if(report?.state==='complete_local_reservation_set'){
   for(const reference of report.observations){const v=native.inspect(reference);budgets.push({reservationId:v.raw?.id??null,state:v.state,heldNative:v.heldNative??null,qualifiedHeldNative:v.qualifiedHeldNative??null,reference:copy(reference)});}
   if(report.qualifiedHeldNative===null)errors.push('外部销售订单行/工序真实父链来源未交付；原生预约账可核，但用途自由量仍待核');
  }else errors.push(...(report?.errors??['当前原生预约预算观察尚缺，请按本次原件重新核源']));
  if(o.reservationCoverage!=='complete')errors.push('实际当前预约完整读取欠页，不补空或0');
  const complete=errors.length===0&&report?.qualifiedHeldNative!==null&&report?.qualifiedHeldNative!==undefined;
  return{coverage:complete?'complete':'incomplete',held:complete?report.qualifiedHeldNative:null,knownHeldNative:report?.state==='complete_local_reservation_set'&&report.universeCoverage==='complete'?report.heldNative:null,errors,rawReservations,budgets,historyCoverage:report?.state==='complete_local_reservation_set'?'complete':'incomplete',semanticDigest:report?.semanticDigest??null,purposeEpoch:o.purposeEpoch,externalParentQualification:localEmpty?'not_required_actual_empty_local_universe':'unknown_M1_actual_producer_not_delivered',observation:cached?copy(cached.reference):null,physicalOrigin:physical.readPhysicalOrigins(o.sourceParentId),nativeAdmission:false};
 }
 function readUnderlyingOriginal(reference,uri){if(uri==='urn:mrpmes:local:aux-supply:physical.1')return readPhysicalDelivery(copy(reference));return Object.values(AUX_NATIVE_RESERVATION_URIS).includes(uri)?native.readOriginal(reference,uri):Object.values(AUX_NATIVE_PHYSICAL_URIS).includes(uri)?physical.readOriginal(reference,uri):null;}
 function readOriginal(reference,uri){if(!allowed())return null;return Object.values(AUX_NATIVE_SELECTION_URIS).includes(uri)?selection.readOriginal(reference,uri):readUnderlyingOriginal(reference,uri);}
 function snapshot(){return{native:native.snapshot(),physical:physical.snapshot(),selection:selection.snapshot(),cached:copy(cached),cachedContext:copy(cachedContext)};}
 function restore(state){selection.restore(state.selection);physical.restore(state.physical);native.restore(state.native);cached=copy(state.cached);cachedContext=copy(state.cachedContext);}
 const initial=refresh();
 if(localEmpty){const actual=budget();if(initial.historyCoverage!=='complete'||initial.coverage!=='complete'||initial.knownHeldNative!=='0.000000'||initial.held!=='0.000000'||initial.rawReservations.length!==0||actual.state!=='complete_local_reservation_set'||actual.rowCount!==0||actual.rawRows.length!==0||actual.observations.length!==0||actual.qualifiedHeldNative!=='0.000000'||actual.universeCoverage!=='complete')throw Error('受控LOCAL真实空全集query未闭合，不用手填0补齐');}else if(initial.historyCoverage!=='complete'||initial.knownHeldNative!=='20.000000'||initial.held!==null||initial.rawReservations.length!==1)throw Error('新LOCAL原生预约源出生未完整，或未知外父被误授用途资格');
 const selection=createAuxNativeSelectionSource({ownerId:o.nativeSourceOwnerId,tenantId:o.tenantId,allocate,readEnvironment:environment,readPurposeEpoch:()=>o.purposeEpoch,readPhysicalDelivery,readPhysicalOrigins:balanceId=>physical.readPhysicalOrigins(balanceId),readReservationBudget:()=>budget(),readReservationObservation:reference=>native.inspect(reference),readSourceBalance:balanceId=>copy(o.ledger.parents.get(balanceId)),readOriginal:readUnderlyingOriginal});
 function prepareSelection(request){return selection.prepare(request);}
 function inspectSelection(reference){return selection.inspect(reference);}
 function readSelection(reference){return selection.readOriginal(reference,AUX_NATIVE_SELECTION_URIS.selection);}
 function recordPostedDebit(txnId,sourceIntervals){return physical.recordPostedDebit({txnId,sourceIntervals:copy(sourceIntervals)});}
 const api={scenario,readNativeEpochForOwner:()=>native.currentEpoch(),read,refresh,refreshForReader,readOriginal,prepareSelection,inspectSelection,readSelection,recordPostedDebit,readReservationBudget:()=>budget(),readReservationObservation:reference=>native.inspect(reference),readPhysicalOrigins:balanceId=>physical.readPhysicalOrigins(balanceId),registry:()=>allowed()?[...native.registry(),...physical.registry(),...selection.registry()].map(copy):[],snapshot,restore,genesis:copy(genesis),sourceFingerprint:()=>digest({rows:o.reservations,epoch:native.currentEpoch(),frame:o.frame,role:o.role})};ownerInstances.add(api);return api;
}
