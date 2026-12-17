import { useEffect, useState } from 'react';

// N62 · MGT-01 经营指标与风险解释 —— 真口径只读 hook（接 page/management-overview-reality）。
// 只读，不写任何业务状态；9 项指标已全部接真值（3 known / 5 zero / 1 unknown）。

export interface OverviewFact {
  state: string;
  value: string;
  unit: string;
  note?: string;
}

export type OverviewFacts = Record<string, OverviewFact>;

export interface ManagementOverviewRealityState {
  loading: boolean;
  error: string | null;
  facts: OverviewFacts | null;
}

export function useManagementOverviewReality(): ManagementOverviewRealityState {
  const [state, setState] = useState<ManagementOverviewRealityState>({
    loading: true,
    error: null,
    facts: null,
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof fetch !== 'function') {
          if (alive) setState({ loading: false, error: '当前环境不支持请求', facts: null });
          return;
        }
        const res = await fetch('/api/tnet/page/management-overview-reality', {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) throw new Error(`management-overview-reality HTTP ${res.status}`);
        const data = (await res.json()) as { facts?: OverviewFacts };
        if (!alive) return;
        setState({ loading: false, error: null, facts: data.facts ?? null });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            facts: null,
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
