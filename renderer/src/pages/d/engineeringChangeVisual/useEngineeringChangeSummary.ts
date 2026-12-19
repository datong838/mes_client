// useEngineeringChangeSummary.ts —— 工程变更页的真实口径（2026-12-10 Q37）
//
// 页面 0 次请求：变更计划、目标、依赖闭包、独立批准与回执全来自 changeModel.ts +
// approvedPlanFixture.json + 页面内本地对照编号（未落库）。库里真实情况见 page/engineering-change-summary：
//   变更计划 / 目标 / 包转换 / 订单变更 全 0 行（一次变更都没发起过）；
//   可被变更的底数是真的：产品规格 10,473、工艺路线版本 16,661、工序 16,493。
import { useEffect, useState } from 'react';

export interface EngineeringChangeSummary {
  loading: boolean;
  error: string;
  changePlans: number;
  changeTargets: number;
  bundleConversions: number;
  orderChanges: number;
  specs: number;
  specRevisions: number;
  approvalInstances: number;
  approvalBusiness: number;
  routeRevisions: number;
  routeSteps: number;
}

const EMPTY: EngineeringChangeSummary = {
  loading: true, error: '', changePlans: 0, changeTargets: 0, bundleConversions: 0,
  orderChanges: 0, specs: 0, specRevisions: 0, approvalInstances: 0, approvalBusiness: 0,
  routeRevisions: 0, routeSteps: 0,
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

export function describeEngineeringChange(s: EngineeringChangeSummary): string {
  if (s.loading) return '正在核对现有工程变更记录…';
  if (s.error) return `工程变更记录读取失败：${s.error}`;
  return `按现有数据如实展示：工程变更计划 ${fmt(s.changePlans)} 条、变更目标 ${fmt(s.changeTargets)} 条、`
    + `变更包转换 ${fmt(s.bundleConversions)} 条、订单变更 ${fmt(s.orderChanges)} 条 —— 一次变更都没有发起过；`
    + `可被变更的底数：产品规格 ${fmt(s.specs)} 条、规格版本 ${fmt(s.specRevisions)} 个、工艺路线版本 ${fmt(s.routeRevisions)} 个、`
    + `工序 ${fmt(s.routeSteps)} 条。`;
}

export function useEngineeringChangeSummary(): EngineeringChangeSummary {
  const [s, setS] = useState<EngineeringChangeSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/engineering-change-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          changePlans: n(x.changePlans), changeTargets: n(x.changeTargets),
          bundleConversions: n(x.bundleConversions), orderChanges: n(x.orderChanges),
          specs: n(x.specs), specRevisions: n(x.specRevisions),
          approvalInstances: n(x.approvalInstances), approvalBusiness: n(x.approvalBusiness),
          routeRevisions: n(x.routeRevisions), routeSteps: n(x.routeSteps),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
