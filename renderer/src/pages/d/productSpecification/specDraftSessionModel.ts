// @ts-nocheck — 视觉稿域级移植（八十四节）
import {stageNativeDraftRows} from '../engineeringBundle/nativeDraftRowWriter';
import {readProfilePublication} from '../parameterProfiles/profileModel';
import {isCalendarDate} from '../../../components/visualShared/calendarTime';
import catalog from './specContractCatalog.json' with {type:'json'};

const clone=x=>structuredClone(x),uid=()=>crypto.randomUUID();
function freeze(v){if(v&&typeof v==='object'){Object.freeze(v);Object.values(v).forEach(freeze);}return v;}
export const specDraftIdentities=freeze(Object.fromEntries(Object.entries(catalog.identities).map(([a,x])=>[a,{unit:x.unit,av:x.av,command:x.command}])));
export const specCanonical=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(specCanonical).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+specCanonical(v[k])).join(',')+'}';
export async function specHash(v){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(specCanonical(v))))].map(x=>x.toString(16).padStart(2,'0')).join('');}
const owners=new Map(),same=(a,b)=>specCanonical(a)===specCanonical(b),deny=(s,error)=>({...s,error,notice:''});
const length=v=>typeof v==='string'?[...v].length:-1;
const keys=(v,allowed)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>allowed.includes(k));
export function specDecimal(v,signed=false){if(typeof v!=='string'||!(signed?/^-?(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/:/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/).test(v))return null;const negative=v.startsWith('-'),[a,b='']=v.replace(/^-/,'').split('.');return (negative?-1n:1n)*(BigInt(a)*1000000n+BigInt(b.padEnd(6,'0')));}
const readable=s=>!!owners.get(s?.owner)?.authority.reader;
const inputFrame=s=>specCanonical(Object.fromEntries(['owner','kind','bodyText','businessDate','reason','delivery','mode','draft'].map(k=>[k,s[k]])));
const currentInput=(s,o)=>s.inputRevision===o.inputRevision&&inputFrame(s)===o.currentInputFrame;
function clearPreparation(o){o.preparation=null;o.preparationRevision++;}
function syncInput(s,o,force=false){const next=inputFrame(s);if(force||next!==o.currentInputFrame){o.inputRevision++;o.currentInputFrame=next;}clearPreparation(o);return {...s,inputRevision:o.inputRevision,read:false,ack:false};}
export function specDraftAvailable(s){return owners.has(s?.owner);}
export function specDraftAuthority(s){return clone(owners.get(s?.owner)?.authority||{reader:false,author:false,revision:null});}
export function specDraftSource(s){return clone(owners.get(s?.owner)?.source||{state:'missing',revision:null});}
export function setSpecDraftAuthority(s,patch){const o=owners.get(s?.owner);if(!o)return deny(s,'规格原作者会话已结束。');for(const k of ['reader','author'])if(typeof patch[k]==='boolean')o.authority[k]=patch[k];o.authority.revision++;clearPreparation(o);return {...s,authorityRevision:o.authority.revision,read:false,ack:false,error:'',notice:'当前合成读取/编制观察已更新，不授正式权限。'};}
export function setSpecDraftSource(s,state){const o=owners.get(s?.owner);if(!o||!['current','stale'].includes(state))return deny(s,'没有可更新的本会话来源。');o.source={state,revision:o.source.revision+1};clearPreparation(o);return {...s,sourceRevision:o.source.revision,read:false,ack:false,error:'',notice:state==='current'?'本案例原件重新核到一致。':'来源已变化，先补当前原件，原稿与原结果保留。'};}
// 单位只从真库取：GET page/spec-masters 的 uom（云端点 cloud/server/src/page/spec-masters.page.ts，
// 已过滤 LEGACY_DEFAULT_*）。2026-12-12 实测 mes_911_ddl_probe.uom 53 行 / 租户 1111…-1：
//   dimension 分布 count 41 / mass 8 / length 2（米、平方米）/ volume 1 / time 1，
//   like '%微米%' 或 code='um' = 0 行，dimension='temperature_delta' = 0 行。
// 两条 numeric 定义（涂层厚度 / 工艺温差）对单位的需求在真库无对应行 —— 按卡定口径
// 「找不到对应单位不创建该定义，不造」：不生成假单位对象，也不拿「米」顶替「微米」（量级差 1e6）。
// 定义量程 0–80 / ±500 仍是设计常量（真库 engineering_parameter_definition 0 行，无量程来源），
// 只在单位存在时沿用；已登记为观察项，不在此卡造量程表。
const SPEC_MASTERS_API='/api/tnet/page/spec-masters';
const UNIT_CODE_FOR_DEFINITION=Object.freeze({COATING_UM:'um',TEMPERATURE_DELTA:'temperature_delta'});
async function readSpecMasterUoms(){
 const response=await fetch(SPEC_MASTERS_API+'?pageSize=1',{headers:{accept:'application/json'}});
 if(!response.ok)throw new Error('规格主档服务不可用（HTTP '+response.status+'），不能建立规格草稿会话。');
 const payload=await response.json();
 const rows=Array.isArray(payload?.uoms)?payload.uoms:[];
 const uoms=rows.filter(row=>row&&typeof row.id==='string'&&row.id&&typeof row.code==='string'&&row.code);
 if(!uoms.length)throw new Error('规格主档没有返回可用单位（uom），不能建立规格草稿会话。');
 return uoms;
}
export async function initialSpecDraftSession(kind='metal'){return createSpecDraftSession(kind);}
async function createSpecDraftSession(kind='metal',tenantId=uid()){
 if(!['metal','minimal'].includes(kind))throw new Error('没有此规格业务数据。');
 const uoms=await readSpecMasterUoms(),uomByCode=new Map(uoms.map(u=>[u.code,u]));
 const coatingUom=uomByCode.get(UNIT_CODE_FOR_DEFINITION.COATING_UM)||null,deltaUom=uomByCode.get(UNIT_CODE_FOR_DEFINITION.TEMPERATURE_DELTA)||null;
 const units=[coatingUom,deltaUom].filter(Boolean).map(u=>({id:u.id,code:u.code,name:u.name,dimension:u.dimension}));
 const actorId=uid(),spec={id:uid(),expectedVersion:'9007199254740993',itemId:uid(),customerId:uid(),caseKind:kind};
 const definitions=kind==='metal'?[
  ...(coatingUom?[{id:uid(),revisionId:uid(),code:'COATING_UM',name:'涂层厚度',valueType:'numeric',storageValueKind:'numeric',scopeKind:'spec',uomId:coatingUom.id,min:'0',max:'80'}]:[]),
  {id:uid(),revisionId:uid(),code:'SURFACE_COLOR',name:'表面颜色',valueType:'enum',storageValueKind:'text',scopeKind:'spec',allowedValues:['本色','黑色']},
  {id:uid(),revisionId:uid(),code:'TRACE_REQUIRED',name:'需要追溯标识',valueType:'boolean',storageValueKind:'boolean',scopeKind:'spec'},
  {id:uid(),revisionId:uid(),code:'APPEARANCE',name:'外观说明',valueType:'text',storageValueKind:'text',scopeKind:'spec'},
  ...(deltaUom?[{id:uid(),revisionId:uid(),code:'TEMPERATURE_DELTA',name:'工艺温差',valueType:'numeric',storageValueKind:'numeric',scopeKind:'spec',uomId:deltaUom.id,min:'-500',max:'500'}]:[]),
 ]:[];
 const drawings=kind==='metal'?[{id:uid(),name:'本案例图纸说明',origin:'合成说明，不是真实文件/检疫或客户确认',content:{sheet:'主尺寸',lengthMm:'',lengthToleranceMm:'',note:'本页没有接图纸原件，尺寸要人工按原件填写'}}]:[];
 const profile={requiredBuiltinFieldCodes:kind==='metal'?['alloyGrade','temper','lengthMm']:[],requiredDefinitionRevisionIds:definitions.slice(0,2).map(d=>d.revisionId),optionalDefinitionRevisionIds:definitions.slice(2).map(d=>d.revisionId),requireDrawing:kind==='metal',requireCustomerConfirmation:false};
 const sources={
  spec:{name:'本案例规格稳定身份与当前观察',original:spec},
  units:{name:'本案例参数单位',original:units},
  definitions:{name:'本案例完整固定参数定义',original:definitions},
  drawings:{name:'本案例图纸说明集合',original:drawings},
  draftPolicy:{name:'本案例草稿结构政策样张',original:{id:uid(),tenantId,family:'engineering.spec',scope:'synthetic_only'}},
  specPolicy:{name:kind==='metal'?'金属规格需求政策样张':'非金属最小需求政策样张',original:{id:uid(),tenantId,scope:{specId:spec.id,specVersion:spec.expectedVersion,itemId:spec.itemId,customerId:spec.customerId,purpose:'engineering_spec_revision'},parameters:profile,localSemanticChecks:{coatingBuiltinMatchesTyped:true},dictionaries:{alloyGrades:['6063'],tempers:['T5'],surfaceCodes:['AA'],colorCodes:['本色','黑色']}}},
 };
 for(const value of Object.values(sources)){value.origin='独立指定原件，不是企业发布政策或可信137源';value.digest=await specHash(value.original);}
 const body={spec:{id:spec.id,expectedVersion:spec.expectedVersion},parameters:definitions.map((d,i)=>({definitionId:d.id,definitionRevisionId:d.revisionId,valueKind:d.storageValueKind,...(d.valueType==='numeric'?{numberValue:'',uomId:d.uomId}:d.valueType==='boolean'?{booleanValue:false}:{textValue:d.valueType==='enum'?'本色':''})})),drawingRevisionIds:drawings.map(d=>d.id),draftPolicyRevisionId:sources.draftPolicy.original.id,engineeringSpecPolicyRevisionId:sources.specPolicy.original.id,...(kind==='metal'?{alloyGrade:'',temper:'',surfaceCode:'',colorCode:'',lengthMm:'',lengthToleranceMm:'',linearMassKgM:'',pieceMassKg:'',coatingUm:''}:{})};
 const owner=uid(),state={owner,kind,bodyText:JSON.stringify(body,null,2),businessDate:'2026-10-27',reason:kind==='metal'?'按本案例完整固定定义与图纸说明编技术规格草稿':'按本案例明确最小需求编技术规格草稿',draft:null,mode:'create',delivery:'known',read:false,ack:false,inputRevision:0,authorityRevision:0,sourceRevision:0,unknown:null,selected:null,busy:false,error:'',notice:''};
 owners.set(owner,{tenantId,actorId,kind,sources:freeze(clone(sources)),head:null,sequence:0,pending:null,inflight:false,inputRevision:0,currentInputFrame:inputFrame(state),preparation:null,preparationRevision:0,authority:{reader:true,author:true,revision:0},source:{state:'current',revision:0},originals:new Map(),delivered:new Set()});
 return state;
}
export function specDraftSources(s){return readable(s)?clone(owners.get(s.owner).sources):null;}
export function parseSpecDraftBody(s){try{return {body:JSON.parse(s.bodyText),error:''};}catch{return {body:null,error:'规格完整正文不是有效JSON，原输入保留。'};}}
export function updateSpecDraftInput(s,patch){const o=owners.get(s?.owner);if(!o||!readable(s)||!o.authority.author||o.pending||o.inflight)return deny(s,'当前不能修改规格输入，先核权限和原待办。');if(!currentInput(s,o))return deny(s,'输入已被后继编辑替代，请回当前准备代次。');if(!keys(patch,['bodyText','businessDate','reason','delivery']))return deny(s,'编辑入口不能更改作者、权限或当前头。');if(!Object.keys(patch).some(k=>patch[k]!==s[k]))return s;return syncInput({...s,...patch,error:'',notice:''},o,true);}
export function markSpecDraftSourcesRead(s){const o=owners.get(s?.owner);if(!o||!readable(s)||o.pending||o.inflight||!currentInput(s,o))return deny(s,'当前不能准备新确认，先核当前输入与原待办。');o.preparation={inputRevision:o.inputRevision,authorityRevision:o.authority.revision,sourceRevision:o.source.revision,read:true,ack:false};o.preparationRevision++;return {...s,read:true,ack:false,error:'',notice:''};}
export function confirmSpecDraftInput(s,ack){const o=owners.get(s?.owner);if(!o||!readable(s)||!o.authority.author||!currentInput(s,o))return deny(s,'当前不能确认这份规格输入。');if(ack===false){if(o.preparation)o.preparation.ack=false;o.preparationRevision++;return {...s,ack:false};}const p=o.preparation;if(ack!==true||o.pending||o.inflight||o.source.state!=='current'||!p?.read||p.inputRevision!==o.inputRevision||p.authorityRevision!==o.authority.revision||p.sourceRevision!==o.source.revision)return deny(s,'先按当前准备代次重新阅读原件，再确认完整输入。');p.ack=true;o.preparationRevision++;return {...s,read:true,ack:true,error:'',notice:''};}
export function specDraftBodyIssue(b,s){
 const o=owners.get(s?.owner);if(!o||!readable(s))return '当前不能读取本规格原件。';const p=o.sources,profile=p.specPolicy.original.parameters;
 if(!keys(b,['spec','alloyGrade','temper','surfaceCode','colorCode','lengthMm','lengthToleranceMm','linearMassKgM','pieceMassKg','coatingUm','hardnessRequirement','piecesPerPack','parameters','drawingRevisionIds','draftPolicyRevisionId','engineeringSpecPolicyRevisionId']))return '规格正文含未登记字段或不是对象。';
 if(!same(b.spec,{id:p.spec.original.id,expectedVersion:p.spec.original.expectedVersion}))return '规格稳定身份或当前版本不符，不能用另一案例或JS数值替换。';
 if(b.draftPolicyRevisionId!==p.draftPolicy.original.id||b.engineeringSpecPolicyRevisionId!==p.specPolicy.original.id)return '草稿结构政策与规格需求政策角色不符，不能自行挑宽松政策。';
 for(const key of profile.requiredBuiltinFieldCodes)if(!(key in b))return '本案例政策要求填写 '+key+'，不能省略。';
 for(const key of ['alloyGrade','temper','surfaceCode','colorCode','hardnessRequirement'])if(key in b&&(length(b[key])<1||length(b[key])>(key==='hardnessRequirement'?2000:64)||!b[key].trim()))return '内置文本字段须为非空受限长度文本，空白请明确省略可选字段。';
 for(const [field,dictionary]of Object.entries({alloyGrade:'alloyGrades',temper:'tempers',surfaceCode:'surfaceCodes',colorCode:'colorCodes'}))if(field in b&&!p.specPolicy.original.dictionaries[dictionary].includes(b[field]))return '字段 '+field+' 尚无本案例对应字典原件。';
 for(const key of ['lengthMm','lengthToleranceMm','linearMassKgM','pieceMassKg','coatingUm'])if(key in b){const value=specDecimal(b[key]);if(value===null||(key==='lengthMm'?value<=0n:value<0n))return '长度须正，公差/重量/涂层可为明确非负量，保最多六位小数；未知不能补零。';}
 if('piecesPerPack'in b&&(!Number.isInteger(b.piecesPerPack)||b.piecesPerPack<1||b.piecesPerPack>2147483647))return '每包件数须为正32位整数，不当重量。';
 if(!Array.isArray(b.parameters)||b.parameters.length>500||!Array.isArray(b.drawingRevisionIds)||b.drawingRevisionIds.length>500)return '参数及图纸需完整数组，最多500项。';
 if(new Set(b.drawingRevisionIds).size!==b.drawingRevisionIds.length||b.drawingRevisionIds.some(id=>!p.drawings.original.some(d=>d.id===id)))return '图纸引用重复或不属于本案例指定说明集合，不能造新UUID当文件。';
 if(profile.requireDrawing&&!b.drawingRevisionIds.length)return '本案例政策要求图纸说明，不得用空集合冒完整。';
 const seen=new Set();
 for(const value of b.parameters){
  if(!keys(value,['definitionId','definitionRevisionId','valueKind','numberValue','uomId','textValue','booleanValue']))return '参数结构含未登记字段。';
  const d=p.definitions.original.find(x=>x.id===value.definitionId);
  if(!d||d.revisionId!==value.definitionRevisionId||d.scopeKind!=='spec'||seen.has(d.id))return '参数定义/固定修订/规格作用域不符或重复，不能按当前头猜类型。';seen.add(d.id);
  if(![...profile.requiredDefinitionRevisionIds,...profile.optionalDefinitionRevisionIds].includes(d.revisionId)||value.valueKind!==d.storageValueKind)return '参数不在本案例政策的固定定义集合，或值类型不符。';
  const typed=Object.keys(value).filter(k=>['numberValue','uomId','textValue','booleanValue'].includes(k)).sort().join(',');
  if(d.valueType==='numeric'){
   const number=specDecimal(value.numberValue,true);
   if(typed!=='numberValue,uomId'||value.uomId!==d.uomId||number===null||number<specDecimal(d.min,true)||number>specDecimal(d.max,true))return '数值参数须固定单位、范围与精确值；有意义负温差可保留，不能混入文本或布尔值。';
   if(d.code==='COATING_UM'&&'coatingUm'in b&&number!==specDecimal(b.coatingUm))return '同义涂层字段与固定参数值不一致，请重核原件。';
  }else if(d.valueType==='boolean'){if(typed!=='booleanValue'||typeof value.booleanValue!=='boolean')return '布尔参数须恰为true或false；false不是未知。';}
  else if(typed!=='textValue'||length(value.textValue)<1||length(value.textValue)>2000||(d.valueType==='enum'&&!d.allowedValues.includes(value.textValue)))return '文本/枚举须符合固定定义与准用值，不能夹数值或单位。';
 }
 if(profile.requiredDefinitionRevisionIds.some(id=>!b.parameters.some(p=>p.definitionRevisionId===id)))return '本案例必需固定参数尚未齐，不能靠隐藏参数通过。';
 return '';
}
export function setSpecDraftParameterEnabled(s,id,enabled){const sources=specDraftSources(s),parsed=parseSpecDraftBody(s);if(!sources||parsed.error||!Array.isArray(parsed.body?.parameters))return deny(s,'先修复完整规格正文。');const d=sources.definitions.original.find(x=>x.id===id);if(!d||typeof enabled!=='boolean')return deny(s,'未知参数定义。');if(!enabled&&sources.specPolicy.original.parameters.requiredDefinitionRevisionIds.includes(d.revisionId))return deny(s,'本案例政策要求该参数，不能取消。');const body=parsed.body;body.parameters=body.parameters.filter(x=>x.definitionId!==id);if(enabled)body.parameters.push({definitionId:d.id,definitionRevisionId:d.revisionId,valueKind:d.storageValueKind,...(d.valueType==='numeric'?{numberValue:'',uomId:d.uomId}:d.valueType==='boolean'?{}:{textValue:''})});return updateSpecDraftInput(s,{bodyText:JSON.stringify(body,null,2)});}
export function specDraftSessionIssue(s){
 const o=owners.get(s?.owner);if(!o)return '规格原作者会话已结束，旧缓存不能自签恢复。';if(!o.authority.reader||!o.authority.author)return '当前读取或规格编制权限不足。';if(o.pending||s.unknown)return '原结果未知，只能按私有原身份和原请求号读取。';if(o.source.state!=='current')return '当前规格/定义/政策或图纸来源待核。';
 if(s.kind!==o.kind)return '当前案例身份与原作者不符。';
 if(s.authorityRevision!==o.authority.revision||s.sourceRevision!==o.source.revision)return '权限或来源观察已变，回当前界面重新核对。';if(!currentInput(s,o))return '旧输入准备代次已失效，不能沿旧确认保存。';const p=o.preparation;if(s.read!==true||s.ack!==true||!p?.read||!p.ack||p.inputRevision!==o.inputRevision||p.authorityRevision!==o.authority.revision||p.sourceRevision!==o.source.revision)return '先查看全部原件并确认当前完整输入；不代独立批准。';if(!isCalendarDate(s.businessDate)||length(s.reason)<1||length(s.reason)>2000||!s.reason.trim())return '业务日或原因不符，原因须1至2000字符。';
 const parsed=parseSpecDraftBody(s);if(parsed.error)return parsed.error;const issue=specDraftBodyIssue(parsed.body,s);if(issue)return issue;
 if(s.mode==='create'&&o.head)return '本事项已有稿，请完整修订同稿。';if(s.mode==='revise'&&(!o.head||!same(s.draft,o.head)))return '当前稿头已变化或没有原稿，先核原结果。';if(!['create','revise'].includes(s.mode)||!['known','unknown'].includes(s.delivery))return '未知动作或投递场景。';if(o.head&&BigInt(o.head.version)>=9223372036854775807n)return '草稿版本已到上限。';return '';
}
export async function submitSpecDraft(s){
 const issue=specDraftSessionIssue(s);if(issue)return deny(s,issue);const o=owners.get(s.owner);if(o.inflight)return deny(s,'原保存正在办理，请等待原结果。');
 const snapshot=freeze(clone(s)),before=specCanonical(snapshot),priorHead=clone(o.head),body=freeze(parseSpecDraftBody(snapshot).body),authorityRevision=o.authority.revision,sourceRevision=o.source.revision,inputRevision=o.inputRevision,preparationRevision=o.preparationRevision,identity=specDraftIdentities[snapshot.mode],key='ENG01-SPEC-'+s.owner+'-'+(o.sequence+1);o.inflight=true;
 try{
  const digest=await specHash(body),business={businessDate:snapshot.businessDate,reason:snapshot.reason,payload:{...clone(body),...(snapshot.mode==='revise'?{draft:{id:priorHead.id,expectedVersion:priorHead.version},contentDigest:priorHead.digest}:{})}};
  const pureBusiness={schemaVersion:'chain436-business.1',tenantId:o.tenantId,actorId:o.actorId,entryCode:identity.command,wireVersion:'u22-sales-engineering-plan.design.1',business,captureDependentProofsAllowed:false};
  const logicalBusiness509={schemaVersion:'mes.logical-business.design.509.1',actionVariantKey:identity.av,commandCode:identity.command,business:clone(pureBusiness)};
  const input=freeze({identity:clone(identity),pureBusiness:clone(pureBusiness),logicalBusiness509,logicalReplay428:{schemaVersion:'mes.logical-replay.design.428.1',actionVariantKey:identity.av,commandCode:identity.command,business:clone(pureBusiness),idempotencyKey:key},nativeRequest:{schemaVersion:'u22-chain436-native.design.1.native464',idempotencyKey:key,...clone(business)}});
  const requestDigest=await specHash({logical:logicalBusiness509,idempotencyKey:key}),again=specDraftSessionIssue(s);if(again)return deny(s,again);
  if(specCanonical(s)!==before||!same(o.head,priorHead)||o.authority.revision!==authorityRevision||o.source.revision!==sourceRevision||o.inputRevision!==inputRevision||o.preparationRevision!==preparationRevision)return deny(s,'保存等待期完整输入、当前头、权限或来源变化，未保存，请重新核。');
  const id=priorHead?.id||uid(),version=priorHead?String(BigInt(priorHead.version)+1n):'1',revision=uid(),head=freeze({id,version,revision,digest,body:clone(body)});
  const response=freeze({status:'completed',receipt:{receiptId:uid(),commandCode:identity.command,idempotencyKey:key,resultKind:'draft',completedAt:new Date().toISOString(),replayed:false,affectedObjects:[{objectType:'domain_draft',objectId:id,revisionRef:{kind:'cas',committedVersion:version}}]},result:{draftId:id,draftVersion:version,draftRevisionId:revision,contentDigest:digest,engineeringSpecPolicyRevisionId:body.engineeringSpecPolicyRevisionId,state:'draft'}});
  const locator=freeze({identity:clone(identity),key,requestDigest,logicalSchemaVersion:'mes.logical-business.design.509.1',logicalSchemaUri:'urn:mrpmes:boundary509:logical-'+identity.av});
  const stagedRows=stageNativeDraftRows({role:'spec',input,head,priorHead,priorRows:o.rowRecord||null,completedAt:response.receipt.completedAt});if(!stagedRows.ok)return deny(s,'本次原行准备未完成，原稿未变：'+stagedRows.state);
  const original=freeze({physicalRows:stagedRows.rows,scope:'synthetic_local_inner_spec_draft_only',input:clone(input),nativeResponse:clone(response),sourceSnapshot:clone(o.sources),observedSource:clone(o.source),priorHead,head:clone(head),locator:clone(locator),sequence:o.sequence+1});
  o.rowRecord=stagedRows.rows;o.head=head;o.sequence++;o.originals.set(key,original);
  if(snapshot.delivery==='unknown'){o.pending=locator;return syncInput({...clone(snapshot),unknown:clone(locator),error:'',notice:'本地规格稿已保存一次，结果投递未知。保原身份和原请求号，只读原结果。'},o);}
  o.delivered.add(key);return syncInput({...clone(snapshot),draft:clone(head),mode:'revise',selected:key,error:'',notice:'规格草稿第'+version+'版已保存，未产生正式技术版、客户确认或整包发布。'},o);
 }finally{o.inflight=false;}
}
export function pendingSpecDraftAttempt(s){return readable(s)?clone(owners.get(s.owner).pending):null;}
export function readSpecDraftOriginal(s){
 const o=owners.get(s?.owner);if(!o||!readable(s))return deny(s,'当前不能读取规格原结果；原输入与原请求号保留。');const expected=o.pending||o.originals.get(s.unknown?.key)?.locator;
 if(!expected||!same(expected,s.unknown))return {...deny(s,'原身份、键、摘要或Schema描述不匹配，保真实私有待查定位。'),...(o.pending?{unknown:clone(o.pending)}:{})};
 const r=o.originals.get(expected.key);if(!r||(!o.pending&&!o.delivered.has(expected.key)))return deny(s,'原结果尚不可读，不授权重做。');o.delivered.add(expected.key);if(o.pending?.key===expected.key)o.pending=null;const current=same(o.head,r.head);
 const next={...s,unknown:null,...(current?{draft:clone(r.head),bodyText:JSON.stringify(r.head.body,null,2),mode:'revise'}:{}),selected:expected.key,read:false,ack:false,error:'',notice:current?'已读规格原保存结果，未再次保存或推进版本。':'只查看原历史，不覆盖当前稿头。'};
 return current?syncInput(next,o):next;
}
export function specDraftHistory(s){const o=owners.get(s?.owner);return readable(s)?[...o.delivered].map(k=>clone(o.originals.get(k))):[];}
export function specDraftRecord(s){const o=owners.get(s?.owner);return readable(s)&&o.delivered.has(s.selected)?clone(o.originals.get(s.selected)):null;}

// Local capability registry: a copied object or caller-supplied read function is
// not an engineering source. This adds no owner and performs no business write.
const engineeringReaders=new WeakMap();
export function createSpecEngineeringReader(s){
 const o=owners.get(s?.owner);
 if(!o||!o.authority.reader)return null;
 const handle=Object.freeze({kind:'local_spec_private_reader'});
 engineeringReaders.set(handle,s.owner);
 return handle;
}
export function readSpecEngineeringSource(handle,{revisionId=null}={}){
 const ownerId=handle&&engineeringReaders.get(handle),o=ownerId&&owners.get(ownerId);
 if(!o)return freeze({state:'missing_owner_or_reader',head:null,record:null});
 if(!o.authority.reader)return freeze({state:'denied',head:null,record:null});
 const observation={authorityRevision:o.authority.revision,sourceRevision:o.source.revision,sourceState:o.source.state};
 const common={owner:ownerId,tenantId:o.tenantId,actorId:o.actorId,itemId:o.sources.spec.original.itemId,customerId:o.sources.spec.original.customerId,specId:o.sources.spec.original.id,specObservedVersion:o.sources.spec.original.expectedVersion,observation};
 if(revisionId!==null){
  const record=[...o.delivered].map(k=>o.originals.get(k)).find(r=>r.head.revision===revisionId);
  return freeze(clone({...common,state:record?'fixed_received':'not_received',head:record?.head||null,record:record||null,pending:!!o.pending}));
 }
 if(o.pending)return freeze(clone({...common,state:'pending_original',head:null,record:null}));
 if(o.source.state!=='current')return freeze(clone({...common,state:'source_changed',head:null,record:null}));
 if(!o.head)return freeze(clone({...common,state:'unsaved',head:null,record:null}));
 const record=[...o.delivered].map(k=>o.originals.get(k)).find(r=>r.head.revision===o.head.revision);
 if(!record)return freeze(clone({...common,state:'not_received',head:null,record:null}));
 return freeze(clone({...common,state:'current_received',head:o.head,record,sources:o.sources}));
}

// Read-only private source stamp for atomic downstream commits. This neither
// grants a write nor replaces a fresh read of the source or its permission.
export function captureSpecEngineeringSourceFence(handle){
 const ownerId=engineeringReaders.get(handle),o=ownerId&&owners.get(ownerId);if(!o||!o.authority.reader)return null;
 const authority=o.authority,authorityRevision=authority.revision,reader=authority.reader,author=authority.author,source=o.source,sourceRevision=source.revision,sourceState=source.state,head=o.head,sequence=o.sequence,pending=o.pending,sources=o.sources,delivered=[...o.delivered],originals=[...o.originals];
 return ()=>engineeringReaders.get(handle)===ownerId&&owners.get(ownerId)===o&&o.authority===authority&&authority.revision===authorityRevision&&authority.reader===reader&&authority.author===author&&o.source===source&&source.revision===sourceRevision&&source.state===sourceState&&o.head===head&&o.sequence===sequence&&o.pending===pending&&o.sources===sources&&o.delivered.size===delivered.length&&delivered.every(k=>o.delivered.has(k))&&o.originals.size===originals.length&&originals.every(([k,v])=>o.originals.get(k)===v);
}

// Eligibility of the existing author, not a grant derived from a read result.
// The returned fence also rejects permission/source ABA before a child commit.
export function captureSpecEngineeringAuthorSourceFence(handle){
 const ownerId=engineeringReaders.get(handle),o=ownerId&&owners.get(ownerId);
 if(!o||!o.authority.reader||!o.authority.author||o.pending||o.inflight||o.source.state!=='current'||!o.head)return null;
 if(![...o.delivered].some(key=>o.originals.get(key)?.head.revision===o.head.revision))return null;
 return captureSpecEngineeringSourceFence(handle);
}


// Creates fresh local specification observations in the received profile's tenant;
// it never changes the tenant or sources of an existing specification owner.
export async function initialSpecDraftSessionForProfile(profileReader,kind='metal'){
 const source=readProfilePublication(profileReader);
 if(source.state!=='fixed_received')throw Error('请先核本清单已接收的发布原件，再建立同租户技术规格。');
 const state=await createSpecDraftSession(kind,source.content.profile.tenant_id);
 const after=readProfilePublication(profileReader);
 if(after.state!=='fixed_received'||after.scope!==source.scope||after.contentDigest!==source.contentDigest){owners.delete(state.owner);throw Error('参数清单读取资格在建立规格期间变化，未建立可继续的规格会话。');}
 return {...state,profileRevisionId:source.content.profile.id};
}
