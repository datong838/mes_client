// @ts-nocheck — 视觉稿移植（八十八节）
import {validateReworkReleaseCapture,reworkDemandAt,appendReworkScheduleRelease} from './reworkReleaseCapture';
import {digest,instant} from '../inspectionStandards/planCodec';
import {preparationBinding} from './reworkPreparationModel';
const clone=x=>structuredClone(x),need=(x,m)=>{if(!x)throw Error(m);};
const text=(x,n)=>need(typeof x==='string'&&x.trim(),`补齐${n}`);
const decimal=x=>{need(typeof x==='string'&&/^(0|[1-9]\d{0,13})(\.\d{1,6})?$/.test(x),'数量须保原单位与最多六位小数');return BigInt(x.split('.')[0])*1000000n+BigInt((x.split('.')[1]||'').padEnd(6,'0'));};
const at=x=>{const n=instant(x+'+08:00');return n===null?null:Number(n/1000000n);};
const person=x=>String(x||'').trim().toUpperCase();
export function approvedReworkScheduleSource(preparation,current,receipt){
 need(preparation.stage==='approved'&&!preparation.pending&&preparation.approval?.state==='approved','先取得本批已准准备的确定原结果');
 need(preparation.body.binding===preparationBinding(current,receipt),'准备来源已变，先补正或另开修订');
 const approved=preparation.approvedRevisions.find(x=>x.approval.id===preparation.approval.id);need(approved&&digest(approved.body)===digest(preparation.body),'本版批准与完整准备正文不对应');
 return {binding:digest({preparation:preparation.body,approval:preparation.approval}),body:clone(preparation.body),approval:clone(preparation.approval),qualityDecisionId:current.decision.id,qualityDecisionQuantity:current.decision.quantity,qualityCaseId:current.qualityCaseId,receiptId:receipt.id};
}
export function emptyReworkScheduleFacts(source){return {policyRevision:'',algorithmRevision:'',ratePerHour:'',setupMinutes:'',dueAt:'',observedAt:'',validUntil:'',energyWeight:'',noEnergyPolicy:'',resources:source.body.fields.resources.map(x=>({id:x.id,code:x.code,version:'',capacity:'',capacityUnit:'',calendarStart:'',calendarEnd:'',qualificationStart:'',qualificationEnd:'',bookings:[],holds:[],complete:false})),materials:source.body.fields.materials.map(x=>({id:x.id,balanceCode:x.balanceCode,version:'',quantity:'',unit:x.unit,eligible:false,reservations:[],complete:false})),confirmed:false};}
export function emptyReworkSchedule(){return {version:'0',snapshots:[],simulations:[],approvals:[],releases:[],records:[],pending:null,simulation:true,runtimeRegistered:false};}
function checkInterval(a,b,label){const start=at(a),end=at(b);need(start!==null&&end!==null&&start<end,`${label}起止时刻无效`);return [start,end];}
function validateFacts(source,f,now){
 const b=source.body.fields;for(const [k,n]of [['policyRevision','排程政策修订'],['algorithmRevision','本地有限排程算法修订'],['noEnergyPolicy','能耗模型未提供时的准用政策']])text(f[k],n);
 need(f.algorithmRevision==='local_rework_joint_window_v1','所选算法尚无本地可执行实现，不凭修订名称执行');
 const observed=at(f.observedAt),expires=at(f.validUntil);need(observed!==null&&expires!==null&&observed<=now&&expires>now&&expires>observed,'来源观察须已发生且当前仍在明确有效期内');
 need(f.energyWeight==='0','本演练未取得能耗模型，能耗权重须明确为0并有准用政策，不把缺能耗记为0能耗');
 const rate=decimal(f.ratePerHour);need(rate>0n,'工艺原速率须为正支/小时');need(/^(0|[1-9]\d{0,4})$/.test(f.setupMinutes),'明确换型准备分钟，零也须明示');need(at(f.dueAt)!==null,'补齐本次原交期');
 const [start,end]=checkInterval(b.startsAt,b.endsAt,'本批准备计划');
 need(Array.isArray(f.resources)&&f.resources.length===b.resources.length&&Array.isArray(f.materials)&&f.materials.length===b.materials.length,'完整资源及材料范围不得省略、追加外批或截断');
 const resourceIds=new Set();for(const r of f.resources){const original=b.resources.find(x=>x.id===r.id);need(original&&original.code===r.code&&!resourceIds.has(r.id),'资源原身份不符或重复');resourceIds.add(r.id);text(r.version,`${r.code}来源版本`);need(r.complete===true&&Array.isArray(r.bookings)&&Array.isArray(r.holds),`${r.code}完整预约及实际占用集合未确认，空白不等零`);const [a,z]=checkInterval(r.calendarStart,r.calendarEnd,`${r.code}日历`);need(a<=start&&z>=end,`${r.code}日历未覆盖准备区间`);
  if(original.kind==='person'){const [q,t]=checkInterval(r.qualificationStart,r.qualificationEnd,`${r.code}任职资格完整有效段`);need(q<=start&&t>=end,`${r.code}任职资格未覆盖完整区间`);}
  if(original.mode==='shared'){need(decimal(r.capacity)>0n&&r.capacityUnit===original.unit,`${r.code}共享容量与原需求量纲不符`);need(decimal(original.quantity)<=decimal(r.capacity),`${r.code}原需求超过容量`);}
  need(f.captureRelease===true||!(r.bookings.length&&r.holds.length),`${r.code}同时有预约及实际占用，本例尚缺同任务去重映射，不可重复计量后冒可用`);
  const ids=new Set();for(const row of [...r.bookings,...r.holds]){text(row.id,`${r.code}预约/占用原编号`);need(!ids.has(row.id),`${r.code}预约占用原编号重复`);ids.add(row.id);checkInterval(row.start,row.end,`${r.code}预约/占用`);if(original.mode==='shared')need(decimal(row.quantity)>0n,`${r.code}完整共享需求不能为未知或零`);else need(row.quantity==='',`${r.code}独占预约不夹带参考共享量`);}
 }
 const balances=new Set();for(const m of f.materials){const original=b.materials.find(x=>x.id===m.id);need(original&&original.balanceCode===m.balanceCode&&!balances.has(m.balanceCode.trim()),'材料来源余额不符或重复');balances.add(m.balanceCode.trim());text(m.version,`${m.balanceCode}来源版本`);need(m.unit===original.unit&&m.eligible===true&&m.complete===true&&Array.isArray(m.reservations),'材料原单位、货权用途资格或完整预留未确认');let reserved=0n;const ids=new Set();for(const row of m.reservations){text(row.id,'材料预留原编号');need(!ids.has(row.id),'材料预留原编号重复');ids.add(row.id);reserved+=decimal(row.quantity);}need(decimal(m.quantity)-reserved>=decimal(original.quantity),`${m.balanceCode}当前未预留可用量不足`);}
 if(f.captureRelease===true)validateReworkReleaseCapture(source,f,now);
 need(f.confirmed===true,'明确核本轮全部业务来源；该确认不代企业来源或独立批准');
 return {start,end,rate};
}
// One explicitly selected operation; all its resources and materials remain in the candidate.
// No enterprise collector, solver authority, machine commands or real business writes.
export function simulateReworkSchedule(snapshot){
 const b=snapshot.source.body.fields,f=snapshot.facts;let input;try{input=validateFacts(snapshot.source,f,snapshot.capturedAt);need(snapshot.digest===digest({source:snapshot.source,facts:f}),'原固定输入摘要不符');}catch(e){return {state:'incomplete',blockers:[e.message],candidate:null,energyKwh:null};}
 const durationBig=(BigInt(b.quantity)*1000000n*3600000n+input.rate-1n)/input.rate+BigInt(f.setupMinutes)*60000n;need(durationBig>0n&&durationBig<=BigInt(Number.MAX_SAFE_INTEGER),'预测时长超出演练范围');const duration=Number(durationBig);
 const earliest=Math.max(input.start,snapshot.capturedAt),edges=new Set([earliest]);for(const r of f.resources)for(const w of [...r.bookings,...r.holds])edges.add(at(w.end));
 for(const start of [...edges].filter(x=>x>=earliest).sort((a,z)=>a-z)){const end=start+duration;if(end>input.end)continue;let feasible=true;
  for(const r of f.resources){const original=b.resources.find(x=>x.id===r.id),windows=[...r.bookings,...r.holds];if(original.mode==='exclusive'){if(windows.some(w=>start<at(w.end)&&end>at(w.start)))feasible=false;}
   else{const points=[start,...windows.flatMap(w=>[at(w.start),at(w.end)]).filter(x=>x>start&&x<end)];for(const p of points){const used=f.captureRelease===true?reworkDemandAt(r,p):windows.filter(w=>at(w.start)<=p&&at(w.end)>p).reduce((n,w)=>n+decimal(w.quantity),0n);if(used+decimal(original.quantity)>decimal(r.capacity))feasible=false;}}
  }
  if(feasible)return {state:'feasible',blockers:[],candidate:{id:crypto.randomUUID(),snapshotId:snapshot.id,preparationApprovalId:snapshot.source.approval.id,qualityDecisionId:snapshot.source.qualityDecisionId,taskId:snapshot.source.body.taskId,quantity:b.quantity,unit:'支',start:new Date(start).toISOString(),end:new Date(end).toISOString(),resources:clone(b.resources),materials:clone(b.materials)},lateMinutes:Math.max(0,Math.ceil((end-at(f.dueAt))/60000)),energyKwh:null,optimality:'not_proven'};
 }
 return {state:'blocked',blockers:['原准备区间内没有同时满足全部资源、容量及日历的完整空档。'],candidate:null,energyKwh:null};
}
export function stepReworkSchedule(state,action,{source,facts,actor,role='planner',note='',expectedVersion,key,unknown=false,canWrite=true}={},now=Date.now()){
 try{const s=clone(state);if(action==='recover'){need(s.pending,'没有本次待核排程原结果');s.pending=null;return {ok:true,state:s};}need(!s.pending,'本次排程结果待核，只查原次');need(canWrite,'当前无排程写入权限');need(expectedVersion===s.version&&key&&!s.records.some(x=>x.key===key),'本次版本或原办理编号已变化');text(actor,'本次实际员工编号');const by=person(actor);
  if(action==='freeze'){need(role==='planner','由排程编制岗固定本次输入');validateFacts(source,facts,now);const content={source:clone(source),facts:clone(facts)};const hash=digest(content);need(!s.snapshots.some(x=>x.digest===hash),'本份完整输入已有原固定记录');s.snapshots.push({id:crypto.randomUUID(),...content,digest:hash,capturedAt:now,createdBy:by,simulation:true,nativeSourcesVerified:false});}
  else{const snapshot=s.snapshots.at(-1);need(snapshot&&snapshot.source.binding===source.binding,'已准准备已变化，须固定新输入');need(at(snapshot.facts.validUntil)>now,'当前来源已过明确有效期限，重新核本次完整来源');
   if(action==='simulate'){need(role==='planner'&&!s.simulations.some(x=>x.snapshotId===snapshot.id),'本份输入只能演练求解一次，核原仿真');const result={id:crypto.randomUUID(),snapshotId:snapshot.id,inputDigest:snapshot.digest,...simulateReworkSchedule(snapshot),createdBy:by};s.simulations.push({...result,resultDigest:digest(result)});}
   else{const result=s.simulations.find(x=>x.snapshotId===snapshot.id);need(result?.state==='feasible'&&result.candidate,'无可供批准的可行候选');
    if(action==='approve'){need(digest(facts)===digest(snapshot.facts),'当前来源已编辑，先核新输入，旧候选仅保历史');need(role==='reviewer'&&by!==result.createdBy,'排程候选须由不同员工独立批准');text(note,'独立排程复核意见');need(!s.approvals.some(x=>x.simulationId===result.id),'本候选已批准，不能重签');s.approvals.push({id:crypto.randomUUID(),simulationId:result.id,candidateId:result.candidate.id,candidateDigest:digest(result.candidate),inputDigest:snapshot.digest,approvedBy:by,note,at:new Date(now).toISOString()});}
    else if(action==='release'){need(role==='release','由获权安排登记岗办理本次采纳');validateFacts(source,facts,now);const approval=s.approvals.find(x=>x.simulationId===result.id);need(approval,'本候选尚无独立批准');const next=appendReworkScheduleRelease(s,{source,facts,result,approval,actor:by,note},now);s.releases=next.releases;}else need(false,'未知排程动作');
   }
  }
  s.version=String(BigInt(s.version)+1n);s.records.push({id:crypto.randomUUID(),key,action,actor:by,version:s.version,at:new Date(now).toISOString()});if(unknown)s.pending={key,action};return {ok:true,state:s};
 }catch(e){return {ok:false,state:clone(state),message:e.message};}
}
