// @ts-nocheck — 视觉稿移植（九十三节）
// P17.04 local design case. No transport, approval, bank, or production writer.
export const identities = deepFreeze({
  allocate: {commandCode:'payment.allocate', actionVariantKey:'AV458-63433c9e155a12dc1973', unitKey:'UNIT515-69875a39763caee5d22d321d'},
  reverse: {commandCode:'payment.cancelAllocation', actionVariantKey:'AV458-428b6b1170d98dba2de6', unitKey:'UNIT515-97009ccf6a8259365dfe1d99'},
});
export const uid = () => crypto.randomUUID();
export const modelVersion = 'p1704-purpose-evidence-frame.3';
export const clone = value => structuredClone(value);
function deepFreeze(value) {if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.values(value).forEach(deepFreeze);Object.freeze(value);}return value;}
// App-lifetime private originals. Public/serialized states never bootstrap this vault.
// These local capsules are not MES receipts, signatures, approval, or server authority.
const cases = new Map();
export const canonical = value => value === null || typeof value !== 'object' ? JSON.stringify(value) : Array.isArray(value) ? `[${value.map(canonical).join(',')}]` : `{${Object.keys(value).sort().map(k=>`${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
export async function digest(value) {return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(value))))].map(v=>v.toString(16).padStart(2,'0')).join('');}
export function units(value) {
  if(typeof value!=='string'||!/^(?:0|[1-9][0-9]{0,15})(?:\.[0-9]{1,4})?$/.test(value)) throw Error('金额须为最多16位整数、4位小数的非负十进制字符串');
  const [whole,fraction='']=value.split('.');return BigInt(whole)*10000n+BigInt(fraction.padEnd(4,'0'));
}
export function decimal(value) {const sign=value<0n?'-':'';const n=value<0n?-value:value;return `${sign}${n/10000n}.${String(n%10000n).padStart(4,'0')}`;}
export function signedUnits(value) {if(typeof value!=='string')throw Error('signed金额须为十进制字符串');return value.startsWith('-')?-units(value.slice(1)):units(value);}
export function assertFive(recovery) {
  for(const field of ['documentAmount','paymentAmount','paymentCarryingBase','debtCarryingBase'])units(recovery[field]);
  if(units(recovery.paymentCarryingBase)-units(recovery.debtCarryingBase)!==signedUnits(recovery.fxDifferenceBase))throw Error('原五维不守恒：付款账面－债务账面必须等于原符号汇差；保原件待复核');
}
const next = version => String(BigInt(version)+1n);
const dateValid = value => /^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
// Local content shapes are backed by actual schema bytes, never a production revision.
function localShape(value) {
  if(value===null)return {type:'null'};
  if(Array.isArray(value))return {type:'array',items:value.length?localShape(value[0]):{}};
  if(typeof value==='object')return {type:'object',additionalProperties:false,required:Object.keys(value),properties:Object.fromEntries(Object.entries(value).map(([k,v])=>[k,localShape(v)]))};
  return {type:typeof value};
}
async function putDocument(s,kind,content) {
  let schema=s.schemaCatalog.find(row=>row.kind===kind);
  if(!schema){const shape=localShape(content);schema={id:uid(),kind,scope:'local-content-shape-only-not-161-schema',schema:shape,digest:await digest(shape)};s.schemaCatalog.push(schema);}
  const row={id:uid(),contentSchemaRevisionId:schema.id,contentDigest:await digest(content),kind,content:clone(content),origin:'Q5-P17.04-local-synthetic'};
  s.documents.push(row);return {id:row.id,contentSchemaRevisionId:row.contentSchemaRevisionId,contentDigest:row.contentDigest};
}
const budgetRef = ref => ({documentRevisionId:ref.id,schemaRevisionId:ref.contentSchemaRevisionId,digest:ref.contentDigest});
function ownerOf(s) {const owner=cases.get(s.caseId);if(!owner||s.modelVersion!==modelVersion||owner.origin!==s.origin)throw Error('本会话私有原包不可用，旧状态/克隆不能重签；保原件只读');return owner;}
function originalOf(s,key) {
  const owner=ownerOf(s),entry=owner.originals.get(key),matches=s.attempts.filter(row=>row.key===key);
  if(!entry||matches.length!==1)throw Error('原身份/原键没有唯一私有封存，保unknown不新写');
  const a=matches[0],sealed=entry.sealed;
  if(a.origin!==sealed.origin||canonical(a.identity)!==canonical(sealed.identity)||canonical(a.business)!==canonical(sealed.business)||a.requestDigest!==sealed.requestDigest||a.resultDigest!==sealed.resultDigest)throw Error('原B/身份/摘要与私有封存不符，保unknown不改签');
  if(a.status==='unknown'){
    if(a.result!==null||canonical(a.lookupResult??null)!==canonical(sealed.result))throw Error('未知原结果镜像已损坏，保unknown不清除');
  }else if(a.status==='recorded'){
    if(!entry.delivered||!sealed.result||a.lookupResult!==undefined||canonical(a.result)!==canonical(sealed.result))throw Error('原R/摘要或读取状态不符，保原状态不改签');
  }else throw Error('原尝试状态不符，不能伪造已记录结果');
  return entry;
}
function checkCaseOriginals(s) {
  const owner=ownerOf(s);
  if(canonical(s.attempts.map(a=>a.key))!==canonical(owner.keys))throw Error('旧状态遗漏或替换原键，不能从旧头重签新效果');
  for(const key of owner.keys)originalOf(s,key);
  if(canonical(s)!==canonical(owner.currentHead))throw Error('完整来源/身份/原事实/原件与私有当前头不符，不能从旧状态或克隆重签');
  return owner;
}
// The only local control transitions. They are named synthetic operations, not IAM
// grants or production source writers. Every transition requires the full private head.
export function transitionCase(s,operation) {
  const frame=deepFreeze(clone({state:s,operation})),owner=checkCaseOriginals(frame.state);
  if(owner.inFlight)throw Error('原尝试正在封存，不能同时变更当前来源或准入');
  const out=clone(frame.state),op=frame.operation;
  if(op.type==='gate'){
    if(!['ready','missing','expired','offline'].includes(op.value))throw Error('未知模拟准入状态');out.gate=op.value;
  }else if(op.type==='access'){
    if(typeof op.value!=='boolean')throw Error('模拟读取状态须为boolean');out.access=op.value;
  }else if(op.type==='concurrent_allocation'){
    if(!out.access||out.gate!=='ready'||out.attempts.some(a=>a.status==='unknown'))throw Error('当前来源不准模拟新用途');
    const n=units(op.amount??'100.0000');if(n<=0n)throw Error('模拟用途量须为正');
    const documentId=uid();out.seedFacts.otherDocuments.push({id:documentId,currency:out.payment.currency,amount:decimal(n),origin:'named_local_concurrent_settlement'});
    out.seedFacts.priorAllocations.push({id:uid(),paymentId:out.payment.id,lineId:out.line?.id??null,documentId,paymentAmount:decimal(n),documentAmount:decimal(n)});
  }else throw Error('未知本地转换，不接受任意来源补丁');
  out.generation=next(out.generation);owner.currentHead=deepFreeze(clone(out));return deepFreeze(out);
}
export async function createCase({counterpartyKind='employee',valuationCase='same',purposeCase='absent'}={}) {
  if(!['employee','business_partner'].includes(counterpartyKind))throw Error('本包不支持该往来分支');
  if(!['same','cross'].includes(valuationCase)||(valuationCase==='cross'&&counterpartyKind!=='business_partner'))throw Error('当前converted有界包仅为独立供应商案例');
  if(!['absent','persistent_unmapped','incomplete'].includes(purposeCase))throw Error('未知用途来源分支');
  const s={caseId:uid(),modelVersion,origin:'Q5-P17.04-local-synthetic',entityId:uid(),employeeId:uid(),schemaCatalog:[],documents:[],attempts:[],allocations:[],reversals:[],generation:'1',access:true,gate:'ready',selectedHistory:null};
  s.payment={id:uid(),version:'9007199254740993',currency:'USD',functionalCurrency:'CNY',amount:'10000.0000',direction:'outgoing',valueDate:'2026-10-23'};
  s.payment.counterpartyKind='employee';s.payment.employeeId=s.employeeId;
  s.line={id:uid(),revisionId:uid(),paymentId:s.payment.id,employeeId:s.employeeId,version:'9007199254741001',successAmount:'8000.0000',currency:'USD',coverage:'complete'};
  s.debt={id:uid(),version:'9007199254741011',currency:'USD',amount:'8000.0000',priorAllocated:'3000.0000',legalEntityId:s.entityId,employeeId:s.employeeId,counterpartyKind:'employee',direction:'payable'};
  s.otherLine={id:uid(),revisionId:uid(),paymentId:s.payment.id,employeeId:s.employeeId,version:'9007199254741002',successAmount:'2000.0000',currency:'USD',coverage:'complete'};
  const otherDocuments=[{id:uid(),currency:'USD',amount:'1000.0000',origin:'named_local_prior_debt'},{id:uid(),currency:'USD',amount:'1000.0000',origin:'named_local_prior_debt'}];
  s.seedFacts={
    priorAllocations:[{id:uid(),paymentId:s.payment.id,lineId:s.line.id,documentId:s.debt.id,paymentAmount:'3000.0000',documentAmount:'3000.0000'},...otherDocuments.map((document,i)=>({id:uid(),paymentId:s.payment.id,lineId:i===0?s.line.id:s.otherLine.id,documentId:document.id,paymentAmount:'1000.0000',documentAmount:'1000.0000'}))],
    otherDocuments,directUses:[],
    absentBranches:['payroll_batch','fund_plan_match','bill_maturity','refund'],
    completeness:'complete_for_named_local_case_only_not_512_collector',
  };
  if(counterpartyKind==='business_partner'){
    s.partnerId=uid();delete s.employeeId;delete s.payment.employeeId;delete s.debt.employeeId;
    s.payment.counterpartyKind='business_partner';s.payment.partnerId=s.partnerId;
    s.debt.counterpartyKind='business_partner';s.debt.partnerId=s.partnerId;
    s.line=null;s.otherLine=null;
    s.seedFacts.priorAllocations.forEach(row=>{row.lineId=null;});
    s.seedFacts.directUses.forEach(row=>{row.lineId=null;});
    s.seedFacts.absentBranches.push('employee_recipient_lines_not_applicable');
  }
  s.valuationCase=valuationCase;
  if(valuationCase==='cross'){
    s.debt.currency='EUR';s.debt.priorAllocated='2700.0000';s.seedFacts.priorAllocations[0].documentAmount='2700.0000';
    s.conversionRate=await putDocument(s,'payment_to_document_rate_local',{fromCurrencyCode:'USD',toCurrencyCode:'EUR',rate:'0.900000',productionApproved:false});
  }
  s.paymentValuation=await putDocument(s,'payment_valuation_local',{paymentId:s.payment.id,currency:'USD',functionalCurrency:'CNY',rate:'7.000000',valueDate:s.payment.valueDate});
  s.debtValuation=await putDocument(s,'debt_valuation_local',{documentId:s.debt.id,currency:s.debt.currency,functionalCurrency:'CNY',rate:valuationCase==='cross'?'7.900000':'7.100000',valueDate:s.payment.valueDate});
  s.exchange=await putDocument(s,'exchange_policy_local',{conversion:valuationCase==='cross'?'converted':'identity',sameCurrencyOnly:valuationCase!=='cross',approved:false});
  s.rounding=await putDocument(s,'rounding_policy_local',{scale:4,method:'exact_only',approved:false});
  s.cancellation=await putDocument(s,'cancellation_policy_local',{retainPurposeAsDirect:true,approved:false});
  s.dateBasis=await putDocument(s,'source_value_date_evidence_local',{paymentId:s.payment.id,valueDate:s.payment.valueDate,period:'2026-10',authority:'synthetic-only'});
  s.purposeCase=purposeCase;
  const sourceSets=['trade_and_settlement_payment_references','bill_and_bill_event_payment_references','payment_use_scope_current_heads','payment_use_event_history','ordinary_obligation_independent_evidence'].map(source=>({source,complete:true,members:[]}));
  let matches=[];
  if(purposeCase==='persistent_unmapped'){
    matches=[{economicUseKey:`Q5-existing-obligation-${uid()}`,paymentAmount:'2000.0000',continuesAfterCancellation:true,typedParentStatus:'unresolved_not_trade_or_bill',sourceOrigin:'explicit_local_synthetic_positive_evidence'}];sourceSets[4].members=clone(matches);
  }else if(purposeCase==='incomplete'){sourceSets[0].complete=false;sourceSets[0].members=null;matches=null;}
  s.purposeEvidence=await putDocument(s,'independent_purpose_capture_local',{paymentId:s.payment.id,targetDocumentId:s.debt.id,counterpartyKind:s.payment.counterpartyKind,sourceUniverse:'named_local_synthetic_case_only',enterpriseCollectorVerified:false,legacyReferencesResolved:purposeCase!=='incomplete',sourceSets,matches});
  cases.set(s.caseId,{origin:s.origin,keys:[],originals:new Map(),currentHead:deepFreeze(clone(s)),inFlight:false});
  return s;
}
export function current(s) {
  if(!s.access) return {kind:'denied'};
  if(s.attempts.some(a=>a.status==='unknown')) return {kind:'unknown',reason:'原尝试结果未知，当前余额须待原键查询和独立重读'};
  try {checkCaseOriginals(s);}catch(error){return {kind:'incomplete',reason:error.message};}
  if(!s.seedFacts)return {kind:'incomplete',reason:'早期源结构原件保留只读，当前完整具名源需用新的独立会话核查'};
  if(s.gate==='missing') return {kind:'incomplete',reason:s.line?'稳定成功行当前确认缺失；额度未知':'必要款项来源缺失；额度未知'};
  try {requirePurposeDecision(s);}catch(error){return {kind:'incomplete',reason:error.message};}
  return budgetOf(s);
}
function budgetOf(s) {
  let root=0n,line=0n,debt=0n;
  for(const row of s.seedFacts.priorAllocations){root+=units(row.paymentAmount);if(s.line&&row.lineId===s.line.id)line+=units(row.paymentAmount);if(row.documentId===s.debt.id)debt+=units(row.documentAmount);}
  for(const row of s.seedFacts.directUses){root+=units(row.amount);if(s.line&&row.lineId===s.line.id)line+=units(row.amount);}
  for(const a of s.allocations){root+=units(a.recovery.paymentAmount);line+=units(a.recovery.paymentAmount);debt+=units(a.recovery.documentAmount);}
  // This executable branch has complete LOCAL negative independent-purpose evidence.
  // A positive continuing use with unresolved typed parent never reaches execution.
  for(const r of s.reversals){root-=units(r.recovery.paymentAmount);line-=units(r.recovery.paymentAmount);debt-=units(r.recovery.documentAmount);}
  return {kind:'known',generation:s.generation,rootUsed:decimal(root),lineUsed:s.line?decimal(line):null,rootRemaining:decimal(units(s.payment.amount)-root),lineRemaining:s.line?decimal(units(s.line.successAmount)-line):null,debtRemaining:decimal(units(s.debt.amount)-debt)};
}
export function eligibility(s,expectedGeneration) {
  if(!s.access)throw Error('当前读取/动作权已撤销');
  if(s.modelVersion!==modelVersion)throw Error('旧模型原包仅保只读，不能重签；使用新独立会话核查');
  checkCaseOriginals(s);
  requirePurposeDecision(s);
  if(!s.seedFacts||!s.schemaCatalog)throw Error('早期源结构保留只读，不能冒新版本来源准入');
  if(s.gate!=='ready')throw Error(({missing:'必要来源缺失',expired:'原政策或期间已过期',offline:'离线，保草案并等待有权在线核查'})[s.gate]||'准入不足');
  if(s.attempts.some(a=>a.status==='unknown'))throw Error('原结果未知，只能沿原身份与原键查询');
  if(expectedGeneration!==s.generation)throw Error('当前预算已变化，重读后重新准备；原款技术版不推进');
}
function intent(s,date) {return {requestedOn:date,requestedBasis:'source_value_date',dateBasisEvidence:clone(s.dateBasis)};}
function effective(s) {return {balanceEffectiveOn:s.payment.valueDate,effectiveDateBasis:'source_value_date',dateBasis:clone(s.dateBasis),effectiveDateApprovalBindingId:null};}
function header(action,date,reason) {
  if(!dateValid(date)||!reason.trim()||Array.from(reason).length>2000)throw Error('请填写合法业务日及1—2000字符原因');
  return {schemaVersion:'mes.finance510.p1.design.1',...identities[action],businessDate:date,reason};
}
function contentOf(s,ref) {if(!ref)throw Error('缺少本案例具名原估值或换算原件');const row=s.documents.find(d=>d.id===ref.id&&d.contentDigest===ref.contentDigest&&d.contentSchemaRevisionId===ref.contentSchemaRevisionId);if(!row)throw Error('缺少本案例具名原估值或换算原件');return row.content;}
function requirePurposeDecision(s) {
  const capture=contentOf(s,s.purposeEvidence);
  if(capture.paymentId!==s.payment.id||capture.targetDocumentId!==s.debt.id||capture.counterpartyKind!==s.payment.counterpartyKind)throw Error('用途来源捕获不属于当前原款/债务/身份');
  if(!capture.legacyReferencesResolved||!Array.isArray(capture.matches)||!Array.isArray(capture.sourceSets)||capture.sourceSets.length!==5||capture.sourceSets.some(set=>set.complete!==true||!Array.isArray(set.members)))throw Error('PURPOSE_SOURCE_INCOMPLETE：旧交易/票据/用途源未完整读取，不能把空新表或未知当0');
  if(capture.matches.length)throw Error('PERSISTENT_PURPOSE_TYPED_PARENT_MISSING：已知独立真实用途仍在；161无已证合法专用父/完整重绑计划，保具名incomplete，不造scope或强配trade/bill');
  return {kind:'no_independent_use_in_complete_local_capture',purposeChanges:[]};
}
function exactRate(amount,rate) {
  if(typeof rate!=='string'||!/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(rate))throw Error('原汇率须保六位精确十进制字符串');
  const [whole,fraction='']=rate.split('.'),micro=BigInt(whole)*1000000n+BigInt(fraction.padEnd(6,'0'));
  if(micro<=0n)throw Error('原汇率必须为正');const result=amount*micro;
  if(result%1000000n)throw Error('原换算/账面值不能保四位精度；须遵守本案例精确步长，不能静默舍入');return result/1000000n;
}
function valuation(s,paymentUnits) {
  let documentUnits=paymentUnits,conversion={kind:'identity'};
  if(s.payment.currency!==s.debt.currency){
    const rate=contentOf(s,s.conversionRate);
    if(rate.fromCurrencyCode!==s.payment.currency||rate.toCurrencyCode!==s.debt.currency)throw Error('原换算方向与支付币/债务币不符');
    documentUnits=exactRate(paymentUnits,rate.rate);conversion={kind:'converted',rateRevisionId:s.conversionRate.id,rate:rate.rate};
  }
  const pay=contentOf(s,s.paymentValuation),debt=contentOf(s,s.debtValuation);
  if(pay.currency!==s.payment.currency||debt.currency!==s.debt.currency||pay.functionalCurrency!==debt.functionalCurrency)throw Error('原估值三币关系不符');
  const payBase=exactRate(paymentUnits,pay.rate),debtBase=exactRate(documentUnits,debt.rate);
  return {conversion,recovery:{documentCurrencyCode:s.debt.currency,paymentCurrencyCode:s.payment.currency,functionalCurrencyCode:s.payment.functionalCurrency,documentAmount:decimal(documentUnits),paymentAmount:decimal(paymentUnits),paymentCarryingBase:decimal(payBase),debtCarryingBase:decimal(debtBase),fxDifferenceBase:decimal(payBase-debtBase)}};
}
export function allocateBusiness(s,{amount,date,reason,generation}) {
  eligibility(s,generation);const n=units(amount),c=current(s),v=valuation(s,n);
  if(n<=0n||n>units(c.rootRemaining)||(s.line&&n>units(c.lineRemaining))||units(v.recovery.documentAmount)>units(c.debtRemaining))throw Error('分量须为正且同时不超过款项根、适用的稳定成功行和债务余额（各按原币核）');
  return {...header('allocate',date,reason),payload:{payment:{id:s.payment.id,expectedVersion:s.payment.version},paymentCurrencyCode:s.payment.currency,legalEntityId:s.entityId,allocations:[{document:{id:s.debt.id,expectedVersion:s.debt.version},documentCurrencyCode:s.debt.currency,documentAmount:v.recovery.documentAmount,paymentAmount:decimal(n),functionalCurrencyCode:s.payment.functionalCurrency,paymentValuationSnapshotId:s.paymentValuation.id,debtValuationSnapshotId:s.debtValuation.id,conversion:v.conversion,roundingPolicyRevisionId:s.rounding.id,clientLineKey:`Q5-local-${s.allocations.length+1}`,balanceDateIntent:intent(s,date)}],exchangePolicyRevisionId:s.exchange.id}};
}
export function reverseBusiness(s,{allocationId,amount,date,reason,generation}) {
  eligibility(s,generation);const a=s.allocations.find(a=>a.id===allocationId);if(!a)throw Error('未找到本会话原allocation');
  assertFive(a.recovery);
  const used=s.reversals.filter(r=>r.allocationId===a.id).reduce((v,r)=>v+units(r.recovery.paymentAmount),0n),n=units(amount),original=units(a.recovery.paymentAmount);
  if(n<=0n||n>original-used)throw Error('恢复分量须为正且不得超过原分配尚未反向分量');
  const recovery={documentCurrencyCode:a.recovery.documentCurrencyCode,paymentCurrencyCode:a.recovery.paymentCurrencyCode,functionalCurrencyCode:a.recovery.functionalCurrencyCode};
  for(const field of ['documentAmount','paymentAmount','paymentCarryingBase','debtCarryingBase','fxDifferenceBase']) {
    const parse=field==='fxDifferenceBase'?signedUnits:units;
    const originalValue=parse(a.recovery[field]);
    const prior=s.reversals.filter(r=>r.allocationId===a.id).reduce((v,r)=>v+parse(r.recovery[field]),0n);
    if(n===original-used)recovery[field]=decimal(originalValue-prior);
    else {if(originalValue*n%original)throw Error('原五维尾差不能精确分配，须遵守原分量精确步长，末次吸原剩余尾差');recovery[field]=decimal(originalValue*n/original);}
  }
  assertFive(recovery);
  return {...header('reverse',date,reason),payload:{allocation:{id:a.id,expectedVersion:a.version},payment:{id:s.payment.id,expectedVersion:s.payment.version},document:{id:s.debt.id,expectedVersion:s.debt.version},originalValuationSnapshotId:a.valuation.id,originalDigest:a.valuation.contentDigest,recovery,cancellationPolicyRevisionId:s.cancellation.id,balanceDateIntent:intent(s,date)}};
}
function recipient(s,selector,allocationId) {return {schemaVersion:'payment-recipient-outcome.1',registeredLineIds:[],lineRevisionIds:s.line?[s.line.revisionId]:[],actualAllocationBindings:s.line?[{selector,recipientLineId:s.line.id,allocationId}]:[],recipientCoverage:s.line?'complete':'not_applicable',bankCommandSent:false,replayedAsNewEffect:false};}
export async function executeLocal(s,business,{unknown=false,commitWhenUnknown=false}={}) {
  // Capture the ENTIRE input frame synchronously before the first await.
  // Later caller edits cannot change either B, source state, options, or R.
  const frame=deepFreeze(clone({state:s,business,unknown,commitWhenUnknown}));
  s=frame.state;business=frame.business;unknown=frame.unknown;commitWhenUnknown=frame.commitWhenUnknown;
  const out=clone(s);eligibility(out,s.generation);
  // All callers rebuild B from the selected immutable references, never accept arbitrary B.
  const isAllocate=business.commandCode===identities.allocate.commandCode;
  const rebuilt=isAllocate?allocateBusiness(out,{amount:business.payload.allocations[0].paymentAmount,date:business.businessDate,reason:business.reason,generation:s.generation}):reverseBusiness(out,{allocationId:business.payload.allocation.id,amount:business.payload.recovery.paymentAmount,date:business.businessDate,reason:business.reason,generation:s.generation});
  if(canonical(rebuilt)!==canonical(business))throw Error('输入已变更或原引用已过期，请重新准备');
  const owner=checkCaseOriginals(s);if(owner.inFlight)throw Error('本案例已有原尝试正在封存，等待原结果再核当前头');owner.inFlight=true;
  try {
  const attempt={key:`Q5-local-${uid()}`,identity:clone(isAllocate?identities.allocate:identities.reverse),business:clone(business),requestDigest:await digest(business),status:unknown?'unknown':'recorded',result:null,origin:out.origin};
  if(!unknown||commitWhenUnknown){
    let result;
    if(isAllocate){
      const b=business.payload.allocations[0],n=units(b.paymentAmount),a={id:uid(),version:'1',clientLineKey:b.clientLineKey,recovery:valuation(out,n).recovery};
      assertFive(a.recovery);
      a.valuation=await putDocument(out,'allocation_valuation_local',{allocationId:a.id,paymentValuation:out.paymentValuation,debtValuation:out.debtValuation,...a.recovery});out.allocations.push(a);out.debt.version=next(out.debt.version);
      result={kind:'settlement_allocated',paymentId:out.payment.id,paymentVersion:out.payment.version,allocations:[{allocationId:a.id,allocationValuationId:a.valuation.id,documentId:out.debt.id,documentVersion:out.debt.version,documentAmount:b.documentAmount,paymentAmount:b.paymentAmount,clientLineKey:b.clientLineKey,effectiveDateUsed:effective(out),interestProjection:{kind:'not_applicable',reason:out.line?'employee_liability':'payable_document'}}],purposeChanges:requirePurposeDecision(out).purposeChanges,recipientOutcome:recipient(out,{kind:'settlement_client_line',clientLineKey:b.clientLineKey},a.id)};
    }else{
      const p=business.payload,a=out.allocations.find(a=>a.id===p.allocation.id),r={id:uid(),allocationId:a.id,recovery:clone(p.recovery)};out.reversals.push(r);out.debt.version=next(out.debt.version);
      result={kind:'allocation_reversed_not_refunded',reversalId:r.id,allocationId:a.id,paymentId:out.payment.id,paymentVersion:out.payment.version,documentId:out.debt.id,documentVersion:out.debt.version,recovered:clone(p.recovery),purposeChanges:requirePurposeDecision(out).purposeChanges,recipientOutcome:recipient(out,{kind:'existing_allocation',allocationId:a.id},a.id),effectiveDateUsed:effective(out),interestProjection:{kind:'not_applicable',reason:out.line?'employee_liability':'payable_document'}};
    }
    // Compute local post-effect budgets before publishing the new private head.
    out.generation=next(out.generation);const c=budgetOf(out);const ref=await putDocument(out,'payment_budget_snapshot_local',{paymentId:out.payment.id,lineId:out.line?.id??null,generation:out.generation,...c});result.paymentBudgetAfter=budgetRef(ref);
    // lookupResult is an untrusted compatibility mirror only. Lookup uses the vault.
    if(unknown)attempt.lookupResult=result;else attempt.result=result;
    attempt.resultDigest=await digest(result);
  }
  const actualResult=attempt.lookupResult??attempt.result;
  const sealed=deepFreeze(clone({caseId:s.caseId,key:attempt.key,origin:attempt.origin,identity:attempt.identity,business:attempt.business,requestDigest:attempt.requestDigest,result:actualResult,resultDigest:attempt.resultDigest,frame}));
  owner.originals.set(attempt.key,{sealed,delivered:!unknown});owner.keys.push(attempt.key);
  out.attempts.push(attempt);owner.currentHead=deepFreeze(clone(out));
  return deepFreeze(out);
  }finally {owner.inFlight=false;}
}
export function lookupOriginal(s,key) {
  if(!s.access)throw Error('当前无权读取原回执');if(s.gate==='offline')throw Error('离线，保原键待在线查询');
  if(!s.attempts.some(a=>a.key===key))throw Error('原键不存在，不能据此新写');
  checkCaseOriginals(s);const entry=originalOf(s,key),out=clone(s),a=out.attempts.find(a=>a.key===key);
  if(a.status==='unknown'&&entry.sealed.result){a.result=clone(entry.sealed.result);delete a.lookupResult;a.status='recorded';a.lookup='original_record_found';entry.delivered=true;}
  else if(a.status==='unknown')a.lookup='not_found_keep_unknown';
  else a.lookup='original_record_found';ownerOf(s).currentHead=deepFreeze(clone(out));return deepFreeze(out);
}
export function visibleAttempt(s,key) {
  if(!s.access)return null;const a=s.attempts.find(a=>a.key===key);if(!a)return null;
  try {checkCaseOriginals(s);originalOf(s,key);}catch{return null;}const {lookupResult,...visible}=a;return clone(visible);
}
export function canReadCase(s) {if(!s?.access)return false;try{return checkCaseOriginals(s).currentHead.access===true;}catch{return false;}}
