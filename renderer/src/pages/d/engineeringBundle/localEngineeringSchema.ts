// @ts-nocheck — 视觉稿移植
import {isCalendarDate,isOffsetDateTime} from '../../../components/visualShared/calendarTime';
// Finite LOCAL engineering schema interpreter. Unsupported vocabulary fails closed.
// This is a named local codec; it does not confer global execution admission.
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const eq=(a,b)=>canon(a)===canon(b),obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
// Necessary conditions only. A surviving union branch still goes through the
// full interpreter, including unsupported vocabulary and all nested guards.
// JSON object properties apply only to objects; absent optional tags cannot be
// used to eliminate a branch. oneOf still counts every possible matching branch.
function possibleBranch(schema,value){
 if(schema===false)return false;if(schema===true)return true;
 if(Object.hasOwn(schema,'const')&&!eq(schema.const,value))return false;
 if(schema.type){const t=schema.type,ok=t==='object'?obj(value):t==='array'?Array.isArray(value):t==='integer'?Number.isSafeInteger(value):t==='null'?value===null:typeof value===t;if(!ok)return false;}
 if(obj(value)&&schema.properties)for(const[key,rule]of Object.entries(schema.properties))if(Object.hasOwn(value,key)&&rule&&typeof rule==='object'&&Object.hasOwn(rule,'const')&&!eq(rule.const,value[key]))return false;
 return true;
}
export function localEngineeringSchemaErrors(schema,value,path='$'){
 const e=[],test=(s,v)=>localEngineeringSchemaErrors(s,v,path).length===0;
 if(schema===false)return [path+': false schema'];if(schema===true)return [];
 const allowed=new Set(['$id','$schema','title','description','type','const','enum','required','properties','additionalProperties','items','minItems','maxItems','minLength','maxLength','minimum','maximum','pattern','format','allOf','anyOf','oneOf','not','if','then','else','uniqueItems','contains','minContains','maxContains']);
 if(Object.keys(schema).some(k=>!allowed.has(k)))return [path+': unsupported schema vocabulary'];
 if('const'in schema&&!eq(schema.const,value))e.push(path+': const');
 if(schema.enum&&!schema.enum.some(v=>eq(v,value)))e.push(path+': enum');
 if(schema.type){const t=schema.type,ok=t==='object'?obj(value):t==='array'?Array.isArray(value):t==='integer'?Number.isSafeInteger(value):t==='null'?value===null:typeof value===t;if(!ok)return [...e,path+': '+t];}
 if(typeof value==='string'){
  const len=[...value].length;if(schema.minLength!==undefined&&len<schema.minLength||schema.maxLength!==undefined&&len>schema.maxLength)e.push(path+': length');
  if(schema.pattern&&!new RegExp(schema.pattern,'u').test(value))e.push(path+': pattern');
  if(schema.format==='uuid'&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))e.push(path+': uuid');
  if(schema.format==='date'&&!isCalendarDate(value)||schema.format==='date-time'&&!isOffsetDateTime(value))e.push(path+': calendar/time');
 }
 if(typeof value==='number'&&schema.minimum!==undefined&&value<schema.minimum)e.push(path+': minimum');
 if(typeof value==='number'&&schema.maximum!==undefined&&value>schema.maximum)e.push(path+': maximum');
 if(obj(value)){
  for(const k of schema.required||[])if(!Object.hasOwn(value,k))e.push(path+'.'+k+': required');
  for(const [k,v]of Object.entries(value)){if(schema.properties&&Object.hasOwn(schema.properties,k))e.push(...localEngineeringSchemaErrors(schema.properties[k],v,path+'.'+k));else if(schema.additionalProperties===false)e.push(path+'.'+k+': additional');}
 }
 if(Array.isArray(value)){
  if(schema.minItems!==undefined&&value.length<schema.minItems||schema.maxItems!==undefined&&value.length>schema.maxItems)e.push(path+': items count');
  if(schema.uniqueItems&&value.some((v,i)=>value.slice(0,i).some(x=>eq(x,v))))e.push(path+': uniqueItems');
  if(schema.contains){const n=value.filter(v=>test(schema.contains,v)).length;if(n<(schema.minContains??1)||schema.maxContains!==undefined&&n>schema.maxContains)e.push(path+': contains count');}
  for(let i=0;i<value.length;i++){if(!Object.hasOwn(value,i))e.push(path+'['+i+']: missing array position');else if(schema.items)e.push(...localEngineeringSchemaErrors(schema.items,value[i],path+'['+i+']'));}
 }
 if(schema.allOf)for(const s of schema.allOf)e.push(...localEngineeringSchemaErrors(s,value,path));
 if(schema.anyOf&&!schema.anyOf.some(s=>possibleBranch(s,value)&&test(s,value)))e.push(path+': anyOf');
 if(schema.oneOf&&schema.oneOf.filter(s=>possibleBranch(s,value)&&test(s,value)).length!==1)e.push(path+': oneOf');
 if(schema.not&&test(schema.not,value))e.push(path+': not');
 if(schema.if){const branch=test(schema.if,value)?schema.then:schema.else;if(branch)e.push(...localEngineeringSchemaErrors(branch,value,path));}
 return e;
}
