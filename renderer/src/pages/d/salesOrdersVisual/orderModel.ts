// @ts-nocheck — 视觉稿移植（九十三节）
import { isCalendarDate, isOffsetDateTime } from '../../../components/visualShared/calendarTime';
import { approvalDocuments } from './orderApprovals';
export const actions = { create: ["保存完整订单草稿", "order.createDraft", "sales", "只保存客户/法人/厂区/行与原件，不出生正式订单或承诺。"], revise: ["保存订单草稿修订", "order.reviseDraft", "sales", "完整替代未物化草稿，原draft/CAS及摘要保留，旧批准不适用新T。"], materialize: ["按原批准形成正式订单", "order.materializeDraft", "materializer", "固定原R7/摘要/报告/依赖/独立批准，一次返回真实订单/全部行和条款映射；state=draft，不确认承诺。"], confirm: ["确认原获准批次承诺", "order.confirm", "confirmer", "核原实际订单/行/固定条款、客户/工程/信用/能力及独立准确批准；各原clientBatchKey分别形成series，不产生实物履约。"], terms: ["发布原获准商业条款", "order.publishCommercialTerms", "commercial", "只发布准确原行/previousTerms与范围、价币税政策的已批条款；原接受/已发生事实不回改。"] };
export const roles = [["sales", "陈宁 · 订单编制"], ["materializer", "林岚 · 订单形成办理"], ["confirmer", "周涵 · 商业承诺办理"], ["commercial", "赵程 · 商业条款发布"], ["reader", "获权跟单 · 只读"]];
export const tasks = [["draft", "编制明远两行订单", "draft"], ["materialize", "形成已核齐R7订单", "materialize"], ["confirm", "按40＋60支确认两批", "confirm"], ["sameDay", "同交期仍保两批身份", "confirm"], ["terms", "发布已批准八位单位价", "terms"], ["fixedTerms", "发布固定总额条款", "terms"], ["history", "已履约批次原事实", "history"], ["staleDraft", "新R8不能沿旧R7批准", "materialize"], ["changedHead", "当前订单头已变化", "confirm"], ["revoked", "原承诺批准已撤销", "confirm"], ["customerHold", "客户用途资格当前受限", "confirm"], ["missing", "批次完整履约来源缺页", "confirm"], ["unknown", "原确认回执UNKNOWN", "confirm"]].map(([id, title, kind]) => ({ id, title, kind }));
export const route = [["完整订单内容", "销售核真实客户/法人/厂区、原币和逐行物料/固定规格、约定量与单位/交期/价税。", "客户量、支数、重量、计价量分别读，不拿报工量算未发。"], ["保存与独立物化批准", "草稿→完整修订→准确T/摘要/报告/依赖与独立批准。", "任意新稿无批只能保存，读原件或勾选不生成批准。"], ["形成订单与条款映射", "按已批原稿一次形成真实order/line与初始commercialTerms映射，读完全部映射。", "正式订单state=draft，尚未确认批次交付。"], ["逐批确认商业承诺", "核真实订单/行/固定terms、原获准批次与当前客户/工程/信用/能力；逐line同UOM合计等批准量。", "同日两clientBatchKey仍是两series；确认不等排产/发货/结算。"], ["跟踪履约与后继变化", "逐series读Q/F/C/R及原发货/错误反向/获准退回重开、关闭/恢复。", "暂停/关闭/重开或变更沿SAL04专门责任，不因普通退回恢复承诺。"]];
export const canonical = (v) => v === null || typeof v !== "object" ? JSON.stringify(v) : Array.isArray(v) ? "[" + v.map(canonical).join(",") + "]" : "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonical(v[k])).join(",") + "}";
export function dec(v, s = 6, whole = 14) {
  if (!new RegExp("^(?:0|[1-9]\\d{0," + (whole - 1) + "})(?:\\.\\d{1," + s + "})?$").test(v || "")) return null;
  const [a, b = ""] = v.split(".");
  return BigInt(a) * 10n ** BigInt(s) + BigInt(b.padEnd(s, "0"));
}
export function fmt(n, s = 6) {
  const sign = n < 0n ? "-" : "";
  const p = (n < 0n ? -n : n).toString().padStart(s + 1, "0");
  return sign + p.slice(0, -s) + (p.slice(-s).replace(/0+$/, "") ? "." + p.slice(-s).replace(/0+$/, "") : "");
}
export const draftForm = () => ({ customerOrderNo: "MY-PO-202610-027", orderedOn: "2026-10-25", businessDate: "2026-10-26", currency: "CNY", quantityA: "100", quantityB: "50", unitPriceA: "32.12345678", fixedAmountB: "1500", dueA: "2026-11-15", dueB: "2026-11-20", specB: "", reason: "承接明远正式采购原件，两行按真实单位及条款办理" });
export const confirmForm = (same) => ({ batchA: "40", batchB: "60", dueA: "2026-11-15", dueB: same ? "2026-11-15" : "2026-11-20", effectiveAt: "2026-10-26T10:00:00+08:00", businessDate: "2026-10-26", reason: "按独立获准40＋60支批次确认交付承诺" });
export const termsForm = (fixed) => ({ pricingMode: fixed ? "fixed_total" : "unit", priceBasis: fixed ? "fixed_total" : "piece", unitPrice: "33.12345678", fixedTotalAmount: "3000", scopeQuantity: "100", currency: "CNY", taxBasis: "exclusive", taxRate: "0.13", businessDate: "2026-10-26", reason: fixed ? "按原获准实际100支范围发布固定总额" : "按原获准实际100支范围发布新单位价" });
const obs = (id, version) => ({ id, expectedVersion: version });
export function draftPayload(f) {
  return { legalEntity: obs("DEMO-LEGAL-A", "4"), site: obs("DEMO-SITE-1", "3"), customer: obs("DEMO-CUSTOMER-MY", "5"), customerOrderNo: f.customerOrderNo, orderedOn: f.orderedOn, currencyCode: f.currency, lines: [{ clientLineKey: "PROFILE-L1", item: obs("DEMO-ITEM-6063", "4"), specRevision: obs("DEMO-SPEC-MY-R6", "6"), quantity: { value: f.quantityA, uomId: "DEMO-UOM-PIECE" }, dueOn: f.dueA, pricingMode: "unit", priceBasis: "piece", priceUomId: "DEMO-UOM-PIECE", expectedUnitPrice: f.unitPriceA, pricePolicyRevision: obs("DEMO-PRICE-R4", "4"), taxBasis: "exclusive", taxRate: "0.13" }, { clientLineKey: "BRACKET-L2", item: obs("DEMO-ITEM-BRACKET", "3"), ...f.specB ? { specRevision: obs(f.specB, "2") } : {}, quantity: { value: f.quantityB, uomId: "DEMO-UOM-PIECE" }, dueOn: f.dueB, pricingMode: "fixed_total", priceBasis: "fixed_total", expectedTotalAmount: f.fixedAmountB, amountPolicyRevisionId: "DEMO-AMOUNT-POLICY-R2", taxBasis: "exclusive", taxRate: "0.13" }], customerEvidenceRevisionIds: ["DEMO-CUSTOMER-PO-R3"], draftPolicyRevisionId: "DEMO-ORDER-DRAFT-POLICY-R3" };
}
export function draftBusiness(f) {
  return { businessDate: f.businessDate, reason: f.reason, payload: draftPayload(f) };
}
export function confirmBusiness(c) {
  const f = c.form;
  return { businessDate: f.businessDate, reason: f.reason, payload: { order: obs(c.order.id, c.order.version), lines: [{ id: c.order.lines[0].id, expectedVersion: c.order.lines[0].version, commercialTermsRevisionId: c.order.lines[0].termsId }], commitmentPolicyRevisionId: "DEMO-COMMITMENT-POLICY-R4", commitmentBatches: [{ kind: "new", clientBatchKey: "MY-BATCH-A", orderLineId: c.order.lines[0].id, quantity: { value: f.batchA, uomId: "DEMO-UOM-PIECE" }, dueOn: f.dueA, evidence: { documentRevisionId: "DEMO-CUSTOMER-BATCH-A-R2", contentDigest: "a".repeat(64) } }, { kind: "new", clientBatchKey: "MY-BATCH-B", orderLineId: c.order.lines[0].id, quantity: { value: f.batchB, uomId: "DEMO-UOM-PIECE" }, dueOn: f.dueB, evidence: { documentRevisionId: "DEMO-CUSTOMER-BATCH-B-R2", contentDigest: "b".repeat(64) } }], commitmentPolicyRevision: { id: "DEMO-COMMITMENT-POLICY-DOC-R4", contentSchemaRevisionId: "DEMO-POLICY-SCHEMA-R3", contentDigest: "c".repeat(64) }, effectiveAt: f.effectiveAt } };
}
export function termsBusiness(c) {
  const f = c.form, line = c.order.lines[0];
  return { businessDate: f.businessDate, reason: f.reason, payload: { orderLine: obs(line.id, line.version), previousTermsId: line.termsId, scopeQuantity: { value: f.scopeQuantity, uomId: "DEMO-UOM-PIECE" }, pricingMode: f.pricingMode, priceBasis: f.priceBasis, ...f.pricingMode === "unit" ? { priceUomId: "DEMO-UOM-PIECE", unitPrice: f.unitPrice, pricePolicyRevisionId: "DEMO-PRICE-POLICY-R5" } : { fixedTotalAmount: f.fixedTotalAmount, amountPolicyRevisionId: "DEMO-AMOUNT-POLICY-R3" }, currencyCode: f.currency, taxBasis: f.taxBasis, taxRate: f.taxRate, roundingPolicyRevisionId: "DEMO-ROUND-R3", algorithmRevisionId: "DEMO-AMOUNT-ALGORITHM-R3", evidenceRevisionId: "DEMO-CUSTOMER-TERMS-R3", sourceDigest: "d".repeat(64) } };
}
const knownOrder = () => ({ id: "DEMO-ORDER-MY-030", version: "12", state: "draft", customer: "明远门窗有限公司", lines: [{ id: "DEMO-ORDER-MY-L1", version: "5", quantity: "100", uom: "DEMO-UOM-PIECE", termsId: "DEMO-TERMS-MY-R4", termsNo: 4, pricingMode: "unit", unitPrice: "32.12345678", fixedTotalAmount: null, contractPieces: "100", contractWeight: null }] });
function fixture(t) {
  let form = t.kind === "draft" || t.kind === "materialize" ? draftForm() : t.kind === "terms" ? termsForm(t.id === "fixedTerms") : confirmForm(t.id === "sameDay");
  const hasOrder = !["draft", "materialize", "staleDraft"].includes(t.id);
  const order = hasOrder ? knownOrder() : null;
  if (t.id === "changedHead") order.version = "13";
  if (t.id === "history") order.state = "confirmed";
  const docKey = t.id === "materialize" || t.id === "staleDraft" ? "materializeR7" : t.id === "confirm" || ["changedHead", "revoked", "customerHold", "missing", "unknown"].includes(t.id) ? "confirmTwoDates" : t.id === "sameDay" ? "confirmSameDate" : t.id === "terms" ? "unitTerms" : t.id === "fixedTerms" ? "fixedTerms" : null;
  const approved = docKey ? approvalDocuments[docKey] : null;
  const frozenDraft = ["materialize", "staleDraft"].includes(t.id) ? { id: "DEMO-ORDER-DRAFT-R7", version: t.id === "staleDraft" ? "8" : "7", revision: t.id === "staleDraft" ? "DEMO-ORDER-T8" : "DEMO-ORDER-T7", content: draftBusiness(draftForm()), contentDigest: approved.business.payload.contentDigest } : null;
  return { id: t.id, form, order, draft: frozenDraft, approvalKey: docKey, source: { readViewId: "DEMO-ORDER-READVIEW-" + t.id, complete: t.id !== "missing", dependencyId: approved?.dependencyId || null, dependencyDigest: approved?.dependencyDigest || null, orderHead: order?.version || null, lineHead: order?.lines[0].version || null, customerEligibility: t.id === "customerHold" ? "restricted" : "eligible", revokedApprovalIds: t.id === "revoked" ? [approved.approvalId] : [] }, series: t.id === "history" ? [{ id: "DEMO-SERIES-HISTORY-A", clientBatchKey: "HIST-A", version: "4", commitmentId: "DEMO-COMMITMENT-HISTORY-A-R4", status: "active", quantity: "100", uom: "DEMO-UOM-PIECE", dueOn: "2026-11-15", ship: "60", reverseShipment: "10", actualReturnReopen: "5", ordinaryReturn: "8", closed: "20", reopened: "5", termsId: "DEMO-TERMS-MY-R4" }, { id: "DEMO-SERIES-HISTORY-RETIRED", clientBatchKey: "HIST-RETIRED", version: "6", commitmentId: "DEMO-COMMITMENT-RETIRED-R6", status: "retired", quantity: "30", uom: "DEMO-UOM-PIECE", dueOn: "2026-10-15", ship: "0", reverseShipment: "0", actualReturnReopen: "0", ordinaryReturn: "0", closed: "0", reopened: "0", termsId: "DEMO-TERMS-MY-R2" }] : [], role: "sales", read: false, confirmation: null, history: [], error: "", notice: "", unknown: t.id === "unknown" ? { key: "DEMO-ORDER-CONFIRM-UNKNOWN-01", input: "原ORDER-MY-030 v12 / line v5 / termsR4 / 原40＋60 / 两个真实batch key / 原生效时点", queries: 0 } : null };
}
export const initialOrdersState = () => ({ selected: "confirm", cases: Object.fromEntries(tasks.map((t) => [t.id, fixture(t)])) });
export const current = (s) => s.cases[s.selected];
export function materializeBusiness(c) {
  return { businessDate: c.form.businessDate, reason: c.form.reason, payload: { draft: { id: c.draft?.id || null, expectedVersion: c.draft?.version || null }, contentDigest: c.draft?.contentDigest || null, dependencySnapshotId: c.source.dependencyId, validationReportId: approvalDocuments[c.approvalKey]?.reportId || null } };
}
export function bindingIssue(c, key) {
  const d = approvalDocuments[c.approvalKey];
  if (!d) return "本任务没有该准确冻结内容的独立批准原件；新稿可保存，不能临时勾成已批准。";
  if (d.status !== "approved" || !d.reportId || !d.dependencyId) return "缺独立已完成报告/批准原件，不从输入布尔值授准入。";
  if (d.command !== actions[key][1]) return "原批准不属于当前准确动作，不能跨动作沿用。";
  if (c.source.revokedApprovalIds.includes(d.approvalId)) return "当前真实原批准已撤销，原读权不恢复效力。";
  if (c.source.dependencyId !== d.dependencyId || c.source.dependencyDigest !== d.dependencyDigest) return "当前依赖版本不匹配原批准冻结依据，须重新准备。";
  const b = key === "materialize" ? materializeBusiness(c) : key === "confirm" ? confirmBusiness(c) : termsBusiness(c);
  if (canonical(b) !== canonical(d.business)) return "本次准确业务/版本/批次/条款/生效时点不匹配独立原批准；保存/查阅不能补签。";
  if (key === "materialize" && (c.draft.revision !== d.sourceT || c.draft.contentDigest !== d.business.payload.contentDigest || canonical(c.draft.content) !== canonical(d.sourceDraftBody) || canonical(draftBusiness(c.form)) !== canonical(d.sourceDraftBody))) return "原draft/T/完整正文与摘要不匹配R7报告/批准，不能R8换标签沿用。";
  if (c.order && (c.order.version !== c.source.orderHead || c.order.lines[0].version !== c.source.lineHead)) return "当前对象头与来源视图不一致，不能用旧源继续。";
  return "";
}
export function seriesTotals(s) {
  const F = dec(s.ship) - dec(s.reverseShipment) - dec(s.actualReturnReopen), C = dec(s.closed) - dec(s.reopened), Q = dec(s.quantity);
  return { Q: s.quantity, F: fmt(F), C: fmt(C), R: fmt(Q - F - C), active: s.status === "active" };
}
export function validate(c, key) {
  if (!actions[key]) return "未知动作。";
  if (c.unknown) return "原确认结果UNKNOWN，只查原key，不重分批/改价/换key重发。";
  if (c.role !== actions[key][2]) return "当前责任不办该动作；真实岗位/对象/字段权限另核。";
  if (!c.source.complete) return "完整客户/条款/series/全履约关闭来源未齐；未知不当0或空集。";
  if (!c.read || c.confirmation !== key) return "请核本轮完整原源并确认本步效力；此勾选不生成批准。";
  const f = c.form;
  if (!isCalendarDate(f.businessDate) || !f.reason.trim()) return "合法业务日与办理原因必需。";
  if (["create", "revise"].includes(key)) {
    if (!isCalendarDate(f.orderedOn) || !isCalendarDate(f.dueA) || !isCalendarDate(f.dueB)) return "原订单日和逐行交期须日历合法。";
    if (!(dec(f.quantityA) > 0n) || !(dec(f.quantityB) > 0n) || dec(f.unitPriceA, 8, 12) === null || dec(f.fixedAmountB, 4, 16) === null || f.currency !== "CNY" || !f.customerOrderNo.trim()) return "原客户号/币/正真实量、8位单位价或4位固定总额须完整；两种价格不混。";
    if (dec(f.quantityA) % 1000000n !== 0n || dec(f.quantityB) % 1000000n !== 0n) return "本例真实支单位精度0，不接收半支作为约定件数。";
    if (c.order) return "已物化正式事实不可普通草稿修改。";
    if (key === "create" && c.draft) return "已有草稿请完整修订。";
    if (key === "revise" && !c.draft) return "缺真实原draft/CAS。";
  }
  if (key === "materialize") {
    if (!c.draft) return "尚无真实冻结草稿。";
    if (c.order) return "本原稿已形成订单，读原映射，不重复出生。";
    return bindingIssue(c, key);
  }
  if (key === "confirm") {
    if (!c.order) return "缺真实正式订单/行和固定商业条款；物化不自动取得确认批准。";
    if (c.series.length) return "已有真实承诺series，不通过重复confirm改量，变更须独立申请应用。";
    if (!isCalendarDate(f.dueA) || !isCalendarDate(f.dueB) || !isOffsetDateTime(f.effectiveAt)) return "逐批交期和生效时刻须合法。";
    if (!(dec(f.batchA) > 0n) || !(dec(f.batchB) > 0n) || dec(f.batchA) + dec(f.batchB) !== dec(c.order.lines[0].quantity)) return "各批须真实正量，按同line/UOM合计等100支原获准量，不增减或合并同日身份。";
    if (dec(f.batchA) % 1000000n !== 0n || dec(f.batchB) % 1000000n !== 0n) return "本例支单位精度0，批次不能半支。";
    if (c.source.customerEligibility !== "eligible") return "当前客户用途资格受限；原内部批准不能解除客户hold。";
    return bindingIssue(c, key);
  }
  if (key === "terms") {
    if (!c.order) return "缺真实订单行。";
    if (!(dec(f.scopeQuantity) > 0n) || f.currency !== "CNY" || !["unit", "fixed_total"].includes(f.pricingMode) || !["inclusive", "exclusive"].includes(f.taxBasis) || dec(f.taxRate, 6, 1) === null || dec(f.taxRate, 6, 1) > 1000000n) return "条款范围/币/税口径与税率须准确。";
    if (f.pricingMode === "unit" && (f.priceBasis !== "piece" || dec(f.unitPrice, 8, 12) === null)) return "单位模式保持原piece字面与8位单位价。";
    if (f.pricingMode === "fixed_total" && (f.priceBasis !== "fixed_total" || dec(f.fixedTotalAmount, 4, 16) === null)) return "固定总额须4位总额，不除成假单位价。";
    return bindingIssue(c, key);
  }
  return "";
}
export function status(c) {
  if (c.unknown) return "原请求号待对账";
  if (!c.source.complete) return "完整来源未齐";
  if (c.history.length) return "已办理 " + c.history.at(-1).command;
  if (c.series.length) return "已有原承诺/履约事实";
  if (c.order) return "正式对象 · 未新增承诺";
  if (c.draft) return "已有草稿 · 未形成订单";
  return "待编制完整草稿";
}
export function ordersReducer(s, a) {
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
  if (a.type === "ack") {
    n.confirmation = a.value === false ? null : a.action;
    return put();
  }
  if (a.type === "localError") {
    n.error = "本地内容摘要未完成，原输入保留，本步未保存或产生正式效果。";
    return put();
  }
  if (a.type === "query") {
    if (c.unknown) n.unknown = { ...c.unknown, queries: c.unknown.queries + 1 };
    n.notice = "原key签收仍UNKNOWN；原批次/价格/输入保留，不形成第二组series。";
    return put();
  }
  if (!actions[a.type]) return s;
  const error = validate(c, a.type);
  if (error) {
    n.error = error;
    return put();
  }
  let result, input;
  const seq = c.history.length + 1;
  if (["create", "revise"].includes(a.type)) {
    const version = a.type === "create" ? "1" : (BigInt(c.draft.version) + 1n).toString();
    n.draft = { id: c.draft?.id || "DEMO-ORDER-DRAFT-NEW", version, revision: "DEMO-ORDER-LOCAL-T" + version, content: draftBusiness(c.form), contentDigest: a.contentDigest || null };
    input = { ...draftBusiness(c.form), ...a.type === "revise" ? { originalDraft: { id: c.draft.id, expectedVersion: c.draft.version }, replacementContentDigest: n.draft.contentDigest } : {} };
    result = { draftId: n.draft.id, draftVersion: version, state: "draft" };
  }
  if (a.type === "materialize") {
    input = materializeBusiness(c);
    const body = c.draft.content.payload;
    n.order = { id: "DEMO-ORDER-BORN-MY", version: "1", state: "draft", customer: "明远门窗有限公司", lines: body.lines.map((l, i) => ({ id: "DEMO-ORDER-BORN-L" + (i + 1), version: "1", quantity: l.quantity.value, uom: l.quantity.uomId, termsId: "DEMO-ORDER-BORN-TERMS-L" + (i + 1), termsNo: 1, pricingMode: l.pricingMode, unitPrice: l.expectedUnitPrice ?? null, fixedTotalAmount: l.expectedTotalAmount ?? null, contractPieces: l.quantity.value, contractWeight: null })) };
    result = { orderId: n.order.id, state: "draft", sourceDraftId: c.draft.id, lineMappings: body.lines.map((l, i) => ({ clientLineKey: l.clientLineKey, formalLineId: n.order.lines[i].id, version: "1" })), hasMore: false, commercialTermsMappings: n.order.lines.map((l) => ({ orderLineId: l.id, termsRevisionId: l.termsId, termsNo: 1 })) };
  }
  if (a.type === "confirm") {
    input = confirmBusiness(c);
    n.order = { ...c.order, version: (BigInt(c.order.version) + 1n).toString(), state: "confirmed" };
    n.series = input.payload.commitmentBatches.map((b, i) => ({ id: "DEMO-SERIES-" + c.id + "-" + (i + 1), clientBatchKey: b.clientBatchKey, version: "1", commitmentId: "DEMO-COMMITMENT-" + c.id + "-" + (i + 1), status: "active", quantity: b.quantity.value, uom: b.quantity.uomId, dueOn: b.dueOn, ship: "0", reverseShipment: "0", actualReturnReopen: "0", ordinaryReturn: "0", closed: "0", reopened: "0", termsId: c.order.lines[0].termsId }));
    result = { orderId: c.order.id, confirmedLineIds: [c.order.lines[0].id], customerEligibility: { complete: true, eligibility: "eligible", unitCount: 2, archive: { id: "DEMO-CUSTOMER-ELIGIBILITY-ARCHIVE", schemaRevisionId: "DEMO-CUSTOMER-ELIGIBILITY-SCHEMA", sha256: "e".repeat(64) }, applicationIds: ["DEMO-CUSTOMER-APPLICATION-MY-R3"] }, orderVersion: n.order.version, commitmentSeries: n.series.map((x) => ({ clientBatchKey: x.clientBatchKey, orderLineId: c.order.lines[0].id, seriesId: x.id, seriesVersion: x.version, commitmentRevisionId: x.commitmentId, quantity: { value: x.quantity, uomId: x.uom }, dueOn: x.dueOn })) };
  }
  if (a.type === "terms") {
    input = termsBusiness(c);
    const old = c.order.lines[0], line = { ...old, version: (BigInt(old.version) + 1n).toString(), termsId: "DEMO-TERMS-PUBLISHED-" + c.id, termsNo: old.termsNo + 1, pricingMode: c.form.pricingMode, unitPrice: c.form.pricingMode === "unit" ? c.form.unitPrice : null, fixedTotalAmount: c.form.pricingMode === "fixed_total" ? c.form.fixedTotalAmount : null };
    n.order = { ...c.order, lines: [line, ...c.order.lines.slice(1)] };
    result = { termsRevisionId: line.termsId, termsNo: line.termsNo, orderLineVersion: line.version };
  }
  n.history = [...c.history, { command: actions[a.type][1], key: "DEMO-" + c.id + "-" + a.type + "-" + seq, input, result, originalOrder: c.order || null, approvalId: approvalDocuments[c.approvalKey]?.approvalId || null }];
  n.read = false;
  n.confirmation = null;
  n.notice = actions[a.type][0] + "的业务资料结果已保留；后继责任另办。";
  return put();
}
