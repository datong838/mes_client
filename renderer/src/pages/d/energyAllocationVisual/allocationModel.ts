// @ts-nocheck — 视觉稿移植（九十节）
import { isOffsetDateTime } from '../../../components/visualShared/calendarTime';
export const roles = [{ id: "manager", name: "周工 · 边界与能源配置" }, { id: "finance", name: "许会计 · 费用及估值" }, { id: "approver", name: "赵工 · 独立分摊与纠正责任" }, { id: "department", name: "A部门 · 有权份额只读展示" }];
export const actions = { boundary: { code: "energy.boundary.publishDecomposition", label: "发布互斥边界分解", role: "manager" }, charge: { code: "energy.charge.confirm", label: "确认原费用能源份额", role: "finance" }, restrictCharge: { code: "energy.charge.restrict", label: "限制当前费用来源", role: "finance" }, valuation: { code: "energy.valuation.record", label: "登记独立估值原件", role: "finance" }, allocate: { code: "energy.allocateApproved", label: "按原T批准正式分摊", role: "approver" }, reverse: { code: "energy.allocation.reverse", label: "反向所选原明细来源", role: "approver" }, release: { code: "energy.allocation.releaseUnallocated", label: "释放原未分摊保留", role: "approver" }, adjust: { code: "energy.allocation.adjustValuation", label: "追加首次计价或重估", role: "approver" } };
export const tasks = [{ id: "normal", code: "FT-2026-1101", title: "按用量和价格分摊能源费用", note: "源60，保留10，余50按真实1:2基数及12位权重，量6/金额4独立尾差。" }, { id: "quantity", code: "FT-2026-1102", title: "先分摊用量，价格待确认", note: "quantity_only原金额/币种NA，不伪0元或偷偷priced。" }, { id: "boundary", code: "FT-2026-1103", title: "核对总表与分表用量", note: "父直用、子直用、子加残差三模式择一，不把父子重复加。" }, { id: "charge", code: "FT-2026-1104", title: "核对能源费用与估值", note: "真实费用根不按价版另起；估值面额不多算一份成本。" }, { id: "zero", code: "FT-2026-1105", title: "核对零元能源费用", note: "原expense确为0，费用确认/估值0/正量priced0合法，与缺价NA不同。" }, { id: "firstPrice", code: "FT-2026-1106", title: "为已分摊用量补充价格", note: "原run/line金额NA不改，首次价差只进netValuation，量不变。" }, { id: "reprice", code: "FT-2026-1107", title: "调整已计价的能源费用", note: "只原line_source或封存未分摊，金额反向不返量，调价quantityDelta=0。" }, { id: "overPhysical", code: "FT-2026-1108", title: "物理剩80，候选要90", note: "原100已净占20，不能换run/key/component造额度。" }, { id: "overComponent", code: "FT-2026-1109", title: "物理有余，稳定分量只剩50", note: "分量跨版预算独立核，不能换component行ID恢复。" }, { id: "overBoundary", code: "FT-2026-1110", title: "同边界其它分量已净占70", note: "当前interval有余，不等整个边界还有60。" }, { id: "zeroBasis", code: "FT-2026-1111", title: "目标全基数0，不能平均凑平", note: "缺真实目标/全0基数阻正式，独立审批不替真实来源。" }, { id: "lineage", code: "FT-2026-1112", title: "同经济份额已直入成本", note: "来源和派生分量同一谱系，不再次确认第二份成本。" }, { id: "closed", code: "FT-2026-1113", title: "原期已关，正式纠正待重开", note: "保原量/价，不换period绕关；即时限制与正式反向分开。" }, { id: "missing", code: "FT-2026-1114", title: "完整来源缺页，待补齐", note: "page_slice/权限不足不冒完整预算，不能填0或声称剩余充足。" }, { id: "unknown", code: "FT-2026-1115", title: "原分摊提交未知，查原请求号", note: "保原T/source/component/目标/输入/key，不重分摊。" }];
export const route = [{ title: "先核互斥物理来源", who: "能源配置/复核", before: "同窗父子完整interval/单位/拓扑，确定parent/children/disjoint模式与稳定component。", after: "唯一可承接边界与真实源预算，不是新增一份物理用量。", boundary: "父100不能再加子40/50/残差10，缺子集合不能造残差。" }, { title: "分清费用与估值", who: "财务/成本责任", before: "唯一真实expense及版、能源可归属份额、直入/派生经济谱系，真实估值原件。", after: "charge/valuation各自事实，quantity_only金额NA或真实priced0分清。", boundary: "估值面额不再加一份成本；无支付/退款。" }, { title: "核完整T与目标计划", who: "编制/独立批准责任", before: "捕获前真实T/摘要/依赖/报告/批准，全目标基数/12位权重，逐源逐行与未分摊/双尾差。", after: "可审阅有限预览；正式还核四数量预算及同费用净额。", boundary: "首屏不是全源，全基数0不能默认平均，改计划须新T/批准。" }, { title: "一次正式承接", who: "独立分摊责任", before: "物理interval、稳定component跨版、边界总量及run/source/line/未分摊守恒；当前期间/权限。", after: "真实run/source_use/line/inputArchive一份，未分摊也占源。", boundary: "available只减一次netConsumed，不再减未分摊子集。" }, { title: "原份额纠正与追溯", who: "能源/成本/期间", before: "原line_source或原use封存未分摊、净剩量价、实际新估值前链和原期准入。", after: "reverse/release/first_price/reprice分责，原R不可变，净量/净估值另列。", boundary: "金额反向不返量，价差不退款，quantityDelta不可写且真实生成0，unknown只查原key。" }];
export function decimal(v, scale = 6, max = 14, signed = false) {
  if (typeof v !== "string" || !new RegExp("^" + (signed ? "-?" : "") + "(0|[1-9]\\d{0," + (max - 1) + "})(\\.\\d{1," + scale + "})?$").test(v)) return null;
  const neg = v[0] === "-", s = neg ? v.slice(1) : v, [w, f = ""] = s.split(".");
  return (BigInt(w) * 10n ** BigInt(scale) + BigInt(f.padEnd(scale, "0"))) * (neg ? -1n : 1n);
}
export function text(v, scale = 6) {
  const neg = v < 0n, s = neg ? -v : v, p = 10n ** BigInt(scale), f = String(s % p).padStart(scale, "0").replace(/0+$/, "");
  return (neg ? "-" : "") + String(s / p) + (f ? "." + f : "");
}
const Q = (v) => decimal(v), M = (v) => decimal(v, 4, 16), W = (v) => decimal(v, 12, 16), D = (v) => decimal(v, 4, 16, true);
const originalRun = (mode) => ({ id: "FT-2026-ORIG-RUN", sourceUse: "FT-2026-ORIG-SOURCE-USE", interval: "YL-2026-INTERVAL-A", component: "PARENT-DIRECT-STABLE", mode, sourceQuantity: "60", sourceAmount: mode === "priced" ? "60" : null, lines: [{ id: "FT-2026-LINE-A", sourceId: "FT-2026-LINE-SOURCE-A", key: "A", quantity: "30", amount: mode === "priced" ? "30" : null, quantityTail: "0", amountTail: mode === "priced" ? "0" : null }, { id: "FT-2026-LINE-B", sourceId: "FT-2026-LINE-SOURCE-B", key: "B", quantity: "20", amount: mode === "priced" ? "20" : null, quantityTail: "0", amountTail: mode === "priced" ? "0" : null }], unallocatedQuantity: "10", unallocatedAmount: mode === "priced" ? "10" : null, inputArchive: "FT-2026-ORIG-ARCHIVE" });
function make(id) {
  const pre = ["firstPrice", "reprice", "closed"].includes(id), zero = id === "zero", unpriced = id === "quantity" || id === "firstPrice";
  const form = { mode: unpriced ? "quantity_only" : "priced", sourceQuantity: id === "overPhysical" ? "90" : "60", unallocated: "10", basisA: id === "zeroBasis" ? "0" : "1", basisB: id === "zeroBasis" ? "0" : "2", weightA: id === "zeroBasis" ? "0" : "0.333333333333", weightB: id === "zeroBasis" ? "0" : "0.666666666667", from: "2026-10-26T08:00:00+08:00", until: "2026-10-26T16:00:00+08:00", boundaryMode: "disjoint_components", completeChildren: true, chargeAmount: zero ? "0" : "200", quote: zero ? "zero" : "base", valuationAmount: zero ? "0" : "100", line: "A", reverseQuantity: "0", reverseAmount: "5", releaseQuantity: "5", releaseAmount: "5", adjustKind: id === "firstPrice" ? "first_price" : "reprice", adjustQuote: id === "firstPrice" ? "base" : "lower", amountDelta: id === "firstPrice" ? "30" : "-3", reason: "allocation_error", note: "依据原完整来源与受准政策，量价/净额与实际资金分轴。" };
  return { id, role: "approver", componentKey: id === "overComponent" ? "PARENT-RESIDUAL-70-STABLE" : "PARENT-DIRECT-STABLE", form, approvedT: structuredClone({ mode: form.mode, sourceQuantity: form.sourceQuantity, unallocated: form.unallocated, basisA: form.basisA, basisB: form.basisB, weightA: form.weightA, weightB: form.weightB, from: form.from, until: form.until }), boundary: id === "boundary" ? null : { control: "BJ-2026-08", revision: "BJ-2026-R4", version: "4", mode: id === "overComponent" ? "disjoint_components" : "parent_direct", quantity: "100", components: id === "overComponent" ? [{ key: "PARENT-RESIDUAL-70-STABLE", kind: "residual", quantity: "70", interval: "YL-2026-INTERVAL-A", excludedChildIntervals: ["YL-2026-CHILD-30"] }, { key: "CHILD-30-STABLE", kind: "physical", quantity: "30", interval: "YL-2026-CHILD-30" }] : [{ key: "PARENT-DIRECT-STABLE", kind: "physical", quantity: "100", interval: "YL-2026-INTERVAL-A" }] }, charge: ["charge", "zero"].includes(id) ? null : { id: "FY-2026-CHARGE-08", version: "4", state: "confirmed", amount: "200", expense: "FY-2026-EXPENSE-08" }, expense: { id: zero ? "FY-2026-EXPENSE-ZERO" : "FY-2026-EXPENSE-08", version: "6", energyAmount: zero ? "0" : "200", currency: "CNY" }, valuations: zero || id === "charge" ? [] : [{ id: "PG-2026-BASE", quote: "base", valuedQuantity: "100", amount: "100", currency: "CNY", previousValuationId: null }, ...["reprice", "closed"].includes(id) ? [{ id: "PG-2026-LOWER", quote: "lower", valuedQuantity: "100", amount: "90", currency: "CNY", previousValuationId: "PG-2026-BASE" }] : []], run: pre ? originalRun(unpriced ? "quantity_only" : "priced") : null, reversals: [], releases: [], adjustments: [], oldPhysical: "20", oldComponent: "20", oldBoundary: id === "overBoundary" ? "70" : "20", physicalCap: "100", componentCap: id === "overComponent" ? "70" : "100", boundaryCap: "100", directEconomic: zero ? "0" : "20", oldEnergyEconomic: zero ? "0" : "20", lineageConflict: id === "lineage", sourceComplete: id !== "missing", periodOpen: id !== "closed", sourceRead: false, confirmation: null, history: [], error: "", notice: "", queried: false, unknown: id === "unknown" ? { key: "FT-2026-UNKNOWN-1115", input: "FT-2026-INPUT-1115", draft: "FT-2026-T-R5", interval: "YL-2026-INTERVAL-A", component: "PARENT-DIRECT-STABLE" } : null };
}
export function initialAllocationState() {
  return { selected: "normal", cases: Object.fromEntries(tasks.map((t) => [t.id, make(t.id)])) };
}
export const current = (s) => s.cases[s.selected];
export function boundaryPreview(c) {
  const mode = c.form.boundaryMode;
  return mode === "parent_direct" ? { quantity: "100", components: [{ key: "PARENT-DIRECT-STABLE", kind: "physical", quantity: "100" }] } : mode === "children_direct" ? { quantity: "90", components: [{ key: "CHILD-A-STABLE", kind: "physical", quantity: "40" }, { key: "CHILD-B-STABLE", kind: "physical", quantity: "50" }] } : { quantity: "100", components: [{ key: "CHILD-A-STABLE", kind: "physical", quantity: "40" }, { key: "CHILD-B-STABLE", kind: "physical", quantity: "50" }, { key: "PARENT-RESIDUAL-STABLE", kind: "residual", quantity: "10" }] };
}
export function lineNet(c, key) {
  const l = c.run?.lines.find((x) => x.key === key);
  if (!l) return null;
  const rev = c.reversals.filter((r) => r.line === key), adj = c.adjustments.filter((r) => r.line === key);
  const q = Q(l.quantity) - rev.reduce((s, r) => s + Q(r.quantity), 0n);
  let money = l.amount === null ? null : M(l.amount);
  if (money === null && adj.length) money = 0n;
  if (money !== null) money += adj.reduce((s, r) => s + D(r.amountDelta), 0n) - rev.reduce((s, r) => s + (r.amount === null ? 0n : M(r.amount)), 0n);
  return { ...l, netQuantity: text(q), netAmount: money === null ? null : text(money, 4), lastAdjustment: adj.at(-1)?.id || null };
}
export function balances(c) {
  const lines = c.run ? c.run.lines.map((l) => lineNet(c, l.key)) : [];
  const reserved = c.run ? Q(c.run.unallocatedQuantity) - c.releases.reduce((s, r) => s + Q(r.quantity), 0n) : 0n;
  const reservedMoney = !c.run || c.run.unallocatedAmount === null ? null : M(c.run.unallocatedAmount) - c.releases.reduce((s, r) => s + (r.amount === null ? 0n : M(r.amount)), 0n);
  const newQ = lines.reduce((s, l) => s + Q(l.netQuantity), 0n) + reserved;
  const knownMoney = lines.reduce((s, l) => s + (l.netAmount === null ? 0n : M(l.netAmount)), 0n) + (reservedMoney ?? 0n);
  const economic = M(c.directEconomic) + M(c.oldEnergyEconomic) + knownMoney;
  return { lines, newQuantity: text(newQ), reserved: text(reserved), reservedAmount: reservedMoney === null ? null : text(reservedMoney, 4), knownNewMoney: text(knownMoney, 4), partlyUnpriced: Boolean(c.run) && (lines.some((l) => l.netAmount === null) || reserved > 0n && reservedMoney === null), physicalUsed: text(Q(c.oldPhysical) + newQ), componentUsed: text(Q(c.oldComponent) + newQ), boundaryUsed: text(Q(c.oldBoundary) + newQ), physicalAvailable: text(Q(c.physicalCap) - Q(c.oldPhysical) - newQ), componentAvailable: text(Q(c.componentCap) - Q(c.oldComponent) - newQ), boundaryAvailable: text(Q(c.boundaryCap) - Q(c.oldBoundary) - newQ), economicUsed: text(economic, 4), economicAvailable: c.charge?.state === "confirmed" ? text(M(c.charge.amount) - economic, 4) : null };
}
export function allocationPreview(c) {
  const f = c.form, q = Q(f.sourceQuantity), u = Q(f.unallocated), a = W(f.weightA), b = W(f.weightB);
  if (q === null || u === null || a === null || b === null || q <= 0n || u > q || a + b !== 1000000000000n) return { valid: false, reason: "正来源量/未分摊量及12位归一权重必须可核，权重和须本例原规则的1。" };
  if (Q(f.basisA) === null || Q(f.basisB) === null || Q(f.basisA) + Q(f.basisB) === 0n) return { valid: false, reason: "目标全基数0/缺真实来源，不能默认平均。" };
  const pool = q - u, qa = pool * a / 1000000000000n, qb = pool * b / 1000000000000n, qt = pool - qa - qb;
  const zero = c.id === "zero", priced = f.mode === "priced", sourceAmount = priced ? zero ? 0n : (q + 50n) / 100n : null, unAmount = priced ? zero ? 0n : (u + 50n) / 100n : null;
  let ma = null, mb = null, mt = null;
  if (priced) {
    const moneyPool = sourceAmount - unAmount;
    ma = moneyPool * a / 1000000000000n;
    mb = moneyPool * b / 1000000000000n;
    mt = moneyPool - ma - mb;
    mb += mt;
  }
  return { valid: true, sourceQuantity: f.sourceQuantity, sourceAmount: sourceAmount === null ? null : text(sourceAmount, 4), unallocated: f.unallocated, unallocatedAmount: unAmount === null ? null : text(unAmount, 4), lines: [{ key: "A", quantity: text(qa + qt), amount: ma === null ? null : text(ma, 4), quantityTail: text(qt), amountTail: priced ? "0" : null }, { key: "B", quantity: text(qb), amount: mb === null ? null : text(mb, 4), quantityTail: "0", amountTail: mt === null ? null : text(mt, 4) }] };
}
export function expectedDelta(c) {
  const l = lineNet(c, c.form.line);
  if (!l) return null;
  const numerator = c.form.adjustQuote === "lower" ? 90n : c.form.adjustQuote === "zero" ? 0n : 100n;
  const raw = Q(l.netQuantity) * numerator * 10000n;
  const denominator = 100n * 1000000n;
  const newMoney = (raw + denominator / 2n) / denominator;
  return text(newMoney - (l.netAmount === null ? 0n : M(l.netAmount)), 4);
}
const planFields = ["mode", "sourceQuantity", "unallocated", "basisA", "basisB", "weightA", "weightB", "from", "until"];
export const signature = (c, a) => JSON.stringify({ action: a, form: c.form, boundary: c.boundary, charge: c.charge, run: c.run, reversals: c.reversals, releases: c.releases, adjustments: c.adjustments, valuations: c.valuations });
export function queueStatus(c) {
  if (c.unknown) return "原分摊未知 · 查原请求号";
  if (!c.sourceComplete) return "来源缺页 · 禁正式";
  if (c.history.length) return { boundary: "边界已发布", charge: "费用已确认", restrictCharge: "费用已限制", valuation: "估值已登记，未多耗量", allocate: "正式分摊已记", reverse: "原份额反向已记", release: "未分摊释放已记", adjust: "价差已记，量不变" }[c.history.at(-1).action];
  return c.run ? "已有原分摊 · 待原份额办理" : "待核原来源与批准";
}
export function issue(c, a) {
  if (a === "query") return c.unknown ? "" : "没有原未知回执。";
  if (c.unknown) return "原分摊效力未知，保原T/源/目标/输入/key，只查原回执。";
  if (c.role !== actions[a]?.role) return "当前展示/核对岗位不承担本动作，不因切换授真实权限。";
  if (!c.sourceRead) return "先核本轮完整原来源、原件与当前准入。";
  if (!c.sourceComplete) return "完整来源缺页/无权不是0行，不把page_slice冒全源。";
  if (!c.periodOpen && a !== "restrictCharge") return "原期已关闭，缺真实有界重开；不能换period或新key绕过正式纠正。";
  if (!c.form.note.trim()) return "保实际依据与原因原件。";
  const f = c.form, B = balances(c);
  if (a === "boundary") {
    if (c.id !== "boundary") return "本任务没有另一个拓扑/完整分解批准，保持原稳定边界。";
    if (c.boundary) return "本例边界已发布，模式变更须处理原净占与新完整批准。";
    if (!isOffsetDateTime(f.from) || !isOffsetDateTime(f.until) || Date.parse(f.until) <= Date.parse(f.from)) return "边界窗口须合法日历/时区，半开非空。";
    if (f.from !== c.approvedT.from || f.until !== c.approvedT.until) return "与本原父子interval完整覆盖窗不同，不能拿全窗100/40/50冒子窗来源。";
    if (f.boundaryMode === "disjoint_components" && !f.completeChildren) return "缺父同窗全部子集合，不能造残差10。";
  }
  if (a === "charge") {
    if (!["charge", "zero"].includes(c.id)) return "本任务已有真实费用根；确认变更需该expense完整新原件，不按价版另起。";
    if (M(f.chargeAmount) === null) return "真实能源份额金额须规范非负4位文本，未知不0。";
    if (f.chargeAmount !== c.expense.energyAmount) return "与真实expense可归属能源份额原件不一致，不能自造价款。";
    if (M(f.chargeAmount) < M(B.economicUsed)) return "新费用金额低于同谱系净已归属，先限制及完整影响，不裁负剩余。";
  }
  if (a === "restrictCharge" && !c.charge) return "先有原真实charge，不能限制未来ID。";
  if (a === "valuation") {
    if (!c.charge || c.charge.state !== "confirmed") return "先有真实confirmed费用根和原币，不以预测价冒实际估值。";
    const amount = f.quote === "zero" ? "0" : f.quote === "lower" ? "90" : "100";
    if (f.valuationAmount !== amount || f.quote === "zero" && c.id !== "zero" || f.quote !== "zero" && c.id === "zero") return "本估值须匹配真实价原件/实际0价，不能改数字沿旧证据。";
  }
  if (a === "allocate") {
    if (!["normal", "quantity", "zero", "overPhysical", "overComponent", "overBoundary", "zeroBasis", "lineage"].includes(c.id)) return "本任务未提供该分摊的真实捕获前T，不临时造批准或新run。";
    if (c.run) return "本原T已分摊，保原结果不重复耗量。";
    if (planFields.some((k) => f[k] !== c.approvedT[k])) return "完整计划已改变，需真实新T/摘要/依赖/独立批准，不能沿旧批准。";
    if (!isOffsetDateTime(f.from) || !isOffsetDateTime(f.until) || Date.parse(f.until) <= Date.parse(f.from)) return "实际来源窗需合法日历/时区。";
    if (Q(f.basisA) === 0n && Q(f.basisB) === 0n) return "全基数0，不能默认平均分摊。";
    const p = allocationPreview(c);
    if (!p.valid) return p.reason;
    if (!c.boundary) return "缺已确认互斥边界。";
    if (Q(p.sourceQuantity) > Q(B.physicalAvailable)) return "超过同物理interval净剩余，换run/key不新增额度。";
    if (Q(p.sourceQuantity) > Q(B.componentAvailable)) return "超过稳定component跨版净剩余，换行ID不能恢复预算。";
    if (Q(p.sourceQuantity) > Q(B.boundaryAvailable)) return "超过同边界全部component总净剩余。";
    if (p.lines.reduce((s, l) => s + Q(l.quantity), Q(p.unallocated)) !== Q(p.sourceQuantity)) return "run/source/line/未分摊物量不守恒。";
    if (f.mode === "priced") {
      if (!c.charge || c.charge.state !== "confirmed" || !c.valuations.length) return "缺confirmed费用/真实估值，不能将NA冒priced或0。";
      if (c.lineageConflict) return "同经济分量已直入成本，不能把原expense和派生份额重复计一次。";
      if (M(p.sourceAmount) > M(B.economicAvailable)) return "同唯一expense经济剩额不足；估值换版不恢复金额。";
    }
  }
  if (["reverse", "release", "adjust"].includes(a)) {
    if (!c.run) return "先选择真实原run/source_use/明细，不能造未来来源。";
    if (a === "reverse") {
      const l = lineNet(c, f.line), q = Q(f.reverseQuantity), m = f.reverseAmount === "" ? null : M(f.reverseAmount);
      if (q === null || f.reverseAmount !== "" && m === null) return "反向量/额非负规范；负价差走adjust，不负reverse。";
      if (c.run.mode === "quantity_only" && f.reverseAmount !== "") return "原quantity_only金额NA，本代表量反向不借金额框冒原priced。";
      if (q === 0n && (m === null || m === 0n)) return "量/额至少一维真正大于0，0字符串不能绕。";
      if (q > Q(l.netQuantity) || m !== null && (l.netAmount === null || m > M(l.netAmount))) return "超过原line_source真实净剩量/额。";
    }
    if (a === "release") {
      const q = Q(f.releaseQuantity), m = f.releaseAmount === "" ? null : M(f.releaseAmount);
      if (q === null || f.releaseAmount !== "" && m === null || q === 0n && (m === null || m === 0n)) return "释放只原use封存未分摊，非负且至少一维正。";
      if (c.run.unallocatedAmount === null && f.releaseAmount !== "") return "原未分摊金额NA，本代表保持NA，不伪0价。";
      if (q > Q(B.reserved) || m !== null && (B.reservedAmount === null || m > M(B.reservedAmount))) return "超过原封存未分摊真实净剩，不造假line。";
    }
    if (a === "adjust") {
      const l = lineNet(c, f.line);
      if (!c.charge || c.charge.state !== "confirmed") return "新估值须真实confirmed唯一expense/原币，限制后不得沿旧价新增经济归属。";
      if (!c.valuations.some((v) => v.quote === f.adjustQuote)) return "必须已有真实新估值ID/原件，先由财务登记或选择已有，不凭价格预测造valuation。";
      if (f.adjustKind === "first_price" && l.netAmount !== null || f.adjustKind === "reprice" && l.netAmount === null) return "first_price/reprice按原份额当前净计价前链选择，NA不当0。";
      if (f.adjustQuote === "zero" && c.id !== "zero") return "本费用无真实0价原件，不用零价重估释放金额。";
      if (D(f.amountDelta) === null || D(f.amountDelta) !== D(expectedDelta(c))) return "须匹配真实新估值及原份额当前净金额的精确价差/前链。";
      if (D(f.amountDelta) > M(B.economicAvailable)) return "新价差超过唯一expense净剩额，不能换valuation绕。";
    }
  }
  if (c.confirmation?.action !== a || c.confirmation.signature !== signature(c, a)) return "先核本动作同对象/输入/原净剩与前链，不沿旧勾选。";
  return "";
}
function reduceCase(c, a) {
  if (a.type === "edit") return c.unknown ? c : { ...c, form: { ...c.form, ...a.patch }, confirmation: null, error: "", notice: "" };
  if (a.type === "role") return { ...c, role: a.id, sourceRead: false, confirmation: null, error: "" };
  if (a.type === "read") return { ...c, sourceRead: true, error: "", notice: "已阅本轮有权原来源，不授执行。" };
  if (a.type === "confirm") return { ...c, confirmation: { action: a.action, signature: signature(c, a.action) }, error: "" };
  if (a.type === "adoptDelta") return { ...c, form: { ...c.form, amountDelta: expectedDelta(c) || "" }, confirmation: null };
  const error = issue(c, a.type);
  if (error) return { ...c, error, notice: "" };
  if (a.type === "query") return { ...c, queried: true, notice: "原分摊仍unknown，不新key重做。" };
  const id = "FT-2026-" + c.id + "-" + (c.history.length + 1), bump = (v) => String(BigInt(v) + 1n);
  let patch = {}, R = { resultKind: actions[a.type].code, physicalInstrumentCommandSent: false, paymentOrRefundSent: false, secondConsumptionPosted: false };
  if (a.type === "boundary") {
    const p = boundaryPreview(c);
    patch = { boundary: { control: id + "-CONTROL", revision: id + "-REV", version: "1", mode: c.form.boundaryMode, ...p } };
    R = { ...R, boundaryControlId: patch.boundary.control, boundaryRevisionId: patch.boundary.revision, committedVersion: "1", state: "confirmed", mode: c.form.boundaryMode, componentIds: p.components.map((x) => id + "-" + x.key), quantity: p.quantity, uomId: "DW-2026-KWH" };
  }
  if (a.type === "charge") {
    patch = { charge: { id: c.charge?.id || "FY-2026-CHARGE-" + c.expense.id, version: c.charge ? bump(c.charge.version) : "1", state: "confirmed", amount: c.form.chargeAmount, expense: c.expense.id } };
    R = { ...R, chargeSourceId: patch.charge.id, chargeEventId: id, expenseDocumentId: c.expense.id, committedVersion: patch.charge.version, state: "confirmed", confirmedEnergyAmount: patch.charge.amount, currencyCode: "CNY" };
  }
  if (a.type === "restrictCharge") {
    patch = { charge: { ...c.charge, version: bump(c.charge.version), state: "restricted", amount: null } };
    R = { ...R, chargeSourceId: c.charge.id, chargeEventId: id, expenseDocumentId: c.expense.id, committedVersion: patch.charge.version, state: "restricted", confirmedEnergyAmount: null, currencyCode: "CNY" };
  }
  if (a.type === "valuation") {
    const v = { id, quote: c.form.quote, valuedQuantity: "100", amount: c.form.valuationAmount, currency: "CNY", previousValuationId: c.valuations.at(-1)?.id || null };
    patch = { valuations: [...c.valuations, v] };
    R = { ...R, valuationId: id, intervalId: "YL-2026-INTERVAL-A", usageRevisionId: "YL-2026-USAGE-100-R4", valuationNo: c.valuations.length + 1, valuedQuantity: "100", amount: v.amount, currencyCode: "CNY" };
  }
  if (a.type === "allocate") {
    const p = allocationPreview(c);
    const run = { id, sourceUse: id + "-USE", interval: "YL-2026-INTERVAL-A", component: c.componentKey, mode: c.form.mode, sourceQuantity: p.sourceQuantity, sourceAmount: p.sourceAmount, lines: p.lines.map((l) => ({ ...l, id: id + "-LINE-" + l.key, sourceId: id + "-LINE-SOURCE-" + l.key })), unallocatedQuantity: p.unallocated, unallocatedAmount: p.unallocatedAmount, inputArchive: "FT-2026-T-R5-ARCHIVE" };
    patch = { run };
    R = { ...R, runId: id, sourceUseIds: [run.sourceUse], lineIds: run.lines.map((l) => l.id), valuationMode: run.mode, sourceQuantity: run.sourceQuantity, uomId: "DW-2026-KWH", sourceAmount: run.sourceAmount, currencyCode: run.mode === "priced" ? "CNY" : null, inputArchive: run.inputArchive };
  }
  if (a.type === "reverse") {
    const l = lineNet(c, c.form.line), v = { id, line: c.form.line, quantity: c.form.reverseQuantity, amount: c.form.reverseAmount === "" ? null : c.form.reverseAmount };
    patch = { reversals: [...c.reversals, v] };
    R = { ...R, reversalId: id, componentKind: "line_source", originalLineSourceId: l.sourceId, sourceUseId: c.run.sourceUse, intervalId: c.run.interval, quantity: v.quantity, amount: v.amount };
  }
  if (a.type === "release") {
    const v = { id, quantity: c.form.releaseQuantity, amount: c.form.releaseAmount === "" ? null : c.form.releaseAmount };
    patch = { releases: [...c.releases, v] };
    R = { ...R, reversalId: id, componentKind: "unallocated", originalLineSourceId: null, sourceUseId: c.run.sourceUse, intervalId: c.run.interval, quantity: v.quantity, amount: v.amount };
  }
  if (a.type === "adjust") {
    const l = lineNet(c, c.form.line), v = { id, line: c.form.line, kind: c.form.adjustKind, amountDelta: c.form.amountDelta, previousAdjustmentId: l.lastAdjustment, newValuation: c.valuations.findLast((v2) => v2.quote === c.form.adjustQuote).id };
    patch = { adjustments: [...c.adjustments, v] };
    R = { ...R, adjustmentId: id, originalLineSourceId: l.sourceId, sourceUseId: c.run.sourceUse, kind: v.kind, amountDelta: v.amountDelta, quantityDelta: "0" };
  }
  return { ...c, ...patch, confirmation: null, error: "", notice: "本步业务资料结果已记；原量价不覆盖，净效力另列，无仪器/资金或二次耗量。", history: [...c.history, { id, action: a.type, command: actions[a.type].code, result: R, input: structuredClone(c.form), before: balances(c) }] };
}
export function allocationReducer(s, a) {
  if (a.type === "begin_review_session") return { ...s, cases: Object.fromEntries(Object.entries(s.cases).map(([id, c]) => [id, { ...c, sourceRead: false, confirmation: null }])) };
  if (a.type === "select") return s.cases[a.id] ? { ...s, selected: a.id } : s;
  return { ...s, cases: { ...s.cases, [s.selected]: reduceCase(current(s), a) } };
}
