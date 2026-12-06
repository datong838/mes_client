// @ts-nocheck — 视觉稿移植（八十九节）
export const cases = [
  { id: "normal", title: "编制一版标准，固定到检验任务", object: "DEMO-LOT-301", note: "规格SPEC-v5、路线ROUTE-v2、客户华辰/出厂检验用途；先发布标准，再固定采用。" },
  { id: "missing", title: "标准来源缺证，保留编制", object: "DEMO-LOT-302", note: "客户标准原证据访问未确认；不能用备注或“客户优先”代替真实来源与批准政策。" },
  { id: "changed", title: "准备后来源变化，回原准备", object: "DEMO-LOT-303", note: "既有固定PLAN-v3与历史检验保留；当前方法/适用来源已变化，不能沿旧校验新发布或开立。" },
  { id: "unknown", title: "原开立检验结果未知", object: "DEMO-LOT-304", note: "原openInspection、草稿/固定版/输入/key保留，只查原结果，不另开一张任务。" }
];
export const resourceDefinitions = [
  { id: "plan", title: "工序标准集", code: "engineering.quality.workflow-set.4", commands: ["quality.plan.createDraft", "quality.plan.reviseDraft", "quality.publishDraftPlan"], summary: "按工序组织来源、判据、样本与方法；正式发布不自动替换旧检验固定采用。" },
  { id: "inspection", title: "检验准备", code: "quality.inspection", commands: ["quality.inspection.createDraft", "quality.inspection.reviseDraft", "quality.openInspection"], summary: "真实site/lot/用途与正式planRevision先入草稿，openInspection另行生成待检任务。" },
  { id: "method", title: "采样方法", code: "quality.sampling-method-draft.1", commands: ["quality.samplingMethod.createDraft", "quality.samplingMethod.reviseDraft", "quality.samplingMethod.publishDraft"], summary: "方法内容、SOP、破坏性/共享、仪器映射独立发布，当前可用性另轴。" },
  { id: "availability", title: "方法可用性", code: "quality.sampling-method-availability-draft.1", commands: ["quality.samplingMethodAvailability.createDraft", "quality.samplingMethodAvailability.reviseDraft", "quality.samplingMethodAvailability.applyDraft"], summary: "对具体methodRevision/control的suspend/resume/retire另建草稿、另正式应用，不改原方法正文。" },
  { id: "characteristic", title: "特性定义 · 受权子任务", code: "dictionary.qualityCharacteristic", commands: ["dictionary.qualityCharacteristic.createDraft", "dictionary.qualityCharacteristic.reviseDraft", "dictionary.qualityCharacteristic.publishDraft"], summary: "指标码/名称/值型/单位及受控方法独立定义；页面内可见不等全质量岗有字典授权。" }
];
export const roles = [{ id: "compiler", name: "林工 · 编制/检验准备" }, { id: "reviewer", name: "周工 · 获权发布/开立" }, { id: "dictionary", name: "字典专责 · 另授子任务" }];
export const route = [
  { title: "核范围与原来源", who: "编制与业务责任岗", before: "规格/路线真实版本、客户/工序/用途、生效窗、多标准来源和受准解析政策。", done: "完整来源可追；冲突/缺证明确，不能凭名称猜同标准。", boundary: "候选方案不是正式标准；本轮查看不签发批准或端权限。" },
  { title: "编制标准集与方法", who: "标准编制；字典另授", before: "工序组、逐source判据、必检/样本、方法/SOP/仪器；特性定义独立。", done: "保存可审阅草稿及版本/摘要；更改须新草稿修订。", boundary: "破坏性方法不能共享；同名方法不证明可共样；required=false不当删除。" },
  { title: "核对后正式发布", who: "获权发布责任岗", before: "原草稿版本/完整摘要/真实校验及适用政策；方法另核既有批准binding。", done: "正式不可变计划/方法/特性版；可用性变化另办。", boundary: "计划发布B无approvalBinding不自行添字段；服务仍核真实必要权限/批准。" },
  { title: "准备并开立检验", who: "检验准备交获权开立岗", before: "真实site/lot、用途与明确正式planRevision；草稿不冒正式任务。", done: "openInspection物化inspection及行映射，固定采用版本。", boundary: "开立不自动采样/测量/判定/放行；unknown保原key核结果。" },
  { title: "带固定版交采样", who: "待检任务交QLT-02", before: "原任务/固定标准/来源义务/方法状态/当前缺项及回执。", done: "后续按固定版与当时事实采样测量，原历史不覆盖。", boundary: "新发布不回写旧检验；方法今天停用不抹过去事实，新动作另核当前准入。" }
];
const forms = { plan: { lower: "0.90", sampleSize: "1", method: "baseline", reason: "保留客户与内部两个来源，按已准解析政策核适用；不取最宽松值。" }, inspection: { plan: "new", purpose: "final", inspector: "陈工", scheduledAt: "2026-10-26T14:00:00+08:00" }, method: { name: "无损尺寸采样法", destructive: false, sharingAllowed: false, sop: "SOP-2026-v4" }, availability: { action: "suspend", reason: "仪器关联校准资料待核，暂停新用途；历史按原发生证据读取。" }, characteristic: { name: "壁厚", code: "WALL-2026", testMethod: "受控尺寸测量 SOP-v4" } };
function makeCase(id) {
  const resources = Object.fromEntries(resourceDefinitions.map((r) => [r.id, { form: { ...forms[r.id] }, draft: null, publications: [] }]));
  if (id === "unknown") {
    resources.inspection.form.plan = "baseline";
    resources.inspection.draft = { id: "DEMO-INSPECTION-DRAFT-UNKNOWN", version: "2", revision: "DEMO-INSPECTION-DRAFT-UNKNOWN-R2", content: { ...resources.inspection.form }, converted: false };
  }
  return { id, role: "compiler", resources, methodStatus: id === "changed" ? "suspended" : "active", methodControlVersion: "3", sourceRead: false, confirmation: null, history: [], unknown: id === "unknown" ? { action: "quality.openInspection", key: "DEMO-OPEN-INSPECTION-UNKNOWN-304", draftId: "DEMO-INSPECTION-DRAFT-UNKNOWN", plan: "DEMO-PLAN-v3", status: "unknown" } : null, queried: false, error: "", notice: "" };
}
export function initialStandardsState() {
  return { selected: "normal", cases: Object.fromEntries(cases.map((c) => [c.id, makeCase(c.id)])) };
}
export const currentCase = (s) => s.cases[s.selected];
export function currentStatus(c) {
  if (c.unknown) return "原开立未知 · 核原key";
  if (c.id === "changed") return "当前来源变化 · 历史保留";
  if (c.resources.inspection.publications.length) return "已开立 · 交采样";
  if (c.id === "missing") return "缺标准证据 · 未正式采用";
  if (c.resources.plan.publications.length) return "标准已发布 · 待固定采用";
  if (c.resources.plan.draft) return "草稿已记录 · 待核发布";
  return "待编制与范围核对";
}
export function referencePlan(c, form = c.resources.inspection.form) {
  return form.plan === "baseline" ? { id: "DEMO-PLAN-v3", lower: "0.88", sampleSize: "1", method: "DEMO-METHOD-v3" } : c.resources.plan.publications.at(-1) || null;
}
export function chosenMethodStatus(c, method) {
  return method === "DEMO-METHOD-v4" ? "active" : c.methodStatus;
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
  if (key === "inspection" && !referencePlan(c)) return "先发布本次标准集，或明确选择既有正式PLAN-v3。";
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
  if (c.id === "missing") return "客户标准原证据/访问未核齐，不发布或开立。";
  if (c.id === "changed") return "采用来源已变化，回完整准备与必要重审；旧固定事实保留。";
  if (c.confirmation?.resource !== key || c.confirmation?.revision !== stamp(c, key)) return "需查看本动作、相同草稿修订的既有校验/必要批准资料。";
  if (key === "inspection") {
    if (r.draft.content.purpose !== "final") return "本合成计划适用final；改用途须回完整范围准备，不能借此版开立其它用途。";
    const p = referencePlan(c, r.draft.content);
    if (!p) return "正式计划不存在。";
    if (chosenMethodStatus(c, p.method) !== "active") return "所选固定计划的方法当前不可用，新开立采用条件未满足。";
  }
  if (key === "plan" && chosenMethodStatus(c, r.draft.content.method === "new" ? "DEMO-METHOD-v4" : "DEMO-METHOD-v3") !== "active") return "方法当前不可用，不把已发布内容冒当前准入。";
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
    const draft = { id: r.draft?.id || `DEMO-${key.toUpperCase()}-DRAFT`, version, revision: `DEMO-${key.toUpperCase()}-DRAFT-R${version}`, content: { ...r.form }, converted: false, ...key === "availability" ? { controlVersion: c.methodControlVersion } : {} };
    return { ...c, resources: { ...c.resources, [key]: { ...r, draft } }, confirmation: null, history: [...c.history, { command: resourceDefinitions.find((x) => x.id === key).commands[kind === "create" ? 0 : 1], draft: draft.revision }], error: "", notice: "合成草稿已记录；版本/修订推进，不等于正式发布或转成正式记录。" };
  }
  if (kind === "publish") {
    let publication = { id: `DEMO-${key.toUpperCase()}-FORMAL-01`, sourceDraft: r.draft.id, sourceRevision: r.draft.revision, content: { ...r.draft.content } };
    let patch = {};
    if (key === "plan") publication = { ...publication, id: "DEMO-PLAN-v4", lower: r.draft.content.lower, sampleSize: r.draft.content.sampleSize, method: r.draft.content.method === "baseline" ? "DEMO-METHOD-v3" : "DEMO-METHOD-v4" };
    if (key === "method") publication.id = "DEMO-METHOD-v4";
    if (key === "characteristic") publication.id = "DEMO-CHARACTERISTIC-v3";
    if (key === "inspection") publication = { ...publication, id: "DEMO-INSPECTION-NEW-01", state: "draft", fixedPlan: { ...referencePlan(c, r.draft.content) } };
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
