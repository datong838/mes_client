// @ts-nocheck — 视觉稿移植（八十八节）
import {sha256} from '../../../components/visualShared/localDigest';
import {isOffsetDateTime,isCalendarDate} from '../../../components/visualShared/calendarTime';
export {isCalendarDate};
export const clone=v=>structuredClone(v);
export const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
// Local visual codec only: ASCII property names sorted, array order preserved, UTF-8 Unicode
// strings unchanged (no NFC/trim), decimal/version values remain original strings.
export const canonical=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(canonical).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
export const digest=v=>sha256(canonical(v));
export const same=(a,b)=>canonical(a)===canonical(b);
export const uuid=v=>typeof v==='string'&&v.length===36&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
export const version=v=>typeof v==='string'&&v===v.trim()&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=9223372036854775807n;
export function fixed(v){if(typeof v!=='string'||v!==v.trim()||! /^-?(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(v))return null;const negative=v.startsWith('-'),[a,b='']=v.replace(/^-/,'').split('.'),n=BigInt(a)*1000000n+BigInt(b.padEnd(6,'0'));return negative?-n:n;}
export function instant(v){if(!isOffsetDateTime(v))return null;const fraction=(/\.(\d+)(?:Z|[+-]\d{2}:\d{2})$/.exec(v)?.[1]||'').padEnd(9,'0');return BigInt(Date.parse(v))*1000000n+BigInt(fraction.slice(3)||'0');}
export const utc6=v=>typeof v==='string'&&v.length===27&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(v)&&instant(v)!==null;
export const bodyProjection=payload=>{const{draft,contentDigest,...body}=payload;return body;};
export const codec={id:'SYN-Q3-plan-canonical-1',status:'local_visual_only_not_issued_codec',requestPreimage:'complete original logical request, all fields',bodyPreimage:'complete workflow-set.4 business body; excludes only revise operation draft/contentDigest; original B retains both',formalPreimage:'formal set3 full content, no self digest property',sorting:'ASCII property names sorted; original arrays ordered; strings/false/NULL/exact decimals preserved'};
export function localWriterId(nonce,kind,key){const h=digest({nonce,kind,key});return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-8${h.slice(17,20)}-${h.slice(20,32)}`;}
