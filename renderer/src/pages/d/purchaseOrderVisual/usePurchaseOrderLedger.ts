// usePurchaseOrderLedger.ts —— N39 · BUY-02 采购单编制与签发
// 只读接真端点 /api/tnet/page/purchase-orders（采购单 4,069 张）与
// /api/tnet/page/purchase-orders/:orderNo（明细 9,209 行）。只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface PurchaseOrderRow {
  orderNo: string;
  orderedOn: string;
  status: string;
  currency: string;
  supplier: string | null;
  lineCount: number;
  amount: number;
  pricedLines: number;
  pendingLines: number;
}

export interface PurchaseOrderLedgerState {
  loading: boolean;
  error: string;
  total: number;
  rows: PurchaseOrderRow[];
  detailLineCount: number;
  detailAmount: number;
}

const EMPTY: PurchaseOrderLedgerState = {
  loading: true,
  error: '',
  total: 0,
  rows: [],
  detailLineCount: 0,
  detailAmount: 0,
};

export function describePurchaseOrderLedger(s: PurchaseOrderLedgerState): string {
  if (s.loading) return '正在核对采购单真数据…';
  if (s.error) return `采购单读取失败：${s.error}`;
  return `采购单 ${s.total.toLocaleString('zh-CN')} 张；首单明细 ${s.detailLineCount} 行、金额 ${s.detailAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 元。`;
}

export function usePurchaseOrderLedger(): PurchaseOrderLedgerState {
  const [s, setS] = useState<PurchaseOrderLedgerState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    get('/api/tnet/page/purchase-orders?page=1&pageSize=6')
      .then((d: any) => {
        if (!alive) return;
        const items = Array.isArray(d?.items) ? d.items : [];
        setS({
          loading: false,
          error: '',
          total: Number(d?.total ?? 0),
          rows: items.map((r: any) => ({
            orderNo: String(r?.orderNo ?? ''),
            orderedOn: String(r?.orderedOn ?? ''),
            status: String(r?.status ?? ''),
            currency: String(r?.currency ?? ''),
            supplier: r?.supplier ?? null,
            lineCount: Number(r?.lineCount ?? 0),
            amount: Number(r?.amount ?? 0),
            pricedLines: Number(r?.pricedLines ?? 0),
            pendingLines: Number(r?.pendingLines ?? 0),
          })),
          detailLineCount: 0,
          detailAmount: 0,
        });
        const first = items[0]?.orderNo;
        if (first) {
          get('/api/tnet/page/purchase-orders/' + encodeURIComponent(first))
            .then((dd: any) => {
              if (!alive) return;
              const lines = Array.isArray(dd?.lines) ? dd.lines : [];
              setS((p) => ({
                ...p,
                detailLineCount: lines.length,
                detailAmount: lines.reduce((n: number, l: any) => n + Number(l?.amount ?? 0), 0),
              }));
            })
            .catch(() => {});
        }
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
