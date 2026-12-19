// @ts-nocheck — 视觉稿移植（八十九节）
// 本地处置规则模型（2026-12-11 Q72）：只保留「处置决定 / 独立审阅 / 用途放行 / 交接」的规则与边界，
// 不再内置合成批次。原来这里写死隔离批次 GL-2026-203 / 原检验 JY-2026-203 / 不合格 NG-2026-203 /
// 结果集 JGB-2026-203-v2 / 隔离范围 600 kg / 客户依据上限 300 kg / 样件 S-01 / 订单 DRILL-SO-218，
// 责任人是编造的林工 / 周工 / 赵工。
// 真库实测（mes_shard_01）：quality_disposition_decision / _scope / _evidence 全 0，
// quality_observation 0、quality_measurement_attempt 0、nonconformance 0、quality_release 0、
// inspection_result 0，真检验单 0 张（inspection 仅 1 条 LEGACY 锚点），material_lot 6,413 批全部「待检」
// —— 没有不合格单、没有隔离范围，四步办理没有前置原件，因此本页只给规则与真底数，不登记任何处置。
export const scenarios = [
  { id: 'normal', label: '正常办理', note: '有不合格单与隔离范围时：先登记处置决定，再单独办理部分用途放行。当前现有数据没有不合格单，不预置成功案例。' },
  { id: 'missing', label: '来源不完整', note: '当前来源缺少完整实物范围核对。原失败证据保留，不能把缺证当可放行。' },
  { id: 'scope', label: '用途受阻', note: '客户授权尚未完成时，可整理处置意见，不能用另一客户或普通生产用途绕过。' },
  { id: 'changed', label: '依据变化', note: '拟采用处置依据的版本已变化时，须重新准备并取得相应批准，不能沿用旧批准。' },
  { id: 'unknown', label: '原放行结果未知', note: '原用途放行已提交、结果未知时只核原尝试；未查到不是再次提交许可。' },
];
// 责任岗不写真名：真库没有这些岗位的授权记录（quality_disposition_* 0 行，也无审批链数据）。
export const personas = [
  { id: 'compiler', name: '编制岗 · 意见编制', responsibility: '整理事实与拟处置范围' },
  { id: 'reviewer', name: '独立处置审阅岗', responsibility: '核实原依据和独立处置责任' },
  { id: 'releaser', name: '用途放行岗', responsibility: '按已批准决定另办实际放行' },
];
export const dispositions = [
  { id: 'concession', name: '让步接收', purpose: '指定客户（客户以实际依据为准）', next: '独立批准后，另办本次指定客户用途放行。原判定仍不通过。' },
  { id: 'rework', name: '返工', purpose: '指定工序 · 返工任务（编号由服务端生成）', next: '批准只确定返工范围；实际返工、再次检验及后续许可另行办理。本首版不执行返工。' },
  { id: 'scrap', name: '报废处置', purpose: '报废处置用途', next: '批准不等实际报废、库存扣减或费用处理；交仓储及相应责任岗另办。本首版不执行报废。' },
  { id: 'return_supplier', name: '退供应商', purpose: '供应商退回用途', next: '批准不等退供出库、运输或财务结算；交采购、仓储另办。本首版不执行退供。' },
];
export const route = [
  { title: '核原事实', who: '质量与仓储', summary: '看原值、原判定、实际隔离范围和当前缺项。', result: '原检验与实物范围可追；未知项明确责任。', boundary: '原值不修改，检验不通过不能被让步决定改成合格。' },
  { title: '整理处置意见', who: '编制岗', summary: '明确方式、数量、用途与依据，先保存本地意见。', result: '拟处置范围及条件可供独立审阅；尚无正式效力。', boundary: '这是交互原型内的编制步骤，不新增领域命令或假批准。' },
  { title: '独立审阅处置', who: '独立处置审阅岗', summary: '核相同原对象、依据、用途及独立责任。', result: '处置决定；不改变原判定或隔离库存。', boundary: '批准不是放行。返工、报废、退供的实际执行由各自责任岗办理。' },
  { title: '另办用途放行', who: '用途放行岗', summary: '按当前来源、已批准范围与真实余额，再执行部分放行。', result: '真实设计中的放行记录、库存转移及限定用途；此处仅试算。', boundary: '普通 releaseQuantity 有库存转移效力；不是发货、实际耗用，也不等无限用途合格。' },
  { title: '交接与保留余量', who: '质量交仓储 / 下游岗位', summary: '核实际结果、剩余隔离量及当前用途限制。', result: '原判定、批准、放行、库存结果分别可追。', boundary: '下游实际使用仍重核全部条件。未放行余量继续隔离，不能默认整批可用。' },
];
const MICRO = 1000000n;
export function quantityMicros(value) {
  if (!/^(?:0|[1-9][0-9]{0,5})(?:\.[0-9]{1,6})?$/.test(String(value))) return null;
  const [integer, decimal = ''] = String(value).split('.');
  return BigInt(integer) * MICRO + BigInt(decimal.padEnd(6, '0'));
}
export function formatQuantity(value) {
  const integer = value / MICRO;
  const fraction = String(value % MICRO).padStart(6, '0').replace(/0+$/, '');
  return `${integer}${fraction ? `.${fraction}` : ''}`;
}
export function createScenario(id = 'normal') {
  const selected = scenarios.find(item => item.id === id) || scenarios[0];
  const draft = { disposition: 'concession', quantity: '', conditions: '' };
  const unknown = selected.id === 'unknown';
  return {
    scenario: selected.id, persona: unknown ? 'releaser' : 'compiler', draft,
    // caseAvailable 由真端点 page/quality-disposition-reality 决定；没有不合格单与隔离范围时为 false，
    // 四步办理全部阻断，页面上不出现任何合成批次号与数量。
    caseAvailable: false, scopeLimitMicros: null, concessionLimitMicros: null,
    sourceRead: unknown, proposal: unknown ? { ...draft, creator: 'compiler', id: '意见草稿（未编号）' } : null,
    approval: unknown ? { ...draft, approver: 'reviewer', id: '处置决定（未编号）' } : null,
    release: null, unknown, queried: false, error: '', notice: '',
  };
}
const NO_CASE = '现有数据没有不合格单、隔离范围与正式检验单（不合格 0 条、处置范围 0 条、正式检验单 0 张），'
  + '本页没有可处置的隔离批次，不能登记处置意见；先由检验与仓储建立原件。';
