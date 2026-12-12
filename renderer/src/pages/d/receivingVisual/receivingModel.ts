// @ts-nocheck — 视觉稿移植（八十七节）
// Bounded synthetic receiving facts. These UI names do not extend a wire schema.
export const actions={temporary:{code:'receipt.registerTemporary',av:'AV458-ef85649963e6aa6fb2ed',name:'登记计划暂收'},unplanned:{code:'receipt.registerUnplanned',av:'AV458-2e2cf005420484c6122b',name:'登记无计划收货'},bind:{code:'receipt.bindApprovedPurchaseSource',av:'AV458-7b9bf42e05a9352836fc',name:'补认采购来源'},confirm:{code:'receipt.confirmActual',av:'AV458-28b059d9138b99b41a98',name:'确认实际分量'},price:{code:'receipt.confirmCommercialPrice',av:'AV458-46505e5cd3ef22030ac3',name:'确认分量价格'}};
export function units(s){if(!/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(String(s)))return null;const [a,b='']=String(s).split('.');return BigInt(a)*1000000n+BigInt(b.padEnd(6,'0'));}
export function text(n){const b=(n%1000000n).toString().padStart(6,'0').replace(/0+$/,'');return String(n/1000000n)+(b?'.'+b:'');}
const initialBody=()=>({action:'temporary',mode:'normal',panel:null,step:0,axis:0,error:'',ack:false,queried:false,drafts:{temporary:{quantity:'100',weightKind:'unmeasured',weight:'',weightReason:'仪器检修，暂未称重',receivedAt:'2026-10-26T09:30',reason:'如实登记计划到货，保留未测重量责任。'},unplanned:{quantity:'100',ownership:'self',receivedAt:'2026-10-26T10:00',reason:'按本例指定无计划许可接收实际到货。'},bind:{quantity:'100',reason:'为既有无计划原收货补认采购来源，不再入库。'},confirm:{quantity:'40',inheritance:'pending_price',reason:'确认本次40kg的采购来源责任，不二次收货。'},price:{scope:'root',quantity:'100',price:'18.5000',reason:'按原scope及本例批准依据确认价格。'}},registrations:{},legacy:{goodsReceiptId:'GR-2026-0100',lineId:'GRL-2026-0100',version:7,physical:'100',bound:'0',bindingId:null,confirmations:[],rootPrice:null,priceRevisions:[]},history:[],results:{}});
export const confirmed=s=>s.legacy.confirmations.reduce((n,c)=>n+units(c.quantity),0n);
export function scopeQuantity(s,key){if(key==='root')return units(s.legacy.physical)-confirmed(s);return units(s.legacy.confirmations.find(c=>c.scope===key)?.quantity||'0');}
export function currentPrice(s,key){return key==='root'?s.legacy.rootPrice:s.legacy.confirmations.find(c=>c.scope===key)?.price||null;}
export function validate(s){const a=s.action,d=s.drafts[a],q=units(d.quantity);if(s.mode!=='normal')return ['当前案例不准新办理，请补来源或只查原尝试。'];const e=[];if(s.history.some(h=>h.action===a&&JSON.stringify(h.draft)===JSON.stringify(d)))e.push('本次相同意图已有原结果，请查看，不重复追加。');if(!d.reason.trim())e.push('本次原因必填。');if(q===null||q<=0n)e.push('数量须为正十进制，最多6位小数。');if(['temporary','unplanned'].includes(a)){if(s.registrations[a])e.push('此真实发生在本地已登记；请查看原结果，不换键再收。');if(q!==null&&q>120000000n)e.push('超过本例交接/许可120的限定范围，不得自动超收。');if(!d.receivedAt)e.push('实际交接时刻必填。');if(a==='temporary'){if(d.weightKind==='measured'&&(units(d.weight)===null))e.push('实测重量须为非负十进制，不能空白冒0。');if(d.weightKind==='unmeasured'&&!d.weightReason.trim())e.push('未测须指定原因及本例原件依据。');}}if(a==='bind'){if(s.legacy.bindingId)e.push('本例已补认，请查原绑定；不再重复补认。');if(q!==null&&(q>units(s.legacy.physical)-units(s.legacy.bound)||q>120000000n))e.push('本次绑定超原未绑定量或采购可承接预算。');}if(a==='confirm'){if(!s.legacy.bindingId)e.push('先取得真实sourceBinding；不能凭采购号直接确认。');if(q!==null&&q>units(s.legacy.bound)-confirmed(s))e.push('确认量超原绑定尚未确认范围。');if(d.inheritance==='approved_parent_price_copy'&&(!s.legacy.rootPrice||d.quantity!=='40'))e.push('本例父价复制只覆盖已有真实父价及40kg指定批准；缺源不得默认继承。');}if(a==='price'){const scope=scopeQuantity(s,d.scope);if(scope<=0n)e.push('原scope不存在或无剩余覆盖量。');if(q!==null&&q!==scope)e.push('本例只计所选existing_scope的全部当前范围；部分计价须另走new_part，本轮未制作。');if(d.price!=='18.5000')e.push('本例批准仅覆盖18.5000 CNY/kg；变价/0价须独立证据，不能默认准入。');}return e;}
function legacyReducer(s,a){if(a.type==='RESET_TRANSIENT')return {...s,panel:null,error:'',ack:false,queried:false};if(a.type==='FIELD')return {...s,[a.key]:a.value};if(a.type==='DRAFT')return {...s,drafts:{...s.drafts,[s.action]:{...s.drafts[s.action],[a.key]:a.value}},ack:false,error:''};if(a.type!=='COMMIT')return s;if(validate(s).length||!s.ack)return s;const key=s.action,d=structuredClone(s.drafts[key]),number=s.history.length+1;let legacy=structuredClone(s.legacy),registrations={...s.registrations},result;
 if(key==='temporary'||key==='unplanned'){result={goodsReceiptId:key==='temporary'?'GR-2026-0101':'GR-2026-0102',receiptLineIds:[`GRL-2026-${key==='temporary'?'0101':'0102'}`],inventoryTxnId:`INV-2026-${key==='temporary'?'0101':'0102'}`,quantity:d.quantity,uom:key==='temporary'?'piece':'kg',weightKg:key==='temporary'?(d.weightKind==='measured'?d.weight:null):undefined,ownership:key==='unplanned'?d.ownership:'self'};registrations[key]=result;}
 if(key==='bind'){legacy.bound=d.quantity;legacy.bindingId='BIND-2026-0101';legacy.version++;result={goodsReceiptId:legacy.goodsReceiptId,bindingIds:[legacy.bindingId],quantity:d.quantity,inventoryDelta:'0'};}
 if(key==='confirm'){const scope=`SCOPE-2026-C${number}`,inherit=d.inheritance==='approved_parent_price_copy';const price=inherit?{id:`COM-2026-INH-${number}`,unitPrice:legacy.rootPrice.unitPrice,from:legacy.rootPrice.id,previous:null}:null;const c={id:`CONF-2026-${number}`,scope,quantity:d.quantity,price};legacy.confirmations.push(c);legacy.version++;result={goodsReceiptId:legacy.goodsReceiptId,confirmations:[{clientLineKey:`CONF-${number}`,receiptLineId:legacy.lineId,confirmationId:c.id,confirmedQuantity:{value:d.quantity,uomId:'DRILL-UOM-KG'},pricingScopeId:scope,inheritedCommercialRevisionId:price?.id||null}],inventoryDelta:'0'};}
 if(key==='price'){const previous=currentPrice(s,d.scope);const price={id:`COM-2026-${number}`,unitPrice:d.price,previous:previous?.id||null,from:null};if(d.scope==='root')legacy.rootPrice=price;else legacy.confirmations=legacy.confirmations.map(c=>c.scope===d.scope?{...c,price}:c);legacy.priceRevisions.push({scope:d.scope,...price});legacy.version++;result={valuationDifferenceIds:[],commercialRevisions:[{clientLineKey:`PRICE-${number}`,receiptLineId:legacy.lineId,pricingScopeId:d.scope==='root'?'SCOPE-2026-ROOT':d.scope,commercialRevisionId:price.id}],inventoryDelta:'0'};}
 return {...s,legacy,registrations,results:{...s.results,[key]:result},history:[...s.history,{number,action:key,draft:d,result}],panel:'result',ack:false,error:''};}

