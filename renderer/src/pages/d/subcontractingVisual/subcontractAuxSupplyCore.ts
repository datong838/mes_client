// @ts-nocheck — 视觉稿移植（八十六节）
import {sha256} from '../../../components/visualShared/localDigest';
import {isOffsetDateTime} from '../../../components/visualShared/calendarTime';

export const AUX_SUPPLY_CORE_SCHEMA='aux-supply-fixed-core.local.1';
export const AUX_SUPPLY_CORE_FIELDS=Object.freeze(['id','tenant_id','created_at','created_by','subcontract_order_id','item_id','lot_id','txn_line_id','quantity','uom_id','ownership_party_id','included_in_price','ownership_kind','agreement_revision_id','native_fact_kind','effective_at','command_receipt_id','origin_event_key']);
const properties=Object.fromEntries(AUX_SUPPLY_CORE_FIELDS.map(name=>[name,Object.freeze(name==='quantity'?{type:'string',pattern:'^(?:0|[1-9][0-9]{0,13})\\.[0-9]{6}$'}:name==='included_in_price'?{type:'boolean'}:name==='native_fact_kind'?{const:'supply'}:name==='ownership_kind'?{enum:Object.freeze(['self','partner'])}:name==='origin_event_key'?{type:'string',minLength:1,maxLength:128}:['created_at','effective_at'].includes(name)?{type:'string',format:'date-time'}:{type:['lot_id','ownership_party_id'].includes(name)?Object.freeze(['string','null']):'string',format:'uuid'})]));
// The owner registers this exact LOCAL schema as a real schema document; this
// exported descriptor itself is not an issued document or native schema reference.
export const AUX_SUPPLY_CORE_LOCAL_SCHEMA=Object.freeze({$schema:'https://json-schema.org/draft/2020-12/schema',$id:'urn:mrpmes:local:aux-supply-fixed-core.1',type:'object',additionalProperties:false,required:AUX_SUPPLY_CORE_FIELDS,properties:Object.freeze(properties)});
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const nullable=new Set(['lot_id','ownership_party_id']);
function need(x,message){if(!x)throw Error('辅料LOCAL核心：'+message);}
function text(x){need(typeof x==='string'&&!x.includes('\0')&&!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(x),'字符串不得含NUL或孤代理');return x;}
export function auxNative(value){need(typeof value==='string'&&/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(value),'原量须精确非负numeric(20,6)字符串');const [whole,fraction='']=value.split('.');return BigInt(whole)*1000000n+BigInt(fraction.padEnd(6,'0'));}
export function auxNativeText(value){need(typeof value==='bigint'&&value>=0n&&value<=99999999999999999999n,'原量越界');return String(value/1000000n)+'.'+String(value%1000000n).padStart(6,'0');}
// LOCAL accepts the explicitly bounded four-digit SQL calendar, preserves all six
// fractional digits, and converts offsets without passing microseconds through Number.
export function auxUtc(value){need(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)&&isOffsetDateTime(value),'时间须真实日历、显式时区和至多六位小数');const match=/\.(\d{1,6})(?:Z|[+-]\d{2}:\d{2})$/.exec(value),fraction=(match?.[1]??'').padEnd(6,'0'),utc=new Date(value).toISOString();need(/^\d{4}-/.test(utc)&&!utc.startsWith('0000-'),'UTC换算越出LOCAL已注册年份范围');return utc.replace(/\.\d{3}Z$/,'.'+fraction+'Z');}

