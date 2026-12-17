import { useEffect, useState } from 'react';

// N54 · DOC-03 报表模板与受控输出 —— 真口径只读 hook。
// 接 report-templates + controlled-outputs + page/reporting-summary（只读，不写任何业务状态）。
// 报表域全 0（六张表 0 行），真实量是老库报工完工明细 307,199 行 / 日报 1,462 张。

export interface ReportingRealitySummary {
  definitions: number;
  datasets: number;
  snapshots: number;
  controlStates: number;
  executions: number;
  payrollStatements: number;
}

export interface ReportingRealityState {
  loading: boolean;
  error: string | null;
  templatesTotal: number | null;
  outputsTotal: number | null;
  summary: ReportingRealitySummary | null;
  note: string | null;
}

export function useReportingReality(): ReportingRealityState {
  const [state, setState] = useState<ReportingRealityState>({
    loading: true,
    error: null,
    templatesTotal: null,
    outputsTotal: null,
    summary: null,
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
              templatesTotal: null,
              outputsTotal: null,
              summary: null,
              note: null,
            });
          }
          return;
        }
        const [tplRes, outRes, sumRes] = await Promise.all([
          fetch('/api/tnet/report-templates'),
          fetch('/api/tnet/controlled-outputs'),
          fetch('/api/tnet/page/reporting-summary'),
        ]);
        if (!sumRes.ok) throw new Error(`reporting-summary HTTP ${sumRes.status}`);
        const tplData = tplRes.ok ? ((await tplRes.json()) as { items?: unknown[] }) : null;
        const outData = outRes.ok ? ((await outRes.json()) as { items?: unknown[] }) : null;
        const sumData = (await sumRes.json()) as {
          summary?: ReportingRealitySummary;
          note?: string;
        };
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          templatesTotal: Array.isArray(tplData?.items) ? tplData.items.length : null,
          outputsTotal: Array.isArray(outData?.items) ? outData.items.length : null,
          summary: sumData.summary ?? null,
          note: sumData.note ?? null,
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            templatesTotal: null,
            outputsTotal: null,
            summary: null,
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
