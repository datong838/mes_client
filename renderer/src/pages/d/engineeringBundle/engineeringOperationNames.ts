// @ts-nocheck — 视觉稿移植
// Read-only labels: an operation is named only by one observation of the
// exact version referenced by every fixed step sharing that operation ID.
export function publishedOperationNames(steps,documents){
 const refs=new Map();
 for(const step of steps||[]){const ref=step.operationType;if(!ref?.id)continue;const versions=refs.get(ref.id)||new Set();versions.add(typeof ref.expectedVersion==='string'&&ref.expectedVersion?ref.expectedVersion:null);refs.set(ref.id,versions);}
 const matches=new Map();
 for(const doc of documents||[]){const ref=doc.body?.nativeOperationType;if(doc.kind!=='native_operation_observation'||typeof ref?.expectedVersion!=='string'||!ref.expectedVersion||refs.get(ref?.id)?.size!==1||!refs.get(ref.id).has(ref.expectedVersion))continue;const values=matches.get(ref.id)||[];values.push(doc.body.label);matches.set(ref.id,values);}
 const names={};for(const [id,labels] of matches){const label=labels[0];if(labels.length===1&&typeof label==='string'&&label.trim()&&!label.startsWith('本地工序类型解释 '))names[id]=label;}return names;
}