export function draftIssue(state) {
  if (!state.caseAvailable) return NO_CASE;
  const amount = quantityMicros(state.draft.quantity);
  if (amount === null || amount <= 0n) return '请输入大于 0、最多六位小数的 kg 数量。';
  if (state.scopeLimitMicros && amount > state.scopeLimitMicros) return '拟处置量不能超过当前隔离范围。';
  if (state.draft.disposition === 'concession' && state.concessionLimitMicros && amount > state.concessionLimitMicros) return '现有客户依据不支持该数量；扩大范围须另行取得依据。';
  if (state.draft.conditions.trim().length === 0 || state.draft.conditions.length > 2000) return '请写清适用条件（1—2000 字）；备注不能代替正式证据。';
  return '';
}
export function scenarioIssue(state) {
  if (state.unknown) return '原放行结果未知；仅允许查询原尝试，不再次提交。';
  if (state.scenario === 'missing') return '当前实物范围来源不完整，需仓储与质量补齐原来源。';
  if (state.scenario === 'scope') return '指定客户授权待补，当前用途不准入。';
  if (state.scenario === 'changed') return '采用依据版本变化，须重新准备及复核批准。';
  return '';
}
export function approvalIssue(state) {
  if (state.release) return '本次已登记放行结果，原批准与事实保留。';
  if (state.approval) return '本次处置决定已登记，请查看原决定及后续责任。';
  if (!state.proposal) return '先由编制视图保存本地处置意见。';
  if (state.persona !== 'reviewer') return '需切换到独立处置审阅的当前责任视图。';
  return scenarioIssue(state) || draftIssue(state);
}
export function releaseIssue(state) {
  if (state.release) return '本次已放行，不能重复登记。剩余隔离量另有责任。';
  if (state.unknown) return scenarioIssue(state);
  if (!state.caseAvailable) return NO_CASE;
  if (!state.approval) return '处置尚未批准，不能执行用途放行。';
  if (state.approval.disposition !== 'concession') return '本首版仅支持让步后的部分用途放行；此处置的实际执行交原责任岗。';
  if (state.persona !== 'releaser') return '需切换到用途放行的当前责任视图。';
  return scenarioIssue(state);
}
export function qualityReducer(state, action) {
  if (action.type === 'scenario') return { ...createScenario(action.id), caseAvailable: state.caseAvailable, scopeLimitMicros: state.scopeLimitMicros, concessionLimitMicros: state.concessionLimitMicros };
  // 真端点回来后写入真实底数；available=false 时后续每一步都被阻断。
  if (action.type === 'case') return { ...state, caseAvailable: action.available === true, scopeLimitMicros: action.scopeLimitMicros ?? null, concessionLimitMicros: action.concessionLimitMicros ?? null };
  if (action.type === 'persona') return personas.some(p => p.id === action.id) ? { ...state, persona: action.id, error: '', notice: '' } : state;
  if (action.type === 'read') return { ...state, sourceRead: true, notice: '已查看原事实；此操作不批准、不放行。', error: '' };
  if (action.type === 'edit') {
    if (state.release || state.unknown || state.approval || state.persona !== 'compiler') return state;
    const defaults = { concession: '仅限本次实际客户与订单；保留壁厚偏差说明，禁止转作一般生产用途。', rework: '仅交本次返工任务；实际返工后另办检验及后续许可。', scrap: '仅批准本范围报废处置；实际库存扣减及费用另交责任岗办理。', return_supplier: '仅批准本范围退供应商处置；实际出库、运输和结算另行办理。' };
    const patch = action.patch.disposition ? { ...action.patch, conditions: defaults[action.patch.disposition] || '' } : action.patch;
    return { ...state, draft: { ...state.draft, ...patch }, proposal: null, error: '', notice: '意见已变更，须重新整理后交独立审阅。' };
  }
  if (action.type === 'propose') {
    const error = state.persona !== 'compiler' ? '由编制视图整理意见。' : state.approval || state.release || state.unknown ? '已有决定或原尝试，不能覆盖原意见。' : !state.sourceRead ? '先查看原检验与隔离范围。' : draftIssue(state);
    return error ? { ...state, error } : { ...state, proposal: { ...state.draft, creator: 'compiler', id: '意见草稿（未编号）' }, error: '', notice: '本地意见已整理，交独立处置审阅岗审阅；库存未变。' };
  }
  if (action.type === 'approve') {
    const error = approvalIssue(state);
    return error ? { ...state, error } : { ...state, approval: { ...state.proposal, approver: 'reviewer', id: '处置决定（未编号）' }, error: '', notice: '本地处置决定已登记；原判定和隔离库存未变。' };
  }
  if (action.type === 'release') {
    const error = releaseIssue(state);
    if (error) return { ...state, error };
    const amount = quantityMicros(state.approval.quantity);
    if (amount === null || amount <= 0n) return { ...state, error: '原批准量不满足本案例边界。' };
    const limit = state.scopeLimitMicros;
    return { ...state, release: { id: '放行记录（未编号）', receipt: '放行回执（未编号）', attempt: '原尝试（未编号）', inventoryTxn: '库存转移（未编号）', quantity: formatQuantity(amount), remaining: limit ? formatQuantity(limit - amount) : '未登记', purpose: 'specified_customer', customer: '以实际客户依据为准', sourceLocation: '隔离库（按实际库位）', destinationLocation: '受限可用库（按实际库位）' }, error: '', notice: '试算部分放行已登记；保留用途限制，尚未发货或耗用。' };
  }
  if (action.type === 'query') return state.unknown ? { ...state, queried: true, error: '', notice: '查询仍未确认。原 key 保留，未触发再次放行。' } : state;
  return state;
}
