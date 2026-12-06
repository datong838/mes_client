// @ts-nocheck — 视觉稿移植（九十节）
import {isCalendarDate,isOffsetDateTime} from '../../../components/visualShared/calendarTime';
export const roles = [{ id: "reporter", name: "李师傅 · 报修人" }, { id: "supervisor", name: "周工 · 设备主管" }, { id: "repairer", name: "陈工 · 本人维修责任" }, { id: "reviewer", name: "赵工 · 完工审阅/结案" }];
export const actions = { create: { code: "maintenance.createDraft", label: "保存报障草稿", role: "reporter" }, revise: { code: "maintenance.reviseDraft", label: "保存草稿新修订", role: "reporter" }, register: { code: "maintenance.registerDraft", label: "从冻结草稿正式登记", role: "supervisor" }, report: { code: "maintenance.report", label: "直接登记这次报障", role: "reporter" }, assign: { code: "maintenance.assign", label: "发出维修邀约", role: "supervisor" }, accept: { code: "maintenance.acceptAssignment", label: "本人接受邀约", role: "repairer" }, decline: { code: "maintenance.declineAssignment", label: "本人拒绝邀约", role: "repairer" }, start: { code: "maintenance.startWork", label: "记录实际开工", role: "repairer" }, part: { code: "maintenance.recordPartUse", label: "登记实际备件事实", role: "repairer" }, complete: { code: "maintenance.submitCompletion", label: "提交这次实际完工", role: "repairer" }, reject: { code: "maintenance.rejectCompletion", label: "有据退回这次完工", role: "reviewer" }, close: { code: "maintenance.closeOrder", label: "记录实际结案", role: "reviewer" }, cancel: { code: "maintenance.cancelUnstarted", label: "取消尚未开工工单", role: "supervisor" }, stop: { code: "maintenance.stopWork", label: "记录实际停止与风险", role: "repairer" }, correct: { code: "maintenance.correctRecord", label: "追加原事件纠正", role: "supervisor" } };
export const tasks = [{ id: "direct", code: "WX-2026-801", title: "时效炉温控波动 · 直接首报", note: "完整业务来源，报障→邀约→本人接责→实际维修→完工。" }, { id: "draft", code: "WX-2026-802", title: "草稿修订与正式登记", note: "修订/冻结转换一次，不再调用直接报障。" }, { id: "offer", code: "WX-2026-803", title: "新邀约待本人回复", note: "旧责任仍有效，新邀约可拒绝，不代签。" }, { id: "partial", code: "WX-2026-804", title: "已开工作业 · 部分处理或停止", note: "未解决风险与材料保真；不是未开工取消。" }, { id: "correction", code: "WX-2026-805", title: "误记安装 · 真实未使用的纠正", note: "原错记10仍可追，反向后可选重记；不冒真实拆出。" }, { id: "accepted", code: "WX-2026-806", title: "已有独立验收 · 待实际结案", note: "预置受准验收和义务处置来源，结案不恢复资格。" }, { id: "missing", code: "WX-2026-807", title: "材料来源缺页 · 补齐责任", note: "不把空首屏当无材料；正式材料动作保阻断。" }, { id: "unknown", code: "WX-2026-808", title: "原完工提交未知 · 查原回执", note: "保原key/输入/完成时刻/assignment，不重交。" }];
export const route = [{ title: "报障与原观察", who: "报修人 / 主管", before: "设备v4、现场原件、稳定发生来源、经营日与报障时刻；观察可确定时刻/日级/未知。", after: "草稿不生工单；正式首报产生reported和restricted。", boundary: "不把报障时刻当停机起点；不发机器停机命令。" }, { title: "邀约与本人承责", who: "主管 → 本人桌面签认", before: "真实crew/计划窗口/工作范围及已发布维修政策；完整旧责任。", after: "assign仅offer；本人accept才换当前责任，decline保旧责任。", boundary: "切岗不授权限；accept/decline仅interactive_desktop，AI/主管不代本人。" }, { title: "实际作业与材料", who: "实际维修人 / 材料受领人", before: "已接受责任、安全原件和实际人时；真实issue+createdAt、原holder、质量许可。", after: "started实际开工；安装/损耗/拆出分别记录，真实拆出给新holder。", boundary: "计划不当实际；不二次领料、退仓或承继原质量许可。" }, { title: "完工、退回或停止", who: "维修人 → 独立审阅人", before: "实际措施/时刻、全部材料声明、真实试机或未试机依据、未解决风险。", after: "repaired/failed/incomplete都保原结果与awaiting_acceptance；退回不物理重开。", boundary: "完工不idle/清hold/恢复；停止不等未开工取消。" }, { title: "复验、结案与追溯", who: "EQ03验收/有限恢复；结案责任", before: "同basis真实验收和独立性另核，实际义务处置原件；原事件纠正保历史。", after: "本页只结案/纠正；复验、Scope窗口恢复与明确停机结束由EQ03办理。", boundary: "结案不恢复、不重排、不结能源费；unknown只查原key。" }];
const time = isOffsetDateTime;
export function decimal(v) {
  if (!/^(0|[1-9]\d{0,13})(\.\d{1,6})?$/.test(v)) return null;
  const [w, f = ""] = v.split(".");
  return BigInt(w) * 1000000n + BigInt(f.padEnd(6, "0"));
}
export function quantity(v) {
  const w = v / 1000000n, f = String(v % 1000000n).padStart(6, "0").replace(/0+$/, "");
  return String(w) + (f ? "." + f : "");
}
const seedUse = { id: "PUSE-2026-WRONG-10", kind: "installed", quantity: "10", actualAt: "2026-10-26T10:10:00+08:00", originalUseId: null, physicallyUnused: true };
function make(id) {
  const pre = ["offer", "partial", "correction", "accepted", "missing", "unknown"].includes(id), started = ["partial", "correction", "accepted", "missing", "unknown"].includes(id);
  return { id, role: pre ? "repairer" : "reporter", form: { description: "时效炉温控波动，电气隔离后检修温控端子。", failureCode: "TEMP_DRIFT", reportedAt: "2026-10-26T09:10:00+08:00", precision: "instant", observedAt: "2026-10-26T09:05:00+08:00", localDate: "2026-10-26", unknownTime: "现场只确认发现异常，精确起点待核。", physicalState: "isolated", priority: "2", planFrom: "2026-10-26T10:00:00+08:00", planUntil: "2026-10-26T16:00:00+08:00", acceptedAt: "2026-10-26T09:30:00+08:00", startAt: "2026-10-26T10:05:00+08:00", actualAt: "2026-10-26T11:00:00+08:00", finishedAt: "2026-10-26T14:00:00+08:00", stoppedAt: "2026-10-26T12:00:00+08:00", measures: "隔离电源，检查温控端子并更换接线组件。", reason: "依据本次真实现场与原件记录，未解决事项独立保留。", partKind: "installed", partQuantity: "40", originalUse: "", materialUnknowns: id === "partial" ? "拆下旧接头的归属尚待现场核对。" : "", trial: id === "partial" ? "not_performed" : "pass", trialAt: "2026-10-26T13:40:00+08:00", result: id === "partial" ? "incomplete" : "repaired", risk: "剩余端子温升风险需后续试机核对。", riskDisposition: "unresolved", correctionKind: "fact_only", replacement: false, replacementQuantity: "6", correctedFact: "补充原维修措施说明；不改变原kind、来源、数量、受领。", channel: "interactive_desktop" }, draft: null, order: pre ? { id: "ORD-2026-" + id, version: "7", state: id === "accepted" ? "accepted" : started ? "in_progress" : "assigned" } : null, qualification: pre ? "restricted" : "unknown", offer: id === "offer" ? { id: "OFFER-2026-NEW", state: "offered" } : null, currentAssignment: pre ? "ASSIGN-2026-OLD" : null, started: started ? { id: "STRT-2026-" + id, at: "2026-10-26T10:05:00+08:00" } : null, completion: id === "accepted" ? { id: "CMPL-2026-ACCEPTED", result: "repaired", at: "2026-10-26T14:00:00+08:00" } : null, priorCompletion: null, rejected: [], uses: id === "correction" ? [{ ...seedUse }] : [], corrections: [], holder: id === "correction" ? "90" : "100", newHolder: "0", inService: id === "correction" ? "10" : "0", loss: "0", historicalCrew: "陈工（真实自然人映射，合成）", hold: "HOLD-2026-SAFETY-08", occupancy: "unknown", cost: "真实费用来源未在本包读取；非0元", sourceComplete: id !== "missing", sourceRead: false, confirmation: null, history: [], error: "", notice: "", unknown: id === "unknown" ? { key: "CMPL-2026-UNKNOWN-808", input: "CMPL-2026-FROZEN-808", assignment: "ASSIGN-2026-OLD", finishedAt: "2026-10-26T14:00:00+08:00", result: "incomplete" } : null, queried: false };
}
export function initialMaintenanceState() {
  return { selected: "direct", cases: Object.fromEntries(tasks.map((t) => [t.id, make(t.id)])) };
}
export const current = (s) => s.cases[s.selected];
export const signature = (c, a) => JSON.stringify({ action: a, form: c.form, order: c.order, assignment: c.currentAssignment, offer: c.offer, draft: c.draft, uses: c.uses, completion: c.completion, qualification: c.qualification });
export function status(c) {
  if (c.unknown) return "原完工未知 · 查原key";
  if (c.order?.state === "closed") return "已结案 · 资格独立";
  if (c.order?.state === "cancelled") return "未开工已取消";
  if (c.order?.state === "stopped") return "实际已停止 · 风险保留";
  if (c.order?.state === "awaiting_acceptance") return "完工已记 · 待独立验收";
  if (c.order?.state === "accepted") return "已验收 · 待结案";
  if (c.order?.state === "in_progress") return "维修进行中 · 未恢复";
  if (c.offer?.state === "offered") return "新邀约待本人";
  if (c.order) return "已报障 · 责任待办";
  return c.draft ? "草稿已存 · 未正式" : "待登记首报";
}
function snapshot(c) {
  return { description: c.form.description, failureCode: c.form.failureCode || null, priority: c.form.priority, reportedAt: c.form.reportedAt, observedTime: c.form.precision === "instant" ? { precision: "instant", observedAt: c.form.observedAt } : c.form.precision === "local_date" ? { precision: "local_date", localDate: c.form.localDate, timezone: "Asia/Shanghai" } : { precision: "unknown", reason: c.form.unknownTime }, physicalState: c.form.physicalState, sourceKey: "GZ-2026-" + c.id };
}
export function issue(c, a) {
  if (a === "query") return c.unknown ? "" : "没有原未知回执。";
  if (c.unknown) return "原完工效力未知，保原输入/key，只查原回执。";
  if (!actions[a]) return "未登记动作。";
  if (c.role !== actions[a].role) return "当前责任不承担本动作；切视图不授真实权限。";
  if (!c.sourceRead) return "本轮先查看原对象、完整来源与当前各轴。";
  if (!c.form.reason.trim()) return "说明本步真实依据。";
  if (!c.sourceComplete && !["create", "revise"].includes(a)) return "材料来源缺页，不能把空首屏当完整无材料；回原源补齐。";
  if (["create", "revise", "report"].includes(a)) {
    if (c.order) return "已有同源正式工单，不再首报。";
    if (!c.form.description.trim() || !time(c.form.reportedAt)) return "填写现象和真实带时区报障时刻。";
    if (c.form.failureCode.length > 64 || a === "report" && !c.form.failureCode.trim()) return "直接首报故障细类必填且不超过64；草稿可NULL。";
    if (!/^[1-9]\d*$/.test(c.form.priority) || Number(c.form.priority) > 2147483647) return "候选优先级为正int32。";
    if (c.form.precision === "instant" && !time(c.form.observedAt) || c.form.precision === "unknown" && !c.form.unknownTime.trim() || c.form.precision === "local_date" && !isCalendarDate(c.form.localDate)) return "按原精度保确定时刻/当地日期/未知理由，不补午夜。";
    if (a === "create" && c.draft) return "已有草稿，沿原版修订。";
    if (a === "revise" && !c.draft) return "先有原草稿。";
  }
  if (a === "report" && c.draft) return "此任务已选草稿路线；正式登记从原冻结T转换，不再直接首报。";
  if (a === "register") {
    if (c.order || !c.draft) return "需原草稿，且不得重复正式出生。";
    if (JSON.stringify(c.draft.content) !== JSON.stringify(snapshot(c))) return "有未保存变化，先保存原草稿新修订再完整冻结。";
  }
  if (!["create", "revise", "register", "report"].includes(a) && !c.order) return "先有正式维修单和真实control。";
  if (c.order && ["closed", "cancelled"].includes(c.order.state)) return "本工单已结案或取消，本有限包不重开。";
  if (a === "assign") {
    if (c.offer?.state === "offered") return "已有未答复邀约，保原offer，不重复派发。";
    if (!["reported", "assigned", "in_progress"].includes(c.order.state)) return "本阶段不发新邀约。";
    if (!time(c.form.planFrom) || !time(c.form.planUntil) || Date.parse(c.form.planUntil) <= Date.parse(c.form.planFrom)) return "计划窗口须真实带时区且终点晚于起点。";
  }
  if (["accept", "decline"].includes(a)) {
    if (c.form.channel !== "interactive_desktop") return "本人accept/decline准确渠道仅interactive_desktop；不可拿Web/触摸/移动当别名。";
    if (c.offer?.state !== "offered") return "先有对本人的有效原邀约。";
    if (a === "accept" && !time(c.form.acceptedAt)) return "本人实际接受时刻需带时区。";
  }
  if (a === "start") {
    if (!c.currentAssignment || c.offer?.state === "offered") return "本例先由本人接受原邀约；不凭邀约自动承责。";
    if (!["assigned", "in_progress"].includes(c.order.state)) return "停止/待验收/终态不能冒实际开工。";
    if (c.started && (!c.priorCompletion || c.restarted)) return "已有实际开工，不能重复开工。";
    if (!time(c.form.startAt)) return "真实开工时刻须带时区。";
    if (c.priorCompletion && Date.parse(c.form.startAt) < Date.parse(c.priorCompletion.at)) return "退回后的新实际开工不早于原完工，不能沿旧开始时刻。";
    if (!c.form.measures.trim()) return "记录真实措施、安全与实际人员。";
  }
  if (a === "part") {
    if (c.order.state !== "in_progress" || !c.started || c.priorCompletion && !c.restarted) return "本代表须本次已实际开工，在作业中登记材料；退回不等已物理重开。";
    if (!time(c.form.actualAt) || Date.parse(c.form.actualAt) < Date.parse(c.started.at)) return "实际用料时刻不得早于本次实际开工。";
    const q = decimal(c.form.partQuantity);
    if (q === null || q <= 0n) return "本原量已知native代表需真实正量/原单位，不补假0。";
    if (c.form.partKind === "removed_to_custody") {
      const original = c.uses.find((u) => u.id === c.form.originalUse && u.kind === "installed" && !u.reversedBy);
      if (!original) return "真实拆出须选择本设备原安装事实，不从损耗拆实物。";
      const removed = c.uses.filter((u) => u.originalUseId === original.id && u.kind === "removed_to_custody").reduce((s, u) => s + decimal(u.quantity), 0n);
      if (q > decimal(original.quantity) - removed) return "拆出超过原安装尚在役量。";
    } else if (q > decimal(c.holder)) return "超过原holder尚在手量；不自动第二次领料。";
  }
  if (a === "complete") {
    if (c.order.state !== "in_progress" || !c.started || c.priorCompletion && !c.restarted) return "需本次实际开工；退回本身不等物理重开。";
    if (!time(c.form.finishedAt) || Date.parse(c.form.finishedAt) < Date.parse(c.started.at)) return "真实完成时刻不得早于实际开工。";
    if (!c.form.measures.trim()) return "保实际措施与unknown。";
    if (["pass", "fail"].includes(c.form.trial) && (!time(c.form.trialAt) || Date.parse(c.form.trialAt) > Date.parse(c.form.finishedAt) || Date.parse(c.form.trialAt) < Date.parse(c.started.at))) return "实际试机pass/fail须真实时刻且不晚于完工。";
  }
  if (a === "reject" && (c.order.state !== "awaiting_acceptance" || !c.completion)) return "须针对一条真实待验收完工追加退回。";
  if (a === "stop") {
    if (c.order.state !== "in_progress" || !c.started) return "仅实际已开工作业能停止，未开工走取消。";
    if (!time(c.form.stoppedAt) || Date.parse(c.form.stoppedAt) < Date.parse(c.started.at) || !c.form.risk.trim()) return "真实停止时刻与剩余风险/材料必须说明。";
    if (c.form.riskDisposition === "transferred_with_actual_acceptance") return "本包未提供真实接收原件，不把拟转交当已受领。";
  }
  if (a === "cancel" && (c.started || c.uses.length || !["reported", "assigned"].includes(c.order.state))) return "完整事件/材料/现场已有实际工作，不能以空started_at伪未开工取消。";
  if (a === "close" && c.order.state !== "accepted") return "本代表仅已受准独立验收且有真实义务处置的任务结案；不以待验收/未解决风险冒已办。";
  if (a === "correct") {
    if (!c.form.correctedFact.trim()) return "保原事件和真实更正依据。";
    if (c.form.correctionKind !== "fact_only") {
      const u = c.uses.find((u2) => u2.id === "PUSE-2026-WRONG-10");
      if (!u || !u.physicallyUnused || u.reversedBy) return "本例仅预置真实未使用误记，可反向；实际安装/拆出不当误记。";
      if (c.form.replacement) {
        const q = decimal(c.form.replacementQuantity);
        if (q === null || q <= 0n || q > decimal(c.holder) + decimal(u.quantity)) return "重记正量不超过反向后原holder预算。";
      }
    }
  }
  if (c.confirmation?.action !== a || c.confirmation.signature !== signature(c, a)) return "先核本动作同对象/版本/输入的原资料，不沿旧确认。";
  return "";
}
function reduceCase(c, a) {
  if (a.type === "edit") return c.unknown ? c : { ...c, form: { ...c.form, ...a.patch }, confirmation: null, error: "", notice: "" };
  if (a.type === "role") return { ...c, role: a.id, confirmation: null, error: "", notice: "" };
  if (a.type === "read") return { ...c, sourceRead: true, error: "", notice: "已阅当前原来源；不授权限或替本人签认。" };
  if (a.type === "confirm") return { ...c, confirmation: { action: a.action, signature: signature(c, a.action) }, error: "" };
  const error = issue(c, a.type);
  if (error) return { ...c, error, notice: "" };
  if (a.type === "query") return { ...c, queried: true, error: "", notice: "原回执仍unknown，保原key与输入，不再次提交完工。" };
  const bump = (v) => String(BigInt(v) + 1n), event = "EVT-2026-" + c.id + "-" + (c.history.length + 1);
  let patch = {}, result = { command: actions[a.type].code, physicalMachineCommandSent: false, secondStockIssuePosted: false };
  const order = (state) => ({ ...c.order, state, version: bump(c.order.version) });
  if (["create", "revise"].includes(a.type)) patch = { draft: { id: "DRAFT-2026-REPAIR-" + c.id, version: c.draft ? bump(c.draft.version) : "1", revision: "DRAFT-2026-REPAIR-T-" + c.id + "-" + (c.draft ? bump(c.draft.version) : "1"), content: snapshot(c) } };
  if (["register", "report"].includes(a.type)) {
    patch = { order: { id: "ORD-2026-" + c.id, version: "1", state: "reported" }, qualification: "restricted" };
    result = { ...result, stage: a.type === "report" ? "reported_restricted" : void 0, reportEventId: event, ...a.type === "register" ? { sourceDraftId: c.draft.id, sourceDraftRevisionId: c.draft.revision, draftConversionId: "CONV-2026-" + c.id } : {} };
  }
  if (a.type === "assign") {
    patch = { offer: { id: "OFFER-2026-" + c.id + "-" + event, state: "offered" }, order: order(c.order.state === "in_progress" ? "in_progress" : "assigned") };
    result.stage = "responsibility_offered";
    result.retainedCurrentAssignment = c.currentAssignment;
  }
  if (a.type === "accept") {
    patch = { currentAssignment: c.offer.id, offer: { ...c.offer, state: "accepted" }, order: order(c.order.state === "in_progress" ? "in_progress" : "assigned") };
    result.stage = "responsibility_accepted";
  }
  if (a.type === "decline") {
    patch = { offer: { ...c.offer, state: "declined" }, order: order(c.order.state) };
    result.stage = "responsibility_declined";
    result.retainedCurrentAssignment = c.currentAssignment;
  }
  if (a.type === "start") {
    patch = { started: { id: event, at: c.form.startAt }, restarted: Boolean(c.priorCompletion), order: order("in_progress") };
    result.stage = "work_recorded";
    result.actualStartedAt = c.form.startAt;
  }
  if (a.type === "part") {
    const q = decimal(c.form.partQuantity), removed = c.form.partKind === "removed_to_custody";
    patch = { uses: [...c.uses, { id: event, kind: c.form.partKind, quantity: c.form.partQuantity, actualAt: c.form.actualAt, originalUseId: removed ? c.form.originalUse : null }], holder: removed ? c.holder : quantity(decimal(c.holder) - q), newHolder: removed ? quantity(decimal(c.newHolder) + q) : c.newHolder, inService: quantity(decimal(c.inService) + (c.form.partKind === "installed" ? q : removed ? -q : 0n)), loss: quantity(decimal(c.loss) + (c.form.partKind === "consumed_loss" ? q : 0n)), order: order(c.order.state) };
    result = { schemaVersion: "maintenance-result.design.465.1", outcome: { stage: "material_fact_recorded", partUseIds: [event], recoveredCustodyIds: removed ? ["RCVR-2026-" + event] : [], qualificationState: "unchanged", newWarehouseReturnPosted: false, physicalMachineCommandSent: false, secondStockIssuePosted: false }, secondEffect: false, sourceUsed: "PUSE-2026-REG-" + event };
  }
  if (a.type === "complete") {
    patch = { completion: { id: event, result: c.form.result, at: c.form.finishedAt, trial: c.form.trial, trialAt: c.form.trial === "not_performed" ? null : c.form.trialAt || null, materialUnknowns: c.form.materialUnknowns, measures: c.form.measures, previousCompletionId: c.priorCompletion?.id || null }, order: order("awaiting_acceptance"), qualification: "restricted" };
    result.stage = "completion_submitted_restricted";
    result.result = c.form.result;
  }
  if (a.type === "reject") {
    patch = { priorCompletion: c.completion, completion: null, rejected: [...c.rejected, c.completion], restarted: false, order: order("in_progress") };
    result.stage = "completion_rejected";
    result.rejectedCompletionId = c.completion.id;
    result.physicalWorkRestarted = false;
  }
  if (a.type === "stop") {
    patch = { order: order("stopped"), remaining: { risk: c.form.risk, disposition: c.form.riskDisposition, actualResponsiblePerson: null, materialUnknowns: c.form.materialUnknowns, actualStoppedAt: c.form.stoppedAt }, qualification: "restricted" };
    result.stage = "work_stopped_restricted";
  }
  if (a.type === "cancel") {
    patch = { order: order("cancelled") };
    result.stage = "unstarted_cancelled";
  }
  if (a.type === "close") {
    patch = { order: order("closed") };
    result.stage = "order_closed_only";
  }
  if (a.type === "correct") {
    let uses = c.uses, holder = c.holder, inService = c.inService;
    const reverse = c.form.correctionKind !== "fact_only";
    if (reverse) {
      const u = c.uses.find((u2) => u2.id === "PUSE-2026-WRONG-10");
      holder = quantity(decimal(holder) + decimal(u.quantity));
      inService = quantity(decimal(inService) - decimal(u.quantity));
      uses = c.uses.map((x) => x.id === u.id ? { ...x, reversedBy: event } : x);
      uses = [...uses, { id: event + "-reverse", kind: "correction_reverse", originalUseId: u.id, quantity: u.quantity }];
      if (c.form.replacement) {
        holder = quantity(decimal(holder) - decimal(c.form.replacementQuantity));
        inService = quantity(decimal(inService) + decimal(c.form.replacementQuantity));
        uses = [...uses, { id: event + "-replacement", kind: "installed", originalUseId: null, quantity: c.form.replacementQuantity, actualAt: c.form.actualAt }];
      }
    }
    patch = { uses, holder, inService, corrections: [...c.corrections, { id: event, originalEvent: reverse ? "PUSE-2026-WRONG-10" : c.history.at(-1)?.event || c.started?.id || "EVT-2026-ORIGINAL-REPAIR", kind: c.form.correctionKind, fact: c.form.correctedFact }], order: order(c.order.state) };
    result = { schemaVersion: "maintenance-result.design.465.1", outcome: { stage: "correction_recorded", qualificationState: "unchanged", newWarehouseReturnPosted: false, physicalMachineCommandSent: false, secondStockIssuePosted: false }, sourceUsed: "CORR-2026-REG-" + event, secondEffect: false };
  }
  return { ...c, ...patch, confirmation: null, error: "", notice: "本步合成事实已记；技术资格、占用、物料与费用不互相代办。", history: [...c.history, { event, ...result, command: actions[a.type].code, inputSnapshot: { ...c.form }, observedTime: ["report", "create", "revise"].includes(a.type) ? snapshot(c).observedTime : null }] };
}
export function maintenanceReducer(s, a) {
  if (a.type === "begin_review_session") return { ...s, cases: Object.fromEntries(Object.entries(s.cases).map(([id, c]) => [id, { ...c, sourceRead: false, confirmation: null }])) };
  if (a.type === "select") return s.cases[a.id] ? { ...s, selected: a.id } : s;
  return { ...s, cases: { ...s.cases, [s.selected]: reduceCase(current(s), a) } };
}
