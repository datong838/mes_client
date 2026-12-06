// @ts-nocheck — 视觉稿移植（八十六节）
import rawCatalog from './normalCurrentCodec.catalog.js';
import {isCalendarDate,isOffsetDateTime} from '../../../components/visualShared/calendarTime';
import {sha256} from '../../../components/visualShared/localDigest';
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const catalog=freeze(rawCatalog),copy=x=>structuredClone(x),canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const unicodeText=x=>!x.includes('\u0000')&&[...x].every(c=>c.codePointAt(0)<0xd800||c.codePointAt(0)>0xdfff);
function json(x,seen=new Set()) {if(typeof x==='string')return unicodeText(x);if(x===null||typeof x==='boolean')return true;if(typeof x==='number')return Number.isFinite(x);if(typeof x!=='object'||seen.has(x)||(!Array.isArray(x)&&![Object.prototype,null].includes(Object.getPrototypeOf(x))))return false;seen.add(x);const keys=Reflect.ownKeys(x),descriptors=Object.getOwnPropertyDescriptors(x);const data=keys.every(k=>typeof k==='string'&&unicodeText(k)&&Object.hasOwn(descriptors[k],'value')&&(descriptors[k].enumerable||(Array.isArray(x)&&k==='length')));const dense=!Array.isArray(x)||(Object.keys(x).length===x.length&&Array.from({length:x.length},(_,i)=>Object.hasOwn(x,i)).every(Boolean));const ok=data&&dense&&Object.values(descriptors).filter(d=>d.enumerable).every(d=>json(d.value,seen));seen.delete(x);return ok;}
const decimal=(v,p,s)=>{if(typeof v!=='string'||!(/^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/).test(v))return false;const [whole,fraction='']=v.replace(/^-/,'').split('.');return (whole==='0'?0:whole.length)<=p-s&&fraction.length<=s;};
const integer=(v,min,max)=>typeof v==='string'&&/^-?(?:0|[1-9][0-9]*)$/.test(v)&&BigInt(v)>=min&&BigInt(v)<=max;
function valueOK(c,v){if(v===null)return c.nullable===true;const t=c.type;if(t==='uuid')return typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);if(t==='boolean')return typeof v==='boolean';if(t==='bigint')return integer(v,-9223372036854775808n,9223372036854775807n);if(t==='integer')return integer(v,-2147483648n,2147483647n);if(t==='jsonb')return json(v);if(t==='date')return typeof v==='string'&&isCalendarDate(v);if(t==='timestamptz')return typeof v==='string'&&isOffsetDateTime(v)&&!(/\.\d{7}/).test(v);const n=/^numeric\((\d+),(\d+)\)$/.exec(t);if(n)return decimal(v,Number(n[1]),Number(n[2]));const text=/^varchar\((\d+)\)$/.exec(t);if(text)return typeof v==='string'&&[...v].length<=Number(text[1]);if(t==='text')return typeof v==='string';throw Error('unreviewed actual SQL type '+t);}
function keyValue(c,v){if(c.type==='uuid')return v.toLowerCase();if(['bigint','integer'].includes(c.type))return BigInt(v).toString();if(c.type==='timestamptz'){const fraction=(/\.(\d+)/.exec(v)?.[1]||'').padEnd(6,'0');return(BigInt(Date.parse(v))*1000n+BigInt(fraction.slice(3,6))).toString();}return v;}
export function normalCurrentCodecDescriptor(){return copy({edition:catalog.edition,sources:catalog.sources,groups:catalog.groups,tableNames:Object.keys(catalog.tables),intendedCaptureOperation:catalog.intendedCaptureOperation,legacyCapture:catalog.legacyCapture,admission:false});}
const getTable=name=>typeof name==='string'&&Object.hasOwn(catalog.tables,name)?catalog.tables[name]:null;
export function normalCurrentTableDescriptor(table){const t=getTable(table);return t?copy(t):null;}
export function decodeNormalCurrentRows(table,rows,{tenantId}={}){
  const t=getTable(table),errors=[];if(!t)return{state:'rejected',errors:['table is outside the fixed 72-table vocabulary'],rows:null,admission:false};
  if(!Array.isArray(rows)||rows.length>1000)return{state:'incomplete',errors:['one inline portion requires 0–1000 rows; collect chunks explicitly'],rows:null,admission:false};
  if(!json(rows))return{state:'rejected',errors:['rows must be dense JSON data; no getters, holes, non-JSON values or hidden fields'],rows:null,admission:false};
  if(tenantId!==undefined&&!valueOK({type:'uuid'},tenantId))return{state:'rejected',errors:['context tenant must be a valid UUID'],rows:null,admission:false};
  const columns=t.columns.map(c=>c.name),keys=new Set(),identities=[];
  for(const [index,row] of rows.entries()){
    if(!json(row)||!row||Array.isArray(row)||Object.keys(row).sort().join(',')!==[...columns].sort().join(',')){errors.push(`${index}: full actual current columns required; missing/extra/undefined is not NULL`);continue;}
    const bad=t.columns.filter(c=>!valueOK(c,row[c.name]));if(bad.length){errors.push(`${index}: invalid SQL value ${bad.map(c=>c.name+':'+c.type).join(',')}`);continue;}
    if(tenantId!==undefined&&row.tenant_id.toLowerCase()!==tenantId.toLowerCase()){errors.push(`${index}: tenant mismatch`);continue;}
    const identity=Object.fromEntries(t.primaryKey.map(k=>[k,row[k]])),key=canonical(t.primaryKey.map(k=>keyValue(t.columns.find(c=>c.name===k),row[k])));
    if(keys.has(key))errors.push(`${index}: duplicate actual composite primary key`);keys.add(key);identities.push(identity);
  }
  return errors.length?{state:'rejected',errors,rows:null,admission:false}:{state:'current_row_shape_checked',table,modelSha256:catalog.sources.current.sha256,rows:copy(rows),identities:copy(identities),diagnosticDigest:sha256(canonical(rows)),digestMeaning:'local sorted-key JSON diagnostic; not 407 canonical setDigest',semanticsPending:['full FK/UNIQUE/CHECK and typed-target semantics','trusted selector/full query predicate and chunk completeness','current roots/ordinary mappings/eight-group comparison','registered codec/issuer and authority/lock plan'],admission:false};
}
export function diagnoseNormalLegacyProjection(table,rows,context){
  const current=decodeNormalCurrentRows(table,rows,context);if(current.state!=='current_row_shape_checked')return{state:'rejected_current_rows',current,legacyRows:null,admission:false};
  const t=catalog.tables[table],missing=t.legacyColumns.filter(c=>!t.columns.some(x=>x.name===c.name)).map(c=>c.name),delta=copy(t.delta);
  if(missing.length)return{state:'legacy_layout_unexpressible',missingColumns:missing,delta,legacyRows:null,current,admission:false,reason:'No guessing removed typed parents or future identities from current object_id.'};
  const incompatible=t.legacyColumns.filter(c=>rows.some(row=>!valueOK(c,row[c.name]))).map(c=>c.name);
  if(incompatible.length)return{state:'legacy_values_unexpressible',incompatibleColumns:incompatible,delta,legacyRows:null,current,admission:false};
  return{state:'legacy_projection_shape_only',legacyRows:rows.map(row=>Object.fromEntries(t.legacyColumns.map(c=>[c.name,copy(row[c.name])]))),current,delta,admission:false,compatibilityEvidence:null,reason:'Shape projection is not semantic/writer/Scope compatibility approval.'};
}
