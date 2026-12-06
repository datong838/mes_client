// @ts-nocheck — 视觉稿移植（九十节）
import { isOffsetDateTime } from '../../../components/visualShared/calendarTime';
export const roles = [{ id: "collector", name: "李师傅 · 原值采集" }, { id: "reviewer", name: "赵工 · 独立读数/用量复核" }, { id: "manager", name: "周工 · 计量配置与实际变换" }];
export const actions = { register: { code: "energy.channel.register", label: "登记实际计量边界", role: "manager" }, configure: { code: "energy.channel.publishConfiguration", label: "发布原T完整配置", role: "manager" }, restrictChannel: { code: "energy.channel.restrict", label: "限制当前回路", role: "manager" }, retire: { code: "energy.channel.retire", label: "按实际闭合原件退役", role: "manager" }, epoch: { code: "energy.counter.registerEpoch", label: "登记实际计数纪元", role: "manager" }, transition: { code: "energy.counter.recordTransition", label: "记录实际回卷/换表", role: "manager" }, observe: { code: "energy.reading.observe", label: "登记这条原观察", role: "collector" }, confirm: { code: "energy.reading.confirm", label: "独立确认所选读数", role: "reviewer" }, correctReading: { code: "energy.reading.correct", label: "追加读数确认更正", role: "reviewer" }, withdraw: { code: "energy.reading.withdraw", label: "撤回当前确认", role: "reviewer" }, usage: { code: "energy.usage.confirm", label: "确认同根标准用量", role: "reviewer" }, correctUsage: { code: "energy.usage.correct", label: "追加同区间用量修订", role: "reviewer" }, restrictUsage: { code: "energy.usage.restrict", label: "限制原用量区间", role: "reviewer" } };
export const tasks = [{ id: "normal", code: "DL-2026-1001", title: "电表原观察→确认→标准用量", note: "原值100→110、冻结倍率2得20，观察不直接生成用量。" }, { id: "newChannel", code: "DL-2026-1002", title: "登记一个实际计量边界", note: "只登记unknown，物理表/配置/T/确认量另有原来源。" }, { id: "configuration", code: "DL-2026-1003", title: "已有回路的完整配置发布", note: "完整已准备T/批准/全部segment/目标，旧binding不再双算。" }, { id: "epoch", code: "DL-2026-1004", title: "实际计数初值与新纪元", note: "真实已有物理表B，初值0合法；登记epoch不发清零命令。" }, { id: "replacement", code: "DL-2026-1005", title: "真实换表，两表分段", note: "旧A终110与新B初5各自原确认，不能两累计直接相减。" }, { id: "reset", code: "DL-2026-1006", title: "同表清零，新纪元", note: "同物理表不同epoch，保原确认两端，不倒改旧读数。" }, { id: "rollover", code: "DL-2026-1007", title: "990→10，确证一次回卷", note: "同epoch，模数1000/次数1有据才得20；负差不置0。" }, { id: "zero", code: "DL-2026-1008", title: "真实累计0与真实用量0", note: "初值0→实读0，确认量0合法；不是未知或可正量分摊。" }, { id: "gap", code: "DL-2026-1009", title: "倍率边界缺读，补原观察", note: "100→110倍率2、110→120倍率3才50；缺中间原值不插值。" }, { id: "estimate", code: "DL-2026-1010", title: "有据估算，独立确认", note: "真实受准方法/原值110与独立批准，不冒实测。" }, { id: "consumed", code: "DL-2026-1011", title: "原用量已净占15，修订核影响", note: "新量低于已占要限制与完整影响，不把负剩余裁0。" }, { id: "capture", code: "DL-2026-1012", title: "承接已捕获事件，一次观察", note: "真实device/binding/event/capture及今日承接许可，不再capture。" }, { id: "late", code: "DL-2026-1013", title: "跨月晚到，原发生期已关闭", note: "读于9月、提交内容创建10月，不能改period ID绕关闭。" }, { id: "missing", code: "DL-2026-1014", title: "原数值缺失，待核不补0", note: "非空累计列不能塞0，资料缺源不冒完整观察。" }, { id: "unknown", code: "DL-2026-1015", title: "原用量提交未知，查原请求号", note: "保原epoch/interval/window/segments/key，不新键重复确认。" }];
export const route = [{ title: "核物理表与边界", who: "能源管理 / 采集", before: "既有meter/revision、epoch、channel完整配置segment/目标/倍率窗；明确六种事实。", after: "回路注册unknown不等有配置或可计量；实际表不由本页创造。", boundary: "设备主受益+部门context不是两份份额，旧binding不双算。" }, { title: "原观察与时序变换", who: "实际采集 / 变换责任", before: "readAt、原累计、来源namespace/key、原件；换表/reset/rollover真实两端及次数/模数。", after: "观察unconfirmed、原数值不可变；epoch/transition各自事实。", boundary: "received_at不代readAt，manual不造device，不发仪器指令。" }, { title: "独立确认与纠正", who: "独立读数复核", before: "真实readingId+createdAt锚、control/原确认版、measured或有方法及独立批准的estimated。", after: "不可变确认版/当前resolution；withdraw当前确认NULL，原观察保留。", boundary: "原actual/estimated与确认measured/estimated分开，不无痕改过去。" }, { title: "分段标准用量", who: "能源复核", before: "同epoch稳定区间/全部边界原读数、冻结倍率/转换、真实回卷、实际已占和期间门。", after: "同interval新usage revision；真0确认可保存，缺边界只待核。", boundary: "不新铸重叠quota；用量不是原累计值，负差不置0。" }, { title: "交分摊与经济归属", who: "ENE02 / 成本 / 期间", before: "唯一物理量/边界component与净占用、全部影响、实际费用/批准与发生期。", after: "后继正式分摊正量、估值和费用谱系各自办理。", boundary: "本页金额NA，不代表0价；不计两次量/成本、不付款退款。" }];
export function decimal(v, scale = 6, max = 14, signed = false) {
  const re = new RegExp("^" + (signed ? "-?" : "") + "(0|[1-9]\\d{0," + (max - 1) + "})(\\.\\d{1," + scale + "})?$");
  if (!re.test(v)) return null;
  const neg = v[0] === "-", s = neg ? v.slice(1) : v, [w, f = ""] = s.split(".");
  return (BigInt(w) * 10n ** BigInt(scale) + BigInt(f.padEnd(scale, "0"))) * (neg ? -1n : 1n);
}
export function text(n, scale = 6) {
  const neg = n < 0n, s = neg ? -n : n, p = 10n ** BigInt(scale), f = String(s % p).padStart(scale, "0").replace(/0+$/, "");
  return (neg ? "-" : "") + String(s / p) + (f ? "." + f : "");
}
const reading = (id, value, at) => ({ id: "SD-2026-" + id, createdAt: id === "gap-end" ? "2026-10-26T12:05:00+08:00" : "2026-10-26T10:05:00+08:00", readAt: at, raw: value, rawKind: "actual", state: "confirmed", controlVersion: "3", revision: "SD-2026-REV-" + id, value, kind: "measured" });
function make(id) {
  const pre = ["rollover", "consumed", "late"].includes(id), initial = id === "zero" ? "0" : id === "rollover" ? "990" : "100";
  const current2 = pre ? reading(id, id === "rollover" ? "10" : "110", id === "late" ? "2026-09-30T10:00:00+08:00" : "2026-10-26T10:00:00+08:00") : null;
  return { id, role: "collector", channel: id === "newChannel" ? null : { id: "HL-2026-" + id, version: "4", state: id === "configuration" ? "unknown" : "active" }, epoch: id === "epoch" ? null : { id: "JZ-2026-A", meter: "BC-2026-A", no: 1, initialValue: initial, startedAt: id === "late" ? "2026-09-01T08:00:00+08:00" : "2026-10-26T08:00:00+08:00" }, initial: reading(id + "-start", initial, id === "late" ? "2026-09-30T08:00:00+08:00" : "2026-10-26T08:00:00+08:00"), current: current2, terminal: id === "gap" ? reading("gap-end", "120", "2026-10-26T12:00:00+08:00") : null, oldReadings: [], transitions: [], usage: id === "consumed" ? { id: "QL-2026-CONSUMED", version: "5", revision: "YL-2026-OLD-20", quantity: "20", state: "confirmed", readingRevision: current2.revision } : null, oldUsage: [], netConsumed: id === "consumed" ? "15" : "0", configuration: null, sourceComplete: id !== "missing", sourceRead: false, confirmation: null, sourceChanged: false, consumption: null, history: [], error: "", notice: "", queried: false, unknown: id === "unknown" ? { key: "YL-2026-UNKNOWN-1015", input: "YL-2026-INPUT-1015", epoch: "JZ-2026-A", window: "2026-10-26T08:00+08:00 → 2026-10-26T10:00+08:00", segments: "YD-2026-1015" } : null, form: { code: "A线电力边界", initialValue: "0", epochStarted: "2026-10-26T12:00:00+08:00", readAt: id === "late" ? "2026-09-30T10:00:00+08:00" : "2026-10-26T10:00:00+08:00", value: id === "zero" ? "0" : id === "missing" ? "" : "110", confirmValue: id === "zero" ? "0" : "110", confirmKind: id === "estimate" ? "estimated" : "measured", correctValue: id === "consumed" ? "103" : "115", wrapCount: "1", modulus: "1000", transitionAt: ["replacement", "reset"].includes(id) ? "2026-10-26T12:00:00+08:00" : "2026-10-26T10:00:00+08:00", configFrom: "2026-10-26T08:00:00+08:00", configUntil: "", multiplier: "2", reason: "按原物理表、冻结配置与真实原件办理，缺项不补0。" } };
}
export function initialMeteringState() {
  return { selected: "normal", cases: Object.fromEntries(tasks.map((t) => [t.id, make(t.id)])) };
}
export const current = (s) => s.cases[s.selected];
export function preview(c) {
  if (["newChannel", "configuration", "epoch", "replacement", "reset", "late"].includes(c.id)) return { state: "incomplete", quantity: null, note: "本任务只办本阶段；跨epoch/换表两侧分别形成同epoch标准用量，不直接减两表累计。" };
  if (!c.current || c.current.state !== "confirmed") return { state: "incomplete", quantity: null, note: "缺当前真实确认端点，不补0。" };
  const q = decimal(c.current.value), p = decimal(c.initial.value);
  if (c.id === "gap") {
    if (c.current.readAt !== "2026-10-26T10:00:00+08:00") return { state: "incomplete", quantity: null, note: "倍率10点边界缺真实读数，不能按时长插值。" };
    const end = decimal(c.terminal.value);
    if (q < p || end < q) return { state: "incomplete", quantity: null, note: "边界分段累计顺序异常，不能把负子段相抵凑正量。" };
    const value2 = (q - p) * 2n + (end - q) * 3n;
    return value2 < 0n || decimal(text(value2)) === null ? { state: "incomplete", quantity: null, note: "累计次序异常，保原值待核。" } : { state: "confirmed", quantity: text(value2), rawDifference: text(end - p), segments: [`${c.initial.value}→${c.current.value} ×2`, `${c.current.value}→${c.terminal.value} ×3`], note: "完整冻结两子段，同原epoch稳定区间；不是今日倍率3×总差。" };
  }
  let diff = q - p, value = diff;
  if (diff < 0n) {
    const wrap = c.transitions.find((t) => t.kind === "rollover");
    if (!wrap) return { state: "incomplete", quantity: null, rawDifference: text(diff), note: "原差为负，缺真实回卷次数/模数，不能置0。" };
    value += decimal(wrap.modulus) * BigInt(wrap.wrapCount);
  }
  if (value < 0n) return { state: "incomplete", quantity: null, note: "真实变换仍不能解释差值，待核不补0。" };
  const multiplier = c.id === "rollover" ? 1n : 2n;
  if (decimal(text(value * multiplier)) === null) return { state: "incomplete", quantity: null, note: "标准用量超原numeric(20,6)范围，不舍入截断。" };
  return { state: "confirmed", quantity: text(value * multiplier), rawDifference: text(diff), segments: [`${c.initial.value}→${c.current.value} ×${multiplier}`], note: "本例真实冻结段倍率/同单位转换；无企业自由公式。" + (c.current.kind === "estimated" ? " 含受准估算端点，不能冒全实测。" : "") };
}
export const signature = (c, a) => JSON.stringify({ action: a, form: c.form, channel: c.channel, epoch: c.epoch, current: c.current, usage: c.usage, configuration: c.configuration, transitions: c.transitions, sourceChanged: c.sourceChanged });
export function queueStatus(c) {
  if (c.unknown) return "原用量未知 · 查原key";
  if (c.sourceChanged) return "来源变化 · 需重准备";
  if (!c.sourceComplete) return "必要原数值缺失";
  if (c.channel?.state === "retired") return "已退役 · 历史保留";
  if (c.channel?.state === "restricted") return "回路已限制 · 历史保留";
  if (c.usage?.state === "restricted") return "用量已限制 · 原占用保留";
  if (c.usage) return "标准用量已记 · 经济另办";
  if (c.current?.state === "withdrawn") return "确认已撤回 · 原观察保留";
  if (c.transitions.length) return "实际变换已记 · 用量另办";
  if (c.id === "epoch" && c.epoch) return "实际纪元已记 · 不清零仪器";
  if (c.id === "newChannel" && c.channel) return "边界已登记 · 仍未配置";
  if (c.current?.state === "confirmed") return "读数已确认 · 用量另办";
  if (c.current) return "原观察已收 · 尚未确认";
  if (c.transitions.length) return "实际变换已记";
  if (c.configuration) return "配置已发布";
  return c.channel ? "阶段待办 · 各轴另核" : "待登记实际边界";
}
export function issue(c, a) {
  if (a === "query") return c.unknown ? "" : "本任务没有原未知。";
  if (c.unknown) return "原用量效力未知，保原epoch/window/segments/key，只查原回执。";
  if (!actions[a]) return "未登记动作。";
  if (c.role !== actions[a].role) return "当前责任不承担此步，切换不授实际权限。";
  if (!c.sourceRead) return "先核本轮原对象、完整来源、原件及当前缺项。";
  if (!c.sourceComplete) return "原数值/必要来源缺失，非空累计列不补0，不冒完整源。";
  if (c.sourceChanged) return "当前来源变化，回完整准备和必要独立批准，保旧结果。";
  if (!c.form.reason.trim()) return "保真实原因与原件。";
  if (c.id === "late" && ["confirm", "correctReading", "usage", "correctUsage"].includes(a)) return "原测量期9月已关闭，缺受准有界重开；不能改period ID或readAt绕过。";
  if (a === "register") {
    if (c.channel) return "已有真实channel，不另code重复登记同物理边界。";
    if (!c.form.code.trim() || c.form.code.length > 64) return "边界code真实64字符范围。";
  } else if (a !== "epoch" && !c.channel) return "先有真实逻辑回路；不能用物理meter ID冒channel。";
  if (a === "configure") {
    if (c.id !== "configuration") return "本任务没有该channel的真实捕获前完整T/批准；去独立已准备配置任务，不现场伪造授权。";
    if (c.configuration) return "本原T已发布，不重复转换。";
    if (!isOffsetDateTime(c.form.configFrom) || c.form.configUntil && !isOffsetDateTime(c.form.configUntil) || c.form.configUntil && Date.parse(c.form.configUntil) <= Date.parse(c.form.configFrom)) return "配置半开窗必须真实合法日历，until空表示明确至撤销，不是缺证。";
    if (c.form.multiplier !== "2" || c.form.configFrom !== "2026-10-26T08:00:00+08:00" || c.form.configUntil !== "") return "本例已受准T固定倍率2/原窗/完整目标；输入变化需另真实T/独立批准，不能沿旧发布。";
  }
  if (a === "retire" && c.id !== "configuration") return "本包只有配置任务指定实际闭合/后继义务处置原件，不以未处理来源冒退役。";
  if (c.channel?.state === "retired" && !["restrictUsage"].includes(a)) return "回路已退役，本有限包只保历史，不重开或新增来源。";
  if (a === "epoch") {
    if (c.id !== "epoch" || c.epoch) return "此步需真实未登记计数初值，既有epoch不可改写或重置。";
    if (decimal(c.form.initialValue) === null || !isOffsetDateTime(c.form.epochStarted)) return "初值须真实非负规范文本，时刻须合法带时区日历；真0合法。";
  }
  if (a === "transition") {
    if (!["replacement", "reset", "rollover"].includes(c.id)) return "本任务未提供真实变换两端确认版与原件，不能凭负差造换表/回卷。";
    if (c.transitions.length) return "原实际变换已记，不重复生成。";
    if (!isOffsetDateTime(c.form.transitionAt)) return "真实变换时刻须合法带时区日历。";
    if (c.form.transitionAt !== (["replacement", "reset"].includes(c.id) ? "2026-10-26T12:00:00+08:00" : "2026-10-26T10:00:00+08:00")) return "本例两端变换原件的时刻固定，变化需另真实原件，不沿旧证据。";
    if (c.id === "rollover" && (c.form.wrapCount !== "1" || c.form.modulus !== "1000")) return "本原件确证1次/模数1000；未知或改次数不能猜，须真实新证据。";
  }
  if (["observe", "confirm", "correctReading", "withdraw", "usage", "correctUsage"].includes(a) && c.channel?.state !== "active") return "当前回路未受准active，本任务不冒配置/读数准入。";
  if (a === "observe") {
    if (c.current) return "已有同源/同物理时刻观察，沿原读取或对账，不新key再生。";
    if (["newChannel", "configuration", "epoch", "replacement", "reset"].includes(c.id)) return "本任务只提供当前阶段原件，不添无来源观察。";
    if (!isOffsetDateTime(c.form.readAt) || decimal(c.form.value) === null) return "真实原读数与合法readAt必需，缺值不能0。";
    if (Date.parse(c.form.readAt) > Date.parse("2026-10-26T16:05:00+08:00") || Date.parse(c.form.readAt) < Date.parse(c.epoch.startedAt)) return "本例观察需位于原epoch起点至真实登记截点16:05之间，不造未来测量或借错纪元。";
    if (c.id === "capture" && (c.form.value !== "110" || c.form.readAt !== "2026-10-26T10:00:00+08:00")) return "必须逐值匹配已捕获event原值/时刻/nativeDigest，不改B后冒原采集。";
  }
  if (["confirm", "correctReading", "withdraw"].includes(a)) {
    if (!c.current) return "先有真实reading锚和createdAt，不猜readAt所在提交内容月。";
    if (a === "confirm" && c.current.state !== "unconfirmed") return "本初始确认仅unconfirmed，已有确认走更正，撤回后本包不重确认。";
    if (a !== "confirm" && c.current.state !== "confirmed") return "需要当前真实确认版，原观察与旧确认保留。";
    if (a !== "withdraw" && decimal(a === "correctReading" ? c.form.correctValue : c.form.confirmValue) === null) return "确认值/更正值须规范非负文本，真0与未知分开。";
    if (c.form.confirmKind === "estimated" && c.id !== "estimate") return "缺本次真实估算方法/独立批准，本包不把任意值标estimated通行。";
    if (c.id === "estimate" && (c.form.confirmKind !== "estimated" || c.form.confirmValue !== "110")) return "本例受准估算原件为110，不能冒measured或沿旧批准改值。";
  }
  if (["usage", "correctUsage"].includes(a)) {
    const p = preview(c);
    if (p.state !== "confirmed") return p.note;
    if (a === "usage" && c.usage) return "已有同根interval，走同根correct，不生成重叠quota。";
    if (a === "correctUsage" && !c.usage) return "先有真实原interval/control，不凭新ID修订。";
    if (decimal(p.quantity) < decimal(c.netConsumed)) return "新确认量低于已净占用，先限制+完整影响处置；不把负可用裁0或换interval。";
    if (a === "correctUsage" && c.usage.state === "restricted") return "原限制/已用影响尚未实际处置，本包不沿旧批准重放恢复。";
  }
  if (a === "restrictUsage" && !c.usage) return "须限制原真实interval，不造未来区间。";
  if (c.confirmation?.action !== a || c.confirmation.signature !== signature(c, a)) return "先核本动作同对象/版本/输入的原资料，不沿旧确认。";
  return "";
}
function reduceCase(c, a) {
  if (a.type === "edit") return c.unknown ? c : { ...c, form: { ...c.form, ...a.patch }, confirmation: null, error: "", notice: "" };
  if (a.type === "role") return { ...c, role: a.id, confirmation: null, error: "" };
  if (a.type === "read") return { ...c, sourceRead: true, error: "", notice: "本轮已阅来源，不授最终准入。" };
  if (a.type === "confirmAction") return { ...c, confirmation: { action: a.action, signature: signature(c, a.action) }, error: "" };
  if (a.type === "changed") return { ...c, sourceChanged: true, sourceRead: false, confirmation: null };
  const error = issue(c, a.type);
  if (error) return { ...c, error, notice: "" };
  if (a.type === "query") return { ...c, queried: true, notice: "原用量回执仍unknown，不新key提交。" };
  const n = String(c.history.length + 1), id = "NY-2026-" + c.id + "-" + n, bump = (v) => String(BigInt(v) + 1n);
  let patch = {}, R = { resultKind: actions[a.type].code, physicalInstrumentCommandSent: false, paymentOrRefundSent: false, secondConsumptionPosted: false };
  if (a.type === "register") {
    patch = { channel: { id, version: "1", state: "unknown" } };
    R = { ...R, channelId: id, channelEventId: id + "-EVENT", committedVersion: "1", state: "unknown" };
  }
  if (a.type === "configure") {
    patch = { channel: { ...c.channel, version: bump(c.channel.version), state: "active" }, configuration: { id: "PZ-2026-T-R5", segment: "PZ-2026-SEGMENT-2", multiplier: "2", from: c.form.configFrom, until: null, target: "SB-2026-A / departmentContext BM-2026-A", draftRevision: "YW-2026-T-R5" } };
    R = { ...R, channelId: c.channel.id, committedVersion: patch.channel.version, state: "active", configuration: "PZ-2026-T-R5", segmentIds: [patch.configuration.segment] };
  }
  if (["restrictChannel", "retire"].includes(a.type)) {
    patch = { channel: { ...c.channel, version: bump(c.channel.version), state: a.type === "retire" ? "retired" : "restricted" } };
    R = { ...R, channelId: c.channel.id, committedVersion: patch.channel.version, state: patch.channel.state };
  }
  if (a.type === "epoch") {
    patch = { epoch: { id, meter: "BC-2026-B", no: 1, initialValue: c.form.initialValue, startedAt: c.form.epochStarted } };
    R = { ...R, epochId: id, meterId: "BC-2026-B", epochNo: 1, startedAt: c.form.epochStarted, initialValue: c.form.initialValue };
  }
  if (a.type === "transition") {
    const kind = c.id, fromEpoch = "JZ-2026-A", toEpoch = kind === "rollover" ? fromEpoch : "JZ-2026-" + (kind === "replacement" ? "B" : "A-RESET");
    const transition = { id, kind, fromEpoch, toEpoch, fromMeter: "BC-2026-A", toMeter: kind === "replacement" ? "BC-2026-B" : "BC-2026-A", fromReading: kind === "rollover" ? c.initial.revision : "ZH-2026-FROM-REV", toReading: kind === "rollover" ? c.current.revision : "ZH-2026-TO-REV", wrapCount: c.form.wrapCount, modulus: c.form.modulus };
    patch = { transitions: [...c.transitions, transition] };
    R = { ...R, transitionId: id, kind, fromEpochId: fromEpoch, toEpochId: toEpoch, fromReadingRevisionId: transition.fromReading, toReadingRevisionId: transition.toReading };
  }
  if (a.type === "observe") {
    const rawKind = c.id === "estimate" ? "estimated" : "actual";
    patch = { current: { id, createdAt: "2026-10-26T16:05:00+08:00", readAt: c.form.readAt, raw: c.form.value, rawKind, state: "unconfirmed", controlVersion: "1", revision: null, value: null, kind: null }, consumption: c.id === "capture" ? { event: "LY-2026-EVENT-1012", targetReading: id, secondEffect: false } : null };
    R = { ...R, readingId: id, readingCreatedAt: patch.current.createdAt, readingControlId: id + "-CONTROL", resolutionId: id + "-RESOLUTION", committedVersion: "1", state: "unconfirmed", confirmationRevisionId: null };
  }
  if (["confirm", "correctReading", "withdraw"].includes(a.type)) {
    const withdrawn = a.type === "withdraw", value = withdrawn ? null : a.type === "correctReading" ? c.form.correctValue : c.form.confirmValue;
    patch = { current: { ...c.current, state: withdrawn ? "withdrawn" : "confirmed", controlVersion: bump(c.current.controlVersion), revision: withdrawn ? null : id + "-CONFIRMATION", value, kind: withdrawn ? null : c.form.confirmKind }, oldReadings: c.current.revision ? [...c.oldReadings, { ...c.current }] : c.oldReadings };
    R = { ...R, readingId: c.current.id, readingCreatedAt: c.current.createdAt, readingControlId: c.current.id + "-CONTROL", resolutionId: id + "-RESOLUTION", committedVersion: patch.current.controlVersion, state: patch.current.state, confirmationRevisionId: patch.current.revision, ...withdrawn ? {} : { value, measurementKind: patch.current.kind, readAt: c.current.readAt } };
  }
  if (["usage", "correctUsage", "restrictUsage"].includes(a.type)) {
    const restricted = a.type === "restrictUsage", p = preview(c), interval = c.usage?.id || "QL-2026-" + c.id;
    patch = { usage: { id: interval, version: c.usage ? bump(c.usage.version) : "1", revision: id + "-USAGE", quantity: restricted ? null : p.quantity, state: restricted ? "restricted" : "confirmed", readingRevision: c.current?.revision }, oldUsage: c.usage ? [...c.oldUsage, { ...c.usage }] : c.oldUsage };
    R = { ...R, intervalId: interval, usageRevisionId: patch.usage.revision, committedVersion: patch.usage.version, state: patch.usage.state, quantity: patch.usage.quantity, uomId: "DW-2026-KWH" };
  }
  return { ...c, ...patch, confirmation: null, error: "", notice: "本步合成结果已记；标准用量/分摊/金额成本分轴，不发仪器或资金命令。", history: [...c.history, { id, action: a.type, command: actions[a.type].code, result: R, input: structuredClone(c.form), before: { channelVersion: c.channel?.version || null, readingControlVersion: c.current?.controlVersion || null, previousRevisionId: c.current?.revision || null, intervalRevision: c.usage?.revision || null }, calculation: ["usage", "correctUsage"].includes(a.type) ? preview(c) : null }] };
}
export function meteringReducer(s, a) {
  if (a.type === "begin_review_session") return { ...s, cases: Object.fromEntries(Object.entries(s.cases).map(([id, c]) => [id, { ...c, sourceRead: false, confirmation: null }])) };
  if (a.type === "select") return s.cases[a.id] ? { ...s, selected: a.id } : s;
  return { ...s, cases: { ...s.cases, [s.selected]: reduceCase(current(s), a) } };
}
