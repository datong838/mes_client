// @ts-nocheck — 视觉稿移植（八十五节）
import {projectExecutionLifecycle} from './executionLifecycleState';
import {sha256} from '../../../components/visualShared/localDigest';
import {applyStagedIssueFacts} from './stagedIssueFacts';
import {planningPhysicalFixture,readPlanningPhysicalSource} from './planningPhysicalSource';
import {applyProductionReleaseFacts} from './productionReleaseFacts';
// 2026-12-11 Q78：本单原件的合成 fixture（planningInputReadFixture.json）已下线 —— 真库对应表 0 行，没有真原件可套。
// 读取入口在缺少本批会话原件时即返回「未承接/受限」，不会读到这里；只留最小空壳防误用。
const fixture: any = { actor: {}, employee: {}, events: [], occurredAt: "", productionOrderId: "",
  businessDate: "", workOperationId: "", outputItemPolicy: {}, scheduledAt: "", capturedAt: "",
  measurement: {}, policy: {} };
export const sameOrderFixtureUnavailable = "现有数据没有本单原件（对应表 0 行）；本页不套合成案例。";
const clone=x=>JSON.parse(JSON.stringify(x));
export const canonicalInput=x=>Array.isArray(x)?'['+x.map(canonicalInput).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonicalInput(x[k])).join(',')+'}':JSON.stringify(x);
export async function inputDigest(x){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonicalInput(x))))].map(x=>x.toString(16).padStart(2,'0')).join('');}
const q=x=>typeof x==='string'&&/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(x)?BigInt(x.split('.')[0])*1000000n+BigInt((x.split('.')[1]||'').padEnd(6,'0')):null;
const decimal=x=>{const sign=x<0n?'-':'';if(x<0n)x=-x;const n=x/1000000n,f=(x%1000000n).toString().padStart(6,'0').replace(/0+$/,'');return sign+n.toString()+(f?'.'+f:'');};
export function initialProductionInputs(){return {scenario:'normal',clock:'2026-10-26T10:15:00+08:00',epoch:'1',canRead:true,canFreeze:true,read:null,ack:false,snapshots:[],pending:null,error:''};}
export function collectProductionInputs(intake,s,ledger,issueLedger,executionLedger,lifecycleLedger){
 if(ledger?.pending)return {complete:false,issues:['原排程释放结果未知，请先按原编号查询；当前预约和材料余额不作为确定结果展示。']};
 const f=clone(fixture),issues=[];
 if(!s.canRead)return {complete:false,issues:['当前无权读取本单排程依据，请联系权限责任岗。']};
 if(intake.status!=='confirmed'||!intake.production?.complete)return {complete:false,issues:['本单已发布来源及完整工序尚未核齐。']};
 if(!f.productionOrderId)return {complete:false,issues:['本单排程输入原件未承接：服务端尚未提供本单设备、人手、材料与预留明细的读端点（对应表 0 行），本页不套用其他工单依据来冻结或仿真；本单工序与来源行仍按原发布回执只读核对。']};
 if(f.productionOrderId!==intake.productionOrderId||f.siteId!==intake.engineering.site?.id||f.siteVersion!==intake.engineering.site?.expectedVersion||f.itemId!==intake.engineering.item?.id||f.itemVersion!==intake.engineering.item?.expectedVersion)return {complete:false,issues:['当前依据与本生产单或工厂不一致。']};
 if(s.scenario==='missing')f.capture.complete=false;
 if(s.scenario==='changed')f.engineering.spec='OTHER-SPEC';
 if(s.scenario==='qualification')f.resources.find(x=>x.kind==='employee').qualification.state='expired';
 if(s.scenario==='unknown')f.material.quantity=null;
 if(s.scenario==='short'){f.material.otherReserved='200';f.material.reservationPredicate.rows[0].quantity='200';}
 if(s.scenario==='quality')f.material.quality.state='held';
 if(s.scenario==='newBooking'){f.resources[0].bookings=[{id:'PLN01-NEW-BOOKING',start:f.horizon.start,end:f.horizon.end}];f.resources[0].constraintsEpoch='5';}
 if(!f.capture.complete)issues.push('当前来源集合未完整返回，请交计划责任岗补齐，不能按可见首屏冻结。');
 if(!Number.isFinite(Date.parse(s.clock))||Date.parse(s.clock)<Date.parse(f.capture.observedAt)||Date.parse(s.clock)>Date.parse(f.capture.expiresAt))issues.push('当前来源读取已失效或办理时点无效，请重新取得有效来源。');
 if(f.engineering.state!=='effective'||f.engineering.spec!==intake.engineering.spec?.id||f.engineering.route!==intake.engineering.route?.id||f.engineering.bom!==intake.engineering.bom?.id||f.engineering.specVersion!==intake.engineering.spec?.expectedVersion||f.engineering.routeVersion!==intake.engineering.route?.expectedVersion||f.engineering.bomVersion!==intake.engineering.bom?.expectedVersion)issues.push('当前有效工程与本单原引用不一致，请交工程责任岗核清。');
 for(const r of f.resources){
  if(!r.predicatesComplete||!Array.isArray(r.bookings)||!Array.isArray(r.holds))issues.push(`${r.name}的预约、实际占用集合未完整取得。`);
  if(Date.parse(r.calendarStart)>Date.parse(f.horizon.start)||Date.parse(r.calendarEnd)<Date.parse(f.horizon.end))issues.push(`${r.name}日历未覆盖本次排程时段。`);
  if(r.kind==='employee'&&(r.qualification.state!=='qualified'||!Array.isArray(r.qualification.nodes)||r.nodes.some(n=>!r.qualification.nodes.includes(n))||Date.parse(r.qualification.validUntil)<Date.parse(f.horizon.end)||r.employment.state!=='eligible'||r.employment.purpose!=='production'||Date.parse(r.employment.validFrom)>Date.parse(f.horizon.start)||Date.parse(r.employment.validUntil)<Date.parse(f.horizon.end)))issues.push('实际作业员工的当前任职或工序资格无效，请交班组与资格责任岗处理。');
 }
 const m=f.material,stock=q(m.quantity),reserved=q(m.otherReserved),need=q(m.recipe.requiredQuantity),rows=m.reservationPredicate.rows;let available=null;
 if(stock===null||reserved===null||!m.reservationPredicate.complete||!Array.isArray(rows)||rows.some(x=>q(x.quantity)===null)||rows.reduce((n,x)=>n+q(x.quantity),0n)!==reserved)issues.push('材料库存或完整有效预留量尚未核齐，不能把未知按零计算。');
 else {available=stock-reserved;if(available<0n||need===null||available<need)issues.push('本单材料预算不足，请交物料责任岗补齐；冻结不产生预留或领料。');}
 if(m.quality.state!=='eligible'||m.quality.purpose!=='production')issues.push('本单材料的生产用途受限，请交质量责任岗处理。');
 if(m.recipe.id!==intake.engineering.bom?.id||m.recipe.forUom!=='PLN01-UOM-PIECE'||m.recipe.requiredUom!==m.uom||!intake.production.operations.some(x=>x.nodeKey===m.recipe.forNode&&x.plannedQuantity.value===m.recipe.forQuantity&&x.plannedQuantity.uomId===m.recipe.forUom))issues.push('材料预算与本单工序、数量单位或物料清单未准确对应。');
 const physicalRead=readPlanningPhysicalSource(m,intake.productionOrderId,{missing:s.scenario==='physicalMissing',clock:s.clock});issues.push(...physicalRead.issues);
 const body=applyStagedIssueFacts(applyProductionReleaseFacts({complete:issues.length===0,issues:[...new Set(issues)],productionOrderId:intake.productionOrderId,sourceReceiptId:intake.receiptId,sourceReleaseKey:intake.releaseKey,operations:clone(intake.production.operations),engineering:f.engineering,resources:f.resources,material:{...m,physical:physicalRead.physical,available:available===null?null:decimal(available)},horizon:f.horizon,policies:f.policies,simulationRules:f.simulationRules,capture:{...f.capture,currentEpoch:s.epoch,readClock:s.clock},localOnly:true},ledger),issueLedger,ledger);
 if(lifecycleLedger?.pending||lifecycleLedger?.canRead===false)return {complete:false,issues:['本段后续阶段、结束或清空原结果与读取权限待核，请到现场按原编号核对。']};
 if(executionLedger?.pending||executionLedger?.canRead===false)return {complete:false,issues:['本单原开工结果或读取权限待核，请到本单现场查原编号；不提前展示确定占用。']};
 if(executionLedger?.receipts?.length&&body.resources){
  for(const r of executionLedger.receipts){const {integrityDigest,...receiptBody}=r;if(integrityDigest!==sha256(canonicalInput(receiptBody)))return {complete:false,issues:['本单原开工回执内容校验不符，先核原件，不展示变造占用。']};if(r.productionOrderId!==body.productionOrderId||!ledger?.releases.some(v=>v.id===r.releaseId&&v.assignments.some(a=>a.id===r.assignmentId)))return {complete:false,issues:['本单原开工与排程安排不对应，先核原件。']};let holds=r.holds;if(lifecycleLedger){const projected=projectExecutionLifecycle(r,lifecycleLedger);if(projected.status!=='ready')return {complete:false,issues:projected.issues};holds=projected.current.holds.filter(h=>h.active);body.actualLifecycleResourceStates=projected.current.resourceStates;body.actualExecutionEndedAt=projected.current.execution.endedAt;body.localLifecycleReceiptIds=lifecycleLedger.operations.map(v=>v.id);}for(const h of holds){const resource=body.resources.find(v=>v.id===h.resourceId);if(!resource)return {complete:false,issues:['本单实际占用的资源不在原完整范围，先核原件。']};if(!resource.holds.some(v=>v.id===h.id))resource.holds.push(clone(h));}}
  body.localExecutionReceiptIds=executionLedger.receipts.map(r=>r.id);body.actualExecutionAt=executionLedger.receipts.at(-1).execution.startedAt;body.complete=false;body.issues=[...body.issues,'本单已登记实际开工；此处保原排程依据与本单实际占用，不作为新一轮完整现场准入。'];
 }
 return body;
}
export function productionInputFrame(intake,s,ledger,issueLedger,executionLedger,lifecycleLedger){return canonicalInput({lifecycleState:lifecycleLedger?{pending:lifecycleLedger.pending,canRead:lifecycleLedger.canRead,receiptIds:lifecycleLedger.operations.map(r=>r.id)}:null,executionState:executionLedger?{pending:executionLedger.pending,canRead:executionLedger.canRead,receiptIds:executionLedger.receipts.map(r=>r.id)}:null,issueState:issueLedger?{pending:issueLedger.pending,canRead:issueLedger.canRead,receiptIds:issueLedger.receipts.map(r=>r.id)}:null,physicalReadSource:planningPhysicalFixture,releaseLedger:ledger?{version:ledger.version,pending:ledger.pending}:null,source:intake,readSource:fixture,scenario:s.scenario,clock:s.clock,epoch:s.epoch,canRead:s.canRead,canFreeze:s.canFreeze});}
export function productionInputReducer(s,a){
 if(a.type==='ACK')return {...s,ack:a.value};
 if(a.type==='ERROR')return {...s,error:a.value};
 if(a.type==='CURRENT'){if(s.pending&&Object.keys(a.value).some(k=>!['canRead','canFreeze'].includes(k)))return {...s,error:'原冻结结果未知，只能核对原回执，不能换条件另做。'};return {...s,...a.value,epoch:(BigInt(s.epoch)+1n).toString(),ack:false,error:''};}
 if(a.type==='READ'){if(s.pending)return {...s,error:'请先核清原冻结结果。'};return {...s,read:{frame:productionInputFrame(a.intake,s,a.ledger,a.issueLedger,a.executionLedger,a.lifecycleLedger),body:collectProductionInputs(a.intake,s,a.ledger,a.issueLedger,a.executionLedger,a.lifecycleLedger)},ack:false,error:''};}
 if(a.type==='FREEZE'){
  if(s.pending)return {...s,error:'原冻结结果未知，请按原请求号查询。'};
  if(!s.canRead||!s.canFreeze)return {...s,error:'当前无权冻结本单排程输入。'};
  if(!s.ack)return {...s,error:'请确认本次仅冻结输入，不生成排程安排或资源材料承诺。'};
  const frame=productionInputFrame(a.intake,s,a.ledger,a.issueLedger,a.executionLedger,a.lifecycleLedger),now=collectProductionInputs(a.intake,s,a.ledger,a.issueLedger,a.executionLedger,a.lifecycleLedger);
  if(!s.read?.body.complete||!now.complete||s.read.frame!==frame||a.frame!==frame||canonicalInput(now)!==canonicalInput(s.read.body))return {...s,ack:false,error:'当前依据不完整或读取后已变化，请重新读取核对后再冻结。'};
  if(!/^[a-f0-9]{64}$/.test(a.digest||''))return {...s,error:'原输入摘要尚未生成，未创建快照。'};
  const previous=s.snapshots.find(x=>x.frame===frame);if(previous)return {...s,ack:false,error:'这份完整输入已经冻结，请查看原快照，不重复生成。'};
  const seq=s.snapshots.length+1,key=`${a.intake.productionOrderId}-FREEZE-${seq}`,snapshot={id:`${a.intake.productionOrderId}-INPUT-${seq}`,receiptId:`${key}-RECEIPT`,key,frame,inputDigest:a.digest,sources:clone(now),createdAt:s.clock,state:'ready',localOnly:true};
  return {...s,ack:false,error:'',snapshots:[...s.snapshots,snapshot],pending:a.unknown?{key,snapshotId:snapshot.id}:null};
 }
 if(a.type==='QUERY'){if(!s.canRead)return {...s,error:'当前无权读取原冻结回执。'};if(!s.pending)return s;return a.completed?{...s,pending:null,error:''}:{...s,error:'原冻结仍未取得确定回执，保留原请求号查询，不重新冻结。'};}
 return s;
}
