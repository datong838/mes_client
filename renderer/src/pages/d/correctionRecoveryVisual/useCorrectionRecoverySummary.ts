// useCorrectionRecoverySummary.ts —— 更正与恢复页的「真实口径」（2026-12-10 Q30）
//
// 页面 0 次请求：五个更正家族、计划、范围、载荷、批准、应用回执全来自 dataDictionary.json + fixtures.json。
// 库里真实情况见 page/correction-recovery-summary：
//   14 张更正/恢复契约表全 0 行，老库也没有独立更正单表；
//   可更正但从未被更正的业务底数（报工 / 日工时 / 付款明细 / 盘点单）是真的。
import { useEffect, useState } from 'react';

export interface CorrectionRecoverySummary {
  loading: boolean;
  error: string;
  correctionPlans: number;
  correctionApplications: number;
  correctionScopes: number;
  correctionPayloads: number;
  correctionBindings: number;
  engineeringPlans: number;
  engineeringTargets: number;
  stockAdjustments: number;
  payrollAdjustments: number;
  laborCorrections: number;
  physicalCorrections: number;
  laborCostEvents: number;
  allocationReversals: number;
  reportRows: number;
  laborDays: number;
  paymentRows: number;
  stocktakeOrders: number;
  stocktakeLines: number;
}

const EMPTY: CorrectionRecoverySummary = {
  loading: true, error: '',
  correctionPlans: 0, correctionApplications: 0, correctionScopes: 0, correctionPayloads: 0,
  correctionBindings: 0, engineeringPlans: 0, engineeringTargets: 0, stockAdjustments: 0,
  payrollAdjustments: 0, laborCorrections: 0, physicalCorrections: 0, laborCostEvents: 0,
  allocationReversals: 0, reportRows: 0, laborDays: 0, paymentRows: 0, stocktakeOrders: 0,
  stocktakeLines: 0,
};

const n = (v: unknown): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

/** 页面口径一句话：数字全从端点取，不写死。 */
export function describeCorrectionRecovery(s: CorrectionRecoverySummary): string {
  if (s.loading) return '正在核对现有更正与恢复记录…';
  if (s.error) return `更正与恢复记录读取失败：${s.error}`;
  const actions = s.correctionPlans + s.correctionApplications + s.correctionScopes
    + s.correctionPayloads + s.correctionBindings + s.engineeringPlans + s.engineeringTargets
    + s.stockAdjustments + s.payrollAdjustments + s.laborCorrections + s.physicalCorrections
    + s.laborCostEvents + s.allocationReversals;
  return `按现有数据如实展示：更正计划 ${fmt(s.correctionPlans)}、更正应用 ${fmt(s.correctionApplications)}、`
    + `更正范围 ${fmt(s.correctionScopes)}、领域绑定 ${fmt(s.correctionBindings)}、`
    + `工程变更计划 ${fmt(s.engineeringPlans)}、盘点差异调整 ${fmt(s.stockAdjustments)}、`
    + `工资调整 ${fmt(s.payrollAdjustments)}、报工更正 ${fmt(s.laborCorrections)}、`
    + `核销反向 ${fmt(s.allocationReversals)} —— 合计 ${fmt(actions)} 条更正/恢复动作；`
    + `可更正的业务底数：报工 ${fmt(s.reportRows)}、日工时 ${fmt(s.laborDays)}、`
    + `付款明细 ${fmt(s.paymentRows)}、盘点单 ${fmt(s.stocktakeOrders)}（明细 ${fmt(s.stocktakeLines)}）。`;
}

export function useCorrectionRecoverySummary(): CorrectionRecoverySummary {
  const [s, setS] = useState<CorrectionRecoverySummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/correction-recovery-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          correctionPlans: n(x.correctionPlans), correctionApplications: n(x.correctionApplications),
          correctionScopes: n(x.correctionScopes), correctionPayloads: n(x.correctionPayloads),
          correctionBindings: n(x.correctionBindings), engineeringPlans: n(x.engineeringPlans),
          engineeringTargets: n(x.engineeringTargets), stockAdjustments: n(x.stockAdjustments),
          payrollAdjustments: n(x.payrollAdjustments), laborCorrections: n(x.laborCorrections),
          physicalCorrections: n(x.physicalCorrections), laborCostEvents: n(x.laborCostEvents),
          allocationReversals: n(x.allocationReversals), reportRows: n(x.reportRows),
          laborDays: n(x.laborDays), paymentRows: n(x.paymentRows),
          stocktakeOrders: n(x.stocktakeOrders), stocktakeLines: n(x.stocktakeLines),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
