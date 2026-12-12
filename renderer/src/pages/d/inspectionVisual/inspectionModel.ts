// @ts-nocheck — 视觉稿移植（八十九节）
export const taskDefinitions = [
  { id: "normal", title: "登记一件实样并完成原值记录", lot: "", label: "待采样", note: "固定尺寸标准 v3；一件实样对应一个 sampleUse。原值提交与质量放行分开。" },
  { id: "missing", title: "有失败原值，同时存在缺测", lot: "", label: "资料未齐", note: "壁厚已有失败原值，硬度未测。不能把总体 incomplete 简化成齐全 rejected。" },
  { id: "unknown", title: "核原测量尝试的未知效果", lot: "", label: "原尝试未知", note: "保留原尝试与执行 key，只查证、追加原效果，不发另一条测量补回执。" },
  { id: "retest", title: "比较原测与复测，明确本集选择", lot: "", label: "复测待选择", note: "原测与复测原值都保留；复测批准不能代替结果选择批准。" },
  { id: "changed", title: "来源版本变化，回完整准备", lot: "", label: "当前来源变化", note: "历史固定方法与观察保留；当前采用依据已变化，不借旧来源新开测或提交权威结果。" }
];
// H5（2026-12-12）：三个"责任视图"原来挂「林工 / 陈工 / 周工」虚构人名，违反「人名永不合成」。
// 真库 inspection 1 行（LEGACY 锚点）、inspection_result 0 行，没有任何记录能证明这三人存在。
// 按 F5 同口径只留岗位职能名，视图切换仍只是业务核对，不授真实权限。
export const roles = [{ id: "collector", name: "采样与保管岗" }, { id: "measurer", name: "实际测量与记录岗" }, { id: "reviewer", name: "获权核对与选择岗" }];
// 本会话内的观察身份键：只表示"首测 / 复测"这个逻辑位置，不冒充真实观察编号。
export const OBS_FIRST = "first-observation", OBS_RETEST = "retest-observation";
export const workflow = [
  { title: "核任务与固定标准", who: "检验岗位", before: "真实检验、批次、固定计划和逐来源采样义务。", done: "方法、当时校准和人员可核；缺项保留。", boundary: "页面可见不等于设备绑定或正式调用准入。" },
  { title: "登记实样与保管", who: "采样与保管岗", before: "真实样件身份、采样时间、实际采样人及交接凭据。", done: "collection、piece、requirement与sampleUse分别有身份。", boundary: "同件复测不新增样本数；保管在外不能仅凭物理available复用。" },
  { title: "准备、开始、逐件效果", who: "实际测量 / 状态报告岗", before: "先reserve；实际开始记录另需启动依据。", done: "原attempt、逐件outcome、实际操作者和报告人可追。", boundary: "确证未开始取消需fence证据；失败可能消耗/损坏；unknown只核原尝试。" },
  { title: "原观察与本集选择", who: "检验员 / 获权选择责任岗", before: "原值、来源、校准、物理outcome、全部候选及选择依据。", done: "每个use在本结果集只选一条；复测未选原值仍保留。", boundary: "不能自动选最新或最合格；选择批准不同于复测执行批准。" },
  { title: "提交记录与判定理解", who: "记录责任岗交质量处置", before: "完整声明measured / missing / NA及initial或correction。", done: "新resultSet与原观察/选择映射；判定解释与放行另层。", boundary: "incomplete/recorded保持hold；有失败未齐保knownFailure；提交不自动搬库存或放行。" }
];
export const statusNames = { none: "待准备", reserved: "已准备 · 未确认开始", started: "实际已开始", completed: "尝试完成", failed: "测量失败", cancelled: "确证未开始取消", unknown: "效果未知" };
export const physicalNames = { available: "可用", reserved: "已保留", consumed: "已消耗", unusable: "不可用", unknown: "未知" };
export const custodyNames = { in_storage: "已在库保管", in_operation: "作业中", transferred_out: "已转出待接收", disposed: "已处置", unknown: "保管未知" };
// 原观察的"物理来源 / 实际测量人 / 测量时刻"在本会话里没有真源：一律空串，
// 由操作者按真实记录填写；不再造 DEMO-* 编号、虚构人名或写死时刻。
const observation = (id, value, attempt = "") => ({ id, value, attempt, physicalOrigin: "", valueOrigin: "manual_entry", measurer: "", measuredAt: "" });
function makeCase(id) {
  // H5：五条场景入口保留，但原来 makeCase 按 id 预置的 collection / piece / attempt /
  // observations / 0.86 / 0.94 / 林工保管 / 留样柜 A-02 / DEMO-EXEC-* 全是本机造的。
  // 真库没有一条检验记录，故所有案例一开始都同源空态；差异只留在 taskDefinitions 的场景说明里。
  const unknown = id === "unknown";
  return { id, role: "collector", sourceRead: false, collection: false, collectionStatus: "active",
    piece: { physical: unknown ? "unknown" : "unknown", custody: "unknown", keeper: "", location: "", retention: "" },
    attempt: null, history: [], observations: [], draftValue: "", draftEffect: "", draftOperator: "",
    draftFailed: false, cancelProof: false, evidence: "absent", choice: "", choiceApproval: false,
    selectionReason: "", versions: [], managementProof: "", amendment: "", amendments: [],
    retentionExtended: false, queried: false, notice: "", error: "" };
}

