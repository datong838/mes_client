// @ts-nocheck — 视觉稿移植
// Internal local row store shared by the engineering producers. An identity
// bridge conveys no domain ownership, read permission, source or publish right.
const registry=new Map(),born=new WeakSet(),canonical=x=>JSON.stringify(x);
export function prepareEngineeringSubject(tenantId,kind,objectId,at,pending){const key=canonical([tenantId,kind,objectId]);let row=registry.get(key)||pending.get(key);if(!row){row=Object.freeze({id:crypto.randomUUID(),tenant_id:tenantId,created_at:at,row_version:'1',subject_kind:kind,object_id:objectId});born.add(row);pending.set(key,row);}return row;}
export function canCommitEngineeringSubjects(pending){for(const[key,row]of pending){if(!born.has(row)||key!==canonical([row.tenant_id,row.subject_kind,row.object_id])||registry.has(key)&&registry.get(key).id!==row.id)return false;}return true;}
export function commitEngineeringSubjects(pending){if(!canCommitEngineeringSubjects(pending))return false;for(const[key,row]of pending)registry.set(key,row);return true;}
