// @ts-nocheck — 视觉稿移植（八十五节）
import catalog from './orderDraftContractCatalog.json' with {type:'json'};
import {canonicalOrder,hashOrder,ORDER_LOCAL_CODEC} from './orderDraftHash';
import {orderSchemaErrors} from './orderDraftSchema';
const contexts=new WeakMap(),owners=new WeakMap(),states=new WeakMap(),uid=()=>crypto.randomUUID(),clone=x=>structuredClone(x);
const freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
const eq=(a,b)=>{try{return canonicalOrder(a)===canonicalOrder(b);}catch{return false;}},object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),MAX=9223372036854775807n;
export const orderDraftKinds=freeze({mixed:'单价与固定总额两行',unit_piece:'计件单价',unit_weight:'计重单价',unit_length:'计长单价',fixed_total:'限定量固定总额',long_keys:'原客户号与稳定行键2000字'});
const own=s=>states.get(s)?.o,readable=o=>!!o&&o.reader&&contexts.get(o.context)?.reader;
const observation=c=>({epoch:c.epoch,reader:c.reader,state:c.state});
const href=h=>h?{id:h.id,expectedVersion:h.version}:null;
function invalidate(o){o.prep++;o.read=null;o.confirmed=false;}
function frame(o){return {rev:o.rev,prep:o.prep,authority:o.authority,head:href(o.head),observed:href(o.observed),pending:o.pending?.key||null};}
function fresh(s,o){return !!o&&states.has(s)&&eq(states.get(s).frame,frame(o));}
function state(o,error='',notice=''){const s=freeze({kind:'local_order_draft_state',error,notice});states.set(s,{o,frame:clone(frame(o))});return s;}
function prepared(o){const c=contexts.get(o.context);return readable(o)&&c.state==='current'&&o.read&&o.read.rev===o.rev&&o.read.authority===o.authority&&eq(o.read.source,observation(c));}
export async function createOrderSourceContext(){
 const record=(name,versionColumn='row_version',extra={})=>({id:uid(),version:'9007199254740993',name,versionColumn,...extra});
 const tenantId=uid(),actorId=uid(),legalEntity=record('本地订单法律主体','version'),site=record('本地订单厂区','row_version',{legalEntityId:legalEntity.id});
 const source={tenantId,actorId,legalEntity,site,customer:record('合成订单客户','row_version',{isCustomer:true}),items:[],spec:record('合成固定产品规格'),uoms:{piece:record('支','row_version',{dimension:'count',quantityPrecision:0}),kg:record('千克','row_version',{dimension:'mass',quantityPrecision:6}),length:record('米','row_version',{dimension:'length',quantityPrecision:6})},pricePolicy:record('本地单位计价政策','row_version',{physicalKind:'price_rule_revision',formalRegistryVerified:false}),amountPolicy:record('本地总额计价政策','not_registered_local_version'),draftPolicy:record('本地订单草稿政策','not_registered_local_version',{allowedCurrencyCodes:['CNY','USD'],zeroDraftPriceAllowed:true}),origin:{kind:'local_source_examples',trusted137:false,enterpriseIssuer:false,registeredCodec:false,enterpriseUploadVerified:false}};
 source.items=[record('合成型材','row_version',{uomId:source.uoms.piece.id}),record('合成原铝料','row_version',{uomId:source.uoms.kg.id}),record('合成定长材料','row_version',{uomId:source.uoms.length.id})];source.localSourceDigest=await hashOrder(source);
 const handle=freeze({kind:'order_local_sources'});contexts.set(handle,{source:freeze(source),reader:true,state:'current',epoch:0,sequence:0});return handle;
}
export function readOrderSources(handle){const c=contexts.get(handle);return c&&c.reader?freeze(clone({state:c.state,observation:observation(c),source:c.source})):freeze({state:c?'denied':'owner_ended',source:null});}
export function setOrderSourceScene(handle,patch){const c=contexts.get(handle);if(!c)return false;if(typeof patch?.reader==='boolean'){c.reader=patch.reader;c.epoch++;}if(['current','stale'].includes(patch?.state)){c.state=patch.state;c.epoch++;}return true;}
const ref=x=>({id:x.id,expectedVersion:x.version});
function lineExample(p,kind,index){
 const unit=kind==='unit_weight'?'kg':kind==='unit_length'?'length':'piece',item=p.items[unit==='kg'?1:unit==='length'?2:0],total=kind==='fixed_total';
 return {clientLineKey:'本地订单行-'+index,item:ref(item),...(index===1?{specRevision:ref(p.spec)}:{}),quantity:{value:unit==='piece'?'300.000000':'300.000001',uomId:p.uoms[unit].id},dueOn:'2026-11-30',taxRate:'0',pricingMode:total?'fixed_total':'unit',priceBasis:total?'fixed_total':unit==='kg'?'weight':unit==='length'?'length':'piece',taxBasis:'exclusive',...(total?{expectedTotalAmount:'0.0000',amountPolicyRevisionId:p.amountPolicy.id}:{expectedUnitPrice:'12.12345678',priceUomId:p.uoms[unit].id,pricePolicyRevision:ref(p.pricePolicy)})};
}
export async function startOrderDraft(context,{kind='mixed'}={}){
 const c=contexts.get(context);if(!c||!c.reader||c.state!=='current'||!Object.hasOwn(orderDraftKinds,kind))return {error:'先取得可读当前来源，并选已声明订单分支。'};
 const p=c.source,sourceBefore=observation(c),number=++c.sequence,clientOrderNo=kind==='long_keys'?'客'.repeat(2000-String(number).length)+number:'LOCAL-CUSTOMER-ORDER-'+number;
 const body={legalEntity:ref(p.legalEntity),site:ref(p.site),customer:ref(p.customer),customerOrderNo:clientOrderNo,orderedOn:'2026-10-28',currencyCode:'CNY',lines:(kind==='mixed'?['unit_piece','fixed_total']:[kind==='long_keys'?'unit_piece':kind]).map((k,i)=>lineExample(p,k,i+1)),customerEvidenceRevisionIds:[],draftPolicyRevisionId:p.draftPolicy.id};if(kind==='long_keys')body.lines[0].clientLineKey='行'.repeat(1999)+'1';
 const content={schema:'order-draft.local-customer-document.1',kind:'local_input_document',legalEntity:body.legalEntity,site:body.site,customer:body.customer,customerOrderNo:body.customerOrderNo,orderedOn:body.orderedOn,currencyCode:body.currencyCode,originalRequestedLines:clone(body.lines),meaning:'本应用新建的客户来源文件；候选数量/价格修订不改原客户文件，不证明客户已同意、真实上传、批准或确认。'},evidence={id:uid(),name:'本地客户订单原件-'+number,content,contentDigest:await hashOrder(content),origin:'application_created_local_document',localFileComplete:true,enterpriseUploadVerified:false};
 if(!c.reader||c.state!=='current'||!eq(sourceBefore,observation(c)))return {error:'建立本地文件期间来源或读取代次变化，未建立事项。'};
 body.customerEvidenceRevisionIds=[evidence.id];
 const o={context,sources:freeze({...clone(p),customerEvidence:[evidence]}),lineOrigins:new Map(body.lines.map(l=>[l.clientLineKey,l.item.id])),caseId:'订单事项'+number,localId:uid(),reader:true,author:true,authority:0,rev:0,prep:0,input:{bodyText:JSON.stringify(body,null,2),businessDate:'2026-10-28',reason:'按本地完整客户原件编制订单草稿',delivery:'known'},read:null,confirmed:false,head:null,observed:null,records:new Map(),received:new Set(),pending:null,inflight:false};owners.set(o,o);return state(o);
}
export function updateOrderDraft(s,patch){const o=own(s);if(!o)return {error:'原订单拥有者已结束。'};if(!fresh(s,o)||!readable(o)||!o.author||o.pending||o.inflight)return state(o,'先核当前帧、权限及原待核保存。');if(!object(patch)||Object.entries(patch).some(([k,v])=>!['bodyText','businessDate','reason','delivery'].includes(k)||typeof v!=='string'||k==='delivery'&&!['known','unknown'].includes(v)))return state(o,'只接受完整正文、业务日、原因和投递枚举。');const next={...o.input,...patch};if(eq(next,o.input))return s;o.input=next;o.rev++;invalidate(o);return state(o);}
export function refreshOrderDraft(s){const o=own(s);if(!readable(o))return {error:'原订单来源或读取权不足。'};invalidate(o);return state(o);}
export function setOrderDraftAuthority(s,patch){const o=own(s);if(!o)return {error:'原拥有者已结束。'};for(const key of ['reader','author'])if(typeof patch?.[key]==='boolean')o[key]=patch[key];o.authority++;invalidate(o);return state(o);}
function parsed(o){try{const body=JSON.parse(o.input.bodyText);canonicalOrder(body);return {body};}catch(e){return {error:'完整订单JSON/字符无效：'+e.message};}}
export function orderDraftBodyErrors(body,s){
 const o=own(s);if(!readable(o))return ['当前不能读取原订单来源。'];const p=o.sources;
 try{canonicalOrder(body);}catch(e){return [e.message];}
 const errors=orderSchemaErrors(catalog.identities.create.roles.nativeRequest.schema.properties.payload,body);if(errors.length)return errors;
 for(const key of ['legalEntity','site','customer'])if(!eq(body[key],ref(p[key])))errors.push(key+'：须为今天原件的准确ID与字符串CAS版本。');
 if(body.customerOrderNo!==p.customerEvidence[0].content.customerOrderNo)errors.push('客户来源号须等本事项原文件；更换来源另建事项，不改签原文件。');
 if(!p.draftPolicy.allowedCurrencyCodes.includes(body.currencyCode))errors.push('币种须有已交本地启用来源，不按语言猜币种。');
 if(body.draftPolicyRevisionId!==p.draftPolicy.id)errors.push('订单草稿政策来源不符。');
 if(body.customerEvidenceRevisionIds.some(id=>!p.customerEvidence.some(e=>e.id===id)))errors.push('须引用本事项完整本地客户原文件，不能以孤立UUID补证据。');
 if(new Set(body.customerEvidenceRevisionIds).size!==body.customerEvidenceRevisionIds.length)errors.push('客户证据引用重复。');
 const keys=new Set();
 for(const l of body.lines){
  if(keys.has(l.clientLineKey))errors.push('稳定订单行键重复，不得覆盖或截短原请求号。');keys.add(l.clientLineKey);
  const originalItem=o.lineOrigins.get(l.clientLineKey);if(originalItem&&originalItem.toLowerCase()!==l.item.id.toLowerCase())errors.push('DRAFT_SOURCE_CONFLICT：同一稳定行键不能改指另一物料；新来源用新行键，不改签原行。');
  const item=p.items.find(x=>eq(l.item,ref(x))),uom=Object.values(p.uoms).find(x=>x.id===l.quantity.uomId);
  if(!item)errors.push('物料须用本地原ID与准确CAS版本。');
  if('specRevision'in l&&!eq(l.specRevision,ref(p.spec)))errors.push('可选规格须为固定原件；省略不补NULL或沿旧值。');
  if(!uom||item&&item.uomId!==uom.id)errors.push('客户数量单位与原物料量纲不相容；没有换算依据不折算。');
  if(uom){const parts=l.quantity.value.split('.'),micros=BigInt(parts[0])*1000000n+BigInt((parts[1]||'').padEnd(6,'0'));if(micros%10n**BigInt(6-uom.quantityPrecision)!==0n)errors.push('数量不符本地原单位的明确精度；不是所有单位都只准整数。');}
  if(l.pricingMode==='unit'){
   if(!eq(l.pricePolicyRevision,ref(p.pricePolicy)))errors.push('单位计价政策须用原字符串CAS引用。');
   const priceUom=Object.values(p.uoms).find(x=>x.id===l.priceUomId),basisUom={piece:p.uoms.piece.id,weight:p.uoms.kg.id,length:p.uoms.length.id};
   if(!priceUom||basisUom[l.priceBasis]&&basisUom[l.priceBasis]!==priceUom.id)errors.push('计价单位/基准须有准确本地量纲依据，不强套数量单位或猜换算。');
  }else if(l.amountPolicyRevisionId!==p.amountPolicy.id)errors.push('固定总额政策未取得。');
 }
 return errors;
}
function saveIssue(s,o){if(!o)return '原拥有者已结束，归档不能恢复。';if(!fresh(s,o))return '此准备帧已由后继替代。';if(!readable(o)||!o.author)return '当前读取或订单编制权限不足。';if(o.pending)return '原保存投递未知，只能沿原请求号读取，不换键重做。';if(!prepared(o)||!o.confirmed)return '按当前正文、原件与权限重新查阅并确认。';const b=parsed(o);if(b.error)return b.error;const errors=orderDraftBodyErrors(b.body,s);if(errors.length)return errors[0];if(o.head&&(!eq(b.body.customer,o.head.body.customer)||!eq(b.body.legalEntity,o.head.body.legalEntity)||!eq(b.body.site,o.head.body.site)))return '修订不能替换原客户或法律主体。';if(o.head&&BigInt(o.head.version)>=MAX)return '草稿版本已到BIGINT上界。';return '';}
export function markOrderSourcesRead(s){const o=own(s);if(!o)return {error:'原拥有者已结束。'};const c=contexts.get(o.context);if(!fresh(s,o)||!readable(o)||c.state!=='current'||o.pending||o.inflight)return state(o,'先核今天完整原件、当前帧与原办理结果。');o.prep++;o.read={rev:o.rev,authority:o.authority,source:observation(c)};o.confirmed=false;return state(o);}
export function confirmOrderDraft(s,value){const o=own(s);if(!o)return {error:'原拥有者已结束。'};if(!fresh(s,o))return state(o,'确认帧已过期。');if(value===false){o.prep++;o.confirmed=false;return state(o);}if(value!==true||!prepared(o)||!o.author||o.inflight||o.pending)return state(o,'先按今天完整来源查阅，再由本事项作者确认。');o.prep++;o.confirmed=true;return state(o);}
export async function submitOrderDraft(s){
 const o=own(s),error=saveIssue(s,o);if(error)return o?state(o,error):{error};if(o.inflight)return state(o,'保存正在办理。');const c=contexts.get(o.context),body=freeze(clone(parsed(o).body)),mode=o.head?'revise':'create',idn=catalog.identities[mode],before=canonicalOrder({frame:frame(o),source:observation(c),input:o.input,read:o.read,confirmed:o.confirmed}),priorHead=o.head;const unchanged=()=>before===canonicalOrder({frame:frame(o),source:observation(c),input:o.input,read:o.read,confirmed:o.confirmed});o.inflight=true;
 try{
  const contentDigest=await hashOrder(body);if(!unchanged()||saveIssue(s,o))return state(o,'摘要等待期间原输入/来源/权限/确认已变，没有保存。');
  const key='ORDER-LOCAL-'+o.localId+'-'+(o.records.size+1),business={businessDate:o.input.businessDate,reason:o.input.reason,payload:{...clone(body),...(mode==='revise'?{draft:href(priorHead),contentDigest}:{})}};
  const nativeRequest={schemaVersion:'u22-chain436-native.design.1.native464',idempotencyKey:key,...business};const nativeErrors=orderSchemaErrors(idn.roles.nativeRequest.schema,nativeRequest);if(nativeErrors.length)return state(o,nativeErrors[0]);
  const pureBusiness={schemaVersion:'chain436-business.1',tenantId:c.source.tenantId,actorId:c.source.actorId,entryCode:idn.command,wireVersion:'u22-sales-engineering-plan.design.1',business,captureDependentProofsAllowed:false};
  const currentLogical={schemaVersion:'mes.logical-business.design.509.1',actionVariantKey:idn.av,commandCode:idn.command,business:pureBusiness};
  const requestDigest=await hashOrder({logical:currentLogical,idempotencyKey:key});if(!unchanged()||saveIssue(s,o))return state(o,'回执摘要等待期间当前准备已变，没有保存。');
  const id=priorHead?.id||uid(),version=priorHead?String(BigInt(priorHead.version)+1n):'1',head=freeze({id,version,localContentDigest:contentDigest,body});
  const nativeResponse={status:'completed',receipt:{receiptId:uid(),commandCode:idn.command,idempotencyKey:key,resultKind:'draft',completedAt:new Date().toISOString(),replayed:false,affectedObjects:[{objectType:'domain_draft',objectId:id,version}]},result:{draftId:id,draftVersion:version,state:'draft'}};
  const errors=orderSchemaErrors(idn.roles.nativeResponse.schema,nativeResponse);if(errors.length)return state(o,errors[0]);
  const record=freeze({key,identity:{unit:idn.unit,av:idn.av,command:idn.command},nativeRequest,nativeResponse,pureBusiness,currentLogical,head,priorHead,sourceOriginals:clone(o.sources),localCodec:{code:ORDER_LOCAL_CODEC,requestDigest,formalConformance:false,meaning:'新完整业务内容解释摘要；revise采用本次替代全文摘要，不冒正式注册codec/五角色签发'},qualification:{materialized:false,confirmedOrder:false,commercialTermsPublished:false,commitmentCreated:false,formal137:false}});
  o.head=head;o.records.set(key,record);for(const l of body.lines)if(!o.lineOrigins.has(l.clientLineKey))o.lineOrigins.set(l.clientLineKey,l.item.id);invalidate(o);
  if(o.input.delivery==='unknown')o.pending=freeze({key,identity:clone(record.identity),requestDigest});else{o.observed=head;o.received.add(key);}
  return state(o,'',o.pending?'草稿已保存一次，投递未知；保原身份与原请求号核结果。':'收到订单草稿第'+version+'版；下一步分别核完整来源、订单物化、确认与承诺，尚无正式订单。');
 }finally{o.inflight=false;}
}
export function readOrderOriginal(s,locator){const o=own(s);if(!readable(o))return o?state(o,'今天不可读原结果，保原定位。'):{error:'原拥有者已结束。'};if(!fresh(s,o)||!o.pending||!locator||!eq(locator,o.pending))return state(o,'只能使用本事项当前待核原身份与原请求号。');const r=o.records.get(o.pending.key);if(!r||r.localCodec.requestDigest!==o.pending.requestDigest)return state(o,'原回执尚未取得，继续保未知。');o.received.add(o.pending.key);o.pending=null;o.observed=o.head;invalidate(o);return state(o,'','已读原结果，没有重新保存或推进版本。');}
export function readOrderFixed(s,key){const o=own(s);return readable(o)&&o.received.has(key)?freeze(clone(o.records.get(key))):null;}
export function inspectOrderDraft(s){
 const o=own(s);if(!o)return freeze({state:'owner_ended',input:null,records:[],reason:'归档/clone不能恢复原作者。'});
 if(!readable(o))return freeze({state:'denied',input:null,records:[],authority:{reader:o.reader,author:o.author},reason:'今天来源或事项读取权不足，完整原文与回执遮蔽。'});
 const c=contexts.get(o.context),p=parsed(o);return freeze(clone({state:o.pending?'pending_original':'readable',caseId:o.caseId,inputRevision:o.rev,preparationRevision:o.prep,authorityRevision:o.authority,input:o.input,source:o.sources,sourceObservation:observation(c),authority:{reader:o.reader,author:o.author},head:o.pending?null:o.observed,records:[...o.received].map(k=>o.records.get(k)),pending:o.pending,read:!!prepared(o),confirmed:!!prepared(o)&&o.confirmed,bodyErrors:p.error?[p.error]:orderDraftBodyErrors(p.body,s),saveIssue:saveIssue(s,o),qualification:{materialized:false,confirmedOrder:false,commercialTermsPublished:false,commitmentCreated:false,formal137:false}}));
}
