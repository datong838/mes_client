// useExecutionSummary.ts —— 现场执行页的真实口径（2026-12-10 Q38）
//
// 页面 0 次请求：执行段落、占用、阶段与回执全来自 executionModel.ts 的本地对照编号（未落库）。
// 库里真实情况见 page/execution-summary：
//   工单 39,035 / 报工 290,635（明细 290,531）是真的；
//   排产占用、占用资源、生产资源、阶段完成投影 全 0 —— 没有「开始—阶段—结束」的执行段落。
import { useEffect, useState } from 'react';

export interface ExecutionSummary {
  loading: boolean;
  error: string;
  orders: number;
  reports: number;
  reportLines: number;
  assignments: number;
  assignmentResources: number;
  resources: number;
  completions: number;
}

const EMPTY: ExecutionSummary = {
  loading: true, error: '', orders: 0, reports: 0, reportLines: 0,
  assignments: 0, assignmentResources: 0, resources: 0, completions: 0,
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

export function describeExecution(s: ExecutionSummary): string {
  if (s.loading) return '正在核对库里现场执行记录…';
  if (s.error) return `现场执行记录读取失败：${s.error}`;
  return `现有数据：生产工单 ${fmt(s.orders)} 张、报工 ${fmt(s.reports)} 条（明细 ${fmt(s.reportLines)} 行）是真的；`
    + `而排产占用 ${fmt(s.assignments)} 条、占用资源 ${fmt(s.assignmentResources)} 条、`
    + `生产资源 ${fmt(s.resources)} 个、阶段完成投影 ${fmt(s.completions)} 条 —— 现场执行这几层都是空的。`;
}

export function useExecutionSummary(): ExecutionSummary {
  const [s, setS] = useState<ExecutionSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/execution-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          orders: n(x.orders), reports: n(x.reports), reportLines: n(x.reportLines),
          assignments: n(x.assignments), assignmentResources: n(x.assignmentResources),
          resources: n(x.resources), completions: n(x.completions),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
