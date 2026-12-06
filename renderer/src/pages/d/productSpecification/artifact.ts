// @ts-nocheck — 视觉稿域级移植（八十四节）
export async function artifact(content,id){const body=typeof content==='string'?content:JSON.stringify(content);const bytes=new TextEncoder().encode(body),hash=await globalThis.crypto.subtle.digest('SHA-256',bytes);return {id,body,sha256:[...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join(''),localOnly:true};}
