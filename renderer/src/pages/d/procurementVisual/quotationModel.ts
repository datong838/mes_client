// @ts-nocheck — 视觉稿移植（八十六节）
import { sha256 } from '../../../components/visualShared/localDigest';
// Independent Q4 teaching material. These IDs describe local observations, not issued roles or approvals.
const quoteOriginalPackages = new Map();
const quoteOwners = new Map();
const quoteOperationCache = new WeakMap();
const id = n => `a4020000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const clone = x => JSON.parse(JSON.stringify(x));
const canonical = x => Array.isArray(x) ? `[${x.map(canonical).join(',')}]` : x && typeof x === 'object' ? `{${Object.keys(x).sort().map(k => `${JSON.stringify(k)}:${canonical(x[k])}`).join(',')}}` : JSON.stringify(x);
export const quotationDigest = x => sha256(canonical(x));
export const quoteIdentity = {
  register: { unit: 'UNIT515-5469f967985311c5770dfc04', av: 'AV458-61e144953de60255d656', command: 'supplier.registerQuotation' },
  append: { unit: 'UNIT515-15eb174aa436910c86e8735e', av: 'AV458-3ec4771a8deb5d90552d', command: 'supplier.appendQuotationRevision' },
  review: { unit: 'UNIT515-ffdd797c04e40e07f5edfbc1', av: 'AV458-7fd35546dcdbb9ec5a61', command: 'supplier.reviewQuotation' },
  revoke: { unit: 'UNIT515-0eaea418af289d85dfd674b5', av: 'AV458-3a8c02200c742c710a6b', command: 'supplier.revokeQuotation' },
};
export const quoteMaterial = {
  legalEntityId: id(1), siteId: id(2), supplierId: id(3), itemId: id(4), kg: id(5), piece: id(6), policyId: id(7), pricePolicy: id(8), roundingPolicy: id(9), commercialPolicy: id(10),
  supplierName: '业务资料供方 · 来价核对',
  original: { label: 'Q4-SYN-QUOTE-ORIGINAL-01.txt', bytes: 'Q4本地来价原件\n供方参考号 SYN-20261027-01\n6063铝棒，生产用途，按采购行数量分档，kg计价，CNY，含税13%。\n100≤量<500：18.5000；500≤量<1000：18.2000。\n有效窗[2026-10-27T08:00:00+08:00,2026-11-01T00:00:00+08:00)。\n用于原型核对，不是供应商真实承诺、批准或报价许可。\n', documentId: id(20), documentRevisionId: id(21), observedLifecycleVersion: '9007199254740993' },
  terms: { label: 'Q4-SYN-QUOTE-TERMS-01.json', schemaRevisionId: id(30), documentRevisionId: id(31), body: { provenance: 'Q4 independent synthetic terms, not an issued commercial contract', payment: '待合同岗确认', freight: '待供方明确', currency: 'CNY', taxBasis: 'inclusive', taxRate: '0.130000', scopeInterpretation: { purpose:'production', tierBasis:'order_line_quantity', sourceLine:'各指定原件第3行，逐档数量与价格见第4行' } } },
};
export const quoteEvents = [
  { key:'Q4-SYN-EVENT-20261027-01', reference:'SYN-20261027-01', receivedAt:'2026-10-27T09:00:00.000001+08:00', original:quoteMaterial.original, prices:['18.5000','18.2000'] },
  { key:'Q4-SYN-EVENT-20261027-02', reference:'SYN-20261027-02', receivedAt:'2026-10-27T10:00:00.000002+08:00', original:{ ...quoteMaterial.original, label:'Q4-SYN-QUOTE-ORIGINAL-02.txt', documentId:id(22), documentRevisionId:id(23), observedLifecycleVersion:'1', bytes:'Q4本地追加来价原件\n供方参考号 SYN-20261027-02\n6063铝棒，生产用途，按采购行数量分档，kg计价，CNY，含税13%。\n100≤量<500：18.3000；500≤量<1000：18.1000。\n有效窗[2026-10-27T08:00:00+08:00,2026-11-01T00:00:00+08:00)。\n用于原型核对，不是供应商真实承诺、批准或报价许可。\n' }, prices:['18.3000','18.1000'] },
];
export function quoteOriginal(s) { return quoteEvents.find(x => x.key === s?.sourceEventKey)?.original || quoteMaterial.original; }
export function loadQuoteEvent(s, key) {
  if (s.pending) return s;
  const event = quoteEvents.find(x => x.key === key); if (!event) return s;
  return { ...s, sourceEventKey:event.key, supplierReference:event.reference, receivedAt:event.receivedAt, scopes:[ { ...scopeLine(1), unitPrice:event.prices[0], sourceLocator:event.original.label+' 第4行，第1价档' }, { ...scopeLine(2), minQuantity:'500.000000',maxQuantity:'1000.000000',unitPrice:event.prices[1],sourceLocator:event.original.label+' 第4行，第2价档' } ], nextScope:3, notice:'已明确选用该当前来源事件作为本次编制起点；历史候选保留。' };
}
export function ordinaryReference(s) {
  const o = quoteOriginal(s);
  return { documentRevisionId: o.documentRevisionId, documentId: o.documentId, observedLifecycleVersion: o.observedLifecycleVersion, sha256: sha256(o.bytes), byteSize: String(new TextEncoder().encode(o.bytes).length) };
}
export function termsReference() { const t = quoteMaterial.terms; return { schemaRevisionId: t.schemaRevisionId, documentRevisionId: t.documentRevisionId, sha256: sha256(canonical(t.body)) }; }
export function scopeLine(n = 1) {
  return { clientLineKey: `Q4-SCOPE-${n}`, inquiryLineId: null, itemId: quoteMaterial.itemId, specification: { mode: 'item_only' }, purpose: 'production', quantityUomId: quoteMaterial.kg, minQuantity: '100.000000', maxQuantity: '500.000000', tierBasis: 'order_line_quantity', validFrom: '2026-10-27T08:00:00+08:00', validUntil: '2026-11-01T00:00:00+08:00', unitPrice: '18.5000', currencyCode: 'CNY', priceUomId: quoteMaterial.kg, priceBasis: 'per_weight', taxRate: '0.130000', taxBasis: 'inclusive', pricePolicyRevisionId: quoteMaterial.pricePolicy, roundingPolicyRevisionId: quoteMaterial.roundingPolicy, commercialPolicyRevisionId: quoteMaterial.commercialPolicy, maxQuantityKind: 'bounded', validityEndKind: 'end_at', sourceLocator: 'Q4-SYN-QUOTE-ORIGINAL-01.txt 第4行，第1价档' };
}
export function quotationInitial() {
  const localOwnerId = `Q4-QUOTE-AUTHOR-${globalThis.crypto.randomUUID()}`;
  quoteOriginalPackages.set(localOwnerId,new Map());
  quoteOwners.set(localOwnerId,{history:[],pending:null,headKey:null,sequence:0n,condition:'ready',generation:0});
  return { localOwnerId, reason: '核对合成供方主动来价，逐档保原件定位，尚待正式准入。', quoteNo: 'Q4-SYN-QUO-01', originReason: '合成供方主动来价；没有正式询价邀请，不虚造邀请修订。', sourceNamespace: 'Q4-SYN-SUPPLIER-INBOX', sourceEventKey: 'Q4-SYN-EVENT-20261027-01', supplierReference: 'SYN-20261027-01', receivedAt: '2026-10-27T09:00:00.000001+08:00', scopes: [scopeLine(1), { ...scopeLine(2), minQuantity: '500.000000', maxQuantity: '1000.000000', unitPrice: '18.2000', sourceLocator: 'Q4-SYN-QUOTE-ORIGINAL-01.txt 第4行，第2价档' }], nextScope: 3, candidates: [], pending: null, selectedVersion: null, notice: '' };
}
export function fixed(value, decimals, integerDigits) {
  if (typeof value !== 'string' || !(new RegExp(`^(?:0|[1-9][0-9]{0,${integerDigits - 1}})(?:[.][0-9]{1,${decimals}})?$`)).test(value)) throw new Error('十进制位数或格式不符');
  const [whole, fraction = ''] = value.split('.'); return BigInt(whole) * (10n ** BigInt(decimals)) + BigInt(fraction.padEnd(decimals, '0'));
}
// Exact microsecond comparison. Sub-microsecond input is a declared local unsupported boundary.
export function micros(text) {
  const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(?:[.]([0-9]{1,6}))?(Z|[+-][0-9]{2}:[0-9]{2})$/.exec(text || '');
  if (!m) throw new Error('须为带时区的有效时间，当前核对最多微秒精度');
  const [y, mo, day, h, minute, second] = m.slice(1, 7).map(Number);
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0), days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (y < 1 || mo < 1 || mo > 12 || day < 1 || day > days[mo - 1] || h > 23 || minute > 59 || second > 59) throw new Error('无效日历时间');
  const zone = m[8], zh = zone === 'Z' ? 0 : Number(zone.slice(1, 3)), zm = zone === 'Z' ? 0 : Number(zone.slice(4, 6));
  if (zh > 23 || zm > 59) throw new Error('时区偏移无效');
  const offset = (zh * 60 + zm) * (zone.startsWith('-') ? -1 : 1);
  const date = new Date(0); date.setUTCFullYear(y, mo - 1, day); date.setUTCHours(h, minute, second, 0);
  return BigInt(date.getTime()) * 1000n - BigInt(offset) * 60000000n + BigInt((m[7] || '').padEnd(6, '0'));
}
export function quoteBody(s) {
  return { sourceNamespace: s.sourceNamespace, sourceEventKey: s.sourceEventKey, supplierReference: s.supplierReference, receivedAt: s.receivedAt, terms: termsReference(), supplierEvidence: ordinaryReference(s), scopes: clone(s.scopes) };
}
export function candidateBusiness(s) {
  const body = quoteBody(s), previous = s.candidates.at(-1);
  return previous ? { policyRevisionId: quoteMaterial.policyId, reason: s.reason, quote: { id: id(40), expectedVersion: '1' }, expectedLatestRevisionId: previous.coordinateId, expectedLatestRevisionNo: previous.version, body } : { policyRevisionId: quoteMaterial.policyId, reason: s.reason, legalEntityId: quoteMaterial.legalEntityId, siteId: quoteMaterial.siteId, supplierId: quoteMaterial.supplierId, quoteNo: s.quoteNo, origin: { kind: 'unsolicited', reason: s.originReason }, body };
}
const sameSpecification = (a, b) => canonical(a.specification) === canonical(b.specification);
function comparisonDifferences(a, b) {
  const labels = { itemId:'物料', purpose:'用途', quantityUomId:'数量单位', tierBasis:'数量档口径', currencyCode:'币种', priceUomId:'计价单位', priceBasis:'计价基准', taxRate:'税率', taxBasis:'税基', pricePolicyRevisionId:'价格政策', roundingPolicyRevisionId:'舍入政策', commercialPolicyRevisionId:'商业政策' };
  const keys = Object.entries(labels).filter(([k]) => { if(k==='taxRate'){try{return fixed(a[k],6,1)!==fixed(b[k],6,1);}catch{return true;}}return a[k] !== b[k]; }).map(([, label]) => label);
  if (!sameSpecification(a, b)) keys.push('固定规格'); return keys;
}
const scopeFields = ['clientLineKey','inquiryLineId','itemId','specification','purpose','quantityUomId','minQuantity','maxQuantity','tierBasis','validFrom','validUntil','unitPrice','currencyCode','priceUomId','priceBasis','taxRate','taxBasis','pricePolicyRevisionId','roundingPolicyRevisionId','commercialPolicyRevisionId','maxQuantityKind','validityEndKind','sourceLocator'];
export function scopeErrors(scopes, mode = 'local') {
  const errors = [], keys = new Set();
  if (!scopes.length || scopes.length > 500) errors.push('完整报价应包含1—500价档。');
  for (const x of scopes) {
    const prefix = `${x.clientLineKey}：`;
    if(Object.keys(x).sort().join(',')!==scopeFields.slice().sort().join(','))errors.push(prefix+'完整价档字段必须与原23字段一致，不能新增或省略未登记字段。');
    if (!x.clientLineKey || [...x.clientLineKey].length > 128 || keys.has(x.clientLineKey)) errors.push(prefix + '稳定价档键缺失、重复或超过128字符。'); keys.add(x.clientLineKey);
    try { const lo = fixed(x.minQuantity, 6, 14); if (x.maxQuantityKind === 'bounded') { if (fixed(x.maxQuantity, 6, 14) <= lo) errors.push(prefix + '有界上限必须严格大于下限。'); } else if (x.maxQuantityKind === 'unbounded') { if (x.maxQuantity !== null) errors.push(prefix + '明确无上限时才传NULL。'); errors.push(prefix + '本例未取得无上限政策，不可批准为无限。'); } else errors.push(prefix + '数量上限类型无效。'); } catch { errors.push(prefix + '数量必须为最多14位整数、6位小数；有界上限不能缺。'); }
    try { const start = micros(x.validFrom); if (x.validityEndKind === 'end_at') { if (micros(x.validUntil) <= start) errors.push(prefix + '截止必须晚于开始。'); } else if (x.validityEndKind === 'open_ended') { if (x.validUntil !== null) errors.push(prefix + '明确开放期限时才传NULL。'); errors.push(prefix + '本例未取得开放期限政策，不能把未知填无限期。'); } else errors.push(prefix + '截止类型无效。'); } catch (e) { errors.push(prefix + e.message); }
    try { if (fixed(x.unitPrice, 4, 16) === 0n) errors.push(prefix + '0价缺真实免费政策；格式合法不等商业可用。'); } catch { errors.push(prefix + '报价最多16位整数、4位小数；不套申请参考价六位格式。'); }
    try { if (fixed(x.taxRate, 6, 1) > 1000000n) errors.push(prefix + '税率应在0—1。'); } catch { errors.push(prefix + '税率应在0—1且最多6位小数。'); }
    if (!['inclusive', 'exclusive'].includes(x.taxBasis)) errors.push(prefix + '税基无效。');
    if (!['order_line_quantity', 'order_item_total'].includes(x.tierBasis)) errors.push(prefix + '数量档口径无效。');
    if (!['general', 'production', 'nonproduction'].includes(x.purpose)) errors.push(prefix + '用途枚举无效。');
    if (!['per_uom', 'per_piece', 'per_weight', 'per_length'].includes(x.priceBasis)) errors.push(prefix + '计价基准无效。');
    if (mode !== 'comparison' && (x.currencyCode !== 'CNY' || x.quantityUomId !== quoteMaterial.kg || x.priceUomId !== quoteMaterial.kg || x.priceBasis !== 'per_weight')) errors.push(prefix + '本例无其它币种/量纲/计价基准的固定转换来源。');
    if (mode !== 'comparison' && (x.itemId !== quoteMaterial.itemId || x.specification?.mode !== 'item_only' || Object.keys(x.specification).length !== 1)) errors.push(prefix + '本例缺其它物料/固定规格修订来源。');
    if (x.inquiryLineId !== null) errors.push(prefix + '主动来价不得夹带参考询价行。');
    if (!x.sourceLocator?.trim() || [...x.sourceLocator].length > 2000) errors.push(prefix + '原件定位必填且最多2000字符。');
    for (const [key, v] of Object.entries({ pricePolicyRevisionId:quoteMaterial.pricePolicy, roundingPolicyRevisionId:quoteMaterial.roundingPolicy, commercialPolicyRevisionId:quoteMaterial.commercialPolicy })) if (x[key] !== v) errors.push(prefix + '政策观察身份不符。');
  }
  for (let i = 0; i < scopes.length; i++) for (let j = i + 1; j < scopes.length; j++) {
    const a = scopes[i], b = scopes[j];
    // Same selection dimensions, overlapping time and quantity: conflicting scope, not a price competition.
    const dims = ['itemId', 'purpose', 'quantityUomId', 'tierBasis'];
    if (dims.some(k => a[k] !== b[k]) || !sameSpecification(a, b)) continue;
    try {
      const quantityOverlap = (a.maxQuantity === null || fixed(b.minQuantity, 6, 14) < fixed(a.maxQuantity, 6, 14)) && (b.maxQuantity === null || fixed(a.minQuantity, 6, 14) < fixed(b.maxQuantity, 6, 14));
      const timeOverlap = (a.validUntil === null || micros(b.validFrom) < micros(a.validUntil)) && (b.validUntil === null || micros(a.validFrom) < micros(b.validUntil));
      if (quantityOverlap && timeOverlap) errors.push(`${a.clientLineKey} / ${b.clientLineKey}：数量与时间窗口重叠，须澄清原供方价档，不能挑最低价遮蔽冲突。`);
    } catch { /* Per-field diagnostics already explain invalid coordinates. */ }
  }
  return [...new Set(errors)];
}
export function sourceAlignmentErrors(s) {
  const errors=[];
  const event=quoteEvents.find(x=>x.key===s.sourceEventKey);
  if (!event || s.sourceNamespace !== 'Q4-SYN-SUPPLIER-INBOX' || event.reference !== s.supplierReference || event.receivedAt !== s.receivedAt) errors.push('来源事件/接收时间/供方参考号不匹配指定合成观察，不能另造事件键消除重复。');
  if (event) {
    if (s.scopes.length !== 2) errors.push('当前原件只有两档，额外或缺失价档须先补指定原件与完整对应，不能填“待补”当完整。');
    for (let i=0;i<s.scopes.length;i++) {
      const row = s.scopes[i], expected = i===0 ? {min:'100.000000',max:'500.000000'} : {min:'500.000000',max:'1000.000000'};
      if (i>1 || row.unitPrice!==event.prices[i] || row.minQuantity!==expected.min || row.maxQuantity!==expected.max || row.taxRate!=='0.130000' || row.taxBasis!=='inclusive' || row.purpose!=='production' || row.tierBasis!=='order_line_quantity' || row.validFrom!=='2026-10-27T08:00:00+08:00' || row.validUntil!=='2026-11-01T00:00:00+08:00') errors.push(row.clientLineKey+'：解释与本次原件明确价档/价税/用途/数量档口径/有效窗不同，须责任岗澄清或新原件，不凭表单改值视为原件已支持。');
      if (row.sourceLocator!==event.original.label+' 第4行，第'+(i+1)+'价档') errors.push(row.clientLineKey+'：本例未取得该原件定位的对应解释。');
    }
  }
  return errors;
}
export function probeQuotation(s, quantity, at) {
  const errors=sourceAlignmentErrors(s);
  if(errors.length)return {error:'当前解释未获本次原件支持：'+errors.join('；'),matches:[]};
  return applicableScopes(s.scopes,quantity,at);
}
export function quotationErrors(s) {
  const errors = scopeErrors(s.scopes);
  errors.push(...sourceAlignmentErrors(s));
  for (const [key, max] of [['reason',2000],['quoteNo',64],['originReason',2000],['sourceNamespace',128],['sourceEventKey',128],['supplierReference',128]]) if (!s[key]?.trim() || [...s[key]].length > max) errors.push(`${key}必填且不超过${max}字符。`);
  try { micros(s.receivedAt); } catch (e) { errors.push('来价接收时间：' + e.message); }
  if (s.candidates.some(x => x.body.sourceNamespace === s.sourceNamespace && x.body.sourceEventKey === s.sourceEventKey)) errors.push('本地同一报价系列已存在此来源namespace/event；保原事件查询，不换随机来源键重报。');
  return errors;
}
export function applicableScopes(scopes, quantity, at, mode = 'local') {
  try {
    const q = fixed(quantity, 6, 14), t = micros(at); if (q <= 0n) return { error: '比较基数必须大于0。', matches: [] };
    if (scopeErrors(scopes, mode).length) return { error: '完整价档尚有冲突或缺来源，先处理诊断。', matches: [] };
    return { error: '', matches: scopes.filter(x => q >= fixed(x.minQuantity, 6, 14) && (x.maxQuantity === null || q < fixed(x.maxQuantity, 6, 14)) && t >= micros(x.validFrom) && (x.validUntil === null || t < micros(x.validUntil))) };
  } catch (e) { return { error: e.message, matches: [] }; }
}
export function compareScopes(a, b, sameTerms = true) {
  const differences = comparisonDifferences(a, b); if (!sameTerms) differences.push('结构化条款');
  if (differences.length) return { comparable: false, explanation: `不可直接比价：${differences.join('、')}不同，当前没有固定换算/汇率/舍入依据。` };
  try { const p = fixed(a.unitPrice,4,16), q = fixed(b.unitPrice,4,16); return { comparable:true, relation:p === q ? 'equal' : p < q ? 'lower' : 'higher', explanation:p === q ? '同口径单价相同；仍须核全部范围及许可。' : p < q ? '左侧同口径单价较低；不自动采用或批准。' : '右侧同口径单价较低；不自动采用或批准。' }; } catch { return { comparable:false, explanation:'价格格式不完整。' }; }
}
export function compareQuoteBodies(left, right, quantity, at) {
  const a = applicableScopes(left.scopes, quantity, at, 'comparison'), b = applicableScopes(right.scopes, quantity, at, 'comparison');
  if (a.error || b.error) return {comparable:false,explanation:a.error || b.error};
  if (a.matches.length!==1 || b.matches.length!==1) return {comparable:false,explanation:'两份完整资料必须各恰一价档覆盖同次数量和时点；不取邻档或跳过冲突。'};
  return compareScopes(a.matches[0],b.matches[0],canonical(left.terms)===canonical(right.terms));
}
// Private cursor is authoritative for this application lifetime. Public history cannot bootstrap or rewind it.
function ownerCursorMatches(s, owner) {
  try { return Boolean(owner && canonical(s.candidates)===canonical(owner.history) && canonical(s.pending)===canonical(owner.pending) && owner.headKey===(owner.pending?.key||owner.history.at(-1)?.key||null)); } catch { return false; }
}
export function quotationAccess(s) {
  const owner=quoteOwners.get(s.localOwnerId);
  return {hasOwner:Boolean(owner),condition:owner?.condition||'missing',cursorMatches:ownerCursorMatches(s,owner)};
}
export function setQuotationCondition(s, condition) {
  const owner=quoteOwners.get(s.localOwnerId);
  if(!owner||!quoteOriginalPackages.has(s.localOwnerId))return {...s,notice:'原会话私有保存依据已不可读；保原历史与未知，不从公开对象恢复读取权或重建原件。'};
  if(!Object.hasOwn(quoteConditions,condition))return {...s,notice:'未登记的演练条件，当前读取条件不变。'};
  if(owner.condition!==condition){owner.condition=condition;owner.generation++;}
  return {...s,notice:quoteConditions[condition]};
}
function cachedOperation(s, key, owner) {
  const saved=quoteOperationCache.get(s)?.get(key);
  return saved && owner && saved.ownerId===s.localOwnerId && saved.generation===owner.generation && saved.condition===owner.condition ? clone(saved.result) : null;
}
function rememberOperation(s,key,owner,result) {
  let saved=quoteOperationCache.get(s);if(!saved){saved=new Map();quoteOperationCache.set(s,saved);}
  saved.set(key,{ownerId:s.localOwnerId,generation:owner.generation,condition:owner.condition,result:clone(result)});
  return result;
}
const rejectedCursor=s=>({...s,notice:'公开历史头/待核包与本会话私有当前定位不一致；拒旧状态回退或旧包替换当前unknown，保原当前尝试，不重建/重签。'});
export function saveQuotationCandidate(s, options = {}) {
  const owner=quoteOwners.get(s.localOwnerId),archive=quoteOriginalPackages.get(s.localOwnerId);
  if(!owner||!archive)return {...s,notice:'本地来价原包依据不可读；保留历史与未知，不从公开对象重建原件。请使用新的独立评审会话。'};
  // Only a repeated call with the same object/full input/options and unchanged private cursor may reuse its result.
  const callKey=canonical({kind:'save',options,input:s}),repeated=cachedOperation(s,callKey,owner);
  if(repeated)return repeated;
  if(!ownerCursorMatches(s,owner))return rejectedCursor(s);
  if(owner.pending)return {...s,notice:'原本地候选保存回显未知，只查询当前原请求号。'};
  if(!['ready','lost'].includes(owner.condition))return {...s,notice:quoteConditions[owner.condition]};
  if(options.condition && !['ready','lost'].includes(options.condition))return {...s,notice:quoteConditions[options.condition]||'当前保存条件不允许。'};
  const errors=quotationErrors(s);if(errors.length)return {...s,notice:errors.join('\n')};
  const previous=owner.history.at(-1);
  if(previous && (!archive.has(previous.key)||canonical(archive.get(previous.key).record)!==canonical(previous)))return {...s,notice:'私有当前候选与原保存依据不一致，不追加或重建。'};
  if(options.expectedLatest!==undefined&&options.expectedLatest!==previous?.version)return {...s,notice:'最新来价候选已变化；仅许可头不变不能证明没有竞争追加。保留当前输入，比较完整最新候选后再处理。'};
  const n=owner.sequence+1n,key=`Q4-QUOTE-LOCAL-${options.nonce||globalThis.crypto.randomUUID()}`;
  if(archive.has(key))return {...s,notice:'本会话原候选键已存在，不能覆盖或重造结果。'};
  const record={kind:'local-quotation-candidate-not-command-R',localOwnerId:s.localOwnerId,coordinateId:id(100n+n),version:String(n),key,identity:previous?quoteIdentity.append:quoteIdentity.register,business:candidateBusiness(s),body:quoteBody(s),digest:quotationDigest(quoteBody(s)),savedAt:new Date().toISOString(),permissionEffect:'none; no approval decision or active licence created'};
  archive.set(key,{key,record:clone(record),priorHistoryCanonical:canonical(owner.history)});
  owner.sequence=n;owner.headKey=key;owner.generation++;
  let result;
  if(options.condition==='lost'||owner.condition==='lost'){
    owner.pending={key,record:clone(record)};
    result={...s,pending:clone(owner.pending),notice:'保存回显未知：原身份、完整业务和键已冻结，不是正式报价命令结果。'};
  }else{
    owner.history=[...owner.history,clone(record)];
    result={...s,candidates:clone(owner.history),notice:`本地候选v${n}已保留，尚无正式报价许可或采购采用。`};
  }
  return rememberOperation(s,callKey,owner,result);
}
export function readQuotationOriginal(s, condition) {
  const owner=quoteOwners.get(s.localOwnerId),archive=quoteOriginalPackages.get(s.localOwnerId);
  if(!owner||!archive)return {...s,notice:'原会话私有保存依据不可读；保unknown，不从公开包重签/恢复或清除未知。'};
  // The caller's old condition string cannot override the current owner-scoped reading condition.
  if(condition!=='ready'||owner.condition!=='ready')return {...s,notice:'当前原件/读取条件不足；保原请求号，不另存或换事件键。'};
  const callKey=canonical({kind:'read',condition,input:s}),repeated=cachedOperation(s,callKey,owner);
  if(repeated)return repeated;
  if(!ownerCursorMatches(s,owner))return rejectedCursor(s);
  if(!owner.pending)return {...s,notice:'没有待核本地候选。'};
  const pending=s.pending,original=archive.get(owner.pending.key);
  let consistent=false;
  try{consistent=Boolean(original && Object.keys(pending).sort().join(',')==='key,record' && pending.key===owner.pending.key && pending.key===owner.headKey && pending.key===original.key && canonical(pending.record)===canonical(original.record) && canonical(pending)===canonical(owner.pending) && canonical(s.candidates)===original.priorHistoryCanonical && pending.record.key===original.key && pending.record.localOwnerId===s.localOwnerId && pending.record.digest===quotationDigest(pending.record.body));}catch{consistent=false;}
  if(!consistent)return {...s,notice:'原候选键、身份、完整输入或原保存包不一致/不可读；保unknown，不用公开字段重签或清除未知。'};
  owner.history=[...owner.history,clone(original.record)];owner.pending=null;owner.generation++;
  const result={...s,candidates:clone(owner.history),pending:null,notice:`已只读回原本地键${original.key}，未再追加候选。`};
  return rememberOperation(s,callKey,owner,result);
}
export const quoteConditions = { ready:'原件可读，字节SHA与大小可核；当前仍缺正式来源准入。', denied:'读取撤回：遮蔽原件、条款、价档和候选历史，保原未知键。', missing:'原件当前来源不完整：不能仅凭摘要当原件已核，保输入待补。', changed:'原件当前观察已变化：对比原生命周期与内容；不把新字节套旧摘要。', conflict:'最新来价观察冲突：先核完整revision/event集合，不只核许可头。', offline:'离线只保会话编辑，不确认正式登记、追加或外部消息。', lost:'本地候选回显丢失，原请求号查询前冻结编辑。' };
