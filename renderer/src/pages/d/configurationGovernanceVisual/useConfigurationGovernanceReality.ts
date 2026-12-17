import { useEffect, useState } from 'react';

// N60 · ADM-03 校验审批与能力治理 —— 真口径只读 hook
// （接 configurationGovernance + config-governance-summary）。
// 只读，不写任何业务状态；规则定义 1、版本 1、绑定 0、标签版本 53；派生检查含 104 处真实违规。

export interface ConfigurationGovernanceSummary {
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

export interface DerivedCheck {
  id: string;
  name: string;
  severity: string;
  violations: number;
  rule?: string;
}

export interface ConfigurationGovernanceRealityState {
  loading: boolean;
  error: string | null;
  summary: ConfigurationGovernanceSummary | null;
  derivedViolations: number | null;
  derivedChecks: DerivedCheck[];
  note: string | null;
}

export function useConfigurationGovernanceReality(): ConfigurationGovernanceRealityState {
  const [state, setState] = useState<ConfigurationGovernanceRealityState>({
    loading: true,
    error: null,
    summary: null,
    derivedViolations: null,
    derivedChecks: [],
    note: null,
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof fetch !== 'function') {
          if (alive) {
            setState({
              loading: false,
              error: '当前环境不支持请求',
              summary: null,
              derivedViolations: null,
              derivedChecks: [],
              note: null,
            });
          }
          return;
        }
        const [cgRes, sumRes] = await Promise.all([
          fetch('/api/tnet/page/configurationGovernance'),
          fetch('/api/tnet/page/config-governance-summary'),
        ]);
        if (!sumRes.ok) throw new Error(`config-governance-summary HTTP ${sumRes.status}`);
        const cg = cgRes.ok
          ? ((await cgRes.json()) as {
              derivedViolations?: number;
              derivedChecks?: DerivedCheck[];
            })
          : null;
        const sum = (await sumRes.json()) as {
          summary?: ConfigurationGovernanceSummary;
          note?: string;
        };
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          summary: sum.summary ?? null,
          derivedViolations: typeof cg?.derivedViolations === 'number' ? cg.derivedViolations : null,
          derivedChecks: Array.isArray(cg?.derivedChecks) ? cg.derivedChecks : [],
          note: sum.note ?? null,
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            summary: null,
            derivedViolations: null,
            derivedChecks: [],
            note: null,
          });
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
