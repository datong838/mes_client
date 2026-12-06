// @ts-nocheck — 视觉稿移植（八十六节）
import { sha256 } from '../../../components/visualShared/localDigest';

// Local teaching observations only. No IAM, command revision, report or approval is issued here.
// App-lifetime original package store. Never reconstructed or re-signed from public pending state.
const localOriginals = new Map();
const uid = n => `a4000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const observations = {
  site: { id: uid(1), expectedVersion: '9007199254740993', label: '合成东厂', source: 'Q4-SYN-SITE-01' },
  items: [
    { id: uid(11), expectedVersion: '7', label: '6063 铝棒', source: 'Q4-SYN-ITEM-11', uomId: uid(21) },
    { id: uid(12), expectedVersion: '4', label: '维修密封件', source: 'Q4-SYN-ITEM-12', uomId: uid(22) },
  ],
  units: [{ id: uid(21), label: 'kg', source: 'Q4-SYN-UOM-21' }, { id: uid(22), label: '件', source: 'Q4-SYN-UOM-22' }],
  productionOrders: [
    { id: uid(31), expectedVersion: '12', label: '挤压工单 A', source: 'Q4-SYN-PROD-31' },
    { id: uid(32), expectedVersion: '9007199254740995', label: '挤压工单 B', source: 'Q4-SYN-PROD-32' },
  ],
  suppliers: [{ id: uid(41), expectedVersion: '5', label: '合成铝材供应商', source: 'Q4-SYN-SUP-41' }],
  policy: { id: uid(51), label: '本地申请编制教学政策', source: 'Q4-SYN-DRAFT-POL-51', authority: 'teaching-only; not an issued policy' },
};
export const identities = {
  create: { unit: 'UNIT515-f431da9ad1840f6387e1d3bb', av: 'AV458-049e95d0a3755c9f0069', command: 'purchase.request.createDraft' },
  revise: { unit: 'UNIT515-8b90c72aaf382a7fb7512235', av: 'AV458-c02a25b13c904d7efc97', command: 'purchase.request.reviseDraft' },
  submit: { unit: 'UNIT515-b8010562e574f88f23666243', av: 'AV458-87af8b134681142b35dc', command: 'purchase.submitRequestDraft' },
};
export const copy = x => JSON.parse(JSON.stringify(x));
export function canonical(x) {
  if (Array.isArray(x)) return `[${x.map(canonical).join(',')}]`;
  if (x && typeof x === 'object') return `{${Object.keys(x).sort().map(k => `${JSON.stringify(k)}:${canonical(x[k])}`).join(',')}}`;
  return JSON.stringify(x);
}
export const digest = x => sha256(canonical(x));
const ref = o => ({ id: o.id, expectedVersion: o.expectedVersion });
export function newLine(n) {
  return { clientLineKey: `Q4-LINE-${n}`, itemId: observations.items[0].id, purpose: 'production', quantity: '1.000000', uomId: observations.units[0].id, neededOn: '2026-10-30', productionOrderId: observations.productionOrders[0].id, supplierId: '', price: '', currencyCode: 'CNY', priceUomId: '' };
}
export function initialState() {
  const localOwnerId = `Q4-AUTHOR-${globalThis.crypto.randomUUID()}`;
  localOriginals.set(localOwnerId, new Map());
  return { localOwnerId, businessDate: '2026-10-27', requestedOn: '2026-10-27', reason: '按两张工单分别申请；维修需求单独保留用途与单位。', lines: [
    { ...newLine(1), quantity: '60.000001', supplierId: observations.suppliers[0].id, price: '18.500000', priceUomId: observations.units[0].id },
    { ...newLine(2), quantity: '40.000002', productionOrderId: observations.productionOrders[1].id },
    { ...newLine(3), itemId: observations.items[1].id, purpose: 'maintenance', quantity: '2', uomId: observations.units[1].id, productionOrderId: '' },
  ], nextLine: 4, saved: [], pending: null, lastNotice: '', historyVersion: null };
}
export function bodyFromForm(s) {
  return { site: ref(observations.site), requestedOn: s.requestedOn, lines: s.lines.map(l => {
    const item = observations.items.find(x => x.id === l.itemId);
    const row = { clientLineKey: l.clientLineKey, item: item ? ref(item) : { id: l.itemId, expectedVersion: '' }, purpose: l.purpose, quantity: { value: l.quantity, uomId: l.uomId }, neededOn: l.neededOn, currencyCode: l.currencyCode, requestedPriceUomId: l.priceUomId || null };
    if (l.purpose === 'production') { const p = observations.productionOrders.find(x => x.id === l.productionOrderId); row.productionOrder = p ? ref(p) : { id: '', expectedVersion: '' }; }
    if (l.supplierId) { const p = observations.suppliers.find(x => x.id === l.supplierId); row.requestedSupplier = p ? ref(p) : { id: l.supplierId, expectedVersion: '' }; }
    if (l.price !== '') row.requestedUnitPrice = l.price;
    return row;
  }), draftPolicyRevisionId: observations.policy.id };
}
const decimalPattern = /^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/;
export function scaled(value) {
  if (typeof value !== 'string' || !decimalPattern.test(value)) throw new Error('须为最多14位整数、6位小数的非负十进制字符串');
  const [a, b = ''] = value.split('.'); return BigInt(a) * 1000000n + BigInt(b.padEnd(6, '0'));
}
const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
export function validate(s) {
  const errors = [];
  if (!validDate(s.businessDate) || !validDate(s.requestedOn)) errors.push('业务日与申请日期必须是有效日历日期。');
  if (!s.reason.trim() || [...s.reason].length > 2000) errors.push('原因必填，最多2000个Unicode字符。');
  if (!s.lines.length || s.lines.length > 500) errors.push('申请应包含1—500行。');
  const seen = new Set();
  for (const l of s.lines) {
    const prefix = `${l.clientLineKey}：`;
    if (!l.clientLineKey || [...l.clientLineKey].length > 128 || seen.has(l.clientLineKey)) errors.push(prefix + '稳定行键缺失、过长或重复。');
    seen.add(l.clientLineKey);
    const item = observations.items.find(x => x.id === l.itemId);
    if (!item) errors.push(prefix + '物料原观察缺失。');
    if (!['production', 'maintenance', 'office', 'other'].includes(l.purpose)) errors.push(prefix + '用途不在原枚举内。');
    if (!observations.units.some(x => x.id === l.uomId) || item?.uomId !== l.uomId) errors.push(prefix + '单位与本例物料量纲不兼容；不能静默换算。');
    try { if (scaled(l.quantity) <= 0n) errors.push(prefix + '申请量必须大于0。'); } catch (e) { errors.push(prefix + e.message); }
    if (!validDate(l.neededOn)) errors.push(prefix + '需求日期无效。');
    if (l.purpose === 'production' && !observations.productionOrders.some(x => x.id === l.productionOrderId)) errors.push(prefix + '生产用途必须引用实际选定的工单观察。');
    if (l.purpose !== 'production' && l.productionOrderId) errors.push(prefix + '非生产用途不得夹带生产工单。');
    if (l.supplierId && !observations.suppliers.some(x => x.id === l.supplierId)) errors.push(prefix + '意向供方原观察缺失。');
    if (l.currencyCode !== 'CNY') errors.push(prefix + '本例仅有CNY启用观察，不能默许其它币种。');
    if (l.price !== '') {
      try { scaled(l.price); } catch (e) { errors.push(prefix + '参考价格' + e.message); }
      if (!observations.units.some(x => x.id === l.priceUomId)) errors.push(prefix + '填参考价格时必须引用计价单位。');
    } else if (l.priceUomId && !observations.units.some(x => x.id === l.priceUomId)) errors.push(prefix + '计价单位观察缺失。');
  }
  return errors;
}
export function createBusiness(s, action = s.saved.length ? 'revise' : 'create') {
  const payload = bodyFromForm(s);
  if (action === 'revise') {
    const previous = s.saved.at(-1);
    if (!previous) throw new Error('尚无当前草稿观察');
    payload.draft = { id: previous.draftId, expectedVersion: previous.draftVersion };
    payload.contentDigest = digest(bodyFromForm(s));
  }
  return { businessDate: s.businessDate, reason: s.reason, payload };
}
export function references(body) {
  return [ { role: 'site', locator: 'payload.site', value: body.site }, { role: 'draftPolicy', locator: 'payload.draftPolicyRevisionId', value: body.draftPolicyRevisionId }, ...body.lines.flatMap(l => [
    { role: 'item', locator: `lines[${l.clientLineKey}].item`, value: l.item },
    { role: 'quantityUom', locator: `lines[${l.clientLineKey}].quantity.uomId`, value: l.quantity.uomId },
    ...(l.productionOrder ? [{ role: 'productionOrder', locator: `lines[${l.clientLineKey}].productionOrder`, value: l.productionOrder }] : []),
    ...(l.requestedSupplier ? [{ role: 'requestedSupplier', locator: `lines[${l.clientLineKey}].requestedSupplier`, value: l.requestedSupplier }] : []),
    ...(l.requestedPriceUomId ? [{ role: 'priceUom', locator: `lines[${l.clientLineKey}].requestedPriceUomId`, value: l.requestedPriceUomId }] : []),
  ]) ];
}
export function saveLocal(s, options = {}) {
  if (s.pending) return { ...s, lastNotice: '原尝试仍未知，只能查询原请求号。' };
  const errors = validate(s); if (errors.length) return { ...s, lastNotice: errors.join('\n') };
  if (options.scenario && !['ready', 'lost'].includes(options.scenario)) return { ...s, lastNotice: scenarioNotes[options.scenario] };
  const archive = localOriginals.get(s.localOwnerId);
  if (!archive) return { ...s, lastNotice: '原包保存依据不可用；原历史与未知保持，不从公开状态重建原件。请使用新的独立评审会话。' };
  const previous = s.saved.at(-1);
  if (previous && (!archive.has(previous.key) || canonical(archive.get(previous.key).record) !== canonical(previous))) return { ...s, lastNotice: '当前草稿头与保存原件不一致；保留编辑，不覆盖历史或重建原结果。' };
  const expected = options.expectedVersion ?? previous?.draftVersion;
  if (previous && expected !== previous.draftVersion) return { ...s, lastNotice: '草稿版本冲突：保留本次编辑，先比较当前头；没有新版本保存。' };
  const body = bodyFromForm(s), action = previous ? 'revise' : 'create', business = createBusiness(s, action);
  const key = options.key || `Q4-LOCAL-${options.nonce || globalThis.crypto.randomUUID()}`;
  if (archive.has(key)) return { ...s, lastNotice: '本会话原请求号已存在；只查原尝试，不以同键覆盖或另造结果。' };
  const record = { kind: 'local-author-record-not-contract-R', draftId: previous?.draftId || uid(61), draftVersion: previous ? String(BigInt(previous.draftVersion) + 1n) : '1', body: copy(body), contentDigest: digest(body), identity: identities[action], business: copy(business), references: references(body), key, formalObjectsCreated: false, savedAt: new Date().toISOString(), reason: s.reason };
  archive.set(key, { key, action, business: copy(business), record: copy(record), priorHistoryCanonical: canonical(s.saved) });
  if (options.scenario === 'lost') return { ...s, pending: { key, action, business: copy(business), record }, lastNotice: '保存回显丢失；原身份、输入和键已冻结，只能查询原尝试。' };
  return { ...s, saved: [...s.saved, record], lastNotice: `编制中版本 ${record.draftVersion} 已保存；尚无完整合同R，不代表正式领域writer已执行。` };
}
export function queryOriginal(s, canRead = true) {
  if (!s.pending) return { ...s, lastNotice: '没有待核的原尝试。' };
  if (!canRead) return { ...s, lastNotice: '当前无权读取原结果，保留原请求号；不发起新保存。' };
  const pending = s.pending, archive = localOriginals.get(s.localOwnerId), original = archive?.get(pending.key);
  let consistent = false;
  try {
    consistent = Boolean(original &&
      Object.keys(pending).sort().join(',') === 'action,business,key,record' &&
      pending.key === original.key && pending.action === original.action &&
      canonical(pending.business) === canonical(original.business) &&
      canonical(pending.record) === canonical(original.record) &&
      canonical(s.saved) === original.priorHistoryCanonical &&
      pending.record.key === original.key &&
      canonical(pending.record.identity) === canonical(identities[original.action]) &&
      pending.record.contentDigest === digest(pending.record.body) &&
      canonical(pending.record.business) === canonical(original.business));
  } catch { consistent = false; }
  if (!consistent) return { ...s, lastNotice: '原请求号、身份、完整输入或保存原件不一致，或原保存依据已不可读；保持结果未知，不接受损坏包、不换键或重造结果。' };
  return { ...s, saved: [...s.saved, copy(original.record)], pending: null, lastNotice: `已读回原请求号 ${original.key} 的编制中记录，未重复保存。` };
}
export const scenarioNotes = {
  ready: '业务资料观察可读，可编制并保存本地版本。',
  missing: '工单B来源未完整取得：不可当作无需求或0；由来源责任岗补齐。',
  stale: '引用工单版本已变化：保留原观察及编辑，先比较再明确重选，不自动套最新版。',
  conflict: '草稿当前头竞争：先核原版本和当前头；保留编辑，不覆盖他人修订。',
  denied: '本例撤回读取范围：隐藏正文、引用与历史；只保原请求号对账入口。',
  offline: '离线仅可保留本次会话编辑，不能确认领域保存或提交。',
  lost: '保存回显丢失，冻结本次输入/身份/键；仅原请求号查询。',
};
export function hasUnsaved(s) {
  const current = s.saved.at(-1);
  return Boolean(current && (current.contentDigest !== digest(bodyFromForm(s)) || current.business.businessDate !== s.businessDate || current.business.reason !== s.reason));
}
export function submitReadiness(s) {
  const current = s.saved.at(-1);
  return [
    ...(!current ? ['尚无保存的完整草稿观察。'] : []),
    ...(hasUnsaved(s) ? ['编辑已变化：先按完整正文修订保存，再重新校验。'] : []),
    ...(s.pending ? ['原保存结果未知：先查原请求号。'] : []),
    '缺当前草稿版本及摘要绑定的完整校验报告原件、依赖集合与当前性证明。',
    '缺针对既有草稿和本次转换用途的独立转换许可及非空 approval_binding_id。',
    '缺当前IAM、命令修订/来源准备及完整五角色writer回执闭包。',
  ];
}
