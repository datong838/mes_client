// @ts-nocheck — 视觉稿通用件移植（九十一节）
// Local synthetic-original registry. Missing module-lifetime evidence stays unknown.
// This is not persistence, a server signature, or a replacement for current read authority.
const originals=new Map();let sequence=0;
const copy=x=>JSON.parse(JSON.stringify(x));
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
function freeze(x){if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
export function retainOriginal(namespace,pending,before){const result={...copy(pending),seal:namespace+'-LOCAL-ORIGINAL-'+(++sequence)};originals.set(result.seal,freeze({namespace,pending:copy(result),before:copy(before)}));return result;}
export function readRetainedOriginal(namespace,pending){const original=originals.get(pending?.seal);return original&&original.namespace===namespace&&canonical(original.pending)===canonical(pending)?copy(original):null;}
export const equalOriginal=(a,b)=>canonical(a)===canonical(b);
