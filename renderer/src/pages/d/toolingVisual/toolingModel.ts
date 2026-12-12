// @ts-nocheck — 视觉稿移植（九十节）
export const caseDefinitions = [
  { id: "new", title: "新模具资料登记与验收", code: "M-2026-401", note: "先登记模具资料，再办理首次验收与保管交接。" },
  { id: "missing", title: "试模资料不齐，等待补充", code: "M-2026-402", note: "试模和保证资料尚未齐全，需补充后继续验收。" },
  { id: "maintenance", title: "维修后的模具复验", code: "M-2026-403", note: "查看维修记录并办理复验，恢复使用资格另行确认。" },
  { id: "unknown", title: "验收提交结果待确认", code: "M-2026-404", note: "核对原验收记录的处理结果，避免重复提交。" }
];
export const roles = [{ id: "master", name: "林工 · 另授模具主数据" }, { id: "publisher", name: "周工 · 另授定义发布" }, { id: "technical", name: "王工 · 获权技术验收" }];
export const route = [
  { title: "认清身份与原依据", who: "模具管理 / 技术岗", before: "原模具、正式定义、物料/权属、真实腔数、规格/设备Scope及当前basis。", done: "身份与版本可追，未知不补造默认值。", boundary: "定义receivedOn不是交接接收腿；实际保管/资格/占用分别核。" },
  { title: "编制并发布定义", who: "另授主数据及发布岗", before: "create/revise保原草稿；完整证据/政策、摘要、依赖报告及生效时点。", done: "正式定义与转换记录；新资产仅pending_qualification。", boundary: "发布不授技术资格、不补收货、不重置寿命或付款。" },
  { title: "按真实basis验收", who: "获权独立技术责任", before: "inspection、试模、保证、请求适配Scope和准确首次/维修/再评估/观察basis。", done: "真实accepted/rejected/restricted与qualificationEffect分别可追。", boundary: "维修复验accepted只awaiting_maintenance_restore；技术观察不发资格。" },
  { title: "保管两腿交接", who: "MOLD-02 发出/接收本人", before: "prepare只筹备；dispatch记录真实发出，receive按同transfer/原dispatch签认。", done: "真实位置/control/head与接收事件；归还也重走两实际腿。", boundary: "本包只读交接，不造借还按钮；receive仅interactive_desktop，不能AI/管理员代签。" },
  { title: "交计划与现场重核", who: "计划 / 现场；MOLD-03", before: "当前资格/适配、真实内部到位、占用/hold、维护、寿命与质量等完整条件。", done: "由原责任动作决定新用途；MOLD01不授开机或派工许可。", boundary: "ready不等已到位/空闲；accept不等恢复、报工、寿命清零或费用已付。" }
];
function makeCase(id) {
  const existing = id !== "new";
  return { id, role: id === "new" ? "master" : "technical", form: { code: caseDefinitions.find((x) => x.id === id).code, cavityCount: existing ? "2" : "", item: "bound", owner: "none", receivedOn: "", reason: "依据原图纸及身份记录登记，不把资产定义当技术资格。" }, draft: null, publication: existing ? { id: caseDefinitions.find((x) => x.id === id).code, definition: "DEFINITION-2026-v3", effect: "definition_only", technicalGranted: false } : null, assetState: id === "maintenance" ? "repair" : "pending_qualification", objectVersion: id === "new" ? null : "3", acceptForm: { decision: "accepted", scope: "supported", reason: "按原检验、试模、保证与真实资格依据核本次技术结论。" }, acceptance: null, history: [], sourceRead: false, confirmation: null, unknown: id === "unknown" ? { key: "MOLD-ACCEPT-UNKNOWN-2026-404", action: "mold.accept", basis: "initial_definition", input: "ACCEPT-INPUT-2026-404", moldVersion: "3" } : null, queried: false, error: "", notice: "" };
}
export function initialToolingState() {
  return { selected: "new", cases: Object.fromEntries(caseDefinitions.map((x) => [x.id, makeCase(x.id)])) };
}
export const currentCase = (s) => s.cases[s.selected];
export const basis = (c) => c.id === "maintenance" ? "maintenance" : "initial_definition";
export function taskStatus(c) {
  if (c.unknown) return "原验收未知 · 查原key";
  if (c.acceptance) return c.acceptance.effect === "awaiting_maintenance_restore" ? "复验已记 · 待独立恢复" : c.acceptance.effect === "granted_initial" ? "首次资格已授 · 位置另核" : c.acceptance.effect === "restricted" ? "受限结论已记" : "负结论已记 · 未授资格";
  if (c.publication) return c.id === "maintenance" ? "维修事实保留 · 待复验" : "定义已在 · 待资格";
  return c.draft ? "草稿已记 · 待发布" : "待编制真实定义";
}
export function formIssue(c) {
  const f = c.form;
  if (!f.code.trim() || f.code.length > 64) return "填写真实模具码（最多64字符），不以位置或名称猜身份。";
  if (!/^[1-9]\d{0,9}$/.test(f.cavityCount) || Number(f.cavityCount) > 2147483647) return "明确正整数腔数；未知保持编制中，不默认1。";
  if (f.receivedOn && (!/^\d{4}-\d{2}-\d{2}$/.test(f.receivedOn) || Number.isNaN(Date.parse(f.receivedOn)))) return "receivedOn为真实date或NULL，不补午夜时间。";
  if (!f.reason.trim()) return "说明原依据与本次登记原因。";
  return "";
}
export function reviewToken(c, phase) {
  return phase === "publish" ? c.draft?.revision || "" : JSON.stringify({ version: c.objectVersion, basis: basis(c), form: c.acceptForm });
}
export function issue(c, action) {
  if (action === "query") return c.unknown ? "" : "当前无原验收未知。";
  if (["create", "revise", "publish"].includes(action)) {
    if (c.id !== "new") return "本首包既有资产只读原定义，不另造重定义周期。";
    if (c.publication) return "定义已正式发布，不覆盖原内容或重复物化。";
    if (c.role !== (action === "publish" ? "publisher" : "master")) return "主数据编制/发布另授职责，当前责任岗不承担本步。";
    if (action === "create" && c.draft) return "已有草稿，按原版本修订。";
    if (action === "revise" && !c.draft) return "先登记本草稿。";
    if (action !== "publish") return formIssue(c);
    if (!c.draft) return "先登记可审阅草稿。";
    if (JSON.stringify(c.form) !== JSON.stringify(c.draft.content)) return "有未保存变更，先修订草稿，不沿用旧摘要。";
    if (!c.sourceRead) return "本轮先看完整原依据。";
    if (c.confirmation?.phase !== "publish" || c.confirmation.token !== reviewToken(c, "publish")) return "核本草稿修订的完整摘要/依赖/校验资料，不沿旧确认。";
    return "";
  }
  if (action === "accept") {
    if (c.unknown) return "原验收结果未知，保同一输入/basis/key，只核原结果。";
    if (c.acceptance) return "本次验收已记录，原事实保留，不重复执行。";
    if (!c.publication) return "先发布真实模具定义；发布仍只是待资格。";
    if (c.role !== "technical") return "由获权技术验收责任岗承担，不能主数据发布后自推验收。";
    if (!c.sourceRead) return "先看当前资格依据、检验/试模/保证和请求Scope。";
    if (!c.acceptForm.reason.trim()) return "明确本次技术结论原因。";
    if (c.acceptForm.decision === "accepted" && c.id === "missing") return "试模报告与保证修订缺源；不能授正向资格。真实负结论可有据记录。";
    if (c.acceptForm.decision === "accepted" && c.acceptForm.scope !== "supported") return "请求Scope超出已核规格/设备，不借原保证扩大准用。";
    if (c.confirmation?.phase !== "accept" || c.confirmation.token !== reviewToken(c, "accept")) return "核本对象/版本/basis/结论/Scope相同的本轮资料；编辑后重核。";
    return "";
  }
  return "";
}
function reduceCase(c, a) {
  if (a.type === "role") return roles.some((r) => r.id === a.id) ? { ...c, role: a.id, confirmation: null, error: "", notice: "" } : c;
  if (a.type === "read") return { ...c, sourceRead: true, error: "", notice: "已查看本轮原依据；不签发批准、资格或接收。" };
  if (a.type === "confirm") return { ...c, confirmation: { phase: a.phase, token: reviewToken(c, a.phase) }, error: "", notice: "只确认看过同范围预置原资料，不生成批准。" };
  if (a.type === "edit") {
    if (c.publication) return c;
    return { ...c, form: { ...c.form, ...a.patch }, confirmation: null, error: "", notice: "" };
  }
  if (a.type === "editAccept") {
    if (c.acceptance || c.unknown) return c;
    return { ...c, acceptForm: { ...c.acceptForm, ...a.patch }, confirmation: null, error: "", notice: "" };
  }
  const error = issue(c, a.type);
  if (error) return { ...c, error, notice: "" };
  if (a.type === "query") return { ...c, queried: true, error: "", notice: "原回执仍未确认，原key保留，未再次验收。" };
  if (a.type === "create" || a.type === "revise") {
    const v = a.type === "create" ? "1" : String(BigInt(c.draft.version) + 1n);
    return { ...c, draft: { id: "MOLD-DRAFT-2026-401", version: v, revision: `MOLD-DRAFT-2026-401-R${v}`, content: { ...c.form } }, confirmation: null, history: [...c.history, { kind: a.type === "create" ? "master.mold.createDraft" : "master.mold.reviseDraft", version: v }], error: "", notice: "合成草稿已记录，未生成正式资产资格。" };
  }
  if (a.type === "publish") return { ...c, publication: { id: c.form.code, definition: "DEFINITION-2026-v4", sourceDraft: c.draft.revision, effect: "created_pending_qualification", technicalGranted: false }, assetState: "pending_qualification", objectVersion: "1", confirmation: null, history: [...c.history, { kind: "master.mold.publishDraft", version: c.draft.version }], error: "", notice: "新定义已发布；technicalQualificationGranted=false，仅待资格。保管/寿命/费用未变。" };
  if (a.type === "accept") {
    const decision = c.acceptForm.decision;
    const effect = decision === "restricted" ? "restricted" : decision === "rejected" ? "not_granted" : basis(c) === "maintenance" ? "awaiting_maintenance_restore" : "granted_initial";
    const state = effect === "granted_initial" ? "ready" : effect === "restricted" ? "pending_qualification" : c.assetState;
    const acceptance = { id: `ACCEPTANCE-2026-${c.id}`, decision, effect, basis: basis(c), scope: c.acceptForm.scope, inspection: `DRILL-INSPECTION-${c.id}`, state, custodyChanged: false, financialPaymentEffect: false, sourceMoldVersion: c.objectVersion, originalInput: `DRILL-ACCEPT-INPUT-${c.id}` };
    return { ...c, acceptance, assetState: state, objectVersion: String(BigInt(c.objectVersion) + 1n), confirmation: null, history: [...c.history, { kind: "mold.accept", decision, effect }], error: "", notice: effect === "awaiting_maintenance_restore" ? "维修复验已记录；资产未直接ready，restoreQualified及完整当前门另办。" : effect === "granted_initial" ? "首次技术资格已记录；真实位置/保管/占用/用途另核，不是开机许可。" : "真实负/受限结论已保留，未授正向资格。" };
  }
  return c;
}
export function toolingReducer(s, a) {
  if (a.type === "begin_review_session") return { ...s, cases: Object.fromEntries(Object.entries(s.cases).map(([id, c]) => [id, { ...c, sourceRead: false, confirmation: null }])) };
  if (a.type === "select") return s.cases[a.id] ? { ...s, selected: a.id } : s;
  return { ...s, cases: { ...s.cases, [s.selected]: reduceCase(currentCase(s), a) } };
}
