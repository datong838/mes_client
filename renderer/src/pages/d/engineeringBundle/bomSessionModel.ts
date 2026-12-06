// @ts-nocheck — 视觉稿移植
import {stageNativeDraftRows} from './nativeDraftRowWriter';
import {captureEngineeringSessionReadMask} from './localEngineeringPassiveStateFence';
import {captureEngineeringPassiveState} from './localEngineeringPassiveStateFence';
import {captureLocalRouteMaterialFence} from './routeSessionModel';
import {routeForBom,routeAuthority,readRouteMaterial} from './routeSessionModel';
import {contentHash,stable,decimal} from './draftModel';
const clone=x=>structuredClone(x),uid=()=>crypto.randomUUID();
const owners=new Map();
const identities={create:{unit:'UNIT515-4ca5247b116041255e6d181f',av:'AV458-b26a08feefb058665217',command:'engineering.bom.createDraft'},revise:{unit:'UNIT515-0943646a0f707b0cfc9ee7f9',av:'AV458-8cc0892a1e312ae581f4',command:'engineering.bom.reviseDraft'}};
const freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
freeze(identities);
const deny=(s,error)=>({...s,error,notice:''});
function observeBomAuthority(s){const o=owners.get(s.owner);if(!o)return null;let changed=false;if((s.authorityRevision??0)===o.authority.revision)for(const k of ['reader','author'])if(s[k]===false&&o.authority[k]){o.authority[k]=false;changed=true;}if(changed)o.authority.revision++;return o.authority;}
export function bomAuthority(s){const a=observeBomAuthority(s);return a?clone(a):{reader:false,author:false,revision:null};}
export function setBomAuthority(s,patch){const o=owners.get(s.owner);if(!o)return deny(s,'用料原作者会话已结束。');for(const k of ['reader','author'])if(typeof patch[k]==='boolean')o.authority[k]=patch[k];o.authority.revision++;return {...s,reader:o.authority.reader,author:o.authority.author,authorityRevision:o.authority.revision,read:false,ack:false,error:'',notice:'当前用料合成权限观察已更新，旧快照不能恢复权限。'};}
function canReadBom(s){const a=observeBomAuthority(s);return !!(s.reader&&a?.reader);}
function bomFrame(s){return stable(Object.fromEntries(['owner','routeOwner','bodyText','businessDate','reason','mode','delivery','draft','unknown','reader','author','authorityRevision','source','read','ack'].map(k=>[k,s[k]??null])));}
const textLength=v=>typeof v==='string'?[...v].length:-1;
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const keys=(v,allowed)=>object(v)&&Object.keys(v).every(k=>allowed.includes(k));
const ref=(id,expectedVersion)=>({id,expectedVersion});
export async function initialBomSession(routeSession){
 const route=routeForBom(routeSession);if(route.error)return {error:route.error};const routeEpoch=routeAuthority(routeSession).revision;
 const sources={piece:{id:uid(),version:'3',kind:'uom',name:'支',dimension:'count'},kg:{id:uid(),version:'3',kind:'uom',name:'千克',dimension:'mass'},billet:{id:uid(),version:'5',kind:'material',name:'铝棒',dimension:'mass'},pack:{id:uid(),version:'5',kind:'material',name:'包装组件',dimension:'count'},draftPolicy:{id:uid(),kind:'draft_policy',name:'合成BOM草稿结构政策'},quantityPolicy:{id:uid(),kind:'quantity_policy',name:'合成正用量与单位政策',syntheticDescriptor:true,scrapAlgorithm:'extra_on_net',scrapRange:{minimum:'0',maximum:'1'},calculation:'input = net * (1 + ratio), exact rational; no production evaluation here',roundingStage:'No calculation or rounding is performed while saving a draft; actual evaluation must use the selected policy'},terminalPolicy:{id:uid(),kind:'terminal_policy',name:'合成末级投入政策'},selectionPolicy:{id:uid(),kind:'child_selection_policy',name:'合成包装子清单选择政策'},conversionPolicy:{id:uid(),kind:'conversion_policy',name:'合成同单位转换政策'}};
 const formula={schemaVersion:'synthetic-bom-formula-original.1',id:uid(),version:'4',materialId:sources.billet.id,outputUomId:sources.kg.id,inputBasisUomId:sources.piece.id,kind:'controlled_local_example',expressionTree:{multiply:[{input:'basis_quantity'},{decimal:'9.300000'}]},note:'业务资料公式原件，仅作草稿引用；不执行自由代码、不代企业批准'};
 const formulaDigest=await contentHash(formula),program={schemaVersion:'synthetic-bom-program-original.1',id:uid(),formulaRevisionId:formula.id,formulaContentDigest:formulaDigest,outputBasis:'per_basis',instructionSet:[{operation:'multiply_decimal',input:'basis_quantity',factor:'9.300000'}]};
 const executionFormula={schemaVersion:'synthetic-bom-formula-original.1',id:uid(),version:'1',materialId:sources.billet.id,outputUomId:sources.kg.id,inputBasisUomId:sources.piece.id,kind:'controlled_local_execution_example',expressionTree:{multiply:[{input:'node_requested_quantity'},{decimal:'9.300000'}]},inputMeaning:'current node requested output quantity in pieces; not the root order quantity',note:'独立业务资料总量公式原件；不是正式节点来源或已发布程序'};
 const executionFormulaDigest=await contentHash(executionFormula),executionProgram={schemaVersion:'synthetic-bom-program-original.1',id:uid(),formulaRevisionId:executionFormula.id,formulaContentDigest:executionFormulaDigest,outputBasis:'per_execution',instructionSet:[{operation:'multiply_decimal',input:'node_requested_quantity',factor:'9.300000'}]};
 sources.executionFormula={...executionFormula,original:clone(executionFormula),syntheticDescriptor:true,kind:'formula',name:'本节点总量公式原件',contentDigest:executionFormulaDigest};sources.executionProgram={...executionProgram,original:clone(executionProgram),syntheticDescriptor:true,kind:'formula_program',name:'本节点总量固定程序原件',contentDigest:await contentHash(executionProgram)};
 const child={schemaVersion:'synthetic-child-bom-original.1',id:uid(),version:'3',materialId:sources.pack.id,basisUomId:sources.piece.id,lines:[{key:'C1',terminal:true,materialId:uid(),quantity:'1.000000',uomId:sources.piece.id}],descendantBomRevisionIds:[],note:'独立业务资料子清单原件；不是正式MES发布事实'};
 sources.formula={...formula,original:clone(formula),syntheticDescriptor:true,kind:'formula',name:'铝棒用量公式原件',contentDigest:formulaDigest};sources.program={...program,original:clone(program),syntheticDescriptor:true,kind:'formula_program',name:'固定程序原件',contentDigest:await contentHash(program)};sources.child={...child,original:clone(child),syntheticDescriptor:true,completeNestedClosure:false,kind:'child_bom',name:'包装子清单原件',contentDigest:await contentHash(child)};
 const id=uid(),body={schemaVersion:'engineering.bom.program-bound.1',routeDraft:ref(route.head.id,route.head.version),quantityBasis:{basisQuantity:'1',basisUom:ref(sources.piece.id,sources.piece.version)},quantityPolicyRevisionId:sources.quantityPolicy.id,draftPolicyRevisionId:sources.draftPolicy.id,lines:[{clientLineKey:'L1',routeStepKey:route.head.body.steps[0].clientLineKey,materialItem:ref(sources.billet.id,sources.billet.version),uom:ref(sources.kg.id,sources.kg.version),quantityKind:'fixed',fixedQuantity:'9.300000',scrapRatio:'0.020000',componentResolution:{kind:'terminal_input',terminalPolicyRevisionId:sources.terminalPolicy.id}}]};
 const currentRoute=routeForBom(routeSession);if(currentRoute.error||stable(currentRoute)!==stable(route)||routeAuthority(routeSession).revision!==routeEpoch)return {error:'路线来源在准备用料原件期间变化，请重新核对。'};
 owners.set(id,{authority:{reader:true,author:true,revision:0},locators:new Map(),routeOwner:route.owner,routeHead:freeze(clone(route.head)),sources:freeze(clone(sources)),head:null,originals:new Map(),delivered:new Set(),pending:null,inflight:false,sequence:0});
 return {owner:id,routeOwner:route.owner,bodyText:JSON.stringify(body,null,2),businessDate:'2026-10-27',reason:'承接当前路线编制完整用料草稿',mode:'create',delivery:'known',reader:true,author:true,authorityRevision:0,source:'current',read:false,ack:false,draft:null,unknown:null,selected:null,error:'',notice:'',busy:false};
}
export const bomSessionAvailable=s=>!!owners.get(s?.owner);
export function bomSources(s){return canReadBom(s)&&owners.has(s.owner)?clone(owners.get(s.owner).sources):null;}
export function parseBomBody(s){try{return{body:JSON.parse(s.bodyText),error:''};}catch{return{body:null,error:'用料完整内容不是有效JSON，原输入保留。'};}}
function readableOriginal(o,record){const out=clone(record);const sourceAuthority=routeAuthority({owner:o.routeOwner,reader:true,author:true});if(!sourceAuthority.reader){out.routeSource=null;out.routeSourceAccess={state:'denied',reason:'路线原文当前读取权限不足；本BOM自身原输入与回执仍保留。'};}return out;}
export function bomHistory(s){const o=owners.get(s.owner);return canReadBom(s)&&o?[...o.delivered].map(k=>readableOriginal(o,o.originals.get(k))):[];}
export function bomRecord(s){const o=owners.get(s.owner);return canReadBom(s)&&o&&o.delivered.has(s.selected)?readableOriginal(o,o.originals.get(s.selected)):null;}
function selectedFormulaPair(p,line){return [[p.formula,p.program],[p.executionFormula,p.executionProgram]].find(([f,g])=>f&&g&&stable(line.formulaRevision)===stable(ref(f.id,f.version))&&stable(line.formulaProgram)===stable({id:g.id,programDigest:g.contentDigest,formulaContentDigest:f.contentDigest})&&line.formulaOutputBasis===g.outputBasis&&line.formulaBindingContractCode==='formula.binding.2')||null;}
export function bomBodyIssue(body,s,routeSession){
 const o=owners.get(s.owner);if(!o)return '用料原作者会话已结束。';
 const route=routeForBom(routeSession);if(route.error)return route.error;if(route.owner!==o.routeOwner)return '路线作者不属于当前用料事项。';
 const p=o.sources;
 if(!keys(body,['schemaVersion','routeDraft','quantityBasis','quantityPolicyRevisionId','draftPolicyRevisionId','lines'])||body.schemaVersion!=='engineering.bom.program-bound.1')return 'BOM内容规范或完整字段不符。';
 if(stable(body.routeDraft)!==stable(ref(route.head.id,route.head.version)))return '用料引用的路线不是当前准确稿头，请明确接续当前路线后逐行重核。';
 if(body.draftPolicyRevisionId!==p.draftPolicy.id||body.quantityPolicyRevisionId!==p.quantityPolicy.id)return '草稿政策与数量政策角色不符，不能换别的UUID代替。';
 if(!keys(body.quantityBasis,['basisQuantity','basisUom'])||decimal(body.quantityBasis.basisQuantity,{positive:true})===null||stable(body.quantityBasis.basisUom)!==stable(ref(p.piece.id,p.piece.version)))return '基准产量须为正定点量并引用本源支单位准确版本。';
 if(!Array.isArray(body.lines)||body.lines.length<1||body.lines.length>500)return '需要完整1至500行用料。';
 const lineKeys=body.lines.map(l=>l?.clientLineKey);if(lineKeys.some(k=>textLength(k)<1||textLength(k)>128||!k.trim())||new Set(lineKeys).size!==lineKeys.length)return '用料稳定行键不能重复或为空，最多128个字符。';
 for(const l of body.lines){
  if(!keys(l,['clientLineKey','routeStepKey','materialItem','uom','quantityKind','fixedQuantity','formulaRevision','scrapRatio','componentResolution','formulaProgram','formulaBindingContractCode','formulaOutputBasis']))return '用料行包含合同外字段。';
  if(!route.head.body.steps.some(x=>x.clientLineKey===l.routeStepKey))return '用料必须对应当前路线真实工序键，不能引用已删除工序。';
  const material=[p.billet,p.pack].find(m=>stable(ref(m.id,m.version))===stable(l.materialItem));if(!material)return '物料ID或实际版本不在当前原件内。';
  const uom=material.dimension==='mass'?p.kg:p.piece;if(stable(l.uom)!==stable(ref(uom.id,uom.version)))return '用量单位与物料量纲或版本不匹配。';
  if(decimal(l.scrapRatio,{ratio:true})===null)return '损耗率须0至1，保留六位精度，与净用量分开。';
  const formulaKeys=['formulaRevision','formulaProgram','formulaBindingContractCode','formulaOutputBasis'];
  if(l.quantityKind==='fixed'){if(decimal(l.fixedQuantity,{positive:true})===null||formulaKeys.some(k=>k in l))return '固定量须大于0，不能残留公式字段。';}
  else if(l.quantityKind==='formula'){
   if('fixedQuantity'in l||!selectedFormulaPair(p,l)||material.id!==selectedFormulaPair(p,l)[0].materialId)return '公式原版、程序摘要、输出口径或物料不匹配；不能现场编译或混用固定量。';
  }else return '请选择固定量或受控公式量。';
  const c=l.componentResolution;
  if(c?.kind==='terminal_input'){if(stable(c)!==stable({kind:'terminal_input',terminalPolicyRevisionId:p.terminalPolicy.id}))return '末级投入须引用准确政策，不能夹子清单字段。';}
  else if(c?.kind==='fixed_child_bom'){
   const expected={kind:'fixed_child_bom',childBomRevision:ref(p.child.id,p.child.version),childContentDigest:p.child.contentDigest,selectionPolicyRevisionId:p.selectionPolicy.id,conversionPolicyRevisionId:p.conversionPolicy.id};
   if(stable(c)!==stable(expected)||material.id!==p.child.materialId||l.uom.id!==p.child.basisUomId)return '固定子清单原件、选择/转换政策或单位不符。可选材料规格尚无本源，不补造。';
   if(p.child.id===o.head?.id||p.child.descendantBomRevisionIds.includes(o.head?.id))return '物料嵌套成环，不能引用自身或含本稿的子清单。';
  }else return '组件展开必须明确为末级投入或固定子清单。';
 }
 return '';
}
export function bomSessionIssue(s,routeSession){
 const o=owners.get(s.owner);if(!o)return '用料原作者会话已结束，不能借旧缓存重做。';
 const authority=observeBomAuthority(s);if(!s.reader||!s.author||!authority.reader||!authority.author)return '当前读取或BOM编制权限不足。';if(o.pending||s.unknown)return '用料原保存结果未知，只能按原身份和原请求号读取。';if(s.source!=='current')return '物料、政策或公式原件已变化，先补当前原件。';if(!s.read||!s.ack)return '请查看完整原件并确认本次全部用料。';
 const day=new Date(s.businessDate+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(s.businessDate)||!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==s.businessDate)return '业务日期不是有效日历日期。';if(textLength(s.reason)<1||textLength(s.reason)>2000||!s.reason.trim())return '本次原因须1至2000个字符。';
 const parsed=parseBomBody(s);if(parsed.error)return parsed.error;const issue=bomBodyIssue(parsed.body,s,routeSession);if(issue)return issue;
 if(s.mode==='create'&&o.head)return '本事项已有用料草稿，请保存同稿完整修订。';
 if(s.mode==='revise'&&(!s.draft||!o.head||stable(s.draft)!==stable(o.head)))return '用料当前头已变化或没有原稿，请先重核。';
 if(!['create','revise'].includes(s.mode))return '未知BOM动作。';if(o.head&&BigInt(o.head.version)>=9223372036854775807n)return '用料草稿版本已到上限。';return '';
}
export function applyBomChoice(s,lineIndex,choice){
 const o=owners.get(s.owner),parsed=parseBomBody(s);if(!o||!canReadBom(s)||!o.authority.author||!s.author||o.pending||o.inflight)return deny(s,'当前不能修改用料分支，请核权限与原待办。');if(parsed.error||!Array.isArray(parsed.body?.lines)||!parsed.body.lines[lineIndex])return deny(s,'请先修复完整用料内容。');
 const p=o.sources,b=parsed.body,l=b.lines[lineIndex];
 if(choice==='fixed'){for(const k of ['formulaRevision','formulaProgram','formulaBindingContractCode','formulaOutputBasis'])delete l[k];l.quantityKind='fixed';l.fixedQuantity='9.300000';}
 if(choice==='formula'||choice==='formula_execution'){const f=choice==='formula'?p.formula:p.executionFormula,g=choice==='formula'?p.program:p.executionProgram;delete l.fixedQuantity;l.quantityKind='formula';l.materialItem=ref(p.billet.id,p.billet.version);l.uom=ref(p.kg.id,p.kg.version);l.formulaRevision=ref(f.id,f.version);l.formulaProgram={id:g.id,programDigest:g.contentDigest,formulaContentDigest:f.contentDigest};l.formulaBindingContractCode='formula.binding.2';l.formulaOutputBasis=g.outputBasis;l.componentResolution={kind:'terminal_input',terminalPolicyRevisionId:p.terminalPolicy.id};}
 if(choice==='child'){l.materialItem=ref(p.pack.id,p.pack.version);l.uom=ref(p.piece.id,p.piece.version);l.componentResolution={kind:'fixed_child_bom',childBomRevision:ref(p.child.id,p.child.version),childContentDigest:p.child.contentDigest,selectionPolicyRevisionId:p.selectionPolicy.id,conversionPolicyRevisionId:p.conversionPolicy.id};for(const k of ['formulaRevision','formulaProgram','formulaBindingContractCode','formulaOutputBasis'])delete l[k];l.quantityKind='fixed';l.fixedQuantity='1';}
 if(choice==='terminal')l.componentResolution={kind:'terminal_input',terminalPolicyRevisionId:p.terminalPolicy.id};
 return {...s,bodyText:JSON.stringify(b,null,2),read:false,ack:false,error:'',notice:'已切换明确分支，请逐行核对并重新确认全部输入。'};
}
export function rebindBomRoute(s,routeSession){const o=owners.get(s.owner);if(!o||!canReadBom(s)||!o.authority.author||!s.author||o.pending||o.inflight)return deny(s,'当前不能变更用料来源，请核权限与原待办。');const route=routeForBom(routeSession),parsed=parseBomBody(s);if(!o||route.error||route.owner!==o.routeOwner||parsed.error)return deny(s,route.error||'没有当前同作者路线或完整用料正文。');if(!Array.isArray(parsed.body.lines)||parsed.body.lines.some(l=>!route.head.body.steps.some(t=>t.clientLineKey===l?.routeStepKey)))return deny(s,'新路线缺原用料工序，请先逐行修正，不能自动删行。');const body={...parsed.body,routeDraft:ref(route.head.id,route.head.version)};o.routeHead=freeze(clone(route.head));return {...s,bodyText:JSON.stringify(body,null,2),read:false,ack:false,error:'',notice:'已明确沿用当前路线版本，仍须重核所有工序与用料。'};}
export async function submitBom(s,routeSession){
 const issue=bomSessionIssue(s,routeSession);if(issue)return deny(s,issue);const o=owners.get(s.owner);if(o.inflight)return deny(s,'用料保存正在办理，请等原结果。');
 const frame=freeze(clone(s)),before=bomFrame(frame),priorHead=clone(o.head),authorityEpoch=o.authority.revision,routeBefore=freeze(routeForBom(routeSession)),routeEpoch=routeAuthority(routeSession).revision;
 const body=freeze(clone(parseBomBody(frame).body)),identity=identities[frame.mode],key='ENG02-BOM-'+frame.owner+'-'+(o.sequence+1);o.inflight=true;
 try{
 const digest=await contentHash(body),payload={...clone(body),...(frame.mode==='revise'?{draft:ref(priorHead.id,priorHead.version),contentDigest:priorHead.digest}:{})},business={businessDate:frame.businessDate,reason:frame.reason,payload};
 const pureBusiness={schemaVersion:'chain436-business.1',tenantId:routeBefore.tenantId,actorId:routeBefore.actorId,entryCode:identity.command,wireVersion:'u22-sales-engineering-plan.design.1',business,captureDependentProofsAllowed:false};
 const input=freeze({identity:clone(identity),pureBusiness,logicalBusiness509:{schemaVersion:'mes.logical-business.design.509.1',actionVariantKey:identity.av,commandCode:identity.command,business:pureBusiness},logical:{schemaVersion:'mes.logical-replay.design.428.1',actionVariantKey:identity.av,commandCode:identity.command,business:pureBusiness,idempotencyKey:key},nativeRequest:{schemaVersion:'u22-chain436-native.design.1.native464',idempotencyKey:key,...business}});
 const requestDigest=await contentHash({logical:input.logicalBusiness509,idempotencyKey:key}),again=bomSessionIssue(s,routeSession);if(again)return deny(s,again);
 const currentRoute=routeForBom(routeSession);if(bomFrame(s)!==before||stable(o.head)!==stable(priorHead)||o.authority.revision!==authorityEpoch||currentRoute.error||stable(currentRoute)!==stable(routeBefore)||routeAuthority(routeSession).revision!==routeEpoch)return deny(s,'保存期间完整用料输入、当前头、路线来源或权限观察变化，未保存；请重新核对。');
 const id=priorHead?.id||uid(),version=priorHead?String(BigInt(priorHead.version)+1n):'1',revision=uid(),head={id,version,revision,digest,body:clone(body)},result={draftId:id,draftVersion:version,state:'draft',draftRevisionId:revision,contentDigest:digest,bodyContractCode:'engineering.bom.program-bound.1',bomStructureKind:'fixed_nested'};
 const response={schemaVersion:'u22-chain436-native.design.1.native464',status:'completed',receipt:{receiptId:uid(),commandCode:identity.command,idempotencyKey:key,resultKind:'draft',completedAt:new Date().toISOString(),replayed:false,affectedObjects:[{objectType:'domain_draft',objectId:id,version}]},result};
 const stagedRows=stageNativeDraftRows({role:'bom',input,head,priorHead,priorRows:o.rowRecord||null,completedAt:response.receipt.completedAt});if(!stagedRows.ok)return deny(s,'本次用料原行准备未完成，原稿未变：'+stagedRows.state);
 const locator=freeze({key,identity:clone(identity),requestDigest}),original=freeze({physicalRows:stagedRows.rows,input:clone(input),nativeResponse:clone(response),priorHead,routeSource:clone(routeBefore.head),head:clone(head),sequence:++o.sequence});o.rowRecord=stagedRows.rows;o.head=freeze(clone(head));o.originals.set(key,original);o.locators.set(key,locator);
 if(frame.delivery==='unknown'){o.pending=key;return {...clone(frame),unknown:clone(locator),read:false,ack:false,error:'',notice:'用料草稿已保存一次，结果投递未知。保原请求号，不能换键重做。'};}
 o.delivered.add(key);return {...clone(frame),draft:clone(head),mode:'revise',selected:key,read:false,ack:false,error:'',notice:'用料草稿第'+version+'版已保存；仍未审核、发布、发料或生产耗用。'};
 }finally{o.inflight=false;}
}
export function pendingBomAttempt(s){const o=owners.get(s.owner);return o&&canReadBom(s)&&o.pending?clone(o.locators.get(o.pending)):null;}
export function readBomOriginal(s){
 const o=owners.get(s.owner);if(!o)return deny(s,'用料原作者会话已结束。');if(!canReadBom(s))return deny(s,'当前无读取权限，保原请求号和原记录。');
 const key=s.unknown?.key,expected=o.locators.get(key);
 if(o.pending&&(key!==o.pending||stable(s.unknown)!==stable(o.locators.get(o.pending))))return {...deny(s,'当前未知定位与私有原尝试不符，保当前真实原请求号。'),unknown:clone(o.locators.get(o.pending))};
 if(!key||!expected||stable(s.unknown)!==stable(expected)||(!o.pending&&!o.delivered.has(key)))return deny(s,'没有本会话完整原输入匹配的用料未知原请求号。');
 const r=o.originals.get(key);if(!r)return deny(s,'原结果缺失，继续待核不授权重做。');if(o.pending===key)o.pending=null;o.delivered.add(key);const current=stable(o.head)===stable(r.head);
 return {...s,unknown:null,...(current?{draft:clone(r.head),mode:'revise',bodyText:JSON.stringify(r.head.body,null,2)}:{}),selected:key,read:false,ack:false,error:'',notice:current?'已读取用料原结果，未重新保存或推进版本。':'只登记原用料历史，不覆盖今天的当前头。'};
}

