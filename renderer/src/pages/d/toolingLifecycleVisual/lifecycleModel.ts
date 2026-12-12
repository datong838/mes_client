// @ts-nocheck — 视觉稿移植（九十节）
export const tasks = [
  { id: "maintenance", code: "M-2026-601", title: "维修申请到实际完工", note: "计划批准不等开工；完工可以失败或不完整，不自动授资格。" },
  { id: "use", code: "M-2026-602", title: "实际使用与寿命分量", note: "记录已发生使用与逐metric原量；缺期初累计不补0，棒数不当次数。" },
  { id: "restore", code: "M-2026-603", title: "同维修复验后独立恢复", note: "既有复验/验收属于同maintenance；本次只恢复资格，不清hold或开机。" },
  { id: "retired", code: "M-2026-604", title: "真实退役与受控再评估", note: "退役保原责任；再评估只回待资格，不能直接ready。" },
  { id: "missing", code: "M-2026-605", title: "在途/占用条件未兑现", note: "申请可筹备，实际开工/恢复须真实位置、完整原源与资源条件。" },
  { id: "unknown", code: "M-2026-606", title: "原完工提交结果未知", note: "保原maintenance/head、输入与key，只核原回执，不重演完工。" }
];
export const roles = [{ id: "planner", name: "林工 · 维修申请编制" }, { id: "approver", name: "周工 · 获权计划批准" }, { id: "worker", name: "陈工 · 实际维修/使用记录" }, { id: "technical", name: "王工 · 独立恢复/退役评估" }, { id: "finance", name: "李工 · 另授费用记录" }];
export const actions = { create: { command: "mold.createMaintenanceRequest", label: "登记维修申请", role: "planner" }, revise: { command: "mold.reviseMaintenanceRequest", label: "修订未开工申请", role: "planner" }, approve: { command: "mold.approveMaintenanceRequest", label: "批准同版维修计划", role: "approver" }, start: { command: "mold.startMaintenance", label: "记录实际开工", role: "worker" }, complete: { command: "mold.completeMaintenance", label: "登记实际完工", role: "worker" }, cancel: { command: "mold.cancelMaintenanceRequest", label: "取消未开工申请", role: "planner" }, stop: { command: "mold.stopMaintenance", label: "登记实际中止", role: "worker" }, correct: { command: "mold.correctMaintenanceRecord", label: "追加有据作业更正", role: "worker" }, use: { command: "mold.recordUse", label: "登记原实际使用", role: "worker" }, restore: { command: "mold.restoreQualified", label: "独立恢复技术资格", role: "technical" }, retire: { command: "mold.retire", label: "登记有据退役", role: "technical" }, reinstate: { command: "mold.reinstateRetired", label: "记录受控再评估", role: "technical" }, expense: { command: "mold.recordMaintenanceExpense", label: "记录费用依据", role: "finance" } };
export const workflow = [{ title: "核身份与五轴", who: "模具管理/现场", before: "原mold、保管/control/head、占用、资格、寿命期初及维护历史。", done: "缺源/在途/未决/原key分别可见。", boundary: "无期初不补0；技术ready不当空闲或厂内到位。" }, { title: "申请与独立计划", who: "编制/批准岗", before: "真实kind/计划窗/供应商或NULL、政策、request typed原件。", done: "创建/修订/批准申请，execution仍NULL。", boundary: "批准不启动仪器/维修，未开工取消不抹实际工作。" }, { title: "实际开工与结束", who: "实际作业责任岗", before: "已准计划、同request、真实人/时间、已到位位置和实际材料声明。", done: "start后complete(succeeded/failed/incomplete)或stop(aborted)，原工作保留。", boundary: "完工不直接ready/清hold；纠正不能把已结束事实改open重开。" }, { title: "复验/恢复或退役", who: "独立技术/质量岗", before: "同maintenance/current event/复验/验收和当前完整位置、无竞争hold等门；或真实退役依据。", done: "恢复仅技术资格；退役再评估只待资格。", boundary: "本页不造MOLD01验收；再评估不清原退役/寿命/保管/费用。" }, { title: "原量、费用与后继", who: "使用记录/费用及现场", before: "真实use/source/metric原量，费用依据/分配不同职责。", done: "逐寿命腿与原结果可追；费用unknown/0/估计分开。", boundary: "recordUse不授开机；费用记录不付款，unknown只核原key。" }];
const req = (state) => ({ id: "REQUEST-2026-08", version: "3", state, content: { kind: "repair", reason: "原维修计划", plannedStart: "2026-10-26T09:00:00+08:00", plannedFinish: "2026-10-26T11:00:00+08:00" } });
const execution = (completed) => ({ id: "MAINT-2026-08", version: "3", state: completed ? "completed" : "open", startedAt: "2026-10-26T09:00:00+08:00", finishedAt: completed ? "2026-10-26T11:00:00+08:00" : null, event: completed ? "COMPLETE-2026-09" : "START-2026-08", eventKind: completed ? "completed" : "started", result: completed ? "succeeded" : null });
function makeTask(id) {
  const restore = id === "restore", unknown = id === "unknown";
  return { id, role: id === "use" ? "worker" : ["restore", "retired"].includes(id) ? "technical" : "planner", assetState: restore || unknown ? "repair" : "ready", moldVersion: "5", position: id === "missing" ? "return_in_transit" : "at_internal", hold: id === "missing" ? "active" : "scope_checked_no_conflict", occupancy: "unknown", request: restore ? req("completed") : unknown ? req("started") : null, execution: restore ? execution(true) : unknown ? execution(false) : null, externalAcceptance: restore ? { id: "ACCEPTANCE-2026-08", reinspection: "REINSPECTION-2026-08", maintenance: "MAINT-2026-08", head: "COMPLETE-2026-09" } : null, form: { kind: "repair", reason: "按原事实修整模具工作带，保留材料、人员和实际时间。", plannedStart: "2026-10-26T09:00:00+08:00", plannedFinish: "2026-10-26T11:00:00+08:00", actualStart: "2026-10-26T09:00:00+08:00", actualFinish: "2026-10-26T11:00:00+08:00", result: "succeeded", description: "真实作业由陈工承担，按原材料声明核；此处全部合成。", metric: "cycles", quantity: "1", measurementKind: "observed", outputWeight: "", expenseBasis: "unknown", expenseAmount: "", assessmentMode: "reassessment_for_reuse" }, use: null, lifeEvents: [], opening: null, expense: null, retirement: null, assessment: null, restored: false, history: [], sourceRead: false, confirmation: null, unknown: unknown ? { key: "COMPLETE-UNKNOWN-2026-606", command: "mold.completeMaintenance", input: "COMPLETE-INPUT-2026-606", maintenance: "MAINT-2026-08", expectedHead: "START-2026-08" } : null, queried: false, error: "", notice: "" };
}
export function initialLifecycleState() {
  return { selected: "maintenance", cases: Object.fromEntries(tasks.map((x) => [x.id, makeTask(x.id)])) };
}
export const currentCase = (s) => s.cases[s.selected];
export const assetLabel = (x) => ({ ready: "技术准用（ready），新用途另核", repair: "维修状态（repair），未恢复资格", retired: "已退役（retired）", pending_qualification: "待资格（pending_qualification）" })[x] || x;
export const resultLabel = (x) => ({ succeeded: "本次作业成功（succeeded）", failed: "本次作业失败（failed）", incomplete: "本次作业不完整（incomplete）", aborted: "实际中止（aborted）" })[x] || "尚未记录实际结果";
export function queueStatus(c) {
  if (c.unknown) return "原完工未知 · 查原key";
  if (c.assessment) return "已再评估 · 仍待资格";
  if (c.retirement) return "退役事实保留";
  if (c.restored) return "已恢复技术资格 · 非开机";
  if (c.use) return "使用已记录 · 累计仍不齐";
  if (c.execution) return c.execution.state === "open" ? "实际维修中" : resultLabel(c.execution.result);
  if (c.request) return { draft: "申请已记 · 待批准", approved: "计划已准 · 未开工", cancelled: "未开工已取消" }[c.request.state] || c.request.state;
  return "待办理原事实";
}
export function decimal(v) {
  if (!/^(0|[1-9]\d{0,13})(\.\d{1,6})?$/.test(v)) return null;
  const [whole, fraction = ""] = v.split(".");
  return BigInt(whole) * 1000000n + BigInt(fraction.padEnd(6, "0"));
}
export function moneyDecimal(v) {if(!/^(?:0|[1-9][0-9]{0,15})(?:\.[0-9]{1,4})?$/.test(v))return null;const[a,b='']=v.split('.');return BigInt(a)*10000n+BigInt(b.padEnd(4,'0'));}
function validTime(x) {
  const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.exec(x);
  if(!m)return false;const[y,mo,d,h,mi,se]=m.slice(1,7).map(v=>Number(v||0));
  return y>=1&&mo>=1&&mo<=12&&d>=1&&d<=new Date(Date.UTC(y,mo,0)).getUTCDate()&&h<24&&mi<60&&se<60&&!Number.isNaN(Date.parse(x));
}
export function token(c, action) {
  return JSON.stringify({ action, mold: c.moldVersion, request: c.request, execution: c.execution, acceptance: c.externalAcceptance, position: c.position, hold: c.hold, form: c.form, retirement: c.retirement });
}
export function issue(c, a) {
  if (a === "query") return c.unknown ? "" : "本例无原未知。";
  if (c.unknown) return "原完工提交未知，只核原maintenance/input/key，不重新记录完工。";
  if (!actions[a]) return "未登记的本地动作。";
  if (c.role !== actions[a].role) return "当前视图不承担本动作；切角色不授真实批准/资格或实际作业身份。";
  if (!c.sourceRead) return "本轮先核完整身份、原来源与五轴条件。";
  if (!c.form.reason.trim()) return "明确真实原因。";
  if (["create", "revise"].includes(a)) {
    if (!["maintenance", "missing"].includes(c.id)) return "本首版只在维修代表任务编制新申请。";
    if (a === "create" && c.request) return "已有申请，按原版本修订。";
    if (a === "revise" && c.request?.state !== "draft") return "本有限包只修订尚未批准的申请，不覆盖准版/实际作业。";
    if (!validTime(c.form.plannedStart) || !validTime(c.form.plannedFinish) || Date.parse(c.form.plannedFinish) <= Date.parse(c.form.plannedStart)) return "本例计划窗须带时区且结束晚于开始；NULL窗分支未制作。";
  }
  if (a === "approve" && c.request?.state !== "draft") return "需同一已登记申请/完整正文摘要。";
  if (a === "approve" && JSON.stringify(c.request.content) !== JSON.stringify(planContent(c))) return "申请编制有未保存变化，先修订，不能沿旧摘要批准。";
  if (a === "start") {
    if (c.request?.state !== "approved" || c.execution) return "须已准申请且本执行尚未实际开工。";
    if (c.position !== "at_internal" || c.hold === "active") return "未真实内部到位或仍有冲突hold，不借批准/在途开始维修。";
    if (!validTime(c.form.actualStart)) return "实际开始须真实带时区时点。";
  }
  if (["complete", "stop"].includes(a)) {
    if (c.execution?.state !== "open") return "仅原已开始且未结束的真实执行可结束/中止。";
    if (!validTime(c.form.actualFinish) || Date.parse(c.form.actualFinish) < Date.parse(c.execution.startedAt)) return "实际结束时点不早于原真实开始。";
    if (!c.form.description.trim()) return "保真实作业、材料声明与未知项，不空白冒完成。";
  }
  if (a === "cancel" && (!c.request || !["draft", "approved"].includes(c.request.state) || c.execution)) return "只能取消未实际开工的申请；实际工作另stop，不抹除。";
  if (a === "correct") {
    if (!c.execution || c.execution.state === "open") return "本包仅对已结束真实记录追加更正，不重开作业。";
    if (!validTime(c.form.actualFinish) || Date.parse(c.form.actualFinish) < Date.parse(c.execution.startedAt)) return "更正需真实完整起止，不能伪造早于开始的终点。";
    if (c.execution.eventKind === "corrected") return "本有限包一次原记录更正已登记。";
  }
  if (a === "use") {
    if (c.id !== "use" || c.use) return "本例只登记一次有据原使用，不重复出生同来源。";
    if (c.assetState !== "ready" || c.position !== "at_internal") return "原使用事实/当时资格位置须有据，本分支资料不满足。";
    const quantity = decimal(c.form.quantity);
    if (quantity === null || quantity <= 0n) return "本metric原量须规范正十进制，最多六位小数，不以棒数/事件数代次数。";
    if (c.form.outputWeight !== "" && decimal(c.form.outputWeight) === null) return "真实产出重量是规范十进制或NULL，不将缺源补0。";
  }
  if (a === "restore") {
    if (c.assetState === "retired") return "退役不可直接restore。";
    if (c.restored || c.id !== "restore" || !c.externalAcceptance || c.externalAcceptance.maintenance !== c.execution?.id || c.externalAcceptance.head !== c.execution?.event) return "需同maintenance/current head的真实独立复验/验收；本页不伪造accept。";
    if (c.position !== "at_internal" || c.hold !== "scope_checked_no_conflict") return "当前内部位置与无冲突hold等门未齐；本动作不负责清hold。";
  }
  if (a === "retire" && (c.id !== "retired" || c.retirement)) return "本首版只在受准退役任务记录一次真实退役。";
  if (a === "reinstate" && (!c.retirement || c.assessment || c.assetState !== "retired")) return "须真实原退役与独立评估资料，仅retired回待资格。";
  if (a === "expense") {
    if (!c.execution) return "须引用真实已存在maintenance，申请不冒维修经济源。";
    if (c.expense) return "本有限包费用basis已记，不另冒分配/反向。";
    if (c.form.expenseBasis === "estimated" && (moneyDecimal(c.form.expenseAmount) === null)) return "估计金额须为原币非负规范金额，最多16位整数、4位小数；估计0不等已证不收费。unknown用NULL。";
  }
  if (c.confirmation?.action !== a || c.confirmation.token !== token(c, a)) return "本动作同原版本/输入/Scope的本轮资料需重核，不沿旧勾选。";
  return "";
}
function planContent(c) {
  return { kind: c.form.kind, reason: c.form.reason, plannedStart: c.form.plannedStart, plannedFinish: c.form.plannedFinish };
}
function reduceCase(c, a) {
  if (a.type === "role") return roles.some((r) => r.id === a.id) ? { ...c, role: a.id, confirmation: null, error: "", notice: "" } : c;
  if (a.type === "read") return { ...c, sourceRead: true, error: "", notice: "已查看本轮原来源；不是批准、开工或清现实占用。" };
  if (a.type === "confirm") return { ...c, confirmation: { action: a.action, token: token(c, a.action) }, error: "", notice: "" };
  if (a.type === "edit") {
    if (c.unknown) return c;
    return { ...c, form: { ...c.form, ...a.patch }, confirmation: null, error: "", notice: "" };
  }
  const error = issue(c, a.type);
  if (error) return { ...c, error, notice: "" };
  if (a.type === "query") return { ...c, queried: true, error: "", notice: "原完工结果仍未确认，保原key与输入，未再执行。" };
  let patch = {}, result = { kind: "", command: actions[a.type].command };
  const bump = (v) => String(BigInt(v) + 1n);
  if (a.type === "create") patch = { request: { id: "REQUEST-2026-NEW-01", version: "1", state: "draft", content: planContent(c) } };
  if (a.type === "revise") patch = { request: { ...c.request, version: bump(c.request.version), content: planContent(c) } };
  if (a.type === "approve") patch = { request: { ...c.request, version: bump(c.request.version), state: "approved", approval: "DRILL-PLAN-APPROVAL-08" } };
  if (a.type === "start") patch = { assetState: "repair", request: { ...c.request, state: "started", version: bump(c.request.version) }, execution: { id: "MAINT-2026-NEW-01", version: "1", state: "open", startedAt: c.form.actualStart, finishedAt: null, event: "START-2026-NEW-01", eventKind: "started", result: null } };
  if (a.type === "complete" || a.type === "stop") patch = { assetState: "repair", request: { ...c.request, version: bump(c.request.version), state: a.type === "stop" ? "cancelled" : "completed" }, execution: { ...c.execution, version: bump(c.execution.version), state: a.type === "stop" ? "cancelled" : "completed", finishedAt: c.form.actualFinish, event: `${a.type.toUpperCase()}-2026-NEW-01`, eventKind: a.type === "stop" ? "stopped" : "completed", result: a.type === "stop" ? "aborted" : c.form.result } };
  if (a.type === "cancel") patch = { request: { ...c.request, state: "cancelled", version: bump(c.request.version) } };
  if (a.type === "correct") patch = { execution: { ...c.execution, version: bump(c.execution.version), finishedAt: c.form.actualFinish, event: "CORRECTED-2026-NEW-01", eventKind: "corrected" }, history: [...c.history, { command: "original_record_kept", event: c.execution.event, result: c.execution.result }] };
  if (a.type === "use") patch = { use: { id: "USE-2026-NEW-01", version: "1", useWasCreated: true, outputWeight: c.form.outputWeight === "" ? null : c.form.outputWeight, lifeCompleteness: "incomplete" }, lifeEvents: [...c.lifeEvents, { id: "DRILL-LIFE-EVENT-01", metric: c.form.metric, value: c.form.quantity, measurementKind: c.form.measurementKind, eventKind: "use" }] };
  if (a.type === "restore") patch = { assetState: "ready", restored: true };
  if (a.type === "retire") patch = { assetState: "retired", retirement: { id: "RETIREMENT-2026-08", record: "RETIREMENT-CANONICAL-2026-08" } };
  if (a.type === "reinstate") patch = { assetState: "pending_qualification", assessment: { id: "DRILL-ASSESSMENT-08", mode: c.form.assessmentMode, technicalReady: false, originalRetirementRecordKept: true } };
  if (a.type === "expense") patch = { expense: { kind: "basis_recorded", basis: c.form.expenseBasis, amount: c.form.expenseBasis === "unknown" ? null : c.form.expenseBasis === "no_charge" ? "0" : c.form.expenseAmount, currency: c.form.expenseBasis === "unknown" ? null : "CNY", paymentEffect: false } };
  const kinds = { create: "request_created", revise: "request_revised", approve: "request_approved", start: "maintenance_started", complete: "maintenance_completed", cancel: "request_cancelled", stop: "maintenance_stopped", correct: "record_corrected", restore: "qualification_restored", use: "recordUse", retire: "retired", reinstate: "pending_qualification", expense: "basis_recorded" };
  result = { ...result, kind: kinds[a.type], event: patch.execution?.event || null };
  return { ...c, ...patch, moldVersion: ["start", "complete", "stop", "restore", "retire", "reinstate"].includes(a.type) ? bump(c.moldVersion) : c.moldVersion, history: [...patch.history || c.history, result], confirmation: null, error: "", notice: a.type === "complete" ? "实际完工已记；成功/失败/不完整保真，仍维修待复验，不清占用。" : a.type === "restore" ? "技术资格已恢复；现实占用/设备状态/保管/寿命不改变，未开机。" : a.type === "reinstate" ? "原退役保留，只到待资格；还需新真实验收。" : a.type === "use" ? "原使用与逐metric已记；期初未知，完整累计仍不齐，不发开机指令。" : "本动作当前记录已保存，各轴效力和后继仍分开。" };
}
export function lifecycleReducer(s, a) {
  if (a.type === "begin_review_session") return { ...s, cases: Object.fromEntries(Object.entries(s.cases).map(([id, c]) => [id, { ...c, sourceRead: false, confirmation: null }])) };
  if (a.type === "select") return s.cases[a.id] ? { ...s, selected: a.id } : s;
  return { ...s, cases: { ...s.cases, [s.selected]: reduceCase(currentCase(s), a) } };
}
