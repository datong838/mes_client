// @ts-nocheck — 视觉稿移植（八十五节）
import reviewPolicy from './planningReviewFixture.json';
import { inputDigest, canonicalInput } from './productionPlanningInputs';
const clone=x=>JSON.parse(JSON.stringify(x));
const micro=x=>typeof x==='string'&&/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(x)?BigInt(x.split('.')[0])*1000000n+BigInt((x.split('.')[1]||'').padEnd(6,'0')):null;
const minute=x=>Number.isSafeInteger(x)&&x>=0;
export async function simulateProductionSnapshot(snapshot){
 const incomplete=message=>({state:'incomplete',termination:'missing_or_invalid_input',assignments:[],blockers:[message],metrics:null});
 if(!snapshot||snapshot.state!=='ready'||!snapshot.sources?.complete)return incomplete('所选固定输入尚未完整，不能生成可行候选。');
 if(await inputDigest(snapshot.sources)!==snapshot.inputDigest)return incomplete('固定输入摘要与原内容不一致，请核原冻结回执。');
 const src=snapshot.sources,rules=src.simulationRules;
 if(!rules||rules.localOnly!==true||rules.algorithmRevisionId!==src.policies?.algorithm||rules.method!=='finite_serial_earliest_slot_v1'||!Array.isArray(rules.profiles))return incomplete('本快照未固定可执行的原算法与速率参数；请另取完整依据冻结新输入，不能用今天参数补旧快照。');
 if(!Array.isArray(src.operations)||!src.operations.length||!Array.isArray(src.resources)||rules.profiles.length!==src.operations.length)return incomplete('工序、资源或算法参数集合不完整。');
 const start=Date.parse(src.horizon?.start),limit=Date.parse(src.horizon?.end),due=Date.parse(rules.dueAt);
 if(!Number.isFinite(start)||!Number.isFinite(limit)||start>=limit||!Number.isFinite(due))return incomplete('排程时段或原交期未完整取得。');
 if(!src.material||micro(src.material.available)===null||micro(src.material.recipe?.requiredQuantity)===null||micro(src.material.available)<micro(src.material.recipe.requiredQuantity)||src.material.quality?.state!=='eligible')return incomplete('原材料预算或生产用途不满足本次输入。');
 const energyWeight=micro(src.policies?.objectives?.energy);if(energyWeight===null||energyWeight>0n)return incomplete('本例未固定能耗模型，不能把缺失能耗当零参与优化。');
 const completed=new Map(),resourceWindows=new Map(),assignments=[];let setupTotal=0;
 for(const op of src.operations){
  const matches=rules.profiles.filter(x=>x.nodeKey===op.nodeKey);if(matches.length!==1||completed.has(op.id)||op.productionOrderId!==src.productionOrderId)return incomplete('工序原身份、所属生产单或参数映射未准确对应。');
  const p=matches[0],rate=micro(p.ratePerHour),quantity=micro(op.plannedQuantity?.value),primary=src.resources.find(x=>x.id===p.primaryResourceId);
  if(!primary||!rate||!quantity||op.plannedQuantity.uomId!==p.quantityUom||!minute(p.setupMinutes)||!minute(p.waitAfterPredecessorMinutes)||!Array.isArray(p.auxiliaryResourceIds))return incomplete(`${op.name}的原速率、单位或等待参数未取得。`);
  if(!primary.nodes?.includes(op.nodeKey)||(primary.kind==='equipment'&&primary.capabilityRevision!==p.capabilityRevisionId))return incomplete(`${op.name}的主资源能力版与原冻结不一致。`);
  const ids=[p.primaryResourceId,...p.auxiliaryResourceIds];if(new Set(ids).size!==ids.length)return incomplete(`${op.name}重复声明同一资源，不能重复计能力。`);
  const resources=ids.map(id=>src.resources.find(x=>x.id===id));if(resources.some(x=>!x||!x.nodes?.includes(op.nodeKey)||!x.predicatesComplete||!Array.isArray(x.bookings)||!Array.isArray(x.holds)))return incomplete(`${op.name}的完整资源需求或原预约占用集合未取得。`);
  if(resources.some(x=>x.kind==='employee'&&(x.qualification?.state!=='qualified'||!x.qualification.nodes?.includes(op.nodeKey)||x.employment?.state!=='eligible'||x.employment?.purpose!=='production'||!Number.isFinite(Date.parse(x.qualification?.validUntil))||Date.parse(x.qualification.validUntil)<limit||!Number.isFinite(Date.parse(x.employment?.validFrom))||Date.parse(x.employment.validFrom)>start||!Number.isFinite(Date.parse(x.employment?.validUntil))||Date.parse(x.employment.validUntil)<limit)))return incomplete(`${op.name}的实际员工原资格或任职未满足。`);
  const predecessors=op.predecessorOperationIds;if(!Array.isArray(predecessors)||predecessors.some(id=>!completed.has(id)))return incomplete(`${op.name}的前序工序或顺序未完整取得。`);
  const durationBig=(quantity*3600000n+rate-1n)/rate+BigInt(p.setupMinutes)*60000n;if(durationBig<=0n||durationBig>BigInt(Number.MAX_SAFE_INTEGER))return incomplete(`${op.name}的预测时长超出本例预算。`);
  const duration=Number(durationBig);let cursor=Math.max(start,...predecessors.map(id=>completed.get(id)))+p.waitAfterPredecessorMinutes*60000;
  const windows=[];let calendarEnd=limit;
  for(const r of resources){
   const calStart=Date.parse(r.calendarStart),calEnd=Date.parse(r.calendarEnd);if(!Number.isFinite(calStart)||!Number.isFinite(calEnd))return incomplete(`${r.name}的原日历未完整取得。`);cursor=Math.max(cursor,calStart);calendarEnd=Math.min(calendarEnd,calEnd);
   for(const w of [...r.bookings,...r.holds,...(resourceWindows.get(r.id)||[])]){const a=typeof w.start==='number'?w.start:Date.parse(w.start),b=typeof w.end==='number'?w.end:Date.parse(w.end);if(!Number.isFinite(a)||!Number.isFinite(b)||a>=b)return incomplete(`${r.name}存在未核清时段的预约或实际占用，不能当空闲。`);windows.push({start:a,end:b});}
  }
  for(let n=0;n<=windows.length;n++){const conflicts=windows.filter(x=>cursor<x.end&&cursor+duration>x.start);if(!conflicts.length)break;cursor=Math.max(...conflicts.map(x=>x.end));}
  if(cursor+duration>calendarEnd)return {state:'blocked',termination:'no_slot_in_frozen_horizon',assignments:[],blockers:[`${op.name}在原排程时段内没有满足完整资源及前后序的空档。`],metrics:null};
  const end=cursor+duration;completed.set(op.id,end);setupTotal+=p.setupMinutes;
  assignments.push({workOperationId:op.id,nodeKey:op.nodeKey,name:op.name,quantity:{...op.plannedQuantity},primaryResourceId:p.primaryResourceId,resourceIds:ids,start:new Date(cursor).toISOString(),end:new Date(end).toISOString(),setupMinutes:p.setupMinutes,waitAfterPredecessorMinutes:p.waitAfterPredecessorMinutes,capabilityRevisionId:p.capabilityRevisionId,material:op.nodeKey===src.material.recipe.forNode?{balanceId:src.material.balanceId,quantity:src.material.recipe.requiredQuantity,uom:src.material.uom}:null});
  for(const id of ids){const a=resourceWindows.get(id)||[];resourceWindows.set(id,[...a,{start:cursor,end}]);}
 }
 const finish=Math.max(...completed.values());return {state:'feasible',termination:'finite_serial_solution',assignments,blockers:[],metrics:{predictedFinish:new Date(finish).toISOString(),lateMinutes:Math.max(0,Math.ceil((finish-due)/60000)),setupMinutes:setupTotal,energyKwh:null,energyState:'unavailable'},optimality:'not_proven'};
}
export function initialProductionSimulation(snapshotId){return {selectedSnapshotId:snapshotId,canSimulate:true,results:[],pending:null,error:''};}
export function productionSimulationReducer(s,a){
 if(a.type==='PERMISSION')return {...s,canSimulate:a.value,error:''};
 if(a.type==='SELECT'){if(s.pending)return {...s,error:'原仿真结果未知，只能核原回执，不能切换输入另做。'};return {...s,selectedSnapshotId:a.id,error:''};}
 if(a.type==='ERROR')return {...s,error:a.value};
 if(a.type==='COMMIT'){
  if(s.pending)return {...s,error:'原仿真结果未知，请按原请求号查询。'};
  if(!a.canRead||!s.canSimulate)return {...s,error:'当前无权读取或执行本单仿真。'};
  if(!a.snapshot||a.snapshot.id!==s.selectedSnapshotId||a.snapshot.inputDigest!==a.inputDigest)return {...s,error:'所选固定输入已经变化，请重新核对原快照。'};
  if(s.results.some(x=>x.inputSnapshotId===a.snapshot.id&&x.inputDigest===a.inputDigest))return {...s,error:'本例同份固定输入已有原仿真，请查看原结果，不重复生成。'};
  const n=s.results.length+1,id=`${a.snapshot.id}-SIM-${n}`,result={id,key:`${id}-KEY`,receiptId:`${id}-RECEIPT`,inputSnapshotId:a.snapshot.id,inputDigest:a.inputDigest,algorithmRevisionId:a.snapshot.sources.policies?.algorithm,createdBy:clone(reviewPolicy.actors.planner),seed:'fixed-local-1',...clone(a.result),localOnly:true};
  result.assignments=result.assignments.map((x,i)=>({...x,id:`${id}-CAND-${i+1}`,inputSnapshotId:a.snapshot.id,simulationId:id}));
  result.simulationId=id;result.candidateRevisionId=`${id}-REV`;result.terminationCode=result.termination;result.candidateCount=result.assignments.length;result.blockerCount=result.blockers.length;result.candidateRevision={id:result.candidateRevisionId,version:'1',state:'draft',simulationId:id,inputSnapshotId:a.snapshot.id,inputDigest:a.inputDigest,candidateAssignmentIds:result.assignments.map(x=>x.id),createdByCanonical:canonicalInput(result.createdBy),contentCanonical:canonicalInput(result.assignments.map(({id,inputSnapshotId,simulationId,...details})=>details))};
  return {...s,error:'',results:[...s.results,result],pending:a.unknown?{key:result.key,id}:null};
 }
 if(a.type==='QUERY'){if(!a.canRead)return {...s,error:'当前无权读取原仿真回执。'};if(!s.pending)return s;return a.completed?{...s,pending:null,error:''}:{...s,error:'原仿真仍未取得确定回执，保留原请求号核对，不重新计算。'};}
 return s;
}
