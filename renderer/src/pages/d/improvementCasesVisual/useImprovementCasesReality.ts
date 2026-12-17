import { useEffect, useState } from 'react';

// N63 · MGT-02 跨部门决策与改进闭环 —— 真口径只读 hook
// （接 improvement-summary + improvement-journey）。
// 只读，不写任何业务状态；改进九张表全 0、车次台账 transport_trip 0 行（真无源）。

export interface ImprovementSummary {
  events: number;
  tasks: number;
  planRevisions: number;
  measures: number;
  measureResults: number;
  assignments: number;
  verifications: number;
  metricComparisons: number;
  domainLinks: number;
  transportTrips: number;
}

export interface ImprovementCasesRealityState {
  loading: boolean;
  error: string | null;
  summary: ImprovementSummary | null;
  journeyTotal: number | null;
  note: string | null;
  journeyNote: string | null;
}

export function useImprovementCasesReality(): ImprovementCasesRealityState {
  const [state, setState] = useState<ImprovementCasesRealityState>({
    loading: true,
    error: null,
    summary: null,
    journeyTotal: null,
    note: null,
    journeyNote: null,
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
              journeyTotal: null,
              note: null,
              journeyNote: null,
            });
          }
          return;
        }
        const [sumRes, journeyRes] = await Promise.all([
          fetch('/api/tnet/page/improvement-summary'),
          fetch('/api/tnet/page/improvement-journey'),
        ]);
        if (!sumRes.ok) throw new Error(`improvement-summary HTTP ${sumRes.status}`);
        const sumData = (await sumRes.json()) as { summary?: ImprovementSummary; note?: string };
        const journeyData = journeyRes.ok
          ? ((await journeyRes.json()) as { total?: number; note?: string })
          : null;
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          summary: sumData.summary ?? null,
          journeyTotal: typeof journeyData?.total === 'number' ? journeyData.total : null,
          note: sumData.note ?? null,
          journeyNote: journeyData?.note ?? null,
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            summary: null,
            journeyTotal: null,
            note: null,
            journeyNote: null,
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
