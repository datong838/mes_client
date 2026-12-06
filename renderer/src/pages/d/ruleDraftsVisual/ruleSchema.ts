// @ts-nocheck — 视觉稿移植（九十一节）
import {canonical} from './ruleHash';import {isCalendarDate,isOffsetDateTime} from '../../../components/visualShared/calendarTime';
// Finite local structure checks over the checked-in, fixed schemas; no remote refs or executable expressions.
export function schemaIssues(s,v,path=''){
 const out=[],err=(code)=>out.push({path,code}),same=(a,b)=>canonical(a)===canonical(b),valid=(n)=>schemaIssues(n,v,path).length===0;
 if('const'in s&&!same(s.const,v))err('FIXED_VALUE');if(s.enum&&!s.enum.some(x=>same(x,v)))err('ENUM');
 if(s.anyOf&&!s.anyOf.some(valid))err('BRANCH');if(s.oneOf&&s.oneOf.filter(valid).length!==1)err('BRANCH');if(s.allOf)for(const n of s.allOf)out.push(...schemaIssues(n,v,path));if(s.not&&valid(s.not))err('FORBIDDEN_BRANCH');if(s.if)out.push(...schemaIssues(valid(s.if)?s.then||{}:s.else||{},v,path));
 if(s.type==='object'&&(v===null||typeof v!=='object'||Array.isArray(v)))err('OBJECT');
 if(v&&typeof v==='object'&&!Array.isArray(v)){
  for(const k of s.required||[])if(!Object.hasOwn(v,k))out.push({path:path+'/'+k,code:'REQUIRED'});
  for(const[k,x]of Object.entries(v)){if(s.properties?.[k])out.push(...schemaIssues(s.properties[k],x,path+'/'+k));else if(s.additionalProperties===false)out.push({path:path+'/'+k,code:'EXTRA_FIELD'});}
 }
 if(s.type==='array'&&!Array.isArray(v))err('ARRAY');if(Array.isArray(v)){
  if(s.minItems!==undefined&&v.length<s.minItems)err('ARRAY_MIN');if(s.maxItems!==undefined&&v.length>s.maxItems)err('ARRAY_MAX');if(s.uniqueItems&&new Set(v.map(canonical)).size!==v.length)err('DUPLICATE');if(s.items)for(let i=0;i<v.length;i++)out.push(...schemaIssues(s.items,v[i],path+'/'+i));if(s.contains){const n=v.filter(x=>schemaIssues(s.contains,x,path).length===0).length;if(n<(s.minContains??1)||n>(s.maxContains??Infinity))err('CONTAINS');}
 }
 if(s.type==='string'&&typeof v!=='string')err('STRING');if(typeof v==='string'){
  if(s.minLength!==undefined&&[...v].length<s.minLength)err('TEXT_MIN');if(s.maxLength!==undefined&&[...v].length>s.maxLength)err('TEXT_MAX');if(s.pattern&&!new RegExp(s.pattern).test(v))err('FORMAT');if(s.format==='uuid'&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v))err('UUID');if(s.format==='date'&&!isCalendarDate(v))err('DATE');if(s.format==='date-time'&&!isOffsetDateTime(v))err('TIME');
 }
 if(s.type==='integer'&&!Number.isSafeInteger(v))err('INTEGER');if(typeof v==='number'){if(!Number.isFinite(v))err('NUMBER');if(s.minimum!==undefined&&v<s.minimum)err('MIN');if(s.maximum!==undefined&&v>s.maximum)err('MAX');}
 if(s.type==='boolean'&&typeof v!=='boolean')err('BOOLEAN');if(s.type==='null'&&v!==null)err('NULL');return out;
}
export function branchSchema(s,v){const branches=s.oneOf||s.anyOf;if(!branches)return s;const match=branches.find(n=>schemaIssues(n,v).length===0)||branches.find(n=>n.type===(v===null?'null':Array.isArray(v)?'array':typeof v)&&(!n.properties||Object.entries(n.properties).filter(([,z])=>'const'in z).every(([k,z])=>v?.[k]===z.const)));return match||branches.find(n=>n.type!=='null')||branches[0];}
export function putAt(o,path,value){const keys=path.split('/').filter(Boolean),last=keys.pop();let p=o;for(const k of keys)p=p[k];if(value===undefined)delete p[last];else p[last]=value;}
export function getAt(o,path){return path.split('/').filter(Boolean).reduce((v,k)=>v?.[k],o);}
