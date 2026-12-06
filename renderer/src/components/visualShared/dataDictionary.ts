// @ts-nocheck — 视觉稿通用件移植（九十一节）
// Lossless build-time JSON dictionary. Each occurrence decodes independently:
// sharing transport nodes must not introduce shared mutable application objects.
export function decodeDictionary(pack){
 if(pack?.format!=='JSON-DAG-1'||!Array.isArray(pack.keys)||!Array.isArray(pack.nodes))throw Error('Unsupported local data dictionary');
 const active=new Set();
 function value(ref){
  if(!Array.isArray(ref)){if(ref===null||typeof ref==='string'||typeof ref==='boolean'||typeof ref==='number'&&Number.isFinite(ref))return ref;throw Error('Invalid local scalar');}
  if(ref.length!==1||!Number.isSafeInteger(ref[0])||ref[0]<0||ref[0]>=pack.nodes.length||active.has(ref[0]))throw Error('Invalid local data reference');
  const index=ref[0],node=pack.nodes[index];if(!Array.isArray(node))throw Error('Invalid local dictionary node');active.add(index);let result;
  if(node[0]==='a')result=node.slice(1).map(value);
  else if(node[0]==='o'){
   if(node.length%2!==1)throw Error('Invalid local object dictionary');result={};
   for(let i=1;i<node.length;i+=2){const keyIndex=node[i],k=pack.keys[keyIndex];if(!Number.isSafeInteger(keyIndex)||keyIndex<0||keyIndex>=pack.keys.length||typeof k!=='string'||Object.hasOwn(result,k))throw Error('Invalid local property dictionary');Object.defineProperty(result,k,{value:value(node[i+1]),enumerable:true,writable:true,configurable:true});}
  }else throw Error('Invalid local dictionary node');
  active.delete(index);return result;
 }
 return value(pack.root);
}
