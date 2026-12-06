// @ts-nocheck — 视觉稿移植（八十九节）
import {clone,freeze,canonical} from '../physicalCodec';
import {contracts,assertPhysical} from './physicalSchema';
const has=(x,k)=>x!==null&&typeof x==='object'&&Object.prototype.hasOwnProperty.call(x,k)&&x[k]!==undefined;
function command(kind){const c=contracts.commands[kind];if(!c)throw new TypeError('unknown physical kind');return c;}
function required(ctx,keys){for(const k of keys)if(!has(ctx,k))throw new TypeError(`missing context.${k}`);}
function constants(map){const o={};for(const [pointer,value] of Object.entries(map)){const keys=pointer.slice(1).split('/');let target=o;keys.slice(0,-1).forEach(k=>{target=target[k]??=( {} );});target[keys.at(-1)]=clone(value);}return o;}
export function physicalRequest(kind,payload,context){
 const c=command(kind);required(context,['tenantId','actorId','businessDate','reason','key']);
 const business={...constants(c.businessConstants),tenantId:context.tenantId,actorId:context.actorId,business:{businessDate:context.businessDate,reason:context.reason,payload:clone(payload)}};
 const request={...constants(c.logicalConstants),idempotencyKey:context.key,business};
 assertPhysical(kind,'request',request);return freeze(request);
}
// This function encodes a newly committed candidate result. Reads/replay return
// the sealed original R; they must never call this with today's source context.
export function physicalResponse(kind,request,result,context){
 const c=command(kind);assertPhysical(kind,'request',request);assertPhysical(kind,'result',result);
 required(context,['at','receiptId','requestSchemaRevisionId','requestDigest','digestRequest','affectedObjects','sourceUsed','nativeSourceUsed','native137RoleBindings','effectReceipt','effectDecision','diagnostic','replayed']);
 if(typeof context.digestRequest!=='function')throw new TypeError('context.digestRequest must be a synchronous function');
 const before=canonical(request),actual=context.digestRequest(request);
 if(canonical(request)!==before)throw new TypeError('digestRequest mutated request');
 if(typeof actual!=='string'||!/^[0-9a-f]{64}$/.test(actual)||actual!==context.requestDigest)throw new TypeError('requestDigest does not match complete request');
 if(context.effectReceipt?.actualReceiptId!==context.receiptId)throw new TypeError('effectReceipt.actualReceiptId must identify this command receipt');
 const nativeResponse={...constants(c.nativeResponseConstants),receipt:{...constants(c.nativeResponseConstants).receipt,receiptId:context.receiptId,idempotencyKey:request.idempotencyKey,completedAt:context.at,replayed:context.replayed,affectedObjects:clone(context.affectedObjects)},result:clone(result)};
 const domain=constants(c.domainConstants);
 Object.assign(domain,{tenantId:request.business.tenantId,actorId:request.business.actorId,sourceUsed:clone(context.sourceUsed),effectReceipt:clone(context.effectReceipt),native137RoleBindings:clone(context.native137RoleBindings)});
 Object.assign(domain.nativeResult,{nativeResponse,sourceUsed:clone(context.nativeSourceUsed),effectDecision:context.effectDecision,diagnostic:clone(context.diagnostic)});
 const response=constants(c.responseConstants);
 Object.assign(response.receipt,{receiptId:context.receiptId,idempotencyKey:request.idempotencyKey,requestSchemaRevisionId:context.requestSchemaRevisionId,requestDigest:context.requestDigest,completedAt:context.at,replayed:context.replayed});
 response.result=domain;assertPhysical(kind,'response',response);return freeze(response);
}
export const physicalWireBoundary=freeze({...contracts.boundary,mode:'offline_structure_candidate',nativeApprovalDependencyAssembled:false,sourceQualificationVerified:false});
