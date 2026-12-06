// @ts-nocheck — 视觉稿移植（九十一节）
// 本包独立只读来源编码/参数结构codec；非业务simulation/材料checker。
export function canonical(v){
 if(v===null||typeof v==='boolean')return JSON.stringify(v);
 if(typeof v==='number'){if(!Number.isSafeInteger(v))throw Error('NON_JSON_INTEGER');return JSON.stringify(v);}
 if(typeof v==='string'){for(let i=0;i<v.length;i++){const n=v.charCodeAt(i);if(n>=0xd800&&n<=0xdbff){const m=v.charCodeAt(++i);if(!(m>=0xdc00&&m<=0xdfff))throw Error('ISOLATED_SURROGATE');}else if(n>=0xdc00&&n<=0xdfff)throw Error('ISOLATED_SURROGATE');}return JSON.stringify(v);}
 if(Array.isArray(v)){if(Object.keys(v).length!==v.length)throw Error('SPARSE_ARRAY');return '['+v.map(canonical).join(',')+']';}
 if(v&&Object.getPrototypeOf(v)===Object.prototype)return '{'+Object.keys(v).sort().map(k=>canonical(k)+':'+canonical(v[k])).join(',')+'}';
 throw Error('NON_JSON_VALUE');
}
export const clone=v=>JSON.parse(canonical(v));
export const utf8=s=>new TextEncoder().encode(s);
export async function shaBytes(s){const b=typeof s==='string'?utf8(s):s;return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),b=>b.toString(16).padStart(2,'0')).join('');}
export const digest=v=>shaBytes(canonical(v));
export function parseStrictJson(text){
 let i=0;const ws=()=>{while(/[ \t\r\n]/.test(text[i]??'')&&i<text.length)i++;};
 function value(){ws();const c=text[i];if(c==='{'||c==='['){const object=c==='{',out=object?{}:[],keys=new Set();i++;ws();if(text[i]===(object?'}':']')){i++;return out;}for(;;){ws();let key;if(object){key=string();if(keys.has(key))throw Error('JSON_DUPLICATE_KEY');keys.add(key);ws();if(text[i++]!==':')throw Error('JSON_SYNTAX');}const v=value();if(object)Object.defineProperty(out,key,{value:v,enumerable:true,writable:true,configurable:true});else out.push(v);ws();const ch=text[i++];if(ch===(object?'}':']'))return out;if(ch!==',')throw Error('JSON_SYNTAX');}}
 if(c==='"')return string();const rest=text.slice(i);const m=/^(?:null|true|false|-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?)/.exec(rest);if(!m)throw Error('JSON_SYNTAX');i+=m[0].length;return JSON.parse(m[0]);}
 function string(){if(text[i]!=='"')throw Error('JSON_SYNTAX');const start=i++;for(;i<text.length;i++){if(text[i]==='\\'){i++;continue;}if(text[i]==='"'){i++;return JSON.parse(text.slice(start,i));}}throw Error('JSON_SYNTAX');}
 const v=value();ws();if(i!==text.length)throw Error('JSON_SYNTAX');canonical(v);return v;
}
// Gregorian calendar first; Date.parse must never normalize impossible dates.
export function isCalendarDate(value){
 if(typeof value!=='string')return false;const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value);if(!m)return false;
 const y=Number(m[1]),mo=Number(m[2]),d=Number(m[3]);if(y<1||mo<1||mo>12)return false;
 const days=[31,(y%4===0&&(y%100!==0||y%400===0))?29:28,31,30,31,30,31,31,30,31,30,31];return d>=1&&d<=days[mo-1];
}
// Exact proleptic-Gregorian day ordinal relative to 1970-01-01; no Date.parse normalization.
export function calendarDateDays(value){
 if(!isCalendarDate(value))throw Error('INVALID_CALENDAR_DATE');
 const [year,month,day]=value.split('-').map(Number),y=year-1;
 const beforeYear=365*y+Math.floor(y/4)-Math.floor(y/100)+Math.floor(y/400);
 const beforeMonth=[0,31,59,90,120,151,181,212,243,273,304,334][month-1];
 const leap=month>2&&year%4===0&&(year%100!==0||year%400===0)?1:0;
 return BigInt(beforeYear+beforeMonth+leap+day-1-719162);
}
export function timestampMicros(value){
 if(typeof value!=='string')throw Error('INVALID_TIMESTAMP');
 const m=/^(\d{4}-\d{2}-\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?([Zz]|[+-]\d{2}:\d{2})$/.exec(value);
 if(!m||!isCalendarDate(m[1])||Number(m[2])>23||Number(m[3])>59||Number(m[4])>59)throw Error('INVALID_CALENDAR_TIMESTAMP');
 const zone=m[6];let offsetMinutes=0;
 if(zone.toUpperCase()!=='Z'){const h=Number(zone.slice(1,3)),min=Number(zone.slice(4,6));if(h>23||min>59)throw Error('INVALID_TIMESTAMP_OFFSET');offsetMinutes=(h*60+min)*(zone[0]==='-'?-1:1);}
 const fraction=m[5]??'';
 // PostgreSQL source/contract precision is microseconds. Extra zero digits are exact;
 // non-zero submicrosecond digits cannot be silently rounded or truncated.
 if(fraction.length>6&&/[1-9]/.test(fraction.slice(6)))throw Error('TIMESTAMP_PRECISION_EXCEEDS_MICROSECONDS');
 const seconds=calendarDateDays(m[1])*86400n+BigInt(Number(m[2])*3600+Number(m[3])*60+Number(m[4])-offsetMinutes*60);
 return seconds*1000000n+BigInt(fraction.slice(0,6).padEnd(6,'0'));
}
// Compatibility/display only: do not lose source precision. All decisions use timestampMicros.
export function timestampMillis(value){const micros=timestampMicros(value);if(micros%1000n!==0n)throw Error('MILLISECOND_CONVERSION_WOULD_LOSE_PRECISION_USE_TIMESTAMP_MICROS');return Number(micros/1000n);}
export function assertSchema(v,s,path='$'){
 const fail=m=>{throw Error(path+':'+m);};
 if('const'in s&&canonical(v)!==canonical(s.const))fail('CONST');if(s.enum&&!s.enum.some(x=>canonical(x)===canonical(v)))fail('ENUM');
 if(s.type){const yes={object:!!v&&typeof v==='object'&&!Array.isArray(v),array:Array.isArray(v),string:typeof v==='string',integer:Number.isSafeInteger(v),boolean:typeof v==='boolean',null:v===null,number:typeof v==='number'&&Number.isFinite(v)};if(!yes[s.type])fail('TYPE');}
 if(v&&typeof v==='object'&&!Array.isArray(v)){if(s.required?.some(k=>!Object.hasOwn(v,k)))fail('REQUIRED');if(s.additionalProperties===false&&Object.keys(v).some(k=>!Object.hasOwn(s.properties??{},k)))fail('CLOSED');for(const [k,x]of Object.entries(v))if(s.properties?.[k])assertSchema(x,s.properties[k],path+'/'+k);}
 if(Array.isArray(v)){if(v.length<(s.minItems??0)||v.length>(s.maxItems??Infinity))fail('ITEMS');if(s.uniqueItems&&new Set(v.map(canonical)).size!==v.length)fail('UNIQUE');if(s.items)v.forEach((x,i)=>assertSchema(x,s.items,path+'/'+i));}
 if(typeof v==='string'){if([...v].length<(s.minLength??0)||[...v].length>(s.maxLength??Infinity))fail('LENGTH');if(s.pattern&&!new RegExp(s.pattern,'u').test(v))fail('PATTERN');if(s.format==='uuid'&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v))fail('UUID');if(s.format==='date'&&!isCalendarDate(v))fail('DATE');if(s.format==='date-time'){try{timestampMicros(v);}catch{fail('TIME');}}}
 if(typeof v==='number'&&(v<(s.minimum??-Infinity)||v>(s.maximum??Infinity)))fail('RANGE');
 const ok=x=>{try{assertSchema(v,x,path);return true;}catch{return false;}};
 if(s.contains&&Array.isArray(v)){const n=v.filter(x=>{try{assertSchema(x,s.contains,path);return true;}catch{return false;}}).length;if(n<(s.minContains??1)||n>(s.maxContains??Infinity))fail('CONTAINS');}
 if(s.oneOf&&s.oneOf.filter(ok).length!==1)fail('ONE_OF');if(s.anyOf&&!s.anyOf.some(ok))fail('ANY_OF');if(s.allOf)s.allOf.forEach(x=>assertSchema(v,x,path));if(s.not&&ok(s.not))fail('NOT');if(s.if){const next=ok(s.if)?s.then:s.else;if(next)assertSchema(v,next,path);}
 return true;
}
export function validateParameterCase(input,schemas){
 try{assertSchema(input,schemas.input);const parameters=parseStrictJson(input.candidateParametersJson);assertSchema(parameters,schemas.parameter);return {schemaValid:true,reasonCodes:[]};}
 catch(e){return {schemaValid:false,reasonCodes:[String(e.message).includes('DUPLICATE')?'JSON_DUPLICATE_KEY':String(e.message).includes('JSON_SYNTAX')?'JSON_SYNTAX':String(e.message).includes('NON_JSON_INTEGER')?'JSON_NONFINITE':'PARAMETER_SCHEMA_MISMATCH']};}
}
