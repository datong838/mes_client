// @ts-nocheck — 视觉稿移植（八十六节）
import {sha256} from '../../../components/visualShared/localDigest';
import {directLocalDigest as digest} from './subcontractDirectCreditLedger';
import {AUX_SUPPLY_CORE_SCHEMA,encodeAuxSupplyCore,decodeAuxSupplyCore} from './subcontractAuxSupplyCore';
import {AUX_CONSUMPTION_CORE_SCHEMA,encodeAuxConsumptionCore,decodeAuxConsumptionCore} from './subcontractAuxConsumptionCore';
import {AUX_RETURN_CORE_SCHEMA,encodeAuxReturnCore,decodeAuxReturnCore} from './subcontractAuxReturnCore';
import {validateAuxReturnDocument} from './subcontractAuxReturnProtocol';
const common='urn:mrpmes:local:aux-return-native-candidate:common.1#/$defs/';
// Pure assembly only. The owner supplies private original readers; this helper
// neither issues documents nor grants source completeness or write admission.
export function collectAuxReturnCoreScope({supplies,facts,returns,readSupply,readFact,readReturn,isCurrent}){
 const empty=reason=>({state:'incomplete',reason,supplyCores:[],factCores:[],returnCores:[]});
 try{
  if(typeof isCurrent!=='function'||!isCurrent())return empty('current_owner_unavailable');
  const rows=structuredClone({supplies,facts,returns}),seen=new Set();
  function family(list,read,encode,decode,codec,definition){
   if(!Array.isArray(list)||typeof read!=='function')throw Error('original_reader_missing');
   return list.map(row=>{
    if(!row?.id||seen.has(row.id))throw Error('duplicate_entity');seen.add(row.id);
    const actual=read(row.id);if(!actual||typeof actual.bytes!=='string'||actual.reference?.id!==row.id||sha256(actual.bytes)!==actual.reference.contentDigest)throw Error('actual_original_missing');
    const body=decode(actual.bytes);if(digest(body)!==digest(encode(row).body))throw Error('actual_core_row_mismatch');
    const result={reference:structuredClone(actual.reference),codec,bytes:actual.bytes,body};
    if(!validateAuxReturnDocument(common+definition,result).valid)throw Error('actual_core_schema_mismatch');
    return result;
   }).sort((a,b)=>a.reference.id.localeCompare(b.reference.id));
  }
  const supplyCores=family(rows.supplies,readSupply,encodeAuxSupplyCore,decodeAuxSupplyCore,AUX_SUPPLY_CORE_SCHEMA,'supplyCoreRecord');
  const factCores=family(rows.facts,readFact,encodeAuxConsumptionCore,decodeAuxConsumptionCore,AUX_CONSUMPTION_CORE_SCHEMA,'consumptionCoreRecord');
  const returnCores=family(rows.returns,readReturn,encodeAuxReturnCore,decodeAuxReturnCore,AUX_RETURN_CORE_SCHEMA,'returnCoreRecord');
  if(!isCurrent())return empty('current_owner_changed');
  return{state:'complete_core_set',supplyCores,factCores,returnCores};
 }catch(error){return empty(error.message);}
}
