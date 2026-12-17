import { useEffect, useState } from 'react';

// N57 · ADM-02 质量完整材料编制 —— 真口径只读 hook
// （接 quality-policy-materials-reality + qualityPolicyMaterials）。
// 只读，不写任何业务状态；前置来源全 0、编制被阻断；真底数 工序类型 92/部门 46/法人 1/特性 1/计划版 1/schema版 1。

export interface QualityPolicySummary {
  obligationDefinitions: number;
  capabilityProfiles: number;
  profileAdoptions: number;
  publisherKeys: number;
  schemaRevisions: number;
  planItems: number;
  exemptionBases: number;
  evidencePolicies: number;
  planRevisions: number;
  characteristics: number;
  legalEntities: number;
  sites: number;
  operationTypes: number;
  departments: number;
}

export interface QualityPolicyRealityState {
  loading: boolean;
  error: string | null;
  summary: QualityPolicySummary | null;
  authoringAvailable: boolean | null;
  authoringBlockedReason: string | null;
  materialsTotal: number | null;
  note: string | null;
}

export function useQualityPolicyReality(): QualityPolicyRealityState {
  const [state, setState] = useState<QualityPolicyRealityState>({
    loading: true,
    error: null,
    summary: null,
    authoringAvailable: null,
    authoringBlockedReason: null,
    materialsTotal: null,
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
              authoringAvailable: null,
              authoringBlockedReason: null,
              materialsTotal: null,
              note: null,
            });
          }
          return;
        }
        const [realityRes, matsRes] = await Promise.all([
          fetch('/api/tnet/page/quality-policy-materials-reality', {
            headers: { Accept: 'application/json' },
          }),
          fetch('/api/tnet/page/qualityPolicyMaterials'),
        ]);
        if (!realityRes.ok) throw new Error(`quality-policy-materials-reality HTTP ${realityRes.status}`);
        const reality = (await realityRes.json()) as {
          summary?: QualityPolicySummary;
          authoringAvailable?: boolean;
          authoringBlockedReason?: string;
          note?: string;
        };
        const mats = matsRes.ok ? ((await matsRes.json()) as { total?: number }) : null;
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          summary: reality.summary ?? null,
          authoringAvailable:
            typeof reality.authoringAvailable === 'boolean' ? reality.authoringAvailable : null,
          authoringBlockedReason: reality.authoringBlockedReason ?? null,
          materialsTotal: typeof mats?.total === 'number' ? mats.total : null,
          note: reality.note ?? null,
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            summary: null,
            authoringAvailable: null,
            authoringBlockedReason: null,
            materialsTotal: null,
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
