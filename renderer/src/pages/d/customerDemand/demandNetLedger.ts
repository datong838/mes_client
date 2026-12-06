// @ts-nocheck — 视觉稿原样移植
import catalog from './demandNetLedgerCatalog.json' with {type:'json'};
import {hashDemand,canonicalDemand} from './demandDraftHash.js';
import {isCalendarDate,isOffsetDateTime}from'../../../components/visualShared/calendarTime.js';
const sources=new WeakMap(),captures=new WeakMap(),uid=()=>crypto.randomUUID(),copy=x=>structuredClone(x),same=(a,b)=>canonicalDemand(a)===canonicalDemand(b);
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i,POS=/^[1-9][0-9]*$/,Q=/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/,MAX=9223372036854775807n;
const id=x=>typeof x==='string'?x.toLowerCase():x,eq=(a,b)=>id(a)===id(b),key=r=>id(r.tenant_id)+':'+id(r.id);
const tableNames=Object.keys(catalog.tables),MAX_ROWS=4000;
function rawNumeric(s){if(typeof s!=='string'||! /^-?(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(s))throw Error('不是有限numeric(20,6)文本。');return s.startsWith('-')?-parseDemandNetQuantity(s.slice(1)):parseDemandNetQuantity(s);}
export const demandNetScenarios=freeze({normal:'完整历史正反与关闭重开',fractional:'六位小数逐微量核对',exact_zero:'全额试算至剩余零',many_rows:'504行，末行为冲销',over_reverse:'多次冲销累计超原量',over_reopen:'多次重开累计超原关闭',missing_parent:'缺冲销原父',cross_revision_reverse:'跨修订冲销依据未交',cross_revision_reopen:'跨修订重开依据未交',legacy_head:'旧需求固定版未知',legacy_unknown:'旧来源三元组未知',mixed_native:'native来源半组',negative_remaining:'总量小于已消费',unknown_status:'状态无本地效力解释',duplicate_id:'重复真实行身份'});
export function parseDemandNetQuantity(s,{positive=false}={}){if(typeof s!=='string'||!Q.test(s))throw Error('数量须为准确十进制文本，最多14整数位和6小数位。');const [a,b='']=s.split('.'),n=BigInt(a)*1000000n+BigInt(b.padEnd(6,'0'));if(positive&&n<=0n)throw Error('原量及每条行须严格大于0。');return n;}
export function formatDemandNetQuantity(n){const sign=n<0n?'-':'',a=n<0n?-n:n;return sign+(a/1000000n).toString()+'.'+(a%1000000n).toString().padStart(6,'0');}
const obs=c=>({epoch:c.epoch,reader:c.reader,readerMode:c.readerMode});
// These are independent LOCAL INPUT ROW EXAMPLES. Local rows/interpretation
// records exist in this owner; their reference UUIDs do NOT assert enterprise
// receipt/approval/command registration. All business admission remains false.
export function createDemandNetExample(scenario='normal'){
 if(!Object.hasOwn(demandNetScenarios,scenario))throw Error('请选择指定本地剩余数量示例数据。');
 const now=Date.now(),at=n=>new Date(now-3600000+n*1000).toISOString(),tenant=uid(),actor=uid(),demand=uid(),uom=uid(),orderLine=uid(),r1=uid(),r2=uid(),command=uid(),journal=[],
 common=(n)=>({id:uid(),tenant_id:tenant,created_at:at(n),created_by:actor}),proof=(row,purpose,reference=null)=>journal.push({id:row.command_receipt_id||row.receipt_id,kind:'local_input_row_interpretation',rowId:row.id,tenantId:tenant,demandId:demand,demandRevisionId:row.demand_revision_id,quantity:row.quantity,uomId:uom,purpose,reference,effectiveAt:row.effective_at,formalReceiptVerified:false});
 let quantities={original:'300.000000',old:'350.000000',forward:'100.000000',reverse:'40.000000',close:'50.000000',reopen:'10.000000'};
 if(scenario==='fractional')quantities={original:'1.000001',old:'1.000001',forward:'0.300001',reverse:'0.100000',close:'0.200000',reopen:'0.050000'};
 if(scenario==='exact_zero')quantities={original:'100',old:'100',forward:'30',reverse:null,close:'20',reopen:null};
 if(scenario==='negative_remaining')quantities.original='50';
 const revision=(rid,no,previous,quantity,n)=>({...common(n),id:rid,effective_at:at(n),command_revision_id:command,receipt_id:uid(),policy_revision_id:null,approval_id:null,evidence_revision_id:null,demand_id:demand,revision_no:no,previous_id:previous,quantity,uom_id:uom,authorization_state:'draft',authorized_until:null});
 const revisions=[revision(r1,'1',null,quantities.old,1),revision(r2,'2',r1,quantities.original,10)];
 const root={...common(0),id:demand,version:'9007199254740993',status:'local_input_example',partner_id:null,kind:'forecast',item_id:uid(),spec_revision_id:null,quantity:quantities.original,uom_id:uom,source_key:'LOCAL-NET-INPUT-'+demand,authorized_until:null,current_revision_id:r2};
 const conv=(quantity,original=null,rev=r1,n=3)=>{const row={...common(n),version:'1',status:'local_counted',demand_id:demand,order_line_id:orderLine,quantity,uom_id:uom,reverses_id:original,demand_revision_id:rev,effective_at:at(n),command_receipt_id:uid()};proof(row,original?'conversion_reverse':'conversion_forward',original);return row;};
 const close=(quantity,original=null,rev=r1,n=4)=>{const row={...common(n),effective_at:at(n),command_revision_id:command,receipt_id:uid(),policy_revision_id:null,approval_id:null,evidence_revision_id:null,demand_id:demand,demand_revision_id:rev,kind:original?'reopen':'close',quantity,uom_id:uom,original_close_id:original};proof(row,original?'reopen':'close',original);return row;};
 let conversions=[conv(quantities.forward)],closures=[close(quantities.close)];
 if(quantities.reverse)conversions.push(conv(quantities.reverse,conversions[0].id,r1,11));if(quantities.reopen)closures.push(close(quantities.reopen,closures[0].id,r1,12));
 if(scenario==='many_rows'){journal.length=0;revisions[0].quantity='1000';revisions[1].quantity='1000';root.quantity='1000';conversions=Array.from({length:503},(_,i)=>conv('1',null,r1,3+i));conversions.push(conv('0.500000',conversions[0].id,r1,600));closures=[];}
 if(scenario==='over_reverse')conversions.push(conv('70',conversions[0].id,r1,13));
 if(scenario==='over_reopen')closures.push(close('45',closures[0].id,r1,13));
 if(scenario==='missing_parent'){conversions[1].reverses_id=uid();journal.find(j=>j.rowId===conversions[1].id).reference=conversions[1].reverses_id;}
 if(scenario==='cross_revision_reverse'){conversions[1].demand_revision_id=r2;journal.find(j=>j.rowId===conversions[1].id).demandRevisionId=r2;}
 if(scenario==='cross_revision_reopen'){closures[1].demand_revision_id=r2;journal.find(j=>j.rowId===closures[1].id).demandRevisionId=r2;}
 if(scenario==='legacy_unknown'){const r=conversions[0];r.demand_revision_id=null;r.effective_at=null;r.command_receipt_id=null;}
 if(scenario==='mixed_native')conversions[0].effective_at=null;
 if(scenario==='legacy_head')root.current_revision_id=null;
 if(scenario==='unknown_status')conversions[0].status='reversed';
 if(scenario==='duplicate_id')conversions.push(copy(conversions[0]));
 const tables={demand_request:[root],demand_request_revision:revisions,demand_conversion:conversions,demand_closure_movement:closures};
 const handle=Object.freeze({kind:'local_demand_net_input_owner'});sources.set(handle,{scenario,epoch:0,reader:true,readerMode:'complete',tables:freeze(tables),journal:freeze(journal),asOf:new Date(now).toISOString(),uomName:'支',inflight:false,latest:null,qualification:freeze({enterpriseSource:false,formalReceipts:false,approvedDemand:false,source139Guard:false,currentIAM:false,canConvert:false}),interpretation:freeze({code:'demand-net.local-input.1',meaning:'本示例数据明确登记的local_counted行参与数量计算，不据任意status猜正式效力；原UUID只定位本地行。',conversionStatus:'local_counted'})});return handle;
}
export function setDemandNetReadScene(h,patch){const c=sources.get(h);if(!c)return false;if(typeof patch?.reader==='boolean')c.reader=patch.reader;if(['complete','first500','no_closures'].includes(patch?.readerMode))c.readerMode=patch.readerMode;c.epoch++;return true;}
function observedFrame(c){const rows=copy(c.tables),all=c.tables.demand_conversion;if(c.readerMode==='first500')rows.demand_conversion=rows.demand_conversion.slice(0,500);if(c.readerMode==='no_closures')delete rows.demand_closure_movement;const coverage={};for(const n of tableNames){const expected=c.tables[n],actual=rows[n];coverage[n]={captured:Array.isArray(actual),complete:Array.isArray(actual)&&actual.length===expected.length&&expected.every((r,i)=>same(r,actual[i])),expectedCount:expected.length,observedCount:Array.isArray(actual)?actual.length:null};}return {scope:{tenantId:c.tables.demand_request[0].tenant_id,demandId:c.tables.demand_request[0].id,asOf:c.asOf},tables:rows,coverage,journal:copy(c.journal),interpretation:c.interpretation,qualification:c.qualification};}
export function inspectDemandNetSource(h){const c=sources.get(h);if(!c)return freeze({state:'owner_ended',scenario:null,frame:null});if(!c.reader)return freeze({state:'denied',scenario:c.scenario,frame:null});return freeze(copy({state:'readable',scenario:c.scenario,observation:obs(c),uomName:c.uomName,frame:observedFrame(c)}));}
export function getDemandNetLatest(h){const c=sources.get(h);return c?.reader?c.latest:null;}
function validText(s){if(typeof s!=='string')return false;try{canonicalDemand(s);return true;}catch{return false;}}
function rowIssues(name,row){const errors=[],def=catalog.tables[name].definition;if(!row||typeof row!=='object'||Array.isArray(row))return ['ROW_NOT_OBJECT'];for(const k of Object.keys(row))if(!def.columns.some(c=>c.name===k))errors.push('UNREGISTERED_COLUMN:'+k);
 for(const col of def.columns){const x=row[col.name];if(!Object.hasOwn(row,col.name)){errors.push('MISSING_COLUMN:'+col.name);continue;}if(x===null){if(!col.nullable)errors.push('NONNULL:'+col.name);continue;}let ok=false;
  if(col.type==='uuid')ok=typeof x==='string'&&UUID.test(x);else if(col.type==='bigint')ok=typeof x==='string'&&POS.test(x)&&BigInt(x)<=MAX;else if(col.type==='timestamptz')ok=typeof x==='string'&&isOffsetDateTime(x);else if(col.type==='date')ok=typeof x==='string'&&isCalendarDate(x);else if(col.type==='numeric(20,6)'){try{rawNumeric(x);ok=true;}catch{}}
  else if(col.type==='text'||col.type.startsWith('varchar('))ok=validText(x)&&(col.type==='text'||[...x].length<=Number(col.type.match(/\d+/)[0]));if(!ok)errors.push('COLUMN_TYPE:'+col.name);
 }return errors;
}
// Finite arithmetic audit. A caller-shaped frame never gains source authority:
// business qualification and canConvert remain FALSE even with valid math.
export function auditDemandNetFrame(frame){
 const issues=[],pending=[],issue=(code,table,id)=>issues.push({code,table,id}),wait=(code,table,id)=>pending.push({code,table,id});
 if(!frame?.scope||!UUID.test(frame.scope.tenantId||'')||!UUID.test(frame.scope.demandId||'')||!isOffsetDateTime(frame.scope.asOf))return finish('failed',null,[{code:'INVALID_CAPTURE_SCOPE_OR_CUTOFF',table:'scope',id:null}],[]);
 for(const n of tableNames){if(Array.isArray(frame?.tables?.[n])&&frame.tables[n].length>MAX_ROWS)wait('LOCAL_ROW_BUDGET_EXCEEDED',n,null);if(!frame?.coverage?.[n]?.complete||!Array.isArray(frame?.tables?.[n]))wait('FULL_TABLE_NOT_CAPTURED',n,null);}
 if(pending.length)return finish('incomplete',null,issues,pending);
 const t=frame.tables,s=frame.scope;
 for(const n of tableNames){const seen=new Set();for(const r of t[n]){for(const code of rowIssues(n,r))issue(code,n,r?.id||null);if(r&&typeof r.id==='string'){const k=key(r);if(seen.has(k))issue('DUPLICATE_ROW_ID',n,r.id);seen.add(k);if(!eq(r.tenant_id,s?.tenantId))issue('CROSS_TENANT',n,r.id);}}}
 if(issues.length)return finish('failed',null,issues,pending);
 for(const n of tableNames){const def=catalog.tables[n].definition;for(const cols of [def.primary_key,...def.unique]){const seen=new Set();for(const row of t[n]){if(cols.some(k=>row[k]===null))continue;const values=cols.map(k=>def.columns.find(c=>c.name===k)?.type==='uuid'?id(row[k]):row[k]),k=JSON.stringify(values);if(seen.has(k))issue('DUPLICATE_DECLARED_KEY:'+cols.join(','),n,row.id);seen.add(k);}}}
 if(issues.length)return finish('failed',null,issues,pending);
 for(const n of ['demand_request_revision','demand_closure_movement'])for(const r of t[n])if(rawNumeric(r.quantity)<=0n)issue('PHYSICAL_POSITIVE_QUANTITY_REQUIRED',n,r.id);
 for(const r of t.demand_conversion){const nulls=[r.demand_revision_id,r.effective_at,r.command_receipt_id].filter(x=>x===null).length;if(nulls!==0&&nulls!==3)issue('PARTIAL_NATIVE_SOURCE_GROUP','demand_conversion',r.id);if(nulls===0&&rawNumeric(r.quantity)<=0n)issue('NATIVE_CONVERSION_POSITIVE_REQUIRED','demand_conversion',r.id);}
 if(issues.length)return finish('failed',null,issues,pending);
 const roots=t.demand_request.filter(r=>eq(r.id,s.demandId));if(roots.length!==1||t.demand_request.length!==1){issue('EXACTLY_ONE_DEMAND_ROOT_REQUIRED','demand_request',null);return finish('failed',null,issues,pending);}const root=roots[0];if(root.current_revision_id===null){wait('LEGACY_CURRENT_REVISION_NOT_SUPPLIED','demand_request',root.id);return finish('incomplete',null,issues,pending);}const revisions=new Map(t.demand_request_revision.map(r=>[id(r.id),r])),current=revisions.get(id(root.current_revision_id));
 if(!current||!eq(current.demand_id,root.id)||!eq(current.uom_id,root.uom_id)){issue('CURRENT_REVISION_PARENT_OR_UOM','demand_request',root.id);return finish('failed',null,issues,pending);}
 const chain=new Set();let r=current;while(r){if(chain.has(id(r.id))){issue('REVISION_CYCLE','demand_request_revision',r.id);break;}chain.add(id(r.id));if(new Date(r.effective_at)>new Date(s.asOf))wait('REVISION_EFFECTIVITY_AFTER_CAPTURE_CUTOFF','demand_request_revision',r.id);if(!eq(r.tenant_id,root.tenant_id)||!eq(r.demand_id,root.id)||!eq(r.uom_id,root.uom_id)){issue('REVISION_ROOT_OR_UOM','demand_request_revision',r.id);break;}if(r.previous_id===null){if(r.revision_no!=='1')issue('REVISION_CHAIN_START','demand_request_revision',r.id);break;}const previous=revisions.get(id(r.previous_id));if(!previous){wait('MISSING_PREVIOUS_REVISION','demand_request_revision',r.id);break;}if(BigInt(previous.revision_no)+1n!==BigInt(r.revision_no))issue('REVISION_SEQUENCE','demand_request_revision',r.id);r=previous;}
 if(root.quantity!==current.quantity&&!sameQuantity(root.quantity,current.quantity))issue('ROOT_CURRENT_QUANTITY_MISMATCH','demand_request',root.id);
 for(const revision of revisions.values()){
  if(!eq(revision.demand_id,root.id)||!eq(revision.uom_id,root.uom_id))issue('REVISION_ROOT_OR_UOM','demand_request_revision',revision.id);
  if(!chain.has(id(revision.id)))wait('NON_CURRENT_CHAIN_REVISION_REQUIRES_INTERPRETATION','demand_request_revision',revision.id);
  if(revision.previous_id!==null){const prev=revisions.get(id(revision.previous_id));if(prev&&BigInt(prev.revision_no)+1n!==BigInt(revision.revision_no))issue('REVISION_SEQUENCE','demand_request_revision',revision.id);}
 }
 const detectCycles=(rows,field,name)=>{const index=new Map(rows.map(x=>[id(x.id),x]));for(const row of rows){const path=new Set();let cur=row;while(cur&&cur[field]!==null){if(path.has(id(cur.id))){issue(field==='reverses_id'?'REVERSE_CYCLE':'CLOSURE_CYCLE',name,row.id);break;}path.add(id(cur.id));if(eq(cur[field],cur.id)){issue(field==='reverses_id'?'SELF_REVERSE':'SELF_REOPEN',name,cur.id);break;}cur=index.get(id(cur[field]));}}};
 detectCycles(t.demand_conversion,'reverses_id','demand_conversion');detectCycles(t.demand_closure_movement,'original_close_id','demand_closure_movement');
 if(issues.length)return finish('failed',null,issues,pending);
 const journal=new Map();for(const j of frame.journal||[]){if(journal.has(id(j.rowId)))issue('DUPLICATE_INTERPRETATION','journal',j.rowId);journal.set(id(j.rowId),j);}
 const check=(row,n,receipt,purpose,reference)=>{
  if(!eq(row.demand_id,root.id)||!eq(row.uom_id,root.uom_id))issue('LEG_ROOT_OR_UOM',n,row.id);
  if(!row.demand_revision_id||!row.effective_at||!receipt){wait('LEGACY_OR_UNINTERPRETED_NATIVE_SOURCE',n,row.id);return false;}
  if(!chain.has(id(row.demand_revision_id)))wait('LEG_REVISION_OUTSIDE_COMPLETE_CURRENT_CHAIN',n,row.id);
  const j=journal.get(id(row.id));if(!j||j.kind!=='local_input_row_interpretation'||!eq(j.id,receipt)||!eq(j.tenantId,root.tenant_id)||!eq(j.demandId,root.id)||!eq(j.demandRevisionId,row.demand_revision_id)||!eq(j.uomId,row.uom_id)||j.quantity!==row.quantity||j.purpose!==purpose||!eq(j.reference,reference)||j.effectiveAt!==row.effective_at)wait('EXACT_LOCAL_EFFECT_INTERPRETATION_MISSING',n,row.id);
  if(new Date(row.effective_at).getTime()>new Date(s.asOf).getTime())wait('EFFECTIVITY_AFTER_CAPTURE_CUTOFF',n,row.id);
  return true;
 };
 const conv=new Map(t.demand_conversion.map(r=>[id(r.id),r])),closes=new Map(t.demand_closure_movement.map(r=>[id(r.id),r])),reverseUsed=new Map(),reopenUsed=new Map();let forward=0n,reverse=0n,closed=0n,reopened=0n;
 for(const row of t.demand_conversion){
  const triple=[row.demand_revision_id,row.effective_at,row.command_receipt_id],nulls=triple.filter(x=>x===null).length;if(nulls!==0&&nulls!==3){issue('PARTIAL_NATIVE_SOURCE_GROUP','demand_conversion',row.id);continue;}
  if(row.status!==frame.interpretation?.conversionStatus)wait('UNPROVEN_CONVERSION_STATUS_EFFECT','demand_conversion',row.id);
  if(!check(row,'demand_conversion',row.command_receipt_id,row.reverses_id?'conversion_reverse':'conversion_forward',row.reverses_id))continue;
  const q=parseDemandNetQuantity(row.quantity,{positive:true});if(row.reverses_id){const original=conv.get(id(row.reverses_id));if(!original){wait('MISSING_REVERSE_ORIGINAL','demand_conversion',row.id);continue;}if(original.demand_revision_id===null||original.effective_at===null||original.command_receipt_id===null){wait('REVERSE_PARENT_NATIVE_BASIS_UNRESOLVED','demand_conversion',row.id);continue;}if(eq(original.id,row.id)||original.reverses_id!==null){wait('REVERSE_OF_REVERSE_UNSUPPORTED','demand_conversion',row.id);continue;}if(!eq(original.demand_id,row.demand_id)||!eq(original.uom_id,row.uom_id)||!eq(original.order_line_id,row.order_line_id))issue('REVERSE_ORIGINAL_ROOT_UOM_ORDER_LINE','demand_conversion',row.id);if(!eq(original.demand_revision_id,row.demand_revision_id))wait('CROSS_REVISION_REVERSE_BASIS_NOT_SUPPLIED','demand_conversion',row.id);const used=(reverseUsed.get(id(original.id))||0n)+q;reverseUsed.set(id(original.id),used);if(used>parseDemandNetQuantity(original.quantity,{positive:true}))issue('CUMULATIVE_REVERSE_EXCEEDS_ORIGINAL','demand_conversion',row.id);reverse+=q;}else forward+=q;
 }
 for(const row of t.demand_closure_movement){
  if(!['close','reopen'].includes(row.kind)||row.kind==='close'&&row.original_close_id!==null||row.kind==='reopen'&&row.original_close_id===null){issue('CLOSURE_KIND_AND_PARENT','demand_closure_movement',row.id);continue;}
  check(row,'demand_closure_movement',row.receipt_id,row.kind,row.original_close_id);const q=parseDemandNetQuantity(row.quantity,{positive:true});if(row.kind==='reopen'){const original=closes.get(id(row.original_close_id));if(!original){wait('MISSING_ORIGINAL_CLOSE','demand_closure_movement',row.id);continue;}if(original.kind!=='close'||eq(original.id,row.id))issue('REOPEN_REQUIRES_ORIGINAL_CLOSE','demand_closure_movement',row.id);if(!eq(original.demand_id,row.demand_id)||!eq(original.uom_id,row.uom_id))issue('REOPEN_ORIGINAL_ROOT_UOM','demand_closure_movement',row.id);if(!eq(original.demand_revision_id,row.demand_revision_id))wait('CROSS_REVISION_REOPEN_BASIS_NOT_SUPPLIED','demand_closure_movement',row.id);const used=(reopenUsed.get(id(original.id))||0n)+q;reopenUsed.set(id(original.id),used);if(used>parseDemandNetQuantity(original.quantity,{positive:true}))issue('CUMULATIVE_REOPEN_EXCEEDS_CLOSE','demand_closure_movement',row.id);reopened+=q;}else closed+=q;
 }
 if(pending.length)return finish('incomplete',null,issues,pending);
 const original=parseDemandNetQuantity(current.quantity,{positive:true}),netConverted=forward-reverse,netClosed=closed-reopened,remaining=original-netConverted-netClosed;
 if(netConverted<0n||netClosed<0n)issue('NEGATIVE_NET_CONSUMPTION','totals',root.id);if(remaining<0n)issue('NEGATIVE_REMAINING_NOT_CLAMPED','totals',root.id);
 const totals=Object.fromEntries(Object.entries({original,forward,reverse,netConverted,closed,reopened,netClosed,remaining}).map(([k,v])=>[k,formatDemandNetQuantity(v)]));
 return finish(issues.length?'failed':'local_arithmetic_valid',totals,issues,pending);
}
function sameQuantity(a,b){return rawNumeric(a)===rawNumeric(b);}
function finish(state,totals,issues,pending){return freeze({state,totals,issues,pending,sourceCompleteForBusiness:false,availableToConvert:null,canConvert:false,scope:'四份来源数据页面输入剩余数量演算；不证明正式需求授权、receipt效力、外部FK、当前IAM/期间/价格信用或转单资格'});}
export async function captureDemandNetLedger(h){const c=sources.get(h);if(!c||!c.reader)return {ok:false,state:c?'denied':'owner_ended'};if(c.inflight)return {ok:false,state:'inflight'};c.inflight=true;const before=obs(c),frame=observedFrame(c);try{const frameDigest=await hashDemand(frame);if(!c.reader||!same(before,obs(c)))return {ok:false,state:'changed_during_capture'};const result=auditDemandNetFrame(frame),token=Object.freeze({kind:'local_demand_net_capture'});captures.set(token,{source:h,observation:before,frame:freeze(frame),frameDigest,result});c.latest=token;return {ok:true,state:result.state,token};}finally{c.inflight=false;}}
export function readDemandNetCapture(token){const r=captures.get(token);if(!r)return freeze({state:'owner_ended',data:null});const c=sources.get(r.source);if(!c||!c.reader)return freeze({state:'denied',data:null});const current=same(r.observation,obs(c));return freeze(copy({state:'readable',current,data:{frame:r.frame,frameDigest:r.frameDigest,result:r.result},canConvert:false}));}
export function previewDemandNetQuantity(token,value){const r=captures.get(token),visible=readDemandNetCapture(token);if(!r||!visible.data)return freeze({state:visible.state,quantity:null});if(!visible.current)return freeze({state:'stale_capture',quantity:null});if(r.result.state!=='local_arithmetic_valid')return freeze({state:r.result.state,quantity:null});let q;try{q=parseDemandNetQuantity(value,{positive:true});}catch(e){return freeze({state:'invalid_quantity',quantity:null,reason:e.message});}const remaining=parseDemandNetQuantity(r.result.totals.remaining);if(q>remaining)return freeze({state:'quantity_exceeded',quantity:null,remaining:r.result.totals.remaining});return freeze({state:'local_preview_only',quantity:value,remainingAfter:formatDemandNetQuantity(remaining-q),canConvert:false,nativeRequest:null,nativeResponse:null,meaning:'只算本示例数据余额，不创建转换行、订单行、批准或回执'});}
