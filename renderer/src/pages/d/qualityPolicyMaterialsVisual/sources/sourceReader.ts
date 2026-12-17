// @ts-nocheck — 视觉稿移植（九十一节）
//
// 2026-12-11 Q80：本族来源不再读本地教学源包。
//
// 原实现：整页 0 次 fetch，来源全部由 sources/sourcePackage.json（20,325 行）+ trustAnchors.json
// 经 verifySourcePackage / exactExecution 自证，上屏的是本地教学租户里的主体：
//   租户 / 法人 / 工厂 / 工序 / 单位 / 证据原文标签，全部是本地教学编号（QPOL-* 前缀）。
//
// 真库实测（mes_shard_01）：质量义务/免检族的定义、能力档案、固定采纳、发行密钥、合同 Schema 全 0 行；
//   质量计划条目 0、免检依据 0、证据政策 0；business_rule_definition 只有 1 条 LEGACY_DEFAULT(cutting)。
//   真主数据可用：法人 1（张家港旭德铝制品有限公司）、工厂 1（旭德铝制品）、工序 87、部门 46。
//
// 因此本函数返回 incomplete：页面保留原结构，显示「本族前置来源未取得」，不能编制/保存/发布；
// 法人、工厂、工序的真名由页面首屏的真库口径块展示（同一端点）。
const API = '/api/tnet/page/quality-policy-materials-reality';

const n = (v) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };

export async function readQualityPolicySources({ family, purpose = 'author_v3', now, canRead = false } = {}) {
  if (canRead !== true) {
    return { status: 'denied', authorSourcesComplete: false, lifecycleSourcesComplete: false, issues: ['当前无来源读取权限'] };
  }
  if (!['qualityObligation', 'qualityExemptionScope'].includes(family) || !['author_v3', 'source_audit'].includes(purpose)) {
    return { status: 'denied', authorSourcesComplete: false, lifecycleSourcesComplete: false, issues: ['准确族或来源用途不许可'] };
  }

  let reality;
  try {
    const res = await fetch(API, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    reality = await res.json();
  } catch (e) {
    return {
      status: 'incomplete', authorSourcesComplete: false, lifecycleSourcesComplete: false,
      issues: ['现有数据前置来源读取失败：' + (e?.message || e)],
    };
  }

  const s = reality?.summary || {};
  const issues = [];
  if (!n(s.obligationDefinitions)) issues.push('现有数据没有本族质量义务/免检定义：business_rule_definition 本族 0 条（仅 1 条 LEGACY_DEFAULT cutting，与本族无关）。');
  if (!n(s.capabilityProfiles)) issues.push('现有数据没有能力档案：rule_capability_profile_revision 0 条。');
  if (!n(s.profileAdoptions)) issues.push('现有数据没有固定采纳：rule_definition_profile_adoption 0 条。');
  if (!n(s.publisherKeys)) issues.push('现有数据没有发行密钥：rule_publisher_key_revision 0 条。');
  if (!n(s.schemaRevisions)) issues.push('现有数据没有合同 Schema：contract_schema_revision 0 条。');
  if (!n(s.planItems)) issues.push('现有数据没有质量计划条目：quality_plan_item 0 条。');
  if (!n(s.exemptionBases)) issues.push('现有数据没有免检依据：quality_exemption_basis_revision 0 条。');
  if (!n(s.evidencePolicies)) issues.push('现有数据没有证据政策：quality_evidence_policy_revision 0 条。');
  issues.push(`真主数据可用：法人 ${n(s.legalEntities)} 条、工厂 ${n(s.sites)} 条、工序 ${n(s.operationTypes)} 条、部门 ${n(s.departments)} 条；但本族来源链缺失，不能编制。`);

  return {
    status: 'incomplete',
    authorSourcesComplete: false,
    lifecycleSourcesComplete: false,
    family,
    purpose,
    readAt: now,
    issues,
    sourceReality: reality,
    boundary: String(reality?.authoringBlockedReason || '现有数据没有本族前置原件，不能编制。'),
  };
}