// Exact, local explanation of these explicit synthetic programs. No formula
// execution/evaluation entity, target receipt, release or rounding is produced.
const gcd=(a,b)=>{a=a<0n?-a:a;while(b){[a,b]=[b,a%b];}return a;};
const fraction=(n,d)=>{const g=gcd(n,d);return {numerator:String(n/g),denominator:String(d/g)};};
const exactText=({numerator,denominator})=>{let n=BigInt(numerator),d=BigInt(denominator),rest=d;for(const factor of [2n,5n])while(rest%factor===0n)rest/=factor;if(rest!==1n)return numerator+'/'+denominator;const whole=n/d;let rem=n%d,digits='';while(rem){rem*=10n;digits+=String(rem/d);rem%=d;}return String(whole)+(digits?'.'+digits:'');};
export function explainBomFormulaBasis(s,lineIndex,requestedQuantity){
 const o=owners.get(s.owner);if(!o||!canReadBom(s))return {error:'当前不能读取用料公式资料。'};
 const parsed=parseBomBody(s),body=parsed.body,l=body?.lines?.[lineIndex],pair=l?.quantityKind==='formula'?selectedFormulaPair(o.sources,l):null;
 if(!pair||'fixedQuantity'in l)return {error:'请选择有完整配对原件的公式，不能只改口径标签。'};
 const [f,g]=pair,p=o.sources;if(stable(l.materialItem)!==stable(ref(f.materialId,p.billet.version))||stable(l.uom)!==stable(ref(p.kg.id,p.kg.version))||stable(body.quantityBasis?.basisUom)!==stable(ref(p.piece.id,p.piece.version)))return {error:'口径说明的物料或单位来源不符。'};
 const basis=decimal(body.quantityBasis?.basisQuantity,{positive:true}),q=decimal(requestedQuantity,{positive:true}),coefficient=decimal(g.original.instructionSet[0].factor,{positive:true});
 if(basis===null||q===null||coefficient===null)return {error:'说明用基准和本节点请求量均须为正定点量，最多六位小数。'};
 const scale=1000000n,programOutput=g.outputBasis==='per_basis'?fraction(coefficient*basis,scale*scale):fraction(coefficient*q,scale*scale),nodeNetTotal=fraction(coefficient*q,scale*scale),wrongDoubleScaling=fraction(coefficient*q*q,scale*scale*basis);
 return {scope:'synthetic_basis_explanation_only',formulaOutputBasis:g.outputBasis,requestedQuantity,basisQuantity:body.quantityBasis.basisQuantity,programId:g.id,programContentDigest:g.contentDigest,programOutput:{...programOutput,text:exactText(programOutput)},nodeNetTotal:{...nodeNetTotal,text:exactText(nodeNetTotal)},wrongDoubleScaling:{...wrongDoubleScaling,text:exactText(wrongDoubleScaling)},unit:'千克',rounding:'none',note:'只解释这组指定合成程序的口径，不生成正式evaluation、报告或需求计算回执；尚未套损耗和子清单。'};
}