// Navigation purpose has no business authority. Private metadata only prevents old public state from steering current UI.
const navigationOwners=new Map();
const navigationOperations=new WeakMap();
const navigationCanonical=x=>Array.isArray(x)?'['+x.map(navigationCanonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+navigationCanonical(x[k])).join(',')+'}':JSON.stringify(x);
function ownNavigationInitial(s){const id='Q4-WH-NAV-'+globalThis.crypto.randomUUID(),next={...s,_navigationOwnerId:id};navigationOwners.set(id,{current:navigationCanonical(next),generation:0});return next;}
export const initial=()=>ownNavigationInitial(initialBody());
const navigationOwner=s=>navigationOwners.get(s?._navigationOwnerId);
function navigationCurrent(s){try{return navigationOwner(s)?.current===navigationCanonical(s);}catch{return false;}}
export function receivingNavigation(s,intent){
 const result={kind:'read-only-navigation-not-business',intent:intent??null,status:'none',canFocus:false,reason:'',hasOwner:Boolean(navigationOwner(s)),cursorMatches:navigationCurrent(s),effects:{business:false,received:false,accepted:false,permissionGranted:false}};
 if(intent===null||intent===undefined)return result;
 if(intent!=='receipt-price')return {...result,status:'invalid',reason:'导航目的未获识别；保留当前任务，不自动切换。'};
 if(!result.hasOwner||!result.cursorMatches)return {...result,status:'protected',reason:'原会话当前定位不可验证；保留原任务、输入和原尝试，不从导航恢复或重建。'};
 if(s.mode!=='normal')return {...result,status:'protected',reason:s.mode==='unknown'?'当前原结果未知，先保原尝试核查；价格导航不能清原请求号或另造收货。':s.mode==='denied'?'当前读取范围不足，导航不恢复读取权或办理资格。':s.mode==='offline'?'当前离线，只保原输入与原尝试，不以导航重提。':'当前来源未齐，导航不把缺源变成可办理。'};
 if(s.pending!=null||s.inFlight===true||s.busy===true)return {...result,status:'protected',reason:'原任务仍有未决或正在处理的尝试，保原输入和状态，不自动切换。'};
 if(s.panel)return {...result,status:'protected',reason:'当前详情或结果窗口仍打开，保留原窗口与焦点；返回原任务后可再选择价格责任。'};
 const defaults=initialBody().drafts,current=s.drafts?.[s.action],target=s.drafts?.price;
 if(!defaults[s.action]||!current||!target||typeof current!=='object'||typeof target!=='object'||Object.keys(target).sort().join(',')!==Object.keys(defaults.price).sort().join(',')||Object.values(target).some(v=>typeof v!=='string'))return {...result,status:'protected',reason:'当前任务或价格责任输入定位未齐，保原状态，先由本岗核对。'};
 if(s.action==='price')return {...result,status:'focused',reason:'当前已在既有分量价格任务，原输入、范围与后继责任保持；导航未执行业务。'};
 const saved=(s.history||[]).some(h=>h.action===s.action&&navigationCanonical(h.draft)===navigationCanonical(current));
 if(!saved&&navigationCanonical(current)!==navigationCanonical(defaults[s.action]))return {...result,status:'protected',reason:'当前任务有未完编辑，已保留原输入；先继续原任务，价格责任说明可单独阅读。'};
 if(s.ack||s.error)return {...result,status:'protected',reason:'原任务仍有确认或待处理提示，保留原确认与输入；导航不代你清除或改签。'};
 return {...result,status:'ready',canFocus:true,reason:'仅可聚焦本工作区既有价格责任；沿本页独立收货对照，不接收采购对象或生成事实。'};
}
export function reducer(s,a){
 const owner=navigationOwner(s),key=navigationCanonical({input:s,action:a}),cached=navigationOperations.get(s)?.get(key);
 if(cached&&owner&&cached.ownerId===s._navigationOwnerId&&cached.generation===owner.generation&&cached.current===owner.current)return structuredClone(cached.result);
 const current=navigationCurrent(s);
 let next;
 if(a.type==='NAVIGATION_INTENT'){
  const view=receivingNavigation(s,a.intent);if(!view.canFocus)return s;
  next={...s,action:'price',panel:null,error:'',ack:false,queried:false};
 }else next=legacyReducer(s,a);
 // Losing the old private session never creates a new owner from public state or a legacy snapshot.
 if(current&&next?._navigationOwnerId===s._navigationOwnerId){
  const after=navigationCanonical(next);
  if(after!==owner.current){owner.current=after;owner.generation++;let entries=navigationOperations.get(s);if(!entries){entries=new Map();navigationOperations.set(s,entries);}entries.set(key,{ownerId:s._navigationOwnerId,generation:owner.generation,current:after,result:structuredClone(next)});}
 }
 return next;
}
