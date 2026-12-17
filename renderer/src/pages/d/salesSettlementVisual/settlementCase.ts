// @ts-nocheck — 视觉稿移植（九十三节）
// Finite local synthetic state machine. No database, enterprise collector or approved writer.
import {canonical,decimal,format,digest,prepareSources,available} from './sourcePreparation';
import {sourceEligibility} from './sourceEligibility';
const vault=new Map();
const clone=v=>structuredClone(v);
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const uid=()=>globalThis.crypto.randomUUID();
const version='p1601-source-adjustment-original.3';
function record(s){const v=vault.get(s?.caseId);if(!v||s.modelVersion!==version||v.head!==canonical(s))throw Error('当前状态与私有原件不符；旧头或重载会话只读');return v;}
function store(s,v){const fixed=freeze(clone(s));v.head=canonical(fixed);return fixed;}
function allowed(s){if(!s.allowed)throw Error('无当前读取或办理权限');if(!s.online)throw Error('离线不能核当前原件');}
function ready(s){allowed(s);if(!s.periodOpen)throw Error('结算期间关闭，需期间控制岗');if(s.attempts.some(a=>a.status==='unknown'))throw Error('原确认仍unknown，先沿原键核回执');}
/** 案例只装真源行（F14：本地合成 sourceProfiles 已整块移除，不再有 payable/sales/expense 假案例）。 */
export function createSettlementCase({kind='receipt',sources=[]}={}){const s={caseId:uid(),kind,originalSourceEvidence:(sources||[]).map(r=>clone(r.originEvidence||null)),modelVersion:version,generation:'1',sources:clone(sources||[]),allowed:true,online:true,periodOpen:true,documents:[],attempts:[]};const v={head:'',preparations:new Map(),originals:new Map(),inFlight:false};vault.set(s.caseId,v);return store(s,v);}
export function canReadSettlement(s){try{record(s);allowed(s);return true;}catch{return false;}}
export function currentSources(s){record(s);allowed(s);if(s.attempts.some(a=>a.status==='unknown'))return {kind:'unknown',rows:null};return {kind:'known',generation:s.generation,rows:s.sources.map(r=>{const e=sourceEligibility(r);const uom=r.uomLabel||(r.amountBasis==='gross'?'CNY原含税额':'CNY原净额');
 // 历史未采齐（真库无结算回指表，H8）→ 可结余量不可知：逐行显式标 blocked，不补 0、不拿原源量顶替。
 let remaining=null,block=null;if(e.kind==='eligible'){try{remaining=available(r);}catch(err){block={reason:err.message,code:'historyIncomplete',next:'补结算单↔来源行回指表（H8）后重算'};}}
 return {id:r.id,label:r.label,kind:block?'blocked':e.kind,remaining,uom,...(block||{}),...(e.kind!=='eligible'?{reason:e.reason,code:e.code,next:e.next}:{})};})};}
