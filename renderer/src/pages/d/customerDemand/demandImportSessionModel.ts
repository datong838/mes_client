// @ts-nocheck — 视觉稿原样移植
import {isCalendarDate,isOffsetDateTime} from '../../../components/visualShared/calendarTime.js';
import catalog from './demandImportContractCatalog.json' with {type:'json'};
import {canonicalDemand,hashDemand} from './demandDraftHash.js';
// All identities here belong to a NEW local source group. No uploaded/approved
// enterprise document, trusted137 source, public-query registration or writer.
const contexts=new WeakMap(),owners=new WeakMap(),states=new WeakMap();
const uid=()=>crypto.randomUUID(),copy=x=>structuredClone(x),eq=(a,b)=>canonicalDemand(a)===canonicalDemand(b);
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const columns=['source_key','kind','item_code','quantity','uom_code','partner_code','spec_code','authorized_until'];
const kinds=['forecast','firm','stock_authorized','sample','customer_material','internal_replenishment'];
export const demandImportLimits=freeze({bytes:1048576,rows:5000,nativePage:500,columns,codec:'demand-import.local-csv.1'});
const scalar=s=>typeof s==='string'&&!s.includes('\0')&&!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(s);
const len=s=>typeof s==='string'?[...s].length:-1;
async function rawHash(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');}
const observation=c=>({epoch:c.epoch,reader:c.reader,state:c.state,templateState:c.templateState});
const owner=s=>s?.ownerToken&&owners.get(s.ownerToken);
const readable=o=>!!o&&o.reader&&contexts.get(o.context)?.reader===true;
function invalidate(o){o.prep++;o.read=null;o.confirmed=false;}
function publish(o,error='',notice=''){
 const s=Object.freeze({ownerToken:o.token,inputRevision:o.inputRevision,...(error?{error}:{}),...(notice?{notice}:{})});
 states.set(s,{owner:o,rev:o.inputRevision,prep:o.prep,authority:o.authority});return s;
}
function frame(s,o){const f=states.get(s);return !!f&&f.owner===o&&f.rev===o.inputRevision&&f.prep===o.prep&&f.authority===o.authority;}
function ready(o){const c=contexts.get(o.context);return readable(o)&&o.author&&c.state==='current'&&c.templateState==='allowed'&&!!o.read&&o.read.rev===o.inputRevision&&eq(o.read.observation,observation(c))&&o.read.authority===o.authority&&o.confirmed;}
export function initialDemandImportContext(){
 const handle=Object.freeze({kind:'local_demand_import_sources'}),sources=freeze({tenantId:uid(),actorId:uid(),legalEntityId:uid(),siteId:uid(),template:{id:uid(),datasetSchemaVersion:'local-demand-csv.1',sourceSystem:'local_customer_file',encoding:'UTF-8',columns,origin:'本应用受控合成映射示例数据；非企业签发镜像'},items:[{id:uid(),code:'PROFILE',version:'9007199254740993',uomId:uid(),uomCode:'PCS',dimension:'count'},{id:uid(),code:'ALUMINIUM',version:'7',uomId:uid(),uomCode:'KG',dimension:'mass'}],partners:[{id:uid(),code:'CUSTOMER',version:'5'}],specs:[{id:uid(),code:'SPEC-A',version:'9007199254740993'}],qualification:{trusted137:false,enterpriseTemplateIssued:false,malwareScanVerified:false,uploadServiceVerified:false,publicReadBridgeVerified:false}});
 contexts.set(handle,{sources,epoch:0,reader:true,state:'current',templateState:'allowed',file:null,sequence:0});return handle;
}
export function readDemandImportContext(h){const c=contexts.get(h);if(!c)return freeze({state:'owner_ended',sources:null});if(!c.reader)return freeze({state:'denied',sources:null});return freeze(copy({state:c.state,observation:observation(c),sources:c.sources,file:c.file?{id:c.file.id,name:c.file.name,byteLength:c.file.bytes.length,digest:c.file.digest,formatState:c.file.formatState,formatIssue:c.file.formatIssue}:null}));}
// Scene controls only; they do not grant real IAM/template adoption/scan approval.
export function setDemandImportSourceScene(h,patch){const c=contexts.get(h);if(!c)return false;for(const k of ['reader'])if(typeof patch?.[k]==='boolean')c[k]=patch[k];if(['current','stale'].includes(patch?.state))c.state=patch.state;if(['allowed','stopped'].includes(patch?.templateState))c.templateState=patch.templateState;c.epoch++;return true;}
// CSV dialect is explicitly local: exact ordered headers, comma, quoted fields
// with doubled quotes, CRLF/LF record ends, embedded CR/LF only inside quotes.
// No trimming/coercion, spreadsheet formulas, numeric source row identities,
// hidden exclusion, or arbitrary column mapping. Blank records are errors.
export function parseDemandImportCsv(text){
 if(!scalar(text))throw Error('CSV含NUL或不完整Unicode字符。');if(text.startsWith('\uFEFF'))text=text.slice(1);
 const rows=[];let row=[],cell='',quoted=false,closed=false,atStart=true;
 const cellEnd=()=>{row.push(cell);cell='';closed=false;atStart=true;};
 const rowEnd=()=>{cellEnd();rows.push(row);row=[];};
 for(let i=0;i<text.length;i++){
  const ch=text[i];if(quoted){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=ch;continue;}
  if(ch==='"'){if(!atStart||closed)throw Error('CSV引号须从字段开头开始。');quoted=true;atStart=false;continue;}
  if(ch===','){cellEnd();continue;}
  if(ch==='\r'||ch==='\n'){if(ch==='\r'){if(text[i+1]!=='\n')throw Error('CSV裸CR行结束不受此本地模板支持。');i++;}rowEnd();if(rows.length>5001)throw Error('文件超出5000数据行本地边界。');continue;}
  if(closed)throw Error('CSV闭引号后只允许分隔符或行结束。');cell+=ch;atStart=false;
 }
 if(quoted)throw Error('CSV引号未闭合。');if(cell!==''||row.length||closed||!atStart)rowEnd();
 if(!rows.length||!eq(rows[0],columns))throw Error('CSV列必须与本模板八列及顺序完全相同。');
 if(rows.length-1>5000)throw Error('文件超出5000数据行本地边界。');
 for(const r of rows.slice(1))if(r.length!==columns.length)throw Error('CSV数据列数与模板不符；原文件保留，不补列或忽略坏记录。');
 return rows.slice(1).map((values,i)=>({sourceRowNumber:i+2,values:Object.fromEntries(columns.map((k,j)=>[k,values[j]]))}));
}
export async function attachDemandImportFile(h,{name,bytes}){
 const c=contexts.get(h);if(!c||!c.reader||c.state!=='current')return {ok:false,error:'先恢复当前来源读取。'};
 if(typeof name!=='string'||!scalar(name)||!name.trim()||!(bytes instanceof Uint8Array)||bytes.byteLength>1048576)return {ok:false,error:'须提供有效文件名和不超过1MiB的UTF-8文件字节。'};
 const raw=new Uint8Array(bytes),start=observation(c),digest=await rawHash(raw);
 if(!eq(start,observation(c))||!c.reader||c.state!=='current')return {ok:false,error:'读取摘要期间来源已变化；本次附件未采纳。'};
 let text='',rows=null,issue='';try{text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw);rows=parseDemandImportCsv(text);}catch(e){issue=e.message;}
 c.file={id:uid(),name,bytes:raw,digest,text,rows,formatState:issue?'invalid':'local_format_checked',formatIssue:issue};c.epoch++;
 return {ok:true,fileId:c.file.id,formatIssue:issue};
}
export function readDemandImportFile(h){const c=contexts.get(h);if(!c||!c.reader||!c.file)return null;const f=c.file;return freeze(copy({id:f.id,name:f.name,text:f.text,digest:f.digest,byteLength:f.bytes.length,formatState:f.formatState,formatIssue:f.formatIssue}));}
export function demandImportSampleCsv(mode='mixed'){
 const records=[['A-001','forecast','PROFILE','300.000000','PCS','','',''],['A-002','customer_material','ALUMINIUM','25.5','KG','CUSTOMER','SPEC-A',''],['A-001','forecast','PROFILE','300.000000','PCS','','',''],['A-001','forecast','PROFILE','301','PCS','','',''],['BAD-UNIT','sample','PROFILE','2','KG','','',''],['BAD-ZERO','firm','PROFILE','0','PCS','CUSTOMER','','']];
 const data=mode==='large'?Array.from({length:503},(_,i)=>['PAGE-'+(i+1),'forecast','PROFILE',i===502?'0':'1.000000','PCS','','','']):mode==='valid'?records.slice(0,2):records;
 return columns.join(',')+'\r\n'+data.map(r=>r.map(s=>/[",\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s).join(',')).join('\r\n')+'\r\n';
}
export function initialDemandImportSession(h){const c=contexts.get(h);if(!c||!c.reader||!c.file)return {error:'先读取本地文件原件。'};const token=Object.freeze({kind:'local_demand_import_owner'}),o={token,context:h,caseId:'导入案例'+(++c.sequence),reader:true,author:true,authority:0,inputRevision:0,prep:0,read:null,confirmed:false,input:{fileRevisionId:c.file.id,fileDigest:c.file.digest,duplicatePolicy:'reuse_identical',businessDate:'2026-10-28',reason:'校验本地完整需求文件，逐页核对所有行',delivery:'known'},records:new Map(),received:new Set(),pending:null,inflight:false,currentKey:null,viewed:new Map(),localDiagnostics:null};owners.set(token,o);return publish(o);}
export function setDemandImportAuthority(s,patch){const o=owner(s);if(!o)return {error:'原拥有者已结束。'};for(const k of ['reader','author'])if(typeof patch?.[k]==='boolean')o[k]=patch[k];o.authority++;invalidate(o);return publish(o);}
export function refreshDemandImportSession(s){const o=owner(s);if(!readable(o))return {error:'原拥有者或读取权不足。'};invalidate(o);return publish(o);}
export function updateDemandImportInput(s,patch){const o=owner(s);if(!o)return {error:'原拥有者已结束。'};if(!frame(s,o)||!readable(o)||!o.author||o.pending||o.inflight)return publish(o,'先核本事项当前状态、读写权与原投递。');if(!patch||Object.keys(patch).some(k=>!['duplicatePolicy','businessDate','reason','delivery'].includes(k))||Object.values(patch).some(v=>typeof v!=='string'))return publish(o,'仅接受准确策略、日期、原因、投递场景文本。');if(Object.hasOwn(patch,'duplicatePolicy')&&!['reject','reuse_identical'].includes(patch.duplicatePolicy)||Object.hasOwn(patch,'delivery')&&!['known','unknown'].includes(patch.delivery))return publish(o,'策略或投递场景不在原枚举。');if(eq({...o.input,...patch},o.input))return s;o.input={...o.input,...patch};o.inputRevision++;invalidate(o);return publish(o);}
function issue(o){const c=contexts.get(o.context);if(!['reject','reuse_identical'].includes(o.input.duplicatePolicy)||!['known','unknown'].includes(o.input.delivery))return '策略或投递场景不在原枚举。';if(!readable(o))return '本事项或来源读取权不足。';if(!o.author)return '本事项编制权不足，仍可按原请求号核已办结果。';if(o.pending)return '先按原请求号核本次未知结果。';if(c.state!=='current'||c.templateState!=='allowed')return '来源过期或模板已停用，保原记录只读。';if(!c.file||c.file.id!==o.input.fileRevisionId||c.file.digest!==o.input.fileDigest)return '本事项文件版已被替换；新文件须开新事项，不改原输入。';if(c.file.formatIssue)return '文件格式尚未通过本地模板检查：'+c.file.formatIssue;if(!isCalendarDate(o.input.businessDate)||!scalar(o.input.reason)||len(o.input.reason)<1||len(o.input.reason)>2000||!o.input.reason.trim())return '业务日或办理原因无效。';return '';}
export function readDemandImportSources(s){const o=owner(s);if(!o)return {error:'原拥有者已结束。'};if(!frame(s,o))return publish(o,'原准备帧已过期。');const error=issue(o);if(error)return publish(o,error);invalidate(o);o.read={rev:o.inputRevision,authority:o.authority,observation:observation(contexts.get(o.context))};return publish(o);}
export function confirmDemandImportInput(s,on){const o=owner(s);if(!o)return {error:'原拥有者已结束。'};if(!frame(s,o)||!readable(o)||!o.author)return publish(o,'当前确认帧或权限不足。');o.prep++;o.confirmed=on===true&&!!o.read&&o.read.rev===o.inputRevision&&eq(o.read.observation,observation(contexts.get(o.context)));return publish(o);}
function validateRows(file,p,policy){
 const seen=new Map();return file.rows.map(({values:v,sourceRowNumber})=>{
  const errors=[],item=p.items.find(x=>x.code===v.item_code),partner=p.partners.find(x=>x.code===v.partner_code),spec=p.specs.find(x=>x.code===v.spec_code);
  if(!scalar(v.source_key)||len(v.source_key)<1||len(v.source_key)>2000||!v.source_key.trim())errors.push('SOURCE_KEY_REQUIRED');
  if(!kinds.includes(v.kind))errors.push('DEMAND_KIND_UNSUPPORTED');if(!item)errors.push('ITEM_NOT_FOUND');if(item&&v.uom_code!==item.uomCode)errors.push('UOM_DIMENSION_MISMATCH');
  if(!/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(v.quantity)||BigInt(v.quantity.replace('.','')||'0')<=0n)errors.push('QUANTITY_POSITIVE_DECIMAL_REQUIRED');
  if(v.partner_code&&!partner)errors.push('PARTNER_NOT_FOUND');if(v.spec_code&&!spec)errors.push('SPEC_NOT_FOUND');if(v.authorized_until&&!isOffsetDateTime(v.authorized_until))errors.push('AUTHORIZED_UNTIL_INVALID');
  // A missing stable key is not replaced with sourceRowNumber. Native B/R
  // cannot represent it: refuse whole preview below, retain this file locally.
  const normalized={kind:v.kind,itemCode:v.item_code,quantity:v.quantity,uomCode:v.uom_code,...(v.partner_code?{partnerCode:v.partner_code}:{}),...(v.spec_code?{specCode:v.spec_code}:{}),...(v.authorized_until?{authorizedUntil:v.authorized_until}:{})};
  let status=errors.length?'invalid':'valid';const key=v.source_key,prior=seen.get(key);
  if(!errors.length){if(prior){if(eq(prior,normalized)){status='duplicate_identical';if(policy==='reject')errors.push('DUPLICATE_KEY_REJECTED');}else{status='duplicate_conflict';errors.push('DUPLICATE_CONTENT_CONFLICT');}}else seen.set(key,normalized);}
  return {sourceRowNumber,sourceRowKey:key,status,errorCodes:errors};
 });
}
function projectionRows(rows){return rows.map(({sourceRowKey,status,errorCodes})=>({sourceRowKey,status,errorCodes}));}
function makePage(record,start,pageSize=500){const end=Math.min(start+pageSize,record.rows.length),page={previewBatchId:record.batchId,validationRows:projectionRows(record.rows.slice(start,end)),hasMore:end<record.rows.length};if(page.hasMore){let token=record.cursorByOffset.get(end);if(!token){token='local-preview:'+uid();record.cursorByOffset.set(end,token);record.cursors.set(token,end);}page.nextCursor=token;}return page;}
export async function submitDemandImportPreview(s){
 const o=owner(s);if(!o)return {error:'原拥有者已结束。'};const problem=issue(o);if(!frame(s,o)||problem||!ready(o)||o.inflight)return publish(o,problem||'先阅读并确认本代次完整文件和有限效力。');
 const c=contexts.get(o.context),input=copy(o.input),start={rev:o.inputRevision,prep:o.prep,authority:o.authority,observation:observation(c)},file=c.file;const valid=()=>frame(s,o)&&o.inputRevision===start.rev&&o.prep===start.prep&&o.authority===start.authority&&eq(start.observation,observation(c))&&ready(o)&&!issue(o);
 o.inflight=true;
 try{
  // Independent raw bytes digest and native-input local canonical digest;
  // both await boundaries recheck private input/preparation/source/ACL epochs.
  const digest=await rawHash(file.bytes);if(!valid())return publish(o,'文件摘要期间状态已变化；没有预览回执。');if(digest!==input.fileDigest)return publish(o,'FILE_DIGEST_MISMATCH');
  const rows=validateRows(file,c.sources,input.duplicatePolicy);if(rows.some(r=>len(r.sourceRowKey)<1||len(r.sourceRowKey)>2000||!r.sourceRowKey.trim())){o.localDiagnostics={inputRevision:o.inputRevision,sourceObservation:observation(c),rows:copy(rows)};return publish(o,'稳定来源键缺失或越界；本地保原文件，未造行号占位或原生回执。');}o.localDiagnostics=null;
  const key='local-demand-preview-'+uid(),payload={fileRevisionId:input.fileRevisionId,fileDigest:digest,templateRevisionId:c.sources.template.id,datasetSchemaVersion:c.sources.template.datasetSchemaVersion,sourceSystem:c.sources.template.sourceSystem,duplicatePolicy:input.duplicatePolicy,legalEntityId:c.sources.legalEntityId,siteId:c.sources.siteId};
  const business={businessDate:input.businessDate,reason:input.reason,payload},pureBusiness={schemaVersion:'chain436-business.1',tenantId:c.sources.tenantId,actorId:c.sources.actorId,entryCode:'demand.importPreview',wireVersion:'u22-sales-engineering-plan.design.1',business,captureDependentProofsAllowed:false},nativeRequest={schemaVersion:catalog.roles.nativeRequest.schema.properties.schemaVersion.const,idempotencyKey:key,...business};
  const inputDigest=await hashDemand(nativeRequest);if(!valid())return publish(o,'原输入摘要期间状态已变化；没有预览回执。');
  const record={key,batchId:uid(),rows:freeze(copy(rows)),cursorByOffset:new Map(),cursors:new Map(),inputDigest,input:{identity:{command:catalog.identity.commandCode,unit:catalog.identity.unitKey,av:catalog.identity.actionVariantKey},pureBusiness,logicalRequest:{schemaVersion:'mes.logical-business.design.509.1',actionVariantKey:catalog.identity.actionVariantKey,commandCode:catalog.identity.commandCode,business:pureBusiness},nativeRequest},nativeResponse:null,local:{sourceObservation:start.observation,fileName:file.name,fileByteLength:file.bytes.length,template:copy(c.sources.template),sourceCatalog:copy(c.sources),sourceFile:{id:file.id,name:file.name,text:file.text,byteLength:file.bytes.length,sha256:digest,formatState:file.formatState},codec:'demand-import.local-csv.1',qualification:copy(c.sources.qualification),scope:'业务资料预览，不创建正式需求、订单、批准、固定可执行inputSet或公共查询身份'}};
  record.nativeResponse=freeze({status:'completed',receipt:{receiptId:uid(),commandCode:'demand.importPreview',idempotencyKey:key,resultKind:'preview',completedAt:new Date().toISOString(),replayed:false,affectedObjects:[{objectType:'local_demand_import_preview',objectId:record.batchId,version:'1'}]},result:makePage(record,0)});
  o.records.set(key,record);o.currentKey=null;invalidate(o);
  if(input.delivery==='unknown'){o.pending=Object.freeze({identity:catalog.identity.commandCode,key,inputDigest,locatorId:uid()});return publish(o,'','页面预览已办一次，投递中断；仅按原请求号读原结果。');}
  o.received.add(key);o.currentKey=key;o.viewed.set(key,{authority:o.authority,observation:observation(c),indices:new Set(record.rows.slice(0,500).map((_,i)=>i)),ack:false});return publish(o,'','页面预览原结果已收到；继续核同冻结全部行。');
 }finally{o.inflight=false;}
}
function fixed(o,key){const r=o.records.get(key);return readable(o)&&o.received.has(key)&&r?r:null;}
export function readDemandImportOriginal(s,locator){const o=owner(s);if(!o||!readable(o))return {error:'原拥有者或原结果读取权不足。'};if(!frame(s,o)||!o.pending||locator!==o.pending)return publish(o,'必须使用当前私有原请求号定位，不接受复制/伪造或另一事项定位。');const r=o.records.get(locator.key);if(!r||r.inputDigest!==locator.inputDigest)return publish(o,'原结果未核，不换键重做。');o.received.add(r.key);o.currentKey=r.key;o.pending=null;invalidate(o);o.viewed.set(r.key,{authority:o.authority,observation:observation(contexts.get(o.context)),indices:new Set(r.rows.slice(0,500).map((_,i)=>i)),ack:false});return publish(o,'','原请求号原结果已读到，没有新增回执。');}
export function readDemandImportFixed(s,key){const o=owner(s),r=o&&fixed(o,key);return r?freeze(copy({input:r.input,nativeResponse:r.nativeResponse,inputDigest:r.inputDigest,local:r.local})):null;}
// LOCAL frozen-page reader, not registered importBatch.rows read.2. It never
// calls submit, changes the snapshot or creates a receipt/demand/input_set.
function pageAccess(s,request={},mark){
 if(!request||Object.keys(request).some(k=>!['key','cursor'].includes(k)))return freeze({state:'unsupported_page_parameters',page:null});
 const {key,cursor=null}=request;
 const o=owner(s),r=o&&fixed(o,key);if(!r)return freeze({state:'denied',page:null});
 const obs=observation(contexts.get(o.context));let v=o.viewed.get(key);if(!v||v.authority!==o.authority||!eq(v.observation,obs)){if(cursor!==null||!mark)return freeze({state:'reauthorize_from_first',page:null});v={authority:o.authority,observation:obs,indices:new Set(),ack:false};o.viewed.set(key,v);}
 const start=cursor===null?0:r.cursors.get(cursor);if(start===undefined)return freeze({state:'cursor_mismatch',page:null});
 const page=makePage(r,start);if(mark)for(let i=start;i<Math.min(start+500,r.rows.length);i++)v.indices.add(i);
 return freeze(copy({state:'readable',reader:'local-frozen-preview.1',page,start,total:r.rows.length,seen:v.indices.size,allPagesRead:v.indices.size===r.rows.length,rows:r.rows.slice(start,start+500)}));
}
export function readDemandImportPage(s,request){return pageAccess(s,request,true);}
export function inspectDemandImportPage(s,request){return pageAccess(s,request,false);}
export function acknowledgeDemandImportRows(s,key,on){const o=owner(s),r=o&&fixed(o,key),v=o?.viewed.get(key);if(!r||!frame(s,o)||!v||v.authority!==o.authority||!eq(v.observation,observation(contexts.get(o.context)))||v.indices.size!==r.rows.length)return o?publish(o,'须按当前读取权核完同冻结全部页，不能只凭首500行。'):{error:'原拥有者已结束。'};v.ack=on===true;return publish(o);}
export function readDemandImportSession(s){
 const o=owner(s);if(!o)return freeze({state:'owner_ended',input:null,records:[],reason:'原拥有者已结束；不从归档恢复。'});const c=contexts.get(o.context);if(!readable(o))return freeze({state:'denied',input:null,records:[],authority:{reader:o.reader,author:o.author},reason:'当前读取权不足，旧原文也不显示。'});
 const key=o.currentKey,r=key&&fixed(o,key),v=key&&o.viewed.get(key),pagesCurrent=v&&v.authority===o.authority&&eq(v.observation,observation(c)),counts=r?Object.fromEntries(['valid','invalid','duplicate_identical','duplicate_conflict'].map(k=>[k,r.rows.filter(x=>x.status===k).length])):null;
 return freeze(copy({state:o.pending?'pending_original':'readable',caseId:o.caseId,input:o.input,inputRevision:o.inputRevision,frameCurrent:frame(s,o),authority:{reader:o.reader,author:o.author},source:readDemandImportContext(o.context),read:!!o.read&&eq(o.read.observation,observation(c)),confirmed:o.confirmed,saveIssue:issue(o)||(!ready(o)?'先读并确认本代次原件与有限效力。':''),inflight:o.inflight,pending:o.pending,records:[...o.received].map(k=>({key:k,previewBatchId:o.records.get(k).batchId,receiptId:o.records.get(k).nativeResponse.receipt.receiptId})),current:key?{key,previewBatchId:r?.batchId,totalRows:r?.rows.length,counts,seen:pagesCurrent?v.indices.size:0,allPagesRead:!!pagesCurrent&&v.indices.size===r.rows.length,acknowledged:!!pagesCurrent&&v.ack,hasBlockingRows:r?r.rows.some(x=>x.status==='invalid'||x.status==='duplicate_conflict'||x.errorCodes.length>0):null}:null,localDiagnostics:o.localDiagnostics&&o.localDiagnostics.inputRevision===o.inputRevision&&eq(o.localDiagnostics.sourceObservation,observation(c))?o.localDiagnostics.rows.filter(r=>r.errorCodes.length):null,formalSubmitAllowed:false}));
}
// Pending locator identity must remain opaque; never structuredClone it.
export function getDemandImportPendingLocator(s){const o=owner(s);return readable(o)?o.pending:null;}
