// @ts-nocheck — 视觉稿移植（八十九节）
export const cases = [
  { id: "normal", title: "编制一版标准，固定到检验任务", object: "", note: "规格与路线原件未接入、客户未接入主数据/出厂检验用途；先发布标准，再固定采用。" },
  { id: "missing", title: "标准来源缺证，保留编制", object: "", note: "客户标准原证据访问未确认；不能用备注或“客户优先”代替真实来源与批准政策。" },
  { id: "changed", title: "准备后来源变化，回原准备", object: "", note: "既有固定计划与历史检验保留；当前方法/适用来源已变化，不能沿旧校验新发布或开立。" },
  { id: "unknown", title: "原开立检验结果未知", object: "", note: "原openInspection、草稿/固定版/输入/key保留，只查原结果，不另开一张任务。" }
];
export const resourceDefinitions = [
  { id: "plan", title: "工序标准集", code: "engineering.quality.workflow-set.4", commands: ["quality.plan.createDraft", "quality.plan.reviseDraft", "quality.publishDraftPlan"], summary: "按工序组织来源、判据、样本与方法；正式发布不自动替换旧检验固定采用。" },
  { id: "inspection", title: "检验准备", code: "quality.inspection", commands: ["quality.inspection.createDraft", "quality.inspection.reviseDraft", "quality.openInspection"], summary: "真实site/lot/用途与正式planRevision先入草稿，openInspection另行生成待检任务。" },
  { id: "method", title: "采样方法", code: "quality.sampling-method-draft.1", commands: ["quality.samplingMethod.createDraft", "quality.samplingMethod.reviseDraft", "quality.samplingMethod.publishDraft"], summary: "方法内容、SOP、破坏性/共享、仪器映射独立发布，当前可用性另轴。" },
  { id: "availability", title: "方法可用性", code: "quality.sampling-method-availability-draft.1", commands: ["quality.samplingMethodAvailability.createDraft", "quality.samplingMethodAvailability.reviseDraft", "quality.samplingMethodAvailability.applyDraft"], summary: "对具体methodRevision/control的suspend/resume/retire另建草稿、另正式应用，不改原方法正文。" },
  { id: "characteristic", title: "特性定义 · 受权子任务", code: "dictionary.qualityCharacteristic", commands: ["dictionary.qualityCharacteristic.createDraft", "dictionary.qualityCharacteristic.reviseDraft", "dictionary.qualityCharacteristic.publishDraft"], summary: "指标码/名称/值型/单位及受控方法独立定义；页面内可见不等全质量岗有字典授权。" }
];
// H4（2026-12-12）：三个"责任视图"原来挂着「林工 / 周工」两个虚构人名，
// 违反「人名永不合成」。岗位主数据里没有与这三个视图一一对应的实际任命，
// 按 F5 同一口径：只保留岗位名，不造人；视图切换仍只是业务核对身份，不授真实权限。
export const roles = [{ id: "compiler", name: "编制 / 检验准备岗" }, { id: "reviewer", name: "获权发布 / 开立岗" }, { id: "dictionary", name: "字典专责岗（另授）" }];
export const route = [
  { title: "核范围与原来源", who: "编制与业务责任岗", before: "规格/路线真实版本、客户/工序/用途、生效窗、多标准来源和受准解析政策。", done: "完整来源可追；冲突/缺证明确，不能凭名称猜同标准。", boundary: "候选方案不是正式标准；本轮查看不签发批准或端权限。" },
  { title: "编制标准集与方法", who: "标准编制；字典另授", before: "工序组、逐source判据、必检/样本、方法/SOP/仪器；特性定义独立。", done: "保存可审阅草稿及版本/摘要；更改须新草稿修订。", boundary: "破坏性方法不能共享；同名方法不证明可共样；required=false不当删除。" },
  { title: "核对后正式发布", who: "获权发布责任岗", before: "原草稿版本/完整摘要/真实校验及适用政策；方法另核既有批准binding。", done: "正式不可变计划/方法/特性版；可用性变化另办。", boundary: "计划发布B无approvalBinding不自行添字段；服务仍核真实必要权限/批准。" },
  { title: "准备并开立检验", who: "检验准备交获权开立岗", before: "真实site/lot、用途与明确正式planRevision；草稿不冒正式任务。", done: "openInspection物化inspection及行映射，固定采用版本。", boundary: "开立不自动采样/测量/判定/放行；unknown保原key核结果。" },
  { title: "带固定版交采样", who: "待检任务交QLT-02", before: "原任务/固定标准/来源义务/方法状态/当前缺项及回执。", done: "后续按固定版与当时事实采样测量，原历史不覆盖。", boundary: "新发布不回写旧检验；方法今天停用不抹过去事实，新动作另核当前准入。" }
];
// H4（2026-12-12）：H4 卡要求「4 个 case 入口保留，makeCase 造的 resource 本地数据改空态」。
// 原来这里预填 0.90 / 1 / 陈工 / 2026-10-26T14:00 / 无损尺寸采样法 / SOP-2026-v4 /
// WALL-2026 等业务数值和人名，全是本机造的；真库 page/inspectionStandards 实测
// standards=[]（老库只有 7 个检验项类型、无检验项数据），inspection_result 0 行。
// 现在表单结构键保留（骨架），值一律由操作者填写/选择，不预置、不顶替真源。
const forms = {
  plan: { lower: "", sampleSize: "", method: "", reason: "" },
  inspection: { plan: "", purpose: "", inspector: "", scheduledAt: "" },
  method: { name: "", destructive: false, sharingAllowed: false, sop: "" },
  availability: { action: "", reason: "" },
  characteristic: { name: "", code: "", testMethod: "" },
};
function makeCase(id) {
  const resources = Object.fromEntries(resourceDefinitions.map((r) => [r.id, { form: { ...forms[r.id] }, draft: null, publications: [] }]));
  // H4：四条 case 只保留「入口 + 空资源」，不再预置 LOCAL-* 草稿、LOCAL-OPEN-* 未知回执，
  // 也不预置 methodStatus='active' / controlVersion='3'（真库没有方法主数据可证）。
  // "unknown" 场景仍留在 case 列表里，但没有真实开立尝试时 unknown 必须是 null。
  return { id, role: "compiler", resources, methodStatus: "", methodControlVersion: "", sourceRead: false, confirmation: null, history: [], unknown: null, queried: false, error: "", notice: "" };
}
export function initialStandardsState() {
  return { selected: "normal", cases: Object.fromEntries(cases.map((c) => [c.id, makeCase(c.id)])) };
}
export const currentCase = (s) => s.cases[s.selected];
export function currentStatus(c) {
  if (c.unknown) return "原开立未知 · 核原key";
  if (c.resources.inspection.publications.length) return "已开立 · 交采样";
  if (c.resources.plan.publications.length) return "标准已发布 · 待固定采用";
  if (c.resources.plan.draft) return "草稿已记录 · 待核发布";
  // H4：不再按 case id 断言"来源已变化 / 缺标准证据"——那是场景说明，不是真库事实。
  return "待编制 · 现有数据没有已发布标准";
}
// H4：不再用 form.plan==='baseline' 造一个 LOCAL-PLAN-v3（lower=0.88）当"既有正式计划"。
// 真库 standards=[]，没有既有正式计划；只有本会话**真的发布过**计划才返回引用，否则 null。
export function referencePlan(c) {
  return c.resources.plan.publications.at(-1) || null;
}
export function chosenMethodStatus(c, method) {
  return method === "LOCAL-METHOD-v4" ? "active" : c.methodStatus;
}
function formIssue(c, key) {
  const f = c.resources[key].form;
  if (key === "plan") {
    if (!/^\d{1,3}(\.\d{1,6})?$/.test(f.lower)) return "下限须为本业务数据的非负十进制值，最多六位小数。";
    if (!/^[1-9]\d{0,2}$/.test(f.sampleSize)) return "本例样本数为1—999正整数；不据此更改企业采样政策。";
    if (!f.reason.trim()) return "写明来源适用与解析依据。";
    if (f.method === "new" && !c.resources.method.publications.length) return "所选新方法尚未发布，不能当正式methodRevision。";
  }
  if (key === "inspection" && c.resources.inspection.form.scheduledAt && (!/(Z|[+-][0-9]{2}:[0-9]{2})$/.test(c.resources.inspection.form.scheduledAt) || Number.isNaN(Date.parse(c.resources.inspection.form.scheduledAt)))) return "计划时刻必须为可解释的带时区真实时点；不得以收件时间补现场时间。";
  if (key === "inspection" && !referencePlan(c)) return "先发布本次标准集；现有数据没有既有正式计划可选（page/inspectionStandards standards=0）。";
  if (key === "method" && (!f.name.trim() || !f.sop.trim())) return "方法名称与SOP原修订必需。";
  if (key === "method" && f.destructive && f.sharingAllowed) return "破坏性方法不能允许共享样件。";
  if (key === "availability" && !f.reason.trim()) return "可用性变更须有真实原因。";
  if (key === "characteristic" && (!f.code.trim() || !f.name.trim() || !f.testMethod.trim())) return "指标码、名称及受控方法必需。";
  return "";
}
function stamp(c, key) {
  return c.resources[key].draft?.revision || "";
}
export function issue(c, key, kind) {
  const r = c.resources[key];
  if (kind === "query") return c.unknown ? "" : "当前无原开立未知。";
  if (key === "inspection" && c.unknown) return "保留同一原开立输入/key，只查原结果，不能改草稿另发。";
  const requiredRole = key === "characteristic" ? "dictionary" : kind === "publish" ? "reviewer" : "compiler";
  if (c.role !== requiredRole) return `请由${roles.find((r2) => r2.id === requiredRole).name}核对视图办理；视图不授真实权限。`;
  if (r.draft?.converted) return "本草稿已正式采用，不能覆盖；本包不另造新草稿周期。";
  if (kind === "create" && r.draft) return "已有本草稿，使用修订并保原版本。";
  if (kind === "revise" && !r.draft) return "先登记本草稿。";
  if (kind !== "publish") return formIssue(c, key);
  if (!r.draft) return "先登记可审阅草稿，不发布临时编辑值。";
  if (JSON.stringify(r.form) !== JSON.stringify(r.draft.content)) return "当前编制有未保存变更，先修订草稿；旧摘要/确认不沿用。";
  if (!c.sourceRead) return "先核本轮完整来源与适用范围。";
  if (c.id === "missing") return "本场景须先核齐客户标准原证据与访问，未核齐不发布或开立。";
  if (c.id === "changed") return "本场景须在采用来源变化后回完整准备与必要重审；旧固定事实保留。";
  if (c.confirmation?.resource !== key || c.confirmation?.revision !== stamp(c, key)) return "需查看本动作、相同草稿修订的既有校验/必要批准资料。";
  if (key === "inspection") {
    if (r.draft.content.purpose !== "final") return "本合成计划适用final；改用途须回完整范围准备，不能借此版开立其它用途。";
    const p = referencePlan(c, r.draft.content);
    if (!p) return "正式计划不存在。";
    if (chosenMethodStatus(c, p.method) !== "active") return "所选固定计划的方法当前不可用，新开立采用条件未满足。";
  }
  if (key === "plan" && chosenMethodStatus(c, r.draft.content.method === "new" ? "LOCAL-METHOD-v4" : "LOCAL-METHOD-v3") !== "active") return "方法当前不可用，不把已发布内容冒当前准入。";
  if (key === "availability") {
    if (r.draft.controlVersion !== c.methodControlVersion) return "原可用性草稿控制版本变化，须重新准备，不能沿旧批准应用。";
    const action = r.draft.content.action;
    if (c.methodStatus === "retired") return "retired不借resume复活；另循准确新方法设计。";
    if (action === "suspend" && c.methodStatus !== "active") return "suspend只从active发生。";
    if (action === "resume" && c.methodStatus !== "suspended") return "resume只从suspended发生。";
  }
  return "";
}
function one(c, a) {
  if (a.type === "role") return { ...c, role: a.id, confirmation: null, error: "", notice: "" };
  if (a.type === "read") return { ...c, sourceRead: true, error: "", notice: "已查看本轮来源，未签发批准或采用。" };
  if (a.type === "confirm") return { ...c, confirmation: { resource: a.resource, revision: stamp(c, a.resource) }, error: "", notice: "只确认已查看此草稿修订的预置资料，不签发批准。" };
  if (a.type === "edit") {
    if (c.resources[a.resource].draft?.converted || a.resource === "inspection" && c.unknown) return c;
    const next = { ...c.resources[a.resource], form: { ...c.resources[a.resource].form, ...a.patch } };
    return { ...c, resources: { ...c.resources, [a.resource]: next }, confirmation: null, error: "", notice: "" };
  }
  if (a.type === "query") {
    return c.unknown ? { ...c, queried: true, notice: "原开立查询仍未确认；未查到不等未发生，不新开任务。", error: "" } : c;
  }
  const key = a.resource, kind = a.type;
  if (!c.resources[key]) return c;
  const error = issue(c, key, kind);
  if (error) return { ...c, error, notice: "" };
  const r = c.resources[key];
  if (kind === "create" || kind === "revise") {
    const version = kind === "create" ? "1" : String(BigInt(r.draft.version) + 1n);
    const draft = { id: r.draft?.id || `LOCAL-${key.toUpperCase()}-DRAFT`, version, revision: `LOCAL-${key.toUpperCase()}-DRAFT-R${version}`, content: { ...r.form }, converted: false, ...key === "availability" ? { controlVersion: c.methodControlVersion } : {} };
    return { ...c, resources: { ...c.resources, [key]: { ...r, draft } }, confirmation: null, history: [...c.history, { command: resourceDefinitions.find((x) => x.id === key).commands[kind === "create" ? 0 : 1], draft: draft.revision }], error: "", notice: "合成草稿已记录；版本/修订推进，不等于正式发布或转成正式记录。" };
  }
  if (kind === "publish") {
    let publication = { id: `LOCAL-${key.toUpperCase()}-FORMAL-01`, sourceDraft: r.draft.id, sourceRevision: r.draft.revision, content: { ...r.draft.content } };
    let patch = {};
    if (key === "plan") publication = { ...publication, id: "LOCAL-PLAN-v4", lower: r.draft.content.lower, sampleSize: r.draft.content.sampleSize, method: r.draft.content.method === "baseline" ? "LOCAL-METHOD-v3" : "LOCAL-METHOD-v4" };
    if (key === "method") publication.id = "LOCAL-METHOD-v4";
    if (key === "characteristic") publication.id = "LOCAL-CHARACTERISTIC-v3";
    if (key === "inspection") publication = { ...publication, id: "LOCAL-INSPECTION-NEW-01", state: "draft", fixedPlan: { ...referencePlan(c, r.draft.content) } };
    if (key === "availability") {
      if (r.draft.controlVersion !== c.methodControlVersion) return "原可用性草稿控制版本变化，须重新准备，不能沿旧批准应用。";
      const action = r.draft.content.action;
      patch = { methodStatus: action === "suspend" ? "suspended" : action === "resume" ? "active" : "retired", methodControlVersion: String(BigInt(c.methodControlVersion) + 1n) };
      publication = { ...publication, beforeStatus: c.methodStatus, afterStatus: patch.methodStatus, beforeVersion: c.methodControlVersion, afterVersion: patch.methodControlVersion, action };
    }
    return { ...c, ...patch, resources: { ...c.resources, [key]: { ...r, draft: { ...r.draft, converted: true }, publications: [...r.publications, publication] } }, confirmation: null, history: [...c.history, { command: resourceDefinitions.find((x) => x.id === key).commands[2], id: publication.id }], error: "", notice: key === "inspection" ? "合成待检任务已开立，固定采用版已保存；未采样/测量/判定/放行。" : key === "availability" ? "仅方法可用性已应用；原方法内容和过去检验固定版未改。" : "合成正式修订已记录，原历史/已固定采用不覆盖。" };
  }
  return c;
}
export function standardsReducer(s, a) {
  if (a.type === "begin_review_session") return { ...s, cases: Object.fromEntries(Object.entries(s.cases).map(([id, c]) => [id, { ...c, sourceRead: false, confirmation: null }])) };
  if (a.type === "select") return s.cases[a.id] ? { ...s, selected: a.id } : s;
  return { ...s, cases: { ...s.cases, [s.selected]: one(currentCase(s), a) } };
}
