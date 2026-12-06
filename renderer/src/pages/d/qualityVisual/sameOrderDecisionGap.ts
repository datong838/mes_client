// @ts-nocheck — 视觉稿移植（八十八节）
import {readInspectionResultFacts} from './sameOrderInspectionResultModel';
// A gap report is not a decision producer. Presence of fields cannot prove an approved resolver.
export function readSameOrderDecisionGap(ctx,resultState){
 const facts=readInspectionResultFacts(ctx,resultState);
 if(facts.status!=='known')return {status:facts.status,issues:[],mayDispose:false,mayRelease:false};
 const result=resultState.receipts[0],plan=ctx.samplingState.receipts[0].sourceBefore.plan,items=plan.items,issues=[];
 for(const item of items){
  if(!item.criterionResolution)issues.push({code:'ORIGINAL_RESOLUTION_MISSING',itemId:item.id,label:`${item.label}的原标准解析记录未核齐`,owner:'质量标准编制岗',need:'固定解析政策、算法版、编译判定条件及逐来源采样计划'});
  if(!Array.isArray(item.criterionSelections)||item.criterionSelections.length!==item.sources.length)issues.push({code:'ORIGINAL_SELECTIONS_MISSING',itemId:item.id,label:`${item.label}的全部来源参与记录未核齐`,owner:'质量标准编制岗',need:'每个原来源的适用规则、是否强制、参与/仅记录/排除/豁免及原批准；必检不等于强制'});
 }
 // These are additional facts, separate from the historical result submission intake.
 issues.push({code:'CURRENT_CONSUMPTION_NOT_VERIFIED',label:'本结果集的当前判定消费依据尚未核验',owner:'质量检验岗',need:'当前采样集合可消费状态、完整结果与选择、实际校准人员来源及当前判定用途授权'});
 return {status:'awaiting_basis',inspectionId:result.inspectionAfter.id,resultSetRevisionId:result.resultSet.id,planRevisionId:plan.id,issues,exceedances:result.assessments.filter(x=>x.result==='fail').map(x=>({pieceId:x.pieceId,criterionSourceId:x.criterionSourceId,sourceLabel:x.sourceLabel,value:x.numericValue,lower:x.lower,upper:x.upper,clientObservationKey:x.clientObservationKey})),decision:result.inspectionAfter.decision,mayDispose:false,mayRelease:false,stockChanged:false,qualityReleased:false};
}
