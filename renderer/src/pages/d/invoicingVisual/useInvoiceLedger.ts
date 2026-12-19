// useInvoiceLedger.ts —— N44 · FIN-02 税票登记与期间审核
// 只读接真端点 /api/tnet/page/invoicing-summary（税票行 0、覆盖控制 0、期间 1 条、
// 可开票账单明细 102,699 行）、/api/tnet/page/invoicing/invoices（老库税票 10,174 张）与
// /api/tnet/page/invoiceHistory（同一批 10,174 张）。只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface InvoiceRow {
  id: string;
  invoiceNo: string;
  amount: number;
  lineCount: number;
  status: string;
}

export interface InvoiceLedgerState {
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
  invoicesTotal: number;
  historyTotal: number;
  rows: InvoiceRow[];
  note: string;
}

const EMPTY: InvoiceLedgerState = {
  loading: true,
  error: '',
  invoiceLines: 0,
  officialLines: 0,
  coverageControls: 0,
  coverageRevisions: 0,
  periods: 0,
  closeRuns: 0,
  reopenGrants: 0,
  billLines: 0,
  invoicesTotal: 0,
  historyTotal: 0,
  rows: [],
  note: '',
};

export function describeInvoiceLedger(s: InvoiceLedgerState): string {
  if (s.loading) return '正在核对税票与期间真数据…';
  if (s.error) return `税票与期间读取失败：${s.error}`;
  return `税票行 ${s.invoiceLines}、官方行 ${s.officialLines}、用票范围核对 ${s.coverageControls}、用票范围修订 ${s.coverageRevisions}、期间 ${s.periods}、关账 ${s.closeRuns}、重开许可 ${s.reopenGrants}；`
    + `可开票账单明细 ${s.billLines.toLocaleString('zh-CN')} 行；历史税票 ${s.invoicesTotal.toLocaleString('zh-CN')} 张、历史 ${s.historyTotal.toLocaleString('zh-CN')} 条。`;
}

export function useInvoiceLedger(): InvoiceLedgerState {
  const [s, setS] = useState<InvoiceLedgerState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([
      get('/api/tnet/page/invoicing-summary'),
      get('/api/tnet/page/invoicing/invoices?pageSize=6'),
      get('/api/tnet/page/invoiceHistory?pageSize=1'),
    ])
      .then(([a, b, c]: any[]) => {
        if (!alive) return;
        const sm = a?.summary ?? {};
        const items = Array.isArray(b?.items) ? b.items : [];
        setS({
          loading: false,
          error: '',
          invoiceLines: Number(sm.invoiceLines ?? 0),
          officialLines: Number(sm.officialLines ?? 0),
          coverageControls: Number(sm.coverageControls ?? 0),
          coverageRevisions: Number(sm.coverageRevisions ?? 0),
          periods: Number(sm.periods ?? 0),
          closeRuns: Number(sm.closeRuns ?? 0),
          reopenGrants: Number(sm.reopenGrants ?? 0),
          billLines: Number(sm.billLines ?? 0),
          invoicesTotal: Number(b?.total ?? 0),
          historyTotal: Number(c?.total ?? 0),
          note: String(a?.note ?? ''),
          rows: items.map((r: any) => ({
            id: String(r?.id ?? ''),
            invoiceNo: String(r?.invoiceNo ?? ''),
            amount: Number(r?.amount ?? 0),
            lineCount: Number(r?.lineCount ?? 0),
            status: String(r?.status ?? ''),
          })),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
