// @ts-nocheck — 视觉稿移植（九十节）
import {custodyInstantMicros} from './custodyTime';

export const tasks = [
  { id: "normal", code: "M-2026-501", title: "内部移库或借出归还", note: "筹备、实际发出、本人实际接收各有一步；归还必须再有新的两条实际腿。" },
  { id: "missing", code: "M-2026-502", title: "预期接收责任证据缺失", note: "目标可编辑，接收责任原件未齐，不能用筹备或备注代替已到位。" },
  { id: "unknown", code: "M-2026-503", title: "原接收结果未知", note: "原transfer、dispatch、receive输入和key保留；只核原回执，不换key再签收。" },
  { id: "correction", code: "M-2026-504", title: "原保管记录有据纠正与核对", note: "按原事件/错误证据追加更正；只是事实记录纠正，不再运输一次。" },
  { id: "absence", code: "M-2026-505", title: "旧资料无可证control", note: "缺少control不等已证零行。bootstrap需完整absence与独立确认，本包不造版本0/1。" }
];
export const roles = [{ id: "planner", name: "林工 · 筹备/取消" }, { id: "dispatcher", name: "赵工 · 实际发出" }, { id: "receiver", name: "王工 · 实际受领核对" }, { id: "auditor", name: "周工 · 纠正/核对" }];
export const directions = [{ id: "internal_move", name: "内部移库" }, { id: "loan", name: "借出" }, { id: "loan_return", name: "借出归还" }, { id: "send_for_repair", name: "送修（本包未接维护申请）" }, { id: "return_from_repair", name: "维修返厂（本包未接维护申请）" }];
export const workflow = [
  { title: "核原位置与责任", who: "模具保管/筹备岗", before: "真实mold、control/版本与currentHead、当前位置、未决transfer、预期接收责任。", done: "原位置与缺源明确；资格、占用、寿命不从位置推导。", boundary: "legacy_unknown不补control或version；缺权/未查不是absence。" },
  { title: "筹备或取消未发出", who: "筹备责任岗", before: "准确direction/from/to/伙伴、原预期接收证据、实际sourceNamespace/key。", done: "prepared任务；eventId/eventKind=NULL，位置不动。", boundary: "仅prepared可取消；已发出不能用取消抹实物腿。" },
  { title: "登记实际发出", who: "真实发出经手人", before: "同原transfer/version、expected control/head/mold、真实时点和人员/事实证据。", done: "dispatch事件与在途；目标尚未收到。", boundary: "派发/发出不代表接收或技术合格，不再调用旧lend产生第二腿。" },
  { title: "本人确认实际受领", who: "真实接收本人/独立确认", before: "同transfer+originalDispatch，真实内/外位置、实际人/时间与独立确认。", done: "receive事件、当前位置/head及独立回执；资格unchanged。", boundary: "仅interactive_desktop；角色切换、AI/管理员不能替本人或独立责任。" },
  { title: "保历史，归还/使用另办", who: "MOLD02保管交MOLD03/现场", before: "两腿/原key/原结果、当前资格/占用/寿命/维护条件。", done: "归还重走真实两腿；使用另recordUse，仍不授开机。", boundary: "unknown核原key；纠正不重演运输；接收不授资格、清hold或寿命归零。" }
];
export const positionText = (p) => !p ? "无可证control / 位置未知" : p.state === "at_internal" ? `厂内 ${p.location}` : p.state === "at_external" ? `外部 ${p.partner}` : p.state === "unknown" ? "位置未知" : p.state === "return_in_transit" ? "返还在途" : "发出在途";
const internal = (location) => ({ state: "at_internal", location, partner: null });
function makeTask(id) {
  const unknown = id === "unknown", absent = id === "absence", correction = id === "correction";
  const control = absent ? null : { id: `CONTROL-2026-${id}`, version: "7", head: `HEAD-2026-${id}-07`, occurredAt: unknown ? "2026-10-26T10:00:00+08:00" : "2026-10-26T09:00:00+08:00", position: unknown ? { state: "return_in_transit", location: null, partner: null } : correction ? { state: "unknown", location: null, partner: null } : internal("模具库 A-01") };
  return { id, role: correction ? "auditor" : unknown ? "receiver" : "planner", moldVersion: "4", qualification: "ready（原技术事实；新用途另核）", control, transfer: unknown ? { id: "TRANSFER-2026-UNKNOWN-503", version: "2", state: "dispatched", direction: "loan_return", from: null, to: "模具库 A-01", partner: "伙伴08", sourceHead: "HEAD-2026-OLD-503", dispatch: "DISPATCH-2026-503", receive: null } : null, transfers: [], form: { direction: unknown ? "loan_return" : "internal_move", target: unknown ? "模具库 A-01" : "现场暂存 B-02", partner: "伙伴08", reason: "按真实交接责任登记，资格与现场准入另核。", dispatchAt: "2026-10-26T10:00:00+08:00", receiveAt: "2026-10-26T10:30:00+08:00", dispatcher: "赵工", receiver: "王工", correctedLocation: "模具库 A-01" }, history: [], unknown: unknown ? { key: "RECEIVE-UNKNOWN-2026-503", input: "RECEIVE-INPUT-2026-503", originalDispatch: "DISPATCH-2026-503" } : null, sourceRead: false, confirmation: null, selfProof: false, queried: false, correctionDone: false, reconciliationDone: false, error: "", notice: "" };
}
export function initialCustodyState() {
  return { selected: "normal", cases: Object.fromEntries(tasks.map((t) => {
    const c = makeTask(t.id);
    if (c.transfer) c.transfers = [c.transfer];
    return [t.id, c];
  })) };
}
export const currentCase = (s) => s.cases[s.selected];
export function queueStatus(c) {
  if (c.unknown) return "原receive未知 · 查原key";
  if (!c.control) return "control不可证 · 不补版本";
  if (c.reconciliationDone) return "原位置核对已记";
  if (c.correctionDone) return "原记录更正已记";
  if (c.id === "missing") return "接收责任缺证";
  if (c.id === "correction") return "待核原记录与位置";
  return !c.transfer ? "待筹备" : c.transfer.state === "prepared" ? "已筹备 · 位置未动" : c.transfer.state === "dispatched" ? "实际在途 · 待受领" : c.transfer.state === "received" ? "实际接收已记" : "未发出已取消";
}
export function reviewToken(c, action) {
  return JSON.stringify({ action, moldVersion: c.moldVersion, control: c.control, transfer: c.transfer, form: c.form });
}
function timeValid(v) {
  return custodyInstantMicros(v) !== null;
}
export function issue(c, action) {
  if (action === "query") return c.unknown ? "" : "当前没有原未知接收。";
  if (c.unknown) return "原接收结果未知，保原输入/transfer/dispatch/key，只核原回执。";
  if (!c.control) return "control/absence未证，不补版本0/1；bootstrap完整来源与独立确认另包。";
  if (!c.sourceRead) return "本轮先核原control/head、位置与接收责任来源。";
  const role = ["prepare", "cancel"].includes(action) ? "planner" : action === "dispatch" ? "dispatcher" : action === "receive" ? "receiver" : "auditor";
  if (c.role !== role) return "切到本步责任核对视图后仍须原证据，本人/批准不因视图切换获得。";
  if (!c.form.reason.trim()) return "明确本次真实交接或纠正原因。";
  if (action === "prepare") {
    if (c.id === "missing") return "原expectedReceiverEvidenceRevisionId未核齐，不能筹备冒接收责任。";
    if (c.transfer && ["prepared", "dispatched"].includes(c.transfer.state)) return "已有未决交接，沿原transfer办理。";
    if (["send_for_repair", "return_from_repair"].includes(c.form.direction)) return "维修方向必须关联真实maintenanceRequestId；本包不造维修申请。";
    if (c.control.position.state === "unknown" || ["outbound_in_transit", "return_in_transit"].includes(c.control.position.state)) return "当前实物位置未知/在途，不能另筹备覆盖原未决。";
    if (c.form.direction === "loan_return" && c.control.position.state !== "at_external") return "loan_return需真实在外原位置，不凭改方向当归还。";
    if (c.form.direction === "loan_return" && (!c.control.position.partner || c.form.partner.trim() !== c.control.position.partner)) return "归还对方须与原外部持有人一致；不改伙伴冒另一方归还。";
    if (c.form.direction !== "loan_return" && c.control.position.state !== "at_internal") return "借出/内部移库要有真实厂内起点。";
    if (c.form.direction !== "loan" && !c.form.target.trim() || c.form.direction !== "internal_move" && !c.form.partner.trim()) return "明确真实目标/伙伴。";
    if (c.form.direction === "internal_move" && c.form.target.trim() === c.control.position.location?.trim()) return "内部移库须有两个不同地点，不能原地生成交接任务。";
  }
  if (action === "dispatch" && c.transfer?.state !== "prepared") return "只记录同prepared任务的真实发出。";
  if (action === "dispatch" && c.transfer.sourceHead !== c.control.head) return "准备时原位置头已变化（STALE_PLAN）；取消原prepared后重新核当前条件筹备，不沿用旧计划。";
  if (action === "dispatch" && c.form.dispatcher !== "赵工") return "本包仅预置赵工真实发出身份/原件，其它经手人材料未覆盖，不能补造。";
  if (action === "dispatch" && !timeValid(c.form.dispatchAt)) return "实际发出时间须有有效日期、时刻及时区，不补云收件时间。";
  if (action === "dispatch" && c.control.occurredAt && !timeValid(c.control.occurredAt)) return "原当前位置事件时点不可证，先核原记录，不用无效时点放行发出。";
  if (action === "dispatch" && c.control.occurredAt && custodyInstantMicros(c.form.dispatchAt) < custodyInstantMicros(c.control.occurredAt)) return "本次实际发出不能早于原当前位置事件；不得倒造归还时序。";
  if (action === "receive") {
    if (c.transfer?.state !== "dispatched" || !c.transfer.dispatch) return "先有同原transfer的真实dispatch，不跳接收。";
    if (c.form.receiver === c.transfer.actualDispatcher) return "本包无同人接收责任例外原件，不能发出人自代接收。";
    if (!c.selfProof || c.form.receiver !== "王工") return "仅角色核对不够；须核预置王工本人绑定/实际受领证据及独立确认，不代他人签收。";
    if (!timeValid(c.form.receiveAt)) return "实际接收时间须有有效日期、时刻及时区。";
    if (!timeValid(c.transfer.dispatchAt)) return "原发出实际时点不可证，先核同一发出原件，不以表单时点替代。";
    if (custodyInstantMicros(c.form.receiveAt) < custodyInstantMicros(c.transfer.dispatchAt)) return "实际接收时点须有据且不早于原发出。";
  }
  if (action === "cancel" && c.transfer?.state !== "prepared") return "仅未发出的prepared可取消，不能抹已发出/收到实物腿。";
  if (["correct", "reconcile"].includes(action)) {
    if (c.transfer && ["prepared", "dispatched"].includes(c.transfer.state)) return "原交接未决，不能借纠正/核对绕过接收。";
    if (c.id !== "correction") return "本包仅原错误/既有control场景核对，不造其它原件。";
    if (action === "correct" && c.correctionDone) return "本原错误更正已登记，不重复同一次记录纠正。";
    if (action === "reconcile" && c.reconciliationDone) return "本次既有control核对已登记。";
    if (!c.form.correctedLocation.trim()) return "记录有据真实观察位置。";
  }
  if (c.confirmation?.action !== action || c.confirmation.token !== reviewToken(c, action)) return "需核本动作同control/head/transfer/输入的本轮既有资料。";
  return "";
}
function reduceTask(c, a) {
  if (a.type === "role") return roles.some((r) => r.id === a.id) ? { ...c, role: a.id, confirmation: null, selfProof: false, error: "", notice: "" } : c;
  if (a.type === "read") return { ...c, sourceRead: true, error: "", notice: "已看本轮原位置/责任，不授动作权限或本人身份。" };
  if (a.type === "confirm") return { ...c, confirmation: { action: a.action, token: reviewToken(c, a.action) }, error: "", notice: "只确认已查看同原对象/版本的预置资料，不签发批准或本人身份。" };
  if (a.type === "selfProof") return { ...c, selfProof: a.value, confirmation: null };
  if (a.type === "edit") {
    if (c.unknown) return c;
    if (c.transfer && ["prepared", "dispatched"].includes(c.transfer.state) && Object.keys(a.patch).some((k) => ["direction", "target", "partner"].includes(k))) return c;
    return { ...c, form: { ...c.form, ...a.patch }, confirmation: null, selfProof: false, error: "", notice: "" };
  }
  const error = issue(c, a.type);
  if (error) return { ...c, error, notice: "" };
  if (a.type === "query") return { ...c, queried: true, error: "", notice: "原receive回执仍未确认，不再签收或换key。" };
  if (a.type === "prepare") {
    const n = c.transfers.length + 1, returning = c.form.direction === "loan_return", outside = c.form.direction === "loan";
    const t = { id: `TRANSFER-2026-${c.id}-${n}`, version: "1", state: "prepared", direction: c.form.direction, from: returning ? null : c.control.position.location, to: outside ? null : c.form.target, partner: c.form.direction === "internal_move" ? null : c.form.partner, sourceHead: c.control.head, dispatch: null, receive: null };
    return { ...c, transfer: t, transfers: [...c.transfers, t], confirmation: null, history: [...c.history, { command: "mold.prepareCustodyTransfer", transfer: t.id, eventId: null, eventKind: null }], error: "", notice: "仅prepared筹备；位置/head不动，eventId/eventKind=NULL，无实物腿。" };
  }
  if (a.type === "cancel") {
    const t = { ...c.transfer, version: String(BigInt(c.transfer.version) + 1n), state: "cancelled" };
    return finish(c, t, { command: "mold.cancelPreparedCustodyTransfer", transfer: t.id, eventId: null, eventKind: null }, c.control, "未发出任务已取消；不产生物理事件，原位置/资格不变。");
  }
  if (a.type === "dispatch") {
    const t = { ...c.transfer, version: String(BigInt(c.transfer.version) + 1n), state: "dispatched", dispatch: `DISPATCH-2026-${c.transfer.id}`, dispatchAt: c.form.dispatchAt, actualDispatcher: c.form.dispatcher };
    const control = { ...c.control, version: String(BigInt(c.control.version) + 1n), head: t.dispatch, occurredAt: c.form.dispatchAt, position: { state: t.direction === "loan_return" ? "return_in_transit" : "outbound_in_transit", location: null, partner: null } };
    return finish(c, t, { command: "mold.dispatchCustodyTransfer", transfer: t.id, eventId: t.dispatch, eventKind: "custody_dispatched", actualPerson: c.form.dispatcher, occurredAt: c.form.dispatchAt }, control, "真实发出已在本地登记，仍在途；不补目标已收、不改技术资格。");
  }
  if (a.type === "receive") {
    const t = { ...c.transfer, version: String(BigInt(c.transfer.version) + 1n), state: "received", receive: `RECEIVE-2026-${c.transfer.id}`, receiveAt: c.form.receiveAt, actualReceiver: c.form.receiver };
    const position = t.direction === "loan" ? { state: "at_external", location: null, partner: t.partner } : { state: "at_internal", location: t.to, partner: null };
    const control = { ...c.control, version: String(BigInt(c.control.version) + 1n), head: t.receive, occurredAt: c.form.receiveAt, position };
    return finish(c, t, { command: "mold.receiveCustodyTransfer", transfer: t.id, eventId: t.receive, eventKind: "custody_received", originalDispatch: t.dispatch, actualPerson: c.form.receiver, occurredAt: c.form.receiveAt }, control, "实际受领已本地登记；只改变真实保管位置，technicalEligibilityEffect=unchanged，非开机许可。");
  }
  if (a.type === "correct" || a.type === "reconcile") {
    const id = `${a.type.toUpperCase()}-2026-${c.history.length + 1}`, control = { ...c.control, version: String(BigInt(c.control.version) + 1n), head: id, position: { state: "at_internal", location: c.form.correctedLocation, partner: null } }, event = { command: a.type === "correct" ? "mold.correctCustodyRecord" : "mold.reconcileCustody", eventId: id, eventKind: a.type === "correct" ? "custody_corrected" : "custody_reconciled", originalEvent: c.control.head, mode: a.type === "reconcile" ? "existing" : void 0 };
    return { ...c, control, [a.type === "correct" ? "correctionDone" : "reconciliationDone"]: true, confirmation: null, history: [...c.history, event], error: "", notice: "按原错误/现场与独立证据追加记录，未重演运输、初始化假control或授技术资格。" };
  }
  return c;
}
function finish(c, t, event, control, notice) {
  return { ...c, transfer: t, transfers: c.transfers.map((x) => x.id === t.id ? t : x), control, confirmation: null, selfProof: false, history: [...c.history, event], error: "", notice };
}
export function custodyReducer(s, a) {
  if (a.type === "begin_review_session") return { ...s, cases: Object.fromEntries(Object.entries(s.cases).map(([id, c]) => [id, { ...c, sourceRead: false, confirmation: null, selfProof: false }])) };
  if (a.type === "select") return s.cases[a.id] ? { ...s, selected: a.id } : s;
  return { ...s, cases: { ...s.cases, [s.selected]: reduceTask(currentCase(s), a) } };
}
