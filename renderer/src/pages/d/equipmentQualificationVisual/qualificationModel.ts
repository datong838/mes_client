// @ts-nocheck — 视觉稿移植（九十节）
import {isOffsetDateTime} from '../../../components/visualShared/calendarTime';
export const actions = { accept: { code: "maintenance.recordAcceptance", label: "登记这次独立验收", role: "inspector" }, restore: { code: "equipment.restoreAccepted", label: "按所选依据有限恢复", role: "authority" }, restrict: { code: "equipment.restrictQualification", label: "登记本Scope资格限制", role: "authority" } };
export const roles = [{ id: "inspector", name: "赵工 · 独立验收人" }, { id: "same-person", name: "陈工另一账号 · 同维修自然人（不独立）" }, { id: "authority", name: "周工 · 恢复/限制责任" }];
export const tasks = [{ id: "maintenance", code: "YR-2026-901", title: "维修后双类验收与有限恢复", note: "同完工basis，先安全再功能；第二类齐备才实际产生工单验收事件。" }, { id: "commissioning", code: "YR-2026-902", title: "新设备投用后的独立验收", note: "真实commissioning basis，无维修单，orderControl与验收事件均NULL。" }, { id: "future", code: "YR-2026-903", title: "已有两类通过 · 明日有效窗", note: "已完成独立来源可恢复，但validFrom未到，不显示当前可开工。" }, { id: "recheck", code: "YR-2026-904", title: "已恢复依据的失败/不确定复验", note: "按同basis当前依赖限制，保旧不可变restoration。" }, { id: "unrelated", code: "YR-2026-905", title: "另一历史basis的复验", note: "不相关历史fail不无差别撤销当前Scope资格。" }, { id: "hold", code: "YR-2026-906", title: "双类通过但本Scope仍有现实hold", note: "完整源有未解决约束，不把两类通过当全门齐。" }, { id: "uninitialized", code: "YR-2026-907", title: "尚无资格头 · 有据限制", note: "uninitialized是选择，服务锁设备父核absence；不提前造control或版本。" }, { id: "missing", code: "YR-2026-908", title: "必要原件/独立身份来源缺失", note: "源不完整不当现场unknown，不签独立通过或恢复。" }, { id: "unknown", code: "YR-2026-909", title: "原有限恢复提交未知", note: "保原key、同basis两验收、Scope和窗口，只查询原回执。" }];
export const route = [{ title: "先核依据与独立性", who: "验收人与设备责任", before: "同设备真实maintenance(order/completion)或commissioning，全部实际维修自然人/提交人和验收人；当前资格与原恢复。", after: "区分可登记真实检验事实、可形成工单验收、可恢复哪一Scope。", boundary: "不同账号不等不同人；资料缺页不当现场测量unknown。" }, { title: "实际检查与原值", who: "独立验收人", before: "受准profile、真实checkedAt和普通原件；每项numeric/text/boolean/unknown恰一，false合法。", after: "不可变acceptance/test及完整inputIndex→lineNo→testId映射。", boundary: "未知必检不pass，产品试产不替代安全/功能。" }, { title: "双类与工单验收", who: "验收结果写入责任", before: "同basis安全/功能都pass，必要独立性/材料与真实完工门齐；按实际策略。", after: "维修必要两类齐才实际accept_work；投用无工单且两个order字段NULL。", boundary: "验收不恢复资格；单类结果不预造未来工单事件。" }, { title: "有限恢复与停机观察", who: "有权恢复责任", before: "真实equipment→resource、两类验收ID、受准Scope/窗口/准确批准，全部未决故障/hold/材料/质量；逐停机id/版/实际结束原件。", after: "真实restoration及ready/limited_ready本次结果，只有明确选择的停机结束。", boundary: "无开机命令、不自动idle/清hold/放产品质量/重排。" }, { title: "看当前效力与再检", who: "现场/计划/设备责任", before: "fresh截点、validFrom/Until、最早依赖及相关Scope新fail/inconclusive。", after: "未来/过期/失效分清；旧恢复原件保留，必要限制只对实际相关依据。", boundary: "原posted结果不等永久开工权；unknown只查原key。" }];
export const kindLabel = { safety: "安全验收", function: "功能验收", product_trial: "产品试产检查" };
export function fixed(v) {
  if (!/^-?(0|[1-9]\d{0,17})(\.\d{1,12})?$/.test(v)) return null;
  const negative = v[0] === "-", s = negative ? v.slice(1) : v, [w, f = ""] = s.split(".");
  return (BigInt(w) * 1000000000000n + BigInt(f.padEnd(12, "0"))) * (negative ? -1n : 1n);
}
const time = isOffsetDateTime;
const testsFor = (k) => k === "safety" ? [{ testCode: "INSULATION", kind: "numeric", value: "2.5", uom: "MΩ", unknown: false, reason: "" }, { testCode: "LEAK_FOUND", kind: "boolean", value: false, uom: null, unknown: false, reason: "" }] : k === "function" ? [{ testCode: "CONTINUOUS_RUN", kind: "text", value: "连续运行正常", uom: null, unknown: false, reason: "" }, { testCode: "TEMP_DRIFT", kind: "numeric", value: "0.03", uom: "℃", unknown: false, reason: "" }] : [{ testCode: "PRODUCT_TRIAL_NOTE", kind: "text", value: "关联真实产品检验，设备验收不解除产品质量锁。", uom: null, unknown: false, reason: "" }];
const basis = (id) => ({ kind: id === "commissioning" ? "commissioning" : "maintenance", ...id === "commissioning" ? { commissioningId: "TY-2026-902" } : { orderId: "WX-2026-" + id, completionId: "WG-2026-" + id } });
const prior = (id, k, b) => ({ id: "YS-2026-" + id + "-" + k, basis: b, kind: k, verdict: "pass", checkedAt: "2026-10-26T14:00:00+08:00", tests: testsFor(k), preexisting: true });
// 每个复验案例对应自己的设备。原来所有案例都写死 SB-2026-008，
// 客户点不同工单看到的却是同一台设备（复审：三张工单两张显示错设备）。
// 这里按案例语义分配，设备与资源强关联、一一对应。
const DEVICE_OF = {
  maintenance: { equipmentId: "SB-2026-008", equipmentVersion: "4", resourceId: "RL-2026-008", resourceVersion: "9" },
  uninitialized: { equipmentId: "SB-2026-008", equipmentVersion: "4", resourceId: "RL-2026-008", resourceVersion: "9" },
  commissioning: { equipmentId: "SB-2026-701", equipmentVersion: "1", resourceId: "RL-2026-701", resourceVersion: "1" },
  future: { equipmentId: "SB-2026-004", equipmentVersion: "6", resourceId: "RL-2026-004", resourceVersion: "6" },
  missing: { equipmentId: "SB-2026-004", equipmentVersion: "6", resourceId: "RL-2026-004", resourceVersion: "6" },
  recheck: { equipmentId: "SB-2026-042", equipmentVersion: "3", resourceId: "RL-2026-042", resourceVersion: "3" },
  unrelated: { equipmentId: "SB-2026-705", equipmentVersion: "2", resourceId: "RL-2026-705", resourceVersion: "2" },
  hold: { equipmentId: "SB-2026-706", equipmentVersion: "2", resourceId: "RL-2026-706", resourceVersion: "2" }
};
export const deviceOf = id => DEVICE_OF[id] || DEVICE_OF.maintenance;