export function readBomMaterial(s,{revisionId=null}={}){
 const o=owners.get(s?.owner);if(!o)return freeze({state:'owner_ended',current:null,fixed:null,records:[]});
 if(!canReadBom(s))return freeze({state:'denied',current:null,fixed:null,records:[]});
 const records=[...o.delivered].map(k=>readableOriginal(o,o.originals.get(k))),fixed=revisionId?records.find(r=>r.head.revision===revisionId)||null:null;
 const current=!o.pending&&o.head&&records.find(r=>r.head.revision===o.head.revision)||null;
 const route=readRouteMaterial({owner:o.routeOwner,reader:true,author:true});
 return freeze(clone({state:o.pending?'pending_original':current?'current_received':'unsaved',owner:s.owner,authority:bomAuthority(s),routeOwner:o.routeOwner,routeAccess:route.state,cohort:route.cohort||null,pending:o.pending?o.locators.get(o.pending):null,current,fixed,records,latestReceived:records.at(-1)||null}));
}

export function captureLocalBomMaterialFence(session,expectedDraftId=null){const mask=captureEngineeringSessionReadMask(session);if(!mask)return null;const id=session.owner,o=owners.get(id);if(!o||!o.authority.reader||expectedDraftId&&!([...o.originals.values()].some(r=>r.head.id===expectedDraftId)))return null;const local=captureEngineeringPassiveState(o),route=captureLocalRouteMaterialFence({owner:o.routeOwner},o.routeHead.id);if(!route)return null;return ()=>mask()&&owners.get(id)===o&&local()&&route();}
