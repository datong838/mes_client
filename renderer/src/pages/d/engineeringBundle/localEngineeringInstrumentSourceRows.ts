// @ts-nocheck — 视觉稿移植
import {isOffsetDateTime,isCalendarDate} from '../../../components/visualShared/calendarTime';
import {engineeringCanonical as canonical,engineeringDigest as digest} from './localEngineeringCodec';
import catalog from './localEngineeringInstrumentSourceRowCatalog.json' with {type:'json'};
// Exact typed LOCAL row images, never a SQL write or an existence/permission
// assertion. Every field must come from a real producer or explicit NULL;
// cross-row scope, generated columns and semantic CHECKs belong to that writer.
export function localEngineeringInstrumentSourceRowErrors(table,row){const t=catalog.tables[table];if(!t||!row||typeof row!=='object'||Array.isArray(row))return ['unknown_table_or_row'];const errors=[];if(Object.keys(row).length!==t.columns.length||Object.keys(row).some(k=>!t.columns.some(c=>c.name===k)))errors.push('complete_columns_required');
 for(const c of t.columns){const v=row[c.name],type=c.type;if(v===null){if(!c.nullable)errors.push(c.name+':not_null');continue;}let ok=false;
  if(type==='uuid')ok=typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
  else if(type==='bigint')ok=typeof v==='string'&&/^-?(?:0|[1-9][0-9]*)$/.test(v)&&BigInt(v)>=-9223372036854775808n&&BigInt(v)<=9223372036854775807n;
  else if(type==='integer')ok=Number.isSafeInteger(v)&&v>=-2147483648&&v<=2147483647;
  else if(type==='boolean')ok=typeof v==='boolean';
  else if(type==='timestamptz')ok=isOffsetDateTime(v);
  else if(type==='date')ok=isCalendarDate(v);
  else if(type==='text')ok=typeof v==='string';
  else if(type==='text[]')ok=Array.isArray(v)&&Object.keys(v).length===v.length&&Array.from({length:v.length},(_,i)=>Object.hasOwn(v,i)&&typeof v[i]==='string').every(Boolean);
  else if(type.startsWith('varchar('))ok=typeof v==='string'&&[...v].length<=Number(type.match(/\d+/)[0]);
  else if(type.startsWith('numeric(')){const[p,s]=type.match(/\d+/g).map(Number);if(typeof v==='string'&&/^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/.test(v)){const[a,b='']=v.replace(/^-/,'').split('.');ok=(a==='0'?0:a.length)<=p-s&&b.length<=s;}}
  else if(type==='jsonb'){try{const active=new Set(),walk=x=>{if(x===null||typeof x==='string'||typeof x==='boolean')return true;if(typeof x==='number')return Number.isFinite(x);if(!x||typeof x!=='object'||active.has(x))return false;active.add(x);let valid;if(Array.isArray(x))valid=Object.keys(x).length===x.length&&Array.from({length:x.length},(_,i)=>Object.hasOwn(x,i)&&walk(x[i])).every(Boolean);else valid=[null,Object.prototype].includes(Object.getPrototypeOf(x))&&Reflect.ownKeys(x).every(k=>typeof k==='string')&&Object.values(x).every(walk);active.delete(x);return valid;};ok=walk(v);}catch{ok=false;}}
  if(!ok)errors.push(c.name+':'+type);
 }return errors;
}
export function encodeLocalEngineeringInstrumentSourceRow(table,row){const errors=localEngineeringInstrumentSourceRowErrors(table,row);if(errors.length)throw Error(table+':'+errors.join(','));return {table,modelPointer:catalog.tables[table].modelPointer,canonicalRowBytes:canonical(row),rowDigest:digest(row),scope:'exact LOCAL typed image; SQL execution and foreign-key ownership unproven'};}
