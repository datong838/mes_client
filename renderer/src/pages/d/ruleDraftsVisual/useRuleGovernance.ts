import { useEffect, useState } from 'react';

// N56 · ADM-02 规则参数编制 —— 只读核对只读 hook（接 ruleDrafts + ruleComparison + config-governance-summary）。
// 只读，不写任何业务状态；规则草稿 0、对比 0；规则定义 1 条、版本 1 个、规则绑定 0（尚无规则完成生效绑定）。

export interface ConfigGovernanceSummary {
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

export interface RuleGovernanceState {
  loading: boolean;
  error: string | null;
  draftsTotal: number | null;
  comparisonTotal: number | null;
  summary: ConfigGovernanceSummary | null;
  comparisonNote: string | null;
  note: string | null;
}

export function useRuleGovernance(): RuleGovernanceState {
  const [state, setState] = useState<RuleGovernanceState>({
    loading: true,
    error: null,
    draftsTotal: null,
    comparisonTotal: null,
    summary: null,
    comparisonNote: null,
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
              draftsTotal: null,
              comparisonTotal: null,
              summary: null,
              comparisonNote: null,
              note: null,
            });
          }
          return;
        }
        const [draftsRes, cmpRes, sumRes] = await Promise.all([
          fetch('/api/tnet/page/ruleDrafts'),
          fetch('/api/tnet/page/ruleComparison'),
          fetch('/api/tnet/page/config-governance-summary'),
        ]);
        if (!sumRes.ok) throw new Error(`config-governance-summary HTTP ${sumRes.status}`);
        const draftsData = draftsRes.ok ? ((await draftsRes.json()) as { total?: number }) : null;
        const cmpData = cmpRes.ok
          ? ((await cmpRes.json()) as { total?: number; note?: string })
          : null;
        const sumData = (await sumRes.json()) as { summary?: ConfigGovernanceSummary; note?: string };
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          draftsTotal: typeof draftsData?.total === 'number' ? draftsData.total : null,
          comparisonTotal: typeof cmpData?.total === 'number' ? cmpData.total : null,
          summary: sumData.summary ?? null,
          comparisonNote: cmpData?.note ?? null,
          note: sumData.note ?? null,
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            draftsTotal: null,
            comparisonTotal: null,
            summary: null,
            comparisonNote: null,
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
