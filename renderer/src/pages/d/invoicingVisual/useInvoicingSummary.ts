// useInvoicingSummary.ts —— 税票登记与期间审核页的真实口径（2026-12-10 Q43）
//
// 页面 0 次请求：税票、覆盖控制与期间审核回执全来自 InvoicePeriodPanel / InvoiceUI / InvoicingWorkspace 的本地对照编号（未落库）。
// 库里真实情况见 page/invoicing-summary：
//   四张发票表全 0；期间关账 0、重开许可 0；可开票依据 sailBillDet 102,699 行是真的。
import { useEffect, useState } from 'react';

export interface InvoicingSummary {
  loading: boolean;
  error: string;
  invoiceLines: number;
  officialLines: number;
  coverageControls: number;
  coverageRevisions: number;
  periods: number;
  closeRuns: number;
  reopenGrants: number;
  billLines: number;
}

const EMPTY: InvoicingSummary = {
  loading: true, error: '', invoiceLines: 0, officialLines: 0, coverageControls: 0,
  coverageRevisions: 0, periods: 0, closeRuns: 0, reopenGrants: 0, billLines: 0,
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

export function describeInvoicing(s: InvoicingSummary): string {
  if (s.loading) return '正在核对库里税票与期间记录…';
  if (s.error) return `税票与期间记录读取失败：${s.error}`;
  const inv = s.invoiceLines + s.officialLines + s.coverageControls + s.coverageRevisions;
  return `现有数据：税票明细 ${fmt(s.invoiceLines)} 行、正式发票行 ${fmt(s.officialLines)} 行、`
    + `用票范围核对 ${fmt(s.coverageControls)} 条、用票范围修订 ${fmt(s.coverageRevisions)} 条 —— 合计 ${fmt(inv)} 条税票记录；`
    + `期间 ${fmt(s.periods)} 条、关账 ${fmt(s.closeRuns)} 次、重开许可 ${fmt(s.reopenGrants)} 条；`
    + `可开票依据（销售账单明细）${fmt(s.billLines)} 行。`;
}

export function useInvoicingSummary(): InvoicingSummary {
  const [s, setS] = useState<InvoicingSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/invoicing-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          invoiceLines: n(x.invoiceLines), officialLines: n(x.officialLines),
          coverageControls: n(x.coverageControls), coverageRevisions: n(x.coverageRevisions),
          periods: n(x.periods), closeRuns: n(x.closeRuns), reopenGrants: n(x.reopenGrants),
          billLines: n(x.billLines),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
