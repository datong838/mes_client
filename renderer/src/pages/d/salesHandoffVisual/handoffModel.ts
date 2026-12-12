// @ts-nocheck — 视觉稿移植（九十三节）
// Independent read-only synthetic snapshots. No write payloads, mutable business facts or network.
export const FIELD_DEFS = [
 ['F426-402ddc0a8c17','订单余量动作','sales_order_action','action_kind'],
 ['F426-a374ec3d71be','该动作的原回执','sales_order_action','receipt_id'],
 ['F426-b35bf5607aad','发生事实的核实程度','physical_occurrence_case','assurance_state'],
 ['F426-b2a96a8d6422','实际效果的入账情况','physical_occurrence_case','posting_state'],
 ['F426-7df5bc579bda','原真实效果类别','physical_application','effect_kind'],
 ['F426-531bf843f5a4','实际发货的库存来源','physical_application','delivery_inventory_effect'],
].map(([id,label,table,column])=>({id,label,table,column}));
export const CASES = [
 ['normal','分批交付与余量关闭','核两批承诺、关闭与重开，普通退回不减已履约。'],
 ['zero','履约余量确为零','完整同截点原件已齐，真零仍与未知、无权分开。'],
 ['quality','质量与客户工程待接力','内部工程已发布，客户确认和质量用途仍分别待核。'],
 ['occurred','货已发出，入账未齐','实物发生已核实，仍须按原案件核账，不再发一次货。'],
 ['custody','在手发货与混合来源','在手来源没有新库存扣账，不代表没有发货。'],
 ['legacy','历史发运来源分类为空','保旧版原解释；不把空值猜成未知或在手发货。'],
 ['incomplete','来源晚到与量纲不齐','缺发货分量或混合单位时，不计算总剩余。'],
 ['unknown','原尝试结果未知','保留原请求号和原案件，只读原回执，不改键重发。'],
 ['restricted','财务原件受限','只展示已授权阻断摘要，原金额和客户原文不进入本页。'],
].map(([id,label,note])=>({id,label,note}));
export const NODES = [
 {id:'customer',name:'客户工程确认',group:'engineering',col:0,row:0,owner:'客户工程 · 方琳',route:'#customer-engineering',next:'核客户原确认、适用范围与当前阻断。'},
 {id:'engineering',name:'工程发布',group:'engineering',col:1,row:0,owner:'工程 · 陈博',route:'#engineering-bundle',next:'核正式工程包及所采用规格、路线和物料清单。'},
 {id:'quality',name:'质量限制与用途',group:'quality',col:2,row:0,owner:'质量 · 周敏',route:'#quality',next:'核隔离范围、原判定与用途准入；不由跟单放行。'},
 {id:'settlement',name:'结算与开票',group:'finance',col:3,row:0,owner:'财务 · 刘洁',route:'#sales-settlement',next:'分别核可结算分量、客户商业依据和发票，不代收付款。'},
 {id:'order',name:'订单与承诺批次',group:'sales',col:0,row:1,owner:'跟单 · 王芸',route:'#sales-orders',next:'核当前承诺版本、批次与已履约/关闭分量。'},
 {id:'planning',name:'计划与材料齐套',group:'planning',col:1,row:1,owner:'计划 · 李峰',route:'#planning',next:'核计划依据与独立材料/资源条件；计划不是现场开工。'},
 {id:'production',name:'现场执行与报工',group:'production',col:2,row:1,owner:'车间 · 赵强',route:'#production',next:'核真实执行和报工，完工不能代质量或出库。'},
 {id:'delivery',name:'实际发运与入账',group:'logistics',col:3,row:1,owner:'仓储 · 孙萍',route:'#shipping',next:'核实际发运、库存/在手来源与原入账，不重复出货。'},
 {id:'material',name:'材料与可用物量',group:'planning',col:0,row:2,owner:'材料 · 吴杰',route:'#inventory',next:'核实际可用量、领用与保管；预约不等耗用。'},
 {id:'resource',name:'设备与现实占用',group:'planning',col:1,row:2,owner:'设备 · 郑浩',route:'#actual-observation',routeLabel:'现场状态与未清占用',relatedRoute:'#equipment-qualification',relatedRouteLabel:'技术资格与验收',next:'技术资格与现场占用分别核，维修完工不自动可开工。'},
 {id:'handoff',name:'岗位责任接收',group:'sales',col:2,row:2,owner:'跟单 · 王芸',route:null,next:'核责任是否已接受及实际完成证据；本页不能登记交接完成。'},
 {id:'recognition',name:'运输与客户认可',group:'logistics',col:3,row:2,owner:'物流 · 林涛',route:'#transport-delivery',next:'运输回单、客户实收认可与可结算分别留依据。'},
];
export const EDGES = [
 ['customer','order','限定商业可执行范围'],['order','engineering','采用工程要求'],['engineering','planning','提供正式工艺依据'],
 ['material','planning','提供齐套条件'],['resource','planning','提供资源条件'],['order','planning','提供承诺需求'],
 ['planning','production','安排待现场核实'],['quality','production','限制生产用途'],['production','delivery','提供真实产出'],
 ['quality','delivery','限制交付用途'],['delivery','recognition','提供实际物流事实'],['recognition','settlement','提供客户认可依据'],
 ['delivery','settlement','提供实际履约依据'],['delivery','handoff','转交差异责任'],['handoff','order','反馈接收与未完义务'],
].map(([from,to,label],i)=>({id:`relationship-${i+1}`,from,to,label}));
export const GROUPS={all:'全部关系',sales:'订单与接力',engineering:'客户与工程',planning:'计划、材料与资源',quality:'质量',production:'现场执行',logistics:'发运与认可',finance:'结算'};
const uid=n=>`66000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
export const AS_OF='2026-10-26T09:30:00+08:00';
const vis=(value,id)=>({state:'visible',value,sourceIdentity:{id:uid(id)},readViewId:uid(900)});
const absent=(state,reason)=>({state,safeReasonCode:reason});
const cellName=['pause','close','reopen','reported','confirmed','disputed','incomplete','not_requested','pending','partial','materialized','no_post','execution','resource_observation','live_hold','delivery','inventory_txn','stock_debit','custody_only','mixed'];
const cellZh=['暂停','关闭余量','有据重开','已报告，尚未确认','已核实发生','事实存在争议','核实资料未齐','尚未请求入账','待入账','部分效果已入账','已形成实际效果','有据不入账','执行事实','资源观察','现实占用','发货事实','库存事务','库存扣减','在手来源，无新库存扣账','库存与在手混合来源'];
export const ENUM_LABELS=Object.fromEntries(cellName.map((k,i)=>[k,cellZh[i]]));
export function cellText(cell){
 if(cell.state!=='visible')return {masked:'无权查看',unknown:'未知，待核原来源',not_applicable:'不适用',unavailable:'来源暂不可用'}[cell.state]||'未识别状态';
 if(cell.value===null)return '原值为空（保留原版本解释）';
 return ENUM_LABELS[cell.value]||cell.value;
}
function record(id,root,values){const identity={'余量关闭原件':100,'余量重开原件':110,'物理案件原件':200,'实际效果原件':210,'混合来源另一原件':220}[id];return {id,label:id,root,rootIdentity:uid(root==='sales_order_line'?1:2),sourceId:uid(identity),asOf:AS_OF,cells:FIELD_DEFS.map((f,i)=>({field:f.id,...(values[i]===undefined?absent('not_applicable','OTHER_ROOT_OR_NO_SINGLE_SOURCE'):vis(values[i],identity))}))};}
function batch(id,q,shipment,reverse,returnReopen,close,reopen){return{id,name:`承诺批次${id}`,status:'active',unit:'kg',q,shipment,reverse,returnReopen,close,reopen,complete:true,asOf:AS_OF};}
function source(node,status='clear',note='已读到指定原件，仍按各责任域判断可执行条件。'){
 return {node,status,note,owner:NODES.find(n=>n.id===node).owner,record:`主体（未接入）-2026-${node}-01`,asOf:AS_OF,knowledgeCut:'2026-10-26T09:32:00+08:00',completeness:'complete',handoff:'已接受，尚未完成',permission:'summary_and_detail',unit:node==='material'?'kg':null};
}
const clone=o=>JSON.parse(JSON.stringify(o));
function makeSnapshot(id){
 const s={id,company:'主体（未接入）',site:'一厂',customer:'江城门窗',order:'主体（未接入）销售单2026-1026-06',line:'隔热型材 / 第1行',lineId:uid(1),readViewId:uid(900),asOf:AS_OF,knowledgeCut:'2026-10-26T09:32:00+08:00',complete:true,permissionGeneration:'6'.repeat(64),executionAuthorized:false,actionHints:[],note:CASES.find(x=>x.id===id).note,
 batches:[batch('甲',100,45,0,0,20,5),batch('乙',80,10,0,0,0,0)],
 retired:[{id:'旧乙',q:60,unit:'kg',status:'retired',note:'原60 kg批次已退役，保原应用和历史，不计当前承诺。'}],
 ordinaryReturn:10,
 sources:NODES.map(n=>source(n.id)),
 records:[record('余量关闭原件','sales_order_line',['close',uid(301)]),record('余量重开原件','sales_order_line',['reopen',uid(302)]),record('物理案件原件','physical_occurrence_case',[undefined,undefined,'confirmed','materialized']),record('实际效果原件','physical_occurrence_case',[undefined,undefined,undefined,undefined,'delivery','stock_debit'])],
 events:[{at:'2026-10-24T10:00:00+08:00',title:'原承诺采用',detail:'甲100 kg、乙80 kg；各自独立当前批次。'},{at:'2026-10-25T14:00:00+08:00',title:'已实际履约',detail:'甲45 kg、乙10 kg。'},{at:'2026-10-25T16:00:00+08:00',title:'关闭后有据重开',detail:'甲关闭20 kg、受准重开5 kg；净关闭15 kg。'},{at:'2026-10-26T08:00:00+08:00',title:'普通退回报告',detail:'退回10 kg尚无受准退回重开，不恢复旧承诺，不减已履约。'}],
 physical:{shipped:55,posted:55,recognized:45,billable:40,unit:'kg',classification:'stock_debit',inventoryPointer:uid(400),custodySources:[],version:'current122'},
 unavailableReason:null,unknownAttempt:null};
 s.sources.find(x=>x.node==='handoff').note='仓储差异责任已由孙萍接受；尚未收到完成凭据。消息已读不等完成。';
 if(id==='zero'){
  s.batches[0].shipment=85;s.batches[1].shipment=80;Object.assign(s.physical,{shipped:165,posted:165,recognized:165,billable:165});
  s.events.push({at:'2026-10-26T09:15:00+08:00',title:'追加真实履约原件到齐',detail:'甲另40 kg、乙另70 kg；净履约165 kg、净关闭15 kg，当前待履约0 kg。结清款项仍须财务另核。'});
 }
 if(id==='quality'){
  Object.assign(s.sources.find(x=>x.node==='quality'),{status:'blocked',note:'甲批有隔离品20 kg；原判定保留，未获交付用途放行。',record:'主体（未接入）-隔离用途-06'});
  Object.assign(s.sources.find(x=>x.node==='customer'),{status:'blocked',note:'客户新规格确认尚未采用；内部工程发布不替代客户确认。',record:'主体（未接入）-客户确认-06'});
  Object.assign(s.sources.find(x=>x.node==='engineering'),{note:'正式工程包已发布，但不意味着客户已接受。'});
 }
 if(id==='occurred'){
  s.records[2].cells[3]= {field:FIELD_DEFS[3].id,...vis('partial',200)};
  Object.assign(s.physical,{shipped:70,posted:55,recognized:45,billable:40});
  Object.assign(s.sources.find(x=>x.node==='delivery'),{status:'blocked',note:'另15 kg已核实实际发出，尚未全部形成原生效果；沿原案件核账，不再次出货。',record:'主体（未接入）-已发生发运-06'});
  s.events.push({at:'2026-10-26T09:00:00+08:00',title:'已发生待入账',detail:'实际发出另15 kg，事实确信与入账状态分开。'});
 }
 if(id==='custody'){
  s.records[3].cells[5]={field:FIELD_DEFS[5].id,...vis('custody_only',210)};
  s.records.push(record('混合来源另一原件','physical_occurrence_case',[undefined,undefined,undefined,undefined,'delivery','mixed']));
  Object.assign(s.physical,{classification:'custody_only',inventoryPointer:null,custodySources:['主体（未接入）-实际在手来源-06']});
  s.sources.find(x=>x.node==='delivery').note='本件为纯在手来源，有完整保管原件且无新库存事务；另一混合来源原件单列，不合成一个类别。';
 }
 if(id==='legacy'){
  s.records[3].cells[5]={field:FIELD_DEFS[5].id,...vis(null,210)};
  Object.assign(s.physical,{classification:null,version:'legacy121'});
  s.sources.find(x=>x.node==='delivery').note='旧121原分类为空，真实库存事务仍在；按原版本读取，不猜填现代分类。';
 }
 if(id==='incomplete'){
  s.complete=false;s.batches[0].shipment=null;s.batches[0].complete=false;s.batches[1].unit='支';
  s.unavailableReason='甲批缺完整发货分量，乙批以支计量；不跨单位或缺源计算订单总剩余。';
  Object.assign(s.sources.find(x=>x.node==='material'),{status:'unknown',completeness:'partial',note:'缺一条实际材料来源；现有行不是完整集合，不能显示齐套。',asOf:'2026-10-25T16:00:00+08:00'});
  Object.assign(s.sources.find(x=>x.node==='resource'),{status:'unknown',completeness:'unavailable',note:'设备现场占用来源暂不可读；技术资格不替代现场空闲。'});
  s.records[3].cells[4]={field:FIELD_DEFS[4].id,...absent('unavailable','SOURCE_UNAVAILABLE')};
  s.records[3].cells[5]={field:FIELD_DEFS[5].id,...absent('unknown','COMPLETE_SOURCE_MISSING')};
  s.physical={shipped:null,posted:null,recognized:null,billable:null,unit:'kg',classification:null,inventoryPointer:null,custodySources:[],version:'unknown'};
 }
 if(id==='unknown'){
  s.complete=false;s.unknownAttempt={key:'主体（未接入）-原入账尝试-20261026-06',bodySummary:'原案件第3版 / 原效果分量15 kg / 原指定核账依据',result:'未知，尚未读到原完成回执',responsibility:'物理事实核验岗'};
  s.records[2].cells[3]={field:FIELD_DEFS[3].id,...vis('pending',200)};
  s.records[3].cells[4]={field:FIELD_DEFS[4].id,...absent('unknown','ORIGINAL_ATTEMPT_RESULT_UNKNOWN')};
  s.records[3].cells[5]={field:FIELD_DEFS[5].id,...absent('unknown','ORIGINAL_ATTEMPT_RESULT_UNKNOWN')};
  Object.assign(s.sources.find(x=>x.node==='delivery'),{status:'unknown',completeness:'partial',note:'原尝试结果未知；保原请求号查原回执，不换键重做或判失败。'});
 }
 if(id==='restricted'){
  Object.assign(s.sources.find(x=>x.node==='settlement'),{status:'restricted',permission:'safe_summary',record:null,note:'当前岗位获准查看：商业条件未齐，需财务接力。金额、底价与原件均不在本次读取范围。'});
  s.records[0].cells[1]={field:FIELD_DEFS[1].id,...absent('masked','PURPOSE_PERMISSION_REQUIRED')};
 }
 return s;
}
// Only authorised display data exist here. Hidden costs, credit and customer originals are deliberately absent.
const SNAPSHOTS=Object.fromEntries(CASES.map(c=>[c.id,makeSnapshot(c.id)]));
function freeze(o){Object.values(o).forEach(v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v))freeze(v)});return Object.freeze(o);}
freeze(SNAPSHOTS);
export function safeCell(c){
 if(c.state==='visible')return{field:c.field,state:'visible',value:c.value,sourceIdentity:{id:c.sourceIdentity.id},readViewId:c.readViewId};
 return{field:c.field,state:c.state,safeReasonCode:c.safeReasonCode};
}
export function publicSnapshot(input){
 const s={};for(const k of ['id','company','site','customer','order','line','lineId','readViewId','asOf','knowledgeCut','complete','permissionGeneration','executionAuthorized','actionHints','note','batches','retired','ordinaryReturn','events','physical','unavailableReason','unknownAttempt'])s[k]=clone(input[k]);
 s.records=input.records.map(r=>({id:r.id,label:r.label,root:r.root,rootIdentity:r.rootIdentity,sourceId:r.sourceId,asOf:r.asOf,cells:r.cells.map(safeCell)}));
 s.sources=input.sources.map(x=>({node:x.node,status:x.status,note:x.note,owner:x.owner,record:x.permission==='safe_summary'?null:x.record,asOf:x.asOf,knowledgeCut:x.knowledgeCut,completeness:x.completeness,handoff:x.handoff,permission:x.permission,unit:x.unit}));
 return s;
}
export function getSnapshot(id){return typeof id==='string'&&Object.hasOwn(SNAPSHOTS,id)?publicSnapshot(SNAPSHOTS[id]):null;}
export function batchMeasures(b){
 if(b.status!=='active'||!b.complete||[b.q,b.shipment,b.reverse,b.returnReopen,b.close,b.reopen].some(v=>v===null))return {known:false,f:null,c:null,r:null};
 const f=b.shipment-b.reverse-b.returnReopen,c=b.close-b.reopen;
 return {known:true,f,c,r:b.q-f-c};
}
export function totalMeasures(s){
 const bs=s.batches.filter(b=>b.status==='active'), ms=bs.map(batchMeasures);
 if(!s.complete||!bs.length||new Set(bs.map(b=>b.unit)).size!==1||new Set(bs.map(b=>b.asOf)).size!==1||ms.some(m=>!m.known))return {known:false,q:null,f:null,c:null,r:null,reason:s.unavailableReason||'当前完整读取未满足，不能按可见子集算总量。'};
 return {known:true,unit:bs[0].unit,q:bs.reduce((a,b)=>a+b.q,0),f:ms.reduce((a,b)=>a+b.f,0),c:ms.reduce((a,b)=>a+b.c,0),r:ms.reduce((a,b)=>a+b.r,0)};
}
export const STATUS={clear:'当前来源已齐',blocked:'需责任域处理',unknown:'未知或来源未齐',restricted:'仅授权摘要'};
export const initialReading=()=>({scenario:'normal',group:'all',status:'all',query:'',sort:'responsibility',node:'order',record:'余量关闭原件',showRoute:true});
export function readingReducer(s,a){
 if(a.type==='scenario'&&CASES.some(c=>c.id===a.value))return{...s,scenario:a.value,node:'order',record:'余量关闭原件',query:'',status:'all'};
 if(a.type==='group'&&Object.hasOwn(GROUPS,a.value))return{...s,group:a.value};
 if(a.type==='status'&&['all',...Object.keys(STATUS)].includes(a.value))return{...s,status:a.value};
 if(a.type==='query')return{...s,query:String(a.value).slice(0,80)};
 if(a.type==='sort'&&['responsibility','oldest','risk'].includes(a.value))return{...s,sort:a.value};
 if(a.type==='node'&&NODES.some(n=>n.id===a.value))return{...s,node:a.value};
 if(a.type==='record')return{...s,record:String(a.value)};
 if(a.type==='route')return{...s,showRoute:!s.showRoute};
 if(a.type==='reset')return{...initialReading(),scenario:s.scenario};
 return s;
}
export function visibleSources(s,r){
 const ns=Object.fromEntries(NODES.map(n=>[n.id,n]));
 const rows=s.sources.filter(x=>(r.group==='all'||ns[x.node].group===r.group)&&(r.status==='all'||x.status===r.status)&&[ns[x.node].name,x.owner,x.note,x.record||''].join(' ').includes(r.query));
 const rank={blocked:0,unknown:1,restricted:2,clear:3};
 return rows.slice().sort((a,b)=>r.sort==='oldest'?a.asOf.localeCompare(b.asOf):r.sort==='risk'?rank[a.status]-rank[b.status]:a.owner.localeCompare(b.owner,'zh'));
}
export function graphView(s,r){
 const matching=new Set(visibleSources(s,r).map(x=>x.node));
 return {nodes:NODES.map(n=>({...n,matched:matching.has(n.id)})),edges:EDGES.map(e=>({...e,matched:matching.has(e.from)&&matching.has(e.to)}))};
}
export function safeTarget(s,node){const source=s.sources.find(x=>x.node===node.id);return source?.permission==='summary_and_detail'?node.route:null;}
