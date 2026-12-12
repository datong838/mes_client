// @ts-nocheck — 视觉稿移植（九十三节）
import { isCalendarDate, isOffsetDateTime } from '../../../components/visualShared/calendarTime';
export const roles = [["editor", "陈宁 · 报价编制"], ["publisher", "林岚 · 价格发布办理"], ["acceptor", "周涵 · 客户接受登记"], ["controller", "程雨 · 价格变更办理"], ["reader", "获权跟单 · 只读"]];
export const actions = { create: ["保存报价草稿", "quote.createDraft", "editor", "只保存完整报价内容与实际作者/原时刻，不发布或向客户发送。"], revise: ["保存完整报价修订", "quote.reviseDraft", "editor", "按原draft/CAS追加完整内容，旧批准不适用改后价格/税币种/有效窗。"], publish: ["发布原获准报价", "quote.publish", "publisher", "固定真实草稿与独立批准、作者原quotedAt、全部行；同时产生scope/capacity，不等客户接受。"], accept: ["登记客户真实接受", "quote.recordAcceptance", "acceptor", "订单按真实量/条款，服务债务按金额；同客户/主体/原币，接受不生债或确认订单。"], reprice: ["按原组生成调价草稿", "quote.repriceBatch", "controller", "按atomic/per_quote和固定算法/市场时点，各组generated或rejected；不自动发布或改原接受价。"], retire: ["退役未来采用范围", "quote.retire", "controller", "阻止未来采用，保已接受及订单原条款，不清容量或删除原价。"], supersede: ["以已发布相容版取代", "quote.supersede", "controller", "只用真实已发布相容替代版，原接受及历史条款仍引用原版。"], reverse: ["反向原接受分量", "quote.reverseAcceptance", "controller", "核原剩余数量/原价五维和下游实际处置，只恢复原容量分量，不退款、不重开scope。"], sync: ["同步工艺销售价", "quote.syncProcessSalesPrices", "controller", "仅原准报价组件到真实process sales价，atomic全部同态，不改工资工价。"], terms: ["发布工艺商业条款", "processPrice.publishTerms", "publisher", "独立主档子任务，customer-sales与supplier-purchase、量/额及来源分支各自互斥，不是工资价。"] };
export const route = [["明确报价口径", "真实作者与quotedAt、客户法人、单位/总额、税币种/窗口和条件逐行确定。", "缺价保pending，不补0；固定总额不除件数假造单位价。"], ["整理与独立审价", "保存草稿→完整修订→完整报告/依赖和原独立批准。", "保存不是发布；任意改内容后旧批准不沿用。"], ["正式发布报价", "按原已批草稿/全部行发布，读取scope/capacity和稳定行映射。", "不自动向客户发送，也不表示客户接受。"], ["登记接受与来源", "原客户证据→同客户订单条款与真实量，或真实amount_only服务债务金额。", "价格接受不是订单确认/新债务/实物履约。"], ["后续受控变化", "分组调价草稿、原接受反向、取代/退役和销售工艺价另按真实范围办理。", "保原价税/原接受和下游原结果，反向不付款退款。"]];
export const tasks = [["draft", "编制客户待核的二类报价", "draft"], ["publish", "发布已获准R7报价", "publish"], ["order", "客户接受订单20支", "accept"], ["service", "接受真实服务债务200元", "accept"], ["zero", "真实零额服务接受与闭合", "accept"], ["reverse", "原订单接受部分撤销", "reverse"], ["serviceReverse", "原服务接受金额撤销", "reverse"], ["reprice", "两报价逐组调价", "reprice"], ["market", "按固定市场观察刷新", "reprice"], ["retire", "停止旧版未来采用", "lifecycle"], ["supersede", "用相容正式R6取代", "lifecycle"], ["sync", "报价组件同步销售工艺价", "sync"], ["syncFailure", "同步目标冲突整组拒绝", "sync"], ["terms", "手工发布工艺销售条款", "terms"], ["pending", "价格待定的编制稿", "draft"], ["stale", "改后内容与旧批准不符", "publish"], ["employee", "服务目标其实是员工债务", "accept"], ["missing", "完整容量来源缺页", "accept"], ["unknown", "原发布回执UNKNOWN", "publish"]].map(([id, title, kind]) => ({ id, title, kind }));
export function dec(v, s = 6, whole = 14) {
  if (!new RegExp("^(?:0|[1-9]\\d{0," + (whole - 1) + "})(?:\\.\\d{1," + s + "})?$").test(v || "")) return null;
  const [a, b = ""] = v.split(".");
  return BigInt(a) * 10n ** BigInt(s) + BigInt(b.padEnd(s, "0"));
}
export function fmt(v, s = 6) {
  const sign = v < 0n ? "-" : "";
  let x = (v < 0n ? -v : v).toString().padStart(s + 1, "0");
  return sign + x.slice(0, -s) + (x.slice(-s).replace(/0+$/, "") ? "." + x.slice(-s).replace(/0+$/, "") : "");
}
const copy = (x) => JSON.parse(JSON.stringify(x));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const baseForm = () => ({ unitPrice: "", totalAmount: "", priceInputState: "known", taxBasis: "exclusive", taxRate: "0.13", currency: "CNY", author: "", quotedAt: "2026-10-25T10:00:00+08:00", validFrom: "2026-10-26T08:00:00+08:00", validUntil: "2026-11-30T18:00:00+08:00", businessDate: "2026-10-26", note: "", acceptQuantity: "20", acceptAmount: "200", reverseQuantity: "10", reverseAmount: "50", acceptedAt: "2026-10-26T10:00:00+08:00", target: "same", method: "unit_delta", delta: "1.00000001", atomicity: "per_quote", marketPresent: true, includeSecond: true, termsPrice: "12.12345678", termsScope: "100", pieceSurcharge: "0.5", termsSource: "manual", replacement: "DRILL-QUOTE-MY-R6" });
function fixture(t) {
  const f = baseForm();
  if (t.id === "pending") f.priceInputState = "pending";
  if (t.id === "market") {
    f.method = "market_refresh";
    f.includeSecond = false;
  }
  if (t.id === "zero") {
    f.totalAmount = "0";
    f.acceptAmount = "0";
    f.reverseAmount = "0";
  }
  const drafted = ["publish", "stale", "unknown"].includes(t.id);
  const original = { ...baseForm() };
  const service = ["service", "serviceReverse", "employee", "zero"].includes(t.id);
  const existing = ["reverse", "serviceReverse", "retire", "supersede"].includes(t.id);
  return { id: t.id, form: f, role: "editor", draft: drafted ? { id: "DRILL-QUOTE-DRAFT-" + t.id, version: t.id === "stale" ? "8" : "7", revision: "DRILL-QUOTE-DRAFT-R7", content: original, digest: "DRILL-QUOTE-CONTENT-R7" } : null, approval: drafted ? { id: "DRILL-QUOTE-APPROVAL-R7", report: "DRILL-QUOTE-REPORT-R7", dependency: "DRILL-QUOTE-DEPS-R7", version: "7", content: original, reviewer: "孟远 · 独立价格审核" } : null, sourceComplete: t.id !== "missing", hasFormalQuote: !["draft", "publish", "pending", "stale", "unknown"].includes(t.id), scopeState: "active", scopeVersion: "3", capacityVersion: "5", quoteRevision: "DRILL-QUOTE-MY-R5", authorAtQuote: "朱琳 · DRILL-EMP-ZHU（原报价时任职证据）", targetKind: service ? "service_debt" : "order", acceptances: existing ? [{ id: "DRILL-ACCEPT-ORIGINAL", version: "2", quantity: service ? null : ["retire", "supersede"].includes(t.id) ? "20" : "40", amount: service ? "400" : null, unitPrice: service ? null : "32.12345678", taxBasis: "exclusive", taxRate: "0.13", quoteBasisAmount: service ? "400" : null, net: service ? "400" : ["retire", "supersede"].includes(t.id) ? "642.4691" : "1284.9383", tax: service ? "52" : ["retire", "supersede"].includes(t.id) ? "83.521" : "167.0420", gross: service ? "452" : ["retire", "supersede"].includes(t.id) ? "725.9901" : "1451.9803", snapshotId: "DRILL-PRICE-SNAPSHOT-ORIGINAL" }] : [], reversals: [], targetLimit: service ? t.id === "zero" ? "0" : "500" : "60", originalTargetUsed: service ? "0" : "10", originalUsedQuantity: service ? null : ["retire", "supersede"].includes(t.id) ? "0" : "20", originalUsedAmount: service ? t.id === "zero" ? "0" : "100" : null, limit: service ? t.id === "zero" ? "0" : "1000" : "100", history: [], batch: null, sync: null, terms: null, published: false, read: false, confirmation: null, error: "", notice: "", unknown: t.id === "unknown" ? { key: "DRILL-QUOTE-PUBLISH-UNKNOWN-01", input: "原草稿R7 / 固定全部2行 / 原作者朱琳 / 原时窗/原批准", queries: 0 } : null };
}
export function initialQuotationState() {
  return { selected: "order", cases: Object.fromEntries(tasks.map((t) => [t.id, fixture(t)])) };
}
export const current = (s) => s.cases[s.selected];
const rounded = (v, drop) => {
  const unit = 10n ** BigInt(drop);
  return (v + unit / 2n) / unit;
};
export function priceSnapshot(f, quantity, amount) {
  if (amount !== null) {
    const basis2 = dec(amount, 4, 16), rate2 = dec(f.taxRate, 6, 1);
    if (basis2 === null || rate2 === null) return null;
    if (f.taxBasis === "exclusive") {
      const tax = rounded(basis2 * rate2, 6);
      return { net: fmt(basis2, 4), tax: fmt(tax, 4), gross: fmt(basis2 + tax, 4), quoteBasisAmount: amount };
    }
    const net2 = (basis2 * 1000000n + (1000000n + rate2) / 2n) / (1000000n + rate2);
    return { net: fmt(net2, 4), tax: fmt(basis2 - net2, 4), gross: fmt(basis2, 4), quoteBasisAmount: amount };
  }
  const price = dec(f.unitPrice, 8, 12), q = dec(quantity), rate = dec(f.taxRate, 6, 1);
  if (price === null || q === null || rate === null) return null;
  const basis = rounded(price * q, 10);
  if (f.taxBasis === "exclusive") {
    const tax = rounded(basis * rate, 6);
    return { net: fmt(basis, 4), tax: fmt(tax, 4), gross: fmt(basis + tax, 4), quoteBasisAmount: null };
  }
  const net = (basis * 1000000n + (1000000n + rate) / 2n) / (1000000n + rate);
  return { net: fmt(net, 4), tax: fmt(basis - net, 4), gross: fmt(basis, 4), quoteBasisAmount: null };
}
export function netAcceptance(c, a) {
  const rev = c.reversals.filter((r) => r.acceptanceId === a.id);
  return { quantity: a.quantity === null ? null : fmt(dec(a.quantity) - rev.reduce((n, r) => n + dec(r.quantity), 0n)), amount: a.amount === null ? null : fmt(dec(a.amount, 4, 16) - rev.reduce((n, r) => n + dec(r.amount, 4, 16), 0n), 4), reversed: rev.length > 0, zeroClosed: rev.some((r) => r.zeroClosed) };
}
export function capacity(c) {
  if (!c.sourceComplete || c.unknown || !c.hasFormalQuote) return { used: null, remaining: null, targetRemaining: null };
  const service = c.targetKind === "service_debt", used = (service ? dec(c.originalUsedAmount, 4, 16) : dec(c.originalUsedQuantity)) + c.acceptances.reduce((n, a) => n + (service ? dec(netAcceptance(c, a).amount, 4, 16) : dec(netAcceptance(c, a).quantity)), 0n);
  const localUsed = c.acceptances.reduce((n, a) => n + (service ? dec(netAcceptance(c, a).amount, 4, 16) : dec(netAcceptance(c, a).quantity)), 0n);
  return { used: fmt(used, service ? 4 : 6), remaining: fmt(dec(c.limit, service ? 4 : 6, service ? 16 : 14) - used, service ? 4 : 6), targetRemaining: fmt(dec(c.targetLimit, service ? 4 : 6, service ? 16 : 14) - dec(c.originalTargetUsed, service ? 4 : 6, service ? 16 : 14) - localUsed, service ? 4 : 6) };
}
export function lineContent(f) {
  const condition = { conditionPolicyRevisionId: "DRILL-COND-R3", materialGrade: { state: "specified", value: "6063" }, color: { state: "any" }, surfaceThickness: { state: "not_applicable" }, lengthMm: { state: "specified", value: "6000" }, packaging: { state: "specified", value: "标准捆装" }, unitWeight: { state: "pending" }, scrapFraction: { state: "not_applicable" } };
  return [{ clientLineKey: "PROFILE-L1", itemId: "DRILL-ITEM-6063", specRevisionId: "DRILL-SPEC-R6", priceMode: "fixed_unit", priceBasis: "per_piece", priceUomId: "DRILL-UOM-PIECE", ...f.priceInputState === "known" ? { unitPrice: f.unitPrice } : {}, pricePolicyRevisionId: "DRILL-PRICE-R4", quantityScopeKind: "bounded", quantityLimit: { value: "100", uomId: "DRILL-UOM-PIECE" }, taxBasis: f.taxBasis, taxRate: f.taxRate, roundingPolicyRevisionId: "DRILL-ROUND-CASE-R2", conditions: condition, priceWindow: { state: "not_applicable" }, components: [{ componentKey: "PRESS-C1", kind: "press", basis: "per_price_uom", amount: "12.12345678", uomId: "DRILL-UOM-PIECE", policyRevisionId: "DRILL-COMPONENT-POLICY-R3" }], processSteps: [{ stepNo: 1, operationTypeId: "DRILL-PRESS", routeStepId: "DRILL-ROUTE-STEP-1", componentKey: "PRESS-C1" }], priceInputState: f.priceInputState }, { clientLineKey: "SERVICE-L2", itemId: "DRILL-SERVICE-TEST", priceMode: "manual_total", priceBasis: "fixed_total", quantityScopeKind: "service", serviceScopePolicyId: "DRILL-SERVICE-POLICY-R2", ...f.priceInputState === "known" ? { totalAmount: f.totalAmount } : {}, amountPolicyRevisionId: "DRILL-AMOUNT-R2", taxBasis: f.taxBasis, taxRate: f.taxRate, roundingPolicyRevisionId: "DRILL-ROUND-CASE-R2", conditions: condition, priceWindow: { state: "not_applicable" }, components: [], priceInputState: f.priceInputState }];
}
export function businessError(c, key) {
  if (!actions[key]) return "未知动作。";
  if (c.unknown) return "原发布回执UNKNOWN，只查原key，不换价或换key重发。";
  if (c.role !== actions[key][2]) return "当前页面责任不办此动作；实际岗位、对象、字段用途仍由服务准入。";
  if (!c.sourceComplete) return "完整scope/capacity/全部接受反向与计费释放来源未齐，未知不补0。";
  if (!c.read || c.confirmation !== key) return "先核本轮完整来源并理解本步实际效力，查阅不生成批准。";
  const f = c.form, t = tasks.find((t2) => t2.id === c.id);
  if (!isCalendarDate(f.businessDate)) return "业务日非法。";
  if (["create", "revise", "publish"].includes(key)) {
    if (!isOffsetDateTime(f.quotedAt) || !isOffsetDateTime(f.validFrom) || !isOffsetDateTime(f.validUntil) || Date.parse(f.validFrom) >= Date.parse(f.validUntil)) return "原报价时刻与有效半开时窗须合法且顺序正确。";
    if (f.author !== "DRILL-EMP-ZHU") return "当前作者缺原quotedAt的实际任职/来源证据，不以登录人替作者。";
    if (f.currency !== "CNY" || !["exclusive", "inclusive"].includes(f.taxBasis) || dec(f.taxRate, 6, 1) === null || dec(f.taxRate, 6, 1) > 1000000n) return "币种、原税口径和0至1税率须准确。";
    if (f.priceInputState === "known" && (dec(f.unitPrice, 8, 12) === null || dec(f.totalAmount, 4, 16) === null)) return "已知单位价最多8位、总额最多4位；待定不补0。";
    if (key === "create" && c.draft) return "已有草稿应完整修订。";
    if (key === "revise" && c.published) return "草稿已正式发布，原内容不能再普通修订；应另建受控后继草稿。";
    if (key === "revise" && !c.draft) return "缺原draft/CAS。";
    if (key === "publish" && (!c.draft || !c.approval || c.draft.version !== c.approval.version || !eq(c.draft.content, c.approval.content) || !eq(f, c.draft.content))) return "当前完整内容/版本不匹配真实原独立批准，须重新报告/批准，不能本地补passed。";
    if (key === "publish" && c.published) return "已发布，读原回执，不重复出版。";
  }
  if (["accept", "retire", "supersede"].includes(key) && c.scopeState !== "active") return "当前范围已退役/被取代，不能新增采用；原历史仍在。";
  if (key === "accept") {
    if (t.kind !== "accept") return "本任务不是独立客户接受任务；发布不能自动获得客户回应证据。";
    if (!isOffsetDateTime(f.acceptedAt)) return "客户实际接受时刻须合法。";
    if (Date.parse(f.acceptedAt) < Date.parse(f.validFrom) || Date.parse(f.acceptedAt) >= Date.parse(f.validUntil)) return "接受时刻不在原报价有效半开窗，不能按今日价/新窗接旧版。";
    if (f.target !== "same" || c.id === "employee") return "目标不是同客户business_partner/法人/币种及真实订单条款或amount_only债务；员工工资/报销不混入。";
    const service = c.targetKind === "service_debt", amount = dec(service ? f.acceptAmount : f.acceptQuantity, service ? 4 : 6, service ? 16 : 14);
    if (amount === null || !service && amount <= 0n) return "订单接受须正真实量；服务金额最多4位，真实0另保状态身份。";
    if (service && amount === 0n && c.id !== "zero") return "缺本次真实零承诺原件，请使用独立已具0价依据的零额任务，不把缺价补0。";
    if (amount > dec(capacity(c).remaining, service ? 4 : 6, service ? 16 : 14) || amount > dec(capacity(c).targetRemaining, service ? 4 : 6, service ? 16 : 14)) return "超过同源报价或真实目标范围净容量。";
    if (c.id === "zero" && c.acceptances.length) return "同一个真实0承诺已登记，不能换key重复记录。";
  }
  if (key === "reverse") {
    const orig = c.acceptances[0];
    if (!orig) return "缺真实原acceptance/价税快照。";
    const net = netAcceptance(c, orig), service = orig.amount !== null, value = dec(service ? f.reverseAmount : f.reverseQuantity, service ? 4 : 6, service ? 16 : 14);
    if (value === null || !service && value <= 0n || value > dec(service ? net.amount : net.quantity, service ? 4 : 6, service ? 16 : 14) || net.zeroClosed) return "超过原接受净余分量或零承诺已闭合；只反原身份。";
    if (service && value === 0n && dec(orig.amount, 4, 16) > 0n) return "非零原接受不能登记无分量0撤销；真实0承诺另按原状态闭合。";
    if (f.target === "unresolved") return "实际下游处置回执未完成，不能用计划/UNKNOWN当完成。";
  }
  if (key === "supersede" && f.replacement !== "DRILL-QUOTE-MY-R6") return "替代版未发布或客户/币/技术范围不相容。";
  if (key === "reprice") {
    if (!["atomic", "per_quote"].includes(f.atomicity)) return "不在原atomicityMode枚举内。";
    if (!["unit_delta", "market_refresh"].includes(f.method)) return "本代表只实现单位价差/市场刷新；factor/total_replacement保原能力，未在此实现。";
    if (f.method === "unit_delta" && dec(f.delta, 8, 12) === null) return "价差最多8位，不能截断。";
    if (f.method === "unit_delta" && dec(fmt(dec("32.12345678", 8, 12) + dec(f.delta, 8, 12), 8), 8, 12) === null) return "改后价超numeric(20,8)范围，不能舍入或截断。";
    if (f.method === "market_refresh" && !f.marketPresent) return "market_refresh每实际selection须真实marketInputs，缺测不0。";
  }
  if (["sync", "terms"].includes(key) && (!isOffsetDateTime(f.validFrom) || !isOffsetDateTime(f.validUntil) || Date.parse(f.validFrom) >= Date.parse(f.validUntil))) return "销售工艺价有效时窗须合法且有序。";
  if (key === "terms" && c.terms) return "本原已批条款已发布，后续变更须另固定真实target/previousTerms及独立批准。";
  if (key === "sync" && c.sync?.state === "completed") return "本次获准同步已完成，读原结果，不沿旧target版本重发。";
  if (key === "terms" && (dec(f.termsPrice, 8, 12) === null || !(dec(f.termsScope) > 0n) || dec(f.pieceSurcharge, 8, 12) === null)) return "独立工艺条款价8位、真实正scope量与独立件附加费须准确。";
  if (key === "terms" && f.termsSource !== "manual") return "本任务为manual指定原件，不得沿旧批准添加quote_component来源；完整分支保留后续。";
  return "";
}
export function status(c) {
  if (c.unknown) return "原请求号待对账";
  if (!c.sourceComplete) return "完整来源未齐";
  if (c.published) return "正式报价已发布";
  if (c.scopeState !== "active") return c.scopeState === "retired" ? "未来采用已退役" : "已被正式版取代";
  if (c.history.length) return "已办理 " + c.history.at(-1).command;
  if (c.draft) return "已有草稿 · 未发布";
  return "待本次办理";
}
export function quotationReducer(s, a) {
  if (a.type === "mount") return { ...s, cases: Object.fromEntries(Object.entries(s.cases).map(([k, c2]) => [k, { ...c2, read: false, confirmation: null }])) };
  if (a.type === "select") return { ...s, selected: a.id };
  let c = current(s), n = { ...c, error: "", notice: "" };
  const put = () => ({ ...s, cases: { ...s.cases, [s.selected]: n } });
  if (a.type === "role") {
    n.role = a.id;
    n.read = false;
    n.confirmation = null;
    return put();
  }
  if (a.type === "edit") {
    if (c.unknown) return s;
    n.form = { ...c.form, ...a.patch };
    n.read = false;
    n.confirmation = null;
    return put();
  }
  if (a.type === "read") {
    n.read = a.value ?? true;
    return put();
  }
  if (a.type === "confirm") {
    n.confirmation = a.value === false ? null : a.action;
    return put();
  }
  if (a.type === "query") {
    if (c.unknown) n.unknown = { ...c.unknown, queries: c.unknown.queries + 1 };
    n.notice = "原key仍UNKNOWN，固定2行原输入保留，未重发。";
    return put();
  }
  if (!actions[a.type]) return s;
  const error = businessError(c, a.type);
  if (error) {
    n.error = error;
    return put();
  }
  const f = c.form, seq = c.history.length + 1;
  let result, input = {};
  if (["create", "revise"].includes(a.type)) {
    const version = a.type === "create" ? "1" : (BigInt(c.draft.version) + 1n).toString();
    n.draft = { id: c.draft?.id || "DRILL-QUOTE-DRAFT-" + c.id, version, revision: "DRILL-QUOTE-CONTENT-" + version, content: copy(f), digest: "LOCAL-DRILL-CONTENT-" + version };
    input = { actualAuthorEmployeeId: f.author, quotedAt: f.quotedAt, validFrom: f.validFrom, validUntil: f.validUntil, currencyCode: f.currency, lines: lineContent(f), ...a.type === "revise" ? { draft: { id: c.draft.id, expectedVersion: c.draft.version }, contentDigest: n.draft.digest } : {} };
    result = { draftId: n.draft.id, draftVersion: version, state: "draft", draftRevisionId: n.draft.revision, contentDigest: n.draft.digest };
  }
  if (a.type === "publish") {
    n.published = true;
    n.hasFormalQuote = true;
    n.originalUsedQuantity = "0";
    n.originalUsedAmount = "0";
    n.capacityVersion = "1";
    n.scopeVersion = "1";
    n.quoteRevision = "DRILL-QUOTE-PUBLISHED-R7";
    input = { quoteDraft: { id: c.draft.id, expectedVersion: c.draft.version }, actualAuthorEmployeeId: f.author, quotedAt: f.quotedAt, currencyCode: f.currency, validFrom: f.validFrom, validUntil: f.validUntil, lines: lineContent(f) };
    result = { quoteId: "DRILL-QUOTE-BORN-" + c.id, quoteRevisionId: "DRILL-QUOTE-PUBLISHED-R7", lineMappings: ["PROFILE-L1", "SERVICE-L2"].map((k, i) => ({ clientLineKey: k, stableLineId: "DRILL-STABLE-L" + i, quoteLineId: "DRILL-QUOTE-L" + i, capacityId: "DRILL-CAP-L" + i, capacityVersion: "1" })), scopeId: "DRILL-QUOTE-SCOPE-BORN", scopeVersion: "1", lifecycleEventId: "DRILL-QUOTE-PUBLISH-EVENT" };
  }
  if (a.type === "accept") {
    const service = c.targetKind === "service_debt", quantity = service ? null : f.acceptQuantity, amount = service ? f.acceptAmount : null, price = priceSnapshot(f, quantity, amount), id = "DRILL-ACCEPT-" + c.id + "-" + seq;
    input = { quote: "DRILL-QUOTE-MY", quoteRevisionId: c.quoteRevision, targetKind: c.targetKind, ...service ? { financialLine: { id: "DRILL-MY-SERVICE-DEBT-L1", expectedVersion: "6" }, amount } : { orderLine: { id: "DRILL-MY-SO-L1", expectedVersion: "8" }, orderTermsRevisionId: "DRILL-MY-TERMS-R4", quantity: { value: quantity, uomId: "DRILL-UOM-PIECE" } }, acceptedAt: f.acceptedAt, evidenceRevisionId: "DRILL-CUSTOMER-RESPONSE-R2" };
    n.acceptances = [...c.acceptances, { id, version: "1", quantity, amount, unitPrice: service ? null : f.unitPrice, taxBasis: f.taxBasis, taxRate: f.taxRate, ...price, snapshotId: "DRILL-PRICE-SNAPSHOT-" + seq }];
    n.capacityVersion = (BigInt(c.capacityVersion) + 1n).toString();
    result = { acceptanceId: id, priceSnapshotId: "DRILL-PRICE-SNAPSHOT-" + seq, acceptanceVersion: "1", capacityId: "DRILL-CAPACITY-" + c.targetKind, capacityVersion: n.capacityVersion, state: "active" };
  }
  if (a.type === "reverse") {
    const orig = c.acceptances[0], net = netAcceptance(c, orig), service = orig.amount !== null, value = service ? f.reverseAmount : f.reverseQuantity, fully = dec(value, service ? 4 : 6, service ? 16 : 14) === dec(service ? net.amount : net.quantity, service ? 4 : 6, service ? 16 : 14);
    const id = "DRILL-REVERSAL-" + c.id + "-" + seq;
    const oldRev = c.reversals.filter((r) => r.acceptanceId === orig.id);
    const denom = dec(service ? orig.amount : orig.quantity, service ? 4 : 6, service ? 16 : 14), portion = dec(value, service ? 4 : 6, service ? 16 : 14);
    const restored = Object.fromEntries(["net", "tax", "gross"].map((k) => {
      const original = dec(orig[k], 4, 16), prior = oldRev.reduce((n2, r) => n2 + dec(r.restored[k], 4, 16), 0n);
      return [k, fmt(fully ? original - prior : denom === 0n ? 0n : (original * portion + denom / 2n) / denom, 4)];
    }));
    input = { acceptance: { id: orig.id, expectedVersion: orig.version }, targetKind: service ? "service_debt" : "order", ...service ? { amount: value } : { quantity: { value, uomId: "DRILL-UOM-PIECE" } }, impactSnapshotId: "DRILL-IMPACT-ORIGINAL-R3", downstreamResolutionReceiptIds: ["DRILL-COMPLETED-RESOLUTION-R2"] };
    n.reversals = [...c.reversals, { id, acceptanceId: orig.id, quantity: service ? null : value, amount: service ? value : null, restored, zeroClosed: service && dec(orig.amount, 4, 16) === 0n }];
    n.acceptances = c.acceptances.map((x, i) => i === 0 ? { ...x, version: (BigInt(x.version) + 1n).toString() } : x);
    n.capacityVersion = (BigInt(c.capacityVersion) + 1n).toString();
    result = { reversalId: id, acceptanceId: orig.id, acceptanceVersion: n.acceptances[0].version, capacityVersion: n.capacityVersion, state: fully ? "fully_reversed" : "partially_reversed", restoredQuoteBasisAmount: service ? value : null };
  }
  if (["retire", "supersede"].includes(a.type)) {
    n.scopeState = a.type === "retire" ? "retired" : "superseded";
    n.scopeVersion = (BigInt(c.scopeVersion) + 1n).toString();
    input = { quote: "DRILL-QUOTE-MY", quoteRevisionId: c.quoteRevision, scopeExpectedVersion: c.scopeVersion, ...a.type === "supersede" ? { replacementQuoteRevisionId: f.replacement } : {} };
    result = { scopeId: "DRILL-SCOPE-MY", scopeVersion: n.scopeVersion, lifecycleEventId: "DRILL-LIFECYCLE-" + seq, state: n.scopeState, ...a.type === "supersede" ? { replacementQuoteRevisionId: f.replacement } : {} };
  }
  if (a.type === "reprice") {
    const failing = f.includeSecond && f.method === "unit_delta";
    const quotes = f.includeSecond ? ["MY", "HZ"] : ["MY"];
    const atomicFailure = f.atomicity === "atomic" && failing;
    const groups = quotes.map((q) => {
      const reject = atomicFailure || q === "HZ" && failing;
      return { sourceQuoteId: "DRILL-QUOTE-" + q, sourceQuoteRevisionId: "DRILL-QUOTE-" + q + "-R5", groupId: "DRILL-GROUP-" + q, status: reject ? "rejected" : "generated", ...reject ? { errorCode: q === "HZ" ? "DEMO_UOM_NOT_COMPARABLE" : "DEMO_ATOMIC_GROUP_REJECTED" } : { draftId: "DRILL-REPRICE-DRAFT-" + q + "-" + seq, draftRevisionId: "DRILL-REPRICE-CONTENT-" + q + "-" + seq, itemMappings: [{ sourceQuoteLineId: "DRILL-" + q + "-LINE", batchItemId: "DRILL-BATCH-ITEM-" + q, draftLineId: "DRILL-DRAFT-LINE-" + q }] } };
    });
    input = { atomicityMode: f.atomicity, instruction: f.method === "market_refresh" ? { method: "market_refresh" } : { method: "unit_delta", direction: "increase", unitDelta: f.delta, priceUomId: "DRILL-UOM-PIECE", currencyCode: "CNY" }, selections: quotes.map((q) => ({ quote: "DRILL-QUOTE-" + q, quoteRevisionId: "DRILL-QUOTE-" + q + "-R5", quoteLineIds: ["DRILL-" + q + "-LINE"], ...f.method === "market_refresh" ? { marketInputs: [{ quoteLineId: "DRILL-" + q + "-LINE", observation: "DRILL-MARKET-20261025-R3", selectedValueKind: "average", conversionPolicyRevisionId: "DRILL-CONVERT-R3" }] } : {} })) };
    result = { batchId: "DRILL-REPRICE-BATCH-" + seq, atomicityMode: f.atomicity, groups };
    n.batch = result;
    n.batchDrafts = groups.filter((g) => g.status === "generated").map((g) => ({ draftId: g.draftId, sourceQuoteId: g.sourceQuoteId, oldUnitPrice: g.sourceQuoteId.endsWith("MY") ? "32.12345678" : "50", newUnitPrice: f.method === "market_refresh" ? fmt(dec(g.sourceQuoteId.endsWith("MY") ? "20.99999999" : "18", 8, 12) + dec("12.12345678", 8, 12), 8) : fmt(dec("32.12345678", 8, 12) + dec(f.delta, 8, 12), 8), uom: g.sourceQuoteId.endsWith("MY") ? "支" : "kg", registeredProgram: f.method === "market_refresh" ? "DRILL-POLICY-MARKET-PLUS-PRESS-R2" : "DRILL-POLICY-UNIT-DELTA-R2" }));
  }
  if (a.type === "sync") {
    const rejected = c.id === "syncFailure";
    input = { atomicityMode: "atomic", selections: [{ quoteLineId: "DRILL-MY-LINE-1", quoteComponentId: "DRILL-PRESS-COMPONENT-R5", processPrice: "DRILL-PROCESS-SALES-1" }], effectiveFrom: f.validFrom, validUntil: f.validUntil };
    result = { syncId: "DRILL-SYNC-" + seq, state: rejected ? "rejected" : "completed", items: [{ quoteLineId: "DRILL-MY-LINE-1", quoteComponentId: "DRILL-PRESS-COMPONENT-R5", processPriceId: "DRILL-PROCESS-SALES-1", state: rejected ? "rejected" : "completed", ...rejected ? { errorCode: "DEMO_PROCESS_TARGET_VERSION_CHANGED" } : { newRevisionId: "DRILL-PROCESS-SALES-R6", pieceSurchargeId: "DRILL-PROCESS-PIECE-R6", newPriceVersion: "6" } }] };
    n.sync = result;
  }
  if (a.type === "terms") {
    input = { partnerRole: "customer", pricePurpose: "sales", sourceKind: "manual", pricingMode: "unit", unitPrice: f.termsPrice, priceUomId: "DRILL-UOM-PIECE", scopeKind: "bounded", scopeQuantity: { value: f.termsScope, uomId: "DRILL-UOM-PIECE" }, currencyCode: "CNY", taxBasis: "exclusive", taxRate: "0.13", pieceSurcharge: { state: "specified", amount: f.pieceSurcharge, uomId: "DRILL-UOM-PIECE", effect: "add" }, target: { id: "DRILL-PROCESS-SALES-1", expectedVersion: "5" }, previousTermsId: "DRILL-PROCESS-SALES-R5" };
    result = { priceId: "DRILL-PROCESS-SALES-1", revisionId: "DRILL-PROCESS-TERMS-" + seq, priceVersion: String(5 + seq), pieceSurchargeId: "DRILL-PIECE-SURCHARGE-" + seq };
    n.terms = result;
  }
  n.history = [...c.history, { command: actions[a.type][1], key: "DRILL-" + c.id + "-" + a.type + "-" + seq, input, result }];
  n.read = false;
  n.confirmation = null;
  n.notice = "本步" + actions[a.type][0] + "的合成结果已保存；原价/订单条款和后继职责分别保留。";
  return put();
}
