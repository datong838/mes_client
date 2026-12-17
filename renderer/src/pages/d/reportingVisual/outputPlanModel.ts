// @ts-nocheck — 视觉稿移植（八十八节）
// 2026-12-11 Q78：本单原件的合成 fixture（outputPlanReadFixture.json）已下线 —— 真库对应表 0 行，没有真原件可套。
// 读取入口在缺少本批会话原件时即返回「未承接/受限」，不会读到这里；只留最小空壳防误用。
const fixture: any = { actor: {}, employee: {}, events: [], occurredAt: "", productionOrderId: "",
  businessDate: "", workOperationId: "", outputItemPolicy: {}, scheduledAt: "", capturedAt: "",
  measurement: {}, policy: {} };
export const sameOrderFixtureUnavailable = "现有数据没有本单原件（对应表 0 行）；本页不套合成案例。";
import {readProductionPlanIntake} from '../productionSourcesVisual/productionPlanIntake';
import {lifecycleCanonical as canonical,lifecycleDigest as digest,projectExecutionLifecycle} from '../productionSourcesVisual/executionLifecycleState';
const clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>canonical(a)===canonical(b);
export const outputPlanConditions={normal:'本次独立工程批准与来源齐备',missing:'完整影响来源未齐',approval:'原工程批准已撤销',engineering:'当前规格已变更',algorithm:'完成算法已换版',prior:'已有输出要求版，不能另发初版',period:'发布业务期间关闭',expired:'当前读取已过期',changed:'读取后工序版本变化'};
export const initialOutputPlan=()=>({quantity:'100',reason:'按独立工程批准发布本单挤压完整产出要求',scenario:'normal',canRead:true,canWrite:true,ack:false,read:null,receipts:[],pending:null,error:''});
export function readSameOrderOutputPlan(production,startState,lifeState,s){
 if(!s.canRead)return {status:'restricted',issues:['当前无权读取本单输出定义与原批准。']};
 if(s.pending)return {status:'pending',issues:['原发布结果未知，只查原编号，不再发布。']};
 const intake=readProductionPlanIntake(production),issues=[];
 if(intake.status!=='confirmed'||!intake.production?.complete)return {status:'incomplete',issues:['先取得本会话真实已发布生产单、完整工序和工程引用。']};
 const op=intake.production.operations.find(x=>x.nodeKey==='EXTRUDE');if(!op||op.id!==fixture.workOperationId||intake.productionOrderId!==fixture.productionOrderId)return {status:'incomplete',issues:['本例工程批准只覆盖这张生产单的挤压工序，不能套用其它生产单。']};
 if(!op.version||op.version!=='1')issues.push('工序当前版本与本次工程批准不一致。');
 if(startState?.pending||startState?.canRead===false)issues.push('本单原执行结果待核或读取受限，完整影响不能确认。');
 const executions=[];for(const start of startState?.receipts||[]){if(start.productionOrderId!==intake.productionOrderId||!start.sourceBefore?.operationId||start.sourceBefore.assignment?.id!==start.assignmentId){issues.push('实际执行与本单工序原父链未齐，不能按编号格式猜归属。');continue;}if(start.sourceBefore.operationId!==op.id)continue;const v=projectExecutionLifecycle(start,lifeState);if(v.status!=='ready')issues.push('本单原执行、阶段或结束当前读取未齐。');else executions.push({id:v.current.execution.id,version:v.current.execution.version,endedAt:v.current.execution.endedAt,activeHolds:v.current.holds.filter(h=>h.active).map(h=>h.id)});}
 const source=clone(fixture);if(s.scenario==='missing')source.scopeComplete=false;if(s.scenario==='approval')source.approval.state='revoked';if(s.scenario==='engineering')source.specRevisionId='DRILL-OTHER-SPEC';if(s.scenario==='algorithm')source.algorithm.id='DRILL-OTHER-ALGORITHM';if(s.scenario==='prior')source.priorOutputPlans=[{id:'DRILL-EXISTING-PLAN',revisionNo:'1'}];if(s.scenario==='period')source.periodOpen=false;if(s.scenario==='expired')source.capturedAt='2026-11-02T10:22:00+08:00';if(s.scenario==='changed')source.workOperationVersion='2';
 if(!source.scopeComplete||!source.policy.fullImpactRead)issues.push('输出定义、既存报告及影响集合尚未完整返回，不能把缺读当空。');
 if(source.approval.state!=='approved')issues.push('原独立工程批准已撤销，交工程审核岗重新处理。');
 if(!source.periodOpen)issues.push('当前发布期间关闭，交期间责任岗处理。');if(Date.parse(source.capturedAt)>Date.parse(source.validUntil))issues.push('本次输出定义读取已超过有效期。');
 if(source.priorOutputPlans.length||s.receipts.length)issues.push('本工序已有输出要求原件；初版不重复发布，后续修订须核真实前版与影响。');
 if(source.existingReports.length||!source.policy.allowInitialDefinitionForExistingExecution)issues.push('已发生报告或执行影响不在本次初版批准范围，须走工程变更。');
 if(source.workOperationVersion&&source.workOperationVersion!==op.version)issues.push('本次工序版本变化，请重新核完整影响与批准。');
 const a=source.approval,engineering=intake.engineering;
 if(source.itemId!==engineering.item.id||source.specRevisionId!==engineering.spec.id||a.itemId!==source.itemId||a.specRevisionId!==source.specRevisionId||a.uomId!==op.plannedQuantity.uomId)issues.push('本单当前产品、规格或计量单位不匹配原工程批准。');
 if(source.algorithm.state!=='approved'||source.policy.state!=='approved'||a.algorithmRevisionId!==source.algorithm.id||a.policyRevisionId!==source.policy.id||source.algorithm.conversion!=='identity_same_uom'||source.algorithm.nativeUomId!==a.uomId||source.algorithm.completionUomId!==op.plannedQuantity.uomId)issues.push('当前已准完成算法、政策或单位与原批准不一致。');
 if(!/^(?:[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(s.quantity))issues.push('主产要求量须为正数，最多6位小数。');
 if(s.quantity!==a.plannedQuantity||a.plannedQuantity!==op.plannedQuantity.value)issues.push('当前独立批准仅覆盖100支主产；改量须取得相应完整工程批准，不能沿用旧批准。');
 if(!s.reason.trim()||s.reason.length>2000)issues.push('填写本次发布原因，最多2000字。');
 const business={businessDate:'2026-11-02',reason:s.reason,payload:{workOperation:{id:op.id,expectedVersion:op.version},algorithmRevisionId:source.algorithm.id,policyRevisionId:source.policy.id,slots:[{clientSlotKey:'MAIN',slotCode:'MAIN',itemId:source.itemId,specRevisionId:source.specRevisionId,uomId:source.uomId,outputRole:'main',completionRole:'driver',plannedQuantity:s.quantity}]}};
 return {status:issues.length?'incomplete':'ready',issues,intake,op,business,source:{...source,sourceProductionReceiptId:intake.receiptId,sourceProductionDigest:intake.sourceSnapshotDigest,existingLocalExecutions:executions},noPhysicalEffects:true};
}
export const outputPlanFrame=(production,start,life,s)=>canonical({read:readSameOrderOutputPlan(production,start,life,s),canWrite:s.canWrite});
export function outputPlanReducer(s,a){
 const fail=error=>({...s,error});
 if(a.type==='CURRENT'){if(s.pending&&Object.keys(a).some(k=>!['type','canRead','canWrite','production','start','life'].includes(k)))return fail('原发布结果未知，不更改条件或意图。');return {...s,...Object.fromEntries(['canRead','canWrite','scenario','quantity','reason'].filter(k=>k in a).map(k=>[k,a[k]])),read:null,ack:false,error:''};}
 if(a.type==='ACK')return {...s,ack:!!a.value};
 if(a.type==='QUERY'){if(!s.canRead||readProductionPlanIntake(a.production).status!=='confirmed')return fail('当前读取受限或本单来源未确定，保留原发布编号。');if(!s.pending)return s;if(a.production?.released?.result?.productionOrderId!==s.pending.productionOrderId)return fail('原编号不属于当前生产单，不能套取其它单结果。');return a.completed?{...s,pending:null,read:null,ack:false,error:''}:fail('原发布仍未知，只核这一笔，不另起编号。');}
 if(s.pending)return fail('原发布未知，只查原编号。');
 const v=readSameOrderOutputPlan(a.production,a.start,a.life,s);
 if(a.type==='READ')return v.status==='ready'?{...s,read:{frame:outputPlanFrame(a.production,a.start,a.life,s),source:clone(v.source)},ack:false,error:''}:fail(v.issues.join(' '));
 if(a.type!=='COMMIT')return s;
 if(!s.canWrite||!fixture.actor.mayPublish)return fail('当前无输出要求发布权限，不由员工生产资格代替。');
 if(s.receipts.length)return fail('本单本工序初版已发布，保留原回执，不重复追加初版。');
 if(v.status!=='ready'||!s.read||!same(s.read.source,v.source)||s.read.frame!==outputPlanFrame(a.production,a.start,a.life,s)||!s.ack)return fail(v.issues.join(' ')||'当前范围、原版本、批准或权限已变化，请重新核完整原件并确认。');
 const key='PLN06-OUTPUT-'+v.op.id+'-INITIAL',id=key+'-REVISION',body={id:key+'-RECEIPT',key,commandCode:'production.publishOutputPlan',actionVariantKey:'AV458-2fb786ea29bf7cce10ab',productionOrderId:v.intake.productionOrderId,business:clone(v.business),sourceBefore:clone(v.source),plan:{id,workOperationId:v.op.id,revisionNo:'1',previousPlanRevisionId:null,algorithmRevisionId:v.source.algorithm.id,policyRevisionId:v.source.policy.id,slots:v.business.payload.slots.map((x,i)=>({...x,id:key+'-LINE-'+(i+1)})),approvedBy:v.source.approval.approvedBy,publishedBy:v.source.actor.id,publishedAt:v.source.capturedAt},result:{planRevisionId:id,workOperationId:v.op.id,revisionNo:'1',slotCount:v.business.payload.slots.length},effects:{physicalOutput:null,inventory:null,consumption:null,completion:null,labor:null,payroll:null,execution:null},outbox:{receiptId:key+'-RECEIPT',resultId:key+'-RESULT'}};body.integrityDigest=digest(body);
 return {...s,receipts:[...s.receipts,body],pending:a.unknown?{key,productionOrderId:v.intake.productionOrderId,receiptId:body.id}:null,read:null,ack:false,error:''};
}
export function confirmedOutputPlan(s){if(!s||!s.canRead||s.pending||s.receipts.length!==1)return null;const r=s.receipts[0],{integrityDigest,...body}=r;return digest(body)===integrityDigest?r:null;}
