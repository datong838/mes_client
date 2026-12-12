// useExpensesSummary.ts —— 费用与报销页的真实口径（2026-12-10 Q40）
//
// 页面 0 次请求：费用单据、生命周期事件、分摊与回执全来自 expenseModel.ts 的本地对照编号（未落库）。
// 库里真实情况见 page/expenses-summary：
//   费用域 6 张表全部 0 行；老库其他销售费用目录/明细只有 1 行 schema 探针（没导数据）。
import { useEffect, useState } from 'react';

export interface ExpensesSummary {
  loading: boolean;
  error: string;
  expenseDocuments: number;
  lifecycleControls: number;
  lifecycleEvents: number;
  freightApplications: number;
  commissionAllocations: number;
  moldMaintenanceAllocations: number;
  legacyFeeCatalog: number;
  legacyFeeDetails: number;
  employees: number;
}

const EMPTY: ExpensesSummary = {
  loading: true, error: '', expenseDocuments: 0, lifecycleControls: 0, lifecycleEvents: 0,
  freightApplications: 0, commissionAllocations: 0, moldMaintenanceAllocations: 0,
  legacyFeeCatalog: 0, legacyFeeDetails: 0, employees: 0,
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

export function describeExpenses(s: ExpensesSummary): string {
  if (s.loading) return '正在核对库里费用与报销记录…';
  if (s.error) return `费用与报销记录读取失败：${s.error}`;
  const zero = s.expenseDocuments + s.lifecycleControls + s.lifecycleEvents
    + s.freightApplications + s.commissionAllocations + s.moldMaintenanceAllocations;
  return `真库：费用单据 ${fmt(s.expenseDocuments)} 张、生命周期控制 ${fmt(s.lifecycleControls)} 条、`
    + `生命周期事件 ${fmt(s.lifecycleEvents)} 条、运输运费申请 ${fmt(s.freightApplications)} 条、`
    + `提成分摊 ${fmt(s.commissionAllocations)} 条、模具维修分摊 ${fmt(s.moldMaintenanceAllocations)} 条 —— `
    + `合计 ${fmt(zero)} 条费用记录；老库其他销售费用目录 ${fmt(s.legacyFeeCatalog)} 行、`
    + `明细 ${fmt(s.legacyFeeDetails)} 行（都是 schema 探针，没导数据）；在册员工 ${fmt(s.employees)} 人。`;
}

export function useExpensesSummary(): ExpensesSummary {
  const [s, setS] = useState<ExpensesSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/expenses-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          expenseDocuments: n(x.expenseDocuments), lifecycleControls: n(x.lifecycleControls),
          lifecycleEvents: n(x.lifecycleEvents), freightApplications: n(x.freightApplications),
          commissionAllocations: n(x.commissionAllocations),
          moldMaintenanceAllocations: n(x.moldMaintenanceAllocations),
          legacyFeeCatalog: n(x.legacyFeeCatalog), legacyFeeDetails: n(x.legacyFeeDetails),
          employees: n(x.employees),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
