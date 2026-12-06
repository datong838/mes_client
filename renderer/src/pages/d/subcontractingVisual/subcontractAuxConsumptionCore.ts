// @ts-nocheck — 视觉稿移植（八十六节）
import {auxNative,auxNativeText,auxUtc} from './subcontractAuxSupplyCore';
import {sha256} from '../../../components/visualShared/localDigest';

export const AUX_CONSUMPTION_CORE_SCHEMA='aux-consumption-fixed-core.local.1';
export const AUX_CONSUMPTION_CORE_FIELDS=Object.freeze(['id','tenant_id','created_at','created_by','effective_at','command_revision_id','receipt_id','policy_revision_id','approval_id','evidence_revision_id','source_supply_id','subcontract_order_id','agreement_revision_id','kind','quantity','uom_id','physical_evidence_revision_id','original_consumption_id','origin_event_key']);
const nullable=new Set(['policy_revision_id','approval_id','evidence_revision_id','original_consumption_id']);
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
function need(x,message){if(!x)throw Error('辅料耗用LOCAL核心：'+message);}
function text(x){need(typeof x==='string'&&!x.includes('\0')&&!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(x),'须无NUL/孤代理的真实字符串');return x;}
const type=name=>name==='quantity'?'numeric(20,6)':['created_at','effective_at'].includes(name)?'timestamptz':['kind','origin_event_key'].includes(name)?'text':'uuid';
const properties=Object.fromEntries(AUX_CONSUMPTION_CORE_FIELDS.map(name=>[name,Object.freeze(name==='quantity'?{type:'string',pattern:'^(?:0|[1-9][0-9]{0,13})\\.[0-9]{6}$'}:name==='kind'?{enum:Object.freeze(['consume','reverse'])}:name==='origin_event_key'?{type:'string',minLength:1,maxLength:128}:type(name)==='timestamptz'?{type:'string',format:'date-time'}:{type:nullable.has(name)?Object.freeze(['string','null']):'string',format:'uuid'})]));
// Descriptor for actual owner-side LOCAL registration; not an issued Schema DocRef.
export const AUX_CONSUMPTION_CORE_LOCAL_SCHEMA=Object.freeze({$schema:'https://json-schema.org/draft/2020-12/schema',$id:'urn:mrpmes:local:aux-consumption-fixed-core.1',type:'object',additionalProperties:false,required:AUX_CONSUMPTION_CORE_FIELDS,properties:Object.freeze(properties)});

export function encodeAuxConsumptionCore(row){
 need(row&&typeof row==='object'&&!Array.isArray(row),'须真实fact行');const body={};
 for(const name of AUX_CONSUMPTION_CORE_FIELDS){need(Object.hasOwn(row,name),'缺固定列 '+name);let value=row[name];
  if(value===null){need(nullable.has(name),'当前fact不可NULL：'+name);}
  else if(type(name)==='uuid'){need(uuid(value),'非UUID：'+name);value=value.toLowerCase();}
  else if(type(name)==='timestamptz')value=auxUtc(value);
  else if(name==='quantity'){value=auxNativeText(auxNative(value));need(auxNative(value)>0n,'fact量须正');}
  else{text(value);if(name==='kind')need(['consume','reverse'].includes(value),'kind须consume/reverse');else need([...value].length>=1&&[...value].length<=128,'完整原事件键须1—128字符');}
  body[name]=value;
 }
 need(body.kind==='consume'?body.original_consumption_id===null:uuid(body.original_consumption_id)&&body.original_consumption_id!==body.id,'原positive fact引用条件不符');
 const lp=x=>String(new TextEncoder().encode(x).length)+':'+x;
 const bytes=lp(AUX_CONSUMPTION_CORE_SCHEMA)+AUX_CONSUMPTION_CORE_FIELDS.map(name=>lp(name)+lp(type(name))+(body[name]===null?'N':'V'+lp(body[name]))).join('');
 return{schemaVersion:AUX_CONSUMPTION_CORE_SCHEMA,body,bytes,digest:sha256(bytes),nativeCodecVerified:false};
}

export function decodeAuxConsumptionCore(bytes){
 text(bytes);need(new TextEncoder().encode(bytes).length<=65536,'固定核心超过有界长度');let cursor=0;
 function lp(){const colon=bytes.indexOf(':',cursor);need(colon>=cursor,'缺LP');const digits=bytes.slice(cursor,colon);need(/^(?:0|[1-9][0-9]*)$/.test(digits),'LP非canonical');const length=Number(digits);need(Number.isSafeInteger(length)&&length<=65536,'LP越界');cursor=colon+1;const start=cursor;let n=0;while(n<length){need(cursor<bytes.length,'原件截断');const c=bytes.codePointAt(cursor),width=c<=127?1:c<=2047?2:c<=65535?3:4;need(n+width<=length,'LP截断UTF8字符');n+=width;cursor+=c>65535?2:1;}return bytes.slice(start,cursor);}
 need(lp()===AUX_CONSUMPTION_CORE_SCHEMA,'非本LOCAL当前Schema');const body={};
 for(const name of AUX_CONSUMPTION_CORE_FIELDS){need(lp()===name&&lp()===type(name),'固定列名/顺序/类型不符');const marker=bytes[cursor++];if(marker==='N'){need(nullable.has(name),'非nullable列');body[name]=null;}else{need(marker==='V','值/NULL标记不符');body[name]=lp();}}
 need(cursor===bytes.length,'尾随字节');const canonical=encodeAuxConsumptionCore(body);need(canonical.bytes===bytes,'非canonical列值');return canonical.body;
}
