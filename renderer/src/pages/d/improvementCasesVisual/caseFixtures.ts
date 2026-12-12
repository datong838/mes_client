// @ts-nocheck — 视觉稿移植（九十一节）
import {sha256} from './localDigest';
export const NOW=new Date().toISOString().replace('Z','+08:00');
// 期限不再预填：真库没有「改进事项期限」来源，原先写死的 2026-11-02T17:00:00+08:00 是样例。
// 按卡定「表初值清空、由用户填」——completeBody 仍要求带时区期限，用户不填就保存不了草稿。
export const DUE='';
// 真库核查（2026-12-12，mes_911_ddl_probe）：
//   · position 80 条里 `name like '%改进%'` = 0、`like '%验证%'` = 0 —— 没有「改进协调岗 / 独立验证岗」这两类字面岗位；
//   · O1 定版映射把「改进闭环」归 ROLE-25 厂长/经营管理 → 真岗 总经理(4)/董事长(5)，在职 0 人；
//     把「独立验证」归 ROLE-11 质量负责人 → 质量工程师(14) 在职 3 人、品质科主管(12)/副主管(13) 各 0 人；
//   · 「谁负责某条改进」属于组织任命，不由页面按岗位自动指派（那会变成页面替人做人事决定）。
// 故按卡定「取不到的岗位保留岗位名、不造人」：employee 一律为空串，界面显示岗位名而不是人名，
// 依赖「本人」的动作（接责/本人提交/独立验证）在没有实际任命时如实阻断，不拿假工号把流程跑通。
export const ACTORS={coordinator:{employee:'',label:'改进协调岗 · 本岗',functions:['plan','offer','close','cancel','reopen']},owner:{employee:'',label:'当前负责人 · 本岗',functions:['result','metric','submit']},ownerAlt:{employee:'',label:'当前负责人 · 兼有验证职责的另一账号，仍同一人',functions:['result','metric','submit','verify']},successor:{employee:'',label:'交接接收人 · 本岗',functions:['result','metric','submit']},verifier:{employee:'',label:'独立验证岗 · 本岗',functions:['verify']},viewer:{employee:'',label:'经营摘要查阅',functions:[]},revoked:{employee:'',label:'当前已撤权（拒绝读取）',functions:[]}};
export const PLAN_BODY={objective:'消除车次结案资料缺项，保持原域责任不变',boundary:'本厂铝型材，车次 原车次 的结案资料与同规格抽样记录；不包含库存、运费或付款完成',criteria:'三项必需措施齐全，准确车次原结果当前有效，缺项率同口径比较齐全，由独立人员核验',metricProfile:'同规格/同班次/同检查方法；前后独立样本，缺项数÷被检查记录数',dueAt:DUE,measures:[{clientKey:'M1',lineNo:1,mandatory:true,mode:'domain_result',description:'关联既有车次关闭原结果',target:'SUBJECT-ORIGIN-TRIP',profile:'IMP-DOM-01',dueAt:DUE},{clientKey:'M2',lineNo:2,mandatory:true,mode:'manual_evidence',description:'复核交接清单并记录培训证据',target:null,profile:null,dueAt:DUE},{clientKey:'M3',lineNo:3,mandatory:true,mode:'analysis',description:'分析相同口径前后缺项率及限制',target:null,profile:null,dueAt:DUE}],oldObligationDisposition:[]};
export const TRANSPORT_RESPONSE=Object.freeze({schemaVersion:'u21-transport.design.1',receiptId:'10220000-0000-4000-8000-000000000001',snapshotId:'10220000-0000-4000-8000-000000000002',completedAt:'2026-10-22T15:00:00+08:00',replayed:false,result:{tripId:'10220000-0000-4000-8000-000000000003',tripVersion:'7',decisionEventId:'10220000-0000-4000-8000-000000000004',decisionEffectId:'10220000-0000-4000-8000-000000000005',status:'completed',unresolvedCases:[],freightEffect:'none',inventoryEffect:'none'}});
const originalCanonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(originalCanonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+originalCanonical(x[k])).join(',')+'}';
export const ORIGINAL={profile:'IMP-DOM-01',commandCode:'transport.trip.close',requestVersion:'u21-transport.design.1',commandRevision:'CMDREV-TR-CLOSE-1',receipt:TRANSPORT_RESPONSE.receiptId,snapshot:TRANSPORT_RESPONSE.snapshotId,responseSchema:'urn:mrpmes:transport412:transport.trip.close.response',responseSchemaSha:'7b73b1d57be84eeecd10af2d7699629b360c57ae2010ee5c1615541fb68fd300',responseDigest:sha256(originalCanonical(TRANSPORT_RESPONSE)),resultKey:'10220000-0000-4000-8000-000000000003:10220000-0000-4000-8000-000000000005',targetSubject:'SUBJECT-ORIGIN-TRIP',subResult:TRANSPORT_RESPONSE.result.tripId,scope:'本厂/原车次/只要求结案资料',criterion:'车次已关闭且无未决结案资料；不推断物料或款项',asOf:NOW,expiresAt:'2026-10-26T12:00:00+08:00',predicates:['同一真实车次及不可变原关闭结果','当前结案有效且未决项为空','标准仅结案资料，不含库存、运费、付款']};
export const OBSERVATIONS={standard:{label:'同口径完整样本',before:{id:'OBS-1019',numerator:'20',denominator:'1000',scope:'本厂/6063/白班/资料缺项检查1',window:'2026-10-01—10-10',complete:true},after:{id:'OBS-1025',numerator:'12',denominator:'1200',scope:'本厂/6063/白班/资料缺项检查1',window:'2026-10-11—10-20',complete:true}},different:{label:'班次不同：不可比',before:{id:'OBS-1019',numerator:'20',denominator:'1000',scope:'本厂/6063/白班/资料缺项检查1',window:'2026-10-01—10-10',complete:true},after:{id:'OBS-NIGHT',numerator:'12',denominator:'1200',scope:'本厂/6063/夜班/资料缺项检查1',window:'2026-10-11—10-20',complete:true}},missing:{label:'缺少后期分母：不完整',before:{id:'OBS-1019',numerator:'20',denominator:'1000',scope:'本厂/6063/白班/资料缺项检查1',window:'2026-10-01—10-10',complete:true},after:{id:'OBS-MISSING',numerator:'12',denominator:null,scope:'本厂/6063/白班/资料缺项检查1',window:'2026-10-11—10-20',complete:false}}};
const clone=x=>JSON.parse(JSON.stringify(x));
// H3（2026-12-12）：六个本地事项骨架（CASE-P / CASE-T / CASE-C / CASE-X / CASE-R / CASE-S）整体下架。
// 理由：真库 improvement_event / _task / _plan_revision / _measure / _measure_result / _assignment /
//   _verification / _metric_comparison / _domain_link 九张表**全部 0 行**，被引用的 transport_trip 也是 0 行
//   —— 这六条「案例」的编号、车次、期限、措施、结果、独立验证、批准签名全是本机造的，
//   它们不是"演示数据"，而是让 15 个办理动作看起来有对象的骨架；下架后按 B 类处置：
//   **办理骨架与动作按钮保留、数据区空态、服务照常调用**（顶部 summary 仍打 page/improvement-summary）。
// newCase() 只保留"一条事项该有哪些字段"的结构模板（register 动作长出字段形状要用它），
// 不再预置任何具体编号/车次/期限/措施；测试要造案例时同样用它自建，不回头吃 fixture 数据。
export function newCase(id,label){return {id,label,title:'改进事项 · 待立案',source:'SUBJECT-ORIGIN-TRIP',sourceLabel:'原车次 · 已有车次主体',version:1,cycle:1,state:'registered',reviewRequired:false,plan:null,assignment:null,verification:null,draft:null,plans:[],assignments:[],results:[],links:[],comparisons:[],verifications:[],acceptedEmployees:[],history:[],pending:null,receipts:[],qualityStatus:null,maintenanceStatus:null,input:null};}
export function initialCases(){return {};}
export const CASE_OPTIONS=Object.values(initialCases()).map(({id,label})=>({id,label}));
export const STATES={registered:'已登记',assigned:'待本人接收',active:'实施中',awaiting_verification:'待独立验证',verified:'独立验证通过',closed:'已关闭',cancelled:'已取消'};
export const CLAIMS={claimed_complete:'申报已完成',partial:'部分完成',blocked:'受阻',unknown:'结果未确认'};
