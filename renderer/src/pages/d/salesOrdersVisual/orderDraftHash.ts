// @ts-nocheck — 视觉稿移植（九十三节）
// Explicit LOCAL codec, not a registered order content/receipt codec.
// Object keys sort in ECMAScript UTF-16 order; arrays keep order; JSON strings
// preserve their values. Only Unicode scalar JSON without NUL is accepted.
export const ORDER_LOCAL_CODEC='order-draft.local-json.1';
export function canonicalOrder(value){
 if(value===null||typeof value==='boolean')return JSON.stringify(value);
 if(typeof value==='string'){if(value.includes('\0')||/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(value))throw Error('文本须为无NUL的完整Unicode字符。');return JSON.stringify(value);}
 if(typeof value==='number'){if(!Number.isFinite(value)||!Number.isSafeInteger(value))throw Error('本地codec只接收准确JSON整数，业务数量用字符串。');return JSON.stringify(value);}
 if(Array.isArray(value)){for(let i=0;i<value.length;i++)if(!Object.hasOwn(value,i))throw Error('数组每个位置须为明确JSON值，不接收稀疏空洞。');return '['+value.map(canonicalOrder).join(',')+']';}
 if(value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype)return '{'+Object.keys(value).sort().map(k=>canonicalOrder(k)+':'+canonicalOrder(value[k])).join(',')+'}';
 throw Error('本地codec仅接收明确JSON值。');
}
export async function hashOrder(value){const bytes=new TextEncoder().encode(canonicalOrder(value)),digest=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');}
