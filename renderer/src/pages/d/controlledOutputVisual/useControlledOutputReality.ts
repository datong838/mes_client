import { useEffect, useState } from 'react';

// N65 · DOC-03 模板与受控输出 —— 真口径只读 hook（补充层）。
// 接 reportPreview / reportColumnsDraft / outputHistory / output/jobs /
// report-correction-reality-summary（只读，不写任何业务状态）。
// 受控输出域（report_* 20 表）全 0；真实量是老库报工完工明细 307,199 行 / 产出批次 801 / 报工 290,635。

export interface ControlledOutputRealityState {
  loading: boolean;
  error: string | null;
  previewRows: Array<{ id: string; name: string; value: number; unit: string }>;
  columnCount: number | null;
  columnSample: string | null;
  outputHistoryTotal: number | null;
  outputJobsTotal: number | null;
  productionReports: number | null;
  correctionApplications: number | null;
}

export function useControlledOutputReality(): ControlledOutputRealityState {
  const [state, setState] = useState<ControlledOutputRealityState>({
    loading: true,
    error: null,
    previewRows: [],
    columnCount: null,
    columnSample: null,
    outputHistoryTotal: null,
    outputJobsTotal: null,
    productionReports: null,
    correctionApplications: null,
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof fetch !== 'function') {
          if (alive) {
            setState((s) => ({ ...s, loading: false, error: '当前环境不支持请求' }));
          }
          return;
        }
        const [previewRes, columnsRes, historyRes, jobsRes, correctionRes] = await Promise.all([
          fetch('/api/tnet/page/reportPreview'),
          fetch('/api/tnet/page/reportColumnsDraft'),
          fetch('/api/tnet/page/outputHistory?pageSize=1'),
          fetch('/api/tnet/output/jobs?pageSize=1'),
          fetch('/api/tnet/page/report-correction-reality-summary'),
        ]);
        if (!previewRes.ok) throw new Error(`reportPreview HTTP ${previewRes.status}`);
        const previewData = (await previewRes.json()) as {
          rows?: Array<{ id: string; name: string; value: number; unit: string }>;
        };
        const columnsData = columnsRes.ok
          ? ((await columnsRes.json()) as { items?: Array<{ column: string; label?: string }> })
          : null;
        const historyData = historyRes.ok
          ? ((await historyRes.json()) as { total?: number })
          : null;
        const jobsData = jobsRes.ok ? ((await jobsRes.json()) as { total?: number }) : null;
        const correctionData = correctionRes.ok
          ? ((await correctionRes.json()) as {
              summary?: { productionReports?: number; correctionApplications?: number };
            })
          : null;
        if (!alive) return;
        const rows = Array.isArray(previewData.rows) ? previewData.rows : [];
        const items = Array.isArray(columnsData?.items) ? columnsData!.items! : [];
        setState({
          loading: false,
          error: null,
          previewRows: rows,
          columnCount: columnsData ? items.length : null,
          columnSample: items.length > 0 ? (items[0].column ?? null) : null,
          outputHistoryTotal: typeof historyData?.total === 'number' ? historyData.total : null,
          outputJobsTotal: typeof jobsData?.total === 'number' ? jobsData.total : null,
          productionReports:
            typeof correctionData?.summary?.productionReports === 'number'
              ? correctionData.summary.productionReports
              : null,
          correctionApplications:
            typeof correctionData?.summary?.correctionApplications === 'number'
              ? correctionData.summary.correctionApplications
              : null,
        });
      } catch (e) {
        if (alive) {
          setState((s) => ({
            ...s,
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
          }));
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
