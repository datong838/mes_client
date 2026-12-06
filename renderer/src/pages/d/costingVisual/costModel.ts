// @ts-nocheck — 视觉稿移植（九十三节）
// Fixed synthetic examples, not a cost algorithm or command transport.
export const scenarios={complete:'五源与期初齐备',energy:'能源只有确认物量，尚缺估值',opening:'期初在制原档缺失',watermark:'当前来源水位未读齐',denominator:'有效产出或单位转换证据缺失',zero:'完整来源、已知有效产出为零',closed:'成本scope已关闭／有限重开不准本命令',changed:'来源经济内容已变化，需新计算',masked:'人工计价无当前读取权'};
export const sources=[['材料','5,000.0000','规范正耗用＋用途链＋实际库存估值；别名不再计一份','材料与成本岗'],['人工','2,000.0000','实际劳动与共享更正＋受准分钟计价；工资净应付不替代','劳动归属与成本岗'],['能源','1,000.0000','确认用量→估值→工单归属；费用原子E100贡献40','能源岗'],['委外','1,000.0000','实际接受＋当前计价与归属；采购订单价不替代','委外与成本岗'],['制造费用','1,000.0000','直接剩余与模具净归属；E100模具贡献60，不再叠直接100','费用与成本岗']];
export function decimal(v,d=6){if(!new RegExp('^(?:0|[1-9][0-9]{0,'+(d===6?13:15)+'})(?:\\.[0-9]{1,'+d+'})?$').test(v))return null;const[a,b='']=v.split('.');return BigInt(a)*10n**BigInt(d)+BigInt(b.padEnd(d,'0'));}
export function fmt(n,d=6){const s=10n**BigInt(d),a=n<0n?-n:n;return `${n<0n?'-':''}${(a/s).toLocaleString('en-US')}.${String(a%s).padStart(d,'0')}`;}
export const initial=()=>({tab:'cost',scenario:'complete',reason:'月度工单成本核对',read:false,review:false,versions:[],previews:[],selected:'',expectedHead:{kind:'empty',scopeKeyDigest:'SCOPE-DIGEST-2026-A-202610-PO26'},headRecord:null,headKnown:true,externalGeneration:0,externalHeads:[],pubs:[],message:'',detail:'',pending:null,sequence:0,purposeEpoch:0,purpose:{from:'A',to:'B',quantity:'60',reasonCode:'COST_USE_REVIEW',reason:'核对成本用途归属',read:false,mode:'reassign',original:'',events:[],balances:{A:'100',B:'0',C:'0'}}});
export function applyPurpose(p,intent){const q=decimal(intent.quantity),balances=Object.fromEntries(Object.entries(p.balances).map(([k,v])=>[k,decimal(v)]));let from=intent.from,to=intent.to,original=null;
 if(!q||q<=0n)return {error:'数量必须大于0，最多14位整数、6位小数。'};
 if(!intent.reason.trim()||!intent.reasonCode.trim()||intent.reasonCode.length>64)return {error:'请填写办理原因及不超过64字符的原因码。'};
 if(intent.mode==='reverse'){
  original=p.events.find(e=>e.id===intent.original&&e.kind==='reassign');if(!original)return {error:'请选择原正用途事件；反向事件不能再次作为原事件。'};
  const used=p.events.filter(e=>e.original===original.id).reduce((n,e)=>n+decimal(e.quantity),0n);
  if(q>decimal(original.quantity)-used)return {error:'超过原正事件尚可反向量，不能凭当前持有量铸造额度。'};from=original.to;to=original.from;
 }
 if(from===to)return {error:'来源与目标报告必须不同。'};
 if(q>balances[from])return {error:`${from}当前仅持有${fmt(balances[from])} kg；原事件有余量也不能透支当前持有人。`};
 balances[from]-=q;balances[to]+=q;
 if(Object.values(balances).some(n=>n<0n)||Object.values(balances).reduce((a,b)=>a+b,0n)!==100000000n)return {error:'用途链守恒不成立，保留原事实并交成本岗核查。'};
 const event={id:`USE-2026-${p.events.length+1}`,kind:intent.mode==='reverse'?'reverse_reassign':'reassign',original:original?.id||null,from,to,quantity:intent.quantity,reason:intent.reason,reasonCode:intent.reasonCode};
 return {purpose:{...p,events:[...p.events,event],balances:Object.fromEntries(Object.entries(balances).map(([k,v])=>[k,fmt(v).replaceAll(',','')])),read:false},event};
}
// Representative CAS summaries. Alias IDs/digests are not complete DocRefs or runnable B/R.
export const identities={
 calculate:{command:'cost.calculateDraft',av:'AV458-3ba971997b614871eb20',unit:'UNIT515-2bf9e7c75136684945102a2e'},
 publish:{command:'cost.publishApproved',av:'AV458-b14135a1b37c324258be',unit:'UNIT515-bb234b7d0768d9ce71969a13'},
 reassign:{command:'material.reassignUseCost',av:'AV460-4601dd056d39287f80e3',unit:'UNIT515-6f584df752339bbbd5870148'},
 reverse:{command:'material.reverseUseCostReallocation',av:'AV460-b3b6b55eaf5c20147d80',unit:'UNIT515-dff45493f6313a914c3e0055'}
};
export const headSummary=r=>r?{kind:'current',scopeId:r.scopeId,scopeExpectedVersion:r.scopeVersion,publicationId:r.id,costCalculationId:r.calculation,resultDigest:r.digest}:{kind:'empty',scopeKeyDigest:'SCOPE-DIGEST-2026-A-202610-PO26'};
export const sameHead=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const headText=r=>r.kind==='empty'?'kind=empty · 已知完整空槽':`kind=current · ${r.publicationId} / ${r.costCalculationId} / ${r.scopeId}版${r.scopeExpectedVersion} / 结果摘要${r.resultDigest}`;
export function publicationFor(state,version){
 if(!state.headKnown)return {error:'当前head原件未读齐；不能按空槽或只按版本号发布。'};
 const record={id:`PUB-2026-${state.pubs.length+1}`,calculation:version.id,result:version.result,digest:version.digest,scopeId:state.headRecord?.scopeId||'SCOPE-ROW-2026-A-PO26',scopeVersion:String(BigInt(state.headRecord?.scopeVersion||'0')+1n),previous:state.headRecord?.id||null};
 return {record};
}
export function externalHeadFixture(generation,previous){return {id:`PUB-EXTERNAL-2026-${generation}`,calculation:`CALC-EXTERNAL-2026-${generation}`,result:`RESULT-DOC-EXTERNAL-2026-${generation}`,digest:`EXTERNAL-RESULT-DIGEST-2026-${generation}`,scopeId:'SCOPE-ROW-2026-A-PO26',scopeVersion:String(100+generation),previous:previous?.id||null};}
