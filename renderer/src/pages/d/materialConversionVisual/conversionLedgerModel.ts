// @ts-nocheck — 视觉稿移植（八十六节）
// Local observation/intent preview. These shapes are neither source.raw nor an issued budget/R.
// No company stock, quality, approval, receipt or canonical business writes occur here.
const SCALE = 1000000n;
export function decimal(value, digits = 14) {
  if (typeof value !== 'string' || !new RegExp(`^(?:0|[1-9][0-9]{0,${digits - 1}})(?:\\.[0-9]{1,6})?$`).test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  return BigInt(whole) * SCALE + BigInt(fraction.padEnd(6, '0'));
}
export function display(value) {
  if (value === null) return null;
  const negative = value < 0n, v = negative ? -value : value;
  const fraction = String(v % SCALE).padStart(6, '0').replace(/0+$/, '');
  return `${negative ? '-' : ''}${v / SCALE}${fraction ? `.${fraction}` : ''}`;
}
const text = x => typeof x === 'string' && x.trim().length > 0;
const uuid = x => typeof x === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const exact = (object, names) => object && typeof object === 'object' && !Array.isArray(object)
  && Object.keys(object).length === names.length && names.every(k => Object.hasOwn(object, k));
export const ALLOCATION_FIELDS = ['clientAllocationKey', 'inputId', 'nativeInputQuantity', 'nativeInputUomId', 'balanceInputQuantity', 'balanceOutputQuantity', 'balanceUomId', 'evidence'];
export const PROCESSING_FIELDS = ['sourceClientKey', 'inputId', 'newlyRecordedPhysicalProcessingNative', 'alreadyProcessedBindingNative', 'newProcessingEvidence', 'existingProcessingEvidence'];
// Check only local shape; a syntactically sound reference never proves its content, ACL or issuer.
export function typedMeasurement(ref) {
  return exact(ref, ['schemaRevisionId', 'documentRevisionId', 'sha256'])
    && uuid(ref.schemaRevisionId) && uuid(ref.documentRevisionId) && /^[0-9a-f]{64}$/.test(ref.sha256);
}
export function processingEvidence(ref) {
  return exact(ref, ['id', 'contentSchemaRevisionId', 'contentDigest'])
    && uuid(ref.id) && uuid(ref.contentSchemaRevisionId) && /^[0-9a-f]{64}$/.test(ref.contentDigest);
}
export const COHORTS = ['inputs', 'releases', 'attributions', 'losses', 'processing', 'outputs', 'sourceEventCompetitors'];
const METRICS = ['allocated', 'released', 'attributed', 'loss', 'physical'];
const emptyAmounts = () => ({responsibility: null, unprocessed: null, processedUnattributed: null});

export function projectLedger(observation) {
  observation = observation || {};
  const issues = [];
  const rootInvalid = !text(observation.orderId) || !text(observation.subcontractId) || !text(observation.balanceUomId);
  if(rootInvalid) issues.push('根转换单/委外单/平衡单位坐标缺失');
  for (const name of COHORTS) {
    if (observation.coverage?.[name] !== 'complete') issues.push(`${name}：${observation.coverage?.[name] || 'missing'}，完整来源尚未确认`);
  }
  const inputs = Array.isArray(observation.inputs) ? observation.inputs : [];
  if(!Array.isArray(observation.inputs)) issues.push('投入集合缺失，不能当完整空集合');
  if(inputs.some(x => !x || typeof x !== 'object' || Array.isArray(x))) issues.push('投入集合含NULL/无效行，不能跳过当完整来源');
  const duplicateIds = new Set(), seen = new Set();
  for (const input of inputs) {
    if(!input || typeof input !== 'object') continue;
    if (!text(input.id) || seen.has(input.id)) duplicateIds.add(input.id);
    seen.add(input.id);
  }
  const rows = inputs.map((input,index) => {
    if(!input || typeof input !== 'object' || Array.isArray(input)) return {id:`UNRESOLVED-INPUT-${index+1}`,batchId:null,sourceKind:null,nativeUomId:null,balanceUomId:null,state:'unknown',native:emptyAmounts(),balance:emptyAmounts(),issues:['原投入行缺失，保留待核位置']};
    const rowIssues = [], n = {}, b = {};
    if (duplicateIds.has(input.id)) rowIssues.push('投入身份空白或重复');
    if (rootInvalid || !text(input.orderId) || !text(input.subcontractId) || input.orderId !== observation.orderId || input.subcontractId !== observation.subcontractId
      || input.balanceUomId !== observation.balanceUomId || !text(input.batchId) || !text(input.nativeUomId)) rowIssues.push('投入与转换单/委外单/批次/平衡单位不同父或缺失');
    if (!typedMeasurement(input.measurement)) rowIssues.push('缺固定原测量三元引用');
    if (input.sourceKind === 'dispatch') {
      if (!text(input.dispatchId) || !text(input.dispatchLineId) || input.sourceNamespace !== null || input.sourceEventKey !== null) rowIssues.push('本方投入缺原发出父链或混入外方事件');
    } else if (input.sourceKind === 'supplier_added') {
      if (input.dispatchId !== null || input.dispatchLineId !== null || !text(input.ownerPartnerId)
        || !text(input.sourceNamespace) || !text(input.sourceEventKey)) rowIssues.push('外方自加料缺物权/原事件或伪造本方发出');
    } else rowIssues.push('未知投入来源种类');
    for (const metric of METRICS) {
      n[metric] = decimal(input.native?.[metric], 32);
      b[metric] = decimal(input.balance?.[metric], 32);
      if (n[metric] === null || b[metric] === null) rowIssues.push(`${metric}原生/平衡观察缺失或精度无效`);
    }
    if (input.nativeUomId === input.balanceUomId && METRICS.some(k => n[k] !== b[k])) rowIssues.push('同一原生/平衡单位的观察量矛盾');
    let native = emptyAmounts(), balance = emptyAmounts();
    if (!rowIssues.length) {
      const calc = v => ({responsibility: v.allocated-v.released-v.attributed-v.loss,
        unprocessed: v.allocated-v.released-v.physical, processedUnattributed: v.physical-v.attributed-v.loss});
      native = calc(n); balance = calc(b);
      if ([...Object.values(native), ...Object.values(balance)].some(v => v < 0n)) rowIssues.push('观察出现负预算，保留原负值诊断，不裁零');
    }
    const state = issues.length ? 'unknown' : rowIssues.length ? 'blocked' : 'observed';
    // Partial source must not expose an apparently available amount, including a genuine-looking zero.
    const amounts = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, state === 'unknown' ? null : display(x)]));
    return {id: input.id, batchId: input.batchId, sourceKind: input.sourceKind,
      nativeUomId: input.nativeUomId, balanceUomId: input.balanceUomId,
      state, native: amounts(native), balance: amounts(balance), issues: rowIssues};
  });
  return {localOnly: true, state: issues.length ? 'unknown' : rows.some(r => r.state === 'blocked') ? 'blocked' : 'observed',
    orderId: observation.orderId, rows, issues, totalsByNativeUom: null,
    note: '原生单位逐投入核对；无混合单位合计。完整标记仅描述本组合成观察，不代正式collector。'};
}

