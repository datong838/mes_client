// @ts-nocheck — 视觉稿移植（八十四节）
import {prepareFixedMethodNativeBody} from './fixedMethodNativeBody';
import {readLocalEngineeringMethodTaskFixedProof} from '../engineeringBundle/localEngineeringMethodTask.ts';
const readers=new WeakMap();
export function createFixedMethodHandoff(task,returnHash='#engineering-bundle'){
 const proof=readLocalEngineeringMethodTaskFixedProof(task);
 if(!proof||proof.pending||!proof.current)return null;
 const reader=Object.freeze({kind:'fixed_method_read_handoff'});readers.set(reader,{task,methodId:proof.methodId,returnHash:['#product-specification','#engineering-bundle'].includes(returnHash)?returnHash:'#engineering-bundle'});return reader;
}
export function readFixedMethodHandoff(reader){
 const p=readers.get(reader);if(!p)return {status:'none'};
 const proof=readLocalEngineeringMethodTaskFixedProof(p.task,p.methodId);
 if(!proof)return {status:'restricted',returnHash:p.returnHash};
 if(proof.pending||!proof.current)return {status:'pending',methodId:p.methodId,returnHash:p.returnHash};
 let nativeBodyPreparation;try{nativeBodyPreparation=prepareFixedMethodNativeBody(proof);}catch(error){nativeBodyPreparation={status:'incomplete',issue:String(error.message),nativeContractAdopted:false,nativeOriginComplete:false,publicationCreated:false};}
 return {status:'known',proof,nativeBodyPreparation,returnHash:p.returnHash,nativeContractAdopted:false,writeCapabilityIncluded:false};
}
