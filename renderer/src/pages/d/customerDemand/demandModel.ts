// @ts-nocheck — 视觉稿原样移植
import { isCalendarDate, isOffsetDateTime } from '../../../components/visualShared/calendarTime.js';
export const kinds = { forecast: "预测需求", firm: "正式客户申请", stock_authorized: "授权备货申请", sample: "样品需求", customer_material: "客户来料", internal_replenishment: "内部补库" };
export const actions = { create: { label: "保存需求草稿", command: "demand.createDraft", role: "sales", note: "只产生草稿及内容修订，来源原件与未知项保真；不建立订单或批准。" }, revise: { label: "保存完整需求修订", command: "demand.reviseDraft", role: "sales", note: "核原草稿版本，完整替换内容；旧报告/批准不适用新修订，正式量不被修改。" }, preview: { label: "生成导入预览", command: "demand.importPreview", role: "sales", note: "固定文件/摘要、模板、源系统和重复策略；保逐行状态及游标，不出生正式需求。" }, authorize: { label: "按原批准授权需求", command: "demand.authorizeDraft", role: "supervisor", note: "采用真实草稿R7、原报告/依赖/独立批准，返回正式需求及完整映射，不等订单承诺。" }, convert: { label: "按剩余数量转入订单", command: "demand.convertToOrder", role: "sales", note: "原需求净剩余、当前授权及同客户/规格/单位既有订单逐项核；返回本次转换及真实订单行，不自动确认。" }, partnerCreate: { label: "保存伙伴变更草稿", command: "master.partner.createDraft", role: "master", note: "无target建立新身份草稿，有真实target仅申请修改；不立即改变正式伙伴。" }, partnerRevise: { label: "保存完整伙伴修订", command: "master.partner.reviseDraft", role: "master", note: "保target与create/amend意图，完整替换八类业务字段及证据；当前正式身份不变。" }, partnerPublish: { label: "发布获准伙伴主档", command: "master.partner.publishDraft", role: "publisher", note: "固定草稿/报告/独立批准/生效时点和唯一编码，产生实际主档与发布版；角色标记不授信用或客户授权。" } };
export const roles = [{ id: "sales", label: "销售内勤 · 需求编制/转单" }, { id: "supervisor", label: "销售主管 · 需求授权办理" }, { id: "master", label: "主数据专员 · 商业主数据编制" }, { id: "publisher", label: "主数据主管 · 主数据发布办理" }, { id: "reader", label: "跟单员 · 只读" }];
export const tasks = [{ id: "draft", title: "整理客户预测需求草稿", note: "客户与规格可暂未定；只办需求草稿和完整修订。", group: "demand" }, { id: "authorize", title: "授权已核齐的需求", note: "须有原草稿版本、完整报告与编制人以外的独立批准，不临时编造批准。", group: "demand" }, { id: "convert", title: "分批转入正式订单", note: "原需求、已转、冲销与关闭量都以原单为准；净可转由系统算，不手填。", group: "demand" }, { id: "import", title: "核对客户四行导入文件", note: "valid/invalid/相同重复/冲突重复分开，预览不生正式单。", group: "import" }, { id: "partner", title: "新增合作伙伴主档", note: "新伙伴草稿尚无正式ID；至少一种角色，保存不授信用。", group: "partner" }, { id: "partnerPublish", title: "发布已批准伙伴变更", note: "账期变更须有独立已批记录，不改变旧条款和授权。", group: "partner" }, { id: "stale", title: "草稿变更后的旧批准", note: "真实草稿R8与旧报告/批准R7不相容，不能换标签发布。", group: "demand" }, { id: "expired", title: "备货转为正式授权已到期", note: "已有正式需求和净剩余，但当前转为正式授权到期。", group: "demand" }, { id: "missing", title: "完整转换来源缺页", note: "未取得全部正反行和关闭事实，未知不作0。", group: "demand" }, { id: "unknown", title: "查询原转单未知回执", note: "保留原请求号与原始输入，只按原 key 查询，不重发。", group: "demand" }, { id: "conflict", title: "伙伴编码已被占用", note: "独立已批主档草稿，但当前唯一性变化；不合并既有身份。", group: "partner" }];
export const route = [
  // 标题一律「动作 + 对象」：让人不点进去也知道这一步要做什么；细节放在展开后的两句里。
  { title: "确认客户和需求", before: "先问清是哪个客户、哪个厂区，要买什么、要多少、什么时候要；问不到的先空着，别替客户编。", after: "客户身份不等于签约授权；客户口头说的数量只是意向，不能当成正式订单。" },
  { title: "整理资料存草稿", before: "把这单需求写完整，客户给的原始资料（邮件、表格、图纸）都留好；如果是导入的，先核对模板对不对、文件读全了没有。", after: "存成草稿、或者只看导入预览，都只算走到这一步，还没有正式生效。" },
  { title: "找人批准", before: "把最终版内容和完整报告交给别人独立签批；编制人和批准人不能是同一个人。", after: "批准完成，需求才算正式成立，草稿和正式需求也能对上号。" },
  { title: "分批转成订单", before: "先算清这张需求已经转了多少、关掉多少、还剩多少能转；再核对客户的信用额度和已有订单用过的规格、单位。", after: "这一步只生成订单和订单行，并记下剩余数量；不会替客户确认订单。" },
  { title: "交给订单岗", before: "把这次填的内容、实际办出的结果和剩余数量交给订单岗，并说明是哪张单、哪一版。", after: "工程、信用、客户确认和批次承诺各有负责人，不会因为转了单就一起办完。" }
];
export function decimal(s) {
  if (!/^(?:0|[1-9]\d{0,13})(?:\.\d{1,6})?$/.test(s || "")) return null;
  const [a, b = ""] = s.split(".");
  return BigInt(a) * 1000000n + BigInt(b.padEnd(6, "0"));
}
export function text(n) {
  const sign = n < 0n ? "-" : "";
  const p = (n < 0n ? -n : n).toString().padStart(7, "0");
  return sign + p.slice(0, -6) + (p.slice(-6).replace(/0+$/, "") ? "." + p.slice(-6).replace(/0+$/, "") : "");
}
const clone = (x) => JSON.parse(JSON.stringify(x));
// 2026-12-10 Q16：原来的 MY-001 / SPEC-MY-6063-R6 / 300 是视觉稿样例，看着像真实主数据。
// 全部清空，真实值由 withRealCase 从选中行覆盖；未选就留空由页面显示「尚未确定」。
const fixedDemand = { kind: "forecast", customer: "", spec: "", quantity: "", uom: "piece", sourceKey: "MY-PO-202610-018", sourceSystem: "customer_portal", businessDate: "2026-10-26", authorizedUntil: "2026-11-30T18:00:00+08:00", reason: "承接本月客户预测，按批准分批转为正式" };
// 2026-12-10 Q17：伙伴表单原来预填「MY-001 客户（未接入主数据） / DEMO-TAX-MY-001」，看着像真实主档。
// 清空，改为从 business_partner 真数据里选或手填；预填假值比留空更容易被当真。
const partnerFields = { code: "", name: "", taxNo: "", customerEnabled: true, supplierEnabled: false, subcontractorEnabled: false, currencyCode: "CNY", paymentTermsDays: "", effectiveAt: "", businessDate: "2026-10-26", reason: "按原协议将未来主档账期调为45天" };
const initialDemandForm = () => ({ ...fixedDemand, quantity: "", convertQuantity: "", dueOn: "2026-11-15", order: "same", lineMode: "existing", price: "PRICE-MY-R4", duplicatePolicy: "reject", file: "MY-4ROWS-R2" });
function fixture(t) {
  const f = initialDemandForm(), pf = { ...partnerFields };
  let draft = null, demand = null, partnerDraft = null, partner = null, approval = null;
  const isFormal = ["convert", "expired", "missing", "unknown"].includes(t.id);
  if (t.id === "draft") {
    f.customer = "";
    f.spec = "";
  }
  if (["authorize", "stale"].includes(t.id)) {
    draft = { id: "DEMO-DEMAND-DRAFT-" + t.id, version: t.id === "stale" ? "8" : "7", content: { ...fixedDemand }, digest: "DEMO-DEMAND-CONTENT-R" + (t.id === "stale" ? "8" : "7") };
    approval = { draftVersion: "7", content: { ...fixedDemand }, reportId: "DEMO-DEMAND-VALIDATION-R7", dependency: "DEMO-DEMAND-DEPS-R7", approvalId: "DEMO-DEMAND-APPROVAL-R7", independentActor: "孟远 · 独立授权审核" };
  }
  if (isFormal) demand = { id: "XQ-2026-" + t.id, version: "9", quantity: "", customer: "", spec: "", uom: "piece", kind: t.id === "expired" ? "stock_authorized" : "forecast", revision: "XQ-2026-SOURCE-R7" };
  if (t.id === "partner") {
    // 不再注入「HZ-009 海泽精工」这类样例伙伴：编码/名称由办理人填或从主档搜索选。
    pf.reason = "登记新的商业伙伴";
  }
  if (["partnerPublish", "conflict"].includes(t.id)) {
    partner = { id: "", version: "", name: "", paymentTermsDays: "", customerEnabled: true, customerAuthority: "未由本工作区授予", credit: "原信用政策独立核" };
    partnerDraft = { id: "DEMO-PARTNER-DRAFT-" + t.id, version: "3", target: { id: partner.id, expectedVersion: "5" }, fields: { ...pf }, digest: "DEMO-PARTNER-CONTENT-R3" };
    approval = { draftVersion: "3", content: { ...pf }, reportId: "DEMO-PARTNER-REPORT-R3", dependency: "DEMO-PARTNER-DEPS-R3", approvalId: "DEMO-PARTNER-APPROVAL-R3", independentActor: "董清 · 独立主档批准" };
  }
  const conversions = isFormal ? [{ id: "DEMO-CONVERT-OLD80", quantity: "80", reversesId: null }, { id: "DEMO-CONVERT-REVERSE20", quantity: "20", reversesId: "DEMO-CONVERT-OLD80" }] : [];
  return { id: t.id, form: f, partnerForm: pf, draft, demand, partnerDraft, partner, approval, conversions, closedQuantity: isFormal ? "40" : "0", sourceComplete: t.id !== "missing", sourceAuthorization: { id: "SQ-2026-200", remaining: "200", until: t.id === "expired" ? "2026-10-25T18:00:00+08:00" : "2026-11-30T18:00:00+08:00", customer: "MY-001", spec: "SPEC-MY-6063-R6", uom: "piece" }, orderVersion: "12", lineVersion: "5", role: t.group === "partner" ? "master" : "sales", read: false, confirmation: null, preview: null, previewPage: 0, history: [], error: "", notice: "", published: false, unknown: t.id === "unknown" ? { key: "", command: "demand.convertToOrder", input: "", queryCount: 0 } : null };
}
export function initialDemandState() {
  return { selected: "convert", cases: Object.fromEntries(tasks.map((t) => [t.id, fixture(t)])) };
}
export const current = (s) => s.cases[s.selected];
export function totals(c) {
  if (!c.sourceComplete || c.unknown) return { converted: null, closed: null, remaining: null, sourceRemaining: null };
  // 2026-12-10：demand / closedQuantity / sourceAuthorization.remaining 在没有选中真实单据时是空串，
  // decimal('') 会返回 null，再 text(null) 就抛 "Cannot read properties of null (reading 'toString')"。
  // 这里逐个判空——没有数就返回 null，由页面显示「—」，绝不用 0 冒充。
  const converted = c.conversions.reduce((n, l) => n + (l.reversesId ? -1n : 1n) * decimal(l.quantity), 0n);
  const closed = decimal(c.closedQuantity);
  const demandQty = c.demand ? decimal(c.demand.quantity) : null;
  const remaining = demandQty === null ? null : demandQty - converted - (closed ?? 0n);
  const newConverted = c.conversions.filter((l) => l.current).reduce((n, l) => n + decimal(l.quantity), 0n);
  const srcRemain = decimal(c.sourceAuthorization?.remaining);
  return {
    converted: text(converted),
    closed: closed === null ? null : text(closed),
    remaining: remaining === null ? null : text(remaining),
    sourceRemaining: srcRemain === null ? null : text(srcRemain - newConverted),
  };
}
export function payload(c) {
  const f = c.form;
  return { kind: f.kind, item: { id: "DEMO-ITEM-6063", expectedVersion: "4" }, ...f.customer ? { partner: { id: f.customer, expectedVersion: "5" } } : {}, ...f.spec ? { specRevision: { id: f.spec, expectedVersion: "6" } } : {}, quantity: { value: f.quantity, uomId: f.uom }, ...f.authorizedUntil ? { authorizedUntil: f.authorizedUntil } : {}, source: { sourceSystem: f.sourceSystem, sourceKey: f.sourceKey, sourceEvidenceRevisionIds: ["DEMO-MY-PO-R2"] }, draftPolicyRevisionId: "DEMO-DEMAND-POLICY-R3" };
}
export const partnerPayload = (f) => ({ code: f.code, name: f.name, ...f.taxNo ? { taxNo: f.taxNo } : {}, customerEnabled: f.customerEnabled, supplierEnabled: f.supplierEnabled, subcontractorEnabled: f.subcontractorEnabled, currencyCode: f.currencyCode, paymentTermsDays: Number(f.paymentTermsDays) });
const demandContent = (f) => Object.fromEntries(Object.keys(fixedDemand).map((k) => [k, f[k]]));
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function demandErrors(f) {
  if (!kinds[f.kind]) return "请选择实际需求用途。";
  if (!(decimal(f.quantity) > 0n)) return "需求量须为正数，最多14位整数及6位小数；未知不填0。";
  if (!["piece"].includes(f.uom)) return "当前物料和来源单位是支，本代表未实现单位换算，不能直接换kg。";
  if (!isCalendarDate(f.businessDate)) return "业务日不合法。";
  if (f.authorizedUntil && !isOffsetDateTime(f.authorizedUntil)) return "授权申请截止须为合法含时区时刻；它不等已获批准。";
  if (!f.sourceKey.trim() || !f.sourceSystem.trim() || !f.reason.trim()) return "来源稳定键、系统与办理原因须完整。";
  return "";
}
function partnerErrors(f) {
  if (!f.code.trim() || f.code.length > 64 || !f.name.trim() || f.name.length > 200) return "伙伴代码1—64字、名称1—200字，不能空。";
  if (f.taxNo && f.taxNo.length > 64) return "税务标识最长64字，未知可不提供，不伪造。";
  if (!f.customerEnabled && !f.supplierEnabled && !f.subcontractorEnabled) return "至少一个伙伴用途角色；启用不代表专项资格。";
  if (!["CNY"].includes(f.currencyCode)) return "本案例仅有已启用CNY原币；其他币须实际已启用来源。";
  if (!/^(?:0|[1-9]\d{0,9})$/.test(f.paymentTermsDays) || BigInt(f.paymentTermsDays) > 2147483647n) return "账期须0至2147483647整数天，0是实际即期而非未知。";
  if (!isCalendarDate(f.businessDate) || !isOffsetDateTime(f.effectiveAt) || !f.reason.trim()) return "业务日、生效时刻及原因须完整且日历合法。";
  return "";
}
export function issue(c, key) {
  const a = actions[key];
  if (!a) return "未知动作。";
  if (c.unknown) return "原回执未知；只按原key查询，不换key或改输入重发。";
  if (c.role !== a.role) return "当前责任无此动作；实际仍须服务端岗位/对象/字段目的准入。";
  if (!c.sourceComplete) return "来源缺页或无权；完整正反行/关闭事实未证实，不能假0。";
  if (!c.read) return "请先核本轮完整原源、版本和授权。";
  if (!c.confirmation || c.confirmation.action !== key) return "本轮实际效力确认尚未完成。";
  if (["create", "revise"].includes(key)) {
    const err = demandErrors(c.form);
    if (err) return err;
    if (c.demand) return "正式需求不由草稿编辑覆写。";
    if (key === "create" && c.draft) return "已有草稿应完整修订，不重复建立。";
    if (key === "revise" && !c.draft) return "尚无真实草稿版本。";
  }
  if (key === "authorize") {
    if (!c.draft) return "缺真实原草稿。";
    if (c.demand) return "已转成正式需求，请读原结果，不重复出生。";
    if (!c.approval || c.approval.draftVersion !== c.draft.version || !equal(c.approval.content, c.draft.content) || !equal(demandContent(c.form), c.draft.content)) return "当前内容/修订不匹配真实原报告与批准；须另行验证和独立批准，不能本地勾出passed。";
  }
  if (key === "convert") {
    if (!c.demand) return "须先有真实正式需求，不把草稿当需求。";
    const f = c.form, q = decimal(f.convertQuantity), t = totals(c);
    if (!(q > 0n)) return "本次转单量须真实正数，最多6位小数。";
    if (q > decimal(t.remaining) || q > decimal(t.sourceRemaining)) return "本次量超过原需求净剩余或当前转为正式授权剩余。";
    if (!isCalendarDate(f.dueOn)) return "交期日历不合法。";
    if (f.order !== "same") return f.order === "other" ? "该既有订单客户不同，不得把额度转给另一客户。" : "该订单单位kg，与本需求支不相容，须准确换算及来源。";
    if (f.price !== "PRICE-MY-R4" || f.customer !== "MY-001" || f.spec !== "SPEC-MY-6063-R6" || f.uom !== "piece") return "当前正式客户/固定规格/单位或价政策与订单不匹配。";
    if (Date.parse(c.sourceAuthorization.until) < Date.parse("2026-10-26T09:00:00+08:00")) return "当前备货/预测转为正式授权已到期，不新增转为正式。";
  }
  if (key === "preview") {
    if (c.form.file !== "MY-4ROWS-R2") return "该文件版/摘要不匹配当前模板与来源，不能只改文件标签沿旧映射。";
    if (!["reject", "reuse_identical"].includes(c.form.duplicatePolicy)) return "重复策略不在原枚举内。";
  }
  if (["partnerCreate", "partnerRevise"].includes(key)) {
    const err = partnerErrors(c.partnerForm);
    if (err) return err;
    if (c.published) return "原草稿已发布，不直接编辑已发生主档；须另建受控amend任务。";
    if (key === "partnerCreate" && c.partnerDraft) return "已有伙伴草稿，请完整修订。";
    if (key === "partnerRevise" && !c.partnerDraft) return "缺真实伙伴草稿。";
  }
  if (key === "partnerPublish") {
    if (!c.partnerDraft) return "缺真实主档草稿。";
    if (c.published) return "已发布，读取原回执，不再次发布。";
    if (!c.approval || c.partnerDraft.version !== c.approval.draftVersion || !equal(c.partnerDraft.fields, c.approval.content) || !equal(c.partnerForm, c.partnerDraft.fields)) return "草稿内容/生效时点变化，原报告/批准失效，不可改版号恢复。";
    if (c.id === "conflict") return "当前编码已被另一伙伴占用；不合并身份，不消费旧批准。";
  }
  return "";
}
export function queueStatus(c) {
  if (c.unknown) return "原请求号待对账";
  if (!c.sourceComplete) return "完整来源未齐";
  if (c.published) return "主档已发布";
  if (c.conversions.some((x) => x.current)) return "已分批转单 · 剩" + totals(c).remaining + "支";
  if (c.demand) return "需求已成立 · 转单另办";
  if (c.preview) return "预览已生成 · 非正式单";
  if (c.partnerDraft || c.draft) return "已有草稿 · 未正式生效";
  return "待整理";
}
export function demandReducer(s, a) {
  if (a.type === "mount") return { ...s, cases: Object.fromEntries(Object.entries(s.cases).map(([k, v]) => [k, { ...v, read: false, confirmation: null }])) };
  if (a.type === "select") return { ...s, selected: a.id };
  let c = current(s), n = { ...c, error: "", notice: "" };
  const put = () => ({ ...s, cases: { ...s.cases, [s.selected]: n } });
  if (a.type === "role") {
    n.role = a.id;
    n.read = false;
    n.confirmation = null;
    return put();
  }
  if (a.type === "read") {
    n.read = a.value ?? true;
    return put();
  }
  if (a.type === "confirm") {
    n.confirmation = a.value === false ? null : { action: a.action };
    return put();
  }
  if (a.type === "edit" || a.type === "partnerEdit") {
    if (c.unknown) return s;
    n[a.type === "edit" ? "form" : "partnerForm"] = { ...a.type === "edit" ? c.form : c.partnerForm, ...a.patch };
    n.read = false;
    n.confirmation = null;
    return put();
  }
  if (a.type === "previewFirst") {
    n.previewPage = 0;
    return put();
  }
  if (a.type === "nextPreview") {
    if (c.preview && c.previewPage === 0) {
      n.previewPage = 1;
      n.preview = { ...c.preview, hasMore: false, nextCursor: void 0 };
    }
    return put();
  }
  if (a.type === "query") {
    if (c.unknown) {
      n.unknown = { ...c.unknown, queryCount: c.unknown.queryCount + 1 };
      n.notice = "原key查询仍UNKNOWN；原120支输入保留，不形成第二次转换。";
    }
    return put();
  }
  if (!actions[a.type]) return s;
  const error = issue(c, a.type);
  if (error) {
    n.error = error;
    return put();
  }
  let result, input = {};
  if (a.type === "create" || a.type === "revise") {
    const version = a.type === "create" ? "1" : (BigInt(c.draft.version) + 1n).toString();
    n.draft = { id: c.draft?.id || "DEMO-DEMAND-DRAFT-" + c.id, version, content: demandContent(c.form), digest: "LOCAL-DEMO-CONTENT-" + version };
    input = { ...payload(c), ...a.type === "revise" ? { draft: { id: c.draft.id, expectedVersion: c.draft.version }, contentDigest: "LOCAL-DEMO-REPLACEMENT-" + version } : {} };
    result = { draftId: n.draft.id, draftVersion: version, state: "draft" };
  }
  if (a.type === "authorize") {
    n.demand = { id: "DEMO-DEMAND-BORN-" + c.id, version: "1", quantity: c.draft.content.quantity, customer: c.draft.content.customer, spec: c.draft.content.spec, uom: c.draft.content.uom, kind: c.draft.content.kind, revision: "DEMO-DEMAND-FROZEN-R7" };
    input = { draft: c.draft.id, draftVersion: c.draft.version, report: c.approval.reportId, dependency: c.approval.dependency, approval: c.approval.approvalId };
    result = { demandId: n.demand.id, state: "authorized", sourceDraftId: c.draft.id, lineMappings: [{ clientLineKey: "DEMO-CLIENT-LINE-01", formalLineId: "DEMO-DEMAND-LINE-" + c.id, version: "1" }], hasMore: false };
  }
  if (a.type === "convert") {
    const seq = c.conversions.filter((x) => x.current).length + 1, id = "DEMO-CONVERSION-" + c.id + "-" + seq;
    n.conversions = [...c.conversions, { id, quantity: c.form.convertQuantity, reversesId: null, current: true }];
    n.demand = { ...c.demand, version: (BigInt(c.demand.version) + 1n).toString() };
    input = { demand: c.demand.id, expectedVersion: c.demand.version, conversionQuantity: { value: c.form.convertQuantity, uomId: "DEMO-UOM-PIECE" }, existingOrder: { id: "MY-SO-026", expectedVersion: c.orderVersion }, ...c.form.lineMode === "existing" ? { existingOrderLine: { id: "MY-SO-026-L1", expectedVersion: c.lineVersion } } : {}, customerId: "MY-001", specRevisionId: "SPEC-MY-6063-R6", dueOn: c.form.dueOn, pricePolicyRevisionId: c.form.price };
    n.orderVersion = (BigInt(c.orderVersion) + 1n).toString();
    if (c.form.lineMode === "existing") n.lineVersion = (BigInt(c.lineVersion) + 1n).toString();
    result = { conversionId: id, orderId: "MY-SO-026", orderLineId: c.form.lineMode === "existing" ? "MY-SO-026-L1" : "DEMO-ORDER-LINE-BORN-" + seq, remainingDemandQuantity: { value: totals(n).remaining, uomId: "DEMO-UOM-PIECE" } };
  }
  if (a.type === "preview") {
    input = { fileRevisionId: "DEMO-MY-FILE-R2", fileDigest: "DEMO-FIXED-FILE-DIGEST", templateRevisionId: "DEMO-TEMPLATE-R3", datasetSchemaVersion: "DEMO-DEMAND-DATASET-V2", sourceSystem: "customer_portal", duplicatePolicy: c.form.duplicatePolicy, legalEntityId: "DEMO-LE-A", siteId: "DEMO-SITE-1" };
    result = { previewBatchId: "DEMO-PREVIEW-" + c.id + "-" + (c.history.length + 1), validationRows: [{ sourceRowKey: "MY-ROW-01", status: "valid", errorCodes: [] }, { sourceRowKey: "MY-ROW-02", status: "invalid", errorCodes: ["DEMO_UOM_MISSING"] }, { sourceRowKey: "MY-ROW-03", status: "duplicate_identical", errorCodes: c.form.duplicatePolicy === "reject" ? ["DEMO_DUPLICATE_REJECTED"] : [] }, { sourceRowKey: "MY-ROW-04", status: "duplicate_conflict", errorCodes: ["DEMO_SOURCE_CONTENT_CONFLICT"] }], hasMore: true, nextCursor: "DEMO-SAME-FROZEN-PREVIEW-P2" };
    n.preview = result;
    n.previewPage = 0;
  }
  if (a.type === "partnerCreate" || a.type === "partnerRevise") {
    const version = a.type === "partnerCreate" ? "1" : (BigInt(c.partnerDraft.version) + 1n).toString();
    n.partnerDraft = { id: c.partnerDraft?.id || "DEMO-PARTNER-DRAFT-" + c.id, version, target: c.partnerDraft?.target || null, fields: clone(c.partnerForm), digest: "LOCAL-DEMO-PARTNER-" + version };
    input = { fields: partnerPayload(c.partnerForm), ...a.type === "partnerRevise" ? { draft: { id: c.partnerDraft.id, expectedVersion: c.partnerDraft.version }, contentDigest: "LOCAL-DEMO-PARTNER-REPLACEMENT-" + version } : {}, sourceEvidenceRevisionIds: ["DEMO-LICENCE-FILE-R2"], policyRevisionId: "DEMO-PARTNER-POLICY-R2" };
    result = { draftId: n.partnerDraft.id, draftVersion: version, ...a.type === "partnerCreate" ? { changeKind: "create" } : {} };
  }
  if (a.type === "partnerPublish") {
    n.partner = { ...c.partner, id: c.partnerDraft.target?.id || "DEMO-PARTNER-BORN", version: (BigInt(c.partner?.version || "0") + 1n).toString(), name: c.partnerDraft.fields.name, paymentTermsDays: c.partnerDraft.fields.paymentTermsDays, customerEnabled: c.partnerDraft.fields.customerEnabled };
    n.published = true;
    input = { draft: c.partnerDraft.id, version: c.partnerDraft.version, report: c.approval.reportId, dependency: c.approval.dependency, approval: c.approval.approvalId, effectiveAt: c.partnerForm.effectiveAt };
    result = { objectId: n.partner.id, publishedRevisionId: "DEMO-PARTNER-PUBLISHED-R3", objectVersion: n.partner.version, state: "published" };
  }
  n.history = [...c.history, { command: actions[a.type].command, key: "DEMO-" + c.id + "-" + a.type + "-" + (c.history.length + 1), input, result }];
  n.confirmation = null;
  n.read = false;
  n.notice = actions[a.type].label + "的业务资料结果已保留；后继职责另行办理。";
  return put();
}

