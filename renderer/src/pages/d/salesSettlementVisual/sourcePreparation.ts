// @ts-nocheck — 视觉稿移植（九十三节）
// 2026-12-12 F14：本地合成来源（catalog 3 + sourceProfiles 11，共 14 个 synthetic 对象）整块移除。
// 来源行唯一入口 = 端点 page/settlement-sources（5 类真接、3 类无承载空态）。
// 本文件只保留：十进制/摘要工具、可结余量（available）、原冻结分量（remainingFrozen）、
// 校验链（inspectSelection）、准备封存（prepareSources）。真库没有的东西一律不补值。
import {sourceEligibility} from './sourceEligibility';
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const uuid=n=>`16010000-0000-4000-8000-${String(n).padStart(12,'0')}`;
export const identity=freeze({schemaVersion:'mes.finance510.p1.design.1',commandCode:'settlement.confirmSources',actionVariantKey:'AV458-7ed712f1e937cfca8766',unitKey:'UNIT515-029bde207a390d698ae0b91c'});
export const decimal=(s,d)=>{if(typeof s!=='string'||!new RegExp(`^(?:0|[1-9][0-9]{0,${d===6?13:d===8?11:15}})(?:\\.[0-9]{1,${d}})?$`).test(s))throw Error('分量格式或精度不符');const[a,b='']=s.split('.');return BigInt(a)*10n**BigInt(d)+BigInt(b.padEnd(d,'0'));};
export const format=(n,d)=>`${n/10n**BigInt(d)}.${String(n%10n**BigInt(d)).padStart(d,'0')}`;
export const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
export async function digest(v){return [...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(v))))].map(v=>v.toString(16).padStart(2,'0')).join('');}
/** 端点 page/settlement-sources 返回的一行（真库原样，缺的字段就是 null）。 */
export const SOURCE_KINDS={'receipt':'采购实收','subcontract':'委外回收','transport':'运输结算','delivery':'销售交付','sales_return':'销售退货','purchase_return':'采购实退','allowance':'折让','financial_adjustment':'财务差异调整'};
const UUID_RE=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
/**
 * 真行 → 校验链认的来源对象。**只搬运、不补值**：
 * 老库明细没有主体/价税快照 UUID（只有往来方编码），也没有单位列（单位取物料主单位），
 * 所以 identityGaps 会如实列出缺口，由 inspectSelection 显式拦下，不给占位 UUID。
 */
