// @ts-nocheck — 视觉稿移植（八十八节）
import {readMethodStandardVisualExample} from './methodStandardVisualExample';
import {readLocalEngineeringExactMethodDraft,readLocalEngineeringMethodTask} from '../engineeringBundle/localEngineeringMethodTask.ts';
import {checkSavedSamplingMethodDraft161} from '../qualityFull/samplingMethodDraftReadCheck161';
export function readMethodStandardVisualSource(handoff){
 if(handoff?.profile==='quality.method-standard.example.1'){const value=readMethodStandardVisualExample(handoff.exampleReader);if(!value)throw Error('本独立样例会话不可达，不能从归档复生');return value;}
 if(!handoff?.task||!handoff.method?.simulation)throw Error('尚未收到本次合成固定方法');
 const state=readLocalEngineeringExactMethodDraft(handoff.task),check=checkSavedSamplingMethodDraft161(state);if(check.fingerprint!==handoff.method.sourceFingerprint)throw Error('原方法草稿已经变化，请保留标准并重核方法来源');
 const original=readLocalEngineeringMethodTask(handoff.task);if(!original?.readAllowed)throw Error('当前方法与原计量资料读取受限');
 const unitLabel=original.definitions?.measure?.body?.label,characteristicLabel=original.definitions?.characteristic?.body?.label;
 if(!unitLabel||!characteristicLabel||!original.units.measure||!original.characteristic)throw Error('计量单位或检验特性原件未齐');
 return {method:handoff.method,fingerprint:check.fingerprint,unitLabel,characteristicLabel,parentSource:{origin:original.origin,characteristic:original.characteristic,unit:original.units.measure,methodSourceRevisionId:state.head.revision.id}};
}
