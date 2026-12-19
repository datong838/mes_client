// useImprovementSummary.ts —— 改进事项页的真实口径（2026-12-11 C5）
//
// 本页原来整页本地跑（事项编号、车次号、责任人姓名、期限都是写的）；
// 真库底见 GET page/improvement-summary：
//   improvement_* 九张表全部 0 行；被引用的 transport_trip 也是 0 行。
// 因此本页只保留办理骨架，事项清单与编号不再编造，顶部如实显示「九表 0 行」。
import { useEffect, useState } from 'react';

export interface ImprovementSummary {
  loading: boolean;
  error: string;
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

const EMPTY: ImprovementSummary = {
  loading: true, error: '', events: 0, tasks: 0, planRevisions: 0, measures: 0,
  measureResults: 0, assignments: 0, verifications: 0, metricComparisons: 0,
  domainLinks: 0, transportTrips: 0,
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

export function describeImprovement(s: ImprovementSummary): string {
  if (s.loading) return '正在核对现有改进事项与车次记录…';
  if (s.error) return `改进事项记录读取失败：${s.error}`;
  return `按现有数据如实展示：改进事件 ${fmt(s.events)}、事项 ${fmt(s.tasks)}、计划修订 ${fmt(s.planRevisions)}、`
    + `措施 ${fmt(s.measures)}、措施结果 ${fmt(s.measureResults)}、责任接收 ${fmt(s.assignments)}、`
    + `验证 ${fmt(s.verifications)}、指标对比 ${fmt(s.metricComparisons)}、领域结果关联 ${fmt(s.domainLinks)}；`
    + `车次台账 ${fmt(s.transportTrips)} 行 —— 当前一条改进事项都没有，如实空态、不补零。`;
}

export function useImprovementSummary(): ImprovementSummary {
  const [s, setS] = useState<ImprovementSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/improvement-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          events: n(x.events), tasks: n(x.tasks), planRevisions: n(x.planRevisions),
          measures: n(x.measures), measureResults: n(x.measureResults), assignments: n(x.assignments),
          verifications: n(x.verifications), metricComparisons: n(x.metricComparisons),
          domainLinks: n(x.domainLinks), transportTrips: n(x.transportTrips),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