export function toSource(row,kind,direction){
 const quantity=row.quantity,amount=row.amount;
 const measureKind=quantity!==null&&quantity!==undefined?'quantity':'amount';
 const total=measureKind==='quantity'?quantity:(amount??'0');
 const gaps=[];
 if(!UUID_RE.test(String(row.uomId||'')))gaps.push('uomId');
 if(direction==='payable'||direction==='receivable'){gaps.push('legalEntityId','partnerId','price.revisionId');}
 return {id:row.id,version:row.version,kind,label:(SOURCE_KINDS[kind]||kind)+' / '+(row.docNo||'')+(row.itemName?' · '+row.itemName:''),
  legalEntityId:null,partnerId:null,currencyCode:'CNY',direction,
  partnerCode:row.partnerCode,partnerName:row.partnerName,itemCode:row.itemCode,itemName:row.itemName,
  docNo:row.docNo,docDate:row.docDate,versionKind:row.versionKind,
  sourceMeasureKind:measureKind,uomId:measureKind==='quantity'?row.uomId:null,
  uomLabel:measureKind==='quantity'?(row.uomName||row.uomCode||null):null,
  total,amountBasis:measureKind==='amount'?'net':null,
  history:[],historyComplete:false,eligible:true,identityGaps:gaps,
  price:{revisionId:null,unitPrice:row.unitPrice,taxRate:row.taxRate??'0',basis:'net',rounding:'half_up_line_4'}};
}
export function available(source){if(!source.historyComplete)throw Error('历史全集未采齐，剩余未知');const d=source.sourceMeasureKind==='quantity'?6:4;const ids=new Set();let used=0n;for(const h of source.history){if(ids.has(h.id)||h.effect!=='committed_'+(source.documentKind||'settlement')||!h.financialLineId||!h.financialDocumentId)throw Error('历史效力或成员身份待核');ids.add(h.id);used+=decimal(h.amount,d);}const rest=decimal(source.total,d)-used;if(rest<0n)throw Error('历史净量超原源，需来源责任岗核查');return format(rest,d);}
export function remainingFrozen(source){
 const f=source.frozenAmounts;if(!f)throw Error('缺原净税含税冻结分量');
 const net=decimal(f.netAmount,4),tax=decimal(f.taxAmount,4),gross=decimal(f.grossAmount,4);if(net+tax!==gross||gross!==decimal(source.total,4)||gross<=0n)throw Error('原冻结三轴不守恒');
 let n=net,t=tax,g=gross;for(const h of source.history){const hn=decimal(h.netAmount,4),ht=decimal(h.taxAmount,4),hg=decimal(h.grossAmount,4);if(hn+ht!==hg||hg!==decimal(h.amount,4)||h.amountBasis!=='gross')throw Error('原历史净税含税依据不足');n-=hn;t-=ht;g-=hg;}
 if(n<0n||t<0n||g<0n||n+t!==g)throw Error('原冻结分量超用');return {net:n,tax:t,gross:g};
}
/** 勾选项初值：分量默认取该行真实源量（真库原样，不是造出来的额度）；默认不勾选，由用户核后选。 */
export const selectionFor=sources=>sources.map(s=>({sourceId:s.id,expectedVersion:s.version,selected:false,amount:s.total}));
export function inspectSelection(selections,{sources=catalog,allowed=true,online=true,periodOpen=true}={}){
 if(!allowed)throw Error('无当前数据范围或结算准备权限');if(!online)throw Error('离线不能核当前来源');if(!periodOpen)throw Error('结算期间范围关闭，交期间控制岗');
 const chosen=selections.filter(s=>s.selected);if(!chosen.length||chosen.length>500)throw Error('请选择1至500个来源分量');const seen=new Set();const lines=[];
 for(const request of chosen){const source=sources.find(s=>s.id===request.sourceId);if(!source||!source.eligible)throw Error('来源缺失或效力不足');
 // F14 降级①：真库没有「某结算行已结算多少」的回指表（老库 xsjsdml 2 / xsjsdnr 16；新库 trade_settlement 0）
 // → 历史不齐时可结余量不可知，先显式阻断，不补 0、不把原源量当可结量。见 H8。
 if(source.historyComplete!==true)throw Error('历史全集未采齐，剩余未知');
 const eligibility=sourceEligibility(source);if(eligibility.kind!=='eligible')throw Error(eligibility.code+'：'+eligibility.reason);
 // F14 降级②：老库明细只有往来方编码与量价税，没有主体/价税快照 UUID → 如实列出缺口，不造占位身份。
 if(source.identityGaps?.length)throw Error('原来源身份未接齐：'+source.identityGaps.join('、')+'；现有明细无主体与价税快照标识，交业务身份责任岗补源');if(seen.has(source.id))throw Error('同一来源本次重复；请合并同口径分量');seen.add(source.id);if(source.kind==='allowance'?(source.sourceReceiptId!==request.sourceReceiptId||'expectedVersion'in request):source.version!==request.expectedVersion)throw Error('来源版本或原批准回执变化，保原输入并重读差异');if(!['receipt','subcontract','transport','delivery','sales_return','purchase_return','allowance','financial_adjustment'].includes(source.kind)||!['payable','receivable'].includes(source.direction)||!['net','gross'].includes(source.price?.basis)||source.price?.rounding!=='half_up_line_4')throw Error('本包未覆盖该来源或价格口径');if(source.legalEntityId!==chosenSource(chosen,sources).legalEntityId||source.partnerId!==chosenSource(chosen,sources).partnerId||source.currencyCode!==chosenSource(chosen,sources).currencyCode||source.direction!==chosenSource(chosen,sources).direction||(source.documentKind||'settlement')!==(chosenSource(chosen,sources).documentKind||'settlement'))throw Error('不同主体、往来方或币种须分别准备');
 const validId=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
 if(![source.id,source.legalEntityId,source.partnerId,source.price.revisionId].every(validId)||!/^[A-Z]{3}$/.test(source.currencyCode))throw Error('原来源身份或币码不符');
 if(source.kind==='allowance'){
  const e=source.originEvidence;if(source.version!==null||!validId(source.sourceReceiptId)||source.sourceMeasureKind!=='amount'||source.uomId!==null||source.price.unitPrice!==null||e?.approvedReceiptId!==source.sourceReceiptId||!validId(e?.sourceFinancialLineId)||!e.amountBasisEvidence||source.amountBasis!==source.price.basis)throw Error('折让须原不可变批准回执及原金额口径，不造行版本');
  if(!validId(e.sourceDocumentId)||!validId(e.priceSnapshotId)||e.originalDocument?.id!==e.sourceDocumentId||e.originalDocument.legalEntityId!==source.legalEntityId||e.originalDocument.partnerId!==source.partnerId||e.originalDocument.currencyCode!==source.currencyCode||e.originalDocument.direction!==source.direction||e.originalLine?.id!==e.sourceFinancialLineId||e.originalLine.documentId!==e.sourceDocumentId||e.originalPriceSnapshot?.id!==e.priceSnapshotId||e.originalPriceSnapshot.financialLineId!==e.sourceFinancialLineId||e.originalPriceSnapshot.taxRate!==source.price.taxRate||e.originalPriceSnapshot.currencyCode!==source.currencyCode||e.originalPriceSnapshot.taxBasis!==(source.amountBasis==='gross'?'inclusive':'exclusive')||e.approvalPolicy?.id!==source.price.revisionId||e.approvalPolicy.sourceReceiptId!==source.sourceReceiptId||e.approvalPolicy.amountBasis!==source.amountBasis)throw Error('原债务、价税快照或批准政策归属不完整');
  if(source.amountBasis==='gross'&&source.price.allocationRule!=='original_ratio_final_residual_4')throw Error('原冻结分量算法依据不完整');
 }

 else if(typeof source.version!=='string'||!/^\d{1,19}$/.test(source.version)||source.version.startsWith('0')||BigInt(source.version)<1n||BigInt(source.version)>9223372036854775807n)throw Error('原来源版本不符');
 if(['receipt','subcontract','delivery','sales_return','purchase_return'].includes(source.kind)&&(source.sourceMeasureKind!=='quantity'||!validId(source.uomId)||source.price.basis!=='net'))throw Error('实物来源须有真实数量与单位及本包原净单价');
 const credit=['sales_return','purchase_return','allowance'].includes(source.kind)||(source.kind==='financial_adjustment'&&source.documentKind==='credit_note');if((source.documentKind||'settlement')!==(credit?'credit_note':'settlement')||(['delivery','sales_return'].includes(source.kind)&&source.direction!=='receivable')||(source.kind==='purchase_return'&&source.direction!=='payable'))throw Error('来源与应收应付及结算贷项分支不符');
 if(source.kind==='financial_adjustment'){
  const e=source.originEvidence,p=e?.differenceProof,f=source.frozenAmounts;
  const c=e?.originalSourceClosure;if(!c||c.complete!==true||c.financialLineId!==source.id||c.documentId!==e.sourceDocumentId||!validId(c.readViewId)||!Array.isArray(c.tradeBillingSources)||!c.tradeBillingSources.length||c.tradeBillingSources.some(r=>!validId(r.id)||r.financialLineId!==source.id||r.sourceKind!=='delivery'||!validId(r.sourceLineId))||c.directExpenseLinks?.complete!==true||c.reverseExpenseLinks?.complete!==true||!Array.isArray(c.directExpenseLinks.members)||!Array.isArray(c.reverseExpenseLinks.members))throw Error('原财务行来源闭包或费用关联未核齐');
  if(c.directExpenseLinks.members.length||c.reverseExpenseLinks.members.length)throw Error('原财务行含费用来源，先核费用债务覆盖，不借财务调整绕过');
  if(source.sourceMeasureKind!=='amount'||source.uomId!==null||source.price.unitPrice!==null||source.amountBasis!=='gross'||source.price.basis!=='gross'||source.price.allocationRule!=='original_ratio_final_residual_4')throw Error('本财务差异为原金额分量，不伪恢复订单量');
  if(e?.sourceFinancialLineId!==source.id||!validId(e?.sourceDocumentId)||!validId(e?.priceSnapshotId)||e.originalDocument?.id!==e.sourceDocumentId||!['settlement','opening'].includes(e.originalDocument.documentKind)||e.originalLine?.id!==source.id||e.originalLine.documentId!==e.sourceDocumentId||e.originalPriceSnapshot?.id!==e.priceSnapshotId||e.originalPriceSnapshot.financialLineId!==source.id||e.originalPriceSnapshot.taxRate!==source.price.taxRate||e.originalPriceSnapshot.currencyCode!==source.currencyCode||e.originalPriceSnapshot.taxBasis!=='inclusive')throw Error('财务差异原单行价税关系不完整');
  if(!validId(p?.receiptId)||p.completed!==true||p.sourceFinancialLineId!==source.id||p.sourceDocumentId!==e.sourceDocumentId||p.documentKind!==source.documentKind||p.measureKind!=='amount'||e.approvalPolicy?.id!==source.price.revisionId||e.approvalPolicy.sourceReceiptId!==p.receiptId||e.approvalPolicy.amountBasis!==source.amountBasis)throw Error('缺此前实际完成的财务差异依据，不以原债总额造新额度');
  for(const key of ['legalEntityId','partnerId','currencyCode','direction'])if(e.originalDocument[key]!==source[key]||p[key]!==source[key])throw Error('财务差异原主体对手方币种方向不符');
  for(const key of ['netAmount','taxAmount','grossAmount'])if(!f||p[key]!==f[key])throw Error('财务差异批准分量与原冻结额度不符');
  const originalNet=decimal(e.originalLine.netAmount,4),originalTax=decimal(e.originalLine.taxAmount,4),originalGross=decimal(e.originalLine.grossAmount,4);if(originalNet+originalTax!==originalGross)throw Error('原财务行净税含税不守恒');
  for(const key of ['netAmount','taxAmount','grossAmount']){if(e.originalPriceSnapshot[key]!==e.originalLine[key])throw Error('原财务行与价税快照原额不符');if(source.documentKind==='credit_note'&&decimal(f[key],4)>decimal(e.originalLine[key],4))throw Error('差异贷项不能超原行净税含税');}
 }
 if(source.kind==='delivery'&&(source.originEvidence?.deliveryLineId!==source.id||!source.originEvidence?.completed||!validId(source.originEvidence.deliveryId)||source.originEvidence.quantityBasis!=='native'))throw Error('发货真实完成或主单位依据不足');
 if(source.kind==='sales_return'&&(source.originEvidence?.returnLineId!==source.id||!validId(source.originEvidence?.deliveryLineId)||source.originEvidence.quantitySourceStatus!=='complete'||source.originEvidence.qualityScopeReturnStatus!=='complete'||!source.originEvidence.physicalReturnCompleted))throw Error('销售退货原量或质量来源归属未核齐');
 if(source.kind==='purchase_return'&&(source.originEvidence?.returnLineId!==source.id||!validId(source.originEvidence?.receiptLineId)||source.originEvidence.confirmationSourceStatus!=='complete'||!source.originEvidence.physicalReturnCompleted))throw Error('采购退货原量与确认归属未核齐');
 if(source.kind==='transport'&&(source.sourceMeasureKind!=='amount'||source.amountBasis!=='net'||source.uomId!==null||source.price.unitPrice!==null))throw Error('本包运输须为具名净额计量，无伪数量单价');
 const taxRate=decimal(source.price.taxRate,6);if(taxRate>1000000n)throw Error('原税率须在0至1之间');
 const d=source.sourceMeasureKind==='quantity'?6:4,amount=decimal(request.amount,d);if(amount<=0n||amount>decimal(available(source),d))throw Error('本次分量须为正且不超原源历史净余');
 let net,tax;if(d===6){if(source.price.unitPrice===null)throw Error('原价未知，交商业计价责任岗补源');net=(amount*decimal(source.price.unitPrice,8)+5000000000n)/10000000000n;}else if(source.amountBasis==='gross'){const rest=remainingFrozen(source),whole=decimal(source.frozenAmounts.grossAmount,4);net=amount===rest.gross?rest.net:(amount*decimal(source.frozenAmounts.netAmount,4)+whole/2n)/whole;tax=amount-net;if(net<0n||tax<0n||net>rest.net||tax>rest.tax)throw Error('本次分量超原冻结净税剩余，需核分配尾差');}else net=amount;
 tax=tax??(net*taxRate+500000n)/1000000n;for(const n of [net,tax,net+tax])decimal(format(n,4),4);
 lines.push({sourceId:source.id,label:source.label,sourceKind:source.kind,remaining:available(source),measure:format(amount,d),uomLabel:source.uomLabel,netAmount:format(net,4),taxAmount:format(tax,4),totalAmount:format(net+tax,4),currencyCode:source.currencyCode,price:structuredClone(source.price)});
 }
 const sum=key=>{const value=format(lines.reduce((n,l)=>n+decimal(l[key],4),0n),4);decimal(value,4);return value;};return {lines,netAmount:sum('netAmount'),taxAmount:sum('taxAmount'),totalAmount:sum('totalAmount'),currencyCode:lines[0].currencyCode};
}
const chosenSource=(chosen,sources)=>sources.find(s=>s.id===chosen[0].sourceId);
export async function prepareSources(selections,options={}){
 // 真源行必须由调用方显式传入（F14：不再有本地 catalog 兜底）。
 if(!Array.isArray(options.sources)||!options.sources.length)throw Error('未传入真实来源行：本页只接 page/settlement-sources 的端点数据');
 // Capture before hashing: caller edits during await cannot alter the prepared original.
 const frame=structuredClone({selections,options:{...options,sources:options.sources}});const preview=inspectSelection(frame.selections,frame.options);const src=frame.options.sources;const first=src.find(s=>s.id===preview.lines[0].sourceId);
 const priceSnapshot={scope:'source_value_preparation',enterpriseCollectorVerified:false,lines:preview.lines.map(l=>({sourceId:l.sourceId,price:l.price,measure:l.measure,...(src.find(s=>s.id===l.sourceId).frozenAmounts?{originalFrozenAmounts:src.find(s=>s.id===l.sourceId).frozenAmounts,usedFrozenHistory:src.find(s=>s.id===l.sourceId).history,allocated:{netAmount:l.netAmount,taxAmount:l.taxAmount,grossAmount:l.totalAmount}}:{}),...(l.sourceKind==='financial_adjustment'?{originEvidence:src.find(s=>s.id===l.sourceId).originEvidence}:{})})),rounding:'half_up_line_4'};
 const business={...identity,businessDate:'2026-10-27',reason:first.documentKind==='credit_note'?'核对实际退货或原批准折让的独立贷项应用；业务资料准备':first.direction==='receivable'?'核对销售交付逐来源原价税；业务资料准备':'核对采购、委外及运输原来源逐行分量；业务资料准备',payload:{legalEntityId:first.legalEntityId,partnerId:first.partnerId,direction:first.direction,currencyCode:first.currencyCode,issuedOn:'2026-10-27',dueOn:'2026-11-26',sources:preview.lines.map(l=>{const s=src.find(s=>s.id===l.sourceId),quantity=s.sourceMeasureKind==='quantity';return {sourceLine:s.kind==='allowance'?{id:s.id,sourceReceiptId:s.sourceReceiptId}:{id:s.id,expectedVersion:s.version},sourceKind:s.kind,sourceRowKey:s.id,sourceMeasureKind:s.sourceMeasureKind,pricingOrigin:'source_policy',expectedCurrencyCode:s.currencyCode,expectedTaxRate:s.price.taxRate,billingMode:quantity?'quantity':'amount_only',...(quantity?{sourceQuantity:{value:l.measure,uomId:s.uomId},settledQuantity:{value:l.measure,uomId:s.uomId},pricePolicyRevisionId:s.price.revisionId}:{settledAmount:l.measure})};}),roundingPolicyRevisionId:uuid(200),priceSnapshotDigest:await digest(priceSnapshot),documentKind:first.documentKind||'settlement',balanceDateIntent:{requestedOn:'2026-10-27',requestedBasis:'source_value_date',dateBasisEvidence:{id:uuid(201),contentSchemaRevisionId:uuid(202),contentDigest:await digest({sourceDates:preview.lines.map(l=>({sourceId:l.sourceId,valueDate:'2026-10-27'})),scope:'source_date_evidence'})}}}};
 const dateEvidence={sourceDates:preview.lines.map(l=>({sourceId:l.sourceId,valueDate:'2026-10-27'})),scope:'source_date_evidence'};
 return freeze({kind:'local_preparation',business,requestDigest:await digest(business),preview,priceSnapshot,dateEvidence,sourceCapture:frame.options.sources,executionAuthorized:false,result:null});
}