export function previewAllocations(observation, allocations, processingSelections, outputBalance, processingBalanceObservations = []) {
  observation = observation || {};
  const ledger = projectLedger(observation), errors = [], groups = new Map();
  const add = message => errors.push(message);
  if (ledger.state !== 'observed') add('当前完整来源/逐投入预算不可核，保留输入待补核');
  if (!Array.isArray(allocations) || allocations.length < 1 || allocations.length > 500
    || !Array.isArray(processingSelections) || processingSelections.length < 1 || processingSelections.length > 500) {
    return {localOnly: true, decision: 'blocked', errors: ['分配与加工选择各须1—500行'], groups: [], outputBalance: null, issuedBusiness: false};
  }
  const allocationKeys = new Set(), processingKeys = new Set();
  // A bad input quantity does not erase a known output; an unknown output must not become a partial total.
  const outputQuantities = allocations.map(a => decimal(a?.balanceOutputQuantity));
  const outputTotal = outputQuantities.every(v => v !== null && v > 0n) ? outputQuantities.reduce((sum,v)=>sum+v,0n) : null;
  for (const a of allocations) {
    if (!exact(a, ALLOCATION_FIELDS)) {add('分配必须保留准确八字段'); continue;}
    if (!text(a.clientAllocationKey) || a.clientAllocationKey.length > 128 || allocationKeys.has(a.clientAllocationKey)) add('分配稳定key空白、过长或重复');
    allocationKeys.add(a.clientAllocationKey);
    const input = Array.isArray(observation.inputs) ? observation.inputs.find(i => i?.id === a.inputId) : null;
    const n = decimal(a.nativeInputQuantity), b = decimal(a.balanceInputQuantity), o = decimal(a.balanceOutputQuantity);
    if ([n,b,o].some(v => v === null || v <= 0n)) {add(`${a.clientAllocationKey}：原生/投入平衡/产出平衡必须精确正量`); continue;}
    if (!input || !text(observation.batchId) || input.batchId !== observation.batchId || a.nativeInputUomId !== input.nativeUomId || a.balanceUomId !== input.balanceUomId) {add(`${a.clientAllocationKey}：原input/本次批次/单位不匹配`); continue;}
    if (!typedMeasurement(a.evidence)) add(`${a.clientAllocationKey}：缺固定分配测量引用`);
    if (a.nativeInputUomId === a.balanceUomId && n !== b) add(`${a.clientAllocationKey}：同单位原生投入与平衡投入必须相等`);
    const picks = processingSelections.filter(p => p?.sourceClientKey === a.clientAllocationKey);
    if (picks.length !== 1) {add(`${a.clientAllocationKey}：必须恰一对应加工选择`); continue;}
    const p = picks[0];
    if (!exact(p, PROCESSING_FIELDS) || p.inputId !== a.inputId) {add(`${a.clientAllocationKey}：加工选择六字段/原投入不匹配`); continue;}
    const newly = decimal(p.newlyRecordedPhysicalProcessingNative), already = decimal(p.alreadyProcessedBindingNative);
    if (newly === null || already === null || newly + already !== n) {add(`${a.clientAllocationKey}：新加工＋已有加工须恰为本分量`); continue;}
    if ((newly > 0n && !processingEvidence(p.newProcessingEvidence))
      || (already > 0n && !processingEvidence(p.existingProcessingEvidence))
      || (p.newProcessingEvidence !== null && !processingEvidence(p.newProcessingEvidence))
      || (p.existingProcessingEvidence !== null && !processingEvidence(p.existingProcessingEvidence))) add(`${a.clientAllocationKey}：加工份额缺准确document.ref原证，不能用量测三元引用替代`);
    // Balance processing shares are observations outside native allocations/processingSelections.
    // A pure new/old row owns its full measured balance input. Mixed cross-UOM rows need their own measurements.
    let newlyBalance = newly === 0n ? 0n : already === 0n ? b : null;
    let alreadyBalance = already === 0n ? 0n : newly === 0n ? b : null;
    if (a.nativeInputUomId === a.balanceUomId) {newlyBalance = newly; alreadyBalance = already;}
    const balancePicks = Array.isArray(processingBalanceObservations) ? processingBalanceObservations.filter(x => x?.sourceClientKey === a.clientAllocationKey) : [];
    if (balancePicks.length > 1) add(`${a.clientAllocationKey}：平衡加工观察重复`);
    if (balancePicks.length === 1) {
      const bp = balancePicks[0], nb = decimal(bp.newlyBalance), ab = decimal(bp.alreadyBalance);
      if (bp.inputId !== a.inputId || bp.balanceUomId !== a.balanceUomId || nb === null || ab === null || nb+ab !== b
        || !typedMeasurement(bp.measurement) || (newly === 0n)!==(nb === 0n) || (already === 0n)!==(ab === 0n)
        || (newlyBalance !== null && nb !== newlyBalance) || (alreadyBalance !== null && ab !== alreadyBalance)) {
        add(`${a.clientAllocationKey}：平衡加工独立量测/原投入/份额不匹配`);
      }
      newlyBalance = nb; alreadyBalance = ab;
    }
    if (newlyBalance === null || alreadyBalance === null) {add(`${a.clientAllocationKey}：跨单位混合加工缺独立平衡份额测量，不按比例猜`);continue;}
    let group = groups.get(a.inputId);
    if (!group) {group = {inputId: a.inputId, native: 0n, balance: 0n, output: 0n, newly: 0n, already: 0n, newlyBalance:0n, alreadyBalance:0n}; groups.set(a.inputId, group);}
    group.native += n; group.balance += b; group.output += o; group.newly += newly; group.already += already;
    group.newlyBalance += newlyBalance; group.alreadyBalance += alreadyBalance;
  }
  for (const p of processingSelections) {
    if (!p || !text(p.sourceClientKey) || processingKeys.has(p.sourceClientKey) || !allocationKeys.has(p.sourceClientKey)) add('加工选择存在空行/重复/孤立稳定key');
    if(p) processingKeys.add(p.sourceClientKey);
  }
  for (const group of groups.values()) {
    const row = ledger.rows.find(r => r.id === group.inputId);
    if (!row || row.state !== 'observed') continue;
    if (group.native > decimal(row.native.responsibility,32) || group.balance > decimal(row.balance.responsibility,32)) add(`${group.inputId}：多行合计超原生/平衡责任余量R`);
    if (group.newly > decimal(row.native.unprocessed,32)) add(`${group.inputId}：多行新加工合计超实际未加工P`);
    if (group.already > decimal(row.native.processedUnattributed,32)) add(`${group.inputId}：多行已有加工合计超已加工未归属`);
    if (group.newlyBalance > decimal(row.balance.unprocessed,32)) add(`${group.inputId}：多行新加工平衡量合计超平衡P`);
    if (group.alreadyBalance > decimal(row.balance.processedUnattributed,32)) add(`${group.inputId}：多行已有加工平衡量合计超平衡已加工未归属`);
  }
  const measured = decimal(outputBalance);
  if (measured === null || measured <= 0n || outputTotal !== measured) add('逐行产出平衡量之和须等本次实测产出，不拿投入平衡量代替');
  return {localOnly: true, decision: errors.length ? 'blocked' : 'preview_valid', errors,
    groups: [...groups.values()].map(g => Object.fromEntries(Object.entries(g).map(([k,v]) => [k, typeof v === 'bigint' ? display(v) : v]))),
    outputBalance: display(outputTotal), issuedBusiness: false,
    note: '这里只核本地已观察预算与分量；原证内容、源事件竞争、质量、批准、锁内重核、精确B/R仍须独立成立。'};
}