// Fixed-column, typed, UTF-8 length-prefix protocol. It is deliberately registered
// as LOCAL; no claim of native148/407 byte compatibility or admission is made.
export function encodeAuxSupplyCore(row){
 need(row&&typeof row==='object'&&!Array.isArray(row),'须真实供料实体行');
 const body={},types={};
 for(const name of AUX_SUPPLY_CORE_FIELDS){
  need(Object.hasOwn(row,name),'缺固定字段 '+name);let value=row[name],type='uuid';
  if(value===null){need(nullable.has(name),'当前供应固定字段不可NULL：'+name);body[name]=null;types[name]=type;continue;}
  if(name==='quantity'){value=auxNativeText(auxNative(value));need(auxNative(value)>0n,'新供应量须正');type='numeric(20,6)';}
  else if(name==='created_at'||name==='effective_at'){value=auxUtc(value);type='timestamptz';}
  else if(name==='included_in_price'){need(typeof value==='boolean','含价须boolean');type='boolean';}
  else if(['ownership_kind','native_fact_kind','origin_event_key'].includes(name)){text(value);type='text';if(name==='origin_event_key')need([...value].length>=1&&[...value].length<=128,'事件原请求号须1—128字符');}
  else{need(typeof value==='string'&&UUID.test(value),'字段须UUID：'+name);value=value.toLowerCase();}
  body[name]=value;types[name]=type;
 }
 need(body.native_fact_kind==='supply'&&['self','partner'].includes(body.ownership_kind),'须当前供应与明确物权');
 need(body.ownership_kind==='self'?body.ownership_party_id===null:body.ownership_party_id!==null,'物权与所属方不符');
 const lp=x=>String(new TextEncoder().encode(x).length)+':'+x;
 const bytes=lp(AUX_SUPPLY_CORE_SCHEMA)+AUX_SUPPLY_CORE_FIELDS.map(name=>lp(name)+lp(types[name])+(body[name]===null?'N':'V'+lp(typeof body[name]==='boolean'?(body[name]?'true':'false'):body[name]))).join('');
 return{schemaVersion:AUX_SUPPLY_CORE_SCHEMA,body,bytes,digest:sha256(bytes),nativeCodecVerified:false};
}

// Decode the actual saved LOCAL bytes, not a remembered body or an issuer claim.
// LP counts UTF-8 bytes while the in-memory cursor counts UTF-16 code units.
export function decodeAuxSupplyCore(bytes){
 text(bytes);need(new TextEncoder().encode(bytes).length<=65536,'LOCAL核心原件超过固定有界范围');
 let cursor=0;
 function lp(){
  const colon=bytes.indexOf(':',cursor);need(colon>=cursor,'缺长度前缀');const digits=bytes.slice(cursor,colon);
  need(/^(?:0|[1-9][0-9]*)$/.test(digits),'长度须canonical非负整数');const length=Number(digits);need(Number.isSafeInteger(length)&&length<=65536,'长度前缀越界');
  cursor=colon+1;const start=cursor;let count=0;
  while(count<length){need(cursor<bytes.length,'LP原件截断');const code=bytes.codePointAt(cursor),width=code<=0x7f?1:code<=0x7ff?2:code<=0xffff?3:4;need(count+width<=length,'LP不得截断UTF-8字符');count+=width;cursor+=code>0xffff?2:1;}
  return bytes.slice(start,cursor);
 }
 need(lp()===AUX_SUPPLY_CORE_SCHEMA,'非本LOCAL当前Schema核心');const body={};
 for(const name of AUX_SUPPLY_CORE_FIELDS){
  need(lp()===name,'固定字段顺序/名称错误：'+name);
  const expected=name==='quantity'?'numeric(20,6)':['created_at','effective_at'].includes(name)?'timestamptz':name==='included_in_price'?'boolean':['ownership_kind','native_fact_kind','origin_event_key'].includes(name)?'text':'uuid';
  need(lp()===expected,'固定列类型错误：'+name);const marker=bytes[cursor++];
  if(marker==='N'){need(nullable.has(name),'固定字段不得NULL：'+name);body[name]=null;}
  else{need(marker==='V','未知NULL/值标记');const value=lp();if(expected==='boolean'){need(value==='true'||value==='false','boolean须true/false');body[name]=value==='true';}else body[name]=value;}
 }
 need(cursor===bytes.length,'核心原件含尾随字节');
 const canonical=encodeAuxSupplyCore(body);need(canonical.bytes===bytes,'字段值须canonical Decimal6/UTC微秒/UUID/NULL表达');
 return canonical.body;
}