export function initialInspectionState() {
  return { selected: "normal", cases: Object.fromEntries(taskDefinitions.map((t) => [t.id, makeCase(t.id)])) };
}
// Queue copy is derived from recorded per-case state; initial task metadata is not status.
export function queueStatus(c) {
  if (c.attempt?.status === "unknown") return "原尝试未知 · 待取证";
  if (c.piece.custody === "disposed") return "样件已处置 · 保历史";
  if (c.collectionStatus !== "active") return "集合隔离 · 待核对";
  const latest = c.versions.at(-1);
  if (latest && !(c.id === "retest" && c.versions.length === 1)) {
    if (latest.state === "incomplete") return "已记录 · 资料未齐";
    if (latest.state === "rejected") return "已记录 · 待处置";
    return latest.mode === "correction" ? "已更正 · 待用途核对" : "已记录 · 待用途核对";
  }
  if (c.id === "retest") return "复测待选择";
  if (c.attempt?.status === "cancelled") return "未开始已取消";
  if (c.attempt?.status === "failed") return "测量失败 · 待补证";
  if (c.attempt?.status === "started") return "实际测量中";
  if (c.attempt?.status === "reserved") return "已准备 · 待核实际开始";
  if (c.attempt && !c.attempt.operator) return "实际操作者待核";
  if (c.observations.length) return "原观察待提交";
  if (c.attempt?.status === "completed") return "效果已记录 · 待原值";
  return c.collection ? "已采样 · 待准备测量" : "待采样";
}
export function currentCase(s) {
  return s.cases[s.selected];
}
function fail(c, error) {
  return { ...c, error, notice: "" };
}
function ok(c, patch, notice) {
  return { ...c, ...patch, error: "", notice };
}
export function blocked(c, action) {
  const physicalOpen = ["reserved", "started", "unknown"].includes(c.attempt?.status);
  if (action === "query") return c.attempt?.status === "unknown" ? "" : "当前不是原未知尝试。";
  if (action === "reconcile") return c.attempt?.status !== "unknown" ? "仅对原未知尝试追加取证。" : c.role !== "reviewer" ? "由获权核对责任岗办理。" : c.evidence !== "complete" ? "需要同一原执行 key 的实际效果证据及已有核对批准。" : "";
  if (action === "collect") return c.collection ? "已有原采样，不重复登记。" : c.role !== "collector" ? "由采样视图登记。" : !c.sourceRead ? "先查看固定标准和原任务来源。" : "";
  if (!c.collection) return "先登记真实采样与样件。";
  if (action === "reserve") return c.id === "changed" ? "当前采用来源变化，回完整准备。" : c.attempt ? "本包只示范一次初始尝试；已有尝试不换 key 重做。" : c.role !== "measurer" ? "由实际测量责任岗准备。" : c.collectionStatus !== "active" ? "采样集合当前不可用于新尝试。" : c.piece.physical !== "available" || c.piece.custody !== "in_storage" ? "样件物理与保管状态不满足本次准备。" : "";
  if (action === "start") return c.attempt?.status !== "reserved" ? "只记录原reserved尝试的实际开始。" : c.role !== "measurer" ? "由测量责任岗核实际开始。" : "";
  if (action === "cancel") return c.attempt?.status !== "reserved" ? "开始、失败或未知都不能取消成未开始。" : !c.cancelProof ? "须具备确证未开始与封锁后续派发的两份原证据。" : c.role !== "measurer" ? "由获权状态报告视图办理。" : "";
  if (action === "outcome") return c.attempt?.status !== "started" ? "先核实际开始；未知尝试另走原尝试取证。" : c.role !== "measurer" ? "由实际测量/报告视图记录。" : "";
  if (action === "observe") return c.observations.length ? "已有原值不能覆盖；复测须另有原尝试与批准。" : c.attempt?.status !== "completed" || c.attempt.effect === "unknown" || !c.attempt.operator ? "物理效果或实际操作者未齐，不能冒实测原值。" : !/^\d{1,3}(\.\d{1,6})?$/.test(c.draftValue) ? "请输入本案例非负十进制原值，最多六位小数。" : c.role !== "measurer" ? "由真实记录责任岗录入。" : "";
  if (action === "submit") return c.id === "changed" ? "当前来源变化，保历史并回完整准备。" : !c.sourceRead ? "先看固定来源与全部候选。" : !c.observations.length ? "本包该分支尚无可提交原观察，不能制造结果。" : !c.selectionReason.trim() ? "填写本次选择理由。" : c.choice === OBS_RETEST && (!c.choiceApproval || c.role !== "reviewer") ? "采用复测值须另有结果选择批准，由获权视图核；复测执行批准不替代。" : c.role === "collector" ? "采样视图不提交检验结果。" : c.collectionStatus !== "active" || c.piece.custody === "disposed" ? "当前样件/采样采用条件变化，不能沿旧准备提交。" : c.versions.at(-1)?.chosen === c.choice && c.versions.length ? "当前选择已记录，本包不重复出生同一结果集。" : "";
  if (["transfer", "retention", "dispose", "availability", "amend"].includes(action)) return c.role !== "collector" ? "由采样保管责任岗核原责任。" : physicalOpen ? "原尝试尚未终结，先核原逐件效果。" : c.managementProof !== action ? "先查看对应原证据、影响快照与已有批准。" : c.piece.custody === "disposed" ? "本样件已处置，不伪恢复。" : "";
  return "";
}
function reduceCase(c, a) {
  if (a.type === "role") return roles.some((r) => r.id === a.id) ? ok(c, { role: a.id }, "当前责任岗已切换。") : c;
  if (a.type === "read") return ok(c, { sourceRead: true }, "已查看固定来源；不等来源批准、测量或放行。");
  if (a.type === "draft") {
    const allowed = ["draftValue", "draftEffect", "draftOperator", "draftFailed", "cancelProof", "evidence", "choice", "choiceApproval", "selectionReason", "managementProof", "amendment"];
    return { ...c, ...Object.fromEntries(Object.entries(a.patch).filter(([k]) => allowed.includes(k))), error: "", notice: "" };
  }
  const error = blocked(c, a.type);
  if (error) return fail(c, error);
  if (a.type === "collect") return ok(c, { collection: true }, "试算采样登记：collection、piece、requirement/use分别留身份，未启动测量。");
  if (a.type === "reserve") return ok(c, { attempt: { id: "", key: "", status: "reserved", effect: null, operator: null, outcomeRevision: 0 }, piece: { ...c.piece, physical: "reserved" } }, "只准备原尝试；没有启动仪器。");
  if (a.type === "start") return ok(c, { attempt: { ...c.attempt, status: "started" }, piece: { ...c.piece, custody: "in_operation" } }, "记录合成既有实际开始及受控人工派工依据；没有发送仪器指令。");
  if (a.type === "cancel") return ok(c, { attempt: { ...c.attempt, status: "cancelled", effect: "not_started" }, piece: { ...c.piece, physical: "available", custody: "in_storage" }, history: [...c.history, { kind: "cancel_before_start", key: c.attempt.key }] }, "原尝试确证未开始，按原fence证据取消；不是失败测量。");
  if (a.type === "outcome") {
    const effect = c.draftEffect, unknown = effect === "unknown", operator = c.draftOperator === "unknown" ? null : roles.find((r) => r.id === "measurer").name;
    return ok(c, { attempt: { ...c.attempt, status: unknown ? "unknown" : c.draftFailed ? "failed" : "completed", effect, operator, outcomeRevision: 1 }, piece: { ...c.piece, physical: unknown ? "unknown" : effect === "consumed" ? "consumed" : effect === "damaged" ? "unusable" : "available" }, history: [...c.history, { kind: "piece_outcome", effect, operator, reporter: roles.find((r) => r.id === "collector").name, revision: 1 }] }, "逐件实际效果已在当前记录；完成/失败与物理消耗、实际身份分轴。");
  }
  if (a.type === "query") return ok(c, { queried: true }, "原事件查询仍未确认；未查到不授权重发。");
  if (a.type === "reconcile") return ok(c, { attempt: { ...c.attempt, status: "completed", effect: "consumed", operator: roles.find((r) => r.id === "measurer").name, outcomeRevision: c.attempt.outcomeRevision + 1 }, piece: { ...c.piece, physical: "consumed" }, history: [...c.history, { kind: "original_reconciliation", key: c.attempt.key, previousRevision: c.attempt.outcomeRevision, effect: "consumed", operator: roles.find((r) => r.id === "measurer").name, reporter: roles.find((r) => r.id === "collector").name }] }, "按预置合成原事件证据追加原效果：已消耗。原key与旧unknown保留，未重新测量。");
  if (a.type === "observe") return ok(c, { observations: [...c.observations, observation(OBS_FIRST, c.draftValue)] }, "原观察已追加保存；不是结果集提交，不改物理尝试。");
  if (a.type === "submit") {
    const chosen = c.observations.find((o) => o.id === c.choice);
    if (!chosen) return fail(c, "所选原观察不存在。");
    const incomplete = c.id === "missing";
    const failing = Number(chosen.value) < 0.9;
    const revision = { id: `本机结果集-${c.versions.length + 1}`, mode: c.versions.length ? "correction" : "initial", previous: c.versions.at(-1)?.id || null, chosen: c.choice, knownFailure: c.observations.some((o) => Number(o.value) < 0.9), state: incomplete ? "incomplete" : failing ? "rejected" : "accepted", missing: incomplete ? "硬度：instrument_unavailable / whole_characteristic / no_physical_sample" : null };
    return ok(c, { versions: [...c.versions, revision] }, "试算新结果集与选择映射已登记；消费判定解释另层，未放行库存。");
  }
  if (a.type === "transfer") return ok(c, { piece: { ...c.piece, custody: "in_storage", keeper: "", location: "保管地点待核" }, history: [...c.history, { kind: "confirmed_storage", receipt: "本机登记（无真实收据号）" }] }, "按已确认收据移交保管；物理状态保持。");
  if (a.type === "retention") return c.retentionExtended ? fail(c, "本次延期已登记，不重复追加。") : ok(c, { piece: { ...c.piece, retention: "" }, retentionExtended: true, history: [...c.history, { kind: "extend_retention", approval: "本机登记（无真实批准号）" }] }, "延期已登记；消耗/不可用状态不变，未再生样件。");
  if (a.type === "dispose") return ok(c, { piece: { ...c.piece, physical: c.piece.physical === "consumed" ? "consumed" : "unusable", custody: "disposed" }, history: [...c.history, { kind: "destroyed", approval: "本机登记（无真实批准号）", impact: "本机影响记录" }] }, "按合成已批准范围记录实际销毁；原测量及留样历史不删除。");
  if (a.type === "availability") {
    if (c.collectionStatus === "invalidated") return fail(c, "已失效集合不借解除隔离恢复。");
    const status = c.collectionStatus === "active" ? "quarantined" : "active";
    return ok(c, { collectionStatus: status, history: [...c.history, { kind: status === "active" ? "unquarantine" : "quarantine", impact: "本机集合状态变更" }] }, "仅更新集合可用性；不修复未知、消耗或保管状态。");
  }
  if (a.type === "amend") return !c.amendment.trim() ? fail(c, "填写追加说明，不替换原采样身份。") : ok(c, { amendments: [...c.amendments, { id: `本机追加-${c.amendments.length + 1}`, previous: c.amendments.at(-1)?.id || null, text: c.amendment }], amendment: "" }, "追加description_supplement，原批次/方法/样件与原采样事实不覆盖。");
  return c;
}
export function inspectionReducer(s, a) {
  if (a.type === "begin_review_session") {
    return { ...s, cases: Object.fromEntries(Object.entries(s.cases).map(([id, c2]) => [id, {
      ...c2,
      sourceRead: false,
      cancelProof: false,
      evidence: "absent",
      choiceApproval: false,
      managementProof: ""
    }])) };
  }
  if (a.type === "select") return s.cases[a.id] ? { ...s, selected: a.id } : s;
  const c = currentCase(s);
  return { ...s, cases: { ...s.cases, [s.selected]: reduceCase(c, a) } };
}
