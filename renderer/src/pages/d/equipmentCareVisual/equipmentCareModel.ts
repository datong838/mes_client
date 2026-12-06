// @ts-nocheck — 视觉稿移植（九十节）
import {isOffsetDateTime} from '../../../components/visualShared/calendarTime';
export const tasks = [{ id: "new", code: "SB-2026-701", title: "新设备定义、资源与投用准备", note: "设备定义、生产资源、容量日历和投用分别形成；投用记录不授技术ready或机器启动。" }, { id: "capacity", code: "SB-2026-702", title: "共享容量与工作日历", note: "共享工位容量不等每小时产能；发表计划能力不清现实hold、不补idle。" }, { id: "restriction", code: "SB-2026-703", title: "有据限制技术资格", note: "具体Scope和实际安全观察单独记录，旧投用事实保留，不发送停机命令。" }, { id: "missing", code: "SB-2026-704", title: "当前来源缺证", note: "证据/完整影响未齐，保编制不冒完整正式发布。" }, { id: "changed", code: "SB-2026-705", title: "准备后版本来源变化", note: "旧定义和原资源保留，须回完整准备，不能改报告ID沿旧来源。" }, { id: "unknown", code: "SB-2026-706", title: "原日历发布结果未知", note: "保原resource/capacity/window/输入/key，只查原回执，不再发布补结果。" }];
export const roles = [{ id: "master", name: "林工 · 另授设备主数据" }, { id: "publisher", name: "周工 · 定义/资源发布" }, { id: "technical", name: "王工 · 投用/资格责任" }];
export const actions = { create: { command: "master.equipment.createDraft", label: "登记设备定义草稿", role: "master" }, revise: { command: "master.equipment.reviseDraft", label: "修订设备定义草稿", role: "master" }, publish: { command: "master.equipment.publishDraft", label: "发布正式设备定义", role: "publisher" }, resource: { command: "productionResource.register", label: "登记对应生产资源", role: "publisher" }, pool: { command: "resourcePool.register", label: "登记独立容量池", role: "publisher" }, capacity: { command: "resource.publishCapacity", label: "发布有限窗容量", role: "publisher" }, calendar: { command: "resource.publishCalendar", label: "发布工作日历", role: "publisher" }, commission: { command: "equipment.recordCommissioning", label: "记录实际投用事实", role: "technical" }, restrict: { command: "equipment.restrictQualification", label: "登记当前Scope限制", role: "technical" } };
export const workflow = [{ title: "核身份与各轴", who: "设备管理/现场", before: "设备真实定义、site/department、对应resource、当前资格、实际状态/hold及原来源。", done: "设备ID不冒资源ID；缺源/未知明确。", boundary: "登记设备不当投用；技术资格、实际占用、能源/费用分别核。" }, { title: "定义草稿与正式版", who: "另授主数据/发布岗", before: "真实设备参数、NULL与单位配对、原证据/政策、版本与完整摘要/依赖。", done: "草稿修订后正式转换，publishedRevisionId等原sourceDraftRevisionId。", boundary: "定义发布不自动资源/能力/日历/ready；不造equipment_revision UUID。" }, { title: "资源、容量与日历", who: "资源管理/计划责任", before: "真实kind/sourceRef、当前resource、正共享量/单位、窗口、真实shift/maintenance来源。", done: "独立资源登记、容量版及日历版；实际运行状态仍unknown。", boundary: "每小时产能不当同时容量；exclusive/NULL不冒数量1。" }, { title: "实际投用与限制", who: "技术责任岗", before: "独立冻结投用输入、实际人时/证据与Scope；或当前资格选择/真实安全限制。", done: "投用只unknown/restricted待资格；限制只相关Scope。", boundary: "不发送PLC/机器指令，不二次领料，不隐式验收/恢复。" }, { title: "后继验收与排程", who: "EQ03验收/恢复；现场/计划", before: "同commissioning的独立安全/功能验收、有限恢复、当前资源及实际占用完整门。", done: "由原准确动作决定有限资格与新用途，保历史。", boundary: "本页不造维修单或acceptance；工作日历不是维修已完成、能源实测或开机。" }];
const seqOf = { new: "701", capacity: "702", restriction: "703", missing: "704", changed: "705", unknown: "706" };
const baseline = (id) => ({ id: `EQ-2026-${seqOf[id] || "700"}`, version: "4", publishedRevision: "DEF-2026-04", sourceDraftRevision: "DEF-2026-04" });
function makeTask(id) {
  const exists = id !== "new";
  return { id, role: id === "restriction" ? "technical" : id === "new" ? "master" : "publisher", form: { code: tasks.find((t) => t.id === id).code, name: "时效炉", kind: "furnace", rate: "", maxLength: "", reason: "按原设备技术档案与受准计划来源记录，不把计划当运行事实。", mode: "shared_quantity", capacity: "6", workCapacity: "6", holdCapacity: "2", from: "2026-10-27T08:00:00+08:00", until: "2026-10-27T16:00:00+08:00", intervalKind: "working", actualAt: "2026-10-26T13:00:00+08:00", poolName: "料框容量池" }, draft: null, equipment: exists ? baseline(id) : null, resource: exists ? { id: `ZR-2026-${seqOf[id] || "700"}`, version: "5", actualState: "unknown", epoch: "3" } : null, pool: null, capacity: id === "unknown" ? { id: "RL-2026-006", mode: "shared_quantity", quantity: "6", uom: "料框位" } : null, calendar: null, commission: null, qualification: null, restriction: null, actualOccupancy: "unknown", activeHold: "ZH-2026-008（其它Scope需现场核）", history: [], sourceRead: false, confirmation: null, unknown: id === "unknown" ? { key: "RC-2026-706", resource: "ZR-2026-706", capacity: "RL-2026-006", input: "RC-2026-706-01", window: "2026-10-27 08:00—16:00 +08:00" } : null, queried: false, error: "", notice: "" };
}
export function initialEquipmentCareState() {
  return { selected: "new", cases: Object.fromEntries(tasks.map((t) => [t.id, makeTask(t.id)])) };
}
export const currentCase = (s) => s.cases[s.selected];
export function numberValue(v) {
  if (!/^(0|[1-9]\d{0,13})(\.\d{1,6})?$/.test(v)) return null;
  const [whole, frac = ""] = v.split(".");
  return BigInt(whole) * 1000000n + BigInt(frac.padEnd(6, "0"));
}
export function queueStatus(c) {
  if (c.unknown) return "原日历未知 · 查原key";
  if (c.id === "changed") return "来源变化 · 需重准备";
  if (c.id === "missing") return "证据未齐 · 保编制";
  if (c.restriction) return "限制已记 · 非机器指令";
  if (c.commission) return "投用已记 · 仍待资格";
  if (c.calendar) return "日历已发布 · 实态另核";
  if (c.capacity) return "容量已发布 · 待日历";
  if (c.resource) return "资源已在 · 能力另办";
  if (c.equipment) return "定义已发布 · 未资源化";
  return c.draft ? "草稿已记 · 未正式" : "待设备真实定义";
}
export const token = (c, a) => JSON.stringify({ action: a, equipment: c.equipment, resource: c.resource, capacity: c.capacity, draft: c.draft, qualification: c.qualification, form: c.form });
export const timeValid = isOffsetDateTime;
export function issue(c, a) {
  if (a === "query") return c.unknown ? "" : "当前无原日历未知。";
  if (c.unknown) return "原日历发布效力未知，保原输入/window/resource/key，只查原回执。";
  if (!actions[a]) return "未登记动作。";
  if (c.role !== actions[a].role) return "当前核对视图不承担本动作；切换不授真实权限。";
  if (!c.sourceRead) return "本轮先核设备/资源原身份和完整来源。";
  if (!c.form.reason.trim()) return "记录真实依据和原因。";
  if (["create", "revise"].includes(a)) {
    if (c.id !== "new" || c.equipment) return "本包仅新设备target=NULL草稿，不覆盖既有正式定义。";
    if (a === "create" && c.draft) return "已有草稿，按原版本修订。";
    if (a === "revise" && !c.draft) return "先登记草稿。";
    if (!c.form.code.trim() || !c.form.name.trim()) return "设备码/名称必需。";
    if (c.form.rate !== "" && numberValue(c.form.rate) === null || c.form.maxLength !== "" && numberValue(c.form.maxLength) === null) return "参数须规范十进制或NULL，产能与原单位成对。";
  }
  if (c.id === "missing" && !["create", "revise"].includes(a)) return "当前证据/完整影响来源未齐，不冒正式准入。";
  if (c.id === "changed") return "准备后来源版本已变，回完整准备，保旧事实。";
  if (a === "publish") {
    if (c.equipment || !c.draft) return "先有可审阅原草稿，不能重复转换。";
    if (JSON.stringify(c.draft.content) !== JSON.stringify(definition(c))) return "有未保存定义变化，先保存修订，不沿旧摘要。";
  }
  if (["resource", "commission"].includes(a) && !c.equipment) return "先发布真实设备定义，不把编制中当正式equipment。";
  if (a === "resource" && c.resource) return "本设备已有独立resource，不拿equipment.id代填新resource。";
  if (a === "pool" && c.pool) return "本独立容量池已登记。";
  if (a === "pool" && !c.form.poolName.trim()) return "明确独立池名称/原单位。";
  if (["capacity", "calendar"].includes(a)) {
    if (!c.resource) return "先登记/选择真实production_resource。";
    if (!timeValid(c.form.from) || !timeValid(c.form.until) || Date.parse(c.form.until) <= Date.parse(c.form.from)) return "本例容量/日历窗口需带时区且结束晚于开始。";
  }
  if (a === "capacity") {
    if (c.capacity) return "本有限包本窗容量已记，不覆盖原版。";
    if (c.form.mode === "exclusive") return "独占能力保留；原契约独占分支冲突已单列差异提案，尚未采用修订；不冒已发布。";
    if (numberValue(c.form.capacity) === null || numberValue(c.form.capacity) <= 0n) return "共享同时容量须真实正量/同UOM，不是每小时产量或默认1。";
  }
  if (a === "calendar") {
    if (!c.capacity) return "先有明确父capacityRevision。";
    if (c.calendar) return "本窗日历已记，不重复生成。";
    if (Date.parse(c.form.from) < Date.parse(c.capacity.from) || Date.parse(c.form.until) > Date.parse(c.capacity.until)) return "日历覆盖窗必须在明确父容量有效窗内，不能越界借旧父。";
    if (c.form.intervalKind !== "working") return "原契约非工作/空值分支冲突已单列提案；本例仅共享工作段且允许hold，其他能力保留待修订。";
    if (numberValue(c.form.workCapacity) === null || numberValue(c.form.holdCapacity) === null || numberValue(c.form.workCapacity) <= 0n || numberValue(c.form.holdCapacity) <= 0n) return "本共享working段需正work/hold量、同父UOM。";
    if (numberValue(c.form.workCapacity) > numberValue(c.capacity.quantity) || numberValue(c.form.holdCapacity) > numberValue(c.capacity.quantity)) return "单段容量不可越本例已发布父量，全部实际预订/hold影响仍服务核。";
  }
  if (a === "commission" && (c.commission || c.qualification?.state === "restricted")) return "原投用已记或已有明确限制，本包不覆盖或弱化资格。";
  if (a === "commission" && !timeValid(c.form.actualAt)) return "投用须真实带时区发生时刻，不补当前时间。";
  if (a === "restrict") {
    if (!c.equipment) return "先有真实设备，不凭未发布草稿限制。";
    if (c.restriction) return "本Scope限制已记，不重复追加同原事实。";
  }
  if (c.confirmation?.action !== a || c.confirmation.token !== token(c, a)) return "同原对象/版本/输入的本轮资料须重核，不沿旧确认。";
  return "";
}
function definition(c) {
  return { code: c.form.code, name: c.form.name, kind: c.form.kind, capacityPerHour: c.form.rate === "" ? null : c.form.rate, capacityUom: c.form.rate === "" ? null : "kg/h", maxBilletLengthMm: c.form.maxLength === "" ? null : c.form.maxLength };
}
function reduceCase(c, a) {
  if (a.type === "role") return roles.some((r) => r.id === a.id) ? { ...c, role: a.id, confirmation: null, error: "", notice: "" } : c;
  if (a.type === "read") return { ...c, sourceRead: true, notice: "已看原来源，不签发批准/资格或实际idle。", error: "" };
  if (a.type === "confirm") return { ...c, confirmation: { action: a.action, token: token(c, a.action) }, error: "", notice: "" };
  if (a.type === "edit") {
    if (c.unknown) return c;
    return { ...c, form: { ...c.form, ...a.patch }, confirmation: null, error: "", notice: "" };
  }
  const error = issue(c, a.type);
  if (error) return { ...c, error, notice: "" };
  if (a.type === "query") return { ...c, queried: true, error: "", notice: "原日历回执仍未确认，不再发新key发布。" };
  let patch = {}, result = { command: actions[a.type].command };
  const bump = (v) => String(BigInt(v) + 1n);
  if (a.type === "create" || a.type === "revise") {
    const v = c.draft ? bump(c.draft.version) : "1";
    patch = { draft: { id: "SB-2026-701-DRAFT", version: v, revision: `SB-2026-701-DRAFT-R${v}`, content: definition(c) } };
  }
  if (a.type === "publish") patch = { equipment: { id: c.form.code, version: "1", publishedRevision: c.draft.revision, sourceDraftRevision: c.draft.revision, definition: c.draft.content } };
  if (a.type === "resource") patch = { resource: { id: "ZR-2026-701-NEW", version: "1", epoch: "1", actualState: "unknown" } };
  if (a.type === "pool") patch = { pool: { id: "CL-2026-008", version: "1", name: c.form.poolName, uom: "料框位" } };
  if (a.type === "capacity") patch = { resource: { ...c.resource, version: bump(c.resource.version), epoch: bump(c.resource.epoch) }, capacity: { id: "RL-2026-008", mode: "shared_quantity", quantity: c.form.capacity, uom: "料框位", from: c.form.from, until: c.form.until } };
  if (a.type === "calendar") patch = { resource: { ...c.resource, version: bump(c.resource.version), epoch: bump(c.resource.epoch) }, calendar: { id: "YR-2026-008", parentCapacity: c.capacity.id, mode: c.capacity.mode, from: c.form.from, until: c.form.until, interval: { kind: "working", workCapacity: c.form.workCapacity, holdAllowed: true, holdCapacity: c.form.holdCapacity, source: "ZB-2026-008 / v3" }, impact: "完整影响由服务原范围核；本例不据静态页面报0" } };
  if (a.type === "commission") patch = { commission: { id: "TY-2026-008", stage: "commissioning_recorded_pending_qualification", kind: "new_install", actualAt: c.form.actualAt }, qualification: { id: "ZG-2026-008", version: "1", state: "unknown", restoration: null } };
  if (a.type === "restrict") patch = { restriction: { id: "XZ-2026-008", scope: "ZY-2026-002", machineCommand: false }, qualification: { id: c.qualification?.id || "ZG-2026-008", version: c.qualification ? bump(c.qualification.version) : "1", state: "restricted", restoration: null } };
  return { ...c, ...patch, confirmation: null, history: [...c.history, { ...result, reference: patch.equipment?.publishedRevision || patch.resource?.id || patch.pool?.id || patch.commission?.id || patch.restriction?.id || patch.draft?.revision }], error: "", notice: a.type === "commission" ? "投用事实已记，仍待独立验收/资格；未发机器命令或二次领料。" : a.type === "resource" ? "生产资源已登记，actualState仍unknown，不当停机/空闲/ready。" : a.type === "calendar" ? "工作日历已记；是可计划窗口，不是已保养/已完成维修或清现实hold。" : "本动作业务资料结果已记；其它状态/责任不自动代办。" };
}
export function equipmentCareReducer(s, a) {
  if (a.type === "begin_review_session") return { ...s, cases: Object.fromEntries(Object.entries(s.cases).map(([id, c]) => [id, { ...c, sourceRead: false, confirmation: null }])) };
  if (a.type === "select") return s.cases[a.id] ? { ...s, selected: a.id } : s;
  return { ...s, cases: { ...s.cases, [s.selected]: reduceCase(currentCase(s), a) } };
}