function make(id) {
  const b = id === "uninitialized" ? null : basis(id), pre = ["future", "recheck", "unrelated", "hold", "unknown"].includes(id);
  const rb = id === "unrelated" ? { kind: "maintenance", orderId: "WX-2026-QT", completionId: "WG-2026-QT" } : b;
  const restored = ["recheck", "unrelated"].includes(id);
  const dv = deviceOf(id);
  return { id, role: "inspector", basis: b, equipmentId: dv.equipmentId, equipmentVersion: dv.equipmentVersion, resourceId: dv.resourceId, resourceVersion: dv.resourceVersion, order: !b || id === "commissioning" ? null : { id: b.orderId, version: "7", state: pre ? "accepted" : "awaiting_acceptance" }, qualification: id === "uninitialized" ? null : { controlId: "ZG-2026-008", version: "8", state: restored ? "limited_ready" : "restricted", currentRestorationId: restored ? "HF-2026-OLD-" + id : null }, acceptances: pre ? [prior(id, "safety", b), prior(id, "function", b)] : [], restorations: restored ? [{ id: "HF-2026-OLD-" + id, basis: rb, scope: "ZY-2026-003", validity: { mode: "finite", validFrom: "2026-10-26T14:30:00+08:00", validUntil: "2026-10-26T18:00:00+08:00" }, preexisting: true }] : [], downtimes: [{ id: "DT-2026-PRIMARY", version: "3", startedAt: "2026-10-26T09:05:00+08:00", endedAt: null, withinScope: true }, { id: "DT-2026-OTHER", version: "6", startedAt: "2026-10-25T21:00:00+08:00", endedAt: null, withinScope: false }], hold: id === "hold" ? "ZD-2026-IN-SCOPE" : null, occupancy: "unknown", sourceComplete: id !== "missing", sourceChanged: false, sourceRead: false, confirmation: null, history: [], error: "", notice: "", queried: false, unknown: id === "unknown" ? { key: "HF-2026-UNKNOWN-909", input: "HF-2026-INPUT-909", basis: b, safetyId: "YS-2026-unknown-safety", functionId: "YS-2026-unknown-function", scope: "ZY-2026-003", validFrom: "2026-10-26T15:00:00+08:00", validUntil: "2026-10-26T18:00:00+08:00" } : null, form: { kind: "safety", verdict: "pass", checkedAt: ["recheck", "unrelated"].includes(id) ? "2026-10-26T15:30:00+08:00" : "2026-10-26T14:10:00+08:00", tests: testsFor("safety"), productInspection: "JY-2026-008", scope: "ZY-2026-003", mode: "finite", from: id === "future" ? "2026-10-27T08:00:00+08:00" : "2026-10-26T15:00:00+08:00", until: id === "future" ? "2026-10-27T16:00:00+08:00" : "2026-10-26T18:00:00+08:00", safetyId: pre ? "YS-2026-" + id + "-safety" : "", functionId: pre ? "YS-2026-" + id + "-function" : "", endPrimary: false, endedAt: "2026-10-26T15:05:00+08:00", reason: "按同basis原件、真实独立性和全部当前约束办理。", observation: "现场安全观察保原件与当前Scope，不发物理命令。", asOf: "2026-10-26T16:00:00+08:00" } };
}
export function initialQualificationState() {
  return { selected: "maintenance", cases: Object.fromEntries(tasks.map((t) => [t.id, make(t.id)])) };
}
export const current = (s) => s.cases[s.selected];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const signature = (c, a) => JSON.stringify({ action: a, form: c.form, basis: c.basis, order: c.order, qualification: c.qualification, acceptances: c.acceptances, restorations: c.restorations, sourceChanged: c.sourceChanged });
export function latest(c, k) {
  return c.acceptances.findLast((a) => a.kind === k && same(a.basis, c.basis));
}
export function currentEffect(c) {
  if (c.unknown) return "原恢复效力未知，只查原回执";
  if (!c.sourceComplete || c.sourceChanged) return "当前来源待重核，不能沿缓存资格";
  if (!c.qualification) return "尚无资格头，不预造control/版本";
  if (c.qualification.state === "restricted") return "当前受限，不能开工";
  const r = c.restorations.find((x) => x.id === c.qualification.currentRestorationId);
  if (!r) return "无当前恢复依据";
  if(!time(c.form.asOf))return "读取截点无效，不能判定当前资格";
  const t = Date.parse(c.form.asOf);
  if (t < Date.parse(r.validity.validFrom)) return "恢复已登记，尚未到有效起点";
  if (r.validity.mode === "finite" && t >= Date.parse(r.validity.validUntil)) return "有限恢复窗口已到期";
  return "仅原Scope/窗口内资格；实际开工仍核资源/其它门";
}
export function queueStatus(c) {
  if (c.unknown) return "原恢复未知";
  if (c.sourceChanged) return "来源变化待重准备";
  if (!c.sourceComplete) return "必要来源缺失";
  if (c.history.at(-1)?.action === "restrict") return "限制已记 · 原恢复保留";
  if (c.restorations.some((r) => !r.preexisting)) return "恢复已记 · 当前效力另看";
  if (latest(c, "safety")?.verdict === "pass" && latest(c, "function")?.verdict === "pass") return "同basis两类通过 · 全门另核";
  if (c.acceptances.length) return "检验已记 · 双类未齐";
  return "待独立检查";
}
export function issue(c, a) {
  if (a === "query") return c.unknown ? "" : "本任务没有原未知回执。";
  if (c.unknown) return "原恢复结果未知，保原两类依据/Scope/窗口/key，只查原回执。";
  if (!actions[a]) return "没有该动作。";
  if (c.role !== actions[a].role) return c.role === "same-person" ? "同维修自然人换账号不独立，不能通过验收。" : "当前责任不承担本动作，切视图不授权限。";
  if (!c.sourceRead) return "先查看本轮原对象/依据/完整来源与独立性。";
  if (!c.sourceComplete) return "原件或自然人身份来源缺失，不冒完整源/独立通过。";
  if (c.sourceChanged) return "依赖/来源已变，回完整准备，不换报告ID沿旧pass。";
  if (!c.form.reason.trim()) return "说明实际依据与原因。";
  if (a === "accept") {
    if (c.id === "uninitialized") return "本任务仅有据限制，未提供真实待验收basis/完整核对来源资料。";
    if (!time(c.form.checkedAt)) return "真实checkedAt必须带时区。";
    if (c.form.tests.length < 1 || c.form.tests.length > 1e3) return "真实测试1—1000项。";
    for (const t of c.form.tests) {
      if (!t.testCode || t.testCode.length > 64) return "testCode须真实64边界。";
      if (t.unknown && !t.reason.trim()) return "未知结果保明确原因，不补数值或false。";
      if (!t.unknown && t.kind === "numeric" && fixed(t.value) === null) return "numeric(30,12)保精确十进制文本，不用浮点舍入。";
      if (!t.unknown && t.kind === "text" && !t.value.trim()) return "真实文本结果不可空。";
      if (!t.unknown && t.kind === "boolean" && typeof t.value !== "boolean") return "布尔false合法，不能当缺失。";
    }
    if (c.form.verdict === "pass") {
      if (c.form.tests.some((t) => t.unknown)) return "未知必检不能判pass，可如实fail/inconclusive。";
      const rows = c.form.tests;
      if (c.form.kind === "safety" && (fixed(rows[0].value) < fixed("1") || rows[1].value !== false)) return "本合成受准安全profile：绝缘≥1MΩ且未发现漏电；原值不能被判定覆盖。";
      if (c.form.kind === "function" && (rows[0].value !== "连续运行正常" || fixed(rows[1].value) > fixed("0.1") || fixed(rows[1].value) < 0n)) return "本合成功能profile：运行原文与偏差0—0.1℃；不把失败原值改绿。";
    }
    if (c.form.kind === "product_trial" && !c.form.productInspection) return "试产必须指真实产品inspection；不补假批次。";
  }
  if (a === "restore") {
    if (!c.qualification) return "恢复必须既有真实资格头，不能用uninitialized初始化ready。";
    if (c.id === "unrelated") return "本任务是历史basis复验，未提供它的完整当前恢复批准与来源。";
    if (c.hold) return "本Scope仍有真实live hold，双类pass不能清hold后假恢复。";
    if (c.restrictionActive) return "本Scope已有实际限制，需新的完整处置/受准来源；不沿原pass覆盖限制。";
    if (c.restorations.some((r) => !r.preexisting && same(r.basis, c.basis))) return "本例同输入恢复已记，保原结果不重复恢复。";
    const s = c.acceptances.find((x) => x.id === c.form.safetyId), f = c.acceptances.find((x) => x.id === c.form.functionId);
    if (!s || !f || s.kind !== "safety" || f.kind !== "function" || !same(s.basis, c.basis) || !same(f.basis, c.basis) || s.verdict !== "pass" || f.verdict !== "pass") return "必须选择同真实basis的安全/功能两个pass，不用产品trial替代。";
    if (latest(c, "safety")?.verdict !== "pass" || latest(c, "function")?.verdict !== "pass") return "相关依据已有新fail/inconclusive，旧pass不能继续冒当前有效。";
    if (!time(c.form.from) || c.form.mode === "finite" && (!time(c.form.until) || Date.parse(c.form.until) <= Date.parse(c.form.from))) return "有效窗须带时区；finite结束严格晚于开始。";
    if (c.form.scope !== "ZY-2026-003") return "本包只选择已有受准Scope原件，不把任意文本当受准范围。";
    if (c.form.endPrimary) {
      const d = c.downtimes[0];
      if (d.endedAt || !time(c.form.endedAt) || Date.parse(c.form.endedAt) <= Date.parse(d.startedAt)) return "明确选定停机的真实结束必须晚于开始，原版及证据另核。";
    }
  }
  if (a === "restrict" && !c.form.observation.trim()) return "保实际安全观察/原限制依据与typed Scope。";
  if (c.confirmation?.action !== a || c.confirmation.signature !== signature(c, a)) return "本动作需当前同版对象/输入资料确认，不沿旧勾选。";
  return "";
}
function reduceCase(c, a) {
  if (a.type === "edit") return c.unknown ? c : { ...c, form: { ...c.form, ...a.patch }, confirmation: null, error: "", notice: "" };
  if (a.type === "kind") return c.unknown ? c : { ...c, form: { ...c.form, kind: a.kind, tests: testsFor(a.kind) }, confirmation: null, error: "" };
  if (a.type === "test") return c.unknown ? c : { ...c, form: { ...c.form, tests: c.form.tests.map((t, i) => i === a.index ? { ...t, ...a.patch } : t) }, confirmation: null, error: "" };
  if (a.type === "role") return { ...c, role: a.id, confirmation: null, error: "" };
  if (a.type === "read") return { ...c, sourceRead: true, error: "", notice: "已阅本轮来源，不签发准入。" };
  if (a.type === "confirm") return { ...c, confirmation: { action: a.action, signature: signature(c, a.action) }, error: "" };
  if (a.type === "observe_changed") return { ...c, sourceChanged: true, sourceRead: false, confirmation: null, notice: "合成读取发现依赖变化，旧原结果保留，不能沿旧pass继续。" };
  const error = issue(c, a.type);
  if (error) return { ...c, error, notice: "" };
  if (a.type === "query") return { ...c, queried: true, notice: "原恢复回执仍unknown，不换key再恢复。" };
  const next = String(c.history.length + 1), event = "ZG-2026-EVENT-" + c.id + "-" + next, bump = (v) => String(BigInt(v) + 1n);
  let patch = {}, result = { stage: "", physicalMachineCommandSent: false, secondStockIssuePosted: false };
  if (a.type === "accept") {
    const id = "YS-2026-" + c.id + "-" + next;
    const actualTests = c.form.tests.map((t, i) => ({ inputIndex: i, lineNo: i + 1, acceptanceTestId: id + "-TEST-" + (i + 1), testCode: t.testCode, result: t.unknown ? { kind: "unknown", reason: t.reason } : { kind: t.kind, value: t.value, ...t.kind === "numeric" ? { uom: t.uom } : {} } }));
    const acceptance = { id, basis: { ...c.basis }, kind: c.form.kind, verdict: c.form.verdict, checkedAt: c.form.checkedAt, tests: actualTests };
    const all = [...c.acceptances, acceptance];
    const has = (k) => all.findLast((x) => x.kind === k && same(x.basis, c.basis))?.verdict === "pass";
    const accepted = Boolean(c.order) && has("safety") && has("function");
    const affected = c.form.verdict !== "pass" ? c.restorations.filter((r) => r.id === c.qualification?.currentRestorationId && same(r.basis, c.basis)).map((r) => r.id) : [];
    patch = { acceptances: all, order: c.order ? accepted && c.order.state !== "accepted" ? { ...c.order, state: "accepted", version: bump(c.order.version) } : c.order : null, restrictionActive: affected.length ? true : c.restrictionActive, qualification: affected.length ? { ...c.qualification, version: bump(c.qualification.version), state: "restricted", currentRestorationId: null } : c.qualification };
    result = { ...result, stage: "acceptance_recorded", acceptanceId: id, basis: { ...c.basis }, acceptanceKind: c.form.kind, verdict: c.form.verdict, testMappings: { documentRevisionId: id + "-MAP", schemaRevisionId: "YS-2026-MAP-SCHEMA", expectedTestCount: actualTests.length }, testRows: actualTests, orderAcceptanceEventId: accepted && c.order.state !== "accepted" ? event + "-ACCEPT-WORK" : null, orderControl: patch.order, qualification: patch.qualification, affectedCurrentRestorationIds: affected };
  }
  if (a.type === "restore") {
    const id = "HF-2026-" + c.id + "-" + next, validity = c.form.mode === "finite" ? { mode: "finite", validFrom: c.form.from, validUntil: c.form.until } : { mode: "until_revoked", validFrom: c.form.from };
    const ended = c.form.endPrimary ? [{ downtimeId: c.downtimes[0].id, committedVersion: bump(c.downtimes[0].version), actualEndedAt: c.form.endedAt }] : [];
    const restoration = { id, basis: { ...c.basis }, scope: c.form.scope, validity, safetyId: c.form.safetyId, functionId: c.form.functionId };
    patch = { restorations: [...c.restorations, restoration], qualification: { ...c.qualification, version: bump(c.qualification.version), state: "limited_ready", currentRestorationId: id }, downtimes: c.downtimes.map((d, i) => i === 0 && c.form.endPrimary ? { ...d, version: bump(d.version), endedAt: c.form.endedAt } : d) };
    result = { ...result, stage: "qualification_restored_limited_scope", restorationId: id, equipmentId: c.equipmentId, basis: { ...c.basis }, resourceId: c.resourceId, restorationScope: c.form.scope, validity, qualification: patch.qualification, endedDowntimes: ended };
  }
  if (a.type === "restrict") {
    patch = { restrictionActive: true, qualification: { controlId: c.qualification?.controlId || "ZG-2026-INITIALIZED", version: c.qualification ? bump(c.qualification.version) : "1", state: "restricted", currentRestorationId: null } };
    result = { ...result, stage: "qualification_restricted", equipmentId: c.equipmentId, qualificationEventId: event, qualification: patch.qualification };
  }
  return { ...c, ...patch, confirmation: null, error: "", notice: "本动作合成结果已记，当前效力仍按Scope/窗口和实际依赖读取。", history: [...c.history, { event, action: a.type, command: actions[a.type].code, result, input: structuredClone(c.form) }] };
}
export function qualificationReducer(s, a) {
  if (a.type === "begin_review_session") return { ...s, cases: Object.fromEntries(Object.entries(s.cases).map(([id, c]) => [id, { ...c, sourceRead: false, confirmation: null }])) };
  if (a.type === "select") return s.cases[a.id] ? { ...s, selected: a.id } : s;
  return { ...s, cases: { ...s.cases, [s.selected]: reduceCase(current(s), a) } };
}
