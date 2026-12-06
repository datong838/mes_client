// @ts-nocheck — 视觉稿移植（九十三节）
import {compareQuoteInstants} from './quoteInstant';
import catalog from './quoteDraftContractCatalog.json' with {type:'json'};
import {canonicalQuote,hashQuote,QUOTE_LOCAL_CODEC} from './quoteDraftHash';
import {quoteSchemaErrors} from './quoteDraftSchema';
const contexts=new WeakMap(),owners=new WeakMap(),states=new WeakMap(),uid=()=>crypto.randomUUID(),clone=x=>structuredClone(x);
const freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
const eq=(a,b)=>{try{return canonicalQuote(a)===canonicalQuote(b);}catch{return false;}},object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),MAX=9223372036854775807n;
export const quoteDraftKinds=freeze({fixed_known:'单价已知',fixed_pending:'单价待补',market_known:'公式来源已知',market_pending:'公式来源待补',total_known:'总额已知',total_pending:'总额待补'});
const own=s=>states.get(s)?.o,readable=o=>!!o&&o.reader&&contexts.get(o.context)?.reader;
const observation=c=>({epoch:c.epoch,reader:c.reader,state:c.state});
const href=h=>h?{id:h.id,expectedVersion:h.version}:null;
function invalidate(o){o.prep++;o.read=null;o.confirmed=false;}
function frame(o){return {rev:o.rev,prep:o.prep,authority:o.authority,head:href(o.head),observed:href(o.observed),pending:o.pending?.key||null};}
function fresh(s,o){return !!o&&states.has(s)&&eq(states.get(s).frame,frame(o));}
function state(o,error='',notice=''){const s=freeze({kind:'local_quote_draft_state',error,notice});states.set(s,{o,frame:clone(frame(o))});return s;}
function prepared(o){const c=contexts.get(o.context);return readable(o)&&c.state==='current'&&o.read&&o.read.rev===o.rev&&o.read.authority===o.authority&&eq(o.read.source,observation(c));}
export async function createQuoteSourceContext(){
 const record=(name,extra={})=>({id:uid(),version:'9007199254740993',name,...extra});
 const source={tenantId:uid(),actorId:uid(),legalEntity:record('本地报价主体'),customer:record('合成报价客户',{isCustomer:true}),actualAuthor:record('合成报价原作者员工'),item:record('合成铝型材'),spec:record('合成固定规格'),uoms:{piece:record('支',{dimension:'count'}),kg:record('千克',{dimension:'mass'}),length:record('米',{dimension:'length'}),micron:record('微米',{dimension:'thickness'})},policies:{},operation:record('挤压工序类型'),routeStep:record('固定挤压步骤'),previousQuoteRevision:record('原已发布报价固定版',{state:'local_reference_only'}),market:record('本地市场价观测固定版',{currencyCode:'CNY',low:'18000.12345678',average:'18001.12345678',high:'18002.12345678',observedAt:'2026-10-28T08:30:00+08:00'})};
 for(const key of ['draft','publish','price','amount','rounding','condition','window','component','conversion','service'])source.policies[key]=record('本地'+key+'政策结构样张',{meaning:'仅本地完整字段与引用解释，不代表企业已发布/批准'});
 source.origin={kind:'local_source_examples',enterpriseIssuer:false,registeredCodec:false,trusted137:false,approvedQuote:false};source.localSourceDigest=await hashQuote(source);
 const handle=freeze({kind:'quote_local_sources'});contexts.set(handle,{source:freeze(source),reader:true,state:'current',epoch:0,sequence:0});return handle;
}
export function readQuoteSources(handle){const c=contexts.get(handle);return c&&c.reader?freeze(clone({state:c.state,observation:observation(c),source:c.source})):freeze({state:c?'denied':'owner_ended',source:null});}
export function setQuoteSourceScene(handle,patch){const c=contexts.get(handle);if(!c)return false;if(typeof patch?.reader==='boolean'){c.reader=patch.reader;c.epoch++;}if(['current','stale'].includes(patch?.state)){c.state=patch.state;c.epoch++;}return true;}
function lineExample(p,kind,index){
 const market=kind.startsWith('market'),total=kind.startsWith('total'),known=kind.endsWith('known'),line={clientLineKey:'本地报价行-'+index,itemId:p.item.id,specRevisionId:p.spec.id,priceMode:market?'market_formula':total?'manual_total':'fixed_unit',priceBasis:total?'fixed_total':'per_piece',quantityScopeKind:total?'service':'bounded',taxBasis:'exclusive',taxRate:'0',roundingPolicyRevisionId:p.policies.rounding.id,conditions:{conditionPolicyRevisionId:p.policies.condition.id,materialGrade:{state:'specified',value:'6063'},color:{state:'any'},surfaceThickness:{state:'not_applicable'},lengthMm:{state:'specified',value:'6000.000001'},packaging:{state:'pending'},unitWeight:{state:'specified',value:'1.250001',uomId:p.uoms.kg.id},scrapFraction:{state:'specified',value:'0'}},priceWindow:{state:market?'deferred':'not_applicable',...(market?{policyRevisionId:p.policies.window.id,startOffset:-1,endOffset:0}:{})},components:[{componentKey:'加工费',kind:'press',basis:total?'total':'per_price_uom',amount:'0.00000000',policyRevisionId:p.policies.component.id,...(total?{}:{uomId:p.uoms.piece.id})}],processSteps:[{stepNo:1,operationTypeId:p.operation.id,routeStepId:p.routeStep.id,componentKey:'加工费'}],priceInputState:known?'known':'pending'};
 if(total){line.serviceScopePolicyId=p.policies.service.id;line.amountPolicyRevisionId=p.policies.amount.id;if(known)line.totalAmount='0.0000';}
 else{line.quantityLimit={value:'300.000001',uomId:p.uoms.piece.id};line.priceUomId=p.uoms.piece.id;line.pricePolicyRevisionId=p.policies.price.id;if(known){if(market)line.marketObservations=[{observation:{id:p.market.id,expectedVersion:p.market.version},selectedValueKind:'average',conversionPolicyRevisionId:p.policies.conversion.id}];else line.unitPrice='12.12345678';}}
 return line;
}
export function startQuoteDraft(context,{kind='fixed_known'}={}){
 const c=contexts.get(context);if(!c||!c.reader||c.state!=='current'||kind!=='all'&&!Object.hasOwn(quoteDraftKinds,kind))return {error:'先取得可读当前来源，并选已声明报价分支。'};
 const p=c.source,body={legalEntityId:p.legalEntity.id,customerId:p.customer.id,actualAuthorEmployeeId:p.actualAuthor.id,currencyCode:'CNY',quotedAt:'2026-10-28T09:00:00+08:00',validFrom:'2026-10-28T09:00:00+08:00',validUntil:'2026-11-28T18:00:00+08:00',publishPolicyRevisionId:p.policies.publish.id,draftPolicyRevisionId:p.policies.draft.id,previousQuoteRevision:{id:p.previousQuoteRevision.id,expectedVersion:p.previousQuoteRevision.version},note:'独立本地报价草稿，待单独审价和发布',lines:(kind==='all'?Object.keys(quoteDraftKinds):[kind]).map((k,i)=>lineExample(p,k,i+1))};
 const o={context,caseId:'报价事项'+(++c.sequence),localId:uid(),reader:true,author:true,authority:0,rev:0,prep:0,input:{bodyText:JSON.stringify(body,null,2),businessDate:'2026-10-28',reason:'根据完整来源编制报价草稿',delivery:'known'},read:null,confirmed:false,head:null,observed:null,records:new Map(),received:new Set(),pending:null,inflight:false};owners.set(o,o);return state(o);
}
export function updateQuoteDraft(s,patch){const o=own(s);if(!o)return {error:'原报价拥有者已结束。'};if(!fresh(s,o)||!readable(o)||!o.author||o.pending||o.inflight)return state(o,'先核当前帧、权限及原待核保存。');if(!object(patch)||Object.entries(patch).some(([k,v])=>!['bodyText','businessDate','reason','delivery'].includes(k)||typeof v!=='string'||k==='delivery'&&!['known','unknown'].includes(v)))return state(o,'只接受完整正文、业务日、原因和投递枚举。');const next={...o.input,...patch};if(eq(next,o.input))return s;o.input=next;o.rev++;invalidate(o);return state(o);}
export function refreshQuoteDraft(s){const o=own(s);if(!readable(o))return {error:'原报价来源或读取权不足。'};invalidate(o);return state(o);}
export function setQuoteDraftAuthority(s,patch){const o=own(s);if(!o)return {error:'原拥有者已结束。'};for(const key of ['reader','author'])if(typeof patch?.[key]==='boolean')o[key]=patch[key];o.authority++;invalidate(o);return state(o);}
function parsed(o){try{const body=JSON.parse(o.input.bodyText);canonicalQuote(body);return {body};}catch(e){return {error:'完整报价JSON/字符无效：'+e.message};}}
export function quoteDraftBodyErrors(body,s){
 const o=own(s);if(!readable(o))return ['当前不能读取原报价来源。'];const p=contexts.get(o.context).source;
 try{canonicalQuote(body);}catch(e){return [e.message];}
 const errors=quoteSchemaErrors(catalog.identities.create.roles.nativeRequest.schema.properties.payload,body);
 if(errors.length)return errors;
 const pairs=[['legalEntityId',p.legalEntity.id],['customerId',p.customer.id],['actualAuthorEmployeeId',p.actualAuthor.id],['publishPolicyRevisionId',p.policies.publish.id],['draftPolicyRevisionId',p.policies.draft.id]];
 for(const [k,v]of pairs)if(body[k]!==v)errors.push(k+'：须引用当前原件；原作者不能用当前操作者替代。');
 if(body.currencyCode!==p.market.currencyCode)errors.push('当前来源只交CNY币种依据，不能猜汇率。');
 if(compareQuoteInstants(body.validFrom,body.validUntil)>=0)errors.push('报价有效起点必须早于终点。');
 if(body.previousQuoteRevision&&!eq(body.previousQuoteRevision,{id:p.previousQuoteRevision.id,expectedVersion:p.previousQuoteRevision.version}))errors.push('原报价固定版引用不等当前原件。');
 const lineKeys=new Set();
 for(const l of body.lines){
  if(lineKeys.has(l.clientLineKey))errors.push('clientLineKey重复，不能覆盖原行。');lineKeys.add(l.clientLineKey);
  if(l.itemId!==p.item.id||'specRevisionId'in l&&l.specRevisionId!==p.spec.id)errors.push(l.clientLineKey+'：物料/规格来源未交。');
  const policyFields={roundingPolicyRevisionId:'rounding',pricePolicyRevisionId:'price',amountPolicyRevisionId:'amount',serviceScopePolicyId:'service'};
  for(const [k,v]of Object.entries(policyFields))if(k in l&&l[k]!==p.policies[v].id)errors.push(l.clientLineKey+'：政策'+k+'未取得。');
  if(l.conditions.conditionPolicyRevisionId!==p.policies.condition.id)errors.push('条件政策来源未取得。');
  if('priceUomId'in l&&![p.uoms.piece.id,p.uoms.kg.id,p.uoms.length.id].includes(l.priceUomId))errors.push('计价单位须有本地单位原件，不猜换算。');
  const basisUom={per_piece:p.uoms.piece.id,per_weight:p.uoms.kg.id,per_length:p.uoms.length.id};if(l.priceUomId&&basisUom[l.priceBasis]&&l.priceUomId!==basisUom[l.priceBasis])errors.push('本地计价基准与单位量纲不相容。');
  if(l.quantityLimit&&![p.uoms.piece.id,p.uoms.kg.id,p.uoms.length.id].includes(l.quantityLimit.uomId))errors.push('本地限定数量单位不相容。');
  for(const [field,key]of [['unitWeight','kg'],['surfaceThickness','micron']])if(l.conditions[field].state==='specified'&&l.conditions[field].uomId!==p.uoms[key].id)errors.push('条件量纲'+field+'不相容。');
  if(l.priceWindow.policyRevisionId&&l.priceWindow.policyRevisionId!==p.policies.window.id)errors.push('价窗政策来源未取得。');
  if(l.priceWindow.state==='frozen'&&compareQuoteInstants(l.priceWindow.startAt,l.priceWindow.endAt)>=0)errors.push('固定价窗终点须严格晚于起点，等值也不可保存。');
  for(const k of ['startOffset','endOffset'])if(k in l.priceWindow&&(l.priceWindow[k]<-2147483648||l.priceWindow[k]>2147483647))errors.push('窗口偏移超出原integer范围。');
  const componentKeys=new Set();for(const c of l.components){if(componentKeys.has(c.componentKey))errors.push('价格分项键重复。');componentKeys.add(c.componentKey);if(c.policyRevisionId!==p.policies.component.id||c.basis==='per_price_uom'&&(![p.uoms.piece.id,p.uoms.kg.id,p.uoms.length.id].includes(c.uomId)||l.priceUomId&&c.uomId!==l.priceUomId))errors.push('分项政策或单位缺依据。');}
  const steps=new Set();for(const step of l.processSteps||[]){if(steps.has(step.stepNo))errors.push('工序步号重复。');if(step.stepNo>2147483647)errors.push('工序步号超出原integer范围。');steps.add(step.stepNo);if(step.operationTypeId!==p.operation.id||step.routeStepId&&step.routeStepId!==p.routeStep.id||step.componentKey&&!componentKeys.has(step.componentKey))errors.push('工序/路线/价格分项引用缺依据。');}
  for(const obs of l.marketObservations||[])if(!eq(obs.observation,{id:p.market.id,expectedVersion:p.market.version})||obs.conversionPolicyRevisionId!==p.policies.conversion.id)errors.push('市场价须为当前准确原观测和转换政策；不猜版本。');
 }
 return errors;
}
function saveIssue(s,o){if(!o)return '原拥有者已结束，归档不能恢复。';if(!fresh(s,o))return '此准备帧已由后继替代。';if(!readable(o)||!o.author)return '当前读取或报价编制权限不足。';if(o.pending)return '原保存投递未知，只能沿原请求号读取，不换键重做。';if(!prepared(o)||!o.confirmed)return '按当前正文、原件与权限重新查阅并确认。';const b=parsed(o);if(b.error)return b.error;const errors=quoteDraftBodyErrors(b.body,s);if(errors.length)return errors[0];if(o.head&&(b.body.customerId!==o.head.body.customerId||b.body.legalEntityId!==o.head.body.legalEntityId))return '修订不能替换原客户或法律主体。';if(o.head&&BigInt(o.head.version)>=MAX)return '草稿版本已到BIGINT上界。';return '';}
export function markQuoteSourcesRead(s){const o=own(s);if(!o)return {error:'原拥有者已结束。'};const c=contexts.get(o.context);if(!fresh(s,o)||!readable(o)||c.state!=='current'||o.pending||o.inflight)return state(o,'先核今天完整原件、当前帧与原办理结果。');o.prep++;o.read={rev:o.rev,authority:o.authority,source:observation(c)};o.confirmed=false;return state(o);}
export function confirmQuoteDraft(s,value){const o=own(s);if(!o)return {error:'原拥有者已结束。'};if(!fresh(s,o))return state(o,'确认帧已过期。');if(value===false){o.prep++;o.confirmed=false;return state(o);}if(value!==true||!prepared(o)||!o.author||o.inflight||o.pending)return state(o,'先按今天完整来源查阅，再由本事项作者确认。');o.prep++;o.confirmed=true;return state(o);}
export async function submitQuoteDraft(s){
 const o=own(s),error=saveIssue(s,o);if(error)return o?state(o,error):{error};if(o.inflight)return state(o,'保存正在办理。');const c=contexts.get(o.context),body=freeze(clone(parsed(o).body)),mode=o.head?'revise':'create',idn=catalog.identities[mode],before=canonicalQuote({frame:frame(o),source:observation(c),input:o.input,read:o.read,confirmed:o.confirmed}),priorHead=o.head;const unchanged=()=>before===canonicalQuote({frame:frame(o),source:observation(c),input:o.input,read:o.read,confirmed:o.confirmed});o.inflight=true;
 try{
  const contentDigest=await hashQuote(body);if(!unchanged()||saveIssue(s,o))return state(o,'摘要等待期间原输入/来源/权限/确认已变，没有保存。');
  const key='QUOTE-LOCAL-'+o.localId+'-'+(o.records.size+1),business={businessDate:o.input.businessDate,reason:o.input.reason,payload:{...clone(body),...(mode==='revise'?{draft:href(priorHead),contentDigest:priorHead.contentDigest}:{})}};
  const nativeRequest={schemaVersion:'u22-chain436-native.design.1.native464',idempotencyKey:key,...business};const nativeErrors=quoteSchemaErrors(idn.roles.nativeRequest.schema,nativeRequest);if(nativeErrors.length)return state(o,nativeErrors[0]);
  const pureBusiness={schemaVersion:'chain436-business.1',tenantId:c.source.tenantId,actorId:c.source.actorId,entryCode:idn.command,wireVersion:'u22-sales-engineering-plan.design.1',business,captureDependentProofsAllowed:false};
  const currentLogical={schemaVersion:'mes.logical-business.design.509.1',actionVariantKey:idn.av,commandCode:idn.command,business:pureBusiness};
  const requestDigest=await hashQuote({logical:currentLogical,idempotencyKey:key});if(!unchanged()||saveIssue(s,o))return state(o,'回执摘要等待期间当前准备已变，没有保存。');
  const id=priorHead?.id||uid(),version=priorHead?String(BigInt(priorHead.version)+1n):'1',draftRevisionId=uid(),head=freeze({id,version,draftRevisionId,contentDigest,body});
  const nativeResponse={status:'completed',receipt:{receiptId:uid(),commandCode:idn.command,idempotencyKey:key,resultKind:'draft',completedAt:new Date().toISOString(),replayed:false,affectedObjects:[{objectType:'domain_draft',objectId:id,version}]},result:{draftId:id,draftVersion:version,state:'draft',draftRevisionId,contentDigest}};
  const errors=quoteSchemaErrors(idn.roles.nativeResponse.schema,nativeResponse);if(errors.length)return state(o,errors[0]);
  const record=freeze({key,identity:{unit:idn.unit,av:idn.av,command:idn.command},nativeRequest,nativeResponse,pureBusiness,currentLogical,head,priorHead,sourceOriginals:clone(c.source),localCodec:{code:QUOTE_LOCAL_CODEC,requestDigest,formalConformance:false,meaning:'新完整业务内容解释摘要，不是已注册报价codec/五角色签发'},qualification:{published:false,approved:false,customerAccepted:false,orderCreated:false,formal137:false}});
  o.head=head;o.records.set(key,record);invalidate(o);
  if(o.input.delivery==='unknown')o.pending=freeze({key,identity:clone(record.identity),requestDigest});else{o.observed=head;o.received.add(key);}
  return state(o,'',o.pending?'草稿已保存一次，投递未知；保原身份与原请求号核结果。':'收到报价草稿第'+version+'版；下一步由独立审价与发布负责。');
 }finally{o.inflight=false;}
}
export function readQuoteOriginal(s,locator){const o=own(s);if(!readable(o))return o?state(o,'今天不可读原结果，保原定位。'):{error:'原拥有者已结束。'};if(!fresh(s,o)||!o.pending||!locator||!eq(locator,o.pending))return state(o,'只能使用本事项当前待核原身份与原请求号。');const r=o.records.get(o.pending.key);if(!r||r.localCodec.requestDigest!==o.pending.requestDigest)return state(o,'原回执尚未取得，继续保未知。');o.received.add(o.pending.key);o.pending=null;o.observed=o.head;invalidate(o);return state(o,'','已读原结果，没有重新保存或推进版本。');}
export function readQuoteFixed(s,key){const o=own(s);return readable(o)&&o.received.has(key)?freeze(clone(o.records.get(key))):null;}
export function inspectQuoteDraft(s){
 const o=own(s);if(!o)return freeze({state:'owner_ended',input:null,records:[],reason:'归档/clone不能恢复原作者。'});
 if(!readable(o))return freeze({state:'denied',input:null,records:[],authority:{reader:o.reader,author:o.author},reason:'今天来源或事项读取权不足，完整原文与回执遮蔽。'});
 const c=contexts.get(o.context),p=parsed(o);return freeze(clone({state:o.pending?'pending_original':'readable',caseId:o.caseId,inputRevision:o.rev,preparationRevision:o.prep,authorityRevision:o.authority,input:o.input,source:c.source,sourceObservation:observation(c),authority:{reader:o.reader,author:o.author},head:o.pending?null:o.observed,records:[...o.received].map(k=>o.records.get(k)),pending:o.pending,read:!!prepared(o),confirmed:!!prepared(o)&&o.confirmed,bodyErrors:p.error?[p.error]:quoteDraftBodyErrors(p.body,s),saveIssue:saveIssue(s,o),qualification:{published:false,approved:false,customerAccepted:false,orderCreated:false,formal137:false}}));
}
