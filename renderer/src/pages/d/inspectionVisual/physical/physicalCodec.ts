// @ts-nocheck — 视觉稿移植（八十九节）
import {sha256} from '../../../../components/visualShared/localDigest';
import {isOffsetDateTime} from '../../../../components/visualShared/calendarTime';

export const clone=value=>structuredClone(value);
export function freeze(value){
  if(value&&typeof value==='object'){
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
// A named local visual codec, not an issued schema/issuer hash algorithm.
// Field names sort by JS code-unit order; arrays and Unicode strings are untouched.
export function canonical(value){
  if(value===null||typeof value==='string'||typeof value==='boolean')return JSON.stringify(value);
  if(typeof value==='number'){
    if(!Number.isSafeInteger(value))throw new TypeError('原件只接受安全整数；定点量和版本保原字符串。');
    return JSON.stringify(value);
  }
  if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
  if(value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype)
    return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
  throw new TypeError('原件不能含undefined、函数、非有限数或非普通对象。');
}
export const digest=value=>sha256(canonical(value));
export const same=(a,b)=>canonical(a)===canonical(b);
export const uuid=value=>typeof value==='string'&&value.length===36&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
export const version=value=>typeof value==='string'&&value.length<=19&&/^[1-9][0-9]*$/.test(value)&&value===value.trim()&&BigInt(value)<=9223372036854775807n;
export function nextVersion(value){
  if(!version(value)||BigInt(value)===9223372036854775807n)throw new RangeError('当前业务版本无效或已达int64上限。');
  return String(BigInt(value)+1n);
}
export const utc6=value=>typeof value==='string'&&value.length===27&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(value)&&isOffsetDateTime(value);
// Exact integer microseconds for this packet's actual UTC6 contract.
export function instant(value){
  if(!utc6(value))return null;
  return BigInt(Date.parse(value))*1000n+BigInt(value.slice(23,26));
}
export function inWindow(value,from,to){
  const v=instant(value),a=instant(from),b=instant(to);
  return v!==null&&a!==null&&b!==null&&a<b&&a<=v&&v<b;
}
export function id(nonce,kind,key){
  const h=digest({nonce,kind,key});
  return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-8'+h.slice(17,20)+'-'+h.slice(20,32);
}
export const physicalCodec=freeze({
  code:'SYN-Q3-physical-canonical-1',
  status:'local_visual_only_not_issued_codec',
  requestPreimage:'complete original logical B, including operation fields and key',
  sourcePreimage:'complete independent local origin body and all declared parents, not caller flags',
  sorting:'object keys code-unit order; original arrays/Unicode/NULL/false/decimal and version strings preserved',
  time:'actual UTC six fractional digits, exact integer microseconds, no rounding',
});
