// @ts-nocheck — 视觉稿移植（八十九节）
import contracts from './planPayloadContracts.json' with {type:'json'};
import {canonical,uuid,isCalendarDate,instant} from './planCodec';
// Bounded evaluator for keywords actually present in selected inline command payloads.
// Not a general JSON Schema service; source nodes remain unchanged in the accompanying JSON.
export function schemaIssues(schema,value,path='$'){
 const errors=[],issue=m=>errors.push(path+' '+m);if(schema===true)return errors;if(schema===false)return [path+' forbidden'];
 if(schema.$ref)return [path+' unresolved reference (not supported by this inline evaluator)'];
 if(Object.hasOwn(schema,'const')&&canonical(value)!==canonical(schema.const))issue('const');if(schema.enum&&!schema.enum.some(x=>canonical(x)===canonical(value)))issue('enum');
 const type=value===null?'null':Array.isArray(value)?'array':typeof value,types=Array.isArray(schema.type)?schema.type:[schema.type];
 if(schema.type&&!types.some(t=>t===type||t==='integer'&&Number.isSafeInteger(value)))issue('type');
 if(type==='object'){for(const k of schema.required||[])if(!Object.hasOwn(value,k))issue('missing '+k);for(const[k,v]of Object.entries(value)){if(schema.additionalProperties===false&&!Object.hasOwn(schema.properties||{},k))issue('extra '+k);if(schema.properties?.[k])errors.push(...schemaIssues(schema.properties[k],v,path+'/'+k));}}
 if(type==='array'){if(value.length<(schema.minItems||0)||value.length>(schema.maxItems??Infinity))issue('size');if(schema.uniqueItems&&new Set(value.map(canonical)).size!==value.length)issue('duplicate');if(schema.items!==undefined)value.forEach((v,i)=>errors.push(...schemaIssues(schema.items,v,path+'/'+i)));if(schema.contains){const n=value.filter(v=>schemaIssues(schema.contains,v,path).length===0).length;if(n<(schema.minContains??1)||n>(schema.maxContains??Infinity))issue('contains count');}}
 if(type==='string'){if([...value].length<(schema.minLength||0)||[...value].length>(schema.maxLength??Infinity))issue('length');if(schema.pattern&&!new RegExp(schema.pattern,'u').test(value))issue('pattern');if(schema.format==='uuid'&&!uuid(value))issue('uuid');if(schema.format==='date'&&!isCalendarDate(value))issue('calendar');if(schema.format==='date-time'&&instant(value)===null)issue('instant');}
 if(type==='number'&&(!Number.isFinite(value)||value<(schema.minimum??-Infinity)||value>(schema.maximum??Infinity)))issue('range');
 const pass=s=>schemaIssues(s,value,path).length===0;
 if(schema.oneOf&&schema.oneOf.filter(pass).length!==1)issue('oneOf');if(schema.anyOf&&!schema.anyOf.some(pass))issue('anyOf');if(schema.allOf)for(const s of schema.allOf)errors.push(...schemaIssues(s,value,path));if(schema.not&&pass(schema.not))issue('not');if(schema.if){const next=pass(schema.if)?schema.then:schema.else;if(next)errors.push(...schemaIssues(next,value,path));}return errors;
}
export const payloadIssues=(kind,payload)=>contracts[kind]?schemaIssues(contracts[kind],payload):['unknown command payload'];
