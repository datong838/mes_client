// @ts-nocheck — 视觉稿移植（八十六节）
import {directLocalDigest as digest} from './subcontractDirectCreditLedger';
// read must be the current owner reader: it verifies role, registered schema and
// actual byte digest. Only return the stored draft; never reconstruct from R.B.
export function readAuxSupplyHistoricalDraft(read,resultReference){
 const result=read(resultReference,'result');if(!result)return{state:'unavailable',draft:null};
 const source=read(result.body.sourceUsed,'source');if(!source)return{state:'unavailable',draft:null};
 if(source.body.businessDigest!==digest(result.body.business))return{state:'unavailable',draft:null};
 const draft=read(source.body.draft,'draft');if(!draft||digest(draft.body.business)!==digest(result.body.business))return{state:'unavailable',draft:null};
 return{state:'readable',draft};
}
