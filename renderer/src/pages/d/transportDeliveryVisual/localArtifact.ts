// @ts-nocheck — 视觉稿移植（八十七节）
// Hash actual local synthetic artifact bytes. This is never a real issuer, approval, canonical wire, or business authority.
export async function localArtifact(body,revisionId){const bytes=new TextEncoder().encode(body);const digest=await crypto.subtle.digest('SHA-256',bytes);const sha256=[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');return {body,sha256,ref:{revisionId,schemaRevisionId:'DRILL-LOCAL-SYNTHETIC-ARTIFACT-SCHEMA',sha256},localOnly:true};}
