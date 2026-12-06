// @ts-nocheck — 视觉稿移植（八十四节）
import {sha256} from '../../../components/visualShared/localDigest';
export const lifecycleCanonical=x=>Array.isArray(x)?'['+x.map(lifecycleCanonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+lifecycleCanonical(x[k])).join(',')+'}':JSON.stringify(x);
export const lifecycleDigest=x=>sha256(lifecycleCanonical(x));
export function lifecycleReceiptDigest(r){const {integrityDigest,...body}=r;return lifecycleDigest(body);}
const clone=x=>JSON.parse(JSON.stringify(x));
export function projectExecutionLifecycle(start,s){
 try{
  if(s?.canRead===false)return {status:'restricted',issues:['当前无权读取阶段、结束与清空原件。']};
  if(s?.pending)return {status:'pending',issues:['原阶段或清空结果未知，请按原编号查询。']};
  if(!start||start.integrityDigest!==lifecycleReceiptDigest(start)||start.sourceDigest!==lifecycleDigest(start.sourceBefore))throw Error('本单原开始内容未核齐，不接其它执行或补造阶段。');
  let current={baseStartReceiptId:start.id,baseStartDigest:start.integrityDigest,productionOrderId:start.productionOrderId,assignmentId:start.assignmentId,execution:clone(start.execution),phase:clone(start.phase),phases:[clone(start.phase)],phaseEnds:[],holds:clone(start.holds),facts:clone(start.phaseFacts),resourceStates:clone(start.currentResourceStates),resolutions:[],executionEnd:null,warehouseQuantity:start.sourceBefore.warehouseQuantity,custodyQuantity:start.sourceBefore.custodyQuantity,productionUseQuantity:'0'};
  for(const h of current.holds){const facts=current.facts.filter(f=>f.holdId===h.id&&f.phaseId===current.phase.id&&f.executionId===current.execution.id&&f.resourceId===h.resourceId&&f.kind==='acquire');if(facts.length!==1)throw Error('原开始的占用与真实阶段事实不对应。');h.purpose=current.phase.kind;h.currentPhaseFactId=facts[0].id;}
  let previous=start.integrityDigest;
  for(const r of s?.operations||[]){
   if(r.baseStartReceiptId!==start.id||r.baseStartDigest!==start.integrityDigest||r.previousReceiptDigest!==previous||r.beforeDigest!==lifecycleDigest(current)||r.integrityDigest!==lifecycleReceiptDigest(r)||r.after.execution.id!==start.execution.id||r.after.assignmentId!==start.assignmentId||new Set(r.after.holds.map(h=>h.id)).size!==r.after.holds.length||current.holds.some(h=>!r.after.holds.some(x=>x.id===h.id)))throw Error('原阶段、结束或清空回执不对应，停止展示，不能改历史补出当前状态。');
   current=clone(r.after);previous=r.integrityDigest;
  }
  return {status:'ready',current,lastReceiptDigest:previous,localOnly:true};
 }catch(e){return {status:'incomplete',issues:[e.message]};}
}
