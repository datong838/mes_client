// @ts-nocheck — 视觉稿移植（八十五节）
import {isCalendarDate,isOffsetDateTime} from '../../../components/visualShared/calendarTime';
// LOCAL lifecycle finite interpreter, including selected native integer maxima.
// Derived from the preserved order draft interpreter; old source stays unchanged.
// It does not issue public five-role/registry/source/approval qualifications.
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function localOrderSchemaErrors(schema,value,path='$'){
 const e=[],test=(s,v)=>localOrderSchemaErrors(s,v,path).length===0;
 if(schema===false)return [path+': false schema'];if(schema===true)return [];
 const allowed=new Set(['$id','$schema','title','description','type','const','enum','required','properties','additionalProperties','items','minItems','maxItems','minLength','maxLength','minimum','maximum','pattern','format','allOf','anyOf','oneOf','not','if','then']);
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
  for(const [k,v]of Object.entries(value)){if(schema.properties&&Object.hasOwn(schema.properties,k))e.push(...localOrderSchemaErrors(schema.properties[k],v,path+'.'+k));else if(schema.additionalProperties===false)e.push(path+'.'+k+': additional');}
 }
 if(Array.isArray(value)){
  if(schema.minItems!==undefined&&value.length<schema.minItems||schema.maxItems!==undefined&&value.length>schema.maxItems)e.push(path+': items count');
  for(let i=0;i<value.length;i++){if(!Object.hasOwn(value,i))e.push(path+'['+i+']: missing array position');else if(schema.items)e.push(...localOrderSchemaErrors(schema.items,value[i],path+'['+i+']'));}
 }
 if(schema.allOf)for(const s of schema.allOf)e.push(...localOrderSchemaErrors(s,value,path));
 if(schema.anyOf&&!schema.anyOf.some(s=>test(s,value)))e.push(path+': anyOf');
 if(schema.oneOf&&schema.oneOf.filter(s=>test(s,value)).length!==1)e.push(path+': oneOf');
 if(schema.not&&test(schema.not,value))e.push(path+': not');
 if(schema.if&&test(schema.if,value)&&schema.then)e.push(...localOrderSchemaErrors(schema.then,value,path));
 return e;
}
