// @ts-nocheck — 视觉稿移植（八十九节）
import contracts from './physicalContracts.json' with {type:'json'};
import {canonical,utc6,freeze} from '../physicalCodec';

freeze(contracts);
export {contracts};
const supported=new Set(['$id','$schema','$defs','$ref','description','type','additionalProperties','properties','required','const','enum','format','minLength','maxLength','pattern','allOf','anyOf','oneOf','minItems','maxItems','uniqueItems','items','contains','minContains','maxContains','minimum','maximum','if','then','else']);
const formats=new Set(['uuid','date','date-time']);
// Original format:uuid has no version-1..5 const/pattern. Do not silently
// apply the local writer allocator's narrower UUID-version policy here.
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const own=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const equal=(a,b)=>canonical(a)===canonical(b);
function calendar(s){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
 const [y,m,d]=s.split('-').map(Number),leap=y%4===0&&(y%100!==0||y%400===0);
 return y>=1&&m>=1&&m<=12&&d>=1&&d<=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][m-1];
}
function resolve(ref,base,registry){
 const hash=ref.indexOf('#'),id=hash<0?ref:ref.slice(0,hash),fragment=hash<0?'':ref.slice(hash+1);
 const key=id||base;let schema=registry[key];
 if(schema===undefined)throw new Error(`unresolved schema ${key}`);
 if(fragment){
  if(!fragment.startsWith('/'))throw new Error(`unsupported anchor ${ref}`);
  for(const raw of fragment.slice(1).split('/')){
   const k=decodeURIComponent(raw).replace(/~1/g,'/').replace(/~0/g,'~');
   if(!object(schema)||!own(schema,k))throw new Error(`unresolved pointer ${ref}`);
   schema=schema[k];
  }
 }
 return {schema,base:key};
}
function children(s){
 const out=[];
 for(const k of ['properties','$defs'])for(const t of Object.values(s[k]||{}))out.push(t);
 for(const k of ['allOf','anyOf','oneOf'])out.push(...(s[k]||[]));
 for(const k of ['items','contains','additionalProperties','if','then','else'])if(object(s[k])||typeof s[k]==='boolean')out.push(s[k]);
 return out;
}
// Schema admission is separate from value evaluation: an unsupported keyword in
// an untaken conditional still refuses the schema rather than passing silently.
function preflight(s,base,registry,seen=new Set()){
 if(typeof s==='boolean')return;
 if(!object(s))throw new Error('invalid schema node');
 if(seen.has(s))return;seen.add(s);base=s.$id||base;
 for(const k of Object.keys(s))if(!supported.has(k))throw new Error(`unsupported keyword ${k}`);
 if(s.$schema&&s.$schema!=='https://json-schema.org/draft/2020-12/schema')throw new Error(`unsupported dialect ${s.$schema}`);
 if(s.format&&!formats.has(s.format))throw new Error(`unsupported format ${s.format}`);
 if(s.pattern)new RegExp(s.pattern,'u');
 if(s.$ref){const r=resolve(s.$ref,base,registry);preflight(r.schema,r.base,registry,seen);}
 for(const t of children(s))preflight(t,base,registry,seen);
}
function run(s,v,path,base,registry,depth=0){
 if(depth>100)throw new Error('schema recursion limit');
 if(s===true)return [];if(s===false)return [{path,keyword:'false',message:'schema rejects all values'}];
 base=s.$id||base;let errors=[];
 const fail=(keyword,message)=>errors.push({path,keyword,message});
 if(s.$ref){const r=resolve(s.$ref,base,registry);errors.push(...run(r.schema,v,path,r.base,registry,depth+1));}
 if(s.type){const types=Array.isArray(s.type)?s.type:[s.type];const matches=t=>t==='null'?v===null:t==='object'?object(v):t==='array'?Array.isArray(v):t==='integer'?Number.isSafeInteger(v):t==='number'?typeof v==='number'&&Number.isFinite(v):typeof v===t;
  if(!types.some(matches)){fail('type',`expected ${types.join('|')}`);return errors;}}
 if(own(s,'const')&&!equal(s.const,v))fail('const','different constant');
 if(s.enum&&!s.enum.some(t=>equal(t,v)))fail('enum','value outside enumeration');
 for(const t of s.allOf||[])errors.push(...run(t,v,path,base,registry,depth+1));
 for(const k of ['anyOf','oneOf'])if(s[k]){const n=s[k].filter(t=>run(t,v,path,base,registry,depth+1).length===0).length;if(k==='anyOf'?n===0:n!==1)fail(k,`matching branches ${n}`);}
 if(s.if){const t=run(s.if,v,path,base,registry,depth+1).length===0?s.then:s.else;if(t!==undefined)errors.push(...run(t,v,path,base,registry,depth+1));}
 if(object(v)){
  for(const k of s.required||[])if(!own(v,k))fail('required',`missing ${k}`);
  for(const [k,t]of Object.entries(v)){
   const p=path+'/'+k.replace(/~/g,'~0').replace(/\//g,'~1');
   if(own(s.properties||{},k))errors.push(...run(s.properties[k],t,p,base,registry,depth+1));
   else if(s.additionalProperties===false)errors.push({path:p,keyword:'additionalProperties',message:'unknown property'});
   else if(object(s.additionalProperties))errors.push(...run(s.additionalProperties,t,p,base,registry,depth+1));
  }
 }
 if(Array.isArray(v)){
  if(s.minItems!==undefined&&v.length<s.minItems)fail('minItems','too few items');
  if(s.maxItems!==undefined&&v.length>s.maxItems)fail('maxItems','too many items');
  if(s.uniqueItems&&new Set(v.map(canonical)).size!==v.length)fail('uniqueItems','duplicate complete items');
  if(s.items!==undefined)v.forEach((t,i)=>errors.push(...run(s.items,t,path+'/'+i,base,registry,depth+1)));
  if(s.contains!==undefined){const n=v.filter(t=>run(s.contains,t,path,base,registry,depth+1).length===0).length;if(n<(s.minContains??1)||(s.maxContains!==undefined&&n>s.maxContains))fail('contains',`matching items ${n}`);}
 }
 if(typeof v==='string'){
  const n=[...v].length;
  if(s.minLength!==undefined&&n<s.minLength)fail('minLength','string too short');
  if(s.maxLength!==undefined&&n>s.maxLength)fail('maxLength','string too long');
  if(s.pattern&&!new RegExp(s.pattern,'u').test(v))fail('pattern','original pattern mismatch');
  if(s.format&&!({uuid,date:calendar,'date-time':utc6}[s.format])(v))fail('format',`invalid local ${s.format}`);
 }
 if(typeof v==='number'){
  if(s.minimum!==undefined&&v<s.minimum)fail('minimum','below minimum');
  if(s.maximum!==undefined&&v>s.maximum)fail('maximum','above maximum');
 }
 return errors;
}
export function validateSchema(schema,value,{registry=contracts.registry,base=schema?.$id||''}={}){
 try{canonical(value);preflight(schema,base,registry);const errors=run(schema,value,'',base,registry);return {valid:errors.length===0,errors,engine:'finite-physical-keywords-1',standardEngine:false};}
 catch(e){return {valid:false,errors:[{path:'',keyword:'schema-or-value-admission',message:e.message}],engine:'finite-physical-keywords-1',standardEngine:false};}
}
export function physicalValidate(kind,part,value){
 const c=contracts.commands[kind];if(!c)return {valid:false,errors:[{path:'',keyword:'kind',message:'unknown kind'}],standardEngine:false};
 const s=part==='request'?contracts.registry[c.requestId]:part==='response'?contracts.registry[c.responseId]:part==='payload'?c.payloadSchema:part==='result'?c.resultSchema:null;
 if(!s)return {valid:false,errors:[{path:'',keyword:'part',message:'unknown part'}],standardEngine:false};
 return validateSchema(s,value);
}
export function assertPhysical(kind,part,value){const r=physicalValidate(kind,part,value);if(!r.valid){const e=new TypeError(`${kind}.${part}: ${r.errors.map(x=>x.path+' '+x.keyword+' '+x.message).join('; ')}`);e.validation=r;throw e;}return value;}
export const physicalSchemaBoundary=Object.freeze({finite:true,standardEngine:false,sourceGuardAndBodyAdoptionComplete:false,domainAdmissionVerified:false});
