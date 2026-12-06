// @ts-nocheck — 视觉稿原样移植
// Explicit LOCAL codec, not a registered demand content/receipt codec.
// Object keys sort in ECMAScript UTF-16 order; arrays keep order; JSON strings
// preserve their values. Only Unicode scalar JSON without NUL is accepted.
export const DEMAND_LOCAL_CODEC='demand-draft.local-json.1';
export function canonicalDemand(value){
 if(value===null||typeof value==='boolean')return JSON.stringify(value);
 if(typeof value==='string'){if(value.includes('\0')||/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(value))throw Error('文本须为无NUL的完整Unicode字符。');return JSON.stringify(value);}
 if(typeof value==='number'){if(!Number.isFinite(value)||!Number.isSafeInteger(value))throw Error('本地codec只接收准确JSON整数，业务数量用字符串。');return JSON.stringify(value);}
 if(Array.isArray(value))return '['+value.map(canonicalDemand).join(',')+']';
 if(value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype)return '{'+Object.keys(value).sort().map(k=>canonicalDemand(k)+':'+canonicalDemand(value[k])).join(',')+'}';
 throw Error('本地codec仅接收明确JSON值。');
}
export async function hashDemand(value){const bytes=new TextEncoder().encode(canonicalDemand(value)),digest=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');}