export function transitionSettlement(s,kind){const v=record(s);if(v.inFlight)throw Error('正在封存，不可改变办理条件');const next=clone(s);if(kind==='revoke')next.allowed=false;else if(kind==='restore')next.allowed=true;else if(kind==='offline')next.online=false;else if(kind==='online')next.online=true;else if(kind==='close_period')next.periodOpen=false;else if(kind==='open_period')next.periodOpen=true;else throw Error('未定义的本地条件变化');next.generation=String(BigInt(next.generation)+1n);v.preparations.clear();return store(next,v);}
export async function prepareSettlement(s,selections){const v=record(s);ready(s);if(v.inFlight)throw Error('正在封存');const head=v.head,frame=clone({s,selections});const p=await prepareSources(frame.selections,{sources:frame.s.sources,allowed:frame.s.allowed,online:frame.s.online,periodOpen:frame.s.periodOpen});if(v.head!==head)throw Error('准备期间当前来源或权限改变，重新准备');const prepared=freeze({...p,caseId:frame.s.caseId,generation:frame.s.generation});v.preparations.set(prepared.requestDigest,canonical(prepared));return prepared;}
function matchingPrepared(s,p,v){if(p.caseId!==s.caseId||p.generation!==s.generation||v.preparations.get(p.requestDigest)!==canonical(p))throw Error('原准备已改变或不属当前头，需重准备');}
export async function executeSettlement(s,prepared,{loseResponse=false,commit=true}={}){
 // F14：真库没有结算确认写入服务（trade_settlement / settlement_allocation 全 0 行，也没有 writer），
 // 这段 makeEffect 以前在内存里伪造成财务单/回执/价税快照。按"无源整块空态"降级：直接阻断，不产出假结果。
 throw Error('现有数据没有结算确认写入服务：新库 trade_settlement 与 settlement_allocation 均 0 行、后端无确认写入端点；本页只做来源核对，不产出债务/贷项/回执');
}
// 以下 __legacyExecuteSettlement / makeEffect 保留为**设计原码**（记录 161 物理行的字段口径），
// 已无调用方、不再执行；真库写入服务落地后按后端契约重写，不从内存投影恢复。
async function __legacyExecuteSettlement(s,prepared,{loseResponse=false,commit=true}={}){
 const v=record(s);ready(s);if(v.inFlight)throw Error('已有同头确认正在封存');matchingPrepared(s,prepared,v);
 const frame=freeze(clone({s,prepared,loseResponse,commit}));v.inFlight=true;
 try{
  const p=frame.prepared;if(decimal(p.preview.totalAmount,4)<=0n)throw Error('零总额原估值分支尚待核，不伪造正估值');
  const key=uid().replaceAll('-',''),receiptId=uid(),documentId=uid(),response=frame.commit?await makeEffect(frame.s,p,documentId,receiptId):null;
  const original=freeze({key,business:p.business,requestDigest:await digest(p.business),result:response?.result||null,resultDigest:response?await digest(response.result):null,effect:response});
  v.originals.set(key,original);v.preparations.clear();
  const attempt={key,commandCode:p.business.commandCode,actionVariantKey:p.business.actionVariantKey,unitKey:p.business.unitKey,business:clone(p.business),requestDigest:original.requestDigest,status:frame.loseResponse?'unknown':frame.commit?'recorded':'unknown',receiptId:frame.loseResponse?null:frame.commit?receiptId:null,result:frame.loseResponse?null:response?.result||null,resultDigest:frame.loseResponse?null:original.resultDigest};
  const next=clone(frame.s);next.attempts.push(attempt);
  if(!frame.loseResponse&&response)applyEffect(next,response);
  return store(next,v);
 }finally{v.inFlight=false;}
}
function applyEffect(next,effect){next.sources=clone(effect.sources);next.documents.push(clone(effect.document));next.generation=String(BigInt(next.generation)+1n);}
async function makeEffect(s,p,documentId,receiptId){
 const sources=clone(s.sources),billingSources=[],financialLines=[],priceSnapshots=[];
 for(let i=0;i<p.business.payload.sources.length;i++){
  const input=p.business.payload.sources[i],line=p.preview.lines[i],source=sources.find(r=>r.id===input.sourceLine.id),quantity=input.sourceMeasureKind==='quantity';
  const billingId=uid(),lineId=uid(),priceId=uid();
  // Only the selected typed source FK is populated. No fake generic source parent.
  const typed={delivery_line_id:null,receipt_line_id:null,subcontract_receipt_id:null,source_financial_line_id:null,expense_document_id:null,transport_trip_id:null,sales_return_line_id:null,purchase_return_line_id:null,allowance_id:null};
  const fk={receipt:'receipt_line_id',subcontract:'subcontract_receipt_id',transport:'transport_trip_id',delivery:'delivery_line_id',sales_return:'sales_return_line_id',purchase_return:'purchase_return_line_id',allowance:'allowance_id',financial_adjustment:'source_financial_line_id'}[input.sourceKind];if(!fk)throw Error('本效力分支未覆盖该来源');typed[fk]=source.id;
  billingSources.push({id:billingId,financial_line_id:lineId,...typed,source_kind:input.sourceKind,source_measure_kind:input.sourceMeasureKind,allocated_qty:quantity?line.measure:null,quantity_uom_id:quantity?source.uomId:null,allocated_amount:line.totalAmount,currency_code:line.currencyCode,billing_mode:input.billingMode,source_version_kind:source.kind==='allowance'?'immutable_receipt':'mutable_row_version',source_version:source.kind==='allowance'?null:input.sourceLine.expectedVersion,immutable_source_receipt_id:source.kind==='allowance'?input.sourceLine.sourceReceiptId:null,source_measure_proof_receipt_id:null,receipt_id:receiptId});
  financialLines.push({id:lineId,document_id:documentId,line_no:i+1,description:source.label,billing_mode:input.billingMode,quantity:quantity?line.measure:null,uom_id:quantity?source.uomId:null,unit_price:quantity?source.price.unitPrice:null,net_amount:line.netAmount,tax_amount:line.taxAmount,tax_rate:source.price.taxRate});
  priceSnapshots.push({id:priceId,billing_source_id:billingId,financial_line_id:lineId,billing_mode:input.billingMode,quantity:quantity?line.measure:null,uom_id:quantity?source.uomId:null,unit_price:quantity?source.price.unitPrice:null,price_basis:quantity?'per_uom':'fixed_amount',price_policy_revision_id:quantity?source.price.revisionId:null,pricing_origin:'source_policy',order_line_id:null,order_terms_revision_id:null,tax_basis:source.price.basis==='gross'?'inclusive':'exclusive',tax_rate:source.price.taxRate,currency_code:source.currencyCode,net_amount:line.netAmount,tax_amount:line.taxAmount,gross_amount:line.totalAmount,source_digest:await digest({input,source:source.price}),receipt_id:receiptId});
  source.history.push({id:billingId,amount:line.measure,measureKind:source.sourceMeasureKind,amountBasis:source.amountBasis,netAmount:line.netAmount,taxAmount:line.taxAmount,grossAmount:line.totalAmount,financialLineId:lineId,financialDocumentId:documentId,priceSnapshotId:priceId,effect:'committed_'+(source.documentKind||'settlement')});
 }
 const b=p.business.payload;
 const principal=b.direction==='receivable'?{id:uid(),source_kind:'document',document_id:documentId,document_direction:'receivable',legal_entity_id:b.legalEntityId,partner_id:b.partnerId,currency_code:b.currencyCode,counterparty_kind:'business_partner',principal_delta:(b.documentKind==='credit_note'?'-':'')+p.preview.totalAmount,source_receipt_id:receiptId,payment_id:null,allocation_id:null,reversal_id:null,original_balance_event_id:null,balance_effective_on:'2026-10-27',effective_date_basis:'source_value_date',date_basis_document_revision_id:b.balanceDateIntent.dateBasisEvidence.id,date_basis_schema_revision_id:b.balanceDateIntent.dateBasisEvidence.contentSchemaRevisionId,date_basis_digest:b.balanceDateIntent.dateBasisEvidence.contentDigest,source_digest:await digest({documentId,receiptId,business:p.business})}:null;
 const result={financialDocumentId:documentId,sourceAllocationIds:billingSources.map(r=>r.id),netAmount:p.preview.netAmount,taxAmount:p.preview.taxAmount,totalAmount:p.preview.totalAmount,currencyCode:b.currencyCode,priceSourceMappings:b.sources.map((r,i)=>({sourceRowKey:r.sourceRowKey,billingSourceId:billingSources[i].id,billPriceSnapshotId:priceSnapshots[i].id,financialLineId:financialLines[i].id,acceptanceAllocationIds:[]})),effectiveDateUsed:{balanceEffectiveOn:'2026-10-27',effectiveDateBasis:'source_value_date',dateBasis:clone(b.balanceDateIntent.dateBasisEvidence),effectiveDateApprovalBindingId:null},interestProjection:principal?{kind:'recorded',balanceEventId:principal.id,principalDelta:principal.principal_delta}:{kind:'not_applicable',reason:'payable_document'}};
 const document={id:documentId,row_version:'1',counterparty_kind:'business_partner',partner_id:b.partnerId,employee_id:null,legal_entity_id:b.legalEntityId,direction:b.direction,document_kind:b.documentKind,currency_code:b.currencyCode,net_amount:result.netAmount,tax_amount:result.taxAmount,total_amount:result.totalAmount,status:'posted',issued_on:b.issuedOn,due_on:b.dueOn,lines:financialLines,billingSources,priceSnapshots,principalEvent:principal,valuation:{id:uid(),document_id:documentId,revision_no:1,original_currency_code:'CNY',functional_currency_code:'CNY',original_amount:result.totalAmount,base_amount:result.totalAmount,valuation_mode:'identity',rate:'1.000000',rate_revision_id:null,receipt_id:receiptId},evidence:{priceSnapshot:clone(p.priceSnapshot),dateEvidence:clone(p.dateEvidence)},scope:'synthetic_fact_projection_not_full_161_physical_row'};
 return freeze({sources,document,result,receiptId});
}
export function lookupSettlement(s,key){
 const v=record(s);allowed(s);if(v.inFlight)throw Error('正在封存');const a=s.attempts.find(a=>a.key===key),o=v.originals.get(key);
 if(!a||!o||a.requestDigest!==o.requestDigest||canonical(a.business)!==canonical(o.business))throw Error('原键或原B封存不符');
 if(a.status==='recorded'){if(canonical(a.result)!==canonical(o.result)||a.resultDigest!==o.resultDigest)throw Error('原R封存不符');return s;}
 if(!o.effect)return s; // not_found is not a failed receipt and never authorizes a new key.
 const next=clone(s),target=next.attempts.find(a=>a.key===key);target.status='recorded';target.result=clone(o.result);target.resultDigest=o.resultDigest;target.receiptId=o.effect.receiptId;applyEffect(next,o.effect);return store(next,v);
}
