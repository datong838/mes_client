// @ts-nocheck — 视觉稿移植（八十八节）
import {digest} from './planCodec';
const readers=new WeakMap(),uid=()=>crypto.randomUUID();
/** New synthetic example prerequisites, never an import of a prior owner. */
export function createMethodStandardVisualExample(){
 const fixtureId=uid(),methodId=uid(),controlId=uid(),method={id:uid(),stage:'received',simulation:true,runtimeRegistered:false,businessFactsWritten:false,body:{schemaVersion:'quality.sampling-method-draft.1',methodCode:'EXAMPLE-THICKNESS',methodName:'厚度检验方法 · 独立样例',baseMethodRevisionId:null,destructive:false,sharingAllowed:false,samplePieceUomId:uid(),applicableValueKinds:['numeric'],windowPolicyCode:'example.fixed-window',requiresInstrument:true,sopDocumentRevisionId:uid(),instruments:[{clientLineKey:'example-gauge-1',instrumentId:uid(),sortNo:1}]},publication:{simulation:true,methodRevisionId:methodId,controlId,controlVersion:'1',status:'active'},handoff:{simulation:true,methodRevisionId:methodId,controlId,controlVersion:'1',samplingAuthorized:false,calibrationAsserted:false}};
 method.sourceFingerprint=digest({fixtureId,method});const source={method,fingerprint:method.sourceFingerprint,sourceKind:'independent_visual_example',currentEnterpriseSourceVerified:false,unitLabel:'微米',sampleUnitLabel:'样件',characteristicLabel:'厚度（独立样例）',parentSource:{fixtureId,simulation:true,assumedUpstreamOnly:true,scope:'本地前提，不是原任务/企业来源/出生记录'}};const reader=Object.freeze({kind:'method_standard_visual_example_reader'});readers.set(reader,source);return {profile:'quality.method-standard.example.1',exampleReader:reader,method:structuredClone(method),simulation:true};
}
export function readMethodStandardVisualExample(reader){const value=readers.get(reader);return value?structuredClone(value):null;}
