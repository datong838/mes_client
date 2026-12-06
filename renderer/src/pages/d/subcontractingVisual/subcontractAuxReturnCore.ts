// @ts-nocheck — 视觉稿移植（八十六节）
import{sha256}from '../../../components/visualShared/localDigest';
import{auxNative,auxNativeText,auxUtc}from './subcontractAuxSupplyCore';
export const AUX_RETURN_CORE_SCHEMA='aux-return-fixed-core.local.1';
export const AUX_RETURN_CORE_FIELDS=Object.freeze(['id','tenant_id','created_at','created_by','source_supply_id','return_txn_line_id','subcontract_order_id','agreement_revision_id','quantity','uom_id','included_in_price','receipt_id','origin_event_key']);
const type=name=>name==='quantity'?'numeric(20,6)':name==='created_at'?'timestamptz':name==='included_in_price'?'boolean':name==='origin_event_key'?'text':'uuid';
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
function need(x,message){if(!x)throw Error('辅料实返LOCAL核心：'+message);}
function text(x){need(typeof x==='string'&&!x.includes('\0')&&!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(x),'原件字符串非法');return x;}
export const AUX_RETURN_CORE_LOCAL_SCHEMA=Object.freeze({$schema:'https://json-schema.org/draft/2020-12/schema',$id:'urn:mrpmes:local:aux-return-fixed-core.1',type:'object',additionalProperties:false,required:AUX_RETURN_CORE_FIELDS,properties:Object.freeze(Object.fromEntries(AUX_RETURN_CORE_FIELDS.map(name=>[name,Object.freeze(name==='quantity'?{type:'string',pattern:'^(?:0|[1-9][0-9]{0,13})\\.[0-9]{6}$'}:name==='included_in_price'?{type:'boolean'}:name==='created_at'?{type:'string',format:'date-time'}:name==='origin_event_key'?{type:'string',minLength:1,maxLength:128}:{type:'string',format:'uuid'})])))});
// Descriptor/codec only, not an issued Schema, return entity or inventory credit.
// Current modern originals require an event; legacy NULL bytes use their reader.
export function encodeAuxReturnCore(row){need(row&&typeof row==='object'&&!Array.isArray(row),'须实际return行');const body={};
 for(const name of AUX_RETURN_CORE_FIELDS){need(Object.hasOwn(row,name),'缺固定列 '+name);let value=row[name];need(value!==null,'现代固定列不得NULL '+name);
  if(type(name)==='uuid'){need(uuid(value),'非实际UUID '+name);value=value.toLowerCase();}
  else if(name==='quantity'){value=auxNativeText(auxNative(value));need(auxNative(value)>0n,'实返原量须正');}
  else if(name==='created_at')value=auxUtc(value);
  else if(name==='included_in_price')need(typeof value==='boolean','含价须真实boolean');
  else{value=text(value);need([...value].length>=1&&[...value].length<=128,'原事件须完整1—128字符');}
  body[name]=value;
 }
 const lp=x=>String(new TextEncoder().encode(x).length)+':'+x,bytes=lp(AUX_RETURN_CORE_SCHEMA)+AUX_RETURN_CORE_FIELDS.map(name=>lp(name)+lp(type(name))+'V'+lp(typeof body[name]==='boolean'?(body[name]?'true':'false'):body[name])).join('');return{schemaVersion:AUX_RETURN_CORE_SCHEMA,body,bytes,digest:sha256(bytes),nativeCodecVerified:false};
}
export function decodeAuxReturnCore(bytes){text(bytes);need(new TextEncoder().encode(bytes).length<=65536,'原件超固定预算');let cursor=0;
 function lp(){const colon=bytes.indexOf(':',cursor);need(colon>=cursor,'缺LP');const digits=bytes.slice(cursor,colon);need(/^(?:0|[1-9][0-9]*)$/.test(digits),'LP非canonical');const size=Number(digits);need(Number.isSafeInteger(size)&&size<=65536,'LP越界');cursor=colon+1;const start=cursor;let n=0;while(n<size){need(cursor<bytes.length,'原件截断');const point=bytes.codePointAt(cursor),width=point<=127?1:point<=2047?2:point<=65535?3:4;need(n+width<=size,'LP截断UTF8');n+=width;cursor+=point>65535?2:1;}return bytes.slice(start,cursor);}
 need(lp()===AUX_RETURN_CORE_SCHEMA,'非本LOCAL当前codec');const body={};for(const name of AUX_RETURN_CORE_FIELDS){need(lp()===name&&lp()===type(name),'固定列/顺序/类型不符');need(bytes[cursor++]==='V','现代原件不得NULL/未知标记');const value=lp();if(name==='included_in_price'){need(value==='true'||value==='false','boolean非canonical');body[name]=value==='true';}else body[name]=value;}
 need(cursor===bytes.length,'原件含尾随字节');need(encodeAuxReturnCore(body).bytes===bytes,'固定值非canonical');return body;
}
