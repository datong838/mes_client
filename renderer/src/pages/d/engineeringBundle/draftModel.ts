// @ts-nocheck — 视觉稿移植
// Local, synthetic draft editing only. No approval, formal engineering or inventory effects.
// 工序类型字典：由真实 operation_type（86 条，code=00 铝挤 / 37 时效 …）在页面加载后注册进来，
// 键 = 工序代码。注册前保持空对象——不再放 DEMO-OP-* 假类型（F24，2026-12-12）。
export const operations = {};
export function registerOperations(list){
  for(const k of Object.keys(operations)) delete operations[k];
  for(const o of list||[]){
    if(!o||!o.code) continue;
    operations[o.code]={id:o.id,version:'1',name:o.name||o.code,subcontractEligible:false,profile:null};
  }
  return operations;
}
// 把真实路线灌进尚未编辑过的草稿态：工序链来自 route_step（step_no 顺序、前道=上一道），
// 工时/温度本库无真值 → 留空待填；良率保留源值（老库 yieldRate=100 是百分比口径，页面会标「待核对」）。
export function applyRealRoute(state,data){
  if(!data||!data.route||!data.route.steps||!data.route.steps.length) return state;
  if(state.route||state.routeHistory.length||state.stepsChanged) return state;
  const steps=data.route.steps.map((s,i)=>({
    key:'S'+(s.stepNo??i+1),
    op:String(s.operationCode??''),
    predecessors:i?['S'+(data.route.steps[i-1].stepNo??i)]:[],
    minutes:'',
    yield:s.yieldRatio===null||s.yieldRatio===undefined?'':String(s.yieldRatio),
    subcontract:!!s.allowSubcontract,
    temperature:'',
    instruction:'',
    inspection:false,
  }));
  return {...state,routeCode:data.route.code,steps,nextStep:steps.length+1,lines:[]};
}
export const stable = value => value===null||typeof value!=='object'?JSON.stringify(value):Array.isArray(value)?'['+value.map(stable).join(',')+']':'{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+stable(value[k])).join(',')+'}';
export async function contentHash(value){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(stable(value))))].map(x=>x.toString(16).padStart(2,'0')).join('');}
export function decimal(value,{positive=false,max=99999999999999n,ratio=false}={}){
  if(typeof value!=='string'||!/^(?:0|[1-9][0-9]*)(?:\.[0-9]{1,6})?$/.test(value))return null;
  const [a,b='']=value.split('.');if(BigInt(a)>max)return null;const n=BigInt(a)*1000000n+BigInt(b.padEnd(6,'0'));
  return positive&&n===0n||ratio&&n>1000000n?null:n;
}
const ref=(id,expectedVersion)=>({id,expectedVersion});
const firstOp=()=>Object.keys(operations).sort()[0]||'00';
const opTemp=code=>(operations[code]?.name||'').includes('时效')?'180':'480';
export const step=(key,op=firstOp(),predecessors=[])=>{const code=operations[op]?op:firstOp();return {key,op:code,predecessors,minutes:'30',yield:'0.98',subcontract:false,temperature:opTemp(code),instruction:'按固定工艺卡检查',inspection:true};};
export function initialDrafts(){const ops=Object.keys(operations).sort();const a=ops[0]||'00',b=ops.find(k=>k!==a)||a;return {tab:'route',nextStep:3,nextLine:2,routeCode:'MY-ROUTE-027',specKind:'formal',steps:[step('S1',a),step('S2',b,['S1'])],route:null,routeHead:null,routeHistory:[],bom:null,bomHead:null,bomHistory:[],basis:'1',lines:[{key:'L1',step:'S1',material:'billet',kind:'fixed',quantity:'9.3',scrap:'0.02',component:'terminal_input',formulaBasis:'per_basis'}],businessDate:'2026-10-26',reason:'编制本单的路线与用料草稿',read:false,access:'allowed',source:'current',message:'',error:'',busy:false};}
export function routePayload(s){return {schemaVersion:'engineering.route.profile.1',routeCode:s.routeCode,...(s.specKind==='formal'?{specRevision:ref('DEMO-SPEC-R7','7')}:{specDraft:ref('DEMO-SPEC-DRAFT-T2','2')}),draftPolicyRevisionId:'DEMO-ENGINEERING-DRAFT-POLICY-R3',steps:s.steps.map(x=>{const op=operations[x.op]||{id:x.op,version:'1',profile:null};return {clientLineKey:x.key,operationType:ref(op.id,op.version),predecessorKeys:[...x.predecessors],standardMinutes:x.minutes,yieldRatio:x.yield,allowSubcontract:x.subcontract,parameterProfileRevisionId:op.profile,parameters:[{definitionId:'DEMO-PARAM-TEMPERATURE',definitionRevisionId:'DEMO-PARAM-TEMPERATURE-R4',valueKind:'numeric',numberValue:x.temperature,uomId:'DEMO-UOM-CELSIUS'},{definitionId:'DEMO-PARAM-INSTRUCTION',definitionRevisionId:'DEMO-PARAM-INSTRUCTION-R2',valueKind:'text',textValue:x.instruction},{definitionId:'DEMO-PARAM-INSPECTION',definitionRevisionId:'DEMO-PARAM-INSPECTION-R2',valueKind:'boolean',booleanValue:x.inspection}]}})};}
export function bomPayload(s){return {schemaVersion:'engineering.bom.program-bound.1',routeDraft:ref(s.route.id,s.route.version),quantityBasis:{basisQuantity:s.basis,basisUom:ref('DEMO-UOM-PIECE','3')},quantityPolicyRevisionId:'DEMO-BOM-QUANTITY-POLICY-R2',draftPolicyRevisionId:'DEMO-ENGINEERING-DRAFT-POLICY-R3',lines:s.lines.map(x=>({clientLineKey:x.key,routeStepKey:x.step,materialItem:ref(x.material==='billet'?'DEMO-ITEM-BILLET':'DEMO-ITEM-PACKAGING','5'),uom:ref(x.material==='billet'?'DEMO-UOM-KG':'DEMO-UOM-PIECE','3'),quantityKind:x.kind,scrapRatio:x.scrap,...(x.kind==='fixed'?{fixedQuantity:x.quantity}:{formulaRevision:ref('DEMO-FORMULA-BILLET-R4','4'),formulaProgram:{id:'DEMO-PROGRAM-BILLET-R4',programDigest:'a'.repeat(64),formulaContentDigest:'b'.repeat(64)},formulaBindingContractCode:'formula.binding.2',formulaOutputBasis:x.formulaBasis}),componentResolution:x.component==='terminal_input'?{kind:'terminal_input',terminalPolicyRevisionId:'DEMO-TERMINAL-INPUT-POLICY-R2'}:{kind:'fixed_child_bom',childBomRevision:ref('DEMO-CHILD-BOM-PACK-R3','3'),childContentDigest:'c'.repeat(64),selectionPolicyRevisionId:'DEMO-CHILD-SELECTION-R2',conversionPolicyRevisionId:'DEMO-CHILD-CONVERSION-R2'}}))};}
export function validateDraft(s,kind,revise=false){
 if(s.access!=='allowed')return '当前没有编制权限，请联系工程权限管理员；以前看过资料不代表现在能保存。';
 if(s.source!=='current')return '规格或引用资料有变化，请重新取得当前资料并核对，不能覆盖别人修改的内容。';
 if(!s.read)return '请先核对当前规格、工序和参数原版，再确认本次保存范围。';
 const date=new Date(s.businessDate+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(s.businessDate)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==s.businessDate)return '业务日期无效，请填写实际日历日期。';
 if(!s.reason.trim()||s.reason.length>2000)return '请填写本次编制原因，最多2000字。';
 const draft=s[kind];if(revise&&(!draft||s[kind+'Head']!==draft.version))return '原草稿已变化或不存在，请先核对当前版本。';
 if(revise&&(!/^[1-9][0-9]*$/.test(draft.version)||BigInt(draft.version)>=9223372036854775807n))return '草稿版本无效或已到上限，不能回绕覆盖历史。';
 if(!revise&&draft)return '本事项已有草稿，请保存完整修订，保留原版本。';
 if(kind==='route'){
  if(!s.routeCode.trim()||s.routeCode.length>64)return '路线编码须为1至64个字符。';
  if(!['formal','draft'].includes(s.specKind))return '请选择实际正式规格或规格草稿，不能两种同时引用。';
  if(!s.steps.length||s.steps.length>500)return '路线需要1至500道工序。';
  const keys=s.steps.map(x=>x.key);if(new Set(keys).size!==keys.length||keys.some(x=>!x.trim()||x.length>128))return '工序编号不能重复或为空，每个最多128个字符。';
  for(const x of s.steps){if(typeof x.subcontract!=='boolean')return '委外选项必须明确选择是或否，不能用文字冒布尔值。';if(!operations[x.op])return '工序类型或参数配置未准用，请先核对已发布原版。';if(x.subcontract&&!operations[x.op].subcontractEligible)return '本例该工序没有可委外的准用依据，请先由工序管理人员核准；勾选不能代替资格。';if(x.predecessors.some(p=>!keys.includes(p)||p===x.key)||new Set(x.predecessors).size!==x.predecessors.length)return '前道工序须来自本路线，不能指向自己或重复选择。';if(decimal(x.minutes)===null||decimal(x.yield,{ratio:true})===null)return '工时须非负，良率须在0至1之间，最多保留6位小数。';if(decimal(x.temperature)===null||!x.instruction.trim()||x.instruction.length>2000||typeof x.inspection!=='boolean')return '请核对温度单位、作业说明及检查选项，不能混用参数类型。';}
  const pending=new Map(s.steps.map(x=>[x.key,new Set(x.predecessors)]));while(pending.size){const ready=[...pending].filter(([,v])=>!v.size).map(([k])=>k);if(!ready.length)return '工序前后关系形成了循环，请调整连线；生产路线不能绕回原工序。';ready.forEach(k=>pending.delete(k));for(const v of pending.values())ready.forEach(k=>v.delete(k));}
 }else{
  if(!s.route||s.routeHead!==s.route.version)return '请先保存并核对当前路线草稿，再编制对应的用料清单。';
  if(stable(s.route.content)!==stable(routePayload(s)))return '路线有尚未保存的修改，请先保存路线，再核对用料对应工序。';
  if(decimal(s.basis,{positive:true})===null)return '基准产量须大于0，最多保留6位小数。';
  if(!s.lines.length||s.lines.length>500||new Set(s.lines.map(x=>x.key)).size!==s.lines.length)return '用料行需要1至500行，行编号不能重复。';
  for(const x of s.lines){if(!x.key.trim()||x.key.length>128||!s.steps.some(t=>t.key===x.step))return '请核对用料行编号及其对应的本路线工序。';if(!['billet','packaging'].includes(x.material)||!['fixed','formula'].includes(x.kind))return '请选择已准用物料及固定量或公式量。';if(decimal(x.scrap,{ratio:true})===null||x.kind==='fixed'&&decimal(x.quantity,{positive:true})===null)return '固定用量须大于0，损耗率须在0至1之间，最多6位小数。';if(x.kind==='formula'&&(x.material!=='billet'||!['per_basis','per_execution'].includes(x.formulaBasis)))return '本例已发布公式仅准用于铝棒千克用量；其他用途需有对应的公式与程序。';if(!['terminal_input','fixed_child_bom'].includes(x.component)||x.component==='fixed_child_bom'&&x.material!=='packaging')return '本例子清单仅对应包装物料；铝棒沿固定的末级投入政策。';}
 }
 return '';
}
export async function saveDraft(s,kind,revise=false){const error=validateDraft(s,kind,revise);if(error)return {...s,error,message:''};const content=kind==='route'?routePayload(s):bomPayload(s),digest=await contentHash(content),old=s[kind],version=revise?String(BigInt(old.version)+1n):'1',id=old?.id||'DEMO-'+kind.toUpperCase()+'-DRAFT-027',revision=id+'-T'+version,result={draftId:id,draftVersion:version,state:'draft',draftRevisionId:revision,contentDigest:digest,...(kind==='route'?{maximumClientLineKeyLength:128,contentContractCode:'engineering.route.profile.1'}:{bodyContractCode:'engineering.bom.program-bound.1',bomStructureKind:'fixed_nested'})};const business={businessDate:s.businessDate,reason:s.reason,payload:{...content,...(revise?{draft:ref(id,old.version),contentDigest:digest}:{})}};return {...s,[kind]:{id,version,revision,content,digest},[kind+'Head']:version,[kind+'History']:[...s[kind+'History'],{command:'engineering.'+kind+'.'+(revise?'reviseDraft':'createDraft'),business,result}],read:false,error:'',message:(kind==='route'?'路线':'用料清单')+'草稿第'+version+'版已保存；没有发布正式工程版本，也没有批准、发料或开工。'};}
