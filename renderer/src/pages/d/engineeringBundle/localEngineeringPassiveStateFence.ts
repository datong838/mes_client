// @ts-nocheck — 视觉稿移植
// Trusted producers pass their private state, selected by their actual owner
// registry. This passive snapshot grants no authority and never calls a reader.
export function captureEngineeringPassiveState(p){
 if(!p)return null;const shallow=x=>x&&typeof x==='object'?Object.entries(x):null,entries=Object.entries(p).map(([key,value])=>({key,value,kind:value instanceof Map?'map':value instanceof Set?'set':'value',items:value instanceof Map?[...value].map(([k,v])=>[k,v,shallow(v)]):value instanceof Set?[...value]:shallow(value)}));
 const same=(v,items)=>items===null||Object.keys(v).length===items.length&&items.every(([k,x])=>v[k]===x);
 return ()=>{if(Object.keys(p).length!==entries.length)return false;for(const x of entries){const v=p[x.key];if(v!==x.value)return false;if(x.kind==='map'){if(v.size!==x.items.length)return false;for(const[k,value,fields]of x.items)if(v.get(k)!==value||!same(value,fields))return false;}else if(x.kind==='set'){if(v.size!==x.items.length||x.items.some(k=>!v.has(k)))return false;}else if(!same(v,x.items))return false;}return true;};
}

const ownDescriptor=Object.getOwnPropertyDescriptor,prototypeOf=Object.getPrototypeOf,cloneSession=globalThis.structuredClone.bind(globalThis);
// Check each captured object for cloneability before admitting it into the
// passive predicate. This rejects Proxy nodes, including inherited prototypes.
// The final check only inspects the same ordinary objects' native descriptors
// and prototype identities; it never looks up a property or invokes a getter.
export function captureEngineeringSessionReadMask(session){
 if(!session||typeof session!=='object')return null;const keys=['owner','reader','author','authorityRevision','source'],chain=[],seen=new Set();let node=session;
 while(node!==null){if(seen.has(node))return null;seen.add(node);const descriptors=keys.map(k=>[k,ownDescriptor(node,k)]);if(descriptors.some(([,d])=>d&&(!Object.hasOwn(d,'value')||d.get||d.set)))return null;try{cloneSession(node);}catch{return null;}const parent=prototypeOf(node);chain.push({node,parent,descriptors});node=parent;}
 return ()=>{for(const {node,parent,descriptors}of chain){if(prototypeOf(node)!==parent)return false;for(const[k,before]of descriptors){const after=ownDescriptor(node,k);if(!before){if(after)return false;}else if(!after||!Object.hasOwn(after,'value')||after.get||after.set||after.value!==before.value||after.writable!==before.writable||after.enumerable!==before.enumerable||after.configurable!==before.configurable)return false;}}return true;};
}
