// @ts-nocheck — 视觉稿移植
import {stageNativeDraftRows} from './nativeDraftRowWriter';
// Bounded synthetic create/revise writer for one explicitly selected root line.
// Its WeakMap owner, input generations and unknown locator are independent of
// the base BOM. Native contracts stay engineering.bom.program-bound.1.
import {readNestedRootPreparation,readNestedFixedOriginal} from './nestedBomMaterialSessionModel';
import {contentHash,stable,decimal} from './draftModel';
const owners=new WeakMap(),clone=x=>structuredClone(x),uid=()=>crypto.randomUUID();
const freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
const identities=freeze({create:{unit:'UNIT515-4ca5247b116041255e6d181f',av:'AV458-b26a08feefb058665217',command:'engineering.bom.createDraft'},revise:{unit:'UNIT515-0943646a0f707b0cfc9ee7f9',av:'AV458-8cc0892a1e312ae581f4',command:'engineering.bom.reviseDraft'}});
const deny=(s,error)=>({...s,error});
const source=o=>readNestedRootPreparation(o.source,o.diagnostic);
const current=(s,o)=>s?.inputRevision===o.inputRevision&&stable(s.input)===stable(o.input);
function readable(o){return !!o?.authority.reader&&readNestedFixedOriginal(o.source).state==='fixed_received';}
function invalidate(o){o.preparationRevision++;o.read=null;o.confirmation=null;}
function publicSession(o,ownerToken){return {ownerToken,inputRevision:o.inputRevision,input:clone(o.input),error:''};}
function bodyFor(o){
 const b=clone(o.baseBody),p=o.selection,l=b.lines.find(x=>x.clientLineKey===o.lineKey);
 b.quantityBasis.basisQuantity=o.input.basisQuantity;
 l.materialItem=clone(p.materialItem);l.uom=clone(p.uom);l.quantityKind='fixed';l.fixedQuantity=o.input.fixedQuantity;l.componentResolution=clone(p.componentResolution);
 if(!o.input.includeMaterialSpec)delete l.componentResolution.materialSpecRevisionId;
 for(const k of ['formulaRevision','formulaProgram','formulaBindingContractCode','formulaOutputBasis'])delete l[k];
 return b;
}
function inputIssue(o){
 if(decimal(o.input.fixedQuantity,{positive:true})===null||decimal(o.input.basisQuantity,{positive:true})===null)return '根行固定用量与基准量须为正定点数，最多六位小数。';
 const date=o.input.businessDate,day=new Date(date+'T00:00:00Z');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==date)return '业务日须为有效日历日期。';
 if(!o.input.reason.trim()||[...o.input.reason].length>2000)return '编制原因须为1至2000个字符。';
 return '';
}
function preparation(o){const p=source(o);return p.state==='ready'&&p.observationKey===o.sourceKey?p:null;}
export function initialNestedRootSession(handle,diagnostic,{lineKey=null}={}){
 const p=readNestedRootPreparation(handle,diagnostic);if(p.state!=='ready')return {error:p.reason||'没有当前完整材料。'};
 const key=lineKey??p.baseBom.body.lines[0]?.clientLineKey;
 if(!p.baseBom.body.lines.some(l=>l.clientLineKey===key))return {error:'根选择必须对应原BOM中实际存在的稳定行键。'};
 const ownerToken=Object.freeze({kind:'local_nested_root_bom_owner'}),o={source:handle,diagnostic,sourceKey:p.observationKey,lineKey:key,baseBody:freeze(clone(p.baseBom.body)),selection:freeze(clone(p.materials.proposedRootSelection)),cohort:freeze({baseBomOwner:p.baseBomOwner,baseBomId:p.baseBom.id,baseBomRevision:p.baseBom.revision,baseBomVersion:p.baseBom.version,routeOwner:p.routeOwner,routeRevision:p.route.revision}),authority:{reader:true,author:true,revision:0},input:{fixedQuantity:'1.000000',basisQuantity:p.baseBom.body.quantityBasis.basisQuantity,includeMaterialSpec:true,businessDate:'2026-10-28',reason:'另建根BOM，明确选择已核固定子清单与材料规格',delivery:'known'},inputRevision:0,preparationRevision:0,read:null,confirmation:null,head:null,rowRecord:null,records:new Map(),delivered:new Set(),pending:null,sequence:0,inflight:false,selected:null};
 owners.set(ownerToken,o);return publicSession(o,ownerToken);
}
export function updateNestedRootInput(s,patch){
 const o=owners.get(s?.ownerToken);if(!o)return deny(s,'根BOM原拥有者已结束。');
 if(!readable(o)||!o.authority.author||o.pending||o.inflight)return deny(s,'当前不能改根用料，请核权限与原保存待办。');
 if(!current(s,o))return deny(s,'旧准备输入不能覆盖后继根用料。');
 if(!patch||typeof patch!=='object'||Array.isArray(patch)||Object.entries(patch).some(([k,v])=>!Object.hasOwn(o.input,k)||(k==='includeMaterialSpec'?typeof v!=='boolean':typeof v!=='string')||(k==='delivery'&&!['known','unknown'].includes(v))))return deny(s,'只接受根行用量、基准、规格选择、日期、原因与投递原文本。');
 const next={...o.input,...patch};if(stable(next)===stable(o.input))return s;
 o.input=freeze(next);o.inputRevision++;invalidate(o);return publicSession(o,s.ownerToken);
}
export function setNestedRootAuthority(s,patch){
 const o=owners.get(s?.ownerToken);if(!o)return deny(s,'根BOM原拥有者已结束。');
 for(const k of ['reader','author'])if(typeof patch?.[k]==='boolean')o.authority[k]=patch[k];
 o.authority.revision++;invalidate(o);return publicSession(o,s.ownerToken);
}
export function markNestedRootSourcesRead(s){
 const o=owners.get(s?.ownerToken);if(!o||!readable(o)||!current(s,o)||o.pending)return deny(s,'当前原件不可读或准备输入已变化。');
 const p=preparation(o);if(!p)return deny(s,'原诊断、父稿或来源已变化，须另建当前材料与根稿。');
 o.preparationRevision++;o.read={inputRevision:o.inputRevision,sourceKey:p.observationKey,authorityRevision:o.authority.revision};o.confirmation=null;return {...publicSession(o,s.ownerToken)};
}
export function confirmNestedRootInput(s,confirmed){
 const o=owners.get(s?.ownerToken);if(!o||!current(s,o))return deny(s,'原根准备代次已变化。');
 if(!confirmed){o.preparationRevision++;o.confirmation=null;return publicSession(o,s.ownerToken);}
 if(!o.authority.author||!readable(o)||!preparation(o)||!o.read||o.read.inputRevision!==o.inputRevision||o.read.authorityRevision!==o.authority.revision)return deny(s,'须由当前可编制人阅读本代次完整原件，再确认全部输入。');
 o.preparationRevision++;o.confirmation=freeze(clone(o.read));return publicSession(o,s.ownerToken);
}
function saveIssue(s,o){
 if(!o)return '原根BOM拥有者已结束，旧缓存不能恢复。';
 if(!readable(o)||!o.authority.author)return '当前根用料读取或编制权限不足。';
 if(!current(s,o))return '准备输入已被后继代次替代。';
 if(o.pending)return '原根用料保存待核，只查原请求号，不能重做。';
 if(!preparation(o))return '材料诊断或父稿来源已经变化，旧固定原件不能自授当前保存资格。';
 if(inputIssue(o))return inputIssue(o);
 if(!o.read||!o.confirmation||o.read.inputRevision!==o.inputRevision||o.read.authorityRevision!==o.authority.revision||stable(o.read)!==stable(o.confirmation))return '请阅读并确认本代次完整原件和根选择。';
 if(o.head&&BigInt(o.head.version)>=9223372036854775807n)return '根BOM草稿版本已到上限。';
 return '';
}
export async function submitNestedRoot(s){
 const o=owners.get(s?.ownerToken),issue=saveIssue(s,o);if(issue)return deny(s,issue);if(o.inflight)return deny(s,'根用料正在保存，请等原结果。');
 const p=preparation(o),frame=stable({input:o.input,inputRevision:o.inputRevision,authority:o.authority,head:o.head,read:o.read,confirmation:o.confirmation,preparationRevision:o.preparationRevision}),body=freeze(bodyFor(o)),priorHead=clone(o.head),mode=priorHead?'revise':'create',identity=identities[mode],key='ENG02-NESTED-ROOT-'+(priorHead?.id||uid())+'-'+(o.sequence+1);o.inflight=true;
 try{
  const digest=await contentHash(body),payload={...clone(body),...(priorHead?{draft:{id:priorHead.id,expectedVersion:priorHead.version},contentDigest:priorHead.digest}:{})},business={businessDate:o.input.businessDate,reason:o.input.reason,payload};
  const pureBusiness={schemaVersion:'chain436-business.1',tenantId:p.tenantId,actorId:p.actorId,entryCode:identity.command,wireVersion:'u22-sales-engineering-plan.design.1',business,captureDependentProofsAllowed:false};
  const input=freeze({identity:clone(identity),pureBusiness,logicalBusiness509:{schemaVersion:'mes.logical-business.design.509.1',actionVariantKey:identity.av,commandCode:identity.command,business:pureBusiness},logical:{schemaVersion:'mes.logical-replay.design.428.1',actionVariantKey:identity.av,commandCode:identity.command,business:pureBusiness,idempotencyKey:key},nativeRequest:{schemaVersion:'u22-chain436-native.design.1.native464',idempotencyKey:key,...business}});
  const requestDigest=await contentHash({logical:input.logicalBusiness509,idempotencyKey:key});
  const again=saveIssue(s,o);if(again)return deny(s,again);
  if(frame!==stable({input:o.input,inputRevision:o.inputRevision,authority:o.authority,head:o.head,read:o.read,confirmation:o.confirmation,preparationRevision:o.preparationRevision})||preparation(o)?.observationKey!==p.observationKey)return deny(s,'等待期间输入、确认、权限或材料来源变化；没有保存。');
  const id=priorHead?.id||uid(),version=priorHead?String(BigInt(priorHead.version)+1n):'1',revision=uid(),head=freeze({id,version,revision,digest,body:clone(body)}),result={draftId:id,draftVersion:version,state:'draft',draftRevisionId:revision,contentDigest:digest,bodyContractCode:'engineering.bom.program-bound.1',bomStructureKind:'fixed_nested'};
  const nativeResponse=freeze({schemaVersion:'u22-chain436-native.design.1.native464',status:'completed',receipt:{receiptId:uid(),commandCode:identity.command,idempotencyKey:key,resultKind:'draft',completedAt:new Date().toISOString(),replayed:false,affectedObjects:[{objectType:'domain_draft',objectId:id,version}]},result});
  const stagedRows=stageNativeDraftRows({role:'bom',input,head,priorHead,priorRows:o.rowRecord,completedAt:nativeResponse.receipt.completedAt});if(!stagedRows.ok)return deny(s,'本次根用料原行准备未完成，原稿未变：'+stagedRows.state);
  const record=freeze({physicalRows:stagedRows.rows,input,nativeResponse,head,priorHead,baseSource:clone(o.cohort),materialSource:{scenario:p.materials.scenario,childBomRevisionId:o.selection.componentResolution.childBomRevision.id,materialSpecRevisionId:o.selection.componentResolution.materialSpecRevisionId,formalGovernanceState:'incomplete'},sequence:++o.sequence}),locator=freeze({key,identity:clone(identity),requestDigest});
  o.rowRecord=stagedRows.rows;o.head=head;o.records.set(key,record);invalidate(o);
  if(o.input.delivery==='unknown')o.pending=locator;else{o.delivered.add(key);o.selected=key;}
  return publicSession(o,s.ownerToken);
 }finally{o.inflight=false;}
}
export function readNestedRootOriginal(s){
 const o=owners.get(s?.ownerToken);if(!o||!readable(o))return deny(s,'当前不能读取根用料原结果，保原请求号。');
 if(!o.pending)return deny(s,'当前没有待核原保存，不生成新记录。');
 const key=o.pending.key;if(!o.records.has(key))return deny(s,'原结果缺失，保持未知。');
 o.delivered.add(key);o.selected=key;o.pending=null;invalidate(o);return publicSession(o,s.ownerToken);
}
export function readNestedRootSession(s){
 const o=owners.get(s?.ownerToken);if(!o)return freeze({state:'owner_ended',body:null,records:[],reason:'根用料原拥有者已结束，归档不能重建。'});
 const authority=clone(o.authority);if(!readable(o))return freeze({state:'denied',authority,body:null,records:[],reason:'当前根用料或上游来源读取不足，原输入与回执暂不显示。'});
 const p=preparation(o);if(!p)invalidate(o);
 const records=[...o.delivered].map(key=>o.records.get(key));
 return freeze(clone({state:o.pending?'pending_original':'readable',authority,lineKey:o.lineKey,input:o.input,inputRevision:o.inputRevision,body:bodyFor(o),sourceCurrent:!!p,sourceCohort:o.cohort,read:!!o.read,confirmed:!!o.confirmation,head:o.pending?null:o.head,latestReceived:records.at(-1)?.head||null,pending:o.pending,records,selected:o.selected,saveIssue:saveIssue(s,o),formalGovernanceState:'incomplete',canCompose:false,effects:[]}));
}

// A live, owner-minted fence for read-only downstream source observations.
// It checks current reader/author, pending state, exact received root,
// diagnostic generation and both current upstream sources on every use.
export function captureNestedRootSourceFence(s,expectedDraftId=null){
 const o=owners.get(s?.ownerToken);if(!o)return null;const before=readNestedRootSession(s);
 if(before.state!=='readable'||!before.sourceCurrent||!before.head||expectedDraftId&&before.head.id!==expectedDraftId)return null;
 const frame=stable({authority:before.authority,inputRevision:before.inputRevision,head:before.head,sourceKey:o.sourceKey,preparationRevision:o.preparationRevision});
 return ()=>{if(owners.get(s?.ownerToken)!==o)return false;const now=readNestedRootSession(s);return now.state==='readable'&&now.sourceCurrent&&!!now.head&&stable({authority:now.authority,inputRevision:now.inputRevision,head:now.head,sourceKey:o.sourceKey,preparationRevision:o.preparationRevision})===frame;};
}
