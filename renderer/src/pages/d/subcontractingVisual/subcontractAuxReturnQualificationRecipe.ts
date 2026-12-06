// @ts-nocheck — 视觉稿移植（八十六节）
import{directLocalDigest as digest}from './subcontractDirectCreditLedger';
// Fixed LOCAL recipe from checker与原请求号reader语义闭包.json. These pure
// formatters issue nothing and do not establish source truth or authority.
const copy=x=>structuredClone(x);
export function auxReturnPreflightMaterial(input){
 const businessMaterial=copy(input.business);if(!businessMaterial||typeof businessMaterial!=='object'||!businessMaterial.payload)throw Error('完整待编制B材料欠缺');
 if(input.namespace?.commandCode==='auxMaterial.resolveReturnQuality')delete businessMaterial.payload.qualityScope;
 else if(input.namespace?.commandCode==='auxMaterial.postReturn'){if(businessMaterial.payload.qualityResolution?.kind==='complete')delete businessMaterial.payload.qualityResolution.qualityScope;}
 else throw Error('未知返还preflight command');
 return{namespace:copy(input.namespace),sourceFrame:input.sourceFrame,sourceSupply:copy(input.sourceSupply),subcontractOrder:copy(input.subcontractOrder),supplierScope:copy(input.supplierScope),targetObservations:copy(input.targetObservations),physicalObservation:copy(input.physicalObservation),lineageObservations:copy(input.lineageObservations),policy:copy(input.policy),businessMaterial,agreementOriginal:copy(input.agreementOriginal)};
}
export const auxReturnPreflightDigest=input=>digest(auxReturnPreflightMaterial(input));
export function auxReturnQualificationDigests({preflightInputDigest,purpose,quantity,policyRevision,parameterSchemaId,supplierScope,targetObservations,lineageObservations,members}){
 return{inputDigest:digest({preflightInputDigest,purpose,quantity,policyRevision,parameterSchemaId}),scopeDigest:digest({supplierScope,targetObservations,lineageObservations}),setDigest:digest(members)};
}
