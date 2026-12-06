// @ts-nocheck — 视觉稿移植（九十节）
import {isCalendarDate} from '../../../components/visualShared/calendarTime';
// All IDs below are named synthetic archive aliases, not UUID wire documents or real approvals.
export const identities={
 publish:{command:'payroll.publishApproved',av:'AV458-9e237eb825d1c71dd40a',unit:'UNIT515-488be34c242e99df7004f682'},
 appealPublish:{command:'payroll.publishApproved',av:'AV458-9a162b40fdc012793840',unit:'UNIT515-e36017a8e29b9f4d51256b4e'},
 adjust:{command:'payroll.adjust',av:'AV458-b2326519258b440dfa29',unit:'UNIT515-a4a6eeeac7df9c1ebc0abd85'},
 appealAdjust:{command:'payroll.adjust',av:'AV458-8a30e27e82f8a5511525',unit:'UNIT515-3adc81ed5c7f3cc402ef89ba'},
 payment:{command:'payroll.reconcilePayment',av:'AV458-4b433703f299076a8b3c',unit:'UNIT515-3bdb6d9dbf07692bf0bbd0b2'}
};
export const money=v=>{if(typeof v!=='string'||! /^-?(?:0|[1-9][0-9]{0,15})(?:\.[0-9]{1,4})?$/.test(v))throw Error('金额须numeric(20,4)定点字符串');let [a,b='']=v.replace('-','').split('.');return BigInt(a)*10000n+BigInt(b.padEnd(4,'0'))>0n?(v.startsWith('-')?-1n:1n)*(BigInt(a)*10000n+BigInt(b.padEnd(4,'0'))):0n;};
export const fmt=n=>{const b=typeof n==='bigint'?n:money(n),a=b<0n?-b:b;return `${b<0n?'-':''}${a/10000n}.${String(a%10000n).padStart(4,'0')}`;};
export const packets={
 replacement:{title:'正常替代 · 完整目标85',kind:'publish',root:'A',expected:'4',basis:'BASIS-A80',run:'RUN-REPLACE-85',runVersion:'3',mode:'replacement',amount:'85',rawAmount:'85',primary:'new_trigger_statement',included:[],absorbed:[],origin:'CORR-A-REPLACE85',approval:'APPROVAL-WHOLE-REPLACE85',source:'PUBSOURCE-REPLACE85'},
 delta:{title:'正常差额 · 原80＋独立5',kind:'publish',root:'A',expected:'4',basis:'BASIS-A80',run:'RUN-DELTA-5',runVersion:'2',mode:'adjustment',amount:'85',rawAmount:'5',primary:'STATEMENT-A80',included:[],absorbed:[],origin:'CORR-A-DELTA5',approval:'APPROVAL-WHOLE-DELTA5',source:'PUBSOURCE-DELTA5'},
 absorb:{title:'完整替代90 · 吸收已发布旧差额5',kind:'publish',root:'B',expected:'7',basis:'BASIS-B85',run:'RUN-ABSORB-90',runVersion:'5',mode:'replacement',amount:'90',rawAmount:'90',primary:'new_trigger_statement',included:[],absorbed:['STATEMENT-B-DELTA5'],origin:'CORR-B-ABSORB90',approval:'APPROVAL-WHOLE-ABSORB90',source:'PUBSOURCE-ABSORB90'},
 bonus:{title:'独立奖金原义务10 · 同员工同月另一真实流',kind:'publish',root:'BONUS',expected:null,basis:null,run:'RUN-BONUS10',runVersion:'2',mode:'original',amount:'10',rawAmount:'10',primary:'new_trigger_statement',included:[],absorbed:[],origin:'BONUS-OCT-APPROVED-OCCURRENCE',approval:'APPROVAL-WHOLE-BONUS10',source:'PUBSOURCE-BONUS10'},
 appeal:{title:'申诉补救替代85 · 个案与整run独立批准',kind:'appealPublish',root:'A',expected:'4',basis:'BASIS-A80',run:'RUN-APPEAL85',runVersion:'4',mode:'replacement',amount:'85',rawAmount:'85',primary:'new_trigger_statement',included:[],absorbed:[],origin:'CORR-A-APPEAL85',approval:'APPROVAL-WHOLE-APPEAL85',source:'PUBSOURCE-APPEAL85',caseId:'CASE-A',review:'REVIEW-A-3',submission:'SUB-A-2'},
};
export const draftPlans={
 normalDelta:{title:'正常差额草稿＋5 · 新line',kind:'adjust',root:'A',expected:'4',basis:'BASIS-A80',run:'ADJUST-RUN-A',runVersion:'2',mode:'adjustment',amount:'5',origin:'APPROVED-MANUAL-OCCURRENCE-A5',originKind:'approved_manual_basis',source:'PLAN-MANUAL-A5',target:'new_line',approval:'APPROVAL-ADJUST-MANUAL-A5'},
 normalReplacement:{title:'正常完整替代85 · 替换已有草稿line',kind:'adjust',root:'A',expected:'4',basis:'BASIS-A80',run:'ADJUST-RUN-REPLACE-A',runVersion:'3',mode:'replacement',amount:'85',origin:'CORRECTION-RECEIPT-A85',originKind:'correction_receipt',source:'PLAN-REPLACE-A85',target:'replace_draft_line',line:'DRAFT-LINE-A85',lineVersion:'2',approval:'APPROVAL-ADJUST-A85'},
 appealDelta:{title:'申诉差额草稿＋5 · 新line',kind:'appealAdjust',root:'A',expected:'4',basis:'BASIS-A80',run:'ADJUST-RUN-APPEAL-A',runVersion:'2',mode:'adjustment',amount:'5',origin:'APPROVED-MANUAL-OCCURRENCE-A5',originKind:'approved_manual_basis',source:'PLAN-APPEAL-A5',target:'new_line',approval:'APPROVAL-APPEAL-ADJUST-A5',caseId:'CASE-A',review:'REVIEW-A-3',submission:'SUB-A-2'},
};
// Each is a pre-existing finite, independently approved plan. Never approve an arbitrary edited amount/current version.
export const paymentPlans={
 allocate:{title:'① 成功银行分量分配5',op:'allocate',expected:'9',basis:'BASIS-P80',amount:'5',payment:'PAY-OUT100',version:'6',approval:'SCOPE-PAY-ALLOCATE5',source:'MATCHSOURCE-ALLOCATE5',evidence:'bank_statement'},
 reverseInitial:{title:'原错误匹配反向5（初始版本）',op:'reverse',expected:'9',basis:'BASIS-P80',amount:'5',payment:'PAY-OUT100',version:'6',approval:'SCOPE-PAY-REVERSE5-INITIAL',source:'MATCHSOURCE-REVERSE5-INITIAL',evidence:'bank_statement',original:'ALLOCATION-ORIGINAL20'},
 reverse:{title:'② 分配后按原额反向5',op:'reverse',expected:'10',basis:'BASIS-P80',amount:'5',payment:'PAY-OUT100',version:'7',approval:'SCOPE-PAY-REVERSE5',source:'MATCHSOURCE-REVERSE5',evidence:'bank_statement',original:'ALLOCATION-ORIGINAL20'},
 refund:{title:'③ 员工真实新incoming退款5',op:'refund',expected:'11',basis:'BASIS-P80',amount:'5',payment:'PAY-IN-REFUND5',version:'2',approval:'SCOPE-PAY-REFUND5',source:'MATCHSOURCE-REFUND5',evidence:'bank_statement',original:'ALLOCATION-ORIGINAL20'},
 cash:{title:'独立现金签收分量分配5（初始版本）',op:'allocate',expected:'9',basis:'BASIS-P80',amount:'5',payment:'PAY-CASH10',version:'2',approval:'SCOPE-CASH-ALLOCATE5',source:'MATCHSOURCE-CASH5',evidence:'cash_receipt'},
};
const root=(employee,amount,paid,version,basis,primary)=>({employee,legal:'LEGAL-DEMO',period:'2026-09',currency:'CNY',amount,paid,version,basis,primary,included:[],absorbed:[]});
export function initial(){return {actor:'worker',access:'allowed',task:'publication',packet:'replacement',draftPlan:'normalDelta',paymentPlan:'allocate',evidenceState:'success',sourceState:'complete',approvalState:'whole',reason:'核对已算原版、当前责任与真实成功来源',businessDate:'2026-10-26',amount:'5',sourceActionKey:'SOURCE-ACTION-ORIGINAL',read:{},detail:'',message:'',sequence:0,pending:null,results:[],drafts:[],economicCorrections:[],usedPackets:[],prepared:'',roots:{A:root('员工甲','80','70','4','BASIS-A80','STATEMENT-A80'),B:{...root('员工乙','85','70','7','BASIS-B85','STATEMENT-B80'),included:['STATEMENT-B-DELTA5']},P:root('员工丙','80','70','9','BASIS-P80','STATEMENT-P80')},budget:{amount:'100',settlement:'30',direct:'30',payroll:'20',recipientAmount:'40',recipientUsed:'20',paymentVersion:'6',cashUsed:'0',cashVersion:'2',incomingUsed:'0'},original:{id:'ALLOCATION-ORIGINAL20',amount:'20',reversed:'0',refunded:'0',originalConversion:'CONVERSION-CNY-ORIGINAL',payrollCurrency:'CNY',paymentCurrency:'CNY'},caseLink:'未关联；工资动作不更改案件'};}
export const worker=s=>s.actor==='worker'&&s.access==='allowed';
export const selected=s=>s.task==='publication'?packets[s.packet]:s.task==='adjustment'?draftPlans[s.draftPlan]:paymentPlans[s.paymentPlan];
export function available(s){return money(s.budget.amount)-money(s.budget.settlement)-money(s.budget.direct)-money(s.budget.payroll);}
export function signature(s){const p=selected(s);return JSON.stringify([s.task,p,s.amount,s.sourceState,s.approvalState,s.evidenceState,s.roots,s.budget,s.original,s.actor,s.access,s.reason,s.businessDate,s.sourceActionKey]);}
export function prepare(s){return {...s,prepared:signature(s),read:{},message:'已读回本指定原源/有限计划与当前责任。读取不生成新批准，不改变任何余额。'};}
export function operation(s){const p=selected(s);const kind=s.task==='payment'?'payment':p.kind;return {...identities[kind],kind,task:s.task,packet:s.packet,draftPlan:s.draftPlan,paymentPlan:s.paymentPlan,sourceState:s.sourceState,approvalState:s.approvalState,evidenceState:s.evidenceState,amount:s.amount,reason:s.reason,businessDate:s.businessDate,sourceActionKey:s.sourceActionKey,prepared:s.prepared,key:`HR03-ORIGINAL-${s.sequence+1}`};}
function fail(error){return {error};}
function intent(o){const {query:ignored,...rest}=o;return JSON.stringify(rest);}
export function execute(s,o){
 if(!worker(s))return fail('当前不是获准薪资worker目的，不返回原工资结果。');
 const id=identities[o.kind];if(!id||o.command!==id.command||o.av!==id.av||o.unit!==id.unit)return fail('准确command/AV/Unit不一致。');
 const existing=s.results.find(r=>r.key===o.key);if(existing)return existing.originalIntent!==intent(o)?fail('同原请求号请求内容冲突，不能改原意图或换键补做。'):{state:{...s,pending:null,message:'已定位同原请求号结果；未重复执行。'}};
 if(!isCalendarDate(o.businessDate)||!o.reason?.trim()||[...o.reason].length>2000)return fail('需要真实日历业务日及1—2000字原因。');
 if(o.sourceState!=='complete')return fail('当前来源不完整/不可读：未知不补0，无成功结果。');
 if(o.prepared!==signature({...s,task:o.task,packet:o.packet,draftPlan:o.draftPlan,paymentPlan:o.paymentPlan,amount:o.amount,sourceState:o.sourceState,approvalState:o.approvalState,evidenceState:o.evidenceState}))return fail('当前责任/来源/输入已变，需重读；重读不扩大原批准。');
 const out=structuredClone(s),seq=s.sequence+1;let result,p;
 if(o.task==='publication'){
  p=packets[o.packet];if(p?.kind!==o.kind)return fail('发布变体与当前任务不符。');const r=s.roots[p.root];
  if(s.usedPackets.includes(p.run))return fail('原run已发布，不换键重复发布。');
  if(p.mode==='original'?!!r:!r||r.version!==p.expected||r.basis!==p.basis)return fail('责任自然身份已存在或当前basis/CAS冲突。原批准不随重读自动更新。');
  if(o.approvalState!=='whole')return fail('仅个案批准/结果批准缺失，不能代替整run独立结果批准。');
  if(p.caseId&&(r.basis!=='BASIS-A80'||p.review!=='REVIEW-A-3'))return fail('申诉case/submission/review/currentBasis上下文过期。');
  const statement=`STATEMENT-${p.run}`,newBasis=`BASIS-${p.run}`;
  out.roots[p.root]={...(r||root('员工甲',p.amount,'0','0',null,null)),version:String(BigInt(r?.version||'0')+1n),basis:newBasis,amount:fmt(p.amount),primary:p.primary==='new_trigger_statement'?statement:p.primary,included:p.mode==='adjustment'?[...p.included,statement]:p.included,absorbed:p.absorbed};
  out.usedPackets.push(p.run);
  result={kind:'liability_published',runId:p.run,runVersion:String(BigInt(p.runVersion)+1n),statementCount:'1',statements:[{statementId:statement,employeeId:out.roots[p.root].employee,liabilityRootId:`ROOT-${p.root}`,liabilityControlId:`CONTROL-${p.root}`,liabilityControlVersion:out.roots[p.root].version,basisId:newBasis,liabilityPeriodId:'PERIOD-2026-09',currencyCode:'CNY',liabilityAmount:fmt(p.amount)}],statementChunks:[],sourceContextUsed:'受限源摘要，非完整DocRef',rawStatementAmount:fmt(p.rawAmount)};
 }else if(o.task==='adjustment'){
  p=draftPlans[o.draftPlan];if(p?.kind!==o.kind)return fail('调整变体与当前任务不符。');const r=s.roots[p.root];
  if(r.version!==p.expected||r.basis!==p.basis)return fail('原责任basis/CAS已变，独立原计划不能套当前版本。');
  if(o.approvalState!=='whole')return fail('原受准更正/手工依据及所需独立批准缺失。');
  if(s.economicCorrections.includes(p.origin))return fail('同一真实经济更正已经登记；换case/run/sourceActionKey不能再记一次。');
  if(!o.sourceActionKey?.trim()||o.sourceActionKey.length>128)return fail('sourceActionKey须1—128字符；它不是新经济事实。');
  const target=p.target==='new_line'?`DRAFT-LINE-ACTUAL-${seq}`:p.line;
  result={kind:'adjustment_draft_registered',adjustmentRunId:p.run,adjustmentRunVersion:String(BigInt(p.runVersion)+1n),mode:p.mode,adjustments:[{adjustmentId:`ADJUSTMENT-${seq}`,originalPayrollLineId:'LINE-ORIGINAL-A80',targetPayrollLineId:target,targetPayrollLineVersion:p.target==='new_line'?'1':String(BigInt(p.lineVersion)+1n),amountDelta:fmt(p.mode==='replacement'?money(p.amount)-money('80'):money(p.amount)),planReceiptId:`PLANRECEIPT-${seq}`}],planSource:'受限原计划摘要，非完整DocRef',liabilityBasisChanged:false,requiresIndependentPublish:true,sourceContextUsed:'受限源摘要，非完整DocRef'};
  out.drafts.push({id:`DRAFT-${seq}`,mode:p.mode,targetAmount:p.amount,target,origin:p.origin,plan:p.source});out.economicCorrections.push(p.origin);
 }else if(o.task==='payment'){
  p=paymentPlans[o.paymentPlan];if(!p||o.kind!=='payment')return fail('没有准确实付计划。');const r=s.roots.P;
  if(r.version!==p.expected||r.basis!==p.basis)return fail('该有限实付计划的责任CAS过期；当前读取不生成新批准。');
  let a;try{a=money(o.amount);}catch(e){return fail(e.message);}if(a<=0n||a!==money(p.amount))return fail('本有限已批准计划金额为5.0000；编辑其它数额须独立新计划，不动态造批准。');
  if(o.approvalState!=='whole')return fail('当前完整匹配范围批准缺失。');
  if(o.evidenceState!=='success')return fail({unknown:'银行来源本身未知，无成功受益人分量，不能补0或补发。',failed:'失败观察不冒实付成功。',companyReturn:'公司账户回流不是员工退款证据。',wrongBeneficiary:'受益人不匹配，payment.partner不是员工映射。'}[o.evidenceState]||'实际来源不受准。');
  if(p.op==='refund'){
   if(s.budget.incomingUsed!=='0')return fail('新incoming原款已认领，不能重复退款。');out.budget.incomingUsed='5';
  }else if(p.payment==='PAY-CASH10'){
   if(s.budget.cashVersion!==p.version||money(s.budget.cashUsed)+a>money('10'))return fail('现金原签收/CAS或分量不足。');out.budget.cashUsed=fmt(money(s.budget.cashUsed)+a);out.budget.cashVersion=String(BigInt(s.budget.cashVersion)+1n);
  }else{
   if(s.budget.paymentVersion!==p.version)return fail('原款CAS已变，不自动更新计划。');
   if(p.op==='allocate'&&(a>available(s)||money(s.budget.recipientUsed)+a>money(s.budget.recipientAmount)))return fail('超出同款共享净余或真实员工成功分量。');
   out.budget.payroll=fmt(money(s.budget.payroll)+(p.op==='allocate'?a:-a));out.budget.recipientUsed=fmt(money(s.budget.recipientUsed)+(p.op==='allocate'?a:-a));out.budget.paymentVersion=String(BigInt(s.budget.paymentVersion)+1n);
  }
  if(p.op!=='allocate'){
   if(a>money(s.original.amount)-money(s.original.reversed)-money(s.original.refunded))return fail('超过同原allocation可反向/退款剩余；原金额/原估值不能换今天汇率。');
   out.original[p.op==='reverse'?'reversed':'refunded']=fmt(money(out.original[p.op==='reverse'?'reversed':'refunded'])+a);
  }
  out.roots.P.paid=fmt(money(r.paid)+(p.op==='allocate'?a:-a));out.roots.P.version=String(BigInt(r.version)+1n);
  result={kind:'actual_payment_reconciled',paymentId:p.payment,paymentVersion:p.op==='refund'?'3':p.payment==='PAY-CASH10'?out.budget.cashVersion:out.budget.paymentVersion,paymentBudgetAfter:'写后独立款项预算摘要，非完整DocRef',matches:[{allocationId:`ALLOCATION-${seq}`,kind:p.op,statementId:'STATEMENT-P80',liabilityRootId:'ROOT-P',liabilityControlId:'CONTROL-P',liabilityControlVersion:out.roots.P.version,currentBasisId:r.basis,payrollAmount:fmt(a),paymentAmount:fmt(a),originalAllocationId:p.original||null,bankEventId:p.evidence==='cash_receipt'?null:'受准成功事件别名',netPaidAfter:out.roots.P.paid,liabilityRemainingAfter:fmt(money(r.amount)-money(out.roots.P.paid))}],sourceContextUsed:'受限源摘要，非完整DocRef'};
 }else return fail('未知任务。');
 const record={...identities[o.kind],originalIntent:intent(o),key:o.key,task:o.task,at:o.businessDate,reason:o.reason,source:p.source,approval:p.approval,result,sourceContextSummary:'代表受限摘要，未实现完整currentSourceUsed/原DocRef',...(o.kind.startsWith('appeal')?{appealContextUsed:{case:'CASE-A',submission:'SUB-A-2',review:'REVIEW-A-3',basis:'BASIS-A80'},appealMutated:false}:{}),native137:o.kind==='payment'};
 out.results.unshift(record);out.sequence=seq;out.pending=null;out.read={};out.prepared='';out.message=`${result.kind}：已保留原请求号原结果。${o.task==='adjustment'?'当前责任与已付未变，仍须独立草算/复核/发布。':o.task==='payment'?'只登记真实已发生款项的清偿，未发送银行指令。':'当前责任版已切换；历史原件保留，未付款。'}`;return {state:out};
}
export function start(s,unknown=false){if(s.pending)return s;if(!s.read.intent)return {...s,message:'请先查阅本次完整路线和当前来源；业务查阅不代批准。'};const o=operation(s),r=execute(s,o);if(r.error)return {...s,message:r.error};return unknown?{...s,pending:{...o,query:0},read:{},message:'原尝试回执未知：保准确身份、原请求号、冻结输入；尚无成功结果/未来ID，不能换键补做。'}:r.state;}
export function query(s){if(!worker(s))return {...s,message:'撤权后不能读取worker原尝试。'};if(!s.pending)return s;if(!s.pending.query)return {...s,pending:{...s.pending,query:1},message:'按原请求号查询仍未知，保持原尝试，未重做。'};const r=execute(s,s.pending);return r.error?{...s,message:r.error+'；保原尝试待独立对账。'}:r.state;}
