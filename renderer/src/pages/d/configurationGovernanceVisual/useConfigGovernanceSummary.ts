// useConfigGovernanceSummary.ts —— 规则与配置治理页的真实口径（2026-12-10 Q33）
//
// 页面 0 次请求：规则套件、评估、受控效力、版本与回执全来自 governanceModel.ts +
// lifecycleModel.ts + dataDictionary.json（DRILL- 编号）。库里真实情况见 page/config-governance-summary：
//   业务规则定义 1 / 版本 1 / **绑定 0（没有规则真正生效）**、标签模板版本 53，其余配置资产全 0。
import { useEffect, useState } from 'react';

export interface ConfigGovernanceSummary {
  loading: boolean;
  error: string;
  ruleDefinitions: number;
  ruleRevisions: number;
  ruleBindings: number;
  labelRevisions: number;
  accessPolicies: number;
  creditPolicies: number;
  cuttingPolicies: number;
  commissionPolicies: number;
  engineeringParams: number;
  importTemplates: number;
}

const EMPTY: ConfigGovernanceSummary = {
  loading: true, error: '', ruleDefinitions: 0, ruleRevisions: 0, ruleBindings: 0,
  labelRevisions: 0, accessPolicies: 0, creditPolicies: 0, cuttingPolicies: 0,
  commissionPolicies: 0, engineeringParams: 0, importTemplates: 0,
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

export function describeConfigGovernance(s: ConfigGovernanceSummary): string {
  if (s.loading) return '正在核对库里规则与配置记录…';
  if (s.error) return `规则与配置记录读取失败：${s.error}`;
  return `现有数据：业务规则定义 ${fmt(s.ruleDefinitions)} 条、规则版本 ${fmt(s.ruleRevisions)} 个、`
    + `规则绑定 ${fmt(s.ruleBindings)} 条、标签模板版本 ${fmt(s.labelRevisions)} 个；`
    + `访问策略 ${fmt(s.accessPolicies)}、信用策略 ${fmt(s.creditPolicies)}、切割策略 ${fmt(s.cuttingPolicies)}、`
    + `提成策略 ${fmt(s.commissionPolicies)}、工程参数 ${fmt(s.engineeringParams)}、`
    + `导入模板版本 ${fmt(s.importTemplates)}。`;
}

export function useConfigGovernanceSummary(): ConfigGovernanceSummary {
  const [s, setS] = useState<ConfigGovernanceSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/config-governance-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          ruleDefinitions: n(x.ruleDefinitions), ruleRevisions: n(x.ruleRevisions),
          ruleBindings: n(x.ruleBindings), labelRevisions: n(x.labelRevisions),
          accessPolicies: n(x.accessPolicies), creditPolicies: n(x.creditPolicies),
          cuttingPolicies: n(x.cuttingPolicies), commissionPolicies: n(x.commissionPolicies),
          engineeringParams: n(x.engineeringParams), importTemplates: n(x.importTemplates),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
