// @ts-nocheck — N18 / SHOP-02 人工自动报工的「真报工对象」读取 hook
//
// 端点（服务端已就绪，本卡只做前端接线，不改端点、不改数据）：
//   GET /api/tnet/output/jobs          ← 801 张产出批次（jobId/outputKg/outputPcs/recordCount）
//   GET /api/tnet/page/reporting       ← 老库 307,199 行报工完工明细按工序聚合（rows/weightKg/pieces）
//   GET /api/tnet/page/reporting-summary ← 报表域六张承接表全 0（definitions/datasets/.../payrollStatements）
//
// 纪律（R22/R10）：数据只用于核对「真实发生」，不把本地合成案例当报工结果；
// 承接表为 0 时如实显示 0 与来源，不补造报表/工资单，不把已报数量当质量放行。
import { useEffect, useState } from 'react';

export interface OutputJobRow {
  jobId: string;
  jobName: string;
  status: string;
  outputKg: number;
  outputPcs: number;
  recordCount: number;
  workerCount: number;
  generatedAt: string;
}

export interface ReportingByProcessRow {
  processCode: string;
  processName: string;
  rows: number;
  weightKg: number;
  pieces: number;
  lastReportedOn: string;
}

export interface ReportSummary {
  definitions: number;
  datasets: number;
  snapshots: number;
  controlStates: number;
  executions: number;
  payrollStatements: number;
}

export interface ReportingWorkState {
  loading: boolean;
  error: string;
  jobs: OutputJobRow[];
  jobsTotal: number;
  byProcess: ReportingByProcessRow[];
  totalRows: number;
  totalWeightKg: number;
  totalPieces: number;
  summary: ReportSummary | null;
  summaryNote: string;
}

const EMPTY: ReportingWorkState = {
  loading: true, error: '',
  jobs: [], jobsTotal: 0,
  byProcess: [], totalRows: 0, totalWeightKg: 0, totalPieces: 0,
  summary: null, summaryNote: '',
};

/** 真报工口径：老库报工明细（真） + 产出批次（真）；报表承接表为 0 如实说明。 */
export function describeReportingWork(s: ReportingWorkState): string {
  if (s.loading) return '正在核对报工明细与产出批次真数…';
  if (s.error) return `报工数据读取失败：${s.error}`;
  const sm = s.summary;
  const承接 = sm ? `报表承接表 definitions=${sm.definitions} / payrollStatements=${sm.payrollStatements} 均为 0` : '报表承接表未读到';
  return `老库报工完工明细 ${Number(s.totalRows || 0).toLocaleString('zh-CN')} 行（按工序 ${s.byProcess.length} 组）、`
    + `产出批次 ${Number(s.jobsTotal || 0).toLocaleString('zh-CN')} 张（已生成）；${承接}，本页不展示编制/更正/发布的结果。`;
}

export function useReportingWork(pageSize = 20): ReportingWorkState {
  const [s, setS] = useState<ReportingWorkState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) => fetch(url, { headers: { Accept: 'application/json' } }).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); });
    Promise.all([
      get(`/api/tnet/output/jobs?page=1&pageSize=${pageSize}`),
      get(`/api/tnet/page/reporting?page=1&pageSize=${pageSize}`),
      get('/api/tnet/page/reporting-summary'),
    ]).then(([jobs, byProc, sum]) => {
      if (!alive) return;
      setS({
        loading: false, error: '',
        jobs: jobs?.items || [], jobsTotal: Number(jobs?.total || 0),
        byProcess: byProc?.items || [],
        totalRows: Number(byProc?.totalRows || 0),
        totalWeightKg: Number(byProc?.totalWeightKg || 0),
        totalPieces: Number(byProc?.totalPieces || 0),
        summary: sum?.summary || null,
        summaryNote: sum?.note || '',
      });
    }).catch((e) => {
      if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
    });
    return () => { alive = false; };
  }, [pageSize]);
  return s;
}