// ── 真实数据覆盖（2026-12-10 Q16）──────────────────────────────────────────────
// 办理区的「原需求量 / 净已转 / 已关闭 / 净可转」原来取自视觉稿 fixture（300 / 60 / 40 / 200）。
// 现在用列表选中的真实一组（production/demands 的 id=`pmno|cpdm`）覆盖：
//   需求量 = 该组订单行订货量之和；已派工 = productionAllocation 求和；可转 = 需求量 − 已派工。
// 没有选中真实行时，把业务量清空并标记 real=null，页面显示「未选择」，不再拿样例数字冒充。
export function withRealCase(c, real) {
  if (!c) return c;
  if (!real) {
    return {
      ...c,
      real: null,
      demand: null,
      conversions: [],
      closedQuantity: "",
      sourceAuthorization: { ...(c.sourceAuthorization || {}), remaining: "" },
    };
  }
  const qty = Number(real.quantity || 0);
  const allocated = Number(real.allocatedQty || 0);
  const remain = Number(real.allocatedRemain ?? Math.max(0, qty - allocated));
  return {
    ...c,
    real,
    // 表单默认值同样取真实量：转单量默认 = 净可转（不写死 120）
    form: { ...c.form, quantity: String(qty), convertQuantity: String(remain), customer: real.orderNo || "", spec: real.productCode || "" },
    demand: {
      id: real.id,
      version: "",
      quantity: String(qty),
      customer: real.orderNo || "",
      spec: real.productCode || "",
      uom: real.unit || "kg",
      kind: "order_undispatched",
      revision: "",
    },
    partner: null,            // 现有订单行快照没有客户主档，不显示伙伴身份块
    partnerDraft: null,
    conversions: allocated > 0 ? [{ id: "（已派工记录 " + (real.allocationCount || 0) + " 条）", quantity: String(allocated), reversesId: null }] : [],
    closedQuantity: String(allocated),
    sourceAuthorization: { ...(c.sourceAuthorization || {}), remaining: String(remain) },
    // 「查询原转单回执」用真实幂等键与原输入（同键同载荷才能查到原结果）
    unknown: c.unknown
      ? {
          ...c.unknown,
          key: `${c.unknown.command}:${real.id}`,
          input: `客户订单号 ${real.orderNo || "—"} / 产品 ${real.productCode || "—"} / ${real.quantity}${real.unit || "kg"} / 交期 ${real.dueDate || "—"}`,
        }
      : c.unknown,
  };
}
